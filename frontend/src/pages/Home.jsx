import React, { useState } from 'react';
import { Link } from 'react-router-dom';

export default function Home() {
  const [isFlipped, setIsFlipped] = useState(false);

  const handleFlipKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setIsFlipped((prev) => !prev);
    }
  };

  return (
    <div className="w-full bg-[#fcf9ee] text-[#1c1c15] font-body relative">
      <style>{`
        .indian-arch {
          border-top-left-radius: 50% 120px;
          border-top-right-radius: 50% 120px;
          box-shadow: inset 0px 10px 25px rgba(244,196,48,0.2);
          border-top: 4px solid #F4C430;
        }
        .flip-container {
          perspective: 1000px;
          cursor: pointer;
        }
        .flip-inner {
          position: relative;
          width: 100%;
          height: 100%;
          transition: transform 0.8s cubic-bezier(0.4, 0.0, 0.2, 1);
          transform-style: preserve-3d;
        }
        .flip-container.flipped .flip-inner {
          transform: rotateY(180deg);
        }
        .flip-front, .flip-back {
          position: absolute;
          width: 100%;
          height: 100%;
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
          overflow: hidden;
        }
        .flip-back {
          transform: rotateY(180deg);
        }
      `}</style>

      {/* Hero Section */}
      <section className="relative min-h-[820px] flex items-center justify-center overflow-hidden py-28 z-10">
        <div className="absolute inset-0 z-0">
          <img
            className="w-full h-full object-cover brightness-[1.05] contrast-[1.04]"
            alt="Vibrant royal haveli courtyard bathed in golden sunlight with brass accents"
            src="/images/royal_haveli_courtyard.webp"
            fetchPriority="high"
            decoding="async"
          />
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#fcf9ee] to-transparent" />
        </div>

        {/* Glass Arch Overlay */}
        <div className="relative z-10 w-full max-w-3xl mx-auto px-8 py-16 bg-[#fcf9ee]/85 backdrop-blur-md indian-arch text-center flex flex-col items-center mt-20">
          <h1 className="text-5xl md:text-8xl font-headline text-[#890000] font-extrabold tracking-tighter leading-[0.95] mb-8 drop-shadow-md">
            The Heritage<br />
            <span className="text-[#7b5800]">of Indian Brews.</span>
          </h1>
          <p className="text-xl md:text-2xl text-[#1c1c15] font-body italic opacity-95 max-w-xl mb-10">
            Steeped in vibrant tradition, served with absolute soul. A sensory journey through the majestic tea and coffee culture of the subcontinent.
          </p>
          <Link
            to="/sanctuary"
            className="bg-[#890000] text-[#fcf9ee] px-10 py-4 font-headline text-lg md:text-xl uppercase tracking-widest flex items-center gap-4 hover:bg-[#7b5800] hover:-translate-y-1 transition-all duration-300 shadow-[0_10px_30px_rgba(137,0,0,0.35)]"
          >
            Explore the Treasury
            <span className="material-symbols-outlined text-[#fcf9ee]" style={{ fontVariationSettings: "'FILL' 1" }}>
              arrow_right_alt
            </span>
          </Link>
        </div>
      </section>

      {/* Philosophy Section */}
      <section className="py-28 px-8 bg-[#fcf9ee] overflow-hidden relative z-10">
        <div className="absolute inset-x-8 top-8 bottom-8 border-[12px] border-[#890000]/5 pointer-events-none z-20" />

        <div className="max-w-screen-xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-16 items-center relative z-10">
          <div className="relative group h-full flex flex-col pt-8">
            <div className="relative z-10 mt-8 mb-8 shadow-2xl shadow-[#7b5800]/20">
              <div className="absolute -top-4 -left-4 w-full h-full bg-[#e5e2d8] border border-[#7b5800]/20 -z-10" />
              <img
                className="w-full aspect-square object-cover grayscale-[0.08] hover:grayscale-0 transition-all duration-500 relative z-10"
                alt="Artisanal slow-boiling masala chai with whole spices"
                src="/images/elaichi_chai_1775770295145.webp"
                loading="lazy"
                decoding="async"
                width="720"
                height="720"
              />
            </div>

            <div className="mt-6 text-center px-8 opacity-85 border-t border-b border-[#7b5800]/20 py-6 relative">
              <span className="font-headline text-[#890000] text-3xl italic">A Ritual of Heritage</span>
              <div className="absolute left-1/2 -top-3 -translate-x-1/2 bg-[#fcf9ee] px-2 text-[#7b5800]">
                <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
                  eco
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-8">
            <span className="text-[#7b5800] font-headline text-xl tracking-widest uppercase">Since 1892</span>
            <h2 className="text-4xl md:text-6xl font-headline text-[#1c1c15] font-bold tracking-tight">
              Brewed by the Ancients
            </h2>
            <div className="flex flex-col gap-6 text-[#58413f] font-body text-lg leading-relaxed">
              <p>
                At Heritage Tea Co., we reject the rush of the modern age. Our masala chai is slow-boiled for hours in heavy brass vessels, allowing the essence of hand-crushed cardamom and ginger to fully integrate with the robust leaves.
              </p>
              <p>
                Our South Indian Filter Coffee is a ritual of patience. We source beans exclusively from the shade-grown estates of Coorg, blended with a precise ratio of chicory, then decocted through traditional brass filters for a velvet finish.
              </p>
              <p>
                Every spice—from the star anise of Kerala to the saffron of Kashmir—is ethically sourced directly from heritage farmers who honor the land as their ancestors did.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Menu Section: Bento Grid */}
      <section className="py-28 bg-[#f7f4e9]">
        <div className="max-w-screen-2xl mx-auto px-8">
          <div className="flex flex-col md:flex-row justify-between items-end mb-16 gap-8">
            <div>
              <h2 className="text-4xl md:text-7xl font-headline text-[#1c1c15] font-extrabold tracking-tighter">
                The Traditional Treasury
              </h2>
              <p className="text-[#58413f] text-xl italic font-body mt-4">
                A curated selection of our most prized offerings.
              </p>
            </div>
            <Link
              to="/menu"
              className="text-[#7b5800] font-headline text-2xl flex items-center gap-2 border-b border-[#7b5800]/30 pb-2 hover:text-[#890000] transition-colors"
            >
              View Full Menu <span className="material-symbols-outlined">menu_book</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Bento Item 1: Tea */}
            <div className="md:col-span-8 bg-white p-10 md:p-12 flex flex-col justify-between group border border-[#e5e2d8]">
              <div className="flex justify-between items-start gap-4">
                <div>
                  <h3 className="text-3xl md:text-4xl font-headline text-[#890000] font-bold">
                    Zaffrani Masala Chai
                  </h3>
                  <p className="text-[#58413f] mt-2 max-w-sm">
                    Premium Assam CTC blend infused with hand-picked Saffron threads, whole spices, and caramelized milk.
                  </p>
                </div>
                <span className="text-3xl font-headline text-[#7b5800]">₹245</span>
              </div>
              <div className="mt-8 overflow-hidden h-[360px]">
                <img
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  alt="Golden saffron tea served with whole spices"
                  src="/images/zaffrani_chai_1775834455709.webp"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </div>

            {/* Bento Item 2: Coffee */}
            <div className="md:col-span-4 bg-[#F4C430] text-[#1c1c15] p-10 md:p-12 flex flex-col justify-between">
              <div className="flex flex-col gap-4">
                <span className="text-[#890000] font-headline text-lg font-bold">Specialty Brew</span>
                <h3 className="text-3xl md:text-4xl font-headline font-bold">Mysore Filter Coffee</h3>
                <p className="opacity-85 italic">
                  Dark roasted Peaberry beans from Coorg, traditionally dripped through a brass filter.
                </p>
                <span className="text-3xl font-headline text-[#890000] font-bold mt-2">₹195</span>
              </div>
              <img
                className="w-full h-56 object-cover mt-8 shadow-md"
                alt="South Indian filter coffee served in a traditional brass tumbler and dabara"
                src="/images/filter_kaapi_1775834471070.webp"
                loading="lazy"
                decoding="async"
              />
            </div>

            {/* Bento Item 3: Sweets */}
            <div className="md:col-span-4 bg-[#e5e2d8] p-8 flex flex-col gap-6">
              <div className="flex justify-between items-end">
                <h3 className="text-2xl font-headline text-[#1c1c15] font-bold">Kesar Peda</h3>
                <span className="text-xl font-headline text-[#7b5800]">₹280</span>
              </div>
              <img
                className="w-full h-48 object-cover"
                alt="Saffron Kesar Peda topped with pistachios"
                src="/images/kesar_peda.webp"
                loading="lazy"
                decoding="async"
              />
            </div>

            {/* Bento Item 4: Sweets 2 */}
            <div className="md:col-span-4 bg-[#f1eee3] p-8 flex flex-col gap-6">
              <div className="flex justify-between items-end">
                <h3 className="text-2xl font-headline text-[#1c1c15] font-bold">Awadhi Gulab Jamun</h3>
                <span className="text-xl font-headline text-[#7b5800]">₹199</span>
              </div>
              <img
                className="w-full h-48 object-cover"
                alt="Awadhi Gulab Jamun in rose and cardamom syrup"
                src="/images/awadhi_gulab_jamun.webp"
                loading="lazy"
                decoding="async"
              />
            </div>

            {/* Bento Item 5: Small Card */}
            <div className="md:col-span-4 bg-[#890000] p-8 text-[#fcf9ee] flex flex-col justify-center items-center text-center">
              <h4 className="text-2xl font-headline font-bold mb-4">The Evening Archive</h4>
              <p className="text-sm opacity-85 mb-6">
                A curated flight of three regional teas accompanied by seasonal savories.
              </p>
              <Link
                to="/reservation"
                className="border border-[#fcf9ee]/40 px-6 py-2 text-sm uppercase tracking-widest hover:bg-[#fcf9ee] hover:text-[#890000] transition-colors inline-block"
              >
                Reserved Only
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Location Section */}
      <section className="relative py-28 bg-[#fcf9ee] overflow-hidden">
        <div className="max-w-screen-xl mx-auto px-8 relative z-10 grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-20 items-center justify-center">
          <div className="bg-[#fcf9ee]/95 p-10 md:p-14 flex flex-col justify-center border-[12px] border-double border-[#7b5800]/30 shadow-[0_20px_50px_rgba(123,88,0,0.12)] z-20 relative">
            <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none">
              <span className="material-symbols-outlined text-[240px]">account_balance</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-headline text-[#890000] font-bold mb-10 border-b border-[#7b5800]/20 pb-6">
              Visit the Sanctum
            </h2>
            <div className="flex flex-col gap-8 relative z-10">
              <div className="flex gap-6 items-start">
                <div className="w-12 h-12 rounded-full border border-[#7b5800]/30 flex items-center justify-center bg-[#f2efe4] flex-shrink-0">
                  <span className="material-symbols-outlined text-2xl text-[#7b5800]" style={{ fontVariationSettings: "'FILL' 1" }}>
                    location_on
                  </span>
                </div>
                <div>
                  <h4 className="font-headline text-xl font-bold text-[#7b5800]">Address</h4>
                  <p className="text-[#58413f] font-body">
                    12 Old Haveli Row, Heritage Quarter,<br />Jaipur, Rajasthan 302001
                  </p>
                </div>
              </div>
              <div className="flex gap-6 items-start">
                <div className="w-12 h-12 rounded-full border border-[#7b5800]/30 flex items-center justify-center bg-[#f2efe4] flex-shrink-0">
                  <span className="material-symbols-outlined text-2xl text-[#7b5800]" style={{ fontVariationSettings: "'FILL' 1" }}>
                    schedule
                  </span>
                </div>
                <div>
                  <h4 className="font-headline text-xl font-bold text-[#7b5800]">The Golden Hours</h4>
                  <p className="text-[#58413f] font-body">
                    Monday — Sunday<br />10:00 AM — 11:00 PM
                  </p>
                </div>
              </div>
              <div className="flex gap-6 items-start">
                <div className="w-12 h-12 rounded-full border border-[#7b5800]/30 flex items-center justify-center bg-[#f2efe4] flex-shrink-0">
                  <span className="material-symbols-outlined text-2xl text-[#7b5800]" style={{ fontVariationSettings: "'FILL' 1" }}>
                    call
                  </span>
                </div>
                <div>
                  <h4 className="font-headline text-xl font-bold text-[#7b5800]">Direct Line</h4>
                  <p className="text-[#58413f] font-body">+91 70098 55442</p>
                </div>
              </div>
            </div>
          </div>

          {/* 3D Flippable Map/Cafe Card */}
          <div
            role="button"
            tabIndex={0}
            aria-label="Toggle between Heritage Brews exterior and archival map"
            className={`relative aspect-square w-full max-h-[680px] shadow-2xl shadow-black/50 z-10 border-[8px] border-double border-[#7b5800]/20 mx-auto flip-container group ${
              isFlipped ? 'flipped' : ''
            }`}
            onClick={() => setIsFlipped((prev) => !prev)}
            onKeyDown={handleFlipKeyDown}
          >
            <div className="flip-inner">
              <div className="flip-front">
                <img
                  className="w-full h-full object-cover brightness-[0.95] contrast-[1.08] group-hover:scale-[1.03] transition-transform duration-700"
                  alt="Exterior of the traditional royal Indian heritage cafe"
                  src="/images/heritage_brews_exterior.webp"
                  loading="lazy"
                  decoding="async"
                />
                <div className="absolute inset-x-0 bottom-4 text-center z-30 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <span className="bg-[#890000]/90 text-[#fcf9ee] px-6 py-2 rounded-full font-headline tracking-widest text-sm shadow-xl border border-[#7b5800]/50">
                    CLICK TO FLIP TO MAP
                  </span>
                </div>
              </div>
              <div className="flip-back">
                <img
                  className="w-full h-full object-cover sepia-[0.45] contrast-[1.05]"
                  alt="Archival parchment rendering of Jaipur Heritage Quarter"
                  src="/images/aged_parchment.webp"
                  loading="lazy"
                  decoding="async"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-[#120e0a]/55 text-[#fcf9ee]">
                  <span className="material-symbols-outlined text-5xl text-[#F4C430] mb-4">explore</span>
                  <h3 className="font-headline text-3xl text-[#F4C430] font-bold mb-2">Old Haveli Quarter</h3>
                  <p className="font-body italic text-lg max-w-sm">
                    12 Old Haveli Row, Walled City, Jaipur — steps from Hawa Mahal.
                  </p>
                  <Link
                    to="/reservation"
                    onClick={(e) => e.stopPropagation()}
                    className="mt-6 px-6 py-2.5 bg-[#F4C430] text-[#120e0a] font-headline text-xs uppercase tracking-widest font-bold hover:bg-white transition-colors"
                  >
                    Reserve Your Visit
                  </Link>
                </div>
              </div>
              <div className="absolute inset-0 shadow-[inset_0_0_80px_rgba(0,0,0,0.45)] z-20 pointer-events-none" />
            </div>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 w-full h-48 opacity-20 pointer-events-none mughal-pattern" />
      </section>
    </div>
  );
}
