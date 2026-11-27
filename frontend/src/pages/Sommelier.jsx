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
    icon: 'military_tech',
    tagline: 'The Masterclass Box',
    stock_quantity: 10,
    features: [
      '2x 250g Rare Estate Blend',
      '2x Traditional Handcrafted Cups',
      'Handcrafted Brass Measuring Spoon',
      "Sommelier's Archival Journal",
      'Masterclass Tasting Guide',
      'Traditional Royal Gift Box',
    ],
  },
  {
    id: 'shahi-brass',
    name: 'Shahi Brass',
    slug: 'shahi-brass',
    price: 7999,
    image: '/images/shahi_brass_box.webp',
    icon: 'workspace_premium',
    badge_text: 'Royal Circle',
    tagline: 'The Ultimate Heritage Kit',
    stock_quantity: 10,
    features: [
      '4x 500g Rare Estate Reserves',
      '4x Traditional Handcrafted Cups',
      'Authentic Handcrafted Brass Canister',
      'Complete Heritage Cupping Kit',
      "Grand Sommelier's Hardbound Journal",
      'Sommelier Virtual Consultation',
      'Exquisite Royal Velvet-Lined Packaging',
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
            tagline: c.tagline || 'The Ultimate Heritage Kit',
          };
        }
        return c;
      });
      setPlans(enhanced);
    } catch (err) {
      console.error("The Sommelier's archive is unreachable:", err);
      setError("Unable to reach the Sommelier's Vault. Showing curated highlights.");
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
    <div className="bg-[#120e0a] text-[#e5e2d8] pt-16 relative min-h-screen font-body">
      <ArchivistsAI />

      {/* Hero Section */}
      <section className="relative h-[75vh] min-h-[540px] flex items-center overflow-hidden z-10 border-b border-[#F4C430]/20">
        <div className="absolute inset-0 z-0">
          <img
            alt="The Master Sommelier"
            className="w-full h-full object-cover opacity-60"
            src="/images/master_sommelier.webp"
            fetchPriority="high"
            decoding="async"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#120e0a] via-[#120e0a]/70 to-transparent" />
        </div>
        <div className="container mx-auto px-8 md:px-12 relative z-10">
          <div className="max-w-2xl text-left">
            <span className="text-[#F4C430] font-headline italic text-xl mb-4 block tracking-wide">
              The Curated Masterclass
            </span>
            <h1 className="font-headline text-5xl md:text-8xl text-[#e5e2d8] font-bold leading-none tracking-tighter mb-8 uppercase">
              The Sommelier&apos;s <br />Curation
            </h1>
            <p className="text-[#c4b5a2] text-lg leading-relaxed max-w-lg mb-8">
              A one-time masterclass in Heritage tea brewing. Each box contains rare estate reserves, artisanal brass artifacts, and the Master Sommelier&apos;s direct guidance.
            </p>
          </div>
        </div>
      </section>

      {/* Curation Box Tiers */}
      <section className="py-28 container mx-auto px-8 md:px-12 relative z-10">
        <div className="text-center mb-20">
          <h2 className="font-headline text-4xl md:text-6xl text-[#e5e2d8] font-bold mb-4 tracking-tighter uppercase">
            Select Your Masterclass
          </h2>
          <div className="w-24 h-1 bg-[#F4C430] mx-auto" />
          {error && <p className="text-amber-300/80 text-sm italic mt-4">{error}</p>}
        </div>

        {loading ? (
          <div className="text-center py-20 text-[#F4C430] font-headline text-2xl italic animate-pulse">
            Unsealing Sommelier Curations...
          </div>
        ) : (
          <div className="max-w-7xl mx-auto space-y-16">
            {plans.map((plan, index) => {
              const outOfStock = plan.stock_quantity === 0;
              return (
                <div
                  key={plan.id}
                  className={`group relative bg-[#1c1511] border border-[#F4C430]/15 flex flex-col ${
                    index % 2 === 0 ? 'md:flex-row' : 'md:flex-row-reverse'
                  } items-stretch overflow-hidden transition-all duration-500 hover:border-[#F4C430]/40`}
                >
                  {/* Visual Wing */}
                  <div
                    className={`w-full md:w-[45%] relative overflow-hidden min-h-[340px] ${
                      outOfStock ? 'grayscale brightness-[0.2]' : ''
                    }`}
                  >
                    <img
                      src={resolveImageSrc(plan.image, '/images/heritage_silver_box.webp')}
                      alt={plan.name}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        e.currentTarget.src = '/images/heritage_silver_box.webp';
                      }}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    {outOfStock && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/50">
                        <div className="bg-black/90 border-y border-[#F4C430]/40 px-10 py-5 transform -rotate-12 flex flex-col items-center">
                          <span className="text-[#F4C430] uppercase tracking-[0.6em] text-xs font-black">
                            Archive Sealed
                          </span>
                          <span className="text-gray-400 text-[9px] uppercase tracking-[0.4em] mt-2">
                            Reserve Depleted
                          </span>
                        </div>
                      </div>
                    )}
                    <div className="absolute inset-0 border-[16px] border-[#1c1511] z-20 pointer-events-none" />
                    <div className="absolute inset-0 m-4 border border-[#F4C430]/10 z-20 pointer-events-none" />
                  </div>

                  {/* Descriptive Wing */}
                  <div className="w-full md:w-[55%] p-10 md:p-14 flex flex-col justify-center relative z-20">
                    {!outOfStock && plan.badge_text && (
                      <div className="inline-block self-start mb-6 bg-[#F4C430] text-[#1c1511] text-[10px] font-bold px-5 py-1.5 uppercase tracking-[0.35em]">
                        {plan.badge_text}
                      </div>
                    )}

                    <div className="mb-10">
                      <h3
                        className={`font-headline text-3xl md:text-5xl font-bold uppercase tracking-[0.15em] mb-3 ${
                          outOfStock ? 'text-[#e5e2d8]/25' : 'text-[#e5e2d8]'
                        }`}
                      >
                        {plan.name}
                      </h3>
                      <div className="flex items-center gap-4">
                        <div className="h-[1px] w-12 bg-[#F4C430]/40" />
                        <p className="italic font-serif text-xl tracking-wide text-[#F4C430]/90">
                          {plan.tagline || 'The Masterclass Box'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-5 mb-12">
                      {plan.features?.map((feature, i) => (
                        <div key={i} className="flex items-start gap-3">
                          <span className="material-symbols-outlined text-sm mt-1 text-[#F4C430]/70">
                            {outOfStock ? 'lock' : 'verified'}
                          </span>
                          <p className="font-serif text-base tracking-wide leading-relaxed text-[#d1cec3]/80">
                            {feature}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-auto flex flex-col md:flex-row items-start md:items-center gap-8">
                      <div>
                        {activeMembership && activeMembership.discount_percentage ? (
                          <>
                            <div className="flex items-center gap-3 mb-1">
                              <span className="line-through text-xl font-serif text-[#d1cec3]/40">
                                ₹{Number(plan.price).toLocaleString('en-IN')}
                              </span>
                              <span className="bg-[#F4C430]/10 text-[#F4C430] text-[9px] px-2 py-0.5 border border-[#F4C430]/20 tracking-[0.2em] font-bold">
                                LINEAGE REBATE
                              </span>
                            </div>
                            <div className="font-headline text-5xl font-bold tracking-tighter text-[#F4C430]">
                              ₹{calculateLineagePrice(plan.price).toLocaleString('en-IN')}
                            </div>
                          </>
                        ) : (
                          <div className="font-headline text-5xl font-bold tracking-tighter text-[#F4C430]">
                            ₹{Number(plan.price).toLocaleString('en-IN')}
                          </div>
                        )}
                        <div className="text-[10px] uppercase tracking-[0.4em] font-medium font-headline mt-1 text-[#F4C430]/50">
                          Commission Fee
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAcquire(plan)}
                        disabled={outOfStock}
                        className={`flex-grow w-full md:w-auto px-10 py-5 border uppercase tracking-[0.4em] text-xs font-bold transition-all shadow-xl ${
                          outOfStock
                            ? 'bg-red-950/80 border-red-500/50 text-white cursor-not-allowed'
                            : 'bg-transparent border-[#F4C430]/40 text-[#F4C430] hover:bg-[#F4C430] hover:text-[#1c1511]'
                        }`}
                      >
                        {outOfStock ? 'RESERVE LOCKED' : 'Acquire Masterclass'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* The Unboxing of Tradition */}
      <section className="py-28 bg-[#120e0a] relative overflow-hidden z-10 border-y border-[#F4C430]/10">
        <div className="absolute inset-0 indian-pattern-bg pointer-events-none" />
        <div className="container mx-auto px-8 md:px-12 relative z-10">
          <div className="flex flex-col lg:flex-row gap-20 items-center">
            <div className="lg:w-1/2">
              <h2 className="font-headline text-5xl md:text-7xl text-[#e5e2d8] font-bold mb-14 tracking-tighter leading-[0.9] uppercase">
                The Unboxing <br />of Tradition
              </h2>

              <div className="space-y-12">
                <div className="flex gap-8">
                  <div className="text-[#F4C430] font-headline text-3xl border-r border-[#F4C430]/30 pr-6 h-fit py-2">
                    01
                  </div>
                  <div>
                    <h4 className="font-headline text-2xl text-[#e5e2d8] font-bold uppercase mb-3 tracking-widest">
                      The Harvest Selection
                    </h4>
                    <p className="text-[#c4b5a2] leading-relaxed text-lg italic">
                      Premium loose-leaf flushes, hand-picked and vacuum sealed at the estate to preserve the terroir and the very breath of the mountains.
                    </p>
                  </div>
                </div>

                <div className="flex gap-8">
                  <div className="text-[#F4C430] font-headline text-3xl border-r border-[#F4C430]/30 pr-6 h-fit py-2">
                    02
                  </div>
                  <div>
                    <h4 className="font-headline text-2xl text-[#e5e2d8] font-bold uppercase mb-3 tracking-widest">
                      The Sommelier&apos;s Journal
                    </h4>
                    <p className="text-[#c4b5a2] leading-relaxed text-lg italic">
                      Hand-written notes on aged parchment, detailing the precise temperature, steep time, and the tea&apos;s ancestral lineage.
                    </p>
                  </div>
                </div>

                <div className="flex gap-8">
                  <div className="text-[#F4C430] font-headline text-3xl border-r border-[#F4C430]/30 pr-6 h-fit py-2">
                    03
                  </div>
                  <div>
                    <h4 className="font-headline text-2xl text-[#e5e2d8] font-bold uppercase mb-3 tracking-widest">
                      The Earth Artifact
                    </h4>
                    <p className="text-[#c4b5a2] leading-relaxed text-lg italic">
                      A handcrafted token of the soil—be it a terracotta tea light holder or a hand-etched brass measuring spoon.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:w-1/2 grid grid-cols-2 gap-6 relative">
              <div className="space-y-6 pt-12">
                <div className="overflow-hidden border border-[#F4C430]/20 shadow-2xl group">
                  <img
                    className="w-full aspect-square object-cover transition-transform duration-700 group-hover:scale-105"
                    src="/images/brass_tea_canister.webp"
                    alt="Handcrafted brass tea canister"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="overflow-hidden border border-[#F4C430]/20 shadow-2xl group">
                  <img
                    className="w-full aspect-[3/4] object-cover transition-transform duration-700 group-hover:scale-105"
                    src="/images/loose_tea_leaves.webp"
                    alt="Loose tea leaves harvest"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              </div>

              <div className="space-y-6">
                <div className="overflow-hidden border border-[#F4C430]/20 shadow-2xl group">
                  <img
                    className="w-full aspect-[3/4] object-cover transition-transform duration-700 group-hover:scale-105"
                    src="/images/aged_parchment.webp"
                    alt="Sommelier archival journal"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="overflow-hidden border border-[#F4C430]/20 shadow-2xl group">
                  <img
                    className="w-full aspect-square object-cover transition-transform duration-700 group-hover:scale-105"
                    src="/images/darjeeling_tea_1775770278908.webp"
                    alt="Darjeeling tea ritual"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
