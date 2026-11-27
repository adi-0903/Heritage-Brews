import React, { useState, useEffect, useRef, useCallback } from 'react';
import api from '../api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const DEFAULT_SPICES = [
  { id: 1, name_en: 'Elaichi', name_hi: 'इलायची', description: 'Green Cardamom · Sweet & Floral', default_intensity: 30, display_order: 1 },
  { id: 2, name_en: 'Adrak', name_hi: 'अदरक', description: 'Dried Ginger · Sharp & Zesty', default_intensity: 60, display_order: 2 },
  { id: 3, name_en: 'Laung', name_hi: 'लौंग', description: 'Cloves · Warm & Intense', default_intensity: 15, display_order: 3 },
  { id: 4, name_en: 'Dalchini', name_hi: 'दालचीनी', description: 'Cinnamon · Woody & Balanced', default_intensity: 45, display_order: 4 },
  { id: 5, name_en: 'Saunf', name_hi: 'सौंफ', description: 'Fennel · Cooling & Crisp', default_intensity: 20, display_order: 5 },
  { id: 6, name_en: 'Kesar', name_hi: 'केसर', description: 'Saffron · Earthy & Delicate', default_intensity: 10, display_order: 6 },
];

export default function ChaiMasala() {
  const { isAuthenticated } = useAuth();
  const { addItem, toggleCart } = useCart();
  const navigate = useNavigate();

  const [spices, setSpices] = useState([]);
  const [intensities, setIntensities] = useState({});
  const [blendName, setBlendName] = useState("Grandmother's Evening Chai");
  const [isPublic, setIsPublic] = useState(false);

  const [savedBlends, setSavedBlends] = useState([]);
  const [communityBlends, setCommunityBlends] = useState([]);
  const [activeTab, setActiveTab] = useState('saved');

  const [loadingSpices, setLoadingSpices] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState({ message: '', type: '' });
  const feedbackTimerRef = useRef(null);

  const showFeedback = useCallback((message, type = 'success', duration = 4000) => {
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    setFeedback({ message, type });
    feedbackTimerRef.current = setTimeout(() => {
      setFeedback({ message: '', type: '' });
    }, duration);
  }, []);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const initializeIntensities = useCallback((spicesList) => {
    const initial = {};
    spicesList.forEach((s) => {
      initial[s.name_en] = s.default_intensity || 0;
    });
    setIntensities(initial);
  }, []);

  const loadSpices = useCallback(async () => {
    try {
      setLoadingSpices(true);
      const data = await api.get('blends/spices/');
      const spicesList = Array.isArray(data) ? data : data?.results || [];
      if (spicesList.length === 0) {
        setSpices(DEFAULT_SPICES);
        initializeIntensities(DEFAULT_SPICES);
      } else {
        const sorted = [...spicesList].sort((a, b) => a.display_order - b.display_order);
        setSpices(sorted);
        initializeIntensities(sorted);
      }
    } catch (error) {
      console.error('Failed to load spices from backend, reverting to defaults:', error);
      setSpices(DEFAULT_SPICES);
      initializeIntensities(DEFAULT_SPICES);
    } finally {
      setLoadingSpices(false);
    }
  }, [initializeIntensities]);

  const loadSavedBlends = useCallback(async () => {
    try {
      const data = await api.get('blends/my/?page_size=100');
      setSavedBlends(Array.isArray(data) ? data : data?.results || []);
    } catch (error) {
      console.error('Failed to fetch personal custom blends:', error);
    }
  }, []);

  const loadCommunityBlends = useCallback(async () => {
    try {
      const data = await api.get('blends/community/?page_size=100');
      setCommunityBlends(Array.isArray(data) ? data : data?.results || []);
    } catch (error) {
      console.error('Failed to fetch community blends:', error);
    }
  }, []);

  useEffect(() => {
    loadSpices();
    loadCommunityBlends();
  }, [loadSpices, loadCommunityBlends]);

  useEffect(() => {
    if (isAuthenticated) {
      loadSavedBlends();
    } else {
      setSavedBlends([]);
    }
  }, [isAuthenticated, loadSavedBlends]);

  const handleSliderChange = (spiceName, value) => {
    setIntensities((prev) => ({
      ...prev,
      [spiceName]: parseInt(value, 10) || 0,
    }));
  };

  const spiceKeys = Object.keys(intensities);
  const avgIntensity =
    spiceKeys.length > 0
      ? Math.round(spiceKeys.reduce((sum, key) => sum + (intensities[key] || 0), 0) / spiceKeys.length)
      : 0;

  const calculatedIntensityLabel =
    avgIntensity > 70 ? 'Bold' : avgIntensity > 40 ? 'Aromatic' : 'Mild';

  const calculatedTags = (() => {
    const tags = [];
    if ((intensities['Adrak'] || 0) > 50) tags.push('Zesty Heat');
    if ((intensities['Kesar'] || 0) > 25) tags.push('Saffron Reserve');
    if ((intensities['Elaichi'] || 0) > 40) tags.push('Floral Spice');
    if ((intensities['Saunf'] || 0) > 45) tags.push('Cooling Fennel');
    if ((intensities['Dalchini'] || 0) > 40) tags.push('Woody Warmth');
    if ((intensities['Laung'] || 0) > 35) tags.push('Deep Clove');

    if (tags.length === 0) {
      if (avgIntensity > 70) tags.push('Spicy');
      else if (avgIntensity > 40) tags.push('Aromatic');
      else tags.push('Subtle');
    }
    return tags.slice(0, 3);
  })();

  const handleLoadRecipe = (blend) => {
    setBlendName(blend.name);
    setIsPublic(!!blend.is_public);
    const newIntensities = {};
    spices.forEach((s) => {
      newIntensities[s.name_en] = blend.spice_levels?.[s.name_en] || 0;
    });
    setIntensities(newIntensities);
    showFeedback(`Loaded "${blend.name}".`, 'success');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveRecipe = async () => {
    if (!isAuthenticated) {
      showFeedback('Sign in to save recipes to your personal vault.', 'error', 5000);
      return;
    }

    try {
      setIsSaving(true);
      const payload = {
        name: blendName.trim() || 'Custom Chai Formulation',
        spice_levels: intensities,
        flavor_tags: calculatedTags,
        is_public: isPublic,
      };
      await api.post('blends/', payload);
      showFeedback('Formula saved to your vault.', 'success', 4500);
      loadSavedBlends();
      loadCommunityBlends();
    } catch (error) {
      console.error('Failed to secure blend in database:', error);
      showFeedback(error.message || 'Failed to save recipe.', 'error', 5000);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteBlend = async (id) => {
    try {
      await api.delete(`blends/${id}/`);
      showFeedback('Recipe removed.', 'success');
      loadSavedBlends();
      loadCommunityBlends();
    } catch (error) {
      console.error('Failed to erase custom blend:', error);
      showFeedback(error.message || 'Failed to remove recipe.', 'error');
    }
  };

  const handleAcquireCustomBlend = () => {
    const cleanName = blendName.trim() || 'Bespoke Chai Masala';
    const spiceSig = Object.entries(intensities)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}${v}`)
      .join('_');
    addItem({
      id: Date.now(),
      cartKey: `custom_blend_${cleanName.toLowerCase().replace(/\s+/g, '_')}_${spiceSig}`,
      type: 'custom_blend',
      name: `${cleanName} (Bespoke)`,
      price: 350,
      image: '/images/premium_menu_hero.webp',
      category: 'Bespoke Blend',
      is_custom_blend: true,
      spice_levels: intensities,
      tags: calculatedTags,
    });
    showFeedback(`Added "${cleanName}" to your selection.`, 'success');
    toggleCart();
  };

  if (loadingSpices) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-xs uppercase tracking-[0.22em] text-[#D5A044]/70">
          Loading spice studio...
        </p>
      </div>
    );
  }

  return (
    <div className="text-[#F3E6D2] font-body min-h-screen pt-32 pb-28">
      <style>{`
        .hb-slider {
          -webkit-appearance: none;
          width: 100%;
          height: 2px;
          background: rgba(210, 174, 109, 0.25);
          outline: none;
        }
        .hb-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 14px;
          height: 14px;
          background: #D5A044;
          border-radius: 9999px;
          cursor: pointer;
        }
      `}</style>

      {feedback.message && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[400] hb-btn-gold px-6 py-3 text-xs uppercase tracking-[0.16em] font-semibold">
          {feedback.message}
        </div>
      )}

      <div className="max-w-screen-xl mx-auto px-6 sm:px-10">
        {/* Header */}
        <header className="pb-14 border-b border-[#D5A044]/20">
          <p className="text-[11px] uppercase tracking-[0.26em] text-[#D5A044]/75 mb-4">
            Aromatic Alchemy · Bespoke Studio
          </p>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <h1 className="font-headline text-5xl sm:text-7xl font-normal tracking-tight leading-none">
              Chai Masala <span className="italic text-[#D5A044]">Builder</span>
            </h1>
            <p className="text-sm text-[#F3E6D2]/70 max-w-md leading-relaxed">
              Calibrate whole-spice proportions to compose a custom small-batch tin blended fresh to order.
            </p>
          </div>
        </header>

        {/* Builder Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pt-14 items-start">
          {/* Sliders */}
          <div className="lg:col-span-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              {spices.map((spice) => {
                const level = intensities[spice.name_en] || 0;
                return (
                  <div key={spice.id} className="hb-frame p-6 space-y-5">
                    <div className="flex justify-between items-baseline">
                      <div>
                        <span className="text-[10px] tracking-[0.2em] uppercase text-[#D5A044]/75 block mb-1">
                          {spice.name_en}
                        </span>
                        <h2 className="font-headline text-2xl font-normal text-[#F3E6D2]">{spice.name_hi}</h2>
                      </div>
                      <span className="text-sm tabular-nums text-[#D5A044] font-medium">{level}%</span>
                    </div>

                    <p className="text-xs text-[#F3E6D2]/65 leading-relaxed min-h-[32px]">
                      {spice.description}
                    </p>

                    <input
                      type="range"
                      min="0"
                      max="100"
                      aria-label={`${spice.name_en} intensity`}
                      value={level}
                      onChange={(e) => handleSliderChange(spice.name_en, e.target.value)}
                      className="hb-slider"
                      id={`slider-${spice.name_en.toLowerCase()}`}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Formula Summary */}
          <aside className="lg:col-span-4 lg:sticky lg:top-28 hb-frame p-7 space-y-6">
            <div>
              <span className="text-[10px] uppercase tracking-[0.2em] text-[#D5A044]/75 block mb-2">
                Blend Title
              </span>
              <input
                type="text"
                value={blendName}
                onChange={(e) => setBlendName(e.target.value)}
                className="w-full bg-transparent border-b border-[#D5A044]/35 focus:border-[#D5A044] text-[#F3E6D2] font-headline text-2xl py-2 outline-none focus:ring-0"
                placeholder="Name your recipe..."
                id="blend-name-input"
              />
            </div>

            <div className="py-4 border-y border-[#D5A044]/16 space-y-3">
              <div className="flex justify-between items-baseline text-xs uppercase tracking-[0.16em]">
                <span className="text-[#F3E6D2]/60">Overall Intensity</span>
                <span className="tabular-nums font-medium text-[#D5A044]">
                  {calculatedIntensityLabel} · {avgIntensity}%
                </span>
              </div>
              <div className="h-[2px] w-full bg-[#D5A044]/20">
                <div
                  className="h-full bg-[#D5A044] transition-all duration-200"
                  style={{ width: `${avgIntensity}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {calculatedTags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 border border-[#D5A044]/30 text-[#D5A044] text-[10px] uppercase tracking-[0.16em]"
                >
                  {tag}
                </span>
              ))}
            </div>

            {isAuthenticated && (
              <label className="flex items-center gap-3 text-xs text-[#F3E6D2]/75 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  id="public-check"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="accent-[#D5A044]"
                />
                <span>Publish to Community Formulas</span>
              </label>
            )}

            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={handleAcquireCustomBlend}
                className="w-full py-3.5 hb-btn-gold text-[11px] uppercase tracking-[0.18em] font-semibold"
                id="acquire-blend-btn"
              >
                Acquire Custom Blend · ₹350
              </button>
              <button
                type="button"
                onClick={handleSaveRecipe}
                disabled={isSaving}
                className="w-full py-3.5 border border-[#D5A044]/40 text-[#D5A044] hover:border-[#D5A044] text-[11px] uppercase tracking-[0.18em] disabled:opacity-40"
                id="save-recipe-btn"
              >
                {isSaving ? 'Inscribing...' : 'Save Formula to Vault'}
              </button>
            </div>
          </aside>
        </div>

        {/* Saved & Community Vault */}
        <section className="pt-20 mt-20 border-t border-[#D5A044]/20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 border-b border-[#D5A044]/16">
            <h2 className="font-headline text-3xl font-normal text-[#D5A044]">Sanctuary Formulations</h2>
            <div className="flex border border-[#D5A044]/30">
              <button
                type="button"
                onClick={() => setActiveTab('saved')}
                className={`px-5 py-2 text-[11px] uppercase tracking-[0.16em] ${
                  activeTab === 'saved' ? 'hb-btn-gold font-semibold' : 'text-[#F3E6D2]/70'
                }`}
              >
                My Formulas ({savedBlends.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('community')}
                className={`px-5 py-2 text-[11px] uppercase tracking-[0.16em] ${
                  activeTab === 'community' ? 'hb-btn-gold font-semibold' : 'text-[#F3E6D2]/70'
                }`}
              >
                Community ({communityBlends.length})
              </button>
            </div>
          </div>

          <div className="pt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {activeTab === 'saved' ? (
              !isAuthenticated ? (
                <div className="col-span-full py-14 text-center hb-frame space-y-4">
                  <p className="text-sm text-[#F3E6D2]/70">Sign in to access saved blend formulas.</p>
                  <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="px-6 py-2.5 hb-btn-gold text-[11px] uppercase tracking-[0.18em] font-semibold"
                  >
                    Sign In
                  </button>
                </div>
              ) : savedBlends.length === 0 ? (
                <div className="col-span-full py-14 text-center hb-frame text-sm text-[#F3E6D2]/55">
                  No saved recipes yet. Compose one above.
                </div>
              ) : (
                savedBlends.map((blend) => (
                  <div key={blend.id} className="hb-frame p-6 flex flex-col justify-between gap-5">
                    <div className="space-y-4">
                      <div className="flex justify-between items-start gap-2">
                        <h3 className="font-headline text-2xl font-normal text-[#F3E6D2]">{blend.name}</h3>
                        <span className="text-[10px] uppercase tracking-[0.16em] border border-[#D5A044]/30 text-[#D5A044] px-2.5 py-0.5">
                          {blend.intensity_label}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#D5A044]/14">
                        {Object.entries(blend.spice_levels || {}).map(([spiceName, level]) => (
                          <div key={spiceName} className="text-[11px] text-[#F3E6D2]/68 tabular-nums">
                            <span className="text-[#D5A044] block">{spiceName}</span>
                            {level}%
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleLoadRecipe(blend)}
                        className="flex-1 py-2.5 border border-[#D5A044]/40 text-[#D5A044] hover:bg-[#D5A044] hover:text-[#180407] text-[10px] uppercase tracking-[0.16em] transition-colors"
                      >
                        Load Formula
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${blend.name}`}
                        onClick={() => handleDeleteBlend(blend.id)}
                        className="px-3 border border-[#D5A044]/25 text-[#F3E6D2]/60 hover:text-[#D5A044] hover:border-[#D5A044]"
                      >
                        <span className="material-symbols-outlined text-[16px]">delete</span>
                      </button>
                    </div>
                  </div>
                ))
              )
            ) : communityBlends.length === 0 ? (
              <div className="col-span-full py-14 text-center hb-frame text-sm text-[#F3E6D2]/55">
                No public recipes available yet.
              </div>
            ) : (
              communityBlends.map((blend) => (
                <div key={blend.id} className="hb-frame p-6 flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    <div className="flex justify-between items-start gap-2">
                      <h3 className="font-headline text-2xl font-normal text-[#F3E6D2]">{blend.name}</h3>
                      <span className="text-[10px] uppercase tracking-[0.16em] border border-[#D5A044]/30 text-[#D5A044] px-2.5 py-0.5">
                        {blend.intensity_label}
                      </span>
                    </div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#D5A044]/60">
                      By {blend.username}
                    </p>
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#D5A044]/14">
                      {Object.entries(blend.spice_levels || {}).map(([spiceName, level]) => (
                        <div key={spiceName} className="text-[11px] text-[#F3E6D2]/68 tabular-nums">
                          <span className="text-[#D5A044] block">{spiceName}</span>
                          {level}%
                        </div>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleLoadRecipe(blend)}
                    className="w-full py-2.5 hb-btn-gold text-[10px] uppercase tracking-[0.16em] font-semibold"
                  >
                    Load Community Formula
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
