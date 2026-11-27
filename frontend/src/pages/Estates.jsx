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
    location: 'Darjeeling · 4,500–6,000 ft',
    image: '/images/makaibari_darjeeling_render_v2_1775905953067.webp',
    desc: 'Guardian of 40 biodynamic acres cleared in 1888, famed for moonlight silver-tip flushes.',
    history:
      "Makaibari is a living legend. Founded in 1859, it became the world's first tea estate to be certified Organic in 1988 and Biodynamic in 1993. With 70% of its land preserved as forest cover, it fosters the microclimate behind its Silver Tips Imperial harvest.",
    altitude: '4,500 – 6,000 ft',
    soil: 'Sandy loam',
    notable: 'Moonlight Plucking',
  },
  {
    id: 'assam',
    name: 'Dibrugarh Estate',
    location: 'Brahmaputra Valley · 300–600 ft',
    image: '/images/dibrugarh_assam_render_1775905900779.webp',
    desc: 'Alluvial valley gardens known for golden tips and brisk, full-bodied malty character.',
    history:
      'Set along the Brahmaputra floodplain, Dibrugarh experiences intense monsoon warmth that concentrates polyphenols in each leaf—producing the structured maltiness treasured across classic masala decoctions.',
    altitude: '300 – 600 ft',
    soil: 'Alluvial Floodplain',
    notable: 'Malty Golden Tips',
  },
  {
    id: 'nilgiri',
    name: 'Coonoor Estate',
    location: 'Blue Mountains · 6,500–8,000 ft',
    image: '/images/coonoor_nilgiri_render_v2_1775905966904.webp',
    desc: 'High-elevation Western Ghats harvests yielding crisp citrus and floral winter frost notes.',
    history:
      'At high elevation in the Nilgiris, cool nights slow leaf maturation and lock in aromatic essential oils—creating a light, fragrant cup suited for unspiced afternoon steepings.',
    altitude: '6,500 – 8,000 ft',
    soil: 'Red Loam / Clay',
    notable: 'Winter Frost Aroma',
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
            sommelier: p.description || 'A limited single-estate harvest.',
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
    <div className="bg-[#F5F2EB] text-[#1C1917] font-body min-h-screen pt-32 pb-28">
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

      {/* Header */}
      <header className="max-w-screen-xl mx-auto px-6 sm:px-10 pb-14 border-b border-[#1C1917]/15">
        <p className="text-[11px] uppercase tracking-[0.24em] text-[#1C1917]/50 mb-4">
          Origin &amp; Telemetry
        </p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <h1 className="font-headline text-5xl sm:text-7xl font-normal tracking-tight leading-none">
            The Tea Gardens
          </h1>
          <p className="text-sm text-[#1C1917]/65 max-w-md leading-relaxed">
            Three Indian terroirs monitored across elevation and live weather shifts, linked directly to limited seasonal vault reserves.
          </p>
        </div>
      </header>

      {/* Estates Grid */}
      <section className="max-w-screen-xl mx-auto px-6 sm:px-10 pt-16 pb-20 border-b border-[#1C1917]/15">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          {ESTATES_CONFIG.map((estate) => {
            const status = weather[estate.id] || { temp: '--', condition: 'Syncing...', is_live: false };

            return (
              <div key={estate.id} className="flex flex-col justify-between space-y-6">
                <div className="space-y-5">
                  <div className="aspect-[4/5] w-full overflow-hidden border border-[#1C1917]/12 bg-[#1C1917]/[0.03] relative">
                    <img
                      src={estate.image}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                      alt={estate.name}
                    />
                    <div className="absolute top-4 left-4 bg-[#F5F2EB]/95 border border-[#1C1917]/15 px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] text-[#1C1917]">
                      {status.is_live ? 'Live' : 'Archive'} · {status.condition} {status.temp}°C
                    </div>
                  </div>

                  <div>
                    <p className="text-[10px] uppercase tracking-[0.2em] text-[#1C1917]/50 mb-1.5">
                      {estate.location}
                    </p>
                    <h2 className="font-headline text-3xl font-normal text-[#1C1917] mb-2">
                      {estate.name}
                    </h2>
                    <p className="text-sm text-[#1C1917]/65 leading-relaxed">
                      {estate.desc}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedEstate(estate)}
                  className="self-start text-xs uppercase tracking-[0.18em] text-[#1C1917] underline underline-offset-4 decoration-[#1C1917]/30 hover:decoration-[#1C1917]"
                >
                  Read Terroir Notes →
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Vault & Tasting Callout */}
      <section className="max-w-screen-xl mx-auto px-6 sm:px-10 pt-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-7 space-y-3">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#1C1917]/50">
              Private Allocation
            </p>
            <h3 className="font-headline text-3xl sm:text-4xl font-normal">
              Acquire single-estate micro-lots or reserve an in-person tasting.
            </h3>
          </div>
          <div className="md:col-span-5 flex flex-wrap md:justify-end gap-4">
            <button
              type="button"
              onClick={() => setShowVault(true)}
              className="px-8 py-4 bg-[#1C1917] text-[#F5F2EB] text-[11px] uppercase tracking-[0.18em] font-medium hover:opacity-85 transition-opacity"
            >
              Open Estate Vault
            </button>
            <Link
              to="/reservation"
              className="px-8 py-4 border border-[#1C1917]/30 text-[#1C1917] text-[11px] uppercase tracking-[0.18em] hover:border-[#1C1917] transition-colors"
            >
              Book Tasting
            </Link>
          </div>
        </div>
      </section>

      {/* Terroir Modal */}
      {selectedEstate && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-8">
          <div className="absolute inset-0 bg-[#1C1917]/40" onClick={() => setSelectedEstate(null)} />
          <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-[#F5F2EB] border border-[#1C1917]/20 grid grid-cols-1 md:grid-cols-2">
            <div className="aspect-[4/5] md:aspect-auto bg-[#1C1917]/[0.04]">
              <img
                src={selectedEstate.image}
                className="w-full h-full object-cover"
                alt={selectedEstate.name}
              />
            </div>
            <div className="p-8 sm:p-10 flex flex-col justify-between gap-6">
              <div>
                <div className="flex justify-between items-start gap-4 mb-4">
                  <span className="text-[10px] uppercase tracking-[0.2em] text-[#1C1917]/50">
                    {selectedEstate.location}
                  </span>
                  <button
                    type="button"
                    aria-label="Close estate details"
                    onClick={() => setSelectedEstate(null)}
                    className="text-[#1C1917]/60 hover:text-[#1C1917]"
                  >
                    <span className="material-symbols-outlined text-xl">close</span>
                  </button>
                </div>
                <h2 className="font-headline text-3xl sm:text-4xl font-normal mb-5">
                  {selectedEstate.name}
                </h2>
                <p className="text-sm text-[#1C1917]/70 leading-relaxed mb-6">
                  {selectedEstate.history}
                </p>
                <div className="grid grid-cols-3 gap-4 border-y border-[#1C1917]/12 py-4 text-xs">
                  <div>
                    <span className="text-[#1C1917]/45 block uppercase tracking-wider text-[10px]">Altitude</span>
                    <span className="mt-1 block">{selectedEstate.altitude}</span>
                  </div>
                  <div>
                    <span className="text-[#1C1917]/45 block uppercase tracking-wider text-[10px]">Soil</span>
                    <span className="mt-1 block">{selectedEstate.soil}</span>
                  </div>
                  <div>
                    <span className="text-[#1C1917]/45 block uppercase tracking-wider text-[10px]">Notable</span>
                    <span className="mt-1 block">{selectedEstate.notable}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAcquireFlagship}
                className="w-full py-3.5 bg-[#1C1917] text-[#F5F2EB] text-[11px] uppercase tracking-[0.18em] font-medium hover:opacity-85 transition-opacity"
              >
                Explore Batch Reserve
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
    <div className="absolute inset-0 bg-[#1C1917]/40" onClick={() => setShowPremiumModal(false)} />
    <div className="relative w-full max-w-lg bg-[#F5F2EB] border border-[#1C1917]/20 p-8 sm:p-10 text-center space-y-6">
      <p className="text-[10px] uppercase tracking-[0.22em] text-[#1C1917]/50">Membership Required</p>
      <h2 className="font-headline text-3xl font-normal">Estate Vault Access Restricted</h2>
      <p className="text-sm text-[#1C1917]/70 leading-relaxed">
        Single-estate micro-lots are reserved for Heritage Patron &amp; Grandmaster members. Elevate your membership to unlock vault allocations.
      </p>
      <div className="space-y-3 pt-2">
        <button
          type="button"
          onClick={() => navigate('/premium')}
          className="w-full py-3.5 bg-[#1C1917] text-[#F5F2EB] text-[11px] uppercase tracking-[0.18em]"
        >
          View Memberships
        </button>
        <button
          type="button"
          onClick={() => setShowPremiumModal(false)}
          className="w-full py-3 border border-[#1C1917]/25 text-[#1C1917]/75 text-[11px] uppercase tracking-[0.18em]"
        >
          Return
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
  <div className="fixed inset-0 z-[200] flex flex-col bg-[#F5F2EB] text-[#1C1917]">
    <div className="px-6 sm:px-10 py-6 flex justify-between items-center border-b border-[#1C1917]/15">
      <div>
        <p className="text-[10px] uppercase tracking-[0.22em] text-[#1C1917]/50 mb-1">
          Limited Release Vault {isPremium ? '· Patron Clearance' : ''}
        </p>
        <h2 className="font-headline text-3xl sm:text-4xl font-normal">
          Single-Estate Micro-Lots
        </h2>
      </div>
      <button
        type="button"
        aria-label="Close acquisition portal"
        onClick={() => setShowVault(false)}
        className="w-10 h-10 border border-[#1C1917]/20 flex items-center justify-center hover:border-[#1C1917] transition-colors"
      >
        <span className="material-symbols-outlined text-xl">close</span>
      </button>
    </div>

    <div className="flex-1 overflow-y-auto px-6 sm:px-10 py-10">
      {vaultError ? (
        <div className="text-center py-20 text-sm text-[#1C1917]/70">{vaultError}</div>
      ) : vaultProducts.length === 0 ? (
        <div className="text-center py-20 text-sm text-[#1C1917]/55">
          The Estate Vault reserves are currently being catalogued.
        </div>
      ) : (
        <div className="max-w-screen-xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {vaultProducts.map((product) => {
            const outOfStock = product.stock_quantity === 0;
            return (
              <div
                key={product.id}
                className="border border-[#1C1917]/15 p-6 flex flex-col justify-between gap-6"
              >
                <div className="space-y-4">
                  <div className="flex justify-between text-[10px] uppercase tracking-[0.16em] text-[#1C1917]/50">
                    <span>{product.archival?.batch || 'Batch'}</span>
                    <span>{isPremium ? 'Unlocked' : 'Members Only'}</span>
                  </div>

                  <div className="aspect-[4/5] border border-[#1C1917]/12 overflow-hidden bg-[#1C1917]/[0.03]">
                    <img
                      src={resolveImageSrc(product.image)}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        e.currentTarget.src = '/images/loose_tea_leaves.webp';
                      }}
                      className={`w-full h-full object-cover ${outOfStock ? 'grayscale opacity-40' : ''}`}
                      alt={product.name}
                    />
                  </div>

                  <div>
                    <p className="text-[10px] uppercase tracking-[0.18em] text-[#1C1917]/50 mb-1">
                      {product.estate}
                    </p>
                    <h3 className="font-headline text-2xl font-normal mb-2">{product.name}</h3>
                    <p className="text-sm text-[#1C1917]/65 leading-relaxed">
                      {product.archival?.sommelier || product.description}
                    </p>
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-[#1C1917]/10">
                  <div>
                    {activeMembership && activeMembership.discount_percentage ? (
                      <div className="flex items-baseline gap-3">
                        <span className="font-headline text-3xl tabular-nums">
                          ₹{calculateLineagePrice(product.price).toLocaleString('en-IN')}
                        </span>
                        <span className="text-xs line-through text-[#1C1917]/40 tabular-nums">
                          ₹{Number(product.price).toLocaleString('en-IN')}
                        </span>
                      </div>
                    ) : (
                      <span className="font-headline text-3xl tabular-nums">
                        ₹{Number(product.price).toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAcquire(product)}
                    disabled={outOfStock}
                    className={`w-full py-3.5 text-[11px] uppercase tracking-[0.18em] font-medium transition-colors ${
                      outOfStock
                        ? 'border border-[#1C1917]/15 text-[#1C1917]/35 cursor-not-allowed'
                        : isPremium
                          ? 'bg-[#1C1917] text-[#F5F2EB] hover:opacity-85'
                          : 'border border-[#1C1917]/30 text-[#1C1917] hover:border-[#1C1917]'
                    }`}
                  >
                    {outOfStock ? 'Sold Out' : isPremium ? 'Add to Bag' : 'Unlock with Membership'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  </div>
);
