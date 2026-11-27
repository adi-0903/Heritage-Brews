import React, { useState, useEffect, useRef } from 'react';
import api from '../api';
import { motion, AnimatePresence } from 'framer-motion';
import { useCart } from '../context/CartContext';

const SUGGESTIONS = [
  'Tell me of the 17th Century Oolong harvests...',
  'What would you pair with a monsoon evening?',
  'Recommend a royal sweet for a celebration.',
  'Do you have secret flushes from Coonoor?',
];

export default function ArchivistsAI() {
  const [isOpen, setIsOpen] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [message, setMessage] = useState('');
  const [history, setHistory] = useState([
    {
      role: 'model',
      parts: [
        {
          text: 'Greetings, Benefactor of the Flushes. I am the Estate Sommelier. My sanctuary is unsealed for you. How shall we curate your legacy today?',
        },
      ],
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [showWritingDesk, setShowWritingDesk] = useState(false);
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

  // Only fetch catalog products when the modal is opened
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
    if (showWritingDesk && inputRef.current) {
      inputRef.current.focus();
    }
  }, [showWritingDesk]);

  useEffect(() => {
    if (isOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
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
          setConfirmation(`Archivist Note: ${product.name} is currently out of stock.`);
        } else {
          addItem({ ...product, type: 'product', cartKey: `product_${product.id}` });
          setConfirmation(`Sanctuary Decree: ${product.name} Secured.`);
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
    const nextHistory = [...history, userMessage];
    setHistory(nextHistory);
    setMessage('');
    setShowWritingDesk(false);
    setLoading(true);
    setShowSuggestions(false);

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
              text: 'Forgive me, Patron. The spirits are turbulent. Please attempt your inquiry again shortly.',
            },
          ],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] pointer-events-none flex items-center justify-center font-serif">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="archivist-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 pointer-events-auto flex items-center justify-center p-4 md:p-10 overflow-hidden bg-[#0a0805]/95"
          >
            <img
              src="/images/imperial_sanctuary_backdrop.webp"
              alt=""
              className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0a0805]/90 via-[#0a0805]/75 to-[#0a0805]/95 pointer-events-none" />

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="w-full h-full flex flex-col z-10 overflow-hidden relative"
            >
              {/* Header */}
              <div className="px-6 md:px-12 py-8 flex justify-between items-start relative z-20">
                <div className="flex flex-col">
                  <h2 className="text-[#F4C430] font-headline text-3xl md:text-5xl tracking-[0.15em] font-black uppercase">
                    The Sommelier&apos;s Sanctuary
                  </h2>
                  <div className="flex items-center gap-4 mt-2">
                    <span className="w-12 h-[1px] bg-[#F4C430]/40" />
                    <p className="text-[#f5e6cc]/50 text-xs uppercase tracking-[0.5em] font-sans italic">
                      Custodians of the Heirloom Lineage
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close Sommelier chat"
                  onClick={() => setIsOpen(false)}
                  className="w-12 h-12 rounded-full border border-[#f5e6cc]/20 flex items-center justify-center text-[#f5e6cc]/60 hover:text-[#f5e6cc] hover:bg-[#503f00] transition-all"
                >
                  <span className="material-symbols-outlined text-2xl">close</span>
                </button>
              </div>

              {/* Chat Stream */}
              <div className="flex-1 overflow-y-auto px-4 md:px-12 py-6 relative">
                <div className="max-w-4xl mx-auto space-y-12 pb-44">
                  {history.map((chat, i) => (
                    <div
                      key={i}
                      className={`flex flex-col ${chat.role === 'user' ? 'items-center' : 'items-start'} w-full animate-fade-in`}
                    >
                      <div
                        className={`relative px-8 py-6 ${
                          chat.role === 'user'
                            ? 'text-[#F4C430] italic text-2xl md:text-3xl font-headline text-center'
                            : 'text-[#f5e6cc] text-xl md:text-2xl font-headline leading-relaxed max-w-[92%] bg-[#1a1510]/80 border border-[#F4C430]/20 rounded-2xl'
                        }`}
                      >
                        <p>{chat.parts[0].text}</p>
                      </div>
                    </div>
                  ))}
                  {loading && (
                    <div className="text-[#f5e6cc]/60 italic text-xl text-center font-headline animate-pulse">
                      The Sommelier is leafing through the scrolls...
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>
              </div>

              {/* Left Suggestions */}
              <div className="fixed bottom-8 left-8 pointer-events-auto z-[250] flex flex-col items-start">
                {showSuggestions && (
                  <div className="flex flex-col items-start gap-2.5 mb-4 max-w-sm">
                    {SUGGESTIONS.map((suggestion, idx) => (
                      <button
                        type="button"
                        key={idx}
                        onClick={() => {
                          setMessage(suggestion);
                          setShowSuggestions(false);
                          setShowWritingDesk(true);
                        }}
                        className="bg-[#2a1a00]/95 text-[#f5e6cc] px-5 py-2.5 border-l-4 border-[#F4C430] text-xs font-bold tracking-[0.15em] uppercase hover:bg-[#F4C430] hover:text-[#1a1500] transition-all text-left shadow-xl"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  aria-label="Toggle suggested prompts"
                  onClick={() => setShowSuggestions((s) => !s)}
                  className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-gradient-to-br from-[#860603] to-[#4a0301] border-2 border-[#F4C430]/40 shadow-2xl flex items-center justify-center hover:scale-105 transition-transform"
                >
                  <span className="material-symbols-outlined text-[#F4C430] text-3xl">
                    {showSuggestions ? 'close' : 'explore'}
                  </span>
                </button>
              </div>

              {/* Right Writing Basin */}
              <div
                className={`fixed bottom-8 pointer-events-auto z-[250] flex flex-col items-end ${
                  showWritingDesk ? 'left-4 right-4 sm:left-auto sm:right-8 sm:max-w-2xl sm:w-[calc(100%-9rem)]' : 'right-8'
                }`}
              >
                {!showWritingDesk ? (
                  <button
                    type="button"
                    aria-label="Open message input"
                    onClick={() => setShowWritingDesk(true)}
                    className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-gradient-to-br from-[#503f00] to-[#1a1500] border-2 border-[#F4C430]/40 shadow-2xl flex items-center justify-center hover:scale-105 transition-transform"
                  >
                    <span className="material-symbols-outlined text-[#F4C430] text-3xl">edit_note</span>
                  </button>
                ) : (
                  <div className="bg-[#1a1500]/95 px-6 py-4 rounded-full border border-[#F4C430]/35 shadow-2xl w-full">
                    <form onSubmit={handleSend} className="flex items-center gap-4">
                      <input
                        ref={inputRef}
                        type="text"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Inscribe your inquiry..."
                        className="flex-1 bg-transparent text-[#f5e6cc] font-headline text-xl focus:outline-none italic placeholder:opacity-30"
                      />
                      <button
                        type="submit"
                        aria-label="Send message"
                        className="text-[#F4C430] hover:scale-110 transition-transform"
                      >
                        <span className="material-symbols-outlined text-3xl">ink_pen</span>
                      </button>
                      <button
                        type="button"
                        aria-label="Close input"
                        onClick={() => setShowWritingDesk(false)}
                        className="text-[#f5e6cc]/40 hover:text-white"
                      >
                        <span className="material-symbols-outlined text-2xl">close</span>
                      </button>
                    </form>
                  </div>
                )}
              </div>

              {confirmation && (
                <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[400] bg-gradient-to-r from-[#860603] to-[#503f00] text-[#f5e6cc] px-10 py-4 rounded-full shadow-2xl border-2 border-[#F4C430]/50 font-headline italic text-xl flex items-center gap-4">
                  <span className="material-symbols-outlined text-[#F4C430] text-3xl">verified</span>
                  {confirmation}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {!isOpen && (
        <div className="fixed bottom-8 right-8 pointer-events-auto z-[210] group">
          <button
            type="button"
            aria-label="Consult the Sommelier AI"
            onClick={() => setIsOpen(true)}
            className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-gradient-to-br from-[#860603] to-[#4a0301] text-[#f5e6cc] flex items-center justify-center shadow-2xl border-2 border-[#F4C430]/35 hover:scale-110 transition-transform"
          >
            <span className="material-symbols-outlined text-3xl md:text-4xl">history_edu</span>
          </button>
          <div className="hidden md:block opacity-0 group-hover:opacity-100 transition-opacity absolute right-full mr-4 top-1/2 -translate-y-1/2 bg-[#503f00] text-[#fff8f2] px-5 py-2 whitespace-nowrap text-[11px] font-black tracking-[0.3em] uppercase shadow-xl pointer-events-none border-l-4 border-[#F4C430]">
            Consult the Sommelier
          </div>
        </div>
      )}
    </div>
  );
}
