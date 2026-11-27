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
      <div className="min-h-screen bg-[#F5F2EB] flex items-center justify-center">
        <p className="text-xs uppercase tracking-[0.22em] text-[#1C1917]/55">
          Loading rewards ledger...
        </p>
      </div>
    );
  }

  return (
    <div className="bg-[#F5F2EB] text-[#1C1917] font-body pt-32 pb-28">
      <div className="max-w-screen-xl mx-auto px-6 sm:px-10">
        {/* Header */}
        <header className="pb-14 border-b border-[#1C1917]/15">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#1C1917]/50 mb-4">
            Chai Parivar · Loyalty Program
          </p>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <h1 className="font-headline text-5xl sm:text-7xl font-normal tracking-tight leading-none">
              Tea Token Registry
            </h1>
            <p className="text-sm text-[#1C1917]/65 max-w-md leading-relaxed">
              Earn tokens automatically with every delivered order and redeem balances directly at checkout.
            </p>
          </div>
        </header>

        {/* Patron Status */}
        <section className="py-14 border-b border-[#1C1917]/15">
          {isAuthenticated && user ? (
            <div className="space-y-10">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
                <div className="space-y-2">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#1C1917]/50">
                    Patron #{String(user.id).padStart(3, '0')} · {user.username}
                  </p>
                  <div className="flex items-baseline gap-10">
                    <div>
                      <span className="font-headline text-5xl sm:text-6xl tabular-nums">
                        {user.tokens || 0}
                      </span>
                      <span className="text-xs uppercase tracking-[0.18em] text-[#1C1917]/55 ml-2">
                        Tokens
                      </span>
                    </div>
                    <div className="border-l border-[#1C1917]/15 pl-8">
                      <span className="text-[10px] uppercase tracking-[0.18em] text-[#1C1917]/45 block">
                        Current Standing
                      </span>
                      <span className="font-headline text-2xl">
                        {user.loyalty_tier_display || 'New Patron'}
                      </span>
                    </div>
                  </div>
                </div>

                <Link
                  to="/profile"
                  className="self-start text-xs uppercase tracking-[0.18em] underline underline-offset-4 decoration-[#1C1917]/30 hover:decoration-[#1C1917]"
                >
                  View Token Ledger →
                </Link>
              </div>

              {/* Ascension Bar */}
              <div className="space-y-4">
                <div className="flex justify-between text-xs uppercase tracking-[0.16em] text-[#1C1917]/60">
                  <span>Tier Progress</span>
                  <span>
                    {(user.next_tier_tokens || 0) === 0
                      ? 'Max Tier Achieved'
                      : `${user.next_tier_tokens} tokens to next tier`}
                  </span>
                </div>

                <div className="h-[2px] w-full bg-[#1C1917]/15">
                  <div
                    className="h-full bg-[#1C1917] transition-all duration-500"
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

                <div className="grid grid-cols-4 text-[11px] uppercase tracking-[0.14em] text-[#1C1917]/55">
                  {[
                    ['Naya', 0],
                    ['Brass', 1000],
                    ['Keeper', 5000],
                    ['Maharaja', 15000],
                  ].map(([name, threshold]) => (
                    <div key={name} className={(user.tokens || 0) >= threshold ? 'text-[#1C1917] font-medium' : ''}>
                      {name} ({threshold})
                    </div>
                  ))}
                </div>
              </div>

              {(user.tokens || 0) >= 100 && (
                <div className="border border-[#1C1917]/20 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <p className="text-sm text-[#1C1917]/80">
                    Redeemable balance: <strong className="font-medium">{Math.floor((user.tokens || 0) / 100) * 100} tokens</strong> ={' '}
                    <strong className="font-medium">₹{Math.floor((user.tokens || 0) / 100) * 50} off</strong> at Checkout.
                  </p>
                  <Link
                    to="/checkout"
                    className="px-6 py-2.5 bg-[#1C1917] text-[#F5F2EB] text-[11px] uppercase tracking-[0.18em]"
                  >
                    Redeem at Checkout
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <h2 className="font-headline text-3xl font-normal">Sign in to view your token balance</h2>
                <p className="text-sm text-[#1C1917]/65 mt-1">
                  Track earned points, birthday credits, and checkout discounts.
                </p>
              </div>
              <Link
                to="/login"
                className="self-start px-8 py-3.5 bg-[#1C1917] text-[#F5F2EB] text-[11px] uppercase tracking-[0.18em]"
              >
                Sign In
              </Link>
            </div>
          )}
        </section>

        {/* Tiers */}
        <section className="py-16 border-b border-[#1C1917]/15">
          <div className="mb-12">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#1C1917]/50 mb-2">Standing</p>
            <h2 className="font-headline text-4xl font-normal">The Four Tiers</h2>
          </div>

          {error ? (
            <div className="py-10 space-y-4">
              <p className="text-sm text-[#1C1917]/70">{error}</p>
              <button
                type="button"
                onClick={fetchRewardsData}
                className="px-5 py-2 border border-[#1C1917] text-[11px] uppercase tracking-[0.18em]"
              >
                Retry
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-t border-[#1C1917]/15">
              {tiers.map((tier, idx) => {
                const isAchieved = user && (user.tokens || 0) >= tier.min_tokens;
                return (
                  <div
                    key={tier.id || tier.slug}
                    className={`py-8 lg:px-7 first:lg:pl-0 last:lg:pr-0 border-b lg:border-b-0 border-[#1C1917]/12 flex flex-col justify-between gap-6 ${
                      idx < tiers.length - 1 ? 'lg:border-r lg:border-[#1C1917]/12' : ''
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#1C1917]/45">
                        <span>0{idx + 1}</span>
                        {isAchieved && <span className="text-[#1C1917] font-medium">Unlocked</span>}
                      </div>
                      <div>
                        <h3 className="font-headline text-2xl font-normal">{tier.name}</h3>
                        <p className="text-xs uppercase tracking-[0.16em] text-[#1C1917]/55 mt-1 tabular-nums">
                          {tier.min_tokens}+ Tokens
                        </p>
                      </div>
                      <p className="text-sm text-[#1C1917]/65 leading-relaxed">{tier.description}</p>
                    </div>

                    <ul className="space-y-2 pt-4 border-t border-[#1C1917]/10 text-xs text-[#1C1917]/75">
                      {tier.perks?.map((perk, pIdx) => (
                        <li key={pIdx} className="flex items-start gap-2">
                          <span className="text-[#1C1917]/40">—</span>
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
          <div className="grid grid-cols-1 md:grid-cols-3 border-t border-[#1C1917]/15">
            <div className="md:col-span-2 py-8 md:pr-10 md:border-r border-[#1C1917]/12 space-y-2">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#1C1917]/50">Earn Rate</p>
              <h3 className="font-headline text-3xl font-normal">₹100 Spent = 1 Tea Token</h3>
              <p className="text-sm text-[#1C1917]/65">
                Tokens are credited automatically once your order is delivered and settled.
              </p>
            </div>
            <div className="py-8 md:pl-10 space-y-2">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#1C1917]/50">Annual Gift</p>
              <h3 className="font-headline text-3xl font-normal tabular-nums">100 Tokens</h3>
              <p className="text-sm text-[#1C1917]/65">Complimentary birthday credit for registered patrons.</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
