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
      'High-Fidelity Harvest Notes',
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
      'Exclusive Batch Numbering',
      'Private Estates Visiting',
      'Rare Harvest Preservation',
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
    <div className="min-h-screen text-[#F3E6D2] font-body pt-32 pb-28">
      <div className="max-w-screen-xl mx-auto px-6 sm:px-10">
        {/* Header */}
        <header className="pb-14 border-b border-[#D5A044]/20">
          <p className="text-[11px] uppercase tracking-[0.26em] text-[#D5A044]/75 mb-4">
            Annual Patronage
          </p>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <h1 className="font-headline text-5xl sm:text-7xl font-normal tracking-tight leading-none">
              The Grandmaster <span className="italic text-[#D5A044]">Portal</span>
            </h1>
            <p className="text-sm text-[#F3E6D2]/70 max-w-md leading-relaxed">
              Unlock private single-estate vault allocations, standing privileges across all offerings, and private tasting reservations.
            </p>
          </div>
        </header>

        {/* Tiers */}
        <section className="py-16 border-b border-[#D5A044]/20">
          {loading ? (
            <div className="py-20 text-center text-xs uppercase tracking-[0.22em] text-[#D5A044]/70">
              Loading lineages...
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {tiers.map((tier) => {
                const isActive = user?.profile?.active_membership?.slug === tier.slug;
                const discountPct = parseInt(tier.discount_percentage, 10) || 0;
                const highlighted = isActive || tier.heritage_level === 2;

                return (
                  <div
                    key={tier.slug}
                    className={`p-8 sm:p-10 flex flex-col justify-between transition-colors ${
                      highlighted
                        ? 'hb-frame border-[#D5A044]/55'
                        : 'hb-frame'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] mb-6 text-[#D5A044]/75">
                        <span>Level 0{tier.heritage_level}</span>
                        {isActive ? (
                          <span className="font-semibold text-[#D5A044]">Active Plan</span>
                        ) : tier.heritage_level === 2 ? (
                          <span className="font-semibold text-[#D5A044]">Recommended</span>
                        ) : null}
                      </div>

                      <h2 className="font-headline text-3xl font-normal mb-4 text-[#F3E6D2]">{tier.title}</h2>

                      <div className="flex items-baseline gap-2 mb-4">
                        <span className="font-headline text-4xl text-[#D5A044] tabular-nums">
                          ₹{Number(parseFloat(String(tier.price).replace(/,/g, ''))).toLocaleString('en-IN')}
                        </span>
                        <span className="text-[10px] uppercase tracking-[0.18em] text-[#F3E6D2]/55">
                          / {tier.billing_cycle}
                        </span>
                      </div>

                      {discountPct > 0 && (
                        <p className="text-xs uppercase tracking-[0.16em] mb-8 text-[#D5A044]">
                          {discountPct}% Standing Privilege
                        </p>
                      )}

                      <ul className="space-y-3 pt-6 border-t border-[#D5A044]/16 text-sm text-[#F3E6D2]/80">
                        {tier.features?.map((feature, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <span className="text-[#D5A044]/60">—</span>
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => !isActive && handlePurchase(tier)}
                      disabled={isActive}
                      className={`w-full mt-10 py-3.5 text-[11px] uppercase tracking-[0.18em] font-semibold transition-all ${
                        isActive
                          ? 'opacity-60 border border-[#D5A044]/45 text-[#D5A044] cursor-default'
                          : highlighted
                            ? 'hb-btn-gold'
                            : 'border border-[#D5A044]/45 text-[#D5A044] hover:bg-[#D5A044] hover:text-[#180407]'
                      }`}
                    >
                      {isActive ? 'Current Membership' : 'Acquire Lineage'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Corporate Gifting */}
        <section className="pt-16 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#D5A044]/70 mb-2">
              Institutional &amp; Corporate
            </p>
            <h3 className="font-headline text-3xl font-normal italic text-[#D5A044]">Corporate &amp; Legacy Gifting</h3>
            <p className="text-sm text-[#F3E6D2]/70 mt-1 max-w-xl">
              Tailored tea allocations and seasonal gifting programs for studios, hotels, and private offices.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/sanctuary')}
            className="self-start md:self-auto px-8 py-3.5 border border-[#D5A044]/50 text-[#D5A044] hover:bg-[#D5A044] hover:text-[#180407] transition-colors text-[11px] uppercase tracking-[0.18em]"
          >
            Consult the Archivist
          </button>
        </section>
      </div>
    </div>
  );
}
