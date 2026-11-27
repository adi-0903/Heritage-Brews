import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const DEFAULT_SPICES = [
  { id: 1, name_en: 'Elaichi', name_hi: 'इलायची', description: 'Green Cardamom • Sweet & Floral', icon: 'local_florist', default_intensity: 30, display_order: 1 },
  { id: 2, name_en: 'Adrak', name_hi: 'अदरक', description: 'Dried Ginger • Sharp & Zesty', icon: 'eco', default_intensity: 60, display_order: 2 },
  { id: 3, name_en: 'Laung', name_hi: 'लौंग', description: 'Cloves • Intensely Pungent', icon: 'spa', default_intensity: 15, display_order: 3 },
  { id: 4, name_en: 'Dalchini', name_hi: 'दालचीनी', description: 'Cinnamon • Woody & Sweet', icon: 'forest', default_intensity: 45, display_order: 4 },
  { id: 5, name_en: 'Saunf', name_hi: 'सौंफ', description: 'Fennel • Cooling & Refreshing', icon: 'filter_vintage', default_intensity: 20, display_order: 5 },
  { id: 6, name_en: 'Kesar', name_hi: 'केसर', description: 'Saffron • Earthy & Regal', icon: 'diamond', default_intensity: 10, display_order: 6 },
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
    if ((intensities['Adrak'] || 0) > 50) tags.push('🌶️ Zesty Heat');
    if ((intensities['Kesar'] || 0) > 25) tags.push('👑 Imperial Gold');
    if ((intensities['Elaichi'] || 0) > 40) tags.push('🌸 Sweet Flora');
    if ((intensities['Saunf'] || 0) > 45) tags.push('🍃 Cooling Mint');
    if ((intensities['Dalchini'] || 0) > 40) tags.push('🪵 Woody Forest');
    if ((intensities['Laung'] || 0) > 35) tags.push('🔥 Fiery Cloves');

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
    showFeedback(`Formulation "${blend.name}" loaded into the Crucible.`, 'success');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveRecipe = async () => {
    if (!isAuthenticated) {
      showFeedback('Authentication required. Sign in to write this recipe to the Royal Registry.', 'error', 5000);
      return;
    }

    try {
      setIsSaving(true);
      const payload = {
        name: blendName.trim() || 'Imperial Chai Formulation',
        spice_levels: intensities,
        flavor_tags: calculatedTags,
        is_public: isPublic,
      };
      await api.post('blends/', payload);
      showFeedback('Recipe inscribed! Placed inside the Sanctuary Vault.', 'success', 4500);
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
      showFeedback('Recipe erased from your personal vault.', 'success');
      loadSavedBlends();
      loadCommunityBlends();
    } catch (error) {
      console.error('Failed to erase custom blend:', error);
      showFeedback(error.message || 'Failed to erase recipe.', 'error');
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
    showFeedback(`Added "${cleanName}" to your Imperial Basket.`, 'success');
    toggleCart();
  };

  if (loadingSpices) {
    return (
      <div className="min-h-screen bg-[#120e0a] flex items-center justify-center">
        <div className="text-[#F4C430] font-headline text-2xl animate-pulse italic">
          Illuminating the Spice Market...
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#120e0a] text-[#fcf9ee] font-serif min-h-screen relative overflow-hidden pb-32 pt-28">
      <style>{`
        .custom-slider {
          -webkit-appearance: none;
          width: 100%;
          height: 3px;
          background: rgba(244, 196, 48, 0.25);
          outline: none;
        }
        .custom-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 16px;
          height: 16px;
          background: #F4C430;
          cursor: pointer;
          box-shadow: 0 0 10px rgba(244, 196, 48, 0.7);
        }
        .glass-parchment {
          background: rgba(26, 21, 16, 0.75);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(244, 196, 48, 0.15);
        }
      `}</style>

      <div className="absolute inset-0 pointer-events-none indian-pattern-bg z-0" />

      <AnimatePresence>
        {feedback.message && (
          <motion.div
            initial={{ opacity: 0, y: -40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -40 }}
            className={`fixed top-24 left-1/2 -translate-x-1/2 z-[400] px-10 py-4 shadow-2xl flex items-center gap-3 border text-xs md:text-sm font-bold uppercase tracking-wider backdrop-blur-md ${
              feedback.type === 'success'
                ? 'bg-emerald-950/95 text-emerald-300 border-emerald-500/30'
                : 'bg-red-950/95 text-red-300 border-red-500/30'
            }`}
          >
            <span className="material-symbols-outlined text-lg">
              {feedback.type === 'success' ? 'verified' : 'gpp_bad'}
            </span>
            {feedback.message}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-[1500px] mx-auto px-8 md:px-10 relative z-10">
        <div className="text-center max-w-4xl mx-auto mb-16">
          <div className="mb-6 inline-flex items-center gap-6">
            <div className="w-16 h-[1px] bg-gradient-to-r from-transparent to-[#F4C430]" />
            <span className="font-label text-xs text-[#F4C430] uppercase tracking-[0.6em] font-black">
              Aromatic Alchemy
            </span>
            <div className="w-16 h-[1px] bg-gradient-to-l from-transparent to-[#F4C430]" />
          </div>
          <h1 className="font-headline text-5xl md:text-8xl text-white uppercase tracking-tighter mb-6">
            The Chai Masala <span className="text-[#F4C430] italic font-light">Builder</span>
          </h1>
          <p className="text-lg text-[#c4b5a2] italic max-w-2xl mx-auto leading-relaxed">
            Become a master of flushes and spice weight. Blend essential dry spices to create a recipe worthy of imperial heritage.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* LEFT: Spice Sliders */}
          <div className="lg:col-span-8 space-y-8">
            <div className="flex items-center justify-between border-b border-[#F4C430]/10 pb-4 mb-6">
              <h2 className="font-headline text-2xl md:text-3xl text-white uppercase tracking-widest">
                The Essential Spices
              </h2>
              <span className="text-[10px] text-[#c4b5a2]/60 uppercase tracking-widest font-mono">
                Real-time blending
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {spices.map((spice) => {
                const level = intensities[spice.name_en] || 0;
                const isActive = level > 0;

                return (
                  <div
                    key={spice.id}
                    className={`glass-parchment p-8 flex flex-col justify-between transition-colors duration-300 relative group hover:border-[#F4C430]/40 ${
                      isActive ? 'border-[#F4C430]/30' : ''
                    }`}
                  >
                    <div className="flex justify-between items-start mb-6">
                      <div>
                        <span className="text-[10px] tracking-[0.2em] uppercase text-[#F4C430] font-black block mb-1">
                          {spice.name_en}
                        </span>
                        <h3 className="font-headline text-3xl text-white tracking-wide">
                          {spice.name_hi}
                        </h3>
                      </div>
                      <span
                        className={`material-symbols-outlined text-4xl transition-colors ${
                          isActive ? 'text-[#F4C430]' : 'text-white/20'
                        }`}
                      >
                        {spice.icon || 'spa'}
                      </span>
                    </div>

                    <p className="text-sm text-[#c4b5a2]/90 italic mb-8 min-h-[40px] leading-relaxed">
                      {spice.description}
                    </p>

                    <div className="space-y-3">
                      <div className="flex justify-between text-[10px] uppercase tracking-wider text-[#c4b5a2]/60 font-mono font-bold">
                        <span>Mild</span>
                        <span className="text-[#F4C430]">{level}%</span>
                        <span>Strong</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        aria-label={`${spice.name_en} intensity`}
                        value={level}
                        onChange={(e) => handleSliderChange(spice.name_en, e.target.value)}
                        className="custom-slider"
                        id={`slider-${spice.name_en.toLowerCase()}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Alchemy Crucible */}
          <div className="lg:col-span-4 sticky top-28 z-20">
            <div className="glass-parchment p-8 relative shadow-2xl border-[#F4C430]/20">
              <div className="text-center mb-8">
                <span className="text-[10px] uppercase tracking-[0.3em] text-[#F4C430] font-black mb-2 block">
                  Live Recipe Spectrum
                </span>
                <input
                  type="text"
                  value={blendName}
                  onChange={(e) => setBlendName(e.target.value)}
                  className="bg-transparent border-b border-[#F4C430]/20 focus:border-[#F4C430] text-white text-center font-headline text-2xl italic tracking-tight outline-none w-full py-2"
                  placeholder="Name your recipe..."
                  id="blend-name-input"
                />
              </div>

              {/* Lightweight CSS Crucible Visualizer (no 48 infinite JS animations) */}
              <div className="relative w-full aspect-square max-w-[260px] mx-auto flex flex-col items-center justify-center mb-8 bg-[#120e0a] border border-[#F4C430]/20 rounded-full shadow-[inset_0_0_50px_rgba(0,0,0,0.9)] overflow-hidden p-6 text-center">
                <div
                  className="absolute inset-0 rounded-full pointer-events-none transition-opacity duration-500"
                  style={{
                    background: `radial-gradient(circle, rgba(244,196,48,${Math.min(
                      0.28,
                      0.05 + avgIntensity / 350
                    )}) 0%, transparent 70%)`,
                  }}
                />
                <span className="material-symbols-outlined text-7xl text-[#F4C430]/50 relative z-10">
                  stockpot
                </span>
                <span className="text-[10px] text-[#F4C430]/70 font-mono tracking-[0.25em] uppercase mt-3 relative z-10">
                  Alchemy Crucible • {avgIntensity}%
                </span>
              </div>

              <div className="space-y-6">
                <div className="flex flex-wrap gap-2 justify-center">
                  {calculatedTags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 bg-[#F4C430]/10 border border-[#F4C430]/20 text-[#F4C430] text-[10px] font-bold uppercase tracking-wider"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="border-t border-[#F4C430]/10 pt-5">
                  <div className="flex justify-between items-end mb-2 text-xs font-bold uppercase tracking-widest text-[#c4b5a2]/80">
                    <span>Intensity Spectrum</span>
                    <span className="text-[#F4C430] font-black">
                      {calculatedIntensityLabel} ({avgIntensity}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#120e0a] border border-white/5 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#F4C430] transition-all duration-300"
                      style={{ width: `${avgIntensity}%` }}
                    />
                  </div>
                </div>

                {isAuthenticated && (
                  <div className="flex items-center gap-3 border-y border-[#F4C430]/10 py-4">
                    <input
                      type="checkbox"
                      id="public-check"
                      checked={isPublic}
                      onChange={(e) => setIsPublic(e.target.checked)}
                      className="w-4 h-4 accent-[#F4C430] cursor-pointer"
                    />
                    <label htmlFor="public-check" className="text-xs text-[#c4b5a2]/80 italic cursor-pointer select-none">
                      Inscribe as Public (Visible in Community Vault)
                    </label>
                  </div>
                )}

                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={handleAcquireCustomBlend}
                    className="w-full py-4 bg-[#F4C430] text-[#120e0a] font-label uppercase text-xs tracking-[0.25em] font-black hover:bg-white transition-all shadow-xl flex items-center justify-center gap-3"
                    id="acquire-blend-btn"
                  >
                    <span className="material-symbols-outlined text-lg">shopping_basket</span>
                    Acquire Custom Blend (₹350)
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveRecipe}
                    disabled={isSaving}
                    className="w-full py-4 border border-[#F4C430]/40 text-[#F4C430] hover:bg-[#F4C430]/10 text-xs font-label uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                    id="save-recipe-btn"
                  >
                    <span className="material-symbols-outlined text-lg">
                      {isSaving ? 'sync' : 'history_edu'}
                    </span>
                    {isSaving ? 'Inscribing...' : 'Save Formula to Sanctuary'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Saved & Community Vault */}
        <section className="py-20 border-t border-[#F4C430]/10 mt-24">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 border-b border-[#F4C430]/10 pb-6 gap-6">
            <div className="flex items-center gap-6">
              <span className="material-symbols-outlined text-4xl text-[#F4C430]">history_edu</span>
              <h2 className="text-3xl font-headline font-bold text-white uppercase tracking-widest">
                The Sanctuary Archives
              </h2>
            </div>

            <div className="flex bg-[#120e0a] border border-[#F4C430]/20 p-1 rounded-sm">
              <button
                type="button"
                onClick={() => setActiveTab('saved')}
                className={`px-6 py-2.5 font-label uppercase text-[10px] tracking-widest font-black transition-all ${
                  activeTab === 'saved' ? 'bg-[#F4C430] text-[#120e0a]' : 'text-[#F4C430]/60 hover:text-[#F4C430]'
                }`}
              >
                My Creations ({savedBlends.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('community')}
                className={`px-6 py-2.5 font-label uppercase text-[10px] tracking-widest font-black transition-all ${
                  activeTab === 'community' ? 'bg-[#F4C430] text-[#120e0a]' : 'text-[#F4C430]/60 hover:text-[#F4C430]'
                }`}
              >
                Community Recipes ({communityBlends.length})
              </button>
            </div>
          </div>

          {activeTab === 'saved' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {!isAuthenticated ? (
                <div className="col-span-full py-16 text-center border border-dashed border-[#F4C430]/20 bg-[#1a1510]/30">
                  <span className="material-symbols-outlined text-5xl text-[#F4C430]/40 mb-4">lock</span>
                  <p className="font-serif text-[#dcd4c3]/70 italic text-lg mb-6">
                    Your personal vault is currently sealed.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="px-8 py-3.5 border border-[#F4C430] text-[#F4C430] hover:bg-[#F4C430] hover:text-[#120e0a] transition-all font-label uppercase text-[10px] tracking-widest font-black"
                  >
                    Sign In to Unlock Personal Recipes
                  </button>
                </div>
              ) : savedBlends.length === 0 ? (
                <div className="col-span-full py-16 text-center border border-dashed border-[#F4C430]/20 bg-[#1a1510]/30">
                  <span className="material-symbols-outlined text-5xl text-[#F4C430]/40 mb-4">folder_open</span>
                  <p className="font-serif text-[#dcd4c3]/70 italic text-lg">
                    No custom formulas inscribed yet. Craft one above!
                  </p>
                </div>
              ) : (
                savedBlends.map((blend) => (
                  <div
                    key={blend.id}
                    className="bg-[#1a1510]/60 border border-[#F4C430]/10 hover:border-[#F4C430]/30 p-8 transition-all flex flex-col justify-between group"
                  >
                    <div>
                      <div className="flex justify-between items-start mb-4">
                        <h4 className="font-headline text-2xl text-white group-hover:text-[#F4C430] transition-colors">
                          {blend.name}
                        </h4>
                        <span className="px-3 py-1 bg-[#F4C430]/10 border border-[#F4C430]/20 text-[#F4C430] text-[9px] font-black uppercase tracking-widest">
                          {blend.intensity_label}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 mb-6">
                        {blend.flavor_tags?.map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 bg-white/5 text-[#dcd4c3]/80 text-[9px] uppercase tracking-wider font-bold"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      <div className="space-y-3 border-t border-white/5 pt-4 mb-6">
                        <span className="text-[9px] text-[#F4C430]/50 uppercase tracking-widest font-black block">
                          Spice Spectrum
                        </span>
                        <div className="grid grid-cols-3 gap-2">
                          {Object.entries(blend.spice_levels || {}).map(([spiceName, level]) => (
                            <div
                              key={spiceName}
                              className="text-left font-mono text-[10px] text-[#dcd4c3]/60 bg-[#120e0a]/40 p-1.5 border border-white/5"
                            >
                              <span className="block font-bold text-white leading-tight">{spiceName}</span>
                              <span>{level}%</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-4">
                      <button
                        type="button"
                        onClick={() => handleLoadRecipe(blend)}
                        className="flex-grow py-3 bg-[#F4C430]/10 border border-[#F4C430]/30 text-[#F4C430] hover:bg-[#F4C430] hover:text-[#120e0a] text-[10px] font-black font-label uppercase tracking-widest transition-all"
                      >
                        Load Formula
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${blend.name}`}
                        onClick={() => handleDeleteBlend(blend.id)}
                        className="p-3 border border-red-500/20 hover:border-red-500 hover:bg-red-500/5 text-red-500 transition-all"
                        title="Erase Inscription"
                      >
                        <span className="material-symbols-outlined text-[16px] block">delete</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {communityBlends.length === 0 ? (
                <div className="col-span-full py-16 text-center border border-dashed border-[#F4C430]/20 bg-[#1a1510]/30">
                  <span className="material-symbols-outlined text-5xl text-[#F4C430]/40 mb-4">public</span>
                  <p className="font-serif text-[#dcd4c3]/70 italic text-lg">
                    No community formulas catalogued yet. Be the first to publish yours!
                  </p>
                </div>
              ) : (
                communityBlends.map((blend) => (
                  <div
                    key={blend.id}
                    className="bg-[#1a1510]/60 border border-[#F4C430]/10 hover:border-[#F4C430]/25 p-8 transition-all flex flex-col justify-between group"
                  >
                    <div>
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-headline text-2xl text-white group-hover:text-[#F4C430] transition-colors">
                          {blend.name}
                        </h4>
                        <span className="px-3 py-1 bg-[#F4C430]/10 border border-[#F4C430]/20 text-[#F4C430] text-[9px] font-black uppercase tracking-widest">
                          {blend.intensity_label}
                        </span>
                      </div>
                      <span className="text-[10px] text-[#c4b5a2]/50 uppercase tracking-widest font-bold block mb-4 italic">
                        Formulated by Master {blend.username}
                      </span>
                      <div className="flex flex-wrap gap-1.5 mb-6">
                        {blend.flavor_tags?.map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 bg-white/5 text-[#dcd4c3]/80 text-[9px] uppercase tracking-wider font-bold"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      <div className="space-y-3 border-t border-white/5 pt-4 mb-6">
                        <span className="text-[9px] text-[#F4C430]/50 uppercase tracking-widest font-black block">
                          Spice Spectrum
                        </span>
                        <div className="grid grid-cols-3 gap-2">
                          {Object.entries(blend.spice_levels || {}).map(([spiceName, level]) => (
                            <div
                              key={spiceName}
                              className="text-left font-mono text-[10px] text-[#dcd4c3]/60 bg-[#120e0a]/40 p-1.5 border border-white/5"
                            >
                              <span className="block font-bold text-white leading-tight">{spiceName}</span>
                              <span>{level}%</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLoadRecipe(blend)}
                      className="w-full py-3 bg-[#F4C430] text-[#120e0a] hover:bg-white text-[10px] font-black font-label uppercase tracking-widest transition-all"
                    >
                      Load Community Recipe
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
