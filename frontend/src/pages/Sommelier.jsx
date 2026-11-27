import React, { useState, useEffect, useCallback } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import ArchivistsAI from '../components/ArchivistsAI';
import { resolveImageSrc } from '../utils/image';

const FALLBACK_CURATIONS = [
  {
    id: 'heritage-silver',
    name: 'Heritage Silver',
    slug: 'heritage-silver',
    price: 4999,
    image: '/images/heritage_silver_box.webp',
    tagline: 'The Masterclass Box',
    stock_quantity: 10,
    features: [
      '2x 250g Rare Estate Blend',
      '2x Traditional Handcrafted Cups',
      'Handcrafted Brass Measuring Spoon',
      "Sommelier's Archival Journal",
      'Masterclass Tasting Guide',
      'Traditional Gift Packaging',
    ],
  },
  {
    id: 'shahi-brass',
    name: 'Shahi Brass',
    slug: 'shahi-brass',
    price: 7999,
    image: '/images/shahi_brass_box.webp',
    badge_text: 'Flagship',
    tagline: 'The Complete Tasting Kit',
    stock_quantity: 10,
    features: [
      '4x 500g Rare Estate Reserves',
      '4x Traditional Handcrafted Cups',
      'Handcrafted Brass Canister',
      'Complete Heritage Cupping Kit',
      "Sommelier's Hardbound Journal",
      'Private Virtual Consultation',
    ],
  },
];

export default function Sommelier() {
  const [plans, setPlans] = useState([]);
  const { addItem, toggleCart } = useCart();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const activeMembership = user?.profile?.active_membership;

  const fetchCurations = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.get('catalog/curations/');
      const curationsArray = Array.isArray(data) ? data : data?.results || [];
      const displayCurations = curationsArray.length > 0 ? curationsArray : FALLBACK_CURATIONS;

      const enhanced = displayCurations.map((c) => {
        if (c.slug === 'heritage-silver') {
          return {
            ...c,
            image: c.image || '/images/heritage_silver_box.webp',
            tagline: c.tagline || 'The Masterclass Box',
          };
        }
        if (c.slug === 'shahi-brass') {
          return {
            ...c,
            image: c.image || '/images/shahi_brass_box.webp',
            tagline: c.tagline || 'The Complete Tasting Kit',
          };
        }
        return c;
      });
      setPlans(enhanced);
    } catch (err) {
      console.error("The Sommelier's archive is unreachable:", err);
      setError('Showing curated masterclass highlights.');
      setPlans(FALLBACK_CURATIONS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurations();
  }, [fetchCurations]);

  const calculateLineagePrice = (originalPrice) => {
    const numeric = Number(originalPrice) || 0;
    if (!activeMembership || !activeMembership.discount_percentage) return numeric;
    const discountRate = parseFloat(activeMembership.discount_percentage) / 100;
    return Math.round(numeric * (1 - discountRate) * 100) / 100;
  };

  const handleAcquire = (curation) => {
    addItem({
      id: curation.id,
      slug: curation.slug,
      cartKey: `curation_${curation.id}`,
      type: 'curation',
      name: curation.name,
      price: Number(curation.price) || 0,
      stock_quantity: curation.stock_quantity,
      image: resolveImageSrc(curation.image, '/images/brass_tea_canister.webp'),
      category: 'Heritage Curation',
    });
    toggleCart();
  };

  return (
    <div className="bg-[#F5F2EB] text-[#1C1917] pt-32 pb-28 min-h-screen font-body">
      <ArchivistsAI />

      {/* Header */}
      <header className="max-w-screen-xl mx-auto px-6 sm:px-10 pb-16 border-b border-[#1C1917]/15">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#1C1917]/50">
              Curated Masterclass
            </p>
            <h1 className="font-headline text-5xl sm:text-7xl font-normal tracking-tight leading-none">
              The Sommelier&apos;s Curation
            </h1>
            <p className="text-base text-[#1C1917]/70 max-w-lg leading-relaxed">
              A complete tasting kit pairing rare estate harvests, handcrafted brass vessels, and tasting notes from our Tea Sommelier.
            </p>
            {error && <p className="text-xs text-[#1C1917]/60">{error}</p>}
          </div>

          <div className="lg:col-span-5">
            <div className="aspect-[4/3] w-full overflow-hidden border border-[#1C1917]/12 bg-[#1C1917]/[0.03]">
              <img
                alt="Heritage Brews Master Sommelier"
                className="w-full h-full object-cover"
                src="/images/master_sommelier.webp"
                fetchPriority="high"
                decoding="async"
              />
            </div>
          </div>
        </div>
      </header>

      {/* Curation Boxes */}
      <section className="max-w-screen-xl mx-auto px-6 sm:px-10 py-20 border-b border-[#1C1917]/15">
        {loading ? (
          <div className="py-20 text-center text-xs uppercase tracking-[0.2em] text-[#1C1917]/55">
            Loading curations...
          </div>
        ) : (
          <div className="space-y-16">
            {plans.map((plan, index) => {
              const outOfStock = plan.stock_quantity === 0;
              return (
                <div
                  key={plan.id}
                  className={`border border-[#1C1917]/15 grid grid-cols-1 lg:grid-cols-12 ${
                    index % 2 === 1 ? 'lg:[&>*:first-child]:order-2' : ''
                  }`}
                >
                  <div className="lg:col-span-5 aspect-[4/3] lg:aspect-auto overflow-hidden bg-[#1C1917]/[0.03] border-b lg:border-b-0 lg:border-r border-[#1C1917]/12">
                    <img
                      src={resolveImageSrc(plan.image, '/images/heritage_silver_box.webp')}
                      alt={plan.name}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        e.currentTarget.src = '/images/heritage_silver_box.webp';
                      }}
                      className={`w-full h-full object-cover ${outOfStock ? 'grayscale opacity-45' : ''}`}
                    />
                  </div>

                  <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-between gap-8">
                    <div>
                      <div className="flex items-center justify-between gap-4 mb-3">
                        <span className="text-[10px] uppercase tracking-[0.2em] text-[#1C1917]/50">
                          {plan.tagline || 'The Masterclass Box'}
                        </span>
                        {plan.badge_text && !outOfStock && (
                          <span className="px-3 py-1 border border-[#1C1917]/25 text-[10px] uppercase tracking-[0.18em]">
                            {plan.badge_text}
                          </span>
                        )}
                      </div>

                      <h2 className="font-headline text-3xl sm:text-5xl font-normal text-[#1C1917] mb-8">
                        {plan.name}
                      </h2>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 border-t border-[#1C1917]/10 pt-6">
                        {plan.features?.map((feature, i) => (
                          <p key={i} className="text-sm text-[#1C1917]/75 flex items-start gap-2.5">
                            <span className="text-[#1C1917]/40">—</span>
                            <span>{feature}</span>
                          </p>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pt-6 border-t border-[#1C1917]/12">
                      <div>
                        {activeMembership && activeMembership.discount_percentage ? (
                          <div className="flex items-baseline gap-3">
                            <span className="font-headline text-4xl tabular-nums">
                              ₹{calculateLineagePrice(plan.price).toLocaleString('en-IN')}
                            </span>
                            <span className="text-xs line-through text-[#1C1917]/40 tabular-nums">
                              ₹{Number(plan.price).toLocaleString('en-IN')}
                            </span>
                          </div>
                        ) : (
                          <span className="font-headline text-4xl tabular-nums">
                            ₹{Number(plan.price).toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAcquire(plan)}
                        disabled={outOfStock}
                        className={`px-8 py-4 text-[11px] uppercase tracking-[0.18em] font-medium transition-colors ${
                          outOfStock
                            ? 'border border-[#1C1917]/15 text-[#1C1917]/35 cursor-not-allowed'
                            : 'bg-[#1C1917] text-[#F5F2EB] hover:opacity-85'
                        }`}
                      >
                        {outOfStock ? 'Sold Out' : 'Add Masterclass'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Unboxing Overview (Typography-led, zero image clutter) */}
      <section className="max-w-screen-xl mx-auto px-6 sm:px-10 pt-20">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#1C1917]/50 mb-3">Inside Every Box</p>
        <h2 className="font-headline text-4xl font-normal mb-12">The Unboxing Ritual</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 border-t border-[#1C1917]/12">
          {[
            ['01', 'Vacuum-Sealed Harvests', 'Loose-leaf single-estate flushes packed directly at origin to preserve alpine aromatics.'],
            ['02', "The Sommelier's Notes", 'Steeping temperature, water ratios, and origin annotations printed on archival cotton stock.'],
            ['03', 'Brass & Earth Vessel', 'Functional handcrafted brass spoons or canisters designed to age naturally with everyday use.'],
          ].map(([num, title, desc], idx) => (
            <div
              key={num}
              className={`py-8 md:px-8 first:md:pl-0 last:md:pr-0 ${
                idx < 2 ? 'md:border-r md:border-[#1C1917]/12' : ''
              }`}
            >
              <span className="text-[11px] tracking-[0.2em] text-[#1C1917]/45 block mb-4 tabular-nums">{num}</span>
              <h3 className="font-headline text-2xl font-normal mb-2">{title}</h3>
              <p className="text-sm text-[#1C1917]/65 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
