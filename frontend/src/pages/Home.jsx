import React, { useState } from 'react';
import { Link } from 'react-router-dom';

const STATS = [
  { icon: 'history_edu', value: '1892', label: 'Haveli Provenance' },
  { icon: 'landscape', value: '4 Estates', label: 'Single-Origin Gardens' },
  { icon: 'local_fire_department', value: 'Brass', label: 'Slow Decoction' },
  { icon: 'auto_awesome', value: 'Royal Guild', label: 'AI & Sommelier Craft' },
];

const CRAFT_HIGHLIGHTS = [
  { icon: 'eco', text: 'Single-Estate Whole Leaf Harvests' },
  { icon: 'spa', text: 'Hand-Pounded Kerala & Kashmir Spices' },
  { icon: 'coffee', text: 'Slow Brass-Filtered Coorg Peaberry' },
  { icon: 'stars', text: 'Archivist Sommelier Pairing Concierge' },
];

const FEATURED_OFFERINGS = [
  { name: 'Zaffrani Masala Chai', note: 'Assam CTC, Kashmiri saffron, green cardamom', price: '₹245' },
  { name: 'Mysore Filter Coffee', note: 'Coorg dark peaberry roast, brass-filtered', price: '₹195' },
  { name: 'Kesar Peda', note: 'Slow-reduced khoya, saffron, pistachio', price: '₹280' },
  { name: 'Awadhi Gulab Jamun', note: 'Warm rose-cardamom infusion syrup', price: '₹199' },
];

export default function Home() {
  const [showCoordinates, setShowCoordinates] = useState(false);

  return (
    <div className="w-full text-[#F3E6D2] font-body overflow-hidden">
      {/* Luminous Deep Velvet & Royal Gold Hero */}
      <section className="relative max-w-screen-xl mx-auto px-6 sm:px-10 pt-32 pb-16 lg:pt-40 lg:pb-20">
        {/* Ambient Garnet & Ruby velvet light blooms */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full bg-[#9D1834]/22 blur-[110px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-10 right-0 w-[480px] h-[480px] rounded-full bg-[#570B19]/45 blur-[120px]"
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Hero Typography & Pill CTAs */}
          <div className="lg:col-span-6 space-y-6">
            <div className="flex items-center gap-4 text-[11px] uppercase tracking-[0.28em] text-[#F3E6D2]/75">
              <span>Established 1892 · Jaipur</span>
              <span className="h-px w-16 bg-gradient-to-r from-[#D5A044]/75 to-transparent" />
            </div>

            <h1 className="font-headline text-5xl sm:text-6xl xl:text-[5.15rem] font-normal tracking-tight leading-[0.98]">
              <span className="text-[#F3E6D2]">Heritage </span>
              <span className="text-[#D5A044]">Brews</span>
            </h1>

            <p className="font-headline text-2xl sm:text-3xl font-normal leading-snug text-[#F3E6D2]">
              Crafting <span className="italic text-[#D5A044]">Timeless</span> Blends <br />
              for a <span className="italic text-[#D5A044]">Sovereign</span> Ritual.
            </p>

            <p className="text-sm sm:text-base text-[#F3E6D2]/70 leading-relaxed max-w-md">
              Single-estate Assam and Darjeeling flushes, brass-filtered Coorg coffee, and royal confections steeped inside our restored Jaipur haveli.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-3">
              <Link
                to="/menu"
                className="hb-btn-gold inline-flex items-center gap-2 px-7 py-3.5 text-xs font-semibold tracking-[0.06em]"
              >
                <span>Explore Treasury</span>
                <span aria-hidden="true">→</span>
              </Link>
              <Link
                to="/sanctuary"
                className="hb-btn-outline inline-flex items-center gap-2 px-7 py-3.5 text-xs font-medium tracking-[0.06em]"
              >
                <span>Consult Sommelier</span>
              </Link>
            </div>
          </div>

          {/* Right Halo Arch & Seamless Feathered Visual */}
          <div className="lg:col-span-6 relative flex items-center justify-center lg:justify-end">
            <div className="relative w-full max-w-[440px] aspect-square flex items-center justify-center">
              {/* Outer Glowing Royal Gold Halo Ring */}
              <div
                aria-hidden="true"
                className="absolute inset-4 rounded-full border border-[#D5A044]/45 shadow-[0_0_70px_rgba(213,160,68,0.2),inset_0_0_45px_rgba(157,24,52,0.28)]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-9 rounded-full border border-[#9D1834]/40"
              />

              {/* Circular Feathered Image melting into Velvet */}
              <div className="relative w-[78%] h-[78%] rounded-full overflow-hidden border border-[#D5A044]/35 shadow-[0_24px_70px_rgba(8,1,3,0.85)]">
                <img
                  className="w-full h-full object-cover brightness-[0.86] contrast-[1.08]"
                  alt="Heritage Brews candlelit royal haveli sanctuary"
                  src="/images/royal_haveli_courtyard.webp"
                  fetchPriority="high"
                  decoding="async"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-tr from-[#180407]/70 via-transparent to-[#570B19]/35"
                />
              </div>

              {/* Subtle Vertical Heritage Pillars */}
              <div className="hidden sm:flex items-center gap-4 absolute -right-4 top-1/2 -translate-y-1/2">
                <div className="flex flex-col items-end gap-2 text-[10px] uppercase tracking-[0.34em] text-[#F3E6D2]/60 font-body">
                  <span>Assam</span>
                  <span className="text-[#D5A044]/85">Coorg</span>
                  <span>Jaipur</span>
                </div>
                <span className="w-px h-24 bg-gradient-to-b from-transparent via-[#D5A044]/55 to-transparent" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Luminous Ruby-Gold Horizon Line + Floating Velvet-Glass Stats Bar */}
      <section className="relative py-6">
        <div aria-hidden="true" className="hb-horizon absolute top-1/2 left-0 -translate-y-1/2" />
        <div className="relative z-10 max-w-5xl mx-auto px-6 sm:px-10">
          <div className="hb-frame px-6 py-6 sm:px-10 grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8">
            {STATS.map((item) => (
              <div key={item.label} className="flex items-center gap-3.5">
                <span className="material-symbols-outlined text-[24px] text-[#D5A044] flex-shrink-0">
                  {item.icon}
                </span>
                <div>
                  <p className="font-headline text-2xl sm:text-[26px] font-medium text-[#F3E6D2] leading-none">
                    {item.value}
                  </p>
                  <p className="text-[11px] text-[#F3E6D2]/60 mt-1">
                    {item.label}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Signature Showcase Card ("Turning Heritage Into Craft" - Inspired by Image 1) */}
      <section className="max-w-screen-xl mx-auto px-6 sm:px-10 py-14">
        <div className="hb-frame relative overflow-hidden p-8 sm:p-12 lg:p-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -bottom-24 w-96 h-96 rounded-full bg-[#9D1834]/35 blur-[95px]"
          />
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.26em] text-[#F3E6D2]/65">
                <span>Our Craft</span>
                <span className="h-px w-12 bg-[#D5A044]/60" />
              </div>
              <h2 className="font-headline text-4xl sm:text-5xl font-normal tracking-tight leading-[1.04]">
                <span className="text-[#F3E6D2]">Turning Heritage </span>
                <br />
                <span className="text-[#D5A044]">Into Ritual</span>
              </h2>
              <p className="text-sm text-[#F3E6D2]/72 leading-relaxed">
                Every infusion respects harvest altitude, hand-pounded spice warmth, and unhurried brass simmering passed down since 1892.
              </p>
            </div>

            <div className="lg:col-span-5 lg:border-l lg:border-[#D5A044]/18 lg:pl-10 space-y-4">
              {CRAFT_HIGHLIGHTS.map((item) => (
                <div key={item.text} className="flex items-center gap-3.5">
                  <span className="w-8 h-8 rounded-full border border-[#D5A044]/35 bg-[#570B19]/35 flex items-center justify-center flex-shrink-0">
                    <span className="material-symbols-outlined text-[16px] text-[#D5A044]">
                      {item.icon}
                    </span>
                  </span>
                  <span className="text-sm text-[#F3E6D2]/85">{item.text}</span>
                </div>
              ))}
            </div>

            {/* Orbital Gold Crest Framing Saffron Chai */}
            <div className="lg:col-span-3 flex items-center justify-center">
              <div className="relative w-48 h-48 flex items-center justify-center">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full border border-[#D5A044]/40 rotate-12 scale-x-110 scale-y-75"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-2 rounded-full border border-[#D5A044]/25 -rotate-12 scale-x-110 scale-y-75"
                />
                <div className="w-36 h-36 rounded-full overflow-hidden border border-[#D5A044]/45 shadow-[0_0_40px_rgba(157,24,52,0.45)]">
                  <img
                    className="w-full h-full object-cover brightness-[0.9] contrast-[1.06]"
                    alt="Golden saffron masala chai prepared with whole spices"
                    src="/images/zaffrani_chai_1775834455709.webp"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Curated Ledger Folio & Visit the Sanctum */}
      <section className="max-w-screen-xl mx-auto px-6 sm:px-10 py-14 pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Bound Menu Book Preview Folio */}
          <div className="lg:col-span-7 rounded-[24px] p-2 bg-gradient-to-br from-[#570B19]/70 via-[#180407] to-[#570B19]/50 border border-[#D5A044]/38 shadow-[0_24px_65px_rgba(6,1,2,0.75)]">
            <div className="h-full rounded-[18px] border border-[#D5A044]/22 bg-[#180407]/95 p-7 sm:p-10 flex flex-col justify-between space-y-8 relative overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#D5A044]/20 pb-5">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.26em] text-[#D5A044]/80 mb-2">
                    Chapter I · Royal Menu Book
                  </p>
                  <h2 className="font-headline text-3xl sm:text-4xl font-normal tracking-tight">
                    From the <span className="italic text-[#D5A044]">House Folio</span>
                  </h2>
                </div>
                <Link
                  to="/menu"
                  className="hb-btn-outline px-5 py-2 text-[11px] uppercase tracking-[0.16em] self-start sm:self-auto"
                >
                  Open Menu Book →
                </Link>
              </div>

              <div className="space-y-4">
                {FEATURED_OFFERINGS.map((item) => (
                  <div key={item.name} className="pb-3 border-b border-[#D5A044]/12 last:border-b-0">
                    <div className="flex items-baseline gap-2.5">
                      <h3 className="font-headline text-2xl font-normal text-[#F3E6D2]">
                        {item.name}
                      </h3>
                      <span
                        aria-hidden="true"
                        className="flex-1 border-b border-dotted border-[#D5A044]/35 min-w-[20px] translate-y-[-4px]"
                      />
                      <span className="font-headline text-xl text-[#D5A044] tabular-nums flex-shrink-0 font-medium">
                        {item.price}
                      </span>
                    </div>
                    <p className="text-[#F3E6D2]/60 mt-0.5 italic font-headline text-base">
                      {item.note}
                    </p>
                  </div>
                ))}
              </div>

              <div className="pt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#D5A044]/18">
                <p className="text-xs text-[#F3E6D2]/65 italic font-headline text-sm">
                  Evening Archive tasting flights seated daily by reservation.
                </p>
                <Link
                  to="/reservation"
                  className="text-xs uppercase tracking-[0.16em] text-[#D5A044] hover:underline underline-offset-4"
                >
                  Reserve Tasting →
                </Link>
              </div>
            </div>
          </div>

          {/* Visit the Sanctum Card */}
          <div className="lg:col-span-5 hb-frame p-8 sm:p-10 flex flex-col justify-between space-y-6">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#D5A044]/80 mb-2">
                Heritage Quarter · Jaipur
              </p>
              <h2 className="font-headline text-3xl sm:text-4xl font-normal tracking-tight">
                Visit the <span className="italic text-[#D5A044]">Sanctum</span>
              </h2>
            </div>

            {showCoordinates ? (
              <div className="rounded-xl border border-[#D5A044]/22 bg-[#180407]/70 p-6 space-y-3 flex-1 flex flex-col justify-center">
                <span className="text-[11px] uppercase tracking-[0.22em] text-[#D5A044]/75">
                  Walled City · Jaipur
                </span>
                <h3 className="font-headline text-2xl font-normal italic text-[#D5A044]">Old Haveli Quarter</h3>
                <p className="text-sm text-[#F3E6D2]/75 leading-relaxed">
                  Nestled two lanes east of Hawa Mahal inside our restored sandstone courtyard. Complimentary valet service daily from 6:00 PM.
                </p>
                <p className="text-xs uppercase tracking-[0.18em] text-[#D5A044]/75 pt-1 tabular-nums">
                  26.9239° N, 75.8267° E
                </p>
              </div>
            ) : (
              <div className="rounded-xl overflow-hidden border border-[#D5A044]/22 aspect-[16/10]">
                <img
                  className="w-full h-full object-cover brightness-[0.88] contrast-[1.06]"
                  alt="Exterior facade of Heritage Brews in Jaipur"
                  src="/images/heritage_brews_exterior.webp"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            )}

            <div className="space-y-2.5 text-xs text-[#F3E6D2]/78 border-t border-[#D5A044]/16 pt-4">
              <div className="flex justify-between gap-4">
                <span className="text-[#D5A044]/75 uppercase tracking-[0.14em]">Address</span>
                <span className="text-right">12 Old Haveli Row, Jaipur</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#D5A044]/75 uppercase tracking-[0.14em]">Hours</span>
                <span>Daily, 10 AM – 11 PM</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#D5A044]/75 uppercase tracking-[0.14em]">Concierge</span>
                <span className="tabular-nums">+91 70098 55442</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/reservation"
                className="hb-btn-gold flex-1 text-center px-5 py-3 text-xs font-semibold tracking-[0.06em]"
              >
                Reserve Table
              </Link>
              <button
                type="button"
                onClick={() => setShowCoordinates((prev) => !prev)}
                className="hb-btn-outline px-4 py-3 text-xs font-medium"
              >
                {showCoordinates ? 'Photo' : 'Coordinates'}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
