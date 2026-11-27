import React, { useState } from 'react';
import { Link } from 'react-router-dom';

const PILLARS = [
  {
    num: '01',
    title: 'Slow Brass Decoction',
    copy: 'Whole-leaf Assam CTC simmered gently in heavy brass vessels with hand-crushed cardamom and ginger for depth without bitterness.',
  },
  {
    num: '02',
    title: 'Single-Estate Coorg Roasts',
    copy: 'Shade-grown peaberry beans blended in small batches and dripped through traditional brass filters for a velvet finish.',
  },
  {
    num: '03',
    title: 'Ethical Spice Provenance',
    copy: 'Star anise from Kerala groves and saffron stigmas from Pampore harvested directly alongside legacy growers.',
  },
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
    <div className="w-full bg-[#F5F2EB] text-[#1C1917] font-body">
      {/* Editorial Asymmetric Hero */}
      <section className="max-w-screen-xl mx-auto px-6 sm:px-10 pt-32 pb-24 lg:pt-40 lg:pb-32 border-b border-[#1C1917]/12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-6 space-y-8">
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#1C1917]/55">
              Traditional Tea House · Est. 1892
            </p>
            <h1 className="font-headline text-5xl sm:text-6xl xl:text-[5.25rem] font-normal text-[#1C1917] tracking-tight leading-[0.98]">
              The Heritage <br />
              <span className="italic">of Indian Brews.</span>
            </h1>
            <p className="text-base sm:text-lg text-[#1C1917]/70 leading-relaxed max-w-lg">
              Steeped in unhurried craft. A quiet sensory journey through India&apos;s single-estate tea gardens, brass-filtered coffee, and heritage confections.
            </p>
            <div className="flex flex-wrap items-center gap-5 pt-2">
              <Link
                to="/menu"
                className="bg-[#1C1917] text-[#F5F2EB] px-8 py-4 text-[11px] font-medium uppercase tracking-[0.2em] hover:opacity-85 transition-opacity"
              >
                Explore Menu
              </Link>
              <Link
                to="/sanctuary"
                className="border border-[#1C1917]/30 text-[#1C1917] px-8 py-4 text-[11px] font-medium uppercase tracking-[0.2em] hover:border-[#1C1917] transition-colors"
              >
                Ask the Sommelier
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="aspect-[4/5] max-h-[600px] w-full overflow-hidden border border-[#1C1917]/12 bg-[#1C1917]/[0.03]">
              <img
                className="w-full h-full object-cover"
                alt="Traditional Heritage Brews courtyard in warm daylight"
                src="/images/royal_haveli_courtyard.webp"
                fetchPriority="high"
                decoding="async"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Philosophy */}
      <section className="max-w-screen-xl mx-auto px-6 sm:px-10 py-24 border-b border-[#1C1917]/12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#1C1917]/50 mb-3">
              Craft &amp; Provenance
            </p>
            <h2 className="font-headline text-4xl sm:text-5xl font-normal tracking-tight">
              Brewed with Patience
            </h2>
          </div>
          <p className="text-sm text-[#1C1917]/65 max-w-md leading-relaxed">
            Every blend honors slow preparation—respecting harvest altitude, water temperature, and freshly pounded spices.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 border-t border-[#1C1917]/12">
          {PILLARS.map((pillar, idx) => (
            <div
              key={pillar.num}
              className={`py-10 md:px-8 first:md:pl-0 last:md:pr-0 border-b md:border-b-0 border-[#1C1917]/12 ${
                idx < PILLARS.length - 1 ? 'md:border-r md:border-[#1C1917]/12' : ''
              }`}
            >
              <span className="text-[11px] tracking-[0.2em] text-[#1C1917]/45 block mb-5 tabular-nums">
                {pillar.num}
              </span>
              <h3 className="font-headline text-2xl font-normal text-[#1C1917] mb-3">
                {pillar.title}
              </h3>
              <p className="text-sm text-[#1C1917]/65 leading-relaxed">
                {pillar.copy}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Curated Treasury Preview */}
      <section className="max-w-screen-xl mx-auto px-6 sm:px-10 py-24 border-b border-[#1C1917]/12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <div className="lg:col-span-5">
            <div className="aspect-[4/5] w-full overflow-hidden border border-[#1C1917]/12 bg-[#1C1917]/[0.03]">
              <img
                className="w-full h-full object-cover"
                alt="Golden saffron masala chai prepared with whole spices"
                src="/images/zaffrani_chai_1775834455709.webp"
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#1C1917]/12 pb-6">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#1C1917]/50 mb-2">
                  Signature Selection
                </p>
                <h2 className="font-headline text-4xl sm:text-5xl font-normal tracking-tight">
                  From the Tea Ledger
                </h2>
              </div>
              <Link
                to="/menu"
                className="text-xs uppercase tracking-[0.18em] text-[#1C1917] underline underline-offset-4 decoration-[#1C1917]/30 hover:decoration-[#1C1917]"
              >
                Full Menu →
              </Link>
            </div>

            <div className="divide-y divide-[#1C1917]/10">
              {FEATURED_OFFERINGS.map((item) => (
                <div key={item.name} className="py-5 flex items-baseline justify-between gap-6">
                  <div>
                    <h3 className="font-headline text-2xl font-normal text-[#1C1917]">
                      {item.name}
                    </h3>
                    <p className="text-sm text-[#1C1917]/60 mt-1">{item.note}</p>
                  </div>
                  <span className="font-body text-base text-[#1C1917] tabular-nums flex-shrink-0">
                    {item.price}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#1C1917]/12">
              <p className="text-sm text-[#1C1917]/65">
                Looking for an evening tasting flight? Private seatings available daily.
              </p>
              <Link
                to="/reservation"
                className="border border-[#1C1917] text-[#1C1917] px-6 py-3 text-[11px] uppercase tracking-[0.18em] hover:bg-[#1C1917] hover:text-[#F5F2EB] transition-colors"
              >
                Book Tasting
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Visit the Sanctum */}
      <section className="max-w-screen-xl mx-auto px-6 sm:px-10 py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-6 space-y-10">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#1C1917]/50 mb-3">
                The Tea House
              </p>
              <h2 className="font-headline text-4xl sm:text-5xl font-normal tracking-tight">
                Visit the Sanctum
              </h2>
            </div>

            <div className="divide-y divide-[#1C1917]/12 border-y border-[#1C1917]/12">
              <div className="py-5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <span className="text-[11px] uppercase tracking-[0.18em] text-[#1C1917]/50">Address</span>
                <p className="sm:col-span-2 text-sm text-[#1C1917] leading-relaxed">
                  12 Old Haveli Row, Heritage Quarter, Jaipur, Rajasthan 302001
                </p>
              </div>
              <div className="py-5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <span className="text-[11px] uppercase tracking-[0.18em] text-[#1C1917]/50">Hours</span>
                <p className="sm:col-span-2 text-sm text-[#1C1917]">
                  Monday – Sunday, 10:00 AM – 11:00 PM
                </p>
              </div>
              <div className="py-5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <span className="text-[11px] uppercase tracking-[0.18em] text-[#1C1917]/50">Concierge</span>
                <p className="sm:col-span-2 text-sm text-[#1C1917] tabular-nums">+91 70098 55442</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-4">
              <Link
                to="/reservation"
                className="bg-[#1C1917] text-[#F5F2EB] px-8 py-4 text-[11px] font-medium uppercase tracking-[0.2em] hover:opacity-85 transition-opacity"
              >
                Reserve a Table
              </Link>
              <button
                type="button"
                onClick={() => setShowCoordinates((prev) => !prev)}
                className="border border-[#1C1917]/25 text-[#1C1917] px-6 py-4 text-[11px] uppercase tracking-[0.2em] hover:border-[#1C1917] transition-colors"
              >
                {showCoordinates ? 'Show Courtyard' : 'Location Details'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            {showCoordinates ? (
              <div className="aspect-[4/3] w-full border border-[#1C1917]/20 bg-[#F5F2EB] p-10 flex flex-col justify-between">
                <span className="text-[11px] uppercase tracking-[0.2em] text-[#1C1917]/50">
                  Walled City · Jaipur
                </span>
                <div className="space-y-3">
                  <h3 className="font-headline text-3xl font-normal">Old Haveli Quarter</h3>
                  <p className="text-sm text-[#1C1917]/70 max-w-md leading-relaxed">
                    Located two streets east of Hawa Mahal inside the restored sandstone courtyard. Valet courtyard parking available after 6:00 PM.
                  </p>
                  <p className="text-xs uppercase tracking-[0.18em] text-[#1C1917]/50 pt-2 tabular-nums">
                    26.9239° N, 75.8267° E
                  </p>
                </div>
                <Link
                  to="/reservation"
                  className="self-start text-xs uppercase tracking-[0.18em] underline underline-offset-4"
                >
                  Schedule Tasting →
                </Link>
              </div>
            ) : (
              <div className="aspect-[4/3] w-full overflow-hidden border border-[#1C1917]/12 bg-[#1C1917]/[0.03]">
                <img
                  className="w-full h-full object-cover"
                  alt="Exterior facade of Heritage Brews in Jaipur"
                  src="/images/heritage_brews_exterior.webp"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
