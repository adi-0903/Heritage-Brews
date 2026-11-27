import React, { useState, useEffect, useCallback } from 'react';
import api from '../api';
import { useCart } from '../context/CartContext';
import { resolveImageSrc } from '../utils/image';

export default function Menu() {
  const { addItem } = useCart();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [addedId, setAddedId] = useState(null);
  const [activeCategory, setActiveCategory] = useState('all');

  const fetchMenuData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.get('catalog/categories/');
      const list = Array.isArray(data) ? data : data?.results || [];
      const dbCategories = list.filter(
        (cat) => cat.name !== 'Curations & Gifts' && cat.name !== 'The Estate Vault'
      );
      setCategories(dbCategories);
      setError(null);
    } catch (err) {
      console.error('Menu loading failed:', err);
      setError('Unable to load offerings right now. Please try again shortly.');
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMenuData();
  }, [fetchMenuData]);

  const handleAdd = (product) => {
    addItem({ ...product, type: 'product' });
    setAddedId(product.id);
    setTimeout(() => {
      setAddedId((prev) => (prev === product.id ? null : prev));
    }, 1200);
  };

  const visibleCategories =
    activeCategory === 'all'
      ? categories
      : categories.filter((c) => String(c.id) === String(activeCategory));

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-xs uppercase tracking-[0.24em] text-[#D5A044]/75">
          Opening the ledger...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-[#F3E6D2] font-body pt-32 pb-28">
      {/* Header */}
      <header className="max-w-screen-xl mx-auto px-6 sm:px-10 pb-14">
        <div className="flex items-center gap-4 text-[11px] uppercase tracking-[0.26em] text-[#D5A044]/85 mb-4">
          <span>The Ledger of Offerings</span>
          <span className="h-px w-16 bg-gradient-to-r from-[#D5A044]/75 to-transparent" />
        </div>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <h1 className="font-headline text-5xl sm:text-7xl font-normal tracking-tight leading-none">
            <span className="text-[#F3E6D2]">Teas, Roasts &amp; </span>
            <span className="italic text-[#D5A044]">Sweets</span>
          </h1>
          <p className="text-sm text-[#F3E6D2]/72 max-w-md leading-relaxed">
            Small-batch Darjeeling leaves, shade-grown Coorg coffee, and traditional confections prepared daily in brass vessels.
          </p>
        </div>

        {/* Category Pills */}
        {categories.length > 0 && (
          <div className="flex flex-wrap gap-3 mt-10">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`px-5 py-2 text-[11px] uppercase tracking-[0.16em] transition-colors ${
                activeCategory === 'all'
                  ? 'hb-btn-gold font-semibold'
                  : 'hb-btn-outline text-[#F3E6D2]/80'
              }`}
            >
              All Offerings
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-5 py-2 text-[11px] uppercase tracking-[0.16em] transition-colors ${
                  String(activeCategory) === String(cat.id)
                    ? 'hb-btn-gold font-semibold'
                    : 'hb-btn-outline text-[#F3E6D2]/80'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}
        <div className="hb-horizon mt-12 opacity-75" />
      </header>

      {/* Error */}
      {error && (
        <div className="max-w-lg mx-auto mt-10 p-8 hb-frame text-center space-y-4">
          <p className="text-sm text-[#F3E6D2]/80">{error}</p>
          <button
            type="button"
            onClick={fetchMenuData}
            className="px-6 py-2.5 hb-btn-gold text-[11px] uppercase tracking-[0.18em] font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Categories */}
      <section className="max-w-screen-xl mx-auto px-6 sm:px-10 pt-10 space-y-20">
        {visibleCategories.map((category) => (
          <div key={category.id}>
            <div className="flex items-baseline justify-between border-b border-[#D5A044]/22 pb-4 mb-10">
              <h2 className="font-headline text-3xl sm:text-4xl font-normal text-[#D5A044]">
                {category.name}
              </h2>
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#F3E6D2]/55 tabular-nums">
                {category.products?.length || 0} selections
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {category.products?.map((product) => {
                const outOfStock = product.stock_quantity === 0;
                const justAdded = addedId === product.id;

                return (
                  <div
                    key={product.id}
                    className="hb-frame p-5 flex gap-5 items-start"
                  >
                    <div className="w-24 h-24 sm:w-28 sm:h-28 flex-shrink-0 rounded-xl border border-[#D5A044]/28 bg-[#180407] overflow-hidden">
                      <img
                        src={resolveImageSrc(product.image)}
                        alt={product.name}
                        loading="lazy"
                        decoding="async"
                        width="112"
                        height="112"
                        className={`w-full h-full object-cover ${outOfStock ? 'grayscale opacity-35' : 'brightness-[0.92]'}`}
                        onError={(e) => {
                          e.currentTarget.src = '/images/loose_tea_leaves.webp';
                        }}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline gap-4 mb-1.5">
                        <h3 className={`font-headline text-2xl font-normal ${outOfStock ? 'text-[#F3E6D2]/40' : 'text-[#F3E6D2]'}`}>
                          {product.name}
                        </h3>
                        <span className={`font-body text-sm tabular-nums whitespace-nowrap font-semibold ${outOfStock ? 'text-[#D5A044]/35' : 'text-[#D5A044]'}`}>
                          ₹{product.price}
                        </span>
                      </div>
                      <p className={`text-sm leading-relaxed line-clamp-2 mb-4 ${outOfStock ? 'text-[#F3E6D2]/35' : 'text-[#F3E6D2]/68'}`}>
                        {product.description}
                      </p>

                      <button
                        type="button"
                        onClick={() => handleAdd(product)}
                        disabled={outOfStock}
                        className={`px-5 py-2 text-[11px] uppercase tracking-[0.16em] transition-colors ${
                          outOfStock
                            ? 'rounded-full border border-[#D5A044]/15 text-[#F3E6D2]/35 cursor-not-allowed'
                            : justAdded
                              ? 'hb-btn-gold font-semibold'
                              : 'hb-btn-outline text-[#D5A044]'
                        }`}
                      >
                        {outOfStock ? 'Sold Out' : justAdded ? 'Added to Bag' : 'Add to Selection'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
