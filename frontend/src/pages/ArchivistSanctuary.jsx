import React, { useState, useEffect, useRef } from 'react';
import api from '../api';
import { useCart } from '../context/CartContext';

const SUGGESTIONS = [
  'Tell me of the 17th Century Oolong harvests',
  'Pair a tea for a rainy evening',
  'Recommend a gift sweet for guests',
  'Which estate brew comes from Coonoor?',
];

export default function ArchivistSanctuary() {
  const [message, setMessage] = useState('');
  const [history, setHistory] = useState([
    {
      role: 'model',
      parts: [
        {
          text: 'Welcome to the Sanctuary. Ask about harvest origins, spice pairings, or have me add any tea directly to your selection.',
        },
      ],
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);
  const confirmTimerRef = useRef(null);
  const { addItem } = useCart();
  const [products, setProducts] = useState([]);

  useEffect(() => {
    return () => {
      if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get('catalog/products/?page_size=100')
      .then((data) => {
        if (!active) return;
        const fetchedProducts = Array.isArray(data) ? data : data?.results || [];
        setProducts(fetchedProducts);
      })
      .catch((err) => console.error('Failed to fetch products for Archivist Sanctuary:', err));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  const processAutonomousCommands = (text) => {
    const commandRegex = /\[COMMAND: ADD_TO_CART \| ID: (\d+)\]/g;
    let match;
    let cleanedText = text;

    while ((match = commandRegex.exec(text)) !== null) {
      const productId = parseInt(match[1], 10);
      const product = products.find((p) => p.id === productId);
      if (product) {
        if (product.stock_quantity === 0) {
          setConfirmation(`${product.name} is currently out of stock.`);
        } else {
          addItem({ ...product, type: 'product', cartKey: `product_${product.id}` });
          setConfirmation(`Added ${product.name} to your selection.`);
        }
        if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);
        confirmTimerRef.current = setTimeout(() => setConfirmation(''), 4000);
      }
      cleanedText = cleanedText.replace(match[0], '');
    }
    return cleanedText.trim();
  };

  const sendMessage = async (textToSend) => {
    if (!textToSend.trim() || loading) return;
    const currentMsg = textToSend.trim();
    setMessage('');
    setHistory((prev) => [...prev, { role: 'user', parts: [{ text: currentMsg }] }]);
    setLoading(true);

    try {
      const res = await api.post('catalog/ai/chat/', {
        message: currentMsg,
        history: history.slice(-10),
      });
      const processedText = processAutonomousCommands(res.response || '');
      setHistory((prev) => [...prev, { role: 'model', parts: [{ text: processedText }] }]);
    } catch (error) {
      console.error('Sanctuary Error:', error);
      setHistory((prev) => [
        ...prev,
        {
          role: 'model',
          parts: [
            {
              text: 'Unable to connect right now. Please try your question again in a moment.',
            },
          ],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = (e) => {
    e.preventDefault();
    sendMessage(message);
  };

  return (
    <div className="min-h-screen text-[#F3E6D2] font-body flex flex-col pt-28 pb-12">
      {/* Header */}
      <header className="max-w-3xl mx-auto w-full px-6 pb-8 border-b border-[#D5A044]/20">
        <p className="text-[11px] uppercase tracking-[0.24em] text-[#D5A044]/75 mb-2">
          Private Tea Concierge
        </p>
        <h1 className="font-headline text-4xl sm:text-5xl font-normal">
          The Archivist&apos;s <span className="italic text-[#D5A044]">Sanctuary</span>
        </h1>
      </header>

      {/* Confirmation Banner */}
      {confirmation && (
        <div className="max-w-3xl mx-auto w-full px-6 pt-4">
          <div className="hb-btn-gold px-5 py-3 text-xs uppercase tracking-[0.16em] font-semibold">
            {confirmation}
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-8">
        <div className="max-w-3xl mx-auto space-y-6">
          {history.map((chat, i) => (
            <div
              key={i}
              className={`flex ${chat.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] px-6 py-4 text-sm leading-relaxed ${
                  chat.role === 'user'
                    ? 'hb-btn-gold'
                    : 'hb-frame text-[#F3E6D2]'
                }`}
              >
                <p className={chat.role === 'model' ? 'font-headline text-xl leading-relaxed' : ''}>
                  {chat.parts[0].text}
                </p>
              </div>
            </div>
          ))}
          {loading && (
            <div className="text-xs uppercase tracking-[0.18em] text-[#D5A044]/60">
              Consulting archive...
            </div>
          )}
          <div ref={chatEndRef} />
        </div>
      </div>

      {/* Suggestions & Input */}
      <div className="max-w-3xl mx-auto w-full px-6 pt-4 border-t border-[#D5A044]/20 space-y-4">
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((suggestion, idx) => (
            <button
              type="button"
              key={idx}
              onClick={() => {
                setMessage(suggestion);
                inputRef.current?.focus();
              }}
              className="px-3 py-1.5 border border-[#D5A044]/28 text-[11px] text-[#F3E6D2]/78 hover:border-[#D5A044] hover:text-[#D5A044] transition-colors text-left"
            >
              {suggestion}
            </button>
          ))}
        </div>

        <form onSubmit={handleSend} className="flex items-center gap-3 bg-[#180407] border border-[#D5A044]/35 px-4 py-2 focus-within:border-[#D5A044]">
          <input
            ref={inputRef}
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Inquire about estates, pairings, or harvests..."
            className="flex-1 bg-transparent border-0 text-sm text-[#F3E6D2] placeholder-[#F3E6D2]/40 focus:ring-0 py-2"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2 hb-btn-gold text-[11px] uppercase tracking-[0.18em] font-semibold disabled:opacity-40"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
