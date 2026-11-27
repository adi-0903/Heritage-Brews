import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import api from '../api';

const FALLBACK_TIERS = [
  {
    title: 'Novice Sommelier',
    price: '3999.00',
    billing_cycle: 'Per Annum',
    heritage_level: 1,
    features: [
      'Standard Archive Gallery Access',
      'Basic Weather Telemetry',
      'Seasonal Newsletters',
      'Community Forum Access',
    ],
    slug: 'novice',
    discount_percentage: '10.00',
  },
  {
    title: 'Grandmaster Legacy',
    price: '6999.00',
    billing_cycle: 'Per Annum',
    heritage_level: 2,
    features: [
      'Unlimited Acquisition Vault Access',
      'High-Fidelity Macro Imagery',
      'Lunar Plucking Priority',
      'Real-time Weather Syncing',
      'Personal Sommelier Consultations',
    ],
    slug: 'grandmaster',
    discount_percentage: '20.00',
  },
  {
    title: 'Estate Sovereign',
    price: '13599.00',
    billing_cycle: 'Per Annum',
    heritage_level: 3,
    features: [
      'Direct Estate Lineage Access',
      'Early Harvest Allocation',
      'Exclusive Archive Hallmarking',
      'VIP Private Estates Visiting',
      'Ultra-Rare Batch Preservation',
    ],
    slug: 'sovereign',
    discount_percentage: '30.00',
  },
];

export default function Premium() {
  const { user } = useAuth();
  const [tiers, setTiers] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addItem } = useCart();
  const navigate = useNavigate();

  const fetchTiers = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('memberships/tiers/');
      const list = Array.isArray(response) ? response : response?.results || [];
      setTiers(list.length > 0 ? list : FALLBACK_TIERS);
    } catch (error) {
      console.error('Failed to fetch tiers:', error);
      setTiers(FALLBACK_TIERS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTiers();
  }, [fetchTiers]);

  const handlePurchase = (tier) => {
    const numericPrice = parseFloat(String(tier.price).replace(/,/g, '')) || 0;
    addItem({
      id: `MEMB-${tier.slug}`,
      cartKey: `membership_${tier.slug}`,
      slug: tier.slug,
      name: `${tier.title} Membership`,
      price: numericPrice,
      image: '/images/royal_seal.webp',
      type: 'membership',
    });
    navigate('/checkout');
  };

  return (
    <div className="bg-[#0d0a08] min-h-screen text-[#fcf9ee] font-serif relative overflow-hidden">
      {/* Heritage Background */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img
          src="/images/premium_lineage_backdrop_1775924148863.webp"
          className="w-full h-full object-cover opacity-35 saturate-[0.5] contrast-[1.1]"
          alt="Himalayan Heritage"
          fetchPriority="high"
          decoding="async"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0d0a08] via-transparent to-[#0d0a08]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0d0a08] via-transparent to-[#0d0a08]" />
      </div>

      <header className="relative z-10 pt-32 pb-20 text-center px-6">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8 inline-flex items-center gap-4">
            <span className="w-12 h-[1px] bg-[#F4C430]/40" />
            <span className="font-label text-sm text-[#F4C430] uppercase tracking-[0.6em] font-black">
              Membership Lineage
            </span>
            <span className="w-12 h-[1px] bg-[#F4C430]/40" />
          </div>
          <h1 className="font-headline text-6xl md:text-8xl text-white uppercase tracking-tighter leading-none mb-8">
            THE GRANDMASTER <br />{' '}
            <span className="text-[#F4C430] italic font-light">PORTAL</span>
          </h1>
          <p className="font-serif text-[#dcd4c3] text-xl md:text-2xl italic opacity-85 max-w-2xl mx-auto leading-relaxed">
            &quot;Elevate your lineage to gain exclusive access to the world&apos;s most guarded tea specimens and real-time archival telemetry.&quot;
          </p>
        </div>
      </header>

      <section className="relative z-10 max-w-7xl mx-auto px-6 pb-36">
        {loading ? (
          <div className="text-center py-20 text-[#F4C430] font-headline text-2xl italic animate-pulse">
            Loading Royal Lineages...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {tiers.map((tier) => {
              const isActive = user?.profile?.active_membership?.slug === tier.slug;
              const discountPct = parseInt(tier.discount_percentage, 10) || 0;
              return (
                <div
                  key={tier.slug}
                  className={`relative group bg-[#1a1510]/80 border transition-all duration-500 p-10 flex flex-col ${
                    isActive
                      ? 'border-[#F4C430] shadow-[0_0_40px_rgba(244,196,48,0.2)] md:scale-105 z-20'
                      : tier.heritage_level === 2
                      ? 'border-[#F4C430]/50 shadow-2xl md:scale-105 z-20'
                      : 'border-white/10 hover:border-[#F4C430]/35 z-10'
                  }`}
                >
                  {isActive && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#F4C430] text-[#120e0a] px-6 py-1.5 font-black text-[10px] uppercase tracking-widest shadow-xl flex items-center gap-2 whitespace-nowrap">
                      <span className="material-symbols-outlined text-[14px]">verified</span>
                      Your Active Lineage
                    </div>
                  )}
                  {!isActive && tier.heritage_level === 2 && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#F4C430] text-[#120e0a] px-6 py-1.5 font-black text-[10px] uppercase tracking-widest shadow-xl whitespace-nowrap">
                      Recommended Lineage
                    </div>
                  )}

                  <div className="mb-10">
                    <h3 className="font-headline text-3xl text-white uppercase mb-4 tracking-tight">
                      {tier.title}
                    </h3>
                    <div className="flex items-baseline gap-2 mb-4">
                      <span className="text-4xl md:text-5xl text-[#F4C430] font-light">
                        ₹{Number(parseFloat(String(tier.price).replace(/,/g, ''))).toLocaleString('en-IN')}
                      </span>
                      <span className="text-[10px] text-[#dcd4c3]/50 uppercase font-black tracking-widest">
                        / {tier.billing_cycle}
                      </span>
                    </div>

                    {discountPct > 0 && (
                      <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#F4C430]/10 border border-[#F4C430]/30 rounded-full">
                        <span className="material-symbols-outlined text-[#F4C430] text-[16px]">sell</span>
                        <span className="text-xs font-black uppercase tracking-wider text-[#F4C430]">
                          {discountPct}% Exclusive Discount
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex-grow space-y-5 mb-12">
                    <div className="text-[10px] text-[#F4C430]/60 uppercase tracking-widest font-black border-b border-white/10 pb-3">
                      Archival Privileges
                    </div>
                    {tier.features?.map((feature, idx) => (
                      <div key={idx} className="flex items-start gap-3 text-[#dcd4c3]/85">
                        <span className="material-symbols-outlined text-[#F4C430] text-[18px]">
                          verified
                        </span>
                        <span className="text-[15px] italic leading-tight">{feature}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => !isActive && handlePurchase(tier)}
                    disabled={isActive}
                    className={`w-full py-5 font-label uppercase text-xs tracking-[0.35em] font-black transition-all ${
                      isActive
                        ? 'bg-[#F4C430]/10 border border-[#F4C430] text-[#F4C430] cursor-default'
                        : tier.heritage_level === 2
                        ? 'bg-[#F4C430] text-[#120e0a] hover:bg-white'
                        : 'border border-[#F4C430]/35 text-[#F4C430] hover:bg-[#F4C430] hover:text-[#120e0a]'
                    }`}
                  >
                    {isActive ? 'Current Lineage Obtained' : 'Acquire Lineage'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-24 p-12 bg-[#1a1510]/80 border border-white/10 backdrop-blur-md text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <span className="material-symbols-outlined text-8xl">workspace_premium</span>
          </div>
          <h3 className="font-headline text-3xl md:text-4xl text-white uppercase mb-6">
            Corporate &amp; Legacy Gifting
          </h3>
          <p className="font-serif text-[#dcd4c3] text-lg md:text-xl italic opacity-85 max-w-3xl mx-auto mb-8">
            Elevate your entire organization&apos;s sensory experience. We offer bespoke heritage packages for corporate archival access.
          </p>
          <button
            type="button"
            onClick={() => navigate('/sanctuary')}
            className="px-10 py-4 border border-white/25 text-white font-label uppercase text-xs tracking-[0.3em] hover:bg-white hover:text-[#120e0a] transition-all"
          >
            Consult with an Archivist
          </button>
        </div>
      </section>
    </div>
  );
}
