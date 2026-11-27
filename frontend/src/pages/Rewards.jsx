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
      <div className="min-h-screen bg-[#120e0a] flex items-center justify-center">
        <div className="text-[#F4C430] font-headline text-2xl animate-pulse italic">
          Consulting the Royal Registers...
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#120e0a] text-[#fcf9ee] font-serif">
      <style>{`
        .pattern-jali {
          background-image: radial-gradient(rgba(244, 196, 48, 0.2) 1px, transparent 1px), radial-gradient(rgba(244, 196, 48, 0.2) 1px, transparent 1px);
          background-size: 20px 20px;
          background-position: 0 0, 10px 10px;
        }
      `}</style>

      {/* Hero Section */}
      <section className="relative h-[75vh] min-h-[520px] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            alt="Majestic Heritage Tea Estates"
            className="w-full h-full object-cover brightness-[0.4] saturate-[0.8]"
            src="/images/majestic_tea_estates.webp"
            fetchPriority="high"
            decoding="async"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#120e0a] via-transparent to-transparent" />
        </div>
        <div className="relative z-10 text-center px-6 max-w-4xl">
          <h1 className="font-headline text-5xl md:text-8xl text-[#fcf9ee] leading-tight tracking-tight mb-6">
            चाय परिवार — <br />
            <span className="italic font-light">Join the Heritage Family</span>
          </h1>
          <p className="font-body text-lg md:text-2xl text-[#dcd4c3] max-w-2xl mx-auto leading-relaxed opacity-90">
            Step into a royal lineage of connoisseurs. More than a rewards program, it is an invitation to the inner sanctum of tea mastery.
          </p>
          {!isAuthenticated && (
            <div className="mt-10">
              <Link
                to="/login"
                className="bg-gradient-to-r from-[#F4C430] to-[#d6aa54] text-[#120e0a] px-10 py-4 font-headline uppercase tracking-[0.2em] text-sm hover:brightness-110 transition-all shadow-xl inline-block font-bold"
              >
                Accept the Invitation
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Rewards Dashboard */}
      <section className="py-20 px-6 md:px-8 max-w-7xl mx-auto -mt-24 relative z-20">
        <div className="bg-[#1a1510]/90 backdrop-blur-md border border-[#F4C430]/30 p-8 md:p-16 relative overflow-hidden shadow-2xl">
          {isAuthenticated && user ? (
            <div className="relative z-10">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-16 gap-8">
                <div className="space-y-4">
                  <div className="inline-block px-4 py-1 border border-[#F4C430]/30 bg-[#F4C430]/10 text-[#F4C430] text-xs uppercase tracking-[0.4em] font-bold">
                    Heritage Patron ID: {String(user.id).padStart(3, '0')}
                  </div>
                  <h2 className="font-headline text-4xl md:text-6xl text-[#fcf9ee] leading-tight">
                    Namaste, <span className="text-[#F4C430] italic font-light">{user.username}</span>
                  </h2>
                  <div className="flex items-center gap-8 mt-6">
                    <div className="flex flex-col">
                      <span className="text-[#dcd4c3] text-xs uppercase tracking-widest mb-1 font-bold opacity-80">
                        Tea Tokens
                      </span>
                      <div className="flex items-center gap-3 text-[#F4C430]">
                        <span className="material-symbols-outlined text-4xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                          stars
                        </span>
                        <span className="font-headline text-5xl">{user.tokens || 0}</span>
                      </div>
                    </div>
                    <div className="h-14 w-[1px] bg-[#F4C430]/30" />
                    <div className="flex flex-col">
                      <span className="text-[#dcd4c3] text-xs uppercase tracking-widest mb-1 font-bold opacity-80">
                        Archival Standing
                      </span>
                      <span className="font-headline text-2xl md:text-3xl text-[#fcf9ee] uppercase tracking-tight">
                        {user.loyalty_tier_display || 'New Patron'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="p-6 border border-[#F4C430]/20 bg-[#0a0805]/70">
                  <p className="font-serif text-[#dcd4c3] text-base italic mb-4 leading-relaxed max-w-[260px]">
                    &quot;A journey of a thousand flushes begins with a single token.&quot;
                  </p>
                  <Link
                    to="/profile"
                    className="text-[#F4C430] hover:text-[#fcf9ee] text-xs uppercase tracking-[0.3em] font-bold transition-colors border-b border-[#F4C430]/30 pb-1"
                  >
                    View Token Ledger →
                  </Link>
                </div>
              </div>

              {/* Ascension Journey Map */}
              <div className="relative pt-10 pb-6">
                <div className="flex justify-between items-center mb-8">
                  <h4 className="font-headline text-base uppercase tracking-[0.3em] text-[#F4C430]/80">
                    Your Ascension Journey
                  </h4>
                  <span className="text-[#dcd4c3] text-xs uppercase tracking-widest font-bold">
                    {(user.next_tier_tokens || 0) === 0 ? (
                      <span className="text-[#F4C430] font-bold text-sm">Max Tier Achieved</span>
                    ) : (
                      <>
                        Next Milestone:{' '}
                        <span className="text-[#F4C430] font-bold text-sm">
                          {user.next_tier_tokens} Tokens away
                        </span>
                      </>
                    )}
                  </span>
                </div>

                <div className="relative h-[4px] bg-[#F4C430]/10 mb-14 rounded-full overflow-visible">
                  <div
                    className="absolute top-0 left-0 h-full bg-gradient-to-r from-[#d6aa54] via-[#F4C430] to-[#fcf9ee] transition-all duration-1000 rounded-full"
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
                  <div className="absolute inset-x-0 -top-[6px] flex justify-between items-center">
                    {['Naya', 'Brass', 'Keeper', 'Maharaja'].map((step, i) => {
                      const threshold = i === 0 ? 0 : i === 1 ? 1000 : i === 2 ? 5000 : 15000;
                      const isAchieved = (user.tokens || 0) >= threshold;
                      return (
                        <div key={step} className="flex flex-col items-center relative">
                          <div
                            className={`w-4 h-4 rounded-full border-2 z-30 ${isAchieved ? 'bg-[#F4C430] border-[#fcf9ee] scale-125' : 'bg-[#120e0a] border-[#F4C430]/50'
                              }`}
                          />
                          <div className="absolute top-7 flex flex-col items-center">
                            <span
                              className={`text-xs uppercase tracking-[0.2em] font-black whitespace-nowrap ${isAchieved ? 'text-[#F4C430]' : 'text-[#dcd4c3]/35'
                                }`}
                            >
                              {step}
                            </span>
                            <span className="text-[11px] mt-1 font-bold text-[#fcf9ee]/60">
                              {threshold} Pts
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                {(user.tokens || 0) >= 100 && (
                  <div className="mt-16 p-4 bg-[#120e0a]/60 border border-[#F4C430]/20 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <p className="text-sm text-[#e5e2d8]">
                      Redeemable right now: <span className="text-[#F4C430] font-bold">{Math.floor((user.tokens || 0) / 100) * 100} tokens</span>{' '}
                      = <span className="text-[#F4C430] font-bold">₹{Math.floor((user.tokens || 0) / 100) * 50} off</span> at Checkout.
                    </p>
                    <Link
                      to="/checkout"
                      className="px-5 py-2 border border-[#F4C430] text-[#F4C430] hover:bg-[#F4C430] hover:text-[#120e0a] text-xs uppercase tracking-widest font-bold transition-colors"
                    >
                      Apply at Checkout
                    </Link>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-14">
              <h3 className="text-4xl font-headline text-[#fcf9ee] mb-6 uppercase tracking-widest">
                Inner Sanctum Access
              </h3>
              <p className="text-[#dcd4c3] italic max-w-lg mx-auto mb-10 leading-relaxed text-xl opacity-85">
                Curate your own legacy. Sign in to view your token balance and ascend through the royal ranks.
              </p>
              <Link
                to="/login"
                className="px-12 py-4 bg-transparent border-2 border-[#F4C430] text-[#F4C430] uppercase text-sm tracking-[0.35em] font-bold hover:bg-[#F4C430] hover:text-[#120e0a] transition-all"
              >
                Identify as Patron
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Tier System Details */}
      <section className="py-24 bg-[#120e0a] text-[#fcf9ee] relative overflow-hidden">
        <div className="absolute inset-0 pattern-jali opacity-[0.06] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-8 relative z-10">
          <div className="text-center mb-20">
            <h2 className="font-headline text-4xl md:text-7xl mb-6 text-[#F4C430] uppercase tracking-tighter">
              The Four Ascensions
            </h2>
            <div className="w-36 h-[2px] bg-gradient-to-r from-transparent via-[#F4C430] to-transparent mx-auto mb-8" />
            <p className="font-serif text-[#dcd4c3] text-xl max-w-3xl mx-auto italic leading-relaxed opacity-90">
              Each tier marks a deepening of your journey into the living archive of tea, unlocking unique artifacts and elite privileges.
            </p>
          </div>

          {error ? (
            <div className="text-center py-12 space-y-4">
              <p className="text-amber-300 italic text-xl">{error}</p>
              <button
                type="button"
                onClick={fetchRewardsData}
                className="px-6 py-2 border border-[#F4C430] text-[#F4C430] text-xs uppercase tracking-widest"
              >
                Retry
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {tiers.map((tier, idx) => {
                const isAchieved = user && (user.tokens || 0) >= tier.min_tokens;
                return (
                  <div
                    key={tier.id || tier.slug}
                    className="group relative flex flex-col min-h-[540px] border border-[#F4C430]/15 bg-[#1a1510]/80 p-8 transition-transform duration-500 hover:-translate-y-2"
                  >
                    {isAchieved && (
                      <div className="self-start mb-4 px-4 py-1 bg-[#F4C430] text-[#120e0a] text-[10px] font-black uppercase tracking-[0.25em]">
                        Royal Access
                      </div>
                    )}
                    <div className="absolute top-2 right-4 font-headline text-[#F4C430]/10 text-6xl font-bold italic select-none">
                      0{idx + 1}
                    </div>

                    <div className="my-8 w-20 h-20 relative mx-auto flex items-center justify-center border border-[#F4C430]/30 rotate-45">
                      <span
                        className={`material-symbols-outlined -rotate-45 text-4xl ${isAchieved ? 'text-[#F4C430]' : 'text-[#F4C430]/35'
                          }`}
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        {tier.icon}
                      </span>
                    </div>

                    <div className="text-center mb-6">
                      <h3 className="font-headline text-2xl mb-2 uppercase tracking-widest text-[#F4C430] font-bold">
                        {tier.name}
                      </h3>
                      <p className="font-label text-xs uppercase tracking-[0.3em] text-[#dcd4c3]/80 font-bold">
                        {tier.min_tokens}+ Tokens
                      </p>
                    </div>

                    <p className="text-[#dcd4c3] mb-8 italic text-base leading-relaxed text-center font-serif opacity-85">
                      &quot;{tier.description}&quot;
                    </p>

                    <div className="mt-auto">
                      <span className="text-[10px] uppercase tracking-[0.3em] text-[#F4C430]/60 font-black block mb-4 text-center">
                        Archival Privileges
                      </span>
                      <ul className="space-y-3">
                        {tier.perks?.map((perk, pIdx) => (
                          <li key={pIdx} className="flex items-start gap-3 text-sm text-[#fcf9ee]/85">
                            <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#F4C430] flex-shrink-0" />
                            <span>{perk}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* How to Earn */}
      <section className="py-20 px-8 max-w-7xl mx-auto">
        <h2 className="font-headline text-3xl md:text-4xl mb-10 border-l-4 border-[#F4C430] pl-6">
          Ways to Curate Tokens
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-8 bg-[#3f2a13] text-[#F4C430] p-10 flex flex-col justify-between min-h-[240px]">
            <span className="material-symbols-outlined text-5xl opacity-40">payments</span>
            <div>
              <h4 className="font-headline text-3xl md:text-4xl mb-2">₹100 Spent = 1 Tea Token</h4>
              <p className="font-body opacity-85 text-[#fcf9ee]">
                Every sip adds to your legacy. Tokens are credited automatically upon order delivery.
              </p>
            </div>
          </div>
          <div className="md:col-span-4 bg-[#31281f] p-8 flex flex-col items-center text-center justify-center">
            <span className="material-symbols-outlined text-4xl text-[#d6aa54] mb-4">cake</span>
            <h4 className="font-headline text-xl mb-1">Birthday Gift</h4>
            <p className="font-body text-2xl font-bold text-[#d6aa54]">100 Tokens</p>
          </div>
        </div>
      </section>
    </div>
  );
}
