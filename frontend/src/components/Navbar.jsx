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
  { name: 'Stories', path: '/stories' },
  { name: 'Rewards', path: '/rewards' },
  { name: 'Membership', path: '/premium' },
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
      className={`fixed top-0 w-full z-[100] bg-[#F5F2EB]/95 backdrop-blur-sm border-b transition-colors duration-200 ${
        scrolled ? 'border-[#1C1917]/20 py-3.5' : 'border-[#1C1917]/10 py-4'
      }`}
    >
      <div className="max-w-screen-2xl mx-auto px-5 sm:px-8 lg:px-12 flex items-center justify-between gap-6">
        {/* Typographic Wordmark */}
        <Link to="/" className="flex items-baseline gap-2.5 flex-shrink-0 group">
          <span className="font-headline text-2xl sm:text-[26px] font-medium text-[#1C1917] tracking-tight leading-none">
            Heritage Brews
          </span>
          <span className="hidden sm:inline text-[10px] uppercase tracking-[0.22em] text-[#1C1917]/50 font-body">
            Est. 1892
          </span>
        </Link>

        {/* Primary Desktop Navigation */}
        {!isAdminPage && (
          <nav aria-label="Primary" className="hidden xl:flex items-center justify-center gap-7">
            {NAV_LINKS.map((link) => {
              const active = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`font-body text-[11px] uppercase tracking-[0.16em] whitespace-nowrap pb-1 border-b transition-colors duration-200 ${
                    active
                      ? 'text-[#1C1917] font-medium border-[#1C1917]'
                      : 'text-[#1C1917]/60 border-transparent hover:text-[#1C1917]'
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
                  className="text-[#1C1917]/75 hover:text-[#1C1917] transition-colors flex items-center gap-1.5 text-xs uppercase tracking-[0.15em]"
                >
                  <span className="material-symbols-outlined text-[20px]">person</span>
                  <span className="hidden 2xl:inline">{user?.username}</span>
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 top-full mt-3 bg-[#F5F2EB] border border-[#1C1917]/20 p-5 min-w-[210px]">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-[#1C1917]/45 mb-1">
                      Signed In
                    </p>
                    <p className="font-headline text-xl text-[#1C1917] mb-4 pb-3 border-b border-[#1C1917]/10">
                      {user?.username}
                    </p>

                    <div className="flex flex-col gap-3">
                      {user?.is_staff && (
                        <Link
                          to="/admin"
                          className="text-[11px] uppercase tracking-[0.16em] text-[#1C1917]/80 hover:text-[#1C1917] flex items-center gap-2.5"
                        >
                          <span className="material-symbols-outlined text-[16px]">admin_panel_settings</span>
                          Admin Registry
                        </Link>
                      )}
                      <Link
                        to="/profile"
                        className="text-[11px] uppercase tracking-[0.16em] text-[#1C1917]/80 hover:text-[#1C1917] flex items-center gap-2.5"
                      >
                        <span className="material-symbols-outlined text-[16px]">history_edu</span>
                        Patron Ledger
                      </Link>
                      <button
                        type="button"
                        onClick={logout}
                        className="text-left text-[11px] uppercase tracking-[0.16em] text-[#1C1917]/55 hover:text-[#1C1917] flex items-center gap-2.5 pt-2 border-t border-[#1C1917]/10"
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
                className="text-[11px] uppercase tracking-[0.16em] text-[#1C1917]/75 hover:text-[#1C1917] transition-colors flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[19px]">person</span>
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
              className="text-[#1C1917] hover:opacity-70 transition-opacity relative flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[21px]">shopping_bag</span>
              {totalItems > 0 && (
                <span className="bg-[#1C1917] text-[#F5F2EB] text-[10px] font-medium min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full tabular-nums">
                  {totalItems}
                </span>
              )}
            </button>
          )}

          {/* Reserve Action */}
          {!isAdminPage && (
            <Link
              to="/reservation"
              className="hidden sm:inline-flex items-center justify-center px-5 py-2 border border-[#1C1917] text-[#1C1917] hover:bg-[#1C1917] hover:text-[#F5F2EB] transition-colors duration-200 text-[11px] font-medium uppercase tracking-[0.18em]"
            >
              Reserve
            </Link>
          )}

          {/* Mobile Drawer Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="xl:hidden text-[#1C1917] p-1"
          >
            <span className="material-symbols-outlined text-2xl">
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-[#F5F2EB] border-t border-[#1C1917]/15 px-6 py-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {!isAdminPage && (
            <nav aria-label="Mobile Navigation" className="flex flex-col">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`text-xs uppercase tracking-[0.18em] py-3 border-b border-[#1C1917]/10 ${
                    location.pathname === link.path
                      ? 'text-[#1C1917] font-medium'
                      : 'text-[#1C1917]/65'
                  }`}
                >
                  {link.name}
                </Link>
              ))}
              <Link
                to="/reservation"
                className="text-xs uppercase tracking-[0.18em] py-3 border-b border-[#1C1917]/10 text-[#1C1917]"
              >
                Reserve a Table
              </Link>
              <Link
                to="/checkout"
                className="text-xs uppercase tracking-[0.18em] py-3 border-b border-[#1C1917]/10 text-[#1C1917]/65"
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
                  className="px-4 py-2 border border-[#1C1917]/30 text-[#1C1917] text-[11px] uppercase tracking-[0.16em]"
                >
                  Patron Ledger ({user?.username})
                </Link>
                {user?.is_staff && (
                  <Link
                    to="/admin"
                    className="px-4 py-2 bg-[#1C1917] text-[#F5F2EB] text-[11px] uppercase tracking-[0.16em]"
                  >
                    Admin Registry
                  </Link>
                )}
                <button
                  type="button"
                  onClick={logout}
                  className="px-4 py-2 border border-[#1C1917]/20 text-[#1C1917]/70 text-[11px] uppercase tracking-[0.16em]"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-5 py-2 border border-[#1C1917] text-[#1C1917] text-[11px] uppercase tracking-[0.16em]"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-5 py-2 bg-[#1C1917] text-[#F5F2EB] text-[11px] uppercase tracking-[0.16em]"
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
