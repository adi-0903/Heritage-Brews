import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';

export default function Invoice() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [revealed, setRevealed] = useState(false);

  const fetchOrderDetails = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.get(`orders/${orderId}/`);
      setOrder(data);
    } catch (err) {
      console.error('Failed to fetch order:', err);
      setError(err.message || 'Archive Not Found.');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    fetchOrderDetails();
  }, [fetchOrderDetails]);

  useEffect(() => {
    if (!loading && order) {
      const timer = setTimeout(() => setRevealed(true), 150);
      return () => clearTimeout(timer);
    }
  }, [loading, order]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0806] flex items-center justify-center">
        <div className="text-[#D4AF37] font-serif text-xl animate-pulse italic tracking-[0.4em]">
          OPENING THE IMPERIAL SANCTUARY...
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-[#0a0806] text-[#D4AF37] flex flex-col items-center justify-center font-serif gap-4">
        <p>{error || 'Archive Not Found.'}</p>
        <button
          type="button"
          onClick={() => navigate('/profile')}
          className="px-6 py-2 border border-[#D4AF37]/40 text-xs uppercase tracking-widest hover:bg-[#D4AF37] hover:text-black"
        >
          Return to Profile
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0806] relative overflow-hidden flex flex-col items-center justify-start py-12 px-4">
      <style>{`
        .sanctuary-bg {
          position: fixed;
          inset: 0;
          background-image: url("/images/royal_haveli_courtyard.webp");
          background-size: cover;
          background-position: center;
          filter: brightness(0.2) saturate(0.5);
          z-index: 0;
          pointer-events: none;
        }
        .firman-container {
          width: 100%;
          max-width: 900px;
          position: relative;
          transition: opacity 0.6s ease, transform 0.6s cubic-bezier(0.16, 1, 0.3, 1);
          opacity: 0;
          transform: translateY(20px);
          z-index: 10;
        }
        .firman-container.revealed {
          opacity: 1;
          transform: translateY(0);
        }
        .archival-plate {
          background: rgba(252, 249, 238, 0.03);
          border: 1px solid rgba(212, 175, 55, 0.25);
          padding: 3px;
          border-radius: 4px;
          box-shadow: 0 30px 80px rgba(0,0,0,0.8);
        }
        .parchment-surface {
          background: #0d0b08;
          color: #fdfaf0;
          padding: 3rem 2rem;
          position: relative;
          box-shadow: inset 0 0 80px rgba(0,0,0,0.85);
        }
        @media (min-width: 768px) {
          .parchment-surface { padding: 4.5rem; }
        }
        .imperial-border {
          position: absolute;
          inset: 1.25rem;
          border: 2px solid #D4AF37;
          pointer-events: none;
          opacity: 0.3;
        }
        .sanctuary-table {
          width: 100%;
          margin: 2rem 0;
          border-top: 1px solid rgba(212, 175, 55, 0.2);
          border-bottom: 1px solid rgba(212, 175, 55, 0.2);
        }
        .sanctuary-table th {
          padding: 1rem 0.5rem;
          font-family: 'Inter', sans-serif;
          text-transform: uppercase;
          letter-spacing: 0.2em;
          font-size: 0.7rem;
          color: #D4AF37;
          border-bottom: 1px solid rgba(212, 175, 55, 0.15);
        }
        .sanctuary-table td {
          padding: 1.25rem 0.5rem;
          font-family: 'Newsreader', serif;
          font-size: 1.1rem;
          color: #fdfaf0;
          border-bottom: 1px solid rgba(212, 175, 55, 0.08);
        }
        .valuation-block {
          margin-top: 3rem;
          background: #0a110a;
          padding: 2.5rem 1.5rem;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          border-top: 4px solid #D4AF37;
          border-bottom: 4px solid #D4AF37;
        }
        @media print {
          .sanctuary-bg, .no-print { display: none !important; }
          .firman-container { width: 100% !important; transform: none !important; margin: 0 !important; opacity: 1 !important; }
          .archival-plate { border: none !important; box-shadow: none !important; background: white !important; }
          .parchment-surface { background: white !important; padding: 20px !important; color: black !important; box-shadow: none !important; }
          .sanctuary-table td, .parchment-surface h2, .parchment-surface p, .parchment-surface span { color: black !important; }
          .valuation-block { background: #f8f6f0 !important; }
        }
      `}</style>

      <div className="sanctuary-bg" />

      <div className="no-print mb-6 relative z-20">
        <button
          type="button"
          onClick={() => navigate('/profile')}
          className="flex items-center gap-3 px-6 py-2 bg-white/5 border border-white/15 text-white/80 hover:text-white hover:border-[#D4AF37]/50 transition-all rounded-full text-[11px] uppercase tracking-[0.2em]"
        >
          <span>←</span> Return to Sanctuary
        </button>
      </div>

      <div className={`firman-container ${revealed ? 'revealed' : ''}`}>
        <div className="archival-plate">
          <div className="parchment-surface">
            <div className="imperial-border" />

            <div className="flex flex-col items-center mb-12">
              <img
                src="/images/Logo_new.webp"
                className="w-28 h-28 object-contain mb-4"
                alt="Heritage Brews Phoenix"
              />
              <h2 className="font-royal text-3xl md:text-4xl font-black tracking-[0.15em] mb-2 uppercase text-white">
                Heritage Brews
              </h2>
              <div className="flex items-center gap-3 mb-3">
                <div className="h-px w-8 bg-[#D4AF37]/40" />
                <span className="text-[#D4AF37] font-bold text-sm tracking-[0.3em] uppercase">
                  विरासत चाय
                </span>
                <div className="h-px w-8 bg-[#D4AF37]/40" />
              </div>
              <p className="font-royal text-base tracking-[0.5em] uppercase text-[#D4AF37]/80">
                Invoice
              </p>
            </div>

            <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-10 font-geometric uppercase text-[10px] tracking-widest text-[#D4AF37] border-b border-white/10 pb-6">
              <div className="text-left space-y-2">
                <p>
                  <span className="opacity-60">Archive Ref:</span>{' '}
                  <span className="text-white font-bold ml-1">{order.order_number}</span>
                </p>
                <p>
                  <span className="opacity-60">Date of Archive:</span>{' '}
                  <span className="text-white font-bold ml-1">
                    {order.created_at
                      ? new Date(order.created_at).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })
                      : 'N/A'}
                  </span>
                </p>
              </div>
              <div className="sm:text-right">
                <p className="opacity-60 mb-1">Authenticated For:</p>
                <p className="text-white text-sm font-black tracking-normal">
                  {(order.patron_name || 'PATRON').toUpperCase()}
                </p>
              </div>
            </div>

            <table className="sanctuary-table">
              <thead>
                <tr>
                  <th className="text-left w-16">S.No</th>
                  <th className="text-left font-black">Imperial Selection</th>
                  <th className="text-center">Measure</th>
                  <th className="text-right">Valuation</th>
                </tr>
              </thead>
              <tbody>
                {(order.items || []).map((item, idx) => (
                  <tr key={idx}>
                    <td className="text-white/50 font-geometric text-sm">
                      {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                    </td>
                    <td className="font-black text-white tracking-tight">
                      {(item.product_name || 'ITEM').toUpperCase()}
                    </td>
                    <td className="text-center text-white/75 italic">× {item.quantity}</td>
                    <td className="text-right font-bold text-white font-geometric text-lg">
                      ₹{(Number(item.product_price) * item.quantity).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex justify-end mt-8">
              <div className="w-64 space-y-3 font-geometric text-[10px] uppercase tracking-widest text-[#D4AF37]/70">
                <div className="flex justify-between border-b border-white/10 pb-1">
                  <span>Subtotal:</span>
                  <span className="text-white font-bold">₹{order.subtotal}</span>
                </div>
                {parseFloat(order.discount || 0) > 0 && (
                  <div className="flex justify-between border-b border-white/10 pb-1 text-[#D4AF37]">
                    <span className="font-bold">Lineage Rebate:</span>
                    <span className="font-bold">- ₹{order.discount}</span>
                  </div>
                )}
                <div className="flex justify-between border-b border-white/10 pb-1">
                  <span>Imperial Levy:</span>
                  <span className="text-white font-bold">
                    {Number(order.delivery_fee) === 0 ? 'COMPLIMENTARY' : `₹${order.delivery_fee}`}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-16 flex flex-col items-start pl-4 md:pl-8 text-left">
              <div className="mb-2 -rotate-12">
                <img
                  src="/images/royal_seal.webp"
                  className="w-36 h-36 object-contain drop-shadow-2xl"
                  alt="Royal Archive Seal"
                />
              </div>
              <div>
                <p className="font-signature text-5xl text-white leading-tight">Grand Sommelier</p>
                <div className="h-px bg-white/20 w-72 mb-2" />
                <p className="font-geometric text-[9px] tracking-[0.4em] uppercase text-white/50">
                  Heritage Brews Royal Council
                </p>
              </div>
            </div>

            <div className="valuation-block">
              <p className="font-geometric text-[10px] tracking-[0.5em] uppercase text-[#D4AF37] mb-2 font-black">
                Total Valuation Selection
              </p>
              <div className="flex items-center gap-3">
                <span className="font-royal text-5xl font-black text-[#D4AF37]">₹{order.total}</span>
                <span className="font-royal text-xl text-[#D4AF37]/80 font-bold">INR</span>
              </div>
            </div>

            <div className="mt-10 text-center border-t border-white/10 pt-8">
              <p className="font-geometric text-[9px] tracking-[0.3em] uppercase text-white/40">
                This document is an electronic representation of the Imperial Archive Entry.
              </p>
              <button
                type="button"
                onClick={() => window.print()}
                className="no-print mt-6 px-6 py-2.5 border border-[#D4AF37]/40 text-[#D4AF37] hover:bg-[#D4AF30] hover:text-black font-geometric text-[10px] uppercase tracking-widest transition-all"
              >
                Download Printed Archive
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
