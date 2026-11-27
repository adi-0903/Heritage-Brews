import React, { useState, useEffect, useCallback, useRef } from 'react';
import api from '../api';
import { resolveImageSrc } from '../utils/image';

const FALLBACK_STORIES = [
  {
    id: '1',
    title: 'The Phoenix of Assam: Rebirth of the Golden Flush',
    excerpt:
      'Beneath the shadow of the Brahmaputra, a forgotten estate awakens. A tale of ancestral leaves and the fire that refined them.',
    body: 'Along the alluvial banks of Upper Assam, early monsoon mist awakens the second flush. Hand-plucked golden tips are withered over slow charcoal fires, unlocking notes of wild honey, dark malt, and cedarwood that defined traditional tea rooms for over a century.',
    category: 'Heritage',
    author_name: 'The Head Archivist',
    read_time: 8,
    cover_image_url: '/images/phoenix_of_assam_story_1775992245612.webp',
  },
  {
    id: '2',
    title: 'Celestial Steeping: The Lost Ritual of Darjeeling',
    excerpt:
      'To brew is to converse with the mountain mist. Discover the unhurried ritual of spring leaf infusions.',
    body: 'At 6,000 feet in Darjeeling, silver-tipped leaves are plucked under cool spring mornings and steeped at precisely 85°C. Never boiled, always rested in warmed porcelain, each infusion reveals layers of muscatel grape and mountain wildflowers.',
    category: 'Ritual',
    author_name: 'Master Sommelier',
    read_time: 12,
    cover_image_url: '/images/celestial_steeping_story_1775992260303.webp',
  },
  {
    id: '3',
    title: 'Whispers of the Nilgiris: The Blue Mountain Legacy',
    excerpt:
      'High above the clouds, where cool frost slows leaf growth, Coonoor yields crisp citrus aromatics.',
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
      'Born of salt spray and coastal winds, Monsooned Malabar beans bring velvety depth without sharp acidity.',
    body: 'Spread across ventilated coastal warehouses along the Malabar shore, harvested Arabica beans swell in humid sea winds for sixteen weeks—shedding acidity and developing a velvety, dark-chocolate finish.',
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
        // Keep excerpt fallback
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
      // Keep fallback archival stories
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
      setNewsletterMsg({ type: 'success', text: res?.message || 'Subscribed to the Heritage Brews dispatch.' });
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
    <div className="min-h-screen text-[#F3E6D2] font-body pt-32 pb-28">
      <div className="max-w-screen-xl mx-auto px-6 sm:px-10">
        {/* Header */}
        <header className="pb-12">
          <div className="flex items-center gap-4 text-[11px] uppercase tracking-[0.26em] text-[#D5A044]/85 mb-4">
            <span>Volume I · Field Notes &amp; Provenance</span>
            <span className="h-px w-16 bg-gradient-to-r from-[#D5A044]/75 to-transparent" />
          </div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <h1 className="font-headline text-5xl sm:text-7xl font-normal tracking-tight leading-none">
              The <span className="italic text-[#D5A044]">Chronicles</span>
            </h1>
            <p className="text-sm text-[#F3E6D2]/72 max-w-md leading-relaxed">
              Essays on single-origin terroir, seasonal weather harvests, and slow craft across Indian tea and coffee estates.
            </p>
          </div>
          <div className="hb-horizon mt-12 opacity-75" />
        </header>

        {/* Featured Chronicle */}
        {heroStory && (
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
            className="hb-frame p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center cursor-pointer group mb-14"
          >
            <div className="lg:col-span-7 aspect-[16/10] overflow-hidden rounded-xl border border-[#D5A044]/22">
              <img
                src={resolveImageSrc(heroStory.cover_image_url, '/images/phoenix_of_assam_story_1775992245612.webp')}
                className="w-full h-full object-cover brightness-[0.92]"
                alt={heroStory.title}
                fetchPriority="high"
                decoding="async"
              />
            </div>

            <div className="lg:col-span-5 space-y-5">
              <div className="flex items-center gap-4 text-[10px] uppercase tracking-[0.2em] text-[#D5A044]/80">
                <span>Featured</span>
                <span>·</span>
                <span>{heroStory.category || 'Heritage'}</span>
                <span>·</span>
                <span>{heroStory.read_time || heroStory.readTime || 8} min read</span>
              </div>
              <h2 className="font-headline text-3xl sm:text-4xl font-normal text-[#F3E6D2] leading-tight group-hover:text-[#D5A044] transition-colors">
                {heroStory.title}
              </h2>
              <p className="text-sm text-[#F3E6D2]/72 leading-relaxed">
                {heroStory.excerpt}
              </p>
              <span className="inline-block text-xs uppercase tracking-[0.18em] text-[#D5A044] underline underline-offset-4 decoration-[#D5A044]/40 group-hover:decoration-[#D5A044]">
                Read Essay →
              </span>
            </div>
          </article>
        )}

        {/* Stories Grid */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-16 border-b border-[#D5A044]/18">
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
              className="hb-frame p-5 group flex flex-col gap-5 cursor-pointer"
            >
              <div className="aspect-[4/3] overflow-hidden rounded-xl border border-[#D5A044]/20">
                <img
                  src={resolveImageSrc(story.cover_image_url, '/images/celestial_steeping_story_1775992260303.webp')}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover brightness-[0.92]"
                  alt={story.title}
                />
              </div>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#D5A044]/75">
                  <span>{story.category}</span>
                  <span>{story.read_time || story.readTime || 6} min read</span>
                </div>
                <h3 className="font-headline text-2xl font-normal text-[#F3E6D2] group-hover:text-[#D5A044] transition-colors leading-snug">
                  {story.title}
                </h3>
                <p className="text-sm text-[#F3E6D2]/68 line-clamp-3 leading-relaxed">
                  {story.excerpt}
                </p>
              </div>
            </article>
          ))}
        </section>

        {/* Dispatch Subscription */}
        <section className="py-16 max-w-2xl mx-auto text-center space-y-6">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#D5A044]/80">
            Monthly Dispatch
          </p>
          <h2 className="font-headline text-4xl font-normal">
            Inscribe Your <span className="italic text-[#D5A044]">Correspondence</span>
          </h2>
          <p className="text-sm text-[#F3E6D2]/70 leading-relaxed">
            Receive harvest journals and invitations to seasonal courtyard tasting rooms.
          </p>
          <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3 pt-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-label="Email address for dispatches"
              placeholder="Email address"
              className="flex-1 rounded-full bg-[#180407]/80 border border-[#D5A044]/35 px-6 py-3 text-sm text-[#F3E6D2] placeholder-[#F3E6D2]/40 focus:border-[#D5A044] focus:ring-0"
            />
            <button
              type="submit"
              disabled={submitting}
              className="hb-btn-gold px-8 py-3 text-[11px] uppercase tracking-[0.18em] font-semibold disabled:opacity-40"
            >
              {submitting ? 'Submitting...' : 'Subscribe'}
            </button>
          </form>
          {newsletterMsg && (
            <p className={`text-xs ${newsletterMsg.type === 'success' ? 'text-[#D5A044]' : 'text-[#F3E6D2]/85 underline'}`}>
              {newsletterMsg.text}
            </p>
          )}
        </section>
      </div>

      {/* Reader Modal */}
      {selectedStory && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-8 bg-[#180407]/85">
          <div className="relative max-w-3xl w-full hb-frame max-h-[88vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 sm:px-8 py-5 border-b border-[#D5A044]/18">
              <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.2em] text-[#D5A044]/75">
                <span>{selectedStory.category}</span>
                <span>·</span>
                <span>{selectedStory.author_name || 'Heritage Editorial'}</span>
                <span>·</span>
                <span>{selectedStory.read_time || 6} min read</span>
              </div>
              <button
                type="button"
                aria-label="Close chronicle"
                onClick={closeStory}
                className="text-[#D5A044]/70 hover:text-[#D5A044]"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            <div className="p-6 sm:p-10 overflow-y-auto space-y-6">
              <h2 className="font-headline text-3xl sm:text-5xl font-normal leading-tight text-[#F3E6D2]">
                {selectedStory.title}
              </h2>
              {selectedStory.cover_image_url && (
                <div className="aspect-[16/9] overflow-hidden border border-[#D5A044]/20 bg-[#180407]">
                  <img
                    src={resolveImageSrc(selectedStory.cover_image_url)}
                    alt={selectedStory.title}
                    className="w-full h-full object-cover brightness-[0.94]"
                  />
                </div>
              )}
              {loadingDetail ? (
                <p className="text-xs uppercase tracking-[0.18em] text-[#D5A044]/60">
                  Loading chronicle...
                </p>
              ) : (
                <p className="text-base text-[#F3E6D2]/85 leading-relaxed whitespace-pre-line">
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
