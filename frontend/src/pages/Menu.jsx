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
      setError('The Royal Kitchen is currently preparing. Please try again shortly.');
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

  if (loading) {
    return (
      <div className="min-h-screen bg-[#120e0a] flex items-center justify-center">
        <div className="text-[#F4C430] font-headline text-2xl animate-pulse italic">
          Opening the Ledger of Offerings...
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#120e0a] min-h-screen relative text-[#e5e2d8] font-serif">
      {/* Subtle Ambient Texture */}
      <div className="absolute inset-0 pointer-events-none indian-pattern-bg z-0" />

      {/* Menu Header Hero */}
      <section className="h-[70vh] relative flex items-center justify-center overflow-hidden border-b-[12px] border-double border-[#F4C430]/20 max-h-[760px]">
        <div className="absolute inset-0 z-0">
          <img
            className="w-full h-full object-cover"
            src="/images/premium_menu_hero.webp"
            alt="Masala chai pouring"
            fetchPriority="high"
            decoding="async"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1a1510]/90 via-transparent to-[#1a1510]/60" />
        </div>

        <div className="relative z-10 text-center px-8 py-14 mt-16 max-w-4xl bg-[#120e0a]/75 backdrop-blur-md border border-[#F4C430]/30 shadow-[0_30px_60px_rgba(0,0,0,0.6)]">
          <div className="absolute -inset-4 border-[6px] border-double border-[#F4C430]/20 pointer-events-none" />
          <span className="text-[#F4C430] font-headline text-lg md:text-xl tracking-[0.4em] uppercase mb-6 font-bold border-b border-[#F4C430]/20 pb-4 inline-block px-8">
            The Ledger of Offerings
          </span>
          <h1 className="text-5xl md:text-8xl font-headline text-[#e5e2d8] font-bold tracking-tighter mb-6">
            The Royal Menu
          </h1>
          <p className="text-lg md:text-xl px-4 md:px-0 text-[#c4b5a2] font-body italic leading-relaxed">
            From the misty hills of Darjeeling to the shade-grown estates of Coorg.
            <br /> Select your brews and royal accompaniments below.
          </p>
        </div>
        <div className="absolute bottom-0 left-0 w-full h-12 bg-gradient-to-t from-[#120e0a] to-transparent z-20" />
      </section>

      {/* Error State */}
      {error && (
        <div className="max-w-xl mx-auto mt-16 p-8 border border-red-900/50 bg-red-900/10 text-center text-[#c4b5a2] font-body italic space-y-4">
          <p>{error}</p>
          <button
            type="button"
            onClick={fetchMenuData}
            className="px-6 py-2 border border-[#F4C430]/40 text-[#F4C430] text-xs uppercase tracking-widest hover:bg-[#F4C430] hover:text-[#120e0a] transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {/* Menu Categories Container */}
      <section className="py-24 px-8 max-w-screen-xl mx-auto space-y-24 relative z-10">
        {categories.map((category) => (
          <div key={category.id}>
            <div className="flex items-center gap-6 mb-12 border-b border-[#F4C430]/20 pb-4">
              <span className="material-symbols-outlined text-4xl text-[#F4C430]">
                {category.icon || 'star'}
              </span>
              <h2 className="text-3xl md:text-5xl font-headline font-bold text-[#e5e2d8]">
                {category.name}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              {category.products &&
                category.products.map((product) => {
                  const outOfStock = product.stock_quantity === 0;
                  const justAdded = addedId === product.id;
                  return (
                    <div key={product.id} className="flex gap-6 group">
                      <div className="w-32 h-32 flex-shrink-0 relative overflow-hidden rounded-sm shadow-md border border-[#F4C430]/10 bg-[#1a1510]">
                        <img
                          src={resolveImageSrc(product.image)}
                          alt={product.name}
                          loading="lazy"
                          decoding="async"
                          width="128"
                          height="128"
                          className={`w-full h-full object-cover transition-transform duration-500 ${outOfStock
                            ? 'grayscale brightness-[0.2] opacity-50 scale-95'
                            : 'group-hover:scale-110'
                            }`}
                          onError={(e) => {
                            e.currentTarget.src = '/images/loose_tea_leaves.webp';
                          }}
                        />
                        {outOfStock && (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/45">
                            <div className="border-y border-[#F4C430]/40 text-[#F4C430] text-[10px] font-black px-4 py-1.5 uppercase tracking-[0.3em] transform -rotate-12 bg-black/75">
                              Archived
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex-1 flex flex-col justify-between">
                        <div className="flex-grow">
                          <div className="flex justify-between items-start mb-2 gap-3">
                            <h3
                              className={`font-headline text-xl transition-colors duration-300 ${outOfStock ? 'text-[#e5e2d8]/30' : 'text-[#e5e2d8]'
                                }`}
                            >
                              {product.name}
                            </h3>
                            <span
                              className={`font-serif whitespace-nowrap transition-colors duration-300 ${outOfStock ? 'text-[#F4C430]/20' : 'text-[#F4C430]'
                                }`}
                            >
                              ₹{product.price}
                            </span>
                          </div>
                          <p
                            className={`text-sm font-serif line-clamp-2 transition-colors duration-300 ${outOfStock ? 'text-[#c4b5a2]/20' : 'text-[#c4b5a2]'
                              }`}
                          >
                            {product.description}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAdd(product)}
                          disabled={outOfStock}
                          className={`self-start mt-4 border px-5 py-2 text-xs uppercase tracking-widest font-bold transition-all flex items-center gap-2 ${outOfStock
                            ? 'bg-red-950/60 border-red-500/40 text-red-200 cursor-not-allowed'
                            : justAdded
                              ? 'bg-[#F4C430] border-[#F4C430] text-[#120e0a]'
                              : 'bg-[#120e0a] border-[#F4C430]/30 text-[#e5e2d8] hover:bg-[#F4C430] hover:text-[#120e0a]'
                            }`}
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            {outOfStock ? 'lock' : justAdded ? 'check' : 'add_shopping_cart'}
                          </span>
                          {outOfStock
                            ? 'ARCHIVE LOCKED'
                            : justAdded
                              ? 'ADDED TO BASKET'
                              : 'ADD TO COLLECTION'}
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
