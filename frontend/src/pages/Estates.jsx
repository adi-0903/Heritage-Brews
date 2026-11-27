import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { resolveImageSrc } from '../utils/image';

const ESTATES_CONFIG = [
  {
    id: 'darjeeling',
    name: 'Makaibari Estate',
    location: 'High-Alt Darjeeling',
    image: '/images/makaibari_darjeeling_render_v2_1775905953067.webp',
    desc: '"Guardian of the same 40 acres his great-grandfather cleared in 1888."',
    history:
      "Makaibari is a living legend. Founded in 1859, it became the world's first tea estate to be certified Organic in 1988 and Biodynamic in 1993. The estate is a permaculture paradise, where 70% of the land is maintained as a tropical rainforest, fostering a unique microclimate that produces the legendary 'Silver Tips Imperial' plucked only under the full moon.",
    altitude: '4,500 - 6,000 ft',
    soil: 'Sandy loam / Sub-tropical',
    notable: 'Moonlight Plucking',
  },
  {
    id: 'assam',
    name: 'Dibrugarh Estate',
    location: 'Brahmaputra Valley',
    image: '/images/dibrugarh_assam_render_1775905900779.webp',
    desc: '"Specializing in the rare Golden Tips and robust malty flushes."',
    history:
      "Set in the heart of the Brahmaputra Valley, the Dibrugarh Estate is renowned for its intense, malty character. The rich alluvial soil of the valley floor, combined with extreme humidity and heat, forces the tea leaves to produce a high concentration of polyphenols, resulting in the world-famous 'Assam Strength' favored by master blenders for centuries.",
    altitude: '300 - 600 ft',
    soil: 'Alluvial Floodplain',
    notable: 'Malty Golden Tips',
  },
  {
    id: 'nilgiri',
    name: 'Coonoor Estate',
    location: 'Blue Mountains',
    image: '/images/coonoor_nilgiri_render_v2_1775905966904.webp',
    desc: '"Grown at 8,000 feet, offering a crisp, aromatic profile with notes of citrus."',
    history:
      "High in the clouds of the Western Ghats, the Coonoor Estate represents the elegance of the 'Blue Mountains'. The high altitude and cool temperatures slow the growth of the bush, concentrating the essential oils. The result is a 'Winter Frost' tea that is light, fragrant, and almost creamy, with a distinct floral citrus note that is found nowhere else on earth.",
    altitude: '6,500 - 8,000 ft',
    soil: 'Red Loam / Clay',
    notable: 'High-Alt Citrus',
  },
];

export default function Estates() {
  const { user } = useAuth();
  const { addItem, toggleCart } = useCart();
  const [weather, setWeather] = useState({});
  const [selectedEstate, setSelectedEstate] = useState(null);
  const [showVault, setShowVault] = useState(false);
  const [vaultProducts, setVaultProducts] = useState([]);
  const [vaultError, setVaultError] = useState(null);
  const navigate = useNavigate();

  const activeMembership = user?.profile?.active_membership;
  const isPremium = !!(
    activeMembership &&
    (activeMembership.feature_keys?.includes('vault_access') || Number(activeMembership.heritage_level) >= 2)
  );
  const [showPremiumModal, setShowPremiumModal] = useState(false);

  const fetchTelemetry = useCallback(async () => {
    try {
      const data = await api.get('weather/telemetry/');
      setWeather(data?.estates || {});
    } catch (error) {
      console.error('Failed to fetch archival telemetry:', error);
    }
  }, []);

  const fetchVaultItems = useCallback(async () => {
    try {
      setVaultError(null);
      const data = await api.get('catalog/products/?category_name=The Estate Vault&page_size=100');
      const products = Array.isArray(data) ? data : data?.results || [];
      setVaultProducts(
        products.map((p) => ({
          ...p,
          estate: p.origin || 'Estate Reserve',
          desc: p.description,
          dna: { elevation: '4,500ft+', soil: 'Estate specific', oxid: 'Artisanal' },
          archival: {
            batch: `HB-${p.origin?.substring(0, 2).toUpperCase() || 'HB'}-26-VAULT`,
            harvest: 'Seasonal Reserve',
            luminosity: 'Optimal Harvest',
            sommelier: p.description || 'A rare specimen for the discerning lineage.',
          },
        }))
      );
    } catch (error) {
      console.error('Failed to fetch the Estate Vault records:', error);
      setVaultError('Unable to load single-estate reserves right now.');
    }
  }, []);

  useEffect(() => {
    fetchTelemetry();
    fetchVaultItems();
  }, [fetchTelemetry, fetchVaultItems]);

  const getAtmosphereClass = (condition) => {
    const c = (condition || '').toLowerCase();
    if (c.includes('rain') || c.includes('drizzle')) return 'saturate-[0.75] brightness-[0.9]';
    if (c.includes('cloud')) return 'saturate-[0.85]';
    return '';
  };

  const calculateLineagePrice = (originalPrice) => {
    const numeric = Number(originalPrice) || 0;
    if (!activeMembership || !activeMembership.discount_percentage) return numeric;
    const discount = (numeric * parseFloat(activeMembership.discount_percentage)) / 100;
    return Math.round((numeric - discount) * 100) / 100;
  };

  const handleAcquire = (product) => {
    if (!isPremium) {
      setShowPremiumModal(true);
      return;
    }
    addItem({
      id: product.id,
      cartKey: `product_${product.id}`,
      type: 'product',
      name: product.name,
      price: Number(product.price) || 0,
      stock_quantity: product.stock_quantity,
      image: resolveImageSrc(product.image),
      category: 'The Estate Vault',
    });
    setShowVault(false);
    toggleCart();
  };

  const handleAcquireFlagship = () => {
    if (!selectedEstate) return;
    const regionName =
      selectedEstate.id === 'darjeeling'
        ? 'Darjeeling'
        : selectedEstate.id === 'assam'
          ? 'Assam'
          : 'Nilgiri';
    const matched = vaultProducts.find(
      (p) =>
        p.estate?.toLowerCase() === regionName.toLowerCase() ||
        p.origin?.toLowerCase() === regionName.toLowerCase()
    );
    setSelectedEstate(null);
    if (matched && matched.stock_quantity > 0) {
      handleAcquire(matched);
    } else {
      setShowVault(true);
    }
  };

  return (
    <div className="bg-[#120e0a] text-[#fcf9ee] font-serif relative overflow-hidden min-h-screen">
      {showVault && (
        <AcquisitionVault
          setShowVault={setShowVault}
          isPremium={isPremium}
          vaultProducts={vaultProducts}
          vaultError={vaultError}
          activeMembership={activeMembership}
          calculateLineagePrice={calculateLineagePrice}
          handleAcquire={handleAcquire}
        />
      )}
      {showPremiumModal && (
        <RegistrationGate setShowPremiumModal={setShowPremiumModal} navigate={navigate} />
      )}

      <div className="absolute inset-0 pointer-events-none indian-pattern-bg" />

      {/* Header */}
      <header className="relative pt-32 pb-28 text-center px-6 overflow-hidden">
        <div className="max-w-4xl mx-auto relative z-10">
          <div className="mb-10 inline-flex items-center gap-6">
            <div className="w-16 h-[1px] bg-gradient-to-r from-transparent to-[#F4C430]" />
            <span className="font-label text-sm text-[#F4C430] uppercase tracking-[0.6em] font-black">
              Archive Series
            </span>
            <div className="w-16 h-[1px] bg-gradient-to-l from-transparent to-[#F4C430]" />
          </div>
          <h1 className="font-headline text-6xl md:text-[9rem] text-white uppercase tracking-tighter leading-[0.85] mb-10">
            <span className="block italic font-light text-4xl md:text-6xl mb-4 tracking-normal lowercase">
              the
            </span>
            ESTATES
          </h1>
          <p className="font-serif text-[#dcd4c3] text-xl md:text-3xl italic opacity-80 max-w-2xl mx-auto border-t border-b border-[#F4C430]/20 py-6">
            &quot;Visualizing the atmospheric weight of history.&quot;
          </p>
        </div>
      </header>

      {/* Estates Grid */}
      <section className="max-w-[1500px] mx-auto px-8 pb-36 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-16 lg:gap-20">
          {ESTATES_CONFIG.map((estate) => {
            const status = weather[estate.id] || { temp: '--', condition: 'Syncing...', is_live: false };
            const atmosphere = getAtmosphereClass(status.condition);

            return (
              <div key={estate.id} className="group flex flex-col items-center">
                <div
                  className={`relative w-full aspect-[4/5] overflow-hidden border border-[#F4C430]/10 bg-[#161210] transition-all duration-700 group-hover:border-[#F4C430]/40 shadow-2xl ${atmosphere}`}
                >
                  <img
                    src={estate.image}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover grayscale opacity-55 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-700 group-hover:scale-105"
                    alt={estate.name}
                  />

                  <div className="absolute top-6 left-6 flex items-center gap-3 px-5 py-2.5 bg-[#120e0a]/90 backdrop-blur-md border border-[#F4C430]/20 z-30">
                    <div
                      className={`w-3 h-3 rounded-full ${status.is_live ? 'bg-green-500' : 'bg-[#F4C430]'
                        } animate-signal`}
                    />
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-[0.2em] text-[#F4C430] font-black">
                        {status.is_live ? 'Live Signal' : 'Archival Feed'}
                      </span>
                      <span className="text-sm text-white font-bold tracking-tight">
                        {status.condition} • {status.temp}°C
                      </span>
                    </div>
                  </div>

                  <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#120e0a] via-[#120e0a]/60 to-transparent pointer-events-none" />
                  <div className="absolute bottom-8 left-8 right-8 z-20">
                    <span className="text-[#F4C430] text-xs uppercase tracking-[0.4em] font-black block mb-2">
                      {estate.location}
                    </span>
                    <h3 className="font-headline text-3xl text-white uppercase tracking-wider leading-tight">
                      {estate.name}
                    </h3>
                  </div>
                </div>

                <div className="mt-10 text-center px-4">
                  <p className="font-serif text-[#dcd4c3] text-xl italic opacity-85 mb-8 max-w-[320px] mx-auto leading-relaxed">
                    {estate.desc}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedEstate(estate)}
                    className="inline-flex items-center gap-4 text-[#F4C430] font-label uppercase text-xs tracking-[0.35em] font-black group/btn"
                  >
                    Explore the Terroir
                    <span className="material-symbols-outlined text-[18px] group-hover/btn:translate-x-2 transition-transform">
                      arrow_right_alt
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Cinematic Library Backdrop & CTA */}
      <section className="relative py-36 overflow-hidden bg-[#0d0a08]">
        <div className="absolute inset-0 z-0">
          <img
            src="/images/cinematic_library_background_1775842243705.webp"
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover brightness-[0.22] saturate-[0.6]"
            alt="Archival Background"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0d0a08] via-transparent to-[#120e0a]" />
        </div>

        <div className="max-w-6xl mx-auto px-6 relative z-10 space-y-24">
          <div className="relative p-10 md:p-20 bg-[#1a1510]/85 backdrop-blur-md border border-[#F4C430]/10 shadow-2xl overflow-hidden text-center">
            <h3 className="font-headline text-4xl md:text-7xl text-white uppercase mb-10">
              <span className="block mb-2">Preserving the</span>
              <span className="text-[#F4C430] italic font-light">Spirit of the Terrain</span>
            </h3>
            <p className="font-serif text-[#dcd4c3] text-xl md:text-2xl italic leading-relaxed opacity-90 max-w-3xl mx-auto">
              Our telemetry system honors the delicate balance of nature. When the monsoon hit Darjeeling, our patrons watched the archive respond in solidarity with the harvest.
            </p>
          </div>

          <div className="text-center py-12">
            <h3 className="font-headline text-4xl md:text-6xl italic text-white mb-12 opacity-90">
              Taste the heritage for yourself.
            </h3>
            <div className="flex flex-col sm:flex-row justify-center items-center gap-8">
              <button
                type="button"
                onClick={() => setShowVault(true)}
                className="group relative px-14 py-5 overflow-hidden min-w-[280px] border border-[#F4C430]/60 hover:border-[#F4C430] transition-colors"
              >
                <div className="absolute inset-0 bg-[#F4C430] translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                <span className="relative z-10 font-label uppercase tracking-[0.35em] font-black text-[#F4C430] group-hover:text-[#120e0a] transition-colors text-sm">
                  Shop Single Estate
                </span>
              </button>
              <Link
                to="/reservation"
                className="px-14 py-5 min-w-[280px] border border-white/20 hover:border-white transition-all font-label uppercase tracking-[0.35em] font-black text-white text-sm"
              >
                Book a Tasting
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Terroir Revelation Modal */}
      {selectedEstate && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 md:p-12">
          <div className="absolute inset-0 bg-[#0d0a08]/95 backdrop-blur-md" onClick={() => setSelectedEstate(null)} />
          <div className="relative w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-[#1a1510] border border-[#F4C430]/20 shadow-2xl flex flex-col md:flex-row">
            <div className="relative w-full md:w-1/2 overflow-hidden bg-black h-64 md:h-auto">
              <img
                src={selectedEstate.image}
                className="w-full h-full object-cover opacity-85"
                alt={selectedEstate.name}
              />
            </div>
            <div className="w-full md:w-1/2 p-10 md:p-14 flex flex-col justify-center">
              <div className="flex justify-between items-start mb-4">
                <span className="font-label text-xs text-[#F4C430] tracking-[0.5em] uppercase font-black">
                  {selectedEstate.location}
                </span>
                <button
                  type="button"
                  aria-label="Close estate details"
                  onClick={() => setSelectedEstate(null)}
                  className="text-white/50 hover:text-white"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              <h2 className="font-headline text-4xl md:text-6xl text-white uppercase leading-none mb-8">
                {selectedEstate.name}
              </h2>
              <p className="font-serif text-[#dcd4c3] text-lg italic opacity-90 mb-10">
                {selectedEstate.history}
              </p>
              <button
                type="button"
                onClick={handleAcquireFlagship}
                className="w-full py-5 bg-[#F4C430] text-[#120e0a] font-label uppercase text-xs tracking-[0.4em] font-black hover:bg-white transition-all shadow-xl"
              >
                Secured Batch Acquisition
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const RegistrationGate = ({ setShowPremiumModal, navigate }) => (
  <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
    <div className="absolute inset-0 bg-[#0d0a08]/95 backdrop-blur-md" onClick={() => setShowPremiumModal(false)} />
    <div className="relative w-full max-w-2xl bg-[#1a1510] border-2 border-[#F4C430]/30 p-10 md:p-14 text-center shadow-2xl">
      <div className="flex justify-center mb-8">
        <div className="w-20 h-20 rounded-full border border-[#F4C430]/50 flex items-center justify-center text-[#F4C430]">
          <span className="material-symbols-outlined text-5xl">lock_open</span>
        </div>
      </div>
      <h2 className="font-headline text-4xl text-white uppercase mb-6">Archival Access Restricted</h2>
      <p className="font-serif text-[#dcd4c3] text-lg italic mb-10 opacity-85">
        Proprietary specimens from the Heritage Brews vault are reserved for{' '}
        <strong className="text-[#F4C430]">Premium Grandmasters</strong> only. Your current lineage does not have clearance for this acquisition.
      </p>
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate('/premium')}
          className="w-full py-5 bg-[#F4C430] text-[#120e0a] font-label uppercase text-sm tracking-[0.4em] font-black hover:bg-white transition-all shadow-xl"
        >
          Elevate to Premium Mastery
        </button>
        <button
          type="button"
          onClick={() => setShowPremiumModal(false)}
          className="w-full py-4 border border-[#F4C430]/20 text-[#F4C430]/70 font-label uppercase text-xs tracking-[0.3em] hover:bg-white/5 transition-all"
        >
          Return to Gallery
        </button>
      </div>
    </div>
  </div>
);

const AcquisitionVault = ({
  setShowVault,
  isPremium,
  vaultProducts,
  vaultError,
  activeMembership,
  calculateLineagePrice,
  handleAcquire,
}) => (
  <div className="fixed inset-0 z-[200] flex flex-col bg-[#0d0a08]/[0.98] backdrop-blur-md">
    <div className="relative z-10 px-8 md:px-14 py-8 flex justify-between items-center border-b border-[#F4C430]/10">
      <div className="flex flex-col">
        <div className="flex items-center gap-3 mb-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#F4C430] animate-signal" />
          <span className="font-label text-[#F4C430] text-xs tracking-[0.4em] uppercase font-black">
            Limited Release Vault
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <h2 className="font-headline text-3xl md:text-5xl text-white tracking-tighter uppercase">
            The Acquisition Portal
          </h2>
          {isPremium && (
            <span className="px-4 py-1 border border-green-500/50 text-green-400 font-label uppercase text-[10px] tracking-widest rounded-full">
              Premium Gene-Linked
            </span>
          )}
        </div>
      </div>
      <button
        type="button"
        aria-label="Close acquisition portal"
        onClick={() => setShowVault(false)}
        className="w-14 h-14 rounded-full border border-[#F4C430]/20 flex items-center justify-center text-[#F4C430] hover:bg-[#F4C430] hover:text-[#120e0a] transition-all group"
      >
        <span className="material-symbols-outlined text-2xl group-hover:rotate-90 transition-transform">
          close
        </span>
      </button>
    </div>

    <div className="relative z-10 flex-1 overflow-y-auto px-6 md:px-14 py-12">
      {vaultError ? (
        <div className="text-center py-20 text-amber-300 italic text-xl">{vaultError}</div>
      ) : vaultProducts.length === 0 ? (
        <div className="text-center py-20 text-[#dcd4c3]/60 italic text-xl">
          The Estate Vault reserves are currently being catalogued.
        </div>
      ) : (
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
          {vaultProducts.map((product) => {
            const outOfStock = product.stock_quantity === 0;
            return (
              <div
                key={product.id}
                className="group relative bg-[#1a1510]/60 border border-[#F4C430]/10 hover:border-[#F4C430]/35 transition-all duration-500 overflow-hidden p-8 flex flex-col"
              >
                <div className="flex justify-between items-start mb-6 font-mono text-[11px] text-[#F4C430]/60 uppercase tracking-widest">
                  <span>Batch: {product.archival?.batch || 'N/A'}</span>
                  <span className={`flex items-center gap-1.5 ${isPremium ? 'text-green-400' : 'text-[#F4C430]'}`}>
                    <span className="material-symbols-outlined text-[14px]">
                      {isPremium ? 'verified' : 'security'}
                    </span>
                    {isPremium ? 'Authorized' : 'Locked'}
                  </span>
                </div>

                <div className="aspect-[4/5] mb-8 overflow-hidden relative border border-[#F4C430]/10 bg-black">
                  <img
                    src={resolveImageSrc(product.image)}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      e.currentTarget.src = '/images/loose_tea_leaves.webp';
                    }}
                    className={`w-full h-full object-cover transition-all duration-700 ${outOfStock
                      ? 'grayscale brightness-[0.2]'
                      : 'grayscale-[0.4] opacity-85 group-hover:grayscale-0 group-hover:opacity-100 group-hover:scale-105'
                      }`}
                    alt={product.name}
                  />
                  <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#1a1510] to-transparent z-10" />
                  <div className="absolute top-4 right-4 z-20">
                    <div className="bg-[#120e0a]/85 border border-[#F4C430]/30 text-[#F4C430] px-4 py-1.5 font-black text-[10px] uppercase tracking-widest">
                      Premium Exclusive
                    </div>
                  </div>
                  <div className="absolute bottom-6 left-0 right-0 z-20 flex justify-center px-4">
                    <div className="bg-[#120e0a]/90 px-4 py-2 border border-[#F4C430]/40">
                      <span className="text-[11px] text-[#F4C430] tracking-[0.2em] font-black uppercase block">
                        {product.estate} HALLMARK
                      </span>
                    </div>
                  </div>
                  {outOfStock && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-30">
                      <div className="border-y border-[#F4C430]/30 bg-black/80 px-8 py-3">
                        <span className="text-[#F4C430] uppercase tracking-[0.5em] text-xs font-black">
                          Vault Sealed
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-6 flex-grow flex flex-col">
                  <h3 className="font-headline text-3xl text-white uppercase tracking-tight">
                    {product.name}
                  </h3>

                  <div className="p-4 bg-white/5 border-l-4 border-[#F4C430]/40 italic text-sm text-[#dcd4c3] leading-relaxed font-serif">
                    &quot;{product.archival?.sommelier || product.description}&quot;
                  </div>

                  <div className="py-4 border-y border-[#F4C430]/10 grid grid-cols-2 gap-3">
                    <div className="p-3 bg-[#120e0a]/60 border border-white/5">
                      <span className="text-[10px] text-[#F4C430]/50 uppercase tracking-widest font-black block">
                        Elevation
                      </span>
                      <span className="text-sm text-white font-mono font-bold">
                        {product.dna?.elevation}
                      </span>
                    </div>
                    <div className="p-3 bg-[#120e0a]/60 border border-white/5">
                      <span className="text-[10px] text-[#F4C430]/50 uppercase tracking-widest font-black block">
                        Origin
                      </span>
                      <span className="text-sm text-white font-mono font-bold">{product.estate}</span>
                    </div>
                  </div>

                  <div className="mt-auto pt-4 space-y-6">
                    <div>
                      <span className="text-[11px] text-[#F4C430]/50 uppercase tracking-[0.2em] font-black block mb-1">
                        Legacy Value
                      </span>
                      {activeMembership && activeMembership.discount_percentage ? (
                        <div className="flex flex-col">
                          <div className="flex items-center gap-3">
                            <span className="text-lg text-[#dcd4c3]/40 line-through font-serif italic">
                              ₹{Number(product.price).toLocaleString('en-IN')}
                            </span>
                            <span className="text-[10px] text-[#F4C430] font-black tracking-widest bg-[#F4C430]/10 px-2 py-0.5 border border-[#F4C430]/20">
                              -{activeMembership.discount_percentage}% LINEAGE REBATE
                            </span>
                          </div>
                          <span className="text-4xl text-[#F4C430] font-serif">
                            ₹{calculateLineagePrice(product.price).toLocaleString('en-IN')}
                          </span>
                        </div>
                      ) : (
                        <span className="text-4xl text-white font-serif">
                          ₹{Number(product.price).toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAcquire(product)}
                      disabled={outOfStock}
                      className={`w-full py-5 font-label uppercase text-xs tracking-[0.35em] font-black transition-all shadow-xl flex items-center justify-center gap-3 ${outOfStock
                        ? 'bg-red-900/70 border border-red-500/50 text-white cursor-not-allowed'
                        : isPremium
                          ? 'bg-[#F4C430] text-[#120e0a] hover:bg-white'
                          : 'bg-transparent border border-[#F4C430]/40 text-[#F4C430] hover:bg-[#F4C430]/10'
                        }`}
                    >
                      {outOfStock ? (
                        <>
                          <span className="material-symbols-outlined text-[18px]">lock</span>
                          ARCHIVE SEALED
                        </>
                      ) : (
                        <>
                          {!isPremium && <span className="material-symbols-outlined text-[18px]">lock</span>}
                          {isPremium ? 'Acquire for Archive' : 'Premium Required'}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  </div>
);
