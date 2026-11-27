import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useCart } from '../context/CartContext';
import { resolveImageSrc } from '../utils/image';
import './MenuBook.css';

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

const PAIRING_NOTES = {
  chai: 'Simmered in heavy brassware with hand-pounded green cardamom and whole spice warmth. Best savored unhurried.',
  coffee: 'Single-estate Coorg peaberry beans slow-dripped through perforated brass filters for velvet depth.',
  sweets: 'Hand-shaped heritage confections prepared daily with slow-reduced milk solids, pistachio, and saffron.',
  default: 'Prepared to order in small batches using heirloom estate harvests and whole aromatic botanicals.',
};

function getPairingNote(categoryName = '') {
  const lower = categoryName.toLowerCase();
  if (lower.includes('chai') || lower.includes('tea')) return PAIRING_NOTES.chai;
  if (lower.includes('coffee') || lower.includes('roast')) return PAIRING_NOTES.coffee;
  if (lower.includes('sweet') || lower.includes('mithai') || lower.includes('confection')) {
    return PAIRING_NOTES.sweets;
  }
  return PAIRING_NOTES.default;
}

/**
 * Splits catalog categories into balanced left/right two-page book spreads
 * framed by an embossed Front Cover (index 0) and Back Cover (last index).
 */
function buildBookSpreads(categories) {
  const spreads = [
    {
      id: 'cover',
      type: 'cover',
      chapterList: categories.map((c, idx) => ({
        id: c.id,
        name: c.name,
        roman: ROMAN_NUMERALS[idx] || String(idx + 1),
        count: c.products?.length || 0,
      })),
    },
  ];

  let folioCounter = 1;
  const chapterStartSpread = {};

  categories.forEach((cat, catIdx) => {
    const roman = ROMAN_NUMERALS[catIdx] || String(catIdx + 1);
    const items = cat.products || [];
    chapterStartSpread[cat.id] = spreads.length;

    if (items.length === 0) {
      spreads.push({
        id: `cat-${cat.id}-0`,
        type: 'spread',
        categoryId: cat.id,
        categoryName: cat.name,
        chapterRoman: roman,
        isContinuation: false,
        leftItems: [],
        rightItems: [],
        leftFolio: folioCounter++,
        rightFolio: folioCounter++,
        totalInCategory: 0,
      });
      return;
    }

    let cursor = 0;
    let isContinuation = false;

    while (cursor < items.length) {
      const leftCap = isContinuation ? 4 : 3;
      const rightCap = 4;
      const leftItems = items.slice(cursor, cursor + leftCap);
      cursor += leftItems.length;
      const rightItems = items.slice(cursor, cursor + rightCap);
      cursor += rightItems.length;

      spreads.push({
        id: `cat-${cat.id}-${spreads.length}`,
        type: 'spread',
        categoryId: cat.id,
        categoryName: cat.name,
        chapterRoman: roman,
        isContinuation,
        leftItems,
        rightItems,
        leftFolio: folioCounter++,
        rightFolio: folioCounter++,
        totalInCategory: items.length,
      });

      isContinuation = true;
    }
  });

  spreads.push({
    id: 'back-cover',
    type: 'back',
  });

  return { spreads, chapterStartSpread };
}

function CornerOrnament({ className = '' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 36 36"
      className={`w-6 h-6 text-[#D5A044]/60 pointer-events-none ${className}`}
      fill="none"
    >
      <path d="M2 22V4a2 2 0 0 1 2-2h18" stroke="currentColor" strokeWidth="1.2" />
      <path d="M7 14V7h7" stroke="currentColor" strokeWidth="0.9" opacity="0.7" />
      <circle cx="4" cy="4" r="1.5" fill="currentColor" />
    </svg>
  );
}

function MenuFolioRow({ product, addedId, onAdd }) {
  const outOfStock = product.stock_quantity === 0;
  const justAdded = addedId === product.id;

  return (
    <div className="group py-3.5 border-b border-[#D5A044]/14 last:border-b-0 flex items-start gap-3.5">
      {/* Circular Gilded Medallion */}
      <div className="w-14 h-14 flex-shrink-0 rounded-full border border-[#D5A044]/40 p-0.5 bg-[#180407] overflow-hidden shadow-[0_6px_16px_rgba(8,1,3,0.65)]">
        <img
          src={resolveImageSrc(product.image)}
          alt={product.name}
          loading="lazy"
          decoding="async"
          width="56"
          height="56"
          className={`w-full h-full object-cover rounded-full ${
            outOfStock ? 'grayscale opacity-35' : 'brightness-[0.92] group-hover:scale-105 transition-transform duration-300'
          }`}
          onError={(e) => {
            e.currentTarget.src = '/images/loose_tea_leaves.webp';
          }}
        />
      </div>

      {/* Classic Dotted Leader Line + Add Pill */}
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <h3
            className={`font-headline text-xl sm:text-[22px] font-normal tracking-tight truncate ${
              outOfStock
                ? 'text-[#F3E6D2]/40 line-through'
                : 'text-[#F3E6D2] group-hover:text-[#D5A044] transition-colors'
            }`}
          >
            {product.name}
          </h3>
          <span
            aria-hidden="true"
            className="flex-1 border-b border-dotted border-[#D5A044]/38 min-w-[16px] translate-y-[-4px]"
          />
          <span
            className={`font-headline text-lg sm:text-xl tabular-nums whitespace-nowrap font-medium ${
              outOfStock ? 'text-[#D5A044]/35' : 'text-[#D5A044]'
            }`}
          >
            ₹{product.price}
          </span>
        </div>

        <div className="flex items-end justify-between gap-3 mt-1">
          <p
            className={`font-headline italic text-sm leading-snug line-clamp-2 ${
              outOfStock ? 'text-[#F3E6D2]/35' : 'text-[#F3E6D2]/65'
            }`}
          >
            {product.description || 'Prepared in small batches with whole aromatic spices.'}
          </p>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAdd(product);
            }}
            disabled={outOfStock}
            className={`flex-shrink-0 px-3.5 py-1 text-[10px] uppercase tracking-[0.16em] transition-all ${
              outOfStock
                ? 'rounded-full border border-[#D5A044]/15 text-[#F3E6D2]/35 cursor-not-allowed'
                : justAdded
                  ? 'hb-btn-gold font-semibold'
                  : 'hb-btn-outline text-[#D5A044]'
            }`}
          >
            {outOfStock ? 'Sold Out' : justAdded ? '✓ Added' : '+ Select'}
          </button>
        </div>
      </div>
    </div>
  );
}

function LeftPageSheet({ spread, addedId, onAdd, onPrevPage, hasPrev }) {
  if (!spread) return null;

  if (spread.type === 'cover' || spread.type === 'back') {
    return (
      <div className="h-full min-h-[540px] lg:min-h-[600px] p-8 sm:p-11 flex flex-col justify-between bg-[#180407] text-[#F3E6D2]">
        <div className="flex justify-between text-[10px] uppercase tracking-[0.28em] text-[#D5A044]/65">
          <span>Heritage Brews</span>
          <span>Est. 1892</span>
        </div>
        <div className="text-center space-y-4 my-auto py-8">
          <p className="text-[11px] uppercase tracking-[0.3em] text-[#D5A044]/80">
            Inside Flyleaf
          </p>
          <p className="font-headline italic text-2xl text-[#F3E6D2]/85 max-w-xs mx-auto leading-relaxed">
            &ldquo;Slowly simmered in heirloom brass, served unhurried inside our Jaipur courtyard.&rdquo;
          </p>
        </div>
        <div className="text-[10px] uppercase tracking-[0.26em] text-[#D5A044]/55 text-center">
          Jaipur Cellar Archives
        </div>
      </div>
    );
  }

  return (
    <div
      className="h-full min-h-[520px] lg:min-h-[610px] p-6 sm:p-10 lg:pr-12 flex flex-col justify-between bg-gradient-to-br from-[#570B19]/22 via-[#180407] to-[#180407] text-[#F3E6D2]"
    >
      <div>
        {/* Chapter Header or Continuation Running Header */}
        {spread.isContinuation ? (
          <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#D5A044]/20 text-[10px] uppercase tracking-[0.26em] text-[#D5A044]/75">
            <span>Chapter {spread.chapterRoman} · {spread.categoryName}</span>
            <span>Continued</span>
          </div>
        ) : (
          <div className="text-center pb-5 mb-5 border-b border-[#D5A044]/22">
            <p className="text-[10px] uppercase tracking-[0.34em] text-[#D5A044]/85 mb-1.5">
              Chapter {spread.chapterRoman}
            </p>
            <h2 className="font-headline text-3xl sm:text-4xl font-normal text-[#F3E6D2]">
              {spread.categoryName}
            </h2>
            <div className="hb-divider text-[#D5A044]/75 text-[10px] mt-2.5 max-w-[160px] mx-auto">
              ❖
            </div>
          </div>
        )}

        {spread.leftItems.length === 0 ? (
          <p className="text-center font-headline italic text-[#F3E6D2]/55 py-12">
            Seasonal reserve currently being catalogued.
          </p>
        ) : (
          <div>
            {spread.leftItems.map((product) => (
              <MenuFolioRow
                key={product.id}
                product={product}
                addedId={addedId}
                onAdd={onAdd}
              />
            ))}
          </div>
        )}
      </div>

      {/* Left Page Footer */}
      <div className="pt-5 mt-5 border-t border-[#D5A044]/14 flex items-center justify-between text-[10px] uppercase tracking-[0.24em] text-[#D5A044]/65">
        {hasPrev ? (
          <button
            type="button"
            onClick={onPrevPage}
            className="hover:text-[#D5A044] transition-colors flex items-center gap-1.5 py-1"
          >
            <span aria-hidden="true">←</span>
            <span>Turn Back</span>
          </button>
        ) : (
          <span>Jaipur Cellar</span>
        )}
        <span className="tabular-nums">Page {String(spread.leftFolio).padStart(2, '0')}</span>
      </div>
    </div>
  );
}

function RightPageSheet({ spread, addedId, onAdd, onNextPage, hasNext }) {
  if (!spread) return null;

  if (spread.type === 'cover' || spread.type === 'back') {
    return (
      <div className="h-full min-h-[540px] lg:min-h-[600px] p-8 sm:p-11 flex flex-col justify-between bg-gradient-to-bl from-[#570B19]/32 via-[#180407] to-[#180407] text-[#F3E6D2]">
        <div className="flex justify-end text-[10px] uppercase tracking-[0.28em] text-[#D5A044]/65">
          <span>Royal Index</span>
        </div>
        <div className="text-center space-y-5 my-auto py-8">
          <span className="font-headline italic text-3xl text-[#D5A044] block">
            Heritage Brews
          </span>
          <p className="text-sm text-[#F3E6D2]/70 max-w-xs mx-auto leading-relaxed">
            Every vessel is poured with single-estate leaves, hand-pounded Kerala botanicals, and unhurried craft.
          </p>
        </div>
        <div className="text-[10px] uppercase tracking-[0.26em] text-[#D5A044]/55 text-center">
          विरासत चाय
        </div>
      </div>
    );
  }

  return (
    <div
      className="h-full min-h-[520px] lg:min-h-[610px] p-6 sm:p-10 lg:pl-12 flex flex-col justify-between bg-gradient-to-bl from-[#570B19]/24 via-[#180407] to-[#180407] text-[#F3E6D2] relative"
    >
      <div>
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#D5A044]/20 text-[10px] uppercase tracking-[0.26em] text-[#D5A044]/75">
          <span>{spread.categoryName}</span>
          <span>{spread.totalInCategory} Selections</span>
        </div>

        {spread.rightItems.length > 0 ? (
          <div>
            {spread.rightItems.map((product) => (
              <MenuFolioRow
                key={product.id}
                product={product}
                addedId={addedId}
                onAdd={onAdd}
              />
            ))}
          </div>
        ) : (
          <div className="my-8 p-7 rounded-2xl border border-[#D5A044]/22 bg-[#570B19]/20 text-center space-y-4">
            <span className="text-[10px] uppercase tracking-[0.3em] text-[#D5A044]/75 block">
              Sommelier&apos;s Note
            </span>
            <h3 className="font-headline italic text-2xl text-[#D5A044]">
              On Slow Decoction
            </h3>
            <p className="text-sm text-[#F3E6D2]/75 leading-relaxed">
              {getPairingNote(spread.categoryName)}
            </p>
            <div className="pt-2">
              <Link
                to="/sanctuary"
                className="text-[11px] uppercase tracking-[0.18em] text-[#D5A044] underline underline-offset-4 decoration-[#D5A044]/40 hover:decoration-[#D5A044]"
              >
                Ask the Estate Sommelier →
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Right Page Footer + Tactile Page-Turn Cue */}
      <div className="pt-5 mt-5 border-t border-[#D5A044]/14 flex items-center justify-between text-[10px] uppercase tracking-[0.24em] text-[#D5A044]/65">
        <span className="tabular-nums">Page {String(spread.rightFolio).padStart(2, '0')}</span>
        {hasNext ? (
          <button
            type="button"
            onClick={onNextPage}
            className="text-[#D5A044] hover:brightness-110 transition-all flex items-center gap-1.5 font-semibold py-1"
          >
            <span>Next Page</span>
            <span aria-hidden="true">→</span>
          </button>
        ) : (
          <span>End of Menu</span>
        )}
      </div>
    </div>
  );
}

export default function Menu() {
  const { addItem } = useCart();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [addedId, setAddedId] = useState(null);

  // Active physical book state
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [turnState, setTurnState] = useState(null); // { direction: 'next'|'prev', fromIndex: number, toIndex: number }
  const turnTimerRef = useRef(null);

  const fetchMenuData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.get('catalog/categories/');
      const list = Array.isArray(data) ? data : data?.results || [];
      const dbCategories = list.filter(
        (cat) => cat.name !== 'Curations & Gifts' && cat.name !== 'The Estate Vault'
      );
      setCategories(dbCategories);
      setSpreadIndex(0);
      setError(null);
    } catch (err) {
      console.error('Menu loading failed:', err);
      setError('Unable to load offerings right now. Please try again shortly.');
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMenuData();
  }, [fetchMenuData]);

  useEffect(() => {
    return () => {
      if (turnTimerRef.current) clearTimeout(turnTimerRef.current);
    };
  }, []);

  const { spreads, chapterStartSpread } = useMemo(
    () => buildBookSpreads(categories),
    [categories]
  );

  const flipTo = useCallback(
    (targetIdx) => {
      const clamped = Math.max(0, Math.min(spreads.length - 1, targetIdx));
      if (clamped === spreadIndex || turnState) return;

      // Instant jump if returning directly to cover or turning from closed cover/back cover cleanly
      if (spreadIndex === 0 || clamped === 0 || spreads[clamped]?.type === 'back' || spreads[spreadIndex]?.type === 'back') {
        setSpreadIndex(clamped);
        return;
      }

      const direction = clamped > spreadIndex ? 'next' : 'prev';
      setTurnState({ direction, fromIndex: spreadIndex, toIndex: clamped });

      if (turnTimerRef.current) clearTimeout(turnTimerRef.current);
      turnTimerRef.current = setTimeout(() => {
        setSpreadIndex(clamped);
        setTurnState(null);
      }, 660);
    },
    [spreadIndex, spreads, turnState]
  );

  // Keyboard arrow navigation
  useEffect(() => {
    const handleKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') {
        flipTo(spreadIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        flipTo(spreadIndex - 1);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [flipTo, spreadIndex]);

  const handleAdd = (product) => {
    addItem({ ...product, type: 'product' });
    setAddedId(product.id);
    setTimeout(() => {
      setAddedId((prev) => (prev === product.id ? null : prev));
    }, 1200);
  };

  const currentSpread = spreads[spreadIndex] || spreads[0];
  const fromSpread = turnState ? spreads[turnState.fromIndex] : null;
  const toSpread = turnState ? spreads[turnState.toIndex] : null;
  const totalContentSpreads = Math.max(spreads.length - 2, 0);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-xs uppercase tracking-[0.24em] text-[#D5A044]/80">
          Unsealing the Menu Book...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-[#F3E6D2] font-body pt-28 pb-24">
      {/* Compact Header & Chapter Bookmarks */}
      <header className="max-w-screen-xl mx-auto px-6 sm:px-10 pb-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-4 text-[11px] uppercase tracking-[0.26em] text-[#D5A044]/85 mb-3">
              <span>The Royal Menu Book · Est. 1892</span>
              <span className="h-px w-14 bg-gradient-to-r from-[#D5A044]/75 to-transparent" />
            </div>
            <h1 className="font-headline text-4xl sm:text-6xl font-normal tracking-tight leading-none">
              <span className="text-[#F3E6D2]">Teas, Roasts &amp; </span>
              <span className="italic text-[#D5A044]">Sweets</span>
            </h1>
          </div>

          <p className="text-xs uppercase tracking-[0.2em] text-[#D5A044]/75">
            {currentSpread?.type === 'cover'
              ? 'Front Cover · Click to Open'
              : currentSpread?.type === 'back'
                ? 'Back Cover · Closing Seal'
                : `Spread ${spreadIndex} of ${totalContentSpreads} · Use ← / → or Page Edges`}
          </p>
        </div>

        {/* Bookmark Chapter Strip */}
        {categories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5 mt-7">
            <button
              type="button"
              onClick={() => flipTo(0)}
              className={`px-4 py-1.5 text-[11px] uppercase tracking-[0.16em] transition-colors ${
                spreadIndex === 0 ? 'hb-btn-gold font-semibold' : 'hb-btn-outline text-[#F3E6D2]/80'
              }`}
            >
              Cover
            </button>
            {categories.map((cat, idx) => {
              const isChapterActive =
                currentSpread?.type === 'spread' &&
                String(currentSpread.categoryId) === String(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => flipTo(chapterStartSpread[cat.id] ?? 1)}
                  className={`px-4 py-1.5 text-[11px] uppercase tracking-[0.16em] transition-colors ${
                    isChapterActive
                      ? 'hb-btn-gold font-semibold'
                      : 'hb-btn-outline text-[#F3E6D2]/80'
                  }`}
                >
                  <span className="opacity-70 mr-1.5">{ROMAN_NUMERALS[idx] || idx + 1}.</span>
                  {cat.name}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Error State */}
      {error && (
        <div className="max-w-lg mx-auto mt-6 mb-10 p-8 hb-frame text-center space-y-4">
          <p className="text-sm text-[#F3E6D2]/80">{error}</p>
          <button
            type="button"
            onClick={fetchMenuData}
            className="px-6 py-2.5 hb-btn-gold text-[11px] uppercase tracking-[0.18em] font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* BOOKLET VIEWPORT */}
      {!error && (
        <section className="max-w-screen-xl mx-auto px-4 sm:px-8 lg:px-10 hb-book-stage">
          {/* 1. EMBOSSED CLOSED HARDCOVER FRONT COVER */}
          {currentSpread?.type === 'cover' && (
            <div className="hb-cover-entrance max-w-xl mx-auto">
              <div
                role="button"
                tabIndex={0}
                onClick={() => flipTo(1)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    flipTo(1);
                  }
                }}
                aria-label="Open Royal Menu Book"
                className="relative cursor-pointer group"
              >
                {/* Layered Fore-Edge Paper Stack Effect (Right edge thickness) */}
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute top-3 -right-2.5 bottom-3 w-4 rounded-r-2xl bg-gradient-to-b from-[#D5A044]/35 via-[#F3E6D2]/20 to-[#D5A044]/35 border-y border-r border-[#D5A044]/40"
                />
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute top-5 -right-4 bottom-5 w-3 rounded-r-2xl bg-[#570B19]/70 border-y border-r border-[#D5A044]/28"
                />

                {/* Velvet-Bound Hardcover Front */}
                <div className="relative rounded-[28px] p-3 bg-gradient-to-br from-[#570B19] via-[#180407] to-[#570B19]/85 border border-[#D5A044]/55 shadow-[0_36px_90px_rgba(6,1,2,0.9)] overflow-hidden">
                  {/* Spine Bind Accent on Left Edge */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-[#0C0204]/90 via-[#570B19]/55 to-transparent border-r border-[#D5A044]/25"
                  />

                  <div className="relative rounded-[20px] border border-[#D5A044]/35 p-8 sm:p-12 pl-11 sm:pl-14 min-h-[540px] flex flex-col justify-between bg-gradient-to-b from-[#180407]/88 via-[#180407]/95 to-[#570B19]/35">
                    <CornerOrnament className="absolute top-3 left-8" />
                    <CornerOrnament className="absolute top-3 right-3 rotate-90" />
                    <CornerOrnament className="absolute bottom-3 left-8 -rotate-90" />
                    <CornerOrnament className="absolute bottom-3 right-3 rotate-180" />

                    <div className="text-center pt-2">
                      <p className="text-[10px] uppercase tracking-[0.34em] text-[#D5A044]/85">
                        विरासत चाय · Jaipur
                      </p>
                    </div>

                    <div className="text-center space-y-6 my-8">
                      <div className="w-20 h-20 mx-auto rounded-full border border-[#D5A044]/50 p-2.5 bg-[#570B19]/35 shadow-[0_0_40px_rgba(213,160,68,0.2)] flex items-center justify-center">
                        <img
                          src="/images/Logo_new.webp"
                          alt="Heritage Brews Crest"
                          className="w-full h-full object-contain"
                        />
                      </div>

                      <div className="space-y-2">
                        <p className="text-[11px] uppercase tracking-[0.32em] text-[#F3E6D2]/65">
                          House of Heritage Brews
                        </p>
                        <h2 className="font-headline text-4xl sm:text-5xl font-normal text-[#F3E6D2] tracking-tight">
                          The Royal <br />
                          <span className="italic text-[#D5A044]">Menu Book</span>
                        </h2>
                      </div>

                      <div className="hb-divider text-[#D5A044]/80 text-xs max-w-[200px] mx-auto">
                        ◆
                      </div>

                      {categories.length > 0 && (
                        <div className="space-y-1.5 text-xs text-[#F3E6D2]/70 font-headline italic text-base">
                          {categories.map((cat, idx) => (
                            <p key={cat.id}>
                              {ROMAN_NUMERALS[idx] || idx + 1}. {cat.name}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="text-center space-y-3 pb-1">
                      <span className="inline-flex items-center gap-2 hb-btn-gold px-7 py-3 text-[11px] uppercase tracking-[0.2em] font-semibold group-hover:scale-[1.03] transition-transform">
                        <span>Open Menu Book</span>
                        <span aria-hidden="true">→</span>
                      </span>
                      <p className="text-[10px] uppercase tracking-[0.26em] text-[#D5A044]/55">
                        Established 1892
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. OPEN TWO-PAGE SPREAD WITH 3D FLIP LEAF */}
          {currentSpread?.type === 'spread' && (
            <div className="relative">
              {/* Outer Stacked Book Fore-Edge Thickness */}
              <div
                aria-hidden="true"
                className="hidden lg:block absolute top-3 -left-2.5 bottom-3 w-3 rounded-l-2xl bg-gradient-to-b from-[#D5A044]/28 via-[#F3E6D2]/12 to-[#D5A044]/28 border-y border-l border-[#D5A044]/30"
              />
              <div
                aria-hidden="true"
                className="hidden lg:block absolute top-3 -right-2.5 bottom-3 w-3 rounded-r-2xl bg-gradient-to-b from-[#D5A044]/28 via-[#F3E6D2]/12 to-[#D5A044]/28 border-y border-r border-[#D5A044]/30"
              />

              {/* Velvet Leather Open Hardcover */}
              <div className="relative rounded-[28px] p-2 sm:p-3 bg-gradient-to-br from-[#570B19]/75 via-[#180407] to-[#570B19]/65 border border-[#D5A044]/42 shadow-[0_34px_95px_rgba(6,1,2,0.92)]">
                <div className="relative rounded-[20px] overflow-hidden border border-[#D5A044]/26 bg-[#180407] hb-book-spread">
                  {/* Corner Gold Ornaments */}
                  <CornerOrnament className="absolute top-3 left-3 z-20" />
                  <CornerOrnament className="absolute top-3 right-3 z-20 rotate-90" />
                  <CornerOrnament className="absolute bottom-3 left-3 z-20 -rotate-90" />
                  <CornerOrnament className="absolute bottom-3 right-3 z-20 rotate-180" />

                  {/* Ruby Bookmark Ribbon (Top Center) */}
                  <div
                    aria-hidden="true"
                    className="hidden lg:block absolute top-0 left-1/2 -translate-x-1/2 z-30 w-5 h-10 bg-gradient-to-b from-[#9D1834] to-[#570B19] border-x border-[#D5A044]/55 shadow-md"
                    style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 76%, 0 100%)' }}
                  />

                  {/* Center 3D Bound Book Spine Crease */}
                  <div
                    aria-hidden="true"
                    className="hidden lg:block pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-12 z-20"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent 0%, rgba(8,1,3,0.78) 44%, rgba(213,160,68,0.32) 50%, rgba(8,1,3,0.78) 56%, transparent 100%)',
                    }}
                  />

                  {/* BASE BOOK SPREAD */}
                  <div
                    className={`relative grid grid-cols-1 lg:grid-cols-2 ${
                      turnState
                        ? turnState.direction === 'next'
                          ? 'hb-mobile-turn-next'
                          : 'hb-mobile-turn-prev'
                        : ''
                    }`}
                  >
                    {/* Tactile Outer Left & Right Margin Flip Zones (Desktop) */}
                    {spreadIndex > 0 && !turnState && (
                      <button
                        type="button"
                        aria-label="Flip to previous page"
                        onClick={() => flipTo(spreadIndex - 1)}
                        className="hidden lg:block absolute inset-y-0 left-0 w-7 z-20 cursor-pointer hover:bg-gradient-to-r hover:from-[#D5A044]/10 hover:to-transparent transition-colors"
                      />
                    )}
                    {spreadIndex < spreads.length - 1 && !turnState && (
                      <button
                        type="button"
                        aria-label="Flip to next page"
                        onClick={() => flipTo(spreadIndex + 1)}
                        className="hidden lg:block absolute inset-y-0 right-0 w-7 z-20 cursor-pointer hover:bg-gradient-to-l hover:from-[#D5A044]/10 hover:to-transparent transition-colors"
                      />
                    )}
                    {/* Base Left Page */}
                    <div className="border-b lg:border-b-0 border-[#D5A044]/20">
                      <LeftPageSheet
                        spread={
                          turnState
                            ? turnState.direction === 'next'
                              ? fromSpread
                              : toSpread
                            : currentSpread
                        }
                        addedId={addedId}
                        onAdd={handleAdd}
                        onPrevPage={() => flipTo(spreadIndex - 1)}
                        hasPrev={spreadIndex > 0}
                      />
                    </div>

                    {/* Base Right Page */}
                    <div>
                      <RightPageSheet
                        spread={
                          turnState
                            ? turnState.direction === 'next'
                              ? toSpread
                              : fromSpread
                            : currentSpread
                        }
                        addedId={addedId}
                        onAdd={handleAdd}
                        onNextPage={() => flipTo(spreadIndex + 1)}
                        hasNext={spreadIndex < spreads.length - 1}
                      />
                    </div>
                  </div>

                  {/* DESKTOP 3D FLYING PAGE-TURN LEAF OVERLAY */}
                  {turnState && fromSpread && toSpread && (
                    <div
                      aria-hidden="true"
                      className={`hidden lg:block hb-turn-leaf ${
                        turnState.direction === 'next' ? 'hb-turn-leaf--next' : 'hb-turn-leaf--prev'
                      }`}
                    >
                      <div className="hb-turn-face bg-[#180407] border-l border-[#D5A044]/25">
                        {turnState.direction === 'next' ? (
                          <RightPageSheet
                            spread={fromSpread}
                            addedId={addedId}
                            onAdd={handleAdd}
                            onNextPage={() => {}}
                            hasNext
                          />
                        ) : (
                          <LeftPageSheet
                            spread={fromSpread}
                            addedId={addedId}
                            onAdd={handleAdd}
                            onPrevPage={() => {}}
                            hasPrev
                          />
                        )}
                      </div>

                      <div
                        className={`hb-turn-face bg-[#180407] border-r border-[#D5A044]/25 ${
                          turnState.direction === 'next'
                            ? 'hb-turn-face--back-next'
                            : 'hb-turn-face--back-prev'
                        }`}
                      >
                        {turnState.direction === 'next' ? (
                          <LeftPageSheet
                            spread={toSpread}
                            addedId={addedId}
                            onAdd={handleAdd}
                            onPrevPage={() => {}}
                            hasPrev
                          />
                        ) : (
                          <RightPageSheet
                            spread={toSpread}
                            addedId={addedId}
                            onAdd={handleAdd}
                            onNextPage={() => {}}
                            hasNext
                          />
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Navigation Controls Under Book */}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
                <button
                  type="button"
                  disabled={Boolean(turnState)}
                  onClick={() => flipTo(spreadIndex - 1)}
                  className="hb-btn-outline px-6 py-2.5 text-xs uppercase tracking-[0.16em] disabled:opacity-45"
                >
                  {spreadIndex === 1 ? '← Close to Cover' : '← Previous Page'}
                </button>

                {/* Page Dot Progress Track */}
                <div className="flex items-center gap-2" aria-label="Menu book page progress">
                  {spreads.map((sp, idx) => (
                    <button
                      key={sp.id}
                      type="button"
                      aria-label={
                        sp.type === 'cover'
                          ? 'Go to Front Cover'
                          : sp.type === 'back'
                            ? 'Go to Back Cover'
                            : `Go to ${sp.categoryName} spread ${idx}`
                      }
                      onClick={() => flipTo(idx)}
                      className={`h-2 rounded-full transition-all ${
                        idx === spreadIndex
                          ? 'w-7 bg-[#D5A044]'
                          : 'w-2 bg-[#D5A044]/28 hover:bg-[#D5A044]/60'
                      }`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  disabled={Boolean(turnState)}
                  onClick={() => flipTo(spreadIndex + 1)}
                  className="hb-btn-gold px-6 py-2.5 text-xs uppercase tracking-[0.16em] font-semibold disabled:opacity-45"
                >
                  {spreadIndex === spreads.length - 2 ? 'Closing Seal →' : 'Flip Next Page →'}
                </button>
              </div>
            </div>
          )}

          {/* 3. CLOSING BACK COVER */}
          {currentSpread?.type === 'back' && (
            <div className="hb-cover-entrance max-w-xl mx-auto">
              <div className="rounded-[28px] p-3 bg-gradient-to-br from-[#570B19] via-[#180407] to-[#570B19]/80 border border-[#D5A044]/50 shadow-[0_36px_90px_rgba(6,1,2,0.9)]">
                <div className="relative rounded-[20px] border border-[#D5A044]/32 p-8 sm:p-12 min-h-[520px] flex flex-col justify-between text-center bg-[#180407]/95">
                  <CornerOrnament className="absolute top-3 left-3" />
                  <CornerOrnament className="absolute top-3 right-3 rotate-90" />
                  <CornerOrnament className="absolute bottom-3 left-3 -rotate-90" />
                  <CornerOrnament className="absolute bottom-3 right-3 rotate-180" />

                  <p className="text-[10px] uppercase tracking-[0.32em] text-[#D5A044]/80">
                    End of Folio · Heritage Brews
                  </p>

                  <div className="space-y-5 my-8">
                    <h2 className="font-headline text-4xl sm:text-5xl font-normal text-[#F3E6D2]">
                      May Every Cup <br />
                      <span className="italic text-[#D5A044]">Linger Warmly.</span>
                    </h2>
                    <p className="text-sm text-[#F3E6D2]/72 max-w-sm mx-auto leading-relaxed">
                      Experience these harvests freshly poured inside our Jaipur haveli, or craft a custom whole-spice blend to carry home.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-4 pt-3">
                      <Link
                        to="/reservation"
                        className="hb-btn-gold px-7 py-3 text-xs uppercase tracking-[0.16em] font-semibold"
                      >
                        Reserve Table →
                      </Link>
                      <Link
                        to="/chai-masala"
                        className="hb-btn-outline px-6 py-3 text-xs uppercase tracking-[0.16em]"
                      >
                        Custom Blend
                      </Link>
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-6 pt-4 border-t border-[#D5A044]/16">
                    <button
                      type="button"
                      onClick={() => flipTo(spreads.length - 2)}
                      className="text-xs uppercase tracking-[0.18em] text-[#D5A044]/80 hover:text-[#D5A044]"
                    >
                      ← Back to Last Page
                    </button>
                    <button
                      type="button"
                      onClick={() => flipTo(0)}
                      className="text-xs uppercase tracking-[0.18em] text-[#F3E6D2]/65 hover:text-[#D5A044]"
                    >
                      Close Booklet ↺
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
