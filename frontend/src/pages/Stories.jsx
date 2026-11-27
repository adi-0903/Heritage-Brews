import React, { useState, useEffect, useCallback, useRef } from 'react';
import api from '../api';
import { resolveImageSrc } from '../utils/image';

const FALLBACK_STORIES = [
  {
    id: '1',
    title: 'The Phoenix of Assam: Rebirth of the Golden Flush',
    excerpt:
      'Beneath the shadow of the Brahmaputra, a forgotten estate awakens. A tale of ancestral leaves and the fire that refined them.',
    body: 'Along the alluvial banks of Upper Assam, early monsoon mist awakens the second flush. Hand-plucked golden tips are withered over slow charcoal fires, unlocking notes of wild honey, dark malt, and cedarwood that defined royal tea rooms for over a century.',
    category: 'Heritage',
    author_name: 'The Head Archivist',
    read_time: 8,
    cover_image_url: '/images/phoenix_of_assam_story_1775992245612.webp',
  },
  {
    id: '2',
    title: 'Celestial Steeping: The Lost Ritual of Darjeeling',
    excerpt:
      'To brew is to converse with the mountain spirits. Discover the ritual once reserved for the Himalayan sovereigns.',
    body: 'At 6,000 feet in Darjeeling, silver-tipped leaves are plucked under cool spring mornings and steeped at precisely 85°C. Never boiled, always rested in warmed clay or porcelain, each infusion reveals layers of muscatel grape and mountain wildflowers.',
    category: 'Ritual',
    author_name: 'Master Sommelier',
    read_time: 12,
    cover_image_url: '/images/celestial_steeping_story_1775992260303.webp',
  },
  {
    id: '3',
    title: 'Whispers of the Nilgiris: The Blue Mountain Legacy',
    excerpt:
      'High above the clouds, where the air turns to frost, the Blue Mountains hold secrets in every frost-bitten leaf.',
    body: 'Surrounded by eucalyptus groves in Coonoor, winter frost stresses the tea bushes just enough to concentrate aromatic oils. The resulting amber liquor carries a bright citrus finish found nowhere else on the subcontinent.',
    category: 'Origin',
    author_name: 'Estate Guardian',
    read_time: 6,
    cover_image_url: '/images/nilgiri_whispers_story_1775992279360.webp',
  },
  {
    id: '4',
    title: 'The Malabar Secret: Coffee Forged by the Monsoon',
    excerpt:
      'Born of salt spray and relentless winds, the Malabar Bean is a testament to the transformative power of the Indian Monsoon.',
    body: 'Spread across ventilated coastal warehouses along the Malabar shore, harvested Arabica beans swell in the humid sea winds for sixteen weeks—shedding acidity and developing a velvety, dark-chocolate depth.',
    category: 'Roast',
    author_name: 'Chief Taster',
    read_time: 10,
    cover_image_url: '/images/malabar_secret_story_1775992295309.webp',
  },
];

export default function Stories() {
  const [stories, setStories] = useState(FALLBACK_STORIES);
  const [selectedStory, setSelectedStory] = useState(null);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [newsletterMsg, setNewsletterMsg] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const activeSlugRef = useRef(null);

  const closeStory = () => {
    activeSlugRef.current = null;
    setSelectedStory(null);
    setLoadingDetail(false);
  };

  const openStory = async (story) => {
    activeSlugRef.current = story.slug || null;
    setSelectedStory(story);
    if (!story.body && story.slug) {
      setLoadingDetail(true);
      try {
        const detail = await api.get(`content/stories/${story.slug}/`);
        if (activeSlugRef.current === story.slug) {
          setSelectedStory((prev) =>
            prev?.slug === story.slug
              ? {
                  ...prev,
                  ...detail,
                  cover_image_url:
                    detail.cover_image || detail.cover_image_url || prev.cover_image_url,
                }
              : prev
          );
        }
      } catch {
        // Keep excerpt fallback if detail fetch fails
      } finally {
        if (activeSlugRef.current === story.slug) {
          setLoadingDetail(false);
        }
      }
    } else {
      setLoadingDetail(false);
    }
  };

  const fetchStories = useCallback(async () => {
    try {
      const data = await api.get('content/stories/?page_size=50');
      const list = Array.isArray(data) ? data : data?.results || [];
      if (list.length > 0) {
        setStories(
          list.map((s, idx) => ({
            ...s,
            cover_image_url:
              s.cover_image ||
              s.cover_image_url ||
              FALLBACK_STORIES[idx % FALLBACK_STORIES.length].cover_image_url,
          }))
        );
      }
    } catch {
      // Keep fallback archival stories silently
    }
  }, []);

  useEffect(() => {
    fetchStories();
  }, [fetchStories]);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setNewsletterMsg(null);
    try {
      const res = await api.post('content/newsletter/', { email: email.trim() });
      setNewsletterMsg({ type: 'success', text: res?.message || 'Inscribed in the Heritage Ledger!' });
      setEmail('');
    } catch (err) {
      setNewsletterMsg({ type: 'error', text: err.message || 'Unable to subscribe right now.' });
    } finally {
      setSubmitting(false);
    }
  };

  const heroStory = stories[0];
  const gridStories = stories.slice(1);

  return (
    <div className="min-h-screen bg-[#0a0800] relative overflow-x-hidden pt-32 pb-24 text-[#FFF8F2]">
      <div className="fixed inset-0 z-0 pointer-events-none">
        <img
          src="/images/dark_tea_mountains.webp"
          className="w-full h-full object-cover opacity-35"
          alt="Archival Background"
          decoding="async"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a0800] via-[#0a0800]/50 to-[#0a0800]" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-12">
        <div className="text-center mb-24 space-y-6">
          <span className="text-[#F4C430]/70 uppercase tracking-[0.7em] text-xs font-sans italic block">
            Volume I • The Imperial Chronicle
          </span>
          <h1 className="text-5xl md:text-8xl font-headline font-black text-[#F4C430] tracking-tighter">
            Stories <span className="text-[#FFF8F2]/30 font-light italic text-4xl md:text-6xl block md:inline">Steeped in Lore</span>
          </h1>
          <div className="w-32 h-[1px] bg-gradient-to-r from-transparent via-[#F4C430] to-transparent mx-auto" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
          {/* Featured Chronicle */}
          {heroStory && (
            <div className="lg:col-span-12">
              <article
                role="button"
                tabIndex={0}
                onClick={() => openStory(heroStory)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openStory(heroStory);
                  }
                }}
                className="group relative h-[62vh] min-h-[420px] rounded-3xl overflow-hidden border border-[#F4C430]/20 shadow-2xl cursor-pointer"
              >
                <img
                  src={resolveImageSrc(heroStory.cover_image_url, '/images/phoenix_of_assam_story_1775992245612.webp')}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  alt={heroStory.title}
                  fetchPriority="high"
                  decoding="async"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0800] via-[#0a0800]/40 to-transparent" />
                <div className="absolute bottom-0 left-0 p-8 md:p-16 space-y-4 max-w-4xl text-left">
                  <div className="flex items-center gap-4">
                    <span className="bg-[#860603] text-[#F4C430] px-5 py-1 rounded-full text-xs font-bold uppercase tracking-widest border border-[#F4C430]/30">
                      Featured Chronicle
                    </span>
                    <span className="text-[#FFF8F2]/70 text-sm italic">
                      {heroStory.read_time || heroStory.readTime || 8} min read
                    </span>
                  </div>
                  <h2 className="text-3xl md:text-6xl font-headline font-bold text-[#FFF8F2] leading-tight">
                    {heroStory.title}
                  </h2>
                  <p className="text-lg md:text-2xl text-[#FFF8F2]/85 font-headline italic leading-relaxed max-w-2xl group-hover:text-[#F4C430] transition-colors">
                    &quot;{heroStory.excerpt}&quot;
                  </p>
                </div>
              </article>
            </div>
          )}

          {/* Lore Grid */}
          <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-3 gap-10 pt-8">
            {gridStories.map((story) => (
              <article
                key={story.id}
                role="button"
                tabIndex={0}
                onClick={() => openStory(story)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openStory(story);
                  }
                }}
                className="group flex flex-col gap-6 cursor-pointer"
              >
                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-[#F4C430]/15 shadow-2xl bg-[#1a1510]">
                  <img
                    src={resolveImageSrc(story.cover_image_url, '/images/celestial_steeping_story_1775992260303.webp')}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    alt={story.title}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0a0800]/80 via-transparent to-transparent" />
                  <div className="absolute top-5 left-5 w-11 h-11 bg-[#860603] rounded-full border border-[#F4C430]/40 flex items-center justify-center z-20">
                    <span className="material-symbols-outlined text-[#F4C430] text-lg">bookmark</span>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[#F4C430] text-xs font-bold uppercase tracking-widest">
                    <span>{story.category}</span>
                    <span className="opacity-60 italic">{story.read_time || story.readTime || 6} min</span>
                  </div>
                  <h3 className="text-2xl md:text-3xl font-headline font-bold text-[#FFF8F2] group-hover:text-[#F4C430] transition-colors leading-tight">
                    {story.title}
                  </h3>
                  <p className="text-[#FFF8F2]/65 font-headline italic text-base line-clamp-3">
                    {story.excerpt}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Newsletter */}
        <div className="mt-32 bg-[#1a1500]/60 backdrop-blur-md p-10 md:p-20 rounded-3xl border border-[#F4C430]/15 text-center relative overflow-hidden">
          <div className="max-w-3xl mx-auto space-y-8">
            <h2 className="text-4xl md:text-6xl font-headline font-bold text-[#F4C430]">
              Inscribe Your Presence
            </h2>
            <p className="text-lg md:text-xl text-[#FFF8F2]/70 font-headline italic">
              Receive weekly dispatches of tea wisdom and estate secrets directly to your inbox.
            </p>
            <form onSubmit={handleSubscribe} className="flex flex-col md:flex-row gap-4 mt-8">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-label="Email address for dispatches"
                placeholder="Enter your email address..."
                className="flex-1 bg-[#0a0800]/60 border-b-2 border-[#F4C430]/30 py-4 px-4 text-[#FFF8F2] font-headline text-xl focus:outline-none focus:border-[#F4C430] placeholder:opacity-30"
              />
              <button
                type="submit"
                disabled={submitting}
                className="bg-gradient-to-r from-[#F4C430] to-[#d6aa54] text-[#0a0800] px-10 py-4 font-bold uppercase tracking-widest hover:brightness-110 transition-all disabled:opacity-50"
              >
                {submitting ? 'Inscribing...' : 'Scribe Me In'}
              </button>
            </form>
            {newsletterMsg && (
              <p className={`text-sm italic ${newsletterMsg.type === 'success' ? 'text-[#F4C430]' : 'text-red-400'}`}>
                {newsletterMsg.text}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Story Reader Modal */}
      {selectedStory && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 md:p-10 bg-black/85 backdrop-blur-md">
          <div className="relative max-w-3xl w-full bg-[#14100c] border border-[#F4C430]/30 rounded-2xl overflow-hidden max-h-[88vh] flex flex-col">
            <div className="relative h-64 flex-shrink-0">
              <img
                src={resolveImageSrc(selectedStory.cover_image_url)}
                alt={selectedStory.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#14100c] via-transparent to-black/40" />
              <button
                type="button"
                aria-label="Close chronicle"
                onClick={closeStory}
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/70 text-[#F4C430] flex items-center justify-center hover:bg-[#F4C430] hover:text-black transition-colors"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-8 md:p-12 overflow-y-auto space-y-6">
              <div className="flex items-center gap-4 text-xs uppercase tracking-widest text-[#F4C430]">
                <span>{selectedStory.category}</span>
                <span>•</span>
                <span>{selectedStory.author_name || 'Heritage Editorial'}</span>
                <span>•</span>
                <span>{selectedStory.read_time || 6} min read</span>
              </div>
              <h2 className="font-headline text-3xl md:text-4xl font-bold text-white">
                {selectedStory.title}
              </h2>
              {loadingDetail ? (
                <p className="font-body text-base text-[#F4C430]/70 italic animate-pulse">
                  Unrolling archival manuscript...
                </p>
              ) : (
                <p className="font-body text-lg text-[#dcd4c3] leading-relaxed whitespace-pre-line">
                  {selectedStory.body || selectedStory.excerpt}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
