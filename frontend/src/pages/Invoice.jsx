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
      setError(err.message || 'Invoice not found.');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    fetchOrderDetails();
  }, [fetchOrderDetails]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F2EB] flex items-center justify-center">
        <p className="text-xs uppercase tracking-[0.22em] text-[#1C1917]/55">
          Loading invoice...
        </p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-[#F5F2EB] text-[#1C1917] flex flex-col items-center justify-center gap-4 px-4">
        <p className="text-sm">{error || 'Invoice not found.'}</p>
        <button
          type="button"
          onClick={() => navigate('/profile')}
          className="px-6 py-2.5 border border-[#1C1917] text-[11px] uppercase tracking-[0.18em]"
        >
          Return to Profile
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F2EB] text-[#1C1917] font-body py-12 px-4 sm:px-8">
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body, .invoice-sheet { background: white !important; border-color: #d4d4d4 !important; }
        }
      `}</style>

      <div className="max-w-3xl mx-auto">
        <div className="no-print mb-6 flex justify-between items-center">
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="text-xs uppercase tracking-[0.18em] text-[#1C1917]/70 hover:text-[#1C1917]"
          >
            ← Back to Profile
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-6 py-2.5 bg-[#1C1917] text-[#F5F2EB] text-[11px] uppercase tracking-[0.18em]"
          >
            Print / Save PDF
          </button>
        </div>

        <div className="invoice-sheet border border-[#1C1917]/20 p-8 sm:p-14 space-y-10 bg-[#F5F2EB]">
          {/* Letterhead */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#1C1917]/15">
            <div>
              <h1 className="font-headline text-4xl font-normal">Heritage Brews</h1>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#1C1917]/50 mt-1">
                12 Old Haveli Row, Jaipur · Est. 1892
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#1C1917]/50">Tax Receipt</p>
              <p className="font-headline text-2xl mt-1">#{order.order_number}</p>
            </div>
          </div>

          {/* Meta */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
            <div className="space-y-1">
              <span className="uppercase tracking-[0.18em] text-[#1C1917]/45 block">Billed To</span>
              <p className="text-base font-medium text-[#1C1917]">{order.patron_name || 'Patron'}</p>
              <p className="text-[#1C1917]/65">{order.address}, {order.city} {order.pincode}</p>
            </div>
            <div className="sm:text-right space-y-1">
              <span className="uppercase tracking-[0.18em] text-[#1C1917]/45 block">Order Date</span>
              <p className="text-sm text-[#1C1917]">
                {order.created_at
                  ? new Date(order.created_at).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })
                  : 'N/A'}
              </p>
              <p className="uppercase tracking-[0.16em] text-[#1C1917]/60">
                Status: {order.status} · Payment: {order.payment_status}
              </p>
            </div>
          </div>

          {/* Items Table */}
          <table className="w-full text-left border-t border-b border-[#1C1917]/15 text-sm">
            <thead>
              <tr className="border-b border-[#1C1917]/12 text-[10px] uppercase tracking-[0.18em] text-[#1C1917]/55">
                <th className="py-3 font-medium">No.</th>
                <th className="py-3 font-medium">Selection</th>
                <th className="py-3 font-medium text-center">Qty</th>
                <th className="py-3 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C1917]/10">
              {(order.items || []).map((item, idx) => (
                <tr key={idx}>
                  <td className="py-4 text-xs text-[#1C1917]/50 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </td>
                  <td className="py-4 font-headline text-lg">{item.product_name || 'Item'}</td>
                  <td className="py-4 text-center tabular-nums">× {item.quantity}</td>
                  <td className="py-4 text-right tabular-nums">
                    ₹{(Number(item.product_price) * item.quantity).toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-full sm:w-72 space-y-2.5 text-xs uppercase tracking-[0.14em]">
              <div className="flex justify-between text-[#1C1917]/65">
                <span>Subtotal</span>
                <span className="tabular-nums text-[#1C1917]">₹{order.subtotal}</span>
              </div>
              {parseFloat(order.discount || 0) > 0 && (
                <div className="flex justify-between text-[#1C1917]/80">
                  <span>Discount / Rebate</span>
                  <span className="tabular-nums">−₹{order.discount}</span>
                </div>
              )}
              <div className="flex justify-between text-[#1C1917]/65 pb-3 border-b border-[#1C1917]/12">
                <span>Delivery</span>
                <span className="tabular-nums text-[#1C1917]">
                  {Number(order.delivery_fee) === 0 ? 'Complimentary' : `₹${order.delivery_fee}`}
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-2 text-sm font-medium">
                <span>Total Paid / Due</span>
                <span className="font-headline text-3xl tabular-nums">₹{order.total} INR</span>
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-[#1C1917]/12 text-center text-[11px] text-[#1C1917]/50">
            Official electronic receipt issued by Heritage Brews Archives.
          </div>
        </div>
      </div>
    </div>
  );
}
