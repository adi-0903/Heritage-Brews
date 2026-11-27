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
          text: 'Welcome to the Sanctuary. Ask about harvest origins, spice pairings, or have me add any tea directly to your bag.',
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
          setConfirmation(`Added ${product.name} to your bag.`);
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
    <div className="min-h-screen bg-[#F5F2EB] text-[#1C1917] font-body flex flex-col pt-28 pb-12">
      {/* Header */}
      <header className="max-w-3xl mx-auto w-full px-6 pb-8 border-b border-[#1C1917]/12">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#1C1917]/50 mb-2">
          Tea Concierge
        </p>
        <h1 className="font-headline text-4xl sm:text-5xl font-normal">
          The Archivist&apos;s Sanctuary
        </h1>
      </header>

      {/* Confirmation Banner */}
      {confirmation && (
        <div className="max-w-3xl mx-auto w-full px-6 pt-4">
          <div className="bg-[#1C1917] text-[#F5F2EB] px-5 py-3 text-xs uppercase tracking-[0.16em]">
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
                    ? 'bg-[#1C1917] text-[#F5F2EB]'
                    : 'border border-[#1C1917]/15 bg-[#F5F2EB] text-[#1C1917]'
                }`}
              >
                <p className={chat.role === 'model' ? 'font-headline text-xl leading-relaxed' : ''}>
                  {chat.parts[0].text}
                </p>
              </div>
            </div>
          ))}
          {loading && (
            <div className="text-xs uppercase tracking-[0.18em] text-[#1C1917]/45">
              Consulting archive...
            </div>
          )}
          <div ref={chatEndRef} />
        </div>
      </div>

      {/* Suggestions & Input */}
      <div className="max-w-3xl mx-auto w-full px-6 pt-4 border-t border-[#1C1917]/12 space-y-4">
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((suggestion, idx) => (
            <button
              type="button"
              key={idx}
              onClick={() => {
                setMessage(suggestion);
                inputRef.current?.focus();
              }}
              className="px-3 py-1.5 border border-[#1C1917]/20 text-[11px] text-[#1C1917]/70 hover:border-[#1C1917] hover:text-[#1C1917] transition-colors text-left"
            >
              {suggestion}
            </button>
          ))}
        </div>

        <form onSubmit={handleSend} className="flex items-center gap-3 border border-[#1C1917]/25 px-4 py-2 focus-within:border-[#1C1917]">
          <input
            ref={inputRef}
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ask the Archivist about estates, pairings, or harvests..."
            className="flex-1 bg-transparent border-0 text-sm text-[#1C1917] placeholder-[#1C1917]/40 focus:ring-0 py-2"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2 bg-[#1C1917] text-[#F5F2EB] text-[11px] uppercase tracking-[0.18em] disabled:opacity-40"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
