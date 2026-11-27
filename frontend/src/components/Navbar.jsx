import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const NAV_LINKS = [
  { name: 'Our Heritage', path: '/' },
  { name: 'Tea Gardens', path: '/estates' },
  { name: 'Coffee Roasts', path: '/menu' },
  { name: 'Curations', path: '/gifts' },
  { name: 'Sommelier', path: '/sommelier' },
  { name: 'Stories', path: '/stories' },
  { name: 'Rewards', path: '/rewards' },
  { name: 'Premium', path: '/premium' },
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
      const next = window.scrollY > 20;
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
    <React.Fragment>
      <style>{`
        .royal-glass {
          background: rgba(18, 14, 10, 0.88);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
        }
        .royal-glass-scrolled {
          background: rgba(18, 14, 10, 0.96);
          backdrop-filter: blur(16px);
          box-shadow: 0 4px 30px rgba(0, 0, 0, 0.5);
          border-bottom: 1px solid rgba(244, 196, 48, 0.15);
        }
        .nav-underline { position: relative; }
        .nav-underline::after {
          content: '';
          position: absolute;
          width: 0;
          height: 1px;
          bottom: -4px;
          left: 50%;
          background-color: #F4C430;
          transition: width 0.25s ease-in-out;
          transform: translateX(-50%);
        }
        .nav-underline:hover::after,
        .nav-underline.active::after {
          width: 100%;
        }
      `}</style>

      <header
        className={`fixed top-0 w-full z-[100] transition-all duration-300 ${
          scrolled ? 'royal-glass-scrolled py-3' : 'royal-glass py-5 border-b border-[#F4C430]/10'
        }`}
      >
        <div className="w-full px-4 sm:px-6 md:px-12">
          <div className="flex items-center justify-between gap-4">
            {/* Logo Left */}
            <Link to="/" className="flex items-center gap-3 sm:gap-4 flex-shrink-0 group">
              <div className="relative">
                <img
                  src="/images/Logo_new.webp"
                  width="48"
                  height="48"
                  className="w-10 h-10 sm:w-12 sm:h-12 object-contain group-hover:scale-105 transition-transform duration-300"
                  alt="Heritage Brews Logo"
                />
              </div>
              <div className="flex flex-col items-start">
                <span className="font-headline text-xl sm:text-2xl lg:text-3xl font-bold text-[#F4C430] tracking-tight group-hover:text-white transition-colors duration-300 leading-none">
                  Heritage Brews
                </span>
                <div className="flex items-center w-full gap-2 sm:gap-3 mt-1">
                  <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.25em] text-[#F4C430] font-bold whitespace-nowrap">
                    विरासत चाय
                  </span>
                  <div className="h-[1px] flex-grow bg-[#F4C430]/40" />
                </div>
              </div>
            </Link>

            {/* Navigation Center */}
            {!isAdminPage && (
              <nav aria-label="Primary" className="hidden xl:flex items-center justify-center space-x-8 flex-grow px-6">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`font-geometric text-xs 2xl:text-sm uppercase tracking-[0.14em] font-medium nav-underline whitespace-nowrap ${
                      location.pathname === link.path
                        ? 'text-[#F4C430] active'
                        : 'text-[#fcf9ee]/80 hover:text-[#F4C430]'
                    }`}
                  >
                    {link.name}
                  </Link>
                ))}
              </nav>
            )}

            {/* Actions Right */}
            <div className="flex items-center space-x-3 sm:space-x-5 flex-shrink-0">
              {/* Auth */}
              <div ref={profileRef} className="hidden md:flex items-center relative group/profile">
                {isAuthenticated ? (
                  <div className="relative">
                    <button
                      type="button"
                      aria-label="Account menu"
                      aria-expanded={profileMenuOpen}
                      onClick={() => setProfileMenuOpen((prev) => !prev)}
                      className="text-[#F4C430] hover:text-white transition-colors flex items-center gap-2 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#F4C430]"
                    >
                      <span className="material-symbols-outlined text-[30px]">account_circle</span>
                    </button>

                    {/* Dropdown */}
                    <div
                      className={`absolute right-0 top-full pt-4 transition-all duration-200 ${
                        profileMenuOpen
                          ? 'opacity-100 visible'
                          : 'opacity-0 invisible group-hover/profile:opacity-100 group-hover/profile:visible group-focus-within/profile:opacity-100 group-focus-within/profile:visible'
                      }`}
                    >
                      <div className="bg-[#1a1510] border border-[#F4C430]/20 p-6 min-w-[210px] shadow-2xl">
                        <p className="font-geometric text-[10px] uppercase tracking-widest text-[#F4C430]/60 mb-1">
                          Authenticated Patron
                        </p>
                        <p className="font-headline text-lg text-[#F4C430] mb-4 border-b border-[#F4C430]/10 pb-2">
                          {user?.username}
                        </p>

                        {user?.is_staff && (
                          <Link
                            to="/admin"
                            className="w-full text-left font-geometric text-[11px] uppercase tracking-widest text-[#F4C430] hover:text-white transition-colors flex items-center gap-3 mb-4"
                          >
                            <span className="material-symbols-outlined text-lg">admin_panel_settings</span>
                            Royal Registry
                          </Link>
                        )}

                        <Link
                          to="/profile"
                          className="w-full text-left font-geometric text-[11px] uppercase tracking-widest text-white/80 hover:text-[#F4C430] transition-colors flex items-center gap-3 mb-4"
                        >
                          <span className="material-symbols-outlined text-lg">history_edu</span>
                          Royal Ledger
                        </Link>
                        <button
                          type="button"
                          onClick={logout}
                          className="w-full text-left font-geometric text-[11px] uppercase tracking-widest text-white/80 hover:text-red-400 transition-colors flex items-center gap-3"
                        >
                          <span className="material-symbols-outlined text-lg">logout</span>
                          Logout
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <Link
                    to="/login"
                    aria-label="Sign in"
                    className="text-[#F4C430] hover:text-white transition-colors flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[30px]">person</span>
                  </Link>
                )}
              </div>

              {/* Cart Drawer Trigger */}
              {!isAdminPage && (
                <button
                  type="button"
                  onClick={toggleCart}
                  aria-label={`Open shopping bag (${totalItems} items)`}
                  className="text-[#F4C430] hover:text-white transition-colors relative flex items-center pr-2"
                >
                  <span
                    className="material-symbols-outlined text-[28px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    shopping_bag
                  </span>
                  {totalItems > 0 && (
                    <span className="absolute -top-1.5 right-0 bg-red-600 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full shadow-lg border border-[#1a1510]">
                      {totalItems}
                    </span>
                  )}
                </button>
              )}

              {/* Reserve Button */}
              {!isAdminPage && (
                <Link
                  to="/reservation"
                  className="hidden sm:flex items-center justify-center px-6 py-2.5 border border-[#F4C430] bg-[#F4C430]/5 text-[#F4C430] hover:bg-[#F4C430] hover:text-[#120e0a] transition-all duration-300 font-geometric text-xs font-bold uppercase tracking-[0.2em]"
                >
                  Reserve
                </Link>
              )}

              {/* Mobile Menu Button */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
                className="xl:hidden text-[#F4C430] p-1"
              >
                <span className="material-symbols-outlined text-3xl">
                  {mobileMenuOpen ? 'close' : 'menu'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile / Tablet Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="xl:hidden bg-[#120e0a]/[0.98] border-t border-[#F4C430]/15 px-6 py-6 space-y-4 max-h-[80vh] overflow-y-auto">
            {!isAdminPage && (
              <nav aria-label="Mobile Navigation" className="flex flex-col space-y-3">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`font-geometric text-sm uppercase tracking-[0.18em] py-2 border-b border-white/5 ${
                      location.pathname === link.path ? 'text-[#F4C430] font-bold' : 'text-[#fcf9ee]/80'
                    }`}
                  >
                    {link.name}
                  </Link>
                ))}
                <Link
                  to="/reservation"
                  className="font-geometric text-sm uppercase tracking-[0.18em] py-2 border-b border-white/5 text-[#F4C430]"
                >
                  Book a Table
                </Link>
                <Link
                  to="/checkout"
                  className="font-geometric text-sm uppercase tracking-[0.18em] py-2 border-b border-white/5 text-[#fcf9ee]/80"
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
                    className="px-4 py-2 border border-[#F4C430]/40 text-[#F4C430] font-geometric text-xs uppercase tracking-widest"
                  >
                    Royal Ledger ({user?.username})
                  </Link>
                  {user?.is_staff && (
                    <Link
                      to="/admin"
                      className="px-4 py-2 bg-[#F4C430] text-[#120e0a] font-geometric text-xs font-bold uppercase tracking-widest"
                    >
                      Royal Registry
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={logout}
                    className="px-4 py-2 border border-red-500/40 text-red-400 font-geometric text-xs uppercase tracking-widest"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="px-5 py-2 border border-[#F4C430] text-[#F4C430] font-geometric text-xs uppercase tracking-widest"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="px-5 py-2 bg-[#F4C430] text-[#120e0a] font-geometric text-xs font-bold uppercase tracking-widest"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>
    </React.Fragment>
  );
}
