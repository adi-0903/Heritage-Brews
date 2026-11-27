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
      setError('Unable to load the menu right now. Please try again shortly.');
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
      <div className="min-h-screen bg-[#F5F2EB] flex items-center justify-center">
        <p className="text-xs uppercase tracking-[0.22em] text-[#1C1917]/60">
          Loading offerings...
        </p>
      </div>
    );
  }

  return (
    <div className="bg-[#F5F2EB] min-h-screen text-[#1C1917] font-body pt-32 pb-28">
      {/* Header */}
      <header className="max-w-screen-xl mx-auto px-6 sm:px-10 pb-12 border-b border-[#1C1917]/15">
        <p className="text-[11px] uppercase tracking-[0.24em] text-[#1C1917]/50 mb-4">
          Daily Offerings
        </p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <h1 className="font-headline text-5xl sm:text-7xl font-normal tracking-tight leading-none">
            Teas, Roasts &amp; Sweets
          </h1>
          <p className="text-sm text-[#1C1917]/65 max-w-md leading-relaxed">
            Small-batch Darjeeling leaves, shade-grown Coorg coffee, and traditional confections prepared fresh each morning.
          </p>
        </div>

        {/* Category Filter Tabs */}
        {categories.length > 0 && (
          <div className="flex flex-wrap gap-3 mt-10">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`px-4 py-2 text-[11px] uppercase tracking-[0.18em] border transition-colors ${
                activeCategory === 'all'
                  ? 'bg-[#1C1917] text-[#F5F2EB] border-[#1C1917]'
                  : 'border-[#1C1917]/20 text-[#1C1917]/70 hover:border-[#1C1917]'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-4 py-2 text-[11px] uppercase tracking-[0.18em] border transition-colors ${
                  String(activeCategory) === String(cat.id)
                    ? 'bg-[#1C1917] text-[#F5F2EB] border-[#1C1917]'
                    : 'border-[#1C1917]/20 text-[#1C1917]/70 hover:border-[#1C1917]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Error State */}
      {error && (
        <div className="max-w-lg mx-auto mt-16 p-8 border border-[#1C1917]/20 text-center space-y-4">
          <p className="text-sm text-[#1C1917]/75">{error}</p>
          <button
            type="button"
            onClick={fetchMenuData}
            className="px-6 py-2.5 bg-[#1C1917] text-[#F5F2EB] text-[11px] uppercase tracking-[0.18em]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Categories List */}
      <section className="max-w-screen-xl mx-auto px-6 sm:px-10 pt-16 space-y-20">
        {visibleCategories.map((category) => (
          <div key={category.id}>
            <div className="flex items-baseline justify-between border-b border-[#1C1917]/15 pb-4 mb-10">
              <h2 className="font-headline text-3xl sm:text-4xl font-normal text-[#1C1917]">
                {category.name}
              </h2>
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#1C1917]/45 tabular-nums">
                {category.products?.length || 0} selections
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10">
              {category.products?.map((product) => {
                const outOfStock = product.stock_quantity === 0;
                const justAdded = addedId === product.id;

                return (
                  <div
                    key={product.id}
                    className="flex gap-5 pb-8 border-b border-[#1C1917]/10 items-start"
                  >
                    <div className="w-24 h-24 sm:w-28 sm:h-28 flex-shrink-0 border border-[#1C1917]/12 bg-[#1C1917]/[0.03] overflow-hidden">
                      <img
                        src={resolveImageSrc(product.image)}
                        alt={product.name}
                        loading="lazy"
                        decoding="async"
                        width="112"
                        height="112"
                        className={`w-full h-full object-cover ${outOfStock ? 'grayscale opacity-40' : ''}`}
                        onError={(e) => {
                          e.currentTarget.src = '/images/loose_tea_leaves.webp';
                        }}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline gap-4 mb-1.5">
                        <h3 className={`font-headline text-2xl font-normal ${outOfStock ? 'text-[#1C1917]/40' : 'text-[#1C1917]'}`}>
                          {product.name}
                        </h3>
                        <span className={`font-body text-sm tabular-nums whitespace-nowrap ${outOfStock ? 'text-[#1C1917]/40' : 'text-[#1C1917]'}`}>
                          ₹{product.price}
                        </span>
                      </div>
                      <p className={`text-sm leading-relaxed line-clamp-2 mb-4 ${outOfStock ? 'text-[#1C1917]/35' : 'text-[#1C1917]/65'}`}>
                        {product.description}
                      </p>

                      <button
                        type="button"
                        onClick={() => handleAdd(product)}
                        disabled={outOfStock}
                        className={`px-4 py-2 text-[11px] uppercase tracking-[0.16em] border transition-colors ${
                          outOfStock
                            ? 'border-[#1C1917]/15 text-[#1C1917]/35 cursor-not-allowed'
                            : justAdded
                              ? 'bg-[#1C1917] text-[#F5F2EB] border-[#1C1917]'
                              : 'border-[#1C1917]/30 text-[#1C1917] hover:bg-[#1C1917] hover:text-[#F5F2EB]'
                        }`}
                      >
                        {outOfStock ? 'Sold Out' : justAdded ? 'Added' : 'Add to Bag'}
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
