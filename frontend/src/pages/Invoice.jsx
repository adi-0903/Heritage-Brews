import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';

export default function Invoice() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-xs uppercase tracking-[0.22em] text-[#D5A044]/70">
          Opening archival invoice...
        </p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen text-[#F3E6D2] flex flex-col items-center justify-center gap-4 px-4">
        <p className="text-sm">{error || 'Archive Not Found.'}</p>
        <button
          type="button"
          onClick={() => navigate('/profile')}
          className="px-6 py-2.5 border border-[#D5A044]/50 text-[#D5A044] text-[11px] uppercase tracking-[0.18em]"
        >
          Return to Profile
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-[#F3E6D2] font-body py-12 px-4 sm:px-8">
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body, .invoice-sheet {
            background: white !important;
            background-image: none !important;
            color: #180407 !important;
            border-color: #c8bfa8 !important;
            outline: none !important;
            box-shadow: none !important;
          }
          .invoice-sheet * { color: #180407 !important; border-color: #d6cfc0 !important; }
        }
      `}</style>

      <div className="max-w-3xl mx-auto">
        <div className="no-print mb-6 flex justify-between items-center">
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="text-xs uppercase tracking-[0.18em] text-[#F3E6D2]/70 hover:text-[#D5A044]"
          >
            ← Return to Ledger
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-6 py-2.5 hb-btn-gold text-[11px] uppercase tracking-[0.18em] font-semibold"
          >
            Print / Save Archive
          </button>
        </div>

        <div className="invoice-sheet hb-frame p-8 sm:p-14 space-y-10">
          {/* Letterhead */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#D5A044]/20">
            <div className="flex items-center gap-4">
              <img
                src="/images/Logo_new.webp"
                className="w-12 h-12 object-contain"
                alt="Heritage Brews Crest"
              />
              <div>
                <h1 className="font-headline text-4xl font-normal text-[#D5A044]">Heritage Brews</h1>
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#F3E6D2]/55 mt-1">
                  विरासत चाय · 12 Old Haveli Row, Jaipur
                </p>
              </div>
            </div>
            <div className="sm:text-right">
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#D5A044]/65">Archive Invoice</p>
              <p className="font-headline text-2xl mt-1 text-[#F3E6D2]">#{order.order_number}</p>
            </div>
          </div>

          {/* Meta */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
            <div className="space-y-1">
              <span className="uppercase tracking-[0.18em] text-[#D5A044]/65 block">Billed To</span>
              <p className="text-base font-medium text-[#F3E6D2]">{order.patron_name || 'Patron'}</p>
              <p className="text-[#F3E6D2]/70">{order.address}, {order.city} {order.pincode}</p>
            </div>
            <div className="sm:text-right space-y-1">
              <span className="uppercase tracking-[0.18em] text-[#D5A044]/65 block">Date Recorded</span>
              <p className="text-sm text-[#F3E6D2]">
                {order.created_at
                  ? new Date(order.created_at).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })
                  : 'N/A'}
              </p>
              <p className="uppercase tracking-[0.16em] text-[#D5A044]/80">
                Status: {order.status} · Payment: {order.payment_status}
              </p>
            </div>
          </div>

          {/* Items Table */}
          <table className="w-full text-left border-t border-b border-[#D5A044]/20 text-sm">
            <thead>
              <tr className="border-b border-[#D5A044]/16 text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/75">
                <th className="py-3 font-medium">No.</th>
                <th className="py-3 font-medium">Selection</th>
                <th className="py-3 font-medium text-center">Qty</th>
                <th className="py-3 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5A044]/14">
              {(order.items || []).map((item, idx) => (
                <tr key={idx}>
                  <td className="py-4 text-xs text-[#D5A044]/65 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </td>
                  <td className="py-4 font-headline text-lg text-[#F3E6D2]">{item.product_name || 'Item'}</td>
                  <td className="py-4 text-center tabular-nums">× {item.quantity}</td>
                  <td className="py-4 text-right tabular-nums text-[#D5A044]">
                    ₹{(Number(item.product_price) * item.quantity).toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Seal & Totals */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-8">
            <div className="flex items-center gap-4">
              <img
                src="/images/royal_seal.webp"
                className="w-20 h-20 object-contain opacity-90"
                alt="Royal Archive Seal"
              />
              <div>
                <p className="font-headline italic text-2xl text-[#D5A044]">Grand Sommelier</p>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#F3E6D2]/55">
                  Heritage Brews Council
                </p>
              </div>
            </div>

            <div className="w-full sm:w-72 space-y-2.5 text-xs uppercase tracking-[0.14em]">
              <div className="flex justify-between text-[#F3E6D2]/70">
                <span>Subtotal</span>
                <span className="tabular-nums text-[#F3E6D2]">₹{order.subtotal}</span>
              </div>
              {parseFloat(order.discount || 0) > 0 && (
                <div className="flex justify-between text-[#D5A044]">
                  <span>Lineage Rebate</span>
                  <span className="tabular-nums">−₹{order.discount}</span>
                </div>
              )}
              <div className="flex justify-between text-[#F3E6D2]/70 pb-3 border-b border-[#D5A044]/16">
                <span>Delivery</span>
                <span className="tabular-nums text-[#F3E6D2]">
                  {Number(order.delivery_fee) === 0 ? 'Complimentary' : `₹${order.delivery_fee}`}
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-2 text-sm font-medium">
                <span className="text-[#F3E6D2]">Total Valuation</span>
                <span className="font-headline text-3xl text-[#D5A044] tabular-nums">₹{order.total} INR</span>
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-[#D5A044]/16 text-center text-[11px] text-[#F3E6D2]/50">
            Official electronic representation issued by Heritage Brews Archives.
          </div>
        </div>
      </div>
    </div>
  );
}
