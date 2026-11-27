import React, { useState, useEffect, useCallback } from 'react';
import { useCart } from '../context/CartContext';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { resolveImageSrc } from '../utils/image';

export default function Gifts() {
  const { addItem, toggleCart } = useCart();
  const navigate = useNavigate();
  const [hampers, setHampers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchGifts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.get('catalog/gifts/');
      const hampersArray = Array.isArray(data) ? data : data?.results || [];
      setHampers(hampersArray);
    } catch (err) {
      console.error('Failed to fetch gift hampers:', err);
      setError('Unable to unveil our Gift Hampers right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGifts();
  }, [fetchGifts]);

  const handleAddHamper = (hamper) => {
    addItem({
      ...hamper,
      type: 'hamper',
      cartKey: `hamper_${hamper.id}`,
    });
    toggleCart();
  };

  return (
    <div className="min-h-screen font-serif bg-[#fcf9ee] text-[#1c1c15]">
      <style>{`
        .hero-gradient {
          background: linear-gradient(to bottom, rgba(28, 28, 21, 0.4), rgba(28, 28, 21, 0.9));
        }
        .ornate-title::before, .ornate-title::after {
          content: '❦';
          margin: 0 20px;
          color: #F4C430;
          font-size: 0.8em;
        }
        .hamper-card-border {
          border: 1px solid #7b5800;
          outline: 4px solid #f1eee3;
          outline-offset: -8px;
        }
      `}</style>

      {/* Hero Section */}
      <section className="relative h-[620px] flex items-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            className="w-full h-full object-cover grayscale-[0.2] sepia-[0.3]"
            src="/images/royal_haveli_courtyard.webp"
            alt="Curated Gifts"
            fetchPriority="high"
            decoding="async"
          />
          <div className="absolute inset-0 hero-gradient" />
        </div>
        <div className="relative z-10 px-8 md:px-24 w-full flex flex-col items-center text-center">
          <span className="text-[#F4C430] font-headline text-xl tracking-[0.3em] uppercase mb-4 opacity-90">
            The Art of Giving
          </span>
          <h1 className="text-5xl md:text-7xl font-headline text-white font-bold tracking-tighter leading-tight mb-8 max-w-4xl">
            Traditions Curated. <br />Memories Preserved.
          </h1>
          <div className="w-24 h-[2px] bg-[#F4C430] mb-8" />
          <p className="text-xl md:text-2xl text-white/90 font-body italic max-w-3xl leading-relaxed">
            In our heritage, to gift is to share a piece of your soul. We&apos;ve preserved this ancient art by hand-weaving stories of warmth, prosperity, and respect into each of our artisanal hampers.
          </p>
        </div>
      </section>

      {/* Gifts & Hampers Section */}
      <section className="py-28 bg-[#A52A2A] relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-10 pointer-events-none mughal-pattern"
          style={{ backgroundImage: 'radial-gradient(#F4C430 1px, transparent 1px)' }}
        />

        <div className="max-w-screen-2xl mx-auto px-8 relative z-10">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-7xl font-headline text-[#F4C430] font-bold tracking-tight ornate-title">
              उपहार — Gift a Tradition
            </h2>
            <div className="w-48 h-[2px] bg-[#F4C430]/40 mx-auto mt-8 flex items-center justify-center">
              <span className="bg-[#A52A2A] px-4">
                <span
                  className="material-symbols-outlined text-[#F4C430]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  card_giftcard
                </span>
              </span>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-20 text-[#F4C430] italic font-headline text-2xl tracking-widest animate-pulse">
              Unveiling Curations...
            </div>
          ) : error ? (
            <div className="text-center py-16 text-[#fcf9ee] space-y-4">
              <p className="italic text-xl">{error}</p>
              <button
                type="button"
                onClick={fetchGifts}
                className="px-6 py-2 border border-[#F4C430] text-[#F4C430] text-xs uppercase tracking-widest hover:bg-[#F4C430] hover:text-[#410000]"
              >
                Retry
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {hampers.map((hamper) => {
                const outOfStock = hamper.stock_quantity === 0;
                return (
                  <div
                    key={hamper.id}
                    className="bg-[#fcf9ee] flex flex-col h-full hamper-card-border group"
                  >
                    <div className="relative h-64 overflow-hidden bg-[#1a1510]">
                      <img
                        src={resolveImageSrc(hamper.image || hamper.image_url, '/images/shahi_diwali_ai.webp')}
                        alt={hamper.name}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          e.currentTarget.src = '/images/shahi_diwali_ai.webp';
                        }}
                        className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 ${
                          outOfStock ? 'grayscale brightness-[0.2] contrast-[1.1]' : ''
                        }`}
                      />
                      <div className="absolute top-4 right-4 z-10">
                        <span
                          className={`px-4 py-1 text-[10px] uppercase tracking-[0.2em] font-bold shadow-md ${
                            outOfStock ? 'bg-black border border-white/20 text-white' : 'bg-white text-[#890000]'
                          }`}
                        >
                          {outOfStock ? 'Sealed' : hamper.occasion}
                        </span>
                      </div>
                      {outOfStock && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20 bg-black/45">
                          <div className="bg-black/90 border-y border-[#F4C430]/40 px-8 py-3 transform rotate-3 flex flex-col items-center">
                            <span className="text-[#F4C430] uppercase tracking-[0.5em] text-xs font-black">
                              Archive Sealed
                            </span>
                            <span className="text-gray-400 text-[9px] uppercase tracking-[0.3em] mt-1">
                              Reserve Depleted
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="p-8 flex flex-col flex-grow justify-between">
                      <div>
                        <div className="flex justify-between items-start mb-4 gap-2">
                          <h3
                            className={`font-headline text-2xl font-bold uppercase tracking-tight ${
                              outOfStock ? 'text-gray-400' : 'text-[#2a2a2a]'
                            }`}
                          >
                            {hamper.name}
                          </h3>
                          <span
                            className={`font-headline text-xl font-bold whitespace-nowrap ${
                              outOfStock ? 'text-red-900/30' : 'text-[#890000]'
                            }`}
                          >
                            ₹{hamper.price}
                          </span>
                        </div>
                        <p
                          className={`text-sm mb-6 line-clamp-2 leading-relaxed ${
                            outOfStock ? 'text-gray-400' : 'text-gray-600'
                          }`}
                        >
                          {hamper.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddHamper(hamper)}
                        disabled={outOfStock}
                        className={`w-full py-4 font-headline text-lg tracking-wide transition-all flex items-center justify-center gap-2 ${
                          outOfStock
                            ? 'bg-red-900/70 text-white cursor-not-allowed border border-red-500/40'
                            : 'bg-[#890000] text-white hover:bg-[#ac2014] group-hover:shadow-lg'
                        }`}
                      >
                        <span className="material-symbols-outlined text-sm">
                          {outOfStock ? 'lock' : 'shopping_cart'}
                        </span>
                        {outOfStock ? 'GIFT VAULT SEALED' : 'Add to Cart'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-20 text-center relative z-10 w-full flex justify-center pb-12">
            <button
              type="button"
              onClick={() => navigate('/chai-masala')}
              className="px-16 py-5 border-2 border-[#F4C430] text-[#F4C430] bg-[#890000] font-headline text-2xl font-bold hover:bg-[#F4C430] hover:text-[#410000] transition-all duration-300 shadow-[0_0_20px_rgba(244,196,48,0.2)]"
            >
              Customize Your Hamper
            </button>
          </div>

          <div className="mt-8 border-t border-[#F4C430]/30 pt-8 text-center relative z-10">
            <p className="text-[#F4C430]/90 font-body italic text-[13px] tracking-[0.2em] uppercase font-semibold">
              Complementary royal wrapping in handmade paper and eco-friendly jute packaging.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
