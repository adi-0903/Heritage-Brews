import React, { useState, useEffect, useCallback } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

export default function Rewards() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [tiers, setTiers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchRewardsData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const tiersData = await api.get('rewards/tiers/');
      const tierList = Array.isArray(tiersData) ? tiersData : tiersData?.results || [];
      setTiers(tierList);
    } catch (err) {
      console.error('Rewards data fetch failed:', err);
      setError('Unable to load loyalty tiers right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRewardsData();
  }, [fetchRewardsData]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-xs uppercase tracking-[0.22em] text-[#D5A044]/70">
          Consulting rewards ledger...
        </p>
      </div>
    );
  }

  return (
    <div className="text-[#F3E6D2] font-body pt-32 pb-28">
      <div className="max-w-screen-xl mx-auto px-6 sm:px-10">
        {/* Header */}
        <header className="pb-14 border-b border-[#D5A044]/20">
          <p className="text-[11px] uppercase tracking-[0.26em] text-[#D5A044]/75 mb-4">
            चाय परिवार · Loyalty Registry
          </p>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <h1 className="font-headline text-5xl sm:text-7xl font-normal tracking-tight leading-none">
              Tea Token <span className="italic text-[#D5A044]">Treasury</span>
            </h1>
            <p className="text-sm text-[#F3E6D2]/70 max-w-md leading-relaxed">
              Earn tokens automatically upon every delivered order and redeem credits directly at checkout.
            </p>
          </div>
        </header>

        {/* Patron Status */}
        <section className="py-14 border-b border-[#D5A044]/20">
          {isAuthenticated && user ? (
            <div className="space-y-10 hb-frame p-8 sm:p-10">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
                <div className="space-y-2">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#D5A044]/70">
                    Patron #{String(user.id).padStart(3, '0')} · {user.username}
                  </p>
                  <div className="flex items-baseline gap-10">
                    <div>
                      <span className="font-headline text-5xl sm:text-6xl text-[#D5A044] tabular-nums">
                        {user.tokens || 0}
                      </span>
                      <span className="text-xs uppercase tracking-[0.18em] text-[#F3E6D2]/60 ml-2">
                        Tokens
                      </span>
                    </div>
                    <div className="border-l border-[#D5A044]/20 pl-8">
                      <span className="text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/60 block">
                        Archival Standing
                      </span>
                      <span className="font-headline text-2xl text-[#F3E6D2]">
                        {user.loyalty_tier_display || 'New Patron'}
                      </span>
                    </div>
                  </div>
                </div>

                <Link
                  to="/profile"
                  className="self-start text-xs uppercase tracking-[0.18em] text-[#D5A044] underline underline-offset-4 decoration-[#D5A044]/40 hover:decoration-[#D5A044]"
                >
                  View Token Ledger →
                </Link>
              </div>

              {/* Ascension Bar */}
              <div className="space-y-4">
                <div className="flex justify-between text-xs uppercase tracking-[0.16em] text-[#F3E6D2]/65">
                  <span>Ascension Progress</span>
                  <span className="text-[#D5A044]">
                    {(user.next_tier_tokens || 0) === 0
                      ? 'Max Tier Achieved'
                      : `${user.next_tier_tokens} tokens to next tier`}
                  </span>
                </div>

                <div className="h-[2px] w-full bg-[#D5A044]/20">
                  <div
                    className="h-full bg-[#D5A044] transition-all duration-500"
                    style={{
                      width: `${(() => {
                        const t = user.tokens || 0;
                        if (t >= 15000) return 100;
                        if (t >= 5000) return 66.67 + ((t - 5000) / 10000) * 33.33;
                        if (t >= 1000) return 33.33 + ((t - 1000) / 4000) * 33.33;
                        return (t / 1000) * 33.33;
                      })()}%`,
                    }}
                  />
                </div>

                <div className="grid grid-cols-4 text-[11px] uppercase tracking-[0.14em] text-[#F3E6D2]/50">
                  {[
                    ['Naya', 0],
                    ['Brass', 1000],
                    ['Keeper', 5000],
                    ['Maharaja', 15000],
                  ].map(([name, threshold]) => (
                    <div key={name} className={(user.tokens || 0) >= threshold ? 'text-[#D5A044] font-medium' : ''}>
                      {name} ({threshold})
                    </div>
                  ))}
                </div>
              </div>

              {(user.tokens || 0) >= 100 && (
                <div className="border border-[#D5A044]/30 bg-[#180407]/60 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <p className="text-sm text-[#F3E6D2]/85">
                    Redeemable balance: <strong className="font-medium text-[#D5A044]">{Math.floor((user.tokens || 0) / 100) * 100} tokens</strong> ={' '}
                    <strong className="font-medium text-[#D5A044]">₹{Math.floor((user.tokens || 0) / 100) * 50} off</strong> at Checkout.
                  </p>
                  <Link
                    to="/checkout"
                    className="px-6 py-2.5 hb-btn-gold text-[11px] uppercase tracking-[0.18em] font-semibold"
                  >
                    Apply at Checkout
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <div className="hb-frame p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <h2 className="font-headline text-3xl font-normal">Sign in to view your token balance</h2>
                <p className="text-sm text-[#F3E6D2]/70 mt-1">
                  Track earned tokens, birthday credits, and checkout discounts.
                </p>
              </div>
              <Link
                to="/login"
                className="self-start px-8 py-3.5 hb-btn-gold text-[11px] uppercase tracking-[0.18em] font-semibold"
              >
                Identify as Patron
              </Link>
            </div>
          )}
        </section>

        {/* Tiers */}
        <section className="py-16 border-b border-[#D5A044]/20">
          <div className="mb-12">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#D5A044]/70 mb-2">Lineage Ranks</p>
            <h2 className="font-headline text-4xl font-normal">
              The Four <span className="italic text-[#D5A044]">Ascensions</span>
            </h2>
          </div>

          {error ? (
            <div className="py-10 space-y-4">
              <p className="text-sm text-[#F3E6D2]/75">{error}</p>
              <button
                type="button"
                onClick={fetchRewardsData}
                className="px-5 py-2 border border-[#D5A044] text-[#D5A044] text-[11px] uppercase tracking-[0.18em]"
              >
                Retry
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-y border-[#D5A044]/20">
              {tiers.map((tier, idx) => {
                const isAchieved = user && (user.tokens || 0) >= tier.min_tokens;
                return (
                  <div
                    key={tier.id || tier.slug}
                    className={`py-8 lg:px-7 first:lg:pl-0 last:lg:pr-0 border-b lg:border-b-0 border-[#D5A044]/18 flex flex-col justify-between gap-6 ${
                      idx < tiers.length - 1 ? 'lg:border-r lg:border-[#D5A044]/18' : ''
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#D5A044]/70">
                        <span className="font-headline italic text-base">{['I', 'II', 'III', 'IV'][idx]}</span>
                        {isAchieved && <span className="text-[#D5A044] font-medium">Unlocked</span>}
                      </div>
                      <div>
                        <h3 className="font-headline text-2xl font-normal text-[#F3E6D2]">{tier.name}</h3>
                        <p className="text-xs uppercase tracking-[0.16em] text-[#D5A044]/75 mt-1 tabular-nums">
                          {tier.min_tokens}+ Tokens
                        </p>
                      </div>
                      <p className="text-sm text-[#F3E6D2]/68 leading-relaxed">{tier.description}</p>
                    </div>

                    <ul className="space-y-2 pt-4 border-t border-[#D5A044]/14 text-xs text-[#F3E6D2]/78">
                      {tier.perks?.map((perk, pIdx) => (
                        <li key={pIdx} className="flex items-start gap-2">
                          <span className="text-[#D5A044]/60">—</span>
                          <span>{perk}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* How to Earn */}
        <section className="pt-16">
          <div className="grid grid-cols-1 md:grid-cols-3 border-y border-[#D5A044]/20">
            <div className="md:col-span-2 py-8 md:pr-10 md:border-r border-[#D5A044]/18 space-y-2">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#D5A044]/70">Earn Rate</p>
              <h3 className="font-headline text-3xl font-normal text-[#F3E6D2]">₹100 Spent = 1 Tea Token</h3>
              <p className="text-sm text-[#F3E6D2]/70">
                Tokens are credited automatically once your order is delivered and settled.
              </p>
            </div>
            <div className="py-8 md:pl-10 space-y-2">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#D5A044]/70">Annual Gift</p>
              <h3 className="font-headline text-3xl font-normal text-[#D5A044] tabular-nums">100 Tokens</h3>
              <p className="text-sm text-[#F3E6D2]/70">Complimentary birthday credit for registered patrons.</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
