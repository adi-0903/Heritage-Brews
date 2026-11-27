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
      setError('Unable to load gift curations right now. Please try again.');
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
    <div className="min-h-screen bg-[#F5F2EB] text-[#1C1917] font-body pt-32 pb-28">
      {/* Header */}
      <header className="max-w-screen-xl mx-auto px-6 sm:px-10 pb-14 border-b border-[#1C1917]/15">
        <p className="text-[11px] uppercase tracking-[0.24em] text-[#1C1917]/50 mb-4">
          Curated Gifting
        </p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <h1 className="font-headline text-5xl sm:text-7xl font-normal tracking-tight leading-none">
            Curations &amp; Hampers
          </h1>
          <p className="text-sm text-[#1C1917]/65 max-w-md leading-relaxed">
            Hand-packed boxes wrapped in unbleached handmade paper and woven jute, ready for ceremonial and personal gifting.
          </p>
        </div>
      </header>

      {/* Hampers Grid */}
      <section className="max-w-screen-xl mx-auto px-6 sm:px-10 pt-16">
        {loading ? (
          <div className="py-24 text-center text-xs uppercase tracking-[0.22em] text-[#1C1917]/55">
            Loading curations...
          </div>
        ) : error ? (
          <div className="max-w-md mx-auto py-16 text-center space-y-4 border border-[#1C1917]/15 p-8">
            <p className="text-sm text-[#1C1917]/75">{error}</p>
            <button
              type="button"
              onClick={fetchGifts}
              className="px-6 py-2.5 bg-[#1C1917] text-[#F5F2EB] text-[11px] uppercase tracking-[0.18em]"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
            {hampers.map((hamper) => {
              const outOfStock = hamper.stock_quantity === 0;
              return (
                <div
                  key={hamper.id}
                  className="flex flex-col justify-between border border-[#1C1917]/15 bg-[#F5F2EB]"
                >
                  <div>
                    <div className="aspect-[4/5] w-full overflow-hidden border-b border-[#1C1917]/12 bg-[#1C1917]/[0.03] relative">
                      <img
                        src={resolveImageSrc(hamper.image || hamper.image_url, '/images/shahi_diwali_ai.webp')}
                        alt={hamper.name}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          e.currentTarget.src = '/images/shahi_diwali_ai.webp';
                        }}
                        className={`w-full h-full object-cover ${outOfStock ? 'grayscale opacity-45' : ''}`}
                      />
                    </div>

                    <div className="p-6 space-y-3">
                      <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-[#1C1917]/50">
                        <span>{hamper.occasion || 'Occasion'}</span>
                        {outOfStock && <span>Unavailable</span>}
                      </div>

                      <div className="flex justify-between items-baseline gap-3">
                        <h2 className="font-headline text-2xl font-normal text-[#1C1917]">
                          {hamper.name}
                        </h2>
                        <span className="text-sm tabular-nums text-[#1C1917] flex-shrink-0">
                          ₹{hamper.price}
                        </span>
                      </div>

                      <p className="text-sm text-[#1C1917]/65 leading-relaxed line-clamp-3">
                        {hamper.description}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-2">
                    <button
                      type="button"
                      onClick={() => handleAddHamper(hamper)}
                      disabled={outOfStock}
                      className={`w-full py-3.5 text-[11px] uppercase tracking-[0.18em] font-medium transition-colors ${
                        outOfStock
                          ? 'border border-[#1C1917]/15 text-[#1C1917]/35 cursor-not-allowed'
                          : 'bg-[#1C1917] text-[#F5F2EB] hover:opacity-85'
                      }`}
                    >
                      {outOfStock ? 'Sold Out' : 'Add to Bag'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Bespoke CTA */}
        <div className="mt-20 pt-12 border-t border-[#1C1917]/15 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h3 className="font-headline text-3xl font-normal">Prefer a custom blend?</h3>
            <p className="text-sm text-[#1C1917]/65 mt-1">
              Compose your own spiced masala chai ratios in the atelier before adding to a hamper.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/chai-masala')}
            className="self-start md:self-auto px-8 py-3.5 border border-[#1C1917] text-[#1C1917] hover:bg-[#1C1917] hover:text-[#F5F2EB] transition-colors text-[11px] uppercase tracking-[0.18em]"
          >
            Compose Custom Blend
          </button>
        </div>
      </section>
    </div>
  );
}
