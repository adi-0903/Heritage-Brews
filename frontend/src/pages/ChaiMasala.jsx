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
    showFeedback(`Added "${cleanName}" to your bag.`, 'success');
    toggleCart();
  };

  if (loadingSpices) {
    return (
      <div className="min-h-screen bg-[#F5F2EB] flex items-center justify-center">
        <p className="text-xs uppercase tracking-[0.22em] text-[#1C1917]/55">
          Loading spice studio...
        </p>
      </div>
    );
  }

  return (
    <div className="bg-[#F5F2EB] text-[#1C1917] font-body min-h-screen pt-32 pb-28">
      <style>{`
        .hb-slider {
          -webkit-appearance: none;
          width: 100%;
          height: 2px;
          background: rgba(28, 25, 23, 0.2);
          outline: none;
        }
        .hb-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 14px;
          height: 14px;
          background: #1C1917;
          border-radius: 9999px;
          cursor: pointer;
        }
      `}</style>

      {feedback.message && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[400] bg-[#1C1917] text-[#F5F2EB] px-6 py-3 text-xs uppercase tracking-[0.16em]">
          {feedback.message}
        </div>
      )}

      <div className="max-w-screen-xl mx-auto px-6 sm:px-10">
        {/* Header */}
        <header className="pb-14 border-b border-[#1C1917]/15">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#1C1917]/50 mb-4">
            Bespoke Blending Studio
          </p>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <h1 className="font-headline text-5xl sm:text-7xl font-normal tracking-tight leading-none">
              Chai Masala Builder
            </h1>
            <p className="text-sm text-[#1C1917]/65 max-w-md leading-relaxed">
              Calibrate whole-spice proportions to compose a custom small-batch tin blended to order.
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
                  <div key={spice.id} className="border border-[#1C1917]/15 p-6 space-y-5">
                    <div className="flex justify-between items-baseline">
                      <div>
                        <span className="text-[10px] tracking-[0.2em] uppercase text-[#1C1917]/50 block mb-1">
                          {spice.name_en}
                        </span>
                        <h2 className="font-headline text-2xl font-normal">{spice.name_hi}</h2>
                      </div>
                      <span className="text-sm tabular-nums text-[#1C1917]">{level}%</span>
                    </div>

                    <p className="text-xs text-[#1C1917]/60 leading-relaxed min-h-[32px]">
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
          <aside className="lg:col-span-4 lg:sticky lg:top-28 border border-[#1C1917]/20 p-7 space-y-6">
            <div>
              <span className="text-[10px] uppercase tracking-[0.2em] text-[#1C1917]/50 block mb-2">
                Blend Title
              </span>
              <input
                type="text"
                value={blendName}
                onChange={(e) => setBlendName(e.target.value)}
                className="w-full bg-transparent border-b border-[#1C1917]/25 focus:border-[#1C1917] text-[#1C1917] font-headline text-2xl py-2 outline-none focus:ring-0"
                placeholder="Name your recipe..."
                id="blend-name-input"
              />
            </div>

            <div className="py-4 border-y border-[#1C1917]/12 space-y-3">
              <div className="flex justify-between items-baseline text-xs uppercase tracking-[0.16em]">
                <span className="text-[#1C1917]/55">Overall Intensity</span>
                <span className="tabular-nums font-medium">
                  {calculatedIntensityLabel} · {avgIntensity}%
                </span>
              </div>
              <div className="h-[2px] w-full bg-[#1C1917]/15">
                <div
                  className="h-full bg-[#1C1917] transition-all duration-200"
                  style={{ width: `${avgIntensity}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {calculatedTags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 border border-[#1C1917]/20 text-[10px] uppercase tracking-[0.16em]"
                >
                  {tag}
                </span>
              ))}
            </div>

            {isAuthenticated && (
              <label className="flex items-center gap-3 text-xs text-[#1C1917]/75 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  id="public-check"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="accent-[#1C1917]"
                />
                <span>Publish to Community Formulas</span>
              </label>
            )}

            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={handleAcquireCustomBlend}
                className="w-full py-3.5 bg-[#1C1917] text-[#F5F2EB] text-[11px] uppercase tracking-[0.18em] font-medium hover:opacity-85 transition-opacity"
                id="acquire-blend-btn"
              >
                Add Custom Blend · ₹350
              </button>
              <button
                type="button"
                onClick={handleSaveRecipe}
                disabled={isSaving}
                className="w-full py-3.5 border border-[#1C1917]/30 text-[#1C1917] hover:border-[#1C1917] text-[11px] uppercase tracking-[0.18em] disabled:opacity-40"
                id="save-recipe-btn"
              >
                {isSaving ? 'Saving...' : 'Save Recipe'}
              </button>
            </div>
          </aside>
        </div>

        {/* Saved & Community Vault */}
        <section className="pt-20 mt-20 border-t border-[#1C1917]/15">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 border-b border-[#1C1917]/12">
            <h2 className="font-headline text-3xl font-normal">Saved Formulations</h2>
            <div className="flex border border-[#1C1917]/20">
              <button
                type="button"
                onClick={() => setActiveTab('saved')}
                className={`px-5 py-2 text-[11px] uppercase tracking-[0.16em] ${
                  activeTab === 'saved' ? 'bg-[#1C1917] text-[#F5F2EB]' : 'text-[#1C1917]/65'
                }`}
              >
                My Formulas ({savedBlends.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('community')}
                className={`px-5 py-2 text-[11px] uppercase tracking-[0.16em] ${
                  activeTab === 'community' ? 'bg-[#1C1917] text-[#F5F2EB]' : 'text-[#1C1917]/65'
                }`}
              >
                Community ({communityBlends.length})
              </button>
            </div>
          </div>

          <div className="pt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {activeTab === 'saved' ? (
              !isAuthenticated ? (
                <div className="col-span-full py-14 text-center border border-[#1C1917]/15 space-y-4">
                  <p className="text-sm text-[#1C1917]/65">Sign in to access saved blend formulas.</p>
                  <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="px-6 py-2.5 bg-[#1C1917] text-[#F5F2EB] text-[11px] uppercase tracking-[0.18em]"
                  >
                    Sign In
                  </button>
                </div>
              ) : savedBlends.length === 0 ? (
                <div className="col-span-full py-14 text-center border border-[#1C1917]/15 text-sm text-[#1C1917]/55">
                  No saved recipes yet. Compose one above.
                </div>
              ) : (
                savedBlends.map((blend) => (
                  <div key={blend.id} className="border border-[#1C1917]/15 p-6 flex flex-col justify-between gap-5">
                    <div className="space-y-4">
                      <div className="flex justify-between items-start gap-2">
                        <h3 className="font-headline text-2xl font-normal">{blend.name}</h3>
                        <span className="text-[10px] uppercase tracking-[0.16em] border border-[#1C1917]/20 px-2.5 py-0.5">
                          {blend.intensity_label}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#1C1917]/10">
                        {Object.entries(blend.spice_levels || {}).map(([spiceName, level]) => (
                          <div key={spiceName} className="text-[11px] text-[#1C1917]/65 tabular-nums">
                            <span className="text-[#1C1917] block">{spiceName}</span>
                            {level}%
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleLoadRecipe(blend)}
                        className="flex-1 py-2.5 border border-[#1C1917]/30 hover:bg-[#1C1917] hover:text-[#F5F2EB] text-[10px] uppercase tracking-[0.16em] transition-colors"
                      >
                        Load Formula
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${blend.name}`}
                        onClick={() => handleDeleteBlend(blend.id)}
                        className="px-3 border border-[#1C1917]/20 text-[#1C1917]/55 hover:text-[#1C1917] hover:border-[#1C1917]"
                      >
                        <span className="material-symbols-outlined text-[16px]">delete</span>
                      </button>
                    </div>
                  </div>
                ))
              )
            ) : communityBlends.length === 0 ? (
              <div className="col-span-full py-14 text-center border border-[#1C1917]/15 text-sm text-[#1C1917]/55">
                No public recipes available yet.
              </div>
            ) : (
              communityBlends.map((blend) => (
                <div key={blend.id} className="border border-[#1C1917]/15 p-6 flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    <div className="flex justify-between items-start gap-2">
                      <h3 className="font-headline text-2xl font-normal">{blend.name}</h3>
                      <span className="text-[10px] uppercase tracking-[0.16em] border border-[#1C1917]/20 px-2.5 py-0.5">
                        {blend.intensity_label}
                      </span>
                    </div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#1C1917]/45">
                      By {blend.username}
                    </p>
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#1C1917]/10">
                      {Object.entries(blend.spice_levels || {}).map(([spiceName, level]) => (
                        <div key={spiceName} className="text-[11px] text-[#1C1917]/65 tabular-nums">
                          <span className="text-[#1C1917] block">{spiceName}</span>
                          {level}%
                        </div>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleLoadRecipe(blend)}
                    className="w-full py-2.5 bg-[#1C1917] text-[#F5F2EB] hover:opacity-85 text-[10px] uppercase tracking-[0.16em]"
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
