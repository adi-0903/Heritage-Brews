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
      setFeedback({ type: 'success', text: res?.message || 'Welcome to the Heritage Brews family!' });
      setEmail('');
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Unable to enroll right now.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="relative bg-[#1a1510] text-[#fcf9ee] w-full pt-24 pb-12 overflow-hidden border-t-4 border-[#890000]">
      <div className="absolute inset-0 indian-pattern-bg pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-[#890000]/10 to-transparent pointer-events-none" />

      <div className="max-w-screen-2xl mx-auto px-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-16 md:gap-8 border-b border-[#7b5800]/30 pb-16">
          {/* Brand Pillar */}
          <div className="md:col-span-4 flex flex-col space-y-6">
            <h2 className="font-archive italic text-[#F4C430] text-5xl font-bold tracking-tight">
              Heritage Brews
            </h2>
            <p className="font-body text-[#fcf9ee]/70 text-base leading-relaxed max-w-sm italic">
              Preserving the magnificent living history of Indian brew culture. Slowly decocted, expertly spiced, and served with a piece of our soul.
            </p>
            <div className="flex space-x-6 pt-2">
              <Link
                to="/stories"
                aria-label="Heritage Brews Stories"
                className="w-10 h-10 border border-[#7b5800] rounded-full flex items-center justify-center hover:bg-[#7b5800] transition-colors"
              >
                <span className="material-symbols-outlined text-[20px] text-[#F4C430]">photo_camera</span>
              </Link>
              <a
                href="mailto:concierge@heritagebrews.in"
                aria-label="Email Heritage Brews"
                className="w-10 h-10 border border-[#7b5800] rounded-full flex items-center justify-center hover:bg-[#7b5800] transition-colors"
              >
                <span className="material-symbols-outlined text-[20px] text-[#F4C430]">mail</span>
              </a>
              <Link
                to="/reservation"
                aria-label="Visit Heritage Brews"
                className="w-10 h-10 border border-[#7b5800] rounded-full flex items-center justify-center hover:bg-[#7b5800] transition-colors"
              >
                <span className="material-symbols-outlined text-[20px] text-[#F4C430]">location_on</span>
              </Link>
            </div>
          </div>

          {/* Archives */}
          <div className="md:col-span-2 flex flex-col space-y-6 font-body">
            <h3 className="text-[#F4C430] font-bold uppercase tracking-[0.2em] text-xs">The Archives</h3>
            <div className="flex flex-col space-y-4">
              <Link className="text-[#fcf9ee]/70 hover:text-[#F4C430] hover:translate-x-1 transition-all duration-300" to="/">
                Our Heritage
              </Link>
              <Link className="text-[#fcf9ee]/70 hover:text-[#F4C430] hover:translate-x-1 transition-all duration-300" to="/estates">
                Tea Gardens
              </Link>
              <Link className="text-[#fcf9ee]/70 hover:text-[#F4C430] hover:translate-x-1 transition-all duration-300" to="/menu">
                Coffee Roasts
              </Link>
              <Link className="text-[#fcf9ee]/70 hover:text-[#F4C430] hover:translate-x-1 transition-all duration-300" to="/gifts">
                Curations &amp; Gifts
              </Link>
            </div>
          </div>

          {/* Services */}
          <div className="md:col-span-2 flex flex-col space-y-6 font-body">
            <h3 className="text-[#F4C430] font-bold uppercase tracking-[0.2em] text-xs">Services</h3>
            <div className="flex flex-col space-y-4">
              <Link className="text-[#fcf9ee]/70 hover:text-[#F4C430] hover:translate-x-1 transition-all duration-300" to="/reservation">
                Book a Table
              </Link>
              <Link className="text-[#fcf9ee]/70 hover:text-[#F4C430] hover:translate-x-1 transition-all duration-300" to="/sommelier">
                Sommelier Curation
              </Link>
              <Link className="text-[#fcf9ee]/70 hover:text-[#F4C430] hover:translate-x-1 transition-all duration-300" to="/rewards">
                Loyalty Program
              </Link>
              <Link className="text-[#fcf9ee]/70 hover:text-[#F4C430] hover:translate-x-1 transition-all duration-300" to="/stories">
                Chai Stories
              </Link>
            </div>
          </div>

          {/* Newsletter */}
          <div className="md:col-span-4 flex flex-col space-y-6 lg:pl-10">
            <h3 className="text-[#F4C430] font-bold uppercase tracking-[0.2em] text-xs">Join the Chai Parivar</h3>
            <p className="font-body text-[#fcf9ee]/70 text-sm italic">
              Receive monthly hand-written letters from our sommelier on rare tea flushes and exclusive haveli events.
            </p>
            <form onSubmit={handleSubscribe} className="flex mt-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-label="Email address for newsletter"
                placeholder="Your raven scroll (Email)"
                className="w-full bg-[#1a1510] border-b border-[#7b5800] text-[#fcf9ee] py-3 text-sm focus:outline-none focus:border-[#F4C430] transition-colors placeholder-[#fcf9ee]/30 font-body"
              />
              <button
                type="submit"
                disabled={submitting}
                className="border-b border-[#7b5800] text-[#F4C430] font-bold tracking-widest uppercase text-xs px-4 hover:bg-[#F4C430] hover:text-[#1a1510] transition-all disabled:opacity-50"
              >
                {submitting ? '...' : 'Enroll'}
              </button>
            </form>
            {feedback && (
              <p className={`text-xs italic ${feedback.type === 'success' ? 'text-[#F4C430]' : 'text-red-400'}`}>
                {feedback.text}
              </p>
            )}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col md:flex-row justify-between items-center gap-4 font-body text-xs text-[#fcf9ee]/40 uppercase tracking-widest">
          <p>© {new Date().getFullYear()} Heritage Revival Archives. All rights reserved.</p>
          <div className="flex space-x-8">
            <Link to="/premium" className="hover:text-[#F4C430] transition-colors">
              Lineage Membership
            </Link>
            <Link to="/chai-masala" className="hover:text-[#F4C430] transition-colors">
              Bespoke Blends
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
