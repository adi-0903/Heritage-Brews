import React, { useState, useEffect, useRef } from 'react';
import api from '../api';
import { useCart } from '../context/CartContext';

const SUGGESTIONS = [
  'Tell me of the 17th Century Oolong harvests...',
  'What would you pair with a monsoon evening?',
  'Recommend a royal sweet for a celebration.',
  'Do you have secret flushes from Coonoor?',
];

export default function ArchivistSanctuary() {
  const [message, setMessage] = useState('');
  const [history, setHistory] = useState([
    {
      role: 'model',
      parts: [
        {
          text: 'Greetings, Benefactor of the Flushes. You have entered the inner sanctum of Heritage Brews. I am The Archivist. How shall we curate your imperial collection today?',
        },
      ],
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showWritingDesk, setShowWritingDesk] = useState(false);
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

  useEffect(() => {
    if (showWritingDesk && inputRef.current) {
      inputRef.current.focus();
    }
  }, [showWritingDesk]);

  const processAutonomousCommands = (text) => {
    const commandRegex = /\[COMMAND: ADD_TO_CART \| ID: (\d+)\]/g;
    let match;
    let cleanedText = text;

    while ((match = commandRegex.exec(text)) !== null) {
      const productId = parseInt(match[1], 10);
      const product = products.find((p) => p.id === productId);
      if (product) {
        if (product.stock_quantity === 0) {
          setConfirmation(`Archivist Note: ${product.name} is currently out of stock.`);
        } else {
          addItem({ ...product, type: 'product', cartKey: `product_${product.id}` });
          setConfirmation(`Decree Secured: ${product.name} added to your Imperial Basket.`);
        }
        if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);
        confirmTimerRef.current = setTimeout(() => setConfirmation(''), 4500);
      }
      cleanedText = cleanedText.replace(match[0], '');
    }
    return cleanedText.trim();
  };

  const handleSend = async (e) => {
    if (e) e.preventDefault();
    if (!message.trim() || loading) return;

    const currentMsg = message.trim();
    setMessage('');
    setShowWritingDesk(false);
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
              text: 'The spirits of the estate are currently restless, Patron. Pray, let us attempt our conversation once more.',
            },
          ],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0800] relative overflow-hidden flex flex-col pt-32">
      {/* Background Layer */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <img
          src="/images/cinematic_library_background_1775842243705.webp"
          alt="Imperial Sanctuary Masterpiece"
          className="w-full h-full object-cover opacity-35"
          decoding="async"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at center, rgba(10,8,0,0.4) 0%, rgba(10,8,0,0.85) 60%, rgba(10,8,0,0.98) 100%)',
          }}
        />
      </div>

      {/* Header */}
      <div className="relative z-20 max-w-7xl mx-auto w-full px-6 md:px-12 pb-12 flex flex-col items-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-gradient-to-br from-[#860603] to-[#4a0301] border-2 border-[#F4C430]/40 flex items-center justify-center shadow-xl">
            <span className="material-symbols-outlined text-[#F4C430] text-3xl md:text-4xl">menu_book</span>
          </div>
          <h1 className="text-[#F4C430] font-headline text-3xl md:text-5xl tracking-[0.2em] font-black uppercase text-center">
            The Archivist&apos;s Sanctuary
          </h1>
          <div className="flex items-center gap-4">
            <span className="w-16 md:w-24 h-[1px] bg-[#F4C430]/30" />
            <p className="text-[#f5e6cc]/50 text-xs uppercase tracking-[0.5em] font-sans italic text-center">
              Full Archive Access • Inscribed Lineage
            </p>
            <span className="w-16 md:w-24 h-[1px] bg-[#F4C430]/30" />
          </div>
        </div>
      </div>

      {/* Scrollable Editorial Ledger */}
      <div className="flex-1 overflow-y-auto relative z-10 px-4 md:px-12">
        <div className="max-w-4xl mx-auto space-y-12 pb-48">
          {history.map((chat, i) => (
            <div
              key={i}
              className={`flex flex-col ${chat.role === 'user' ? 'items-center' : 'items-start'} w-full animate-fade-in`}
            >
              <div
                className={`relative ${chat.role === 'user'
                  ? 'text-[#F4C430] italic text-2xl md:text-3xl font-headline tracking-tight text-center max-w-3xl px-6 py-4'
                  : 'text-[#FFF8F2] text-xl md:text-2xl font-headline leading-relaxed max-w-[95%] bg-[#0a0800]/90 backdrop-blur-md px-8 md:px-12 py-8 md:py-10 rounded-3xl border border-[#F4C430]/20 shadow-2xl'
                  }`}
              >
                <p>{chat.parts[0].text}</p>
              </div>
            </div>
          ))}
          {loading && (
            <div className="text-[#f5e6cc]/60 italic text-xl font-headline text-center animate-pulse">
              Archivist is searching the heritage scrolls...
            </div>
          )}
          <div ref={chatEndRef} />
        </div>
      </div>

      {/* Suggestions */}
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
                className="bg-[#1a1500]/95 text-[#f5e6cc] px-5 py-2.5 border-l-4 border-[#F4C430] text-xs font-bold tracking-[0.15em] uppercase hover:bg-[#F4C430] hover:text-[#1a1500] transition-all text-left shadow-xl"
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
          className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-gradient-to-br from-[#860603] to-[#4a0301] border-2 border-[#F4C430]/50 shadow-2xl flex items-center justify-center hover:scale-105 transition-transform"
        >
          <span className="material-symbols-outlined text-[#F4C430] text-3xl md:text-4xl">
            {showSuggestions ? 'close' : 'explore'}
          </span>
        </button>
      </div>

      {/* Writing Basin */}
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
            className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-gradient-to-br from-[#503f00] to-[#1a1500] border-2 border-[#F4C430]/50 shadow-2xl flex items-center justify-center hover:scale-105 transition-transform"
          >
            <span className="material-symbols-outlined text-[#F4C430] text-3xl md:text-4xl">edit_note</span>
          </button>
        ) : (
          <div className="bg-[#1a1500]/95 backdrop-blur-md px-6 py-4 rounded-full border border-[#F4C430]/35 shadow-2xl w-full">
            <form onSubmit={handleSend} className="flex items-center gap-4">
              <input
                ref={inputRef}
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Inscribe decree..."
                className="flex-1 bg-transparent text-[#f5e6cc] font-headline text-xl md:text-2xl focus:outline-none italic placeholder:opacity-30"
              />
              <button
                type="submit"
                aria-label="Send inquiry"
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
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[400] bg-gradient-to-r from-[#860603] via-[#503f00] to-[#860603] text-[#f5e6cc] px-10 py-4 rounded-full shadow-2xl border-2 border-[#F4C430]/60 font-headline italic text-xl flex items-center gap-4">
          <span className="material-symbols-outlined text-[#F4C430] text-3xl">verified</span>
          {confirmation}
        </div>
      )}
    </div>
  );
}
