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
      setError('Unable to unveil our gift curations right now. Please try again.');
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
    <div className="min-h-screen text-[#F3E6D2] font-body pt-32 pb-28">
      {/* Header */}
      <header className="max-w-screen-xl mx-auto px-6 sm:px-10 pb-14">
        <div className="flex items-center gap-4 text-[11px] uppercase tracking-[0.26em] text-[#D5A044]/85 mb-4">
          <span>उपहार · The Art of Giving</span>
          <span className="h-px w-16 bg-gradient-to-r from-[#D5A044]/75 to-transparent" />
        </div>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <h1 className="font-headline text-5xl sm:text-7xl font-normal tracking-tight leading-none">
            Curations &amp; <span className="italic text-[#D5A044]">Hampers</span>
          </h1>
          <p className="text-sm text-[#F3E6D2]/72 max-w-md leading-relaxed">
            Artisanal keepsake trunks wrapped in handmade cotton paper and woven jute, preserving warmth and hospitality.
          </p>
        </div>
        <div className="hb-horizon mt-12 opacity-75" />
      </header>

      {/* Hampers Grid */}
      <section className="max-w-screen-xl mx-auto px-6 sm:px-10 pt-8">
        {loading ? (
          <div className="py-24 text-center text-xs uppercase tracking-[0.22em] text-[#D5A044]/70">
            Unveiling curations...
          </div>
        ) : error ? (
          <div className="max-w-md mx-auto py-16 text-center space-y-4 hb-frame p-8">
            <p className="text-sm text-[#F3E6D2]/80">{error}</p>
            <button
              type="button"
              onClick={fetchGifts}
              className="px-6 py-2.5 hb-btn-gold text-[11px] uppercase tracking-[0.18em] font-semibold"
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
                  className="flex flex-col justify-between hb-frame overflow-hidden"
                >
                  <div>
                    <div className="aspect-[4/5] w-full overflow-hidden border-b border-[#D5A044]/18 bg-[#180407]">
                      <img
                        src={resolveImageSrc(hamper.image || hamper.image_url, '/images/shahi_diwali_ai.webp')}
                        alt={hamper.name}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          e.currentTarget.src = '/images/shahi_diwali_ai.webp';
                        }}
                        className={`w-full h-full object-cover ${outOfStock ? 'grayscale opacity-35' : 'brightness-[0.92]'}`}
                      />
                    </div>

                    <div className="p-6 space-y-3">
                      <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/75">
                        <span>{hamper.occasion || 'Heritage'}</span>
                        {outOfStock && <span>Archive Sealed</span>}
                      </div>

                      <div className="flex justify-between items-baseline gap-3">
                        <h2 className="font-headline text-2xl font-normal text-[#F3E6D2]">
                          {hamper.name}
                        </h2>
                        <span className="text-sm tabular-nums text-[#D5A044] flex-shrink-0 font-semibold">
                          ₹{hamper.price}
                        </span>
                      </div>

                      <p className="text-sm text-[#F3E6D2]/68 leading-relaxed line-clamp-3">
                        {hamper.description}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-2">
                    <button
                      type="button"
                      onClick={() => handleAddHamper(hamper)}
                      disabled={outOfStock}
                      className={`w-full py-3.5 text-[11px] uppercase tracking-[0.18em] font-semibold transition-opacity ${
                        outOfStock
                          ? 'rounded-full border border-[#D5A044]/15 text-[#F3E6D2]/35 cursor-not-allowed'
                          : 'hb-btn-gold'
                      }`}
                    >
                      {outOfStock ? 'Sold Out' : 'Add to Selection'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Bespoke CTA */}
        <div className="mt-16 hb-frame p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h3 className="font-headline text-3xl font-normal italic text-[#D5A044]">Prefer a bespoke spice blend?</h3>
            <p className="text-sm text-[#F3E6D2]/72 mt-1">
              Compose custom cardamom, saffron, and ginger ratios before sealing your gift trunk.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/chai-masala')}
            className="self-start md:self-auto px-8 py-3.5 hb-btn-outline text-[11px] uppercase tracking-[0.18em] font-medium"
          >
            Compose Custom Blend →
          </button>
        </div>
      </section>
    </div>
  );
}
