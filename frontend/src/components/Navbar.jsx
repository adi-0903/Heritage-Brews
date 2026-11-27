import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const NAV_LINKS = [
  { name: 'Heritage', path: '/' },
  { name: 'Gardens', path: '/estates' },
  { name: 'Roasts', path: '/menu' },
  { name: 'Curations', path: '/gifts' },
  { name: 'Sommelier', path: '/sommelier' },
  { name: 'Chronicles', path: '/stories' },
  { name: 'Rewards', path: '/rewards' },
  { name: 'Patronage', path: '/premium' },
];

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const { totalItems, toggleCart } = useCart();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef(null);
  const isAdminPage = location.pathname.startsWith('/admin');

  useEffect(() => {
    const handleScroll = () => {
      const next = window.scrollY > 16;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleOutsideOrEsc = (e) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
      if (e.type === 'mousedown' && profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideOrEsc);
    document.addEventListener('keydown', handleOutsideOrEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideOrEsc);
      document.removeEventListener('keydown', handleOutsideOrEsc);
    };
  }, []);

  if (location.pathname.startsWith('/invoice')) return null;

  return (
    <header
      className={`fixed top-0 w-full z-[100] backdrop-blur-md transition-all duration-200 ${
        scrolled
          ? 'bg-[#180407]/92 py-3.5 shadow-[0_14px_40px_rgba(8,1,3,0.65)]'
          : 'bg-gradient-to-b from-[#570B19]/35 via-[#180407]/75 to-transparent py-5'
      }`}
    >
      <div className="max-w-screen-2xl mx-auto px-5 sm:px-8 lg:px-12 flex items-center justify-between gap-6">
        {/* Monogram Crest & Wordmark */}
        <Link to="/" className="flex items-center gap-3 flex-shrink-0 group">
          <img
            src="/images/Logo_new.webp"
            width="36"
            height="36"
            alt="Heritage Brews Crest"
            className="w-9 h-9 object-contain opacity-95 group-hover:opacity-100 transition-opacity drop-shadow-[0_0_12px_rgba(213,160,68,0.28)]"
          />
          <div className="flex flex-col">
            <span className="font-headline text-2xl sm:text-[26px] font-medium text-[#F3E6D2] tracking-tight leading-none">
              Heritage <span className="text-[#D5A044]">Brews</span>
            </span>
            <span className="text-[9px] uppercase tracking-[0.26em] text-[#F3E6D2]/55 font-body mt-0.5">
              विरासत चाय · Est. 1892
            </span>
          </div>
        </Link>

        {/* Centered Navigation Links */}
        {!isAdminPage && (
          <nav aria-label="Primary" className="hidden xl:flex items-center justify-center gap-6">
            {NAV_LINKS.map((link) => {
              const active = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`font-body text-[12px] tracking-[0.06em] whitespace-nowrap pb-1.5 border-b transition-colors duration-200 ${
                    active
                      ? 'text-[#F3E6D2] font-medium border-[#D5A044]'
                      : 'text-[#F3E6D2]/65 border-transparent hover:text-[#D5A044]'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>
        )}

        {/* Right Actions */}
        <div className="flex items-center gap-4 sm:gap-5 flex-shrink-0">
          {/* Account Menu */}
          <div ref={profileRef} className="hidden md:flex items-center relative">
            {isAuthenticated ? (
              <div className="relative">
                <button
                  type="button"
                  aria-label="Account menu"
                  aria-expanded={profileMenuOpen}
                  onClick={() => setProfileMenuOpen((prev) => !prev)}
                  className="text-[#D5A044]/90 hover:text-[#D5A044] transition-colors flex items-center gap-1.5 text-xs tracking-[0.08em]"
                >
                  <span className="material-symbols-outlined text-[20px]">person</span>
                  <span className="hidden 2xl:inline text-[#F3E6D2]">{user?.username}</span>
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 top-full mt-3 hb-frame p-5 min-w-[220px]">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-[#D5A044]/70 mb-1">
                      Patron Ledger
                    </p>
                    <p className="font-headline text-xl text-[#F3E6D2] mb-4 pb-3 border-b border-[#D5A044]/20">
                      {user?.username}
                    </p>

                    <div className="flex flex-col gap-3">
                      {user?.is_staff && (
                        <Link
                          to="/admin"
                          className="text-xs tracking-[0.12em] text-[#F3E6D2]/85 hover:text-[#D5A044] flex items-center gap-2.5"
                        >
                          <span className="material-symbols-outlined text-[16px] text-[#D5A044]">admin_panel_settings</span>
                          Royal Registry
                        </Link>
                      )}
                      <Link
                        to="/profile"
                        className="text-xs tracking-[0.12em] text-[#F3E6D2]/85 hover:text-[#D5A044] flex items-center gap-2.5"
                      >
                        <span className="material-symbols-outlined text-[16px] text-[#D5A044]">history_edu</span>
                        Patron Ledger
                      </Link>
                      <button
                        type="button"
                        onClick={logout}
                        className="text-left text-xs tracking-[0.12em] text-[#F3E6D2]/60 hover:text-[#D5A044] flex items-center gap-2.5 pt-2 border-t border-[#D5A044]/20"
                      >
                        <span className="material-symbols-outlined text-[16px]">logout</span>
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                aria-label="Sign in"
                className="text-xs tracking-[0.08em] text-[#F3E6D2]/80 hover:text-[#D5A044] transition-colors flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[19px] text-[#D5A044]">person</span>
                <span className="hidden lg:inline">Sign In</span>
              </Link>
            )}
          </div>

          {/* Bag Trigger */}
          {!isAdminPage && (
            <button
              type="button"
              onClick={toggleCart}
              aria-label={`Open shopping bag (${totalItems} items)`}
              className="text-[#D5A044] hover:opacity-80 transition-opacity relative flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[21px]">shopping_bag</span>
              {totalItems > 0 && (
                <span className="bg-[#D5A044] text-[#180407] text-[10px] font-semibold min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full tabular-nums">
                  {totalItems}
                </span>
              )}
            </button>
          )}

          {/* Pill Outline CTA */}
          {!isAdminPage && (
            <Link
              to="/reservation"
              className="hidden sm:inline-flex items-center justify-center gap-1.5 px-5 py-2 hb-btn-outline text-xs font-medium tracking-[0.08em] text-[#F3E6D2]"
            >
              <span>Reserve</span>
              <span aria-hidden="true" className="text-[#D5A044]">→</span>
            </Link>
          )}

          {/* Mobile Drawer Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="xl:hidden text-[#D5A044] p-1"
          >
            <span className="material-symbols-outlined text-2xl">
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {scrolled && <div className="hb-horizon mt-3.5 opacity-60" />}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-[#180407]/95 backdrop-blur-xl border-t border-[#D5A044]/20 px-6 py-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {!isAdminPage && (
            <nav aria-label="Mobile Navigation" className="flex flex-col">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`text-xs uppercase tracking-[0.18em] py-3 border-b border-[#D5A044]/14 ${
                    location.pathname === link.path
                      ? 'text-[#D5A044] font-medium'
                      : 'text-[#F3E6D2]/75'
                  }`}
                >
                  {link.name}
                </Link>
              ))}
              <Link
                to="/reservation"
                className="text-xs uppercase tracking-[0.18em] py-3 border-b border-[#D5A044]/14 text-[#D5A044]"
              >
                Reserve a Table
              </Link>
              <Link
                to="/checkout"
                className="text-xs uppercase tracking-[0.18em] py-3 border-b border-[#D5A044]/14 text-[#F3E6D2]/75"
              >
                Checkout ({totalItems})
              </Link>
            </nav>
          )}

          <div className="pt-2 flex flex-wrap gap-3">
            {isAuthenticated ? (
              <>
                <Link
                  to="/profile"
                  className="px-4 py-2 hb-btn-outline text-[11px] uppercase tracking-[0.16em]"
                >
                  Patron Ledger ({user?.username})
                </Link>
                {user?.is_staff && (
                  <Link
                    to="/admin"
                    className="px-4 py-2 hb-btn-gold text-[11px] uppercase tracking-[0.16em] font-semibold"
                  >
                    Royal Registry
                  </Link>
                )}
                <button
                  type="button"
                  onClick={logout}
                  className="px-4 py-2 rounded-full border border-[#D5A044]/25 text-[#F3E6D2]/70 text-[11px] uppercase tracking-[0.16em]"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-5 py-2 hb-btn-outline text-[11px] uppercase tracking-[0.16em]"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-5 py-2 hb-btn-gold text-[11px] uppercase tracking-[0.16em] font-semibold"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
