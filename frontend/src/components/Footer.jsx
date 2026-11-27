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
    <footer className="hb-royal-band text-[#F3E6D2] w-full pt-20 pb-12 border-b-0">
      <div className="max-w-screen-xl mx-auto px-6 sm:px-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 border-b border-[#D5A044]/18 pb-14">
          {/* Brand Pillar */}
          <div className="md:col-span-4 space-y-5">
            <div>
              <span className="text-[10px] uppercase tracking-[0.26em] text-[#D5A044]/75 block mb-2">
                विरासत चाय · Since 1892
              </span>
              <h2 className="font-headline text-3xl sm:text-4xl font-normal tracking-tight text-[#F3E6D2]">
                Heritage <span className="italic text-[#D5A044]">Brews</span>
              </h2>
            </div>
            <p className="font-body text-sm text-[#F3E6D2]/72 leading-relaxed max-w-sm">
              Single-estate Indian teas, slow-boiled brass masala chai, and Coorg filter roasts curated within our Jaipur haveli.
            </p>
            <div className="pt-1 text-xs uppercase tracking-[0.16em] text-[#D5A044]/85">
              <a
                href="mailto:concierge@heritagebrews.in"
                className="hover:text-[#D5A044] transition-colors underline underline-offset-4 decoration-[#D5A044]/40"
              >
                concierge@heritagebrews.in
              </a>
            </div>
          </div>

          {/* Archives */}
          <div className="md:col-span-2 space-y-4">
            <h3 className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#D5A044]">
              The Archives
            </h3>
            <div className="flex flex-col space-y-3 text-sm text-[#F3E6D2]/75">
              <Link className="hover:text-[#D5A044] transition-colors" to="/">
                Our Heritage
              </Link>
              <Link className="hover:text-[#D5A044] transition-colors" to="/estates">
                Tea Gardens
              </Link>
              <Link className="hover:text-[#D5A044] transition-colors" to="/menu">
                Coffee Roasts
              </Link>
              <Link className="hover:text-[#D5A044] transition-colors" to="/gifts">
                Curations &amp; Gifts
              </Link>
            </div>
          </div>

          {/* Services */}
          <div className="md:col-span-2 space-y-4">
            <h3 className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#D5A044]">
              Sanctuary
            </h3>
            <div className="flex flex-col space-y-3 text-sm text-[#F3E6D2]/75">
              <Link className="hover:text-[#D5A044] transition-colors" to="/reservation">
                Reserve a Table
              </Link>
              <Link className="hover:text-[#D5A044] transition-colors" to="/sommelier">
                Sommelier Curation
              </Link>
              <Link className="hover:text-[#D5A044] transition-colors" to="/rewards">
                Loyalty Registry
              </Link>
              <Link className="hover:text-[#D5A044] transition-colors" to="/stories">
                Chronicles
              </Link>
            </div>
          </div>

          {/* Dispatch */}
          <div className="md:col-span-4 space-y-4 lg:pl-8">
            <h3 className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#D5A044]">
              Seasonal Dispatch
            </h3>
            <p className="text-sm text-[#F3E6D2]/72 leading-relaxed">
              Letters from our sommelier on seasonal flushes and private haveli seatings.
            </p>
            <form onSubmit={handleSubscribe} className="flex items-center rounded-full border border-[#D5A044]/35 bg-[#180407]/70 px-4 py-1 focus-within:border-[#D5A044] transition-colors">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-label="Email address for newsletter"
                placeholder="Email address"
                className="w-full bg-transparent border-0 text-[#F3E6D2] py-2 px-0 text-sm focus:ring-0 placeholder-[#F3E6D2]/38"
              />
              <button
                type="submit"
                disabled={submitting}
                className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D5A044] px-3 hover:opacity-80 transition-opacity disabled:opacity-40"
              >
                {submitting ? '...' : 'Enroll'}
              </button>
            </form>
            {feedback && (
              <p className={`text-xs ${feedback.type === 'success' ? 'text-[#D5A044]' : 'text-[#F3E6D2]/85 underline'}`}>
                {feedback.text}
              </p>
            )}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-[11px] text-[#F3E6D2]/48 uppercase tracking-[0.16em]">
          <p>© {new Date().getFullYear()} Heritage Brews Archives · Jaipur</p>
          <div className="flex gap-8">
            <Link to="/premium" className="hover:text-[#D5A044] transition-colors">
              Lineage Patronage
            </Link>
            <Link to="/chai-masala" className="hover:text-[#D5A044] transition-colors">
              Bespoke Blends
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
