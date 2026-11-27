import React, { useState, useEffect } from 'react';
import { useCart } from '../context/CartContext';
import api from '../api';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { resolveImageSrc } from '../utils/image';

export default function Checkout() {
  const { items, totalPrice, rawTotal, savings, discountRate, clearCart, removeItem, updateQty } =
    useCart();
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading, refreshProfile } = useAuth();
  const activeMembership = user?.profile?.active_membership;

  const hasGiftsOrMembership = items.some(
    (item) => item.type === 'hamper' || item.type === 'curation' || item.type === 'membership' || item.occasion
  );

  const [formData, setFormData] = useState({
    patron_name: '',
    phone: '',
    address: '',
    city: '',
    pincode: '',
    special_instructions: '',
    payment_method: 'upi',
  });

  useEffect(() => {
    if (!user) return;
    const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ').trim();
    setFormData((prev) => ({
      ...prev,
      patron_name: prev.patron_name || fullName || user.username || '',
      phone: prev.phone || user.profile?.phone || '',
      address: prev.address || user.profile?.default_address || '',
      city: prev.city || user.profile?.default_city || '',
      pincode: prev.pincode || user.profile?.default_pincode || '',
    }));
  }, [user]);

  const [status, setStatus] = useState({ loading: false, error: null });
  const [useTokens, setUseTokens] = useState(false);
  const [pendingPayment, setPendingPayment] = useState(null);
  const [successData, setSuccessData] = useState({
    show: false,
    orderNumber: '',
    waLink: '',
    potentialTokens: 0,
  });

  const hasMembershipItem = items.some((i) => i.type === 'membership');
  const availableTokens = Math.floor((user?.tokens || 0) / 100) * 100;
  const maxTokenDiscount = Math.floor(totalPrice / 50) * 50;
  const maxUsableTokens = Math.min(availableTokens, Math.floor(maxTokenDiscount / 50) * 100);
  const tokenDiscount = useTokens ? (maxUsableTokens / 100) * 50 : 0;
  const netPayableBeforeDelivery = Math.max(0, totalPrice - tokenDiscount);
  const effectiveDeliveryFee = items.length > 0 && !hasGiftsOrMembership && netPayableBeforeDelivery < 600 ? 50 : 0;
  const payableTotal = Math.round((netPayableBeforeDelivery + effectiveDeliveryFee) * 100) / 100;

  useEffect(() => {
    if (hasMembershipItem && formData.payment_method === 'cod') {
      setFormData((prev) => ({ ...prev, payment_method: 'upi' }));
    }
  }, [hasMembershipItem, formData.payment_method]);

  useEffect(() => {
    if (useTokens && maxUsableTokens < 100) {
      setUseTokens(false);
    }
  }, [useTokens, maxUsableTokens]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const buildOrderReceiptSuccess = (orderRes, snapshotItems) => {
    const waNumber = formData.phone.replace(/\D/g, '');
    const orderDetails = snapshotItems
      .map((i) => `• ${i.name} (x${i.qty}) - ₹${(i.price * i.qty).toLocaleString('en-IN')}`)
      .join('\n');
    const serverSub = Number(orderRes.subtotal ?? rawTotal);
    const serverDisc = Number(orderRes.discount ?? savings + tokenDiscount);
    const serverDeliv = Number(orderRes.delivery_fee ?? effectiveDeliveryFee);
    const serverTotal = Number(orderRes.total ?? payableTotal);

    const waRawText = [
      '*🏰 HERITAGE BREWS — THE ROYAL RECEIPT*',
      '',
      `*Order Number:* ${orderRes.order_number}`,
      `*Patron:* ${formData.patron_name}`,
      '',
      '*Selection:*',
      orderDetails,
      '',
      `*Subtotal:* ₹${serverSub}`,
      ...(serverDisc > 0 ? [`*Discount & Rebate:* -₹${serverDisc}`] : []),
      `*Delivery Fee:* ${serverDeliv === 0 ? 'Complimentary' : `₹${serverDeliv}`}`,
      `*Total Investment:* ₹${serverTotal}`,
      '',
      `*Delivery Sanctuary:* ${formData.address}, ${formData.city}`,
      '',
      '_Your brew has been etched into our history. Prepare for excellence._',
    ].join('\n');

    const waTarget =
      waNumber.length === 10
        ? `91${waNumber}`
        : waNumber.length === 11 && waNumber.startsWith('0')
          ? `91${waNumber.slice(1)}`
          : waNumber;

    const waLink = `https://wa.me/${waTarget}?text=${encodeURIComponent(waRawText)}`;

    setSuccessData({
      show: true,
      orderNumber: orderRes.order_number,
      waLink,
      potentialTokens: Math.floor(serverTotal / 100),
    });
    clearCart();
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (items.length === 0) {
      setStatus({ loading: false, error: 'Your selection is empty.' });
      return;
    }
    if (authLoading) return;

    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/checkout' } } });
      return;
    }

    setStatus({ loading: true, error: null });

    let createdOrder = null;
    try {
      const snapshotItems = [...items];
      const orderData = {
        ...formData,
        tokens_to_redeem: useTokens ? maxUsableTokens : 0,
        items: snapshotItems.map((item) => ({
          item_type: item.type || 'product',
          product: item.id,
          slug: item.slug || undefined,
          name: item.name,
          quantity: item.type === 'membership' ? 1 : item.qty,
          spice_levels: item.spice_levels || undefined,
        })),
      };

      createdOrder = await api.post('orders/', orderData);
      clearCart();
      if (refreshProfile) {
        await refreshProfile();
      }

      if (formData.payment_method === 'cod' || createdOrder.payment_status === 'paid') {
        setStatus({ loading: false, error: null });
        buildOrderReceiptSuccess(createdOrder, snapshotItems);
        return;
      }

      const initRes = await api.post('orders/payments/initiate/', {
        order_number: createdOrder.order_number,
      });
      setStatus({ loading: false, error: null });
      setPendingPayment({
        orderRes: createdOrder,
        snapshotItems,
        paymentId: initRes.payment_id,
        amount: initRes.amount,
        method: formData.payment_method,
        verifying: false,
      });
    } catch (err) {
      console.error('Order failed:', err);
      setStatus({
        loading: false,
        error: createdOrder
          ? `Order #${createdOrder.order_number} was created, but payment session failed to open. Please complete payment from your Profile.`
          : err.message || 'The ledger rejected the entry. Please check your details.',
      });
    }
  };

  const handleCompletePayment = async () => {
    if (!pendingPayment || pendingPayment.verifying) return;
    setPendingPayment((prev) => ({ ...prev, verifying: true, error: null }));
    setStatus({ loading: false, error: null });
    try {
      await api.post('orders/payments/verify/', {
        order_number: pendingPayment.orderRes.order_number,
        payment_id: pendingPayment.paymentId,
      });
      if (refreshProfile) {
        await refreshProfile();
      }
      const { orderRes, snapshotItems } = pendingPayment;
      setPendingPayment(null);
      buildOrderReceiptSuccess(orderRes, snapshotItems);
    } catch (err) {
      setPendingPayment((prev) => ({
        ...prev,
        verifying: false,
        error: err.message || 'Payment verification failed.',
      }));
    }
  };

  return (
    <div className="bg-[#120e0a] min-h-screen relative font-serif text-[#e5e2d8]">
      <style>{`
        .gold-glow { text-shadow: 0 0 30px rgba(244,196,48,0.35); }
        .shimmer-btn {
          background: linear-gradient(90deg, #F4C430 0%, #e5b800 35%, #fff8dc 50%, #e5b800 65%, #F4C430 100%);
        }
      `}</style>

      <div className="absolute inset-0 pointer-events-none indian-pattern-bg z-0" />

      <div className="max-w-screen-2xl mx-auto px-8 py-28 relative z-10">
        <div className="mb-14 text-center">
          <span className="text-[#F4C430] font-label text-sm tracking-[0.4em] uppercase mb-4 block font-bold">
            Finalizing Your Curation
          </span>
          <h1 className="font-headline text-5xl md:text-7xl font-bold text-[#e5e2d8] tracking-tighter mb-4 gold-glow">
            The Checkout Ledger
          </h1>
          <div className="w-32 h-[2px] bg-[#F4C430]/40 mx-auto mt-6" />
        </div>

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-16">
          <div className="lg:col-span-7 space-y-14">
            <section>
              <div className="flex items-center space-x-4 mb-8">
                <div className="w-12 h-12 border border-[#F4C430]/30 flex items-center justify-center bg-[#F4C430]/5">
                  <span className="material-symbols-outlined text-2xl text-[#F4C430]">local_shipping</span>
                </div>
                <h2 className="font-headline text-3xl font-bold text-[#e5e2d8]">Delivery Sanctuary</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-8 bg-[#1c1511] p-8 md:p-10 border border-[#F4C430]/10 shadow-2xl relative">
                <div className="space-y-1">
                  <label className="font-headline text-lg text-[#F4C430]">Patron Name</label>
                  <input
                    name="patron_name"
                    required
                    value={formData.patron_name}
                    onChange={handleChange}
                    className="w-full bg-transparent border-b border-[#F4C430]/20 focus:border-[#F4C430] py-3 text-[#e5e2d8] outline-none"
                    placeholder="Vikramaditya Singh"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-headline text-lg text-[#F4C430]">Contact Number</label>
                  <input
                    name="phone"
                    type="tel"
                    maxLength={15}
                    required
                    value={formData.phone}
                    onChange={handleChange}
                    className="w-full bg-transparent border-b border-[#F4C430]/20 focus:border-[#F4C430] py-3 text-[#e5e2d8] outline-none"
                    placeholder="+91 98765 43210"
                  />
                </div>
                <div className="md:col-span-2 space-y-1">
                  <label className="font-headline text-lg text-[#F4C430]">Residence Address</label>
                  <input
                    name="address"
                    required
                    value={formData.address}
                    onChange={handleChange}
                    className="w-full bg-transparent border-b border-[#F4C430]/20 focus:border-[#F4C430] py-3 text-[#e5e2d8] outline-none"
                    placeholder="Villa No., Street, Landmark"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-headline text-lg text-[#F4C430]">City / Town</label>
                  <input
                    name="city"
                    required
                    value={formData.city}
                    onChange={handleChange}
                    className="w-full bg-transparent border-b border-[#F4C430]/20 focus:border-[#F4C430] py-3 text-[#e5e2d8] outline-none"
                    placeholder="Jaipur"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-headline text-lg text-[#F4C430]">Pincode</label>
                  <input
                    name="pincode"
                    required
                    value={formData.pincode}
                    onChange={handleChange}
                    className="w-full bg-transparent border-b border-[#F4C430]/20 focus:border-[#F4C430] py-3 text-[#e5e2d8] outline-none"
                    placeholder="302001"
                  />
                </div>
                <div className="md:col-span-2 space-y-1">
                  <label className="font-headline text-lg text-[#F4C430]">
                    Special Instructions (Optional)
                  </label>
                  <textarea
                    name="special_instructions"
                    value={formData.special_instructions}
                    onChange={handleChange}
                    className="w-full bg-transparent border-b border-[#F4C430]/20 focus:border-[#F4C430] py-3 text-[#e5e2d8] outline-none resize-none h-24"
                    placeholder="Special delivery notes or gate codes..."
                  />
                </div>
              </div>
            </section>

            <section>
              <div className="flex items-center space-x-4 mb-8">
                <div className="w-12 h-12 border border-[#F4C430]/30 flex items-center justify-center bg-[#F4C430]/5">
                  <span className="material-symbols-outlined text-2xl text-[#F4C430]">payments</span>
                </div>
                <h2 className="font-headline text-3xl font-bold text-[#e5e2d8]">Method of Exchange</h2>
              </div>
              <div className="space-y-4">
                {['upi', 'card', 'bank', 'cod'].map((method) => {
                  const disabled = method === 'cod' && hasMembershipItem;
                  return (
                    <label
                      key={method}
                      className={`flex items-center p-6 bg-[#1c1511] border-l-4 ${
                        formData.payment_method === method ? 'border-[#F4C430]' : 'border-[#F4C430]/30'
                      } ${disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer hover:bg-[#2a201b]'} transition-all border border-[#F4C430]/10`}
                    >
                      <input
                        type="radio"
                        name="payment_method"
                        value={method}
                        disabled={disabled}
                        checked={formData.payment_method === method}
                        onChange={handleChange}
                        className="mr-6 accent-[#F4C430]"
                      />
                      <div className="flex-grow">
                        <span className="font-headline text-xl font-bold block text-[#e5e2d8] uppercase">
                          {method === 'cod'
                            ? 'Cash on Arrival'
                            : method === 'bank'
                            ? 'Traditional Banking'
                            : `${method} Vault`}
                        </span>
                        <span className="text-sm text-[#c4b5a2]">
                          {disabled
                            ? 'Digital payment required for Lineage Memberships'
                            : method === 'upi'
                            ? 'PhonePe, Google Pay, Paytm'
                            : 'Secure Transaction'}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </section>
          </div>

          <aside className="lg:col-span-5">
            <div className="bg-[#1c1511] p-8 md:p-10 border border-[#F4C430]/20 shadow-2xl sticky top-24">
              <h2 className="font-headline text-3xl font-bold text-[#F4C430] mb-8 border-b border-[#F4C430]/20 pb-4">
                The Selection
              </h2>

              {items.length === 0 ? (
                <p className="text-[#c4b5a2] italic py-8 text-center">Your basket is currently empty.</p>
              ) : (
                <div className="space-y-6 mb-10">
                  {items.map((item) => {
                    const key = item.cartKey || item.id;
                    return (
                      <div key={key} className="flex justify-between items-start gap-4">
                        <div className="flex space-x-4">
                          <div className="w-16 h-16 bg-[#2a201b] overflow-hidden border border-[#F4C430]/10 flex-shrink-0">
                            <img
                              className="w-full h-full object-cover"
                              src={resolveImageSrc(item.image)}
                              alt={item.name}
                              loading="lazy"
                              decoding="async"
                            />
                          </div>
                          <div>
                            <h3 className="font-headline text-lg font-bold text-[#e5e2d8]">{item.name}</h3>
                            <div className="flex items-center space-x-3 mt-2">
                              <button
                                type="button"
                                aria-label={`Decrease quantity for ${item.name}`}
                                onClick={() => updateQty(key, item.qty - 1)}
                                className="w-5 h-5 rounded-full border border-[#F4C430]/30 text-[#F4C430] hover:bg-[#F4C430]/10 flex items-center justify-center"
                              >
                                <span className="material-symbols-outlined text-[12px]">remove</span>
                              </button>
                              <span className="text-xs text-[#e5e2d8] font-bold w-4 text-center">
                                {item.qty}
                              </span>
                              {item.type !== 'membership' && (
                                <button
                                  type="button"
                                  aria-label={`Increase quantity for ${item.name}`}
                                  onClick={() => updateQty(key, item.qty + 1)}
                                  className="w-5 h-5 rounded-full border border-[#F4C430]/30 text-[#F4C430] hover:bg-[#F4C430]/10 flex items-center justify-center"
                                >
                                  <span className="material-symbols-outlined text-[12px]">add</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col items-end">
                          {discountRate > 0 && item.type !== 'membership' ? (
                            <div className="flex flex-col items-end">
                              <span className="text-[#dcd4c3]/40 line-through text-xs font-serif italic mb-1">
                                ₹{(item.price * item.qty).toLocaleString('en-IN')}
                              </span>
                              <span className="font-headline text-lg font-bold text-[#F4C430]">
                                ₹{(item.price * (1 - discountRate) * item.qty).toLocaleString('en-IN')}
                              </span>
                            </div>
                          ) : (
                            <span className="font-headline text-lg font-bold text-[#F4C430]">
                              ₹{(item.price * item.qty).toLocaleString('en-IN')}
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => removeItem(key)}
                            className="text-red-400 hover:text-red-300 text-[10px] mt-2 uppercase tracking-[0.2em] flex items-center gap-1"
                          >
                            <span className="material-symbols-outlined text-[14px]">delete</span> Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="border-t border-[#F4C430]/20 pt-8 space-y-4">
                <div className="flex justify-between text-[#c4b5a2] uppercase tracking-widest text-xs font-bold">
                  <span>Archival Value</span>
                  <span className="font-mono">₹{rawTotal.toLocaleString('en-IN')}</span>
                </div>

                {savings > 0 && (
                  <div className="flex justify-between text-[#F4C430] font-black items-center py-2 bg-[#F4C430]/5 px-4 border-l-2 border-[#F4C430]">
                    <div className="flex flex-col">
                      <span className="text-[10px] tracking-widest uppercase mb-1">Elite Lineage Rebate</span>
                      <span className="text-[9px] opacity-80 italic tracking-widest">
                        LOYALTY STATUS: {activeMembership?.title || 'PREMIUM'} (
                        {Math.round(discountRate * 100)}%)
                      </span>
                    </div>
                    <span className="text-xl font-headline">- ₹{savings.toLocaleString('en-IN')}</span>
                  </div>
                )}

                {isAuthenticated && maxUsableTokens >= 100 && items.length > 0 && (
                  <label className="flex items-center justify-between gap-3 py-3 px-4 bg-[#120e0a] border border-[#F4C430]/20 cursor-pointer">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={useTokens}
                        onChange={(e) => setUseTokens(e.target.checked)}
                        className="accent-[#F4C430]"
                      />
                      <div>
                        <span className="text-xs uppercase tracking-widest text-[#F4C430] font-bold block">
                          Redeem {maxUsableTokens} Tea Tokens
                        </span>
                        <span className="text-[11px] text-[#c4b5a2]">
                          Instant ₹{((maxUsableTokens / 100) * 50).toLocaleString('en-IN')} treasury credit
                        </span>
                      </div>
                    </div>
                    {useTokens && (
                      <span className="font-headline text-lg text-[#F4C430]">
                        -₹{tokenDiscount.toLocaleString('en-IN')}
                      </span>
                    )}
                  </label>
                )}

                <div className="flex justify-between text-[#c4b5a2] mt-4 uppercase tracking-widest text-[11px] font-bold">
                  <span>Logistics &amp; Delivery</span>
                  <span className={effectiveDeliveryFee === 0 ? 'text-[#F4C430] font-black tracking-[0.2em] text-[10px]' : 'font-mono'}>
                    {effectiveDeliveryFee === 0 ? 'COMPLIMENTARY' : `₹${effectiveDeliveryFee}`}
                  </span>
                </div>

                {items.length > 0 && !hasGiftsOrMembership && netPayableBeforeDelivery < 600 && (
                  <p className="text-[11px] text-[#F4C430]/80 italic">
                    Add ₹{Math.ceil(600 - netPayableBeforeDelivery)} more for complimentary delivery.
                  </p>
                )}

                <div className="flex justify-between items-baseline pt-6 border-t border-[#F4C430]/30 mt-6">
                  <span className="font-headline text-2xl md:text-3xl font-bold text-[#e5e2d8]">
                    Total Investment
                  </span>
                  <span className="font-headline text-4xl md:text-5xl font-bold text-[#F4C430] gold-glow">
                    ₹{payableTotal.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={status.loading || items.length === 0}
                className="w-full mt-8 shimmer-btn text-[#120e0a] py-5 px-8 font-headline text-xl font-bold tracking-widest uppercase hover:shadow-[0_0_30px_rgba(244,196,48,0.4)] transition-all disabled:opacity-50"
              >
                {status.loading ? 'Recording...' : 'Place Your Order'}
              </button>

              {!isAuthenticated && !authLoading && (
                <p className="text-[#F4C430] text-center text-[10px] mt-4 uppercase tracking-widest font-bold bg-[#F4C430]/5 p-2 border border-[#F4C430]/10">
                  Sign in required to finalize curation
                </p>
              )}

              {status.error && (
                <p className="text-red-400 text-center text-xs mt-4 italic">{status.error}</p>
              )}
            </div>
          </aside>
        </form>
      </div>

      {pendingPayment && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center p-6 bg-[#0d0a08]/95 backdrop-blur-md">
          <div className="relative w-full max-w-md bg-[#1c1511] border-2 border-[#F4C430]/40 p-8 text-center shadow-2xl space-y-6">
            <span className="material-symbols-outlined text-5xl text-[#F4C430]">verified_user</span>
            <div>
              <p className="text-[10px] uppercase tracking-[0.35em] text-[#F4C430]/70 font-bold mb-2">
                {pendingPayment.method.toUpperCase()} Secure Settlement
              </p>
              <h2 className="font-headline text-3xl text-white font-bold">Authorize Exchange</h2>
              <p className="text-sm text-[#c4b5a2] mt-2">
                Order #{pendingPayment.orderRes.order_number}
              </p>
            </div>
            <div className="bg-black/40 border border-[#F4C430]/15 p-5">
              <span className="text-[10px] uppercase tracking-widest text-[#c4b5a2] block mb-1">
                Amount Payable
              </span>
              <span className="font-headline text-4xl text-[#F4C430] font-bold">
                ₹{Number(pendingPayment.amount).toLocaleString('en-IN')}
              </span>
              <span className="block text-[10px] font-mono text-[#c4b5a2]/60 mt-2">
                Ref: {pendingPayment.paymentId}
              </span>
            </div>
            {pendingPayment.error && (
              <p className="text-red-400 text-xs bg-red-950/40 border border-red-500/30 p-3">
                {pendingPayment.error}
              </p>
            )}
            <div className="space-y-3">
              <button
                type="button"
                disabled={pendingPayment.verifying}
                onClick={handleCompletePayment}
                className="w-full py-4 bg-[#F4C430] text-[#120e0a] font-bold uppercase tracking-[0.25em] text-xs hover:bg-white transition-colors disabled:opacity-50"
              >
                {pendingPayment.verifying ? 'Verifying...' : 'Authorize & Complete Payment'}
              </button>
              <button
                type="button"
                disabled={pendingPayment.verifying}
                onClick={() => {
                  setPendingPayment(null);
                  navigate('/profile');
                }}
                className="w-full py-3 border border-white/15 text-xs uppercase tracking-widest text-[#c4b5a2] hover:text-white"
              >
                Pay Later in Profile
              </button>
            </div>
          </div>
        </div>
      )}

      <SuccessModal
        isOpen={successData.show}
        orderNumber={successData.orderNumber}
        waLink={successData.waLink}
        potentialTokens={successData.potentialTokens}
        onClose={() => navigate('/profile')}
      />
    </div>
  );
}

function SuccessModal({ isOpen, orderNumber, waLink, potentialTokens, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center p-6 bg-[#0d0a08]/95 backdrop-blur-md">
      <div className="relative w-full max-w-2xl bg-[#1c1511] border-2 border-[#F4C430]/30 p-10 md:p-12 text-center shadow-2xl">
        <div className="w-20 h-20 mx-auto mb-8 rounded-full border-2 border-[#F4C430] flex items-center justify-center bg-[#1c1511]">
          <span className="material-symbols-outlined text-4xl text-[#F4C430]">history_edu</span>
        </div>

        <h2 className="font-headline text-4xl md:text-5xl text-white uppercase tracking-tighter mb-4">
          Etched in History
        </h2>
        <p className="font-serif text-[#dcd4c3] text-xl italic opacity-80 mb-8">
          &quot;Your curation has been formally recorded in the Heritage Ledger.&quot;
        </p>

        <div className="bg-black/40 border border-[#F4C430]/10 p-6 mb-6">
          <p className="font-label text-xs text-[#F4C430]/60 uppercase tracking-[0.4em] mb-2 font-black">
            Archive Entry No.
          </p>
          <p className="font-mono text-3xl text-white font-bold tracking-widest">{orderNumber}</p>
        </div>

        <div className="mb-8 p-4 border-l-4 border-[#F4C430] bg-[#F4C430]/5 text-left">
          <p className="font-label text-[10px] uppercase tracking-[0.2em] text-[#F4C430] font-bold mb-1">
            Potential Rewards
          </p>
          <p className="font-archive text-sm text-[#dcd4c3]">
            You will earn <span className="text-white font-bold">💎 {potentialTokens} Tea Tokens</span>{' '}
            upon successful delivery of this curation.
          </p>
        </div>

        <div className="space-y-4">
          <a
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-4 w-full py-5 bg-[#F4C430] text-[#120e0a] font-label uppercase text-sm tracking-[0.4em] font-black hover:bg-white transition-all"
          >
            <span className="material-symbols-outlined text-lg">description</span>
            View WhatsApp Receipt
          </a>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-4 border border-[#F4C430]/20 text-[#F4C430]/80 font-label uppercase text-xs tracking-[0.3em] hover:bg-white/5 transition-all"
          >
            View Royal Ledger
          </button>
        </div>
      </div>
    </div>
  );
}
