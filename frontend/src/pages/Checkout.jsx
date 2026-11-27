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
      '*HERITAGE BREWS — ORDER RECEIPT*',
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
      `*Total:* ₹${serverTotal}`,
      '',
      `*Delivery Address:* ${formData.address}, ${formData.city}`,
      '',
      '_Thank you for choosing Heritage Brews._',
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
      setStatus({ loading: false, error: 'Your bag is empty.' });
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
          ? `Order #${createdOrder.order_number} was created, but the payment session failed to open. Please complete payment from your Profile.`
          : err.message || 'Unable to place order. Please review your details.',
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
    <div className="bg-[#F5F2EB] text-[#1C1917] font-body min-h-screen pt-32 pb-28">
      <div className="max-w-screen-xl mx-auto px-6 sm:px-10">
        <header className="pb-12 border-b border-[#1C1917]/15 mb-12">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#1C1917]/50 mb-3">
            Order Settlement
          </p>
          <h1 className="font-headline text-5xl sm:text-6xl font-normal tracking-tight">
            Checkout
          </h1>
        </header>

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left: Shipping & Payment */}
          <div className="lg:col-span-7 space-y-12">
            <section className="space-y-6">
              <h2 className="font-headline text-3xl font-normal border-b border-[#1C1917]/12 pb-3">
                Delivery Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="text-[11px] uppercase tracking-[0.18em] text-[#1C1917]/55 block mb-2">
                    Full Name
                  </label>
                  <input
                    name="patron_name"
                    required
                    value={formData.patron_name}
                    onChange={handleChange}
                    className="w-full bg-transparent border-b border-[#1C1917]/25 focus:border-[#1C1917] py-2.5 text-sm outline-none focus:ring-0"
                    placeholder="Vikramaditya Singh"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-[0.18em] text-[#1C1917]/55 block mb-2">
                    Phone Number
                  </label>
                  <input
                    name="phone"
                    type="tel"
                    maxLength={15}
                    required
                    value={formData.phone}
                    onChange={handleChange}
                    className="w-full bg-transparent border-b border-[#1C1917]/25 focus:border-[#1C1917] py-2.5 text-sm outline-none focus:ring-0 tabular-nums"
                    placeholder="+91 98765 43210"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] uppercase tracking-[0.18em] text-[#1C1917]/55 block mb-2">
                    Street Address
                  </label>
                  <input
                    name="address"
                    required
                    value={formData.address}
                    onChange={handleChange}
                    className="w-full bg-transparent border-b border-[#1C1917]/25 focus:border-[#1C1917] py-2.5 text-sm outline-none focus:ring-0"
                    placeholder="House No., Street, Landmark"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-[0.18em] text-[#1C1917]/55 block mb-2">
                    City
                  </label>
                  <input
                    name="city"
                    required
                    value={formData.city}
                    onChange={handleChange}
                    className="w-full bg-transparent border-b border-[#1C1917]/25 focus:border-[#1C1917] py-2.5 text-sm outline-none focus:ring-0"
                    placeholder="Jaipur"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-[0.18em] text-[#1C1917]/55 block mb-2">
                    Pincode
                  </label>
                  <input
                    name="pincode"
                    required
                    value={formData.pincode}
                    onChange={handleChange}
                    className="w-full bg-transparent border-b border-[#1C1917]/25 focus:border-[#1C1917] py-2.5 text-sm outline-none focus:ring-0 tabular-nums"
                    placeholder="302001"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] uppercase tracking-[0.18em] text-[#1C1917]/55 block mb-2">
                    Delivery Notes (Optional)
                  </label>
                  <textarea
                    name="special_instructions"
                    value={formData.special_instructions}
                    onChange={handleChange}
                    className="w-full bg-transparent border border-[#1C1917]/20 focus:border-[#1C1917] p-3 text-sm outline-none focus:ring-0 resize-none h-20"
                    placeholder="Gate instructions or gift message..."
                  />
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="font-headline text-3xl font-normal border-b border-[#1C1917]/12 pb-3">
                Payment Method
              </h2>
              <div className="divide-y divide-[#1C1917]/12 border border-[#1C1917]/15">
                {['upi', 'card', 'bank', 'cod'].map((method) => {
                  const disabled = method === 'cod' && hasMembershipItem;
                  const active = formData.payment_method === method;
                  return (
                    <label
                      key={method}
                      className={`flex items-center p-5 transition-colors ${
                        active ? 'bg-[#1C1917]/[0.04]' : ''
                      } ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer hover:bg-[#1C1917]/[0.02]'}`}
                    >
                      <input
                        type="radio"
                        name="payment_method"
                        value={method}
                        disabled={disabled}
                        checked={active}
                        onChange={handleChange}
                        className="mr-4 accent-[#1C1917]"
                      />
                      <div>
                        <span className="text-sm font-medium uppercase tracking-[0.14em] block">
                          {method === 'cod'
                            ? 'Cash on Delivery'
                            : method === 'bank'
                              ? 'Net Banking'
                              : `${method.toUpperCase()}`}
                        </span>
                        <span className="text-xs text-[#1C1917]/60">
                          {disabled
                            ? 'Digital settlement required for memberships'
                            : method === 'upi'
                              ? 'PhonePe, Google Pay, Paytm'
                              : 'Encrypted settlement'}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right: Summary */}
          <aside className="lg:col-span-5 border border-[#1C1917]/20 p-7 sm:p-8 lg:sticky lg:top-28 space-y-6">
            <h2 className="font-headline text-3xl font-normal border-b border-[#1C1917]/12 pb-3">
              Order Summary
            </h2>

            {items.length === 0 ? (
              <p className="text-sm text-[#1C1917]/55 py-6">Your bag is currently empty.</p>
            ) : (
              <div className="divide-y divide-[#1C1917]/10">
                {items.map((item) => {
                  const key = item.cartKey || item.id;
                  return (
                    <div key={key} className="py-4 flex justify-between items-start gap-4">
                      <div className="flex gap-3.5 min-w-0">
                        <div className="w-14 h-14 border border-[#1C1917]/12 bg-[#1C1917]/[0.03] flex-shrink-0 overflow-hidden">
                          <img
                            className="w-full h-full object-cover"
                            src={resolveImageSrc(item.image)}
                            alt={item.name}
                            loading="lazy"
                            decoding="async"
                          />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-headline text-xl leading-tight">{item.name}</h3>
                          <div className="flex items-center gap-2.5 mt-2">
                            <button
                              type="button"
                              aria-label={`Decrease quantity for ${item.name}`}
                              onClick={() => updateQty(key, item.qty - 1)}
                              className="w-5 h-5 border border-[#1C1917]/25 text-xs flex items-center justify-center"
                            >
                              −
                            </button>
                            <span className="text-xs tabular-nums">{item.qty}</span>
                            {item.type !== 'membership' && (
                              <button
                                type="button"
                                aria-label={`Increase quantity for ${item.name}`}
                                onClick={() => updateQty(key, item.qty + 1)}
                                className="w-5 h-5 border border-[#1C1917]/25 text-xs flex items-center justify-center"
                              >
                                +
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-right flex-shrink-0">
                        {discountRate > 0 && item.type !== 'membership' ? (
                          <div>
                            <span className="text-xs line-through text-[#1C1917]/40 block tabular-nums">
                              ₹{(item.price * item.qty).toLocaleString('en-IN')}
                            </span>
                            <span className="text-sm font-medium tabular-nums">
                              ₹{(item.price * (1 - discountRate) * item.qty).toLocaleString('en-IN')}
                            </span>
                          </div>
                        ) : (
                          <span className="text-sm font-medium tabular-nums">
                            ₹{(item.price * item.qty).toLocaleString('en-IN')}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeItem(key)}
                          className="text-[10px] uppercase tracking-[0.14em] text-[#1C1917]/45 hover:text-[#1C1917] mt-1.5 block ml-auto"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="border-t border-[#1C1917]/15 pt-5 space-y-3 text-xs uppercase tracking-[0.14em]">
              <div className="flex justify-between text-[#1C1917]/65">
                <span>Subtotal</span>
                <span className="tabular-nums text-[#1C1917]">₹{rawTotal.toLocaleString('en-IN')}</span>
              </div>

              {savings > 0 && (
                <div className="flex justify-between text-[#1C1917]">
                  <span>
                    {activeMembership?.title || 'Membership'} ({Math.round(discountRate * 100)}%)
                  </span>
                  <span className="tabular-nums">−₹{savings.toLocaleString('en-IN')}</span>
                </div>
              )}

              {isAuthenticated && maxUsableTokens >= 100 && items.length > 0 && (
                <label className="flex items-center justify-between gap-3 py-3 px-3 border border-[#1C1917]/20 cursor-pointer normal-case tracking-normal">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={useTokens}
                      onChange={(e) => setUseTokens(e.target.checked)}
                      className="accent-[#1C1917]"
                    />
                    <div className="text-xs">
                      <span className="font-medium block">Redeem {maxUsableTokens} Tea Tokens</span>
                      <span className="text-[#1C1917]/55">
                        ₹{((maxUsableTokens / 100) * 50).toLocaleString('en-IN')} credit
                      </span>
                    </div>
                  </div>
                  {useTokens && (
                    <span className="text-xs font-medium tabular-nums">−₹{tokenDiscount.toLocaleString('en-IN')}</span>
                  )}
                </label>
              )}

              <div className="flex justify-between text-[#1C1917]/65">
                <span>Courier</span>
                <span className="tabular-nums text-[#1C1917]">
                  {effectiveDeliveryFee === 0 ? 'Complimentary' : `₹${effectiveDeliveryFee}`}
                </span>
              </div>

              {items.length > 0 && !hasGiftsOrMembership && netPayableBeforeDelivery < 600 && (
                <p className="text-[11px] normal-case tracking-normal text-[#1C1917]/55">
                  Add ₹{Math.ceil(600 - netPayableBeforeDelivery)} more for complimentary delivery.
                </p>
              )}

              <div className="flex justify-between items-baseline pt-4 border-t border-[#1C1917]/20">
                <span className="font-headline text-2xl normal-case tracking-normal">Total</span>
                <span className="font-headline text-3xl tabular-nums">
                  ₹{payableTotal.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={status.loading || items.length === 0}
              className="w-full py-4 bg-[#1C1917] text-[#F5F2EB] text-[11px] uppercase tracking-[0.2em] font-medium hover:opacity-85 transition-opacity disabled:opacity-40"
            >
              {status.loading ? 'Recording Order...' : 'Place Order'}
            </button>

            {!isAuthenticated && !authLoading && (
              <p className="text-center text-[11px] text-[#1C1917]/60">
                Sign in is required at the next step to finalize your order.
              </p>
            )}

            {status.error && (
              <p className="text-xs text-[#1C1917] underline text-center">{status.error}</p>
            )}
          </aside>
        </form>
      </div>

      {pendingPayment && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center p-6 bg-[#1C1917]/40">
          <div className="w-full max-w-md bg-[#F5F2EB] border border-[#1C1917]/25 p-8 text-center space-y-6">
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#1C1917]/50 mb-2">
                {pendingPayment.method.toUpperCase()} Settlement
              </p>
              <h2 className="font-headline text-3xl font-normal">Authorize Exchange</h2>
              <p className="text-xs text-[#1C1917]/60 mt-1">
                Order #{pendingPayment.orderRes.order_number}
              </p>
            </div>
            <div className="border-y border-[#1C1917]/15 py-5 space-y-1">
              <span className="text-[10px] uppercase tracking-[0.18em] text-[#1C1917]/50 block">
                Amount Due
              </span>
              <span className="font-headline text-4xl tabular-nums block">
                ₹{Number(pendingPayment.amount).toLocaleString('en-IN')}
              </span>
              <span className="text-[10px] text-[#1C1917]/45 block">
                Ref: {pendingPayment.paymentId}
              </span>
            </div>
            {pendingPayment.error && (
              <p className="text-xs text-[#1C1917] underline">{pendingPayment.error}</p>
            )}
            <div className="space-y-3">
              <button
                type="button"
                disabled={pendingPayment.verifying}
                onClick={handleCompletePayment}
                className="w-full py-3.5 bg-[#1C1917] text-[#F5F2EB] text-[11px] uppercase tracking-[0.18em] disabled:opacity-40"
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
                className="w-full py-3 border border-[#1C1917]/25 text-xs uppercase tracking-[0.16em]"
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
    <div className="fixed inset-0 z-[500] flex items-center justify-center p-6 bg-[#1C1917]/40">
      <div className="w-full max-w-lg bg-[#F5F2EB] border border-[#1C1917]/25 p-8 sm:p-10 text-center space-y-6">
        <p className="text-[10px] uppercase tracking-[0.24em] text-[#1C1917]/50">Order Recorded</p>
        <h2 className="font-headline text-4xl font-normal">Thank You for Your Order</h2>
        <p className="text-sm text-[#1C1917]/65">
          Your selection has been confirmed in our registry.
        </p>

        <div className="border-y border-[#1C1917]/15 py-5">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#1C1917]/50 mb-1">Order Number</p>
          <p className="font-headline text-3xl tracking-widest">{orderNumber}</p>
        </div>

        <p className="text-xs text-[#1C1917]/70">
          You will earn <strong className="font-medium">{potentialTokens} Tea Tokens</strong> upon delivery.
        </p>

        <div className="space-y-3 pt-2">
          <a
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full py-3.5 bg-[#1C1917] text-[#F5F2EB] text-[11px] uppercase tracking-[0.18em]"
          >
            View WhatsApp Receipt
          </a>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3.5 border border-[#1C1917]/25 text-[11px] uppercase tracking-[0.18em] hover:border-[#1C1917]"
          >
            Go to Patron Ledger
          </button>
        </div>
      </div>
    </div>
  );
}
