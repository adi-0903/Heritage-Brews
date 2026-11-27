import React, { useState, useEffect, useRef } from 'react';
import api from '../api';
import { useCart } from '../context/CartContext';

const SUGGESTIONS = [
  'Tell me of the 17th Century Oolong harvests',
  'Pair a tea for a rainy evening',
  'Recommend a gift sweet for guests',
  'Which brew comes from Coonoor?',
];

export default function ArchivistsAI() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [history, setHistory] = useState([
    {
      role: 'model',
      parts: [
        {
          text: 'Welcome. I am the Estate Sommelier—how may I help you select a harvest or curation today?',
        },
      ],
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const { addItem } = useCart();
  const [products, setProducts] = useState([]);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);
  const confirmTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isOpen || products.length > 0) return;
    let active = true;
    api
      .get('catalog/products/?page_size=100')
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data) ? data : data?.results || [];
        setProducts(list);
      })
      .catch((err) => console.error('Failed to fetch products for Archivist AI:', err));
    return () => {
      active = false;
    };
  }, [isOpen, products.length]);

  useEffect(() => {
    if (isOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      inputRef.current?.focus();
    }
  }, [history, isOpen]);

  const processAutonomousCommands = (text) => {
    const cartRegex = /\[COMMAND: ADD_TO_CART \| ID: (\d+)\]/g;
    let match;
    let cleanedText = text;
    while ((match = cartRegex.exec(text)) !== null) {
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
        confirmTimerRef.current = setTimeout(() => setConfirmation(null), 4000);
      }
      cleanedText = cleanedText.replace(match[0], '');
    }
    return cleanedText.trim();
  };

  const handleSend = async (e) => {
    if (e) e.preventDefault();
    if (!message.trim() || loading) return;

    const currentMsg = message.trim();
    const userMessage = { role: 'user', parts: [{ text: currentMsg }] };
    setHistory((prev) => [...prev, userMessage]);
    setMessage('');
    setLoading(true);

    try {
      const res = await api.post('catalog/ai/chat/', {
        message: currentMsg,
        history: history.slice(-10),
      });
      const processedText = processAutonomousCommands(res.response || '');
      setHistory((prev) => [...prev, { role: 'model', parts: [{ text: processedText }] }]);
    } catch (error) {
      console.error('Archival communication failed:', error);
      setHistory((prev) => [
        ...prev,
        {
          role: 'model',
          parts: [
            {
              text: 'Unable to reach the sommelier service right now. Please try again shortly.',
            },
          ],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[210] font-body">
      {isOpen ? (
        <div className="fixed inset-0 z-[220] bg-[#180407]/82 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-lg h-full bg-gradient-to-b from-[#570B19]/65 via-[#180407] to-[#180407] text-[#F3E6D2] border-l border-[#D5A044]/28 flex flex-col">
            <div className="px-6 py-5 border-b border-[#D5A044]/18 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#D5A044]/75">
                  Private Concierge
                </p>
                <h2 className="font-headline text-2xl font-normal text-[#D5A044]">Estate Sommelier</h2>
              </div>
              <button
                type="button"
                aria-label="Close Sommelier chat"
                onClick={() => setIsOpen(false)}
                className="text-[#D5A044]/75 hover:text-[#D5A044]"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            {confirmation && (
              <div className="mx-6 mt-4 hb-btn-gold px-4 py-2.5 text-xs uppercase tracking-[0.14em] font-semibold">
                {confirmation}
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
              {history.map((chat, i) => (
                <div
                  key={i}
                  className={`flex ${chat.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] px-4 py-3 text-sm leading-relaxed ${
                      chat.role === 'user'
                        ? 'rounded-2xl bg-[#D5A044] text-[#180407] font-medium'
                        : 'hb-frame text-[#F3E6D2]'
                    }`}
                  >
                    {chat.parts[0].text}
                  </div>
                </div>
              ))}
              {loading && (
                <p className="text-xs uppercase tracking-[0.16em] text-[#D5A044]/70">
                  Consulting archive...
                </p>
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="p-6 border-t border-[#D5A044]/18 space-y-3 bg-[#180407]/92">
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTIONS.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setMessage(s);
                      inputRef.current?.focus();
                    }}
                    className="px-3 py-1 rounded-full border border-[#D5A044]/28 text-[10px] text-[#F3E6D2]/80 hover:border-[#D5A044] hover:text-[#D5A044]"
                  >
                    {s}
                  </button>
                ))}
              </div>
              <form onSubmit={handleSend} className="flex gap-2 rounded-full border border-[#D5A044]/35 px-4 py-1.5 bg-[#180407]">
                <input
                  ref={inputRef}
                  type="text"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Ask the sommelier..."
                  className="flex-1 bg-transparent border-0 text-sm text-[#F3E6D2] placeholder-[#F3E6D2]/40 focus:ring-0 py-1.5"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-1.5 hb-btn-gold text-[10px] uppercase tracking-[0.16em] font-semibold"
                >
                  Send
                </button>
              </form>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          aria-label="Consult the Sommelier AI"
          onClick={() => setIsOpen(true)}
          className="px-5 py-3 hb-btn-outline text-[#D5A044] text-[11px] uppercase tracking-[0.18em] flex items-center gap-2 shadow-[0_14px_34px_rgba(8,1,3,0.75)]"
        >
          <span className="material-symbols-outlined text-[18px]">chat_bubble_outline</span>
          <span>Sommelier</span>
        </button>
      )}
    </div>
  );
}
