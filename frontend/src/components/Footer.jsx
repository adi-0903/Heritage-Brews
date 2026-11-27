import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../api';

export default function Footer() {
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  if (location.pathname.startsWith('/invoice')) return null;

  const handleSubscribe = async (e) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await api.post('content/newsletter/', { email: cleaned });
      setFeedback({ type: 'success', text: res?.message || 'Welcome to the Heritage Brews dispatch.' });
      setEmail('');
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Unable to enroll right now.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#F5F2EB] text-[#1C1917] w-full pt-20 pb-12 border-t border-[#1C1917]/15">
      <div className="max-w-screen-xl mx-auto px-6 sm:px-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 border-b border-[#1C1917]/10 pb-14">
          {/* Brand Pillar */}
          <div className="md:col-span-4 space-y-5">
            <h2 className="font-headline text-3xl sm:text-4xl font-normal tracking-tight text-[#1C1917]">
              Heritage Brews
            </h2>
            <p className="font-body text-sm text-[#1C1917]/65 leading-relaxed max-w-sm">
              Single-estate Indian teas and slow-decocted infusions curated with quiet precision since 1892.
            </p>
            <div className="flex items-center gap-4 pt-1 text-xs uppercase tracking-[0.16em] text-[#1C1917]/60">
              <a
                href="mailto:concierge@heritagebrews.in"
                className="hover:text-[#1C1917] transition-colors underline underline-offset-4 decoration-[#1C1917]/25"
              >
                concierge@heritagebrews.in
              </a>
            </div>
          </div>

          {/* Archives */}
          <div className="md:col-span-2 space-y-4">
            <h3 className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#1C1917]/45">
              Catalog
            </h3>
            <div className="flex flex-col space-y-3 text-sm text-[#1C1917]/75">
              <Link className="hover:text-[#1C1917] transition-colors" to="/">
                Our Heritage
              </Link>
              <Link className="hover:text-[#1C1917] transition-colors" to="/estates">
                Tea Gardens
              </Link>
              <Link className="hover:text-[#1C1917] transition-colors" to="/menu">
                Coffee Roasts
              </Link>
              <Link className="hover:text-[#1C1917] transition-colors" to="/gifts">
                Curations &amp; Gifts
              </Link>
            </div>
          </div>

          {/* Services */}
          <div className="md:col-span-2 space-y-4">
            <h3 className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#1C1917]/45">
              Sanctuary
            </h3>
            <div className="flex flex-col space-y-3 text-sm text-[#1C1917]/75">
              <Link className="hover:text-[#1C1917] transition-colors" to="/reservation">
                Reserve a Table
              </Link>
              <Link className="hover:text-[#1C1917] transition-colors" to="/sommelier">
                Sommelier
              </Link>
              <Link className="hover:text-[#1C1917] transition-colors" to="/rewards">
                Loyalty Program
              </Link>
              <Link className="hover:text-[#1C1917] transition-colors" to="/stories">
                Chronicles
              </Link>
            </div>
          </div>

          {/* Dispatch */}
          <div className="md:col-span-4 space-y-4 lg:pl-8">
            <h3 className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#1C1917]/45">
              Seasonal Dispatch
            </h3>
            <p className="text-sm text-[#1C1917]/65 leading-relaxed">
              Occasional letters on rare seasonal flushes and private tastings.
            </p>
            <form onSubmit={handleSubscribe} className="flex items-stretch border-b border-[#1C1917]/30 focus-within:border-[#1C1917] transition-colors">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-label="Email address for newsletter"
                placeholder="Email address"
                className="w-full bg-transparent border-0 text-[#1C1917] py-2.5 px-0 text-sm focus:ring-0 placeholder-[#1C1917]/35"
              />
              <button
                type="submit"
                disabled={submitting}
                className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#1C1917] px-3 hover:opacity-60 transition-opacity disabled:opacity-40"
              >
                {submitting ? '...' : 'Subscribe'}
              </button>
            </form>
            {feedback && (
              <p className={`text-xs ${feedback.type === 'success' ? 'text-[#1C1917]' : 'text-[#1C1917]/70 underline'}`}>
                {feedback.text}
              </p>
            )}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-[11px] text-[#1C1917]/45 uppercase tracking-[0.16em]">
          <p>© {new Date().getFullYear()} Heritage Brews. All rights reserved.</p>
          <div className="flex gap-8">
            <Link to="/premium" className="hover:text-[#1C1917] transition-colors">
              Lineage Membership
            </Link>
            <Link to="/chai-masala" className="hover:text-[#1C1917] transition-colors">
              Bespoke Blends
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
