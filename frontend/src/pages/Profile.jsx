import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { user, isAuthenticated, loading: authLoading, logout, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [rewards, setRewards] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [activeTab, setActiveTab] = useState('orders');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [confirmCancelCode, setConfirmCancelCode] = useState(null);
  const [confirmCancelOrder, setConfirmCancelOrder] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [profileMsg, setProfileMsg] = useState(null);
  const [passwordMsg, setPasswordMsg] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [payingOrder, setPayingOrder] = useState(null);
  const [profileForm, setProfileForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    default_address: '',
    default_city: '',
    default_pincode: '',
  });
  const [passwordForm, setPasswordForm] = useState({ old_password: '', new_password: '' });

  const syncProfileForm = useCallback((u) => {
    if (!u) return;
    setProfileForm({
      first_name: u.first_name || '',
      last_name: u.last_name || '',
      email: u.email || '',
      phone: u.profile?.phone || '',
      default_address: u.profile?.default_address || '',
      default_city: u.profile?.default_city || '',
      default_pincode: u.profile?.default_pincode || '',
    });
  }, []);

  useEffect(() => {
    syncProfileForm(user);
  }, [user, syncProfileForm]);

  useEffect(() => {
    if (!showSettingsModal) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') setShowSettingsModal(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [showSettingsModal]);

  const fetchProfileData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [ordersRes, rewardsRes, reservationsRes] = await Promise.allSettled([
      api.get('orders/'),
      api.get('rewards/history/?page_size=100'),
      api.get('reservations/list/?page_size=100'),
    ]);

    const failed = [];
    if (ordersRes.status === 'fulfilled') {
      const d = ordersRes.value;
      setOrders(Array.isArray(d) ? d : d?.results || []);
    } else {
      failed.push('orders');
    }
    if (rewardsRes.status === 'fulfilled') {
      const d = rewardsRes.value;
      setRewards(Array.isArray(d) ? d : d?.results || []);
    } else {
      failed.push('rewards');
    }
    if (reservationsRes.status === 'fulfilled') {
      const d = reservationsRes.value;
      setReservations(Array.isArray(d) ? d : d?.results || []);
    } else {
      failed.push('reservations');
    }

    if (failed.length > 0) {
      setError(`Unable to load ${failed.join(', ')} right now. Retry to refresh.`);
    }

    if (refreshProfile) {
      refreshProfile();
    }
    setLoading(false);
  }, [refreshProfile]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/profile' } }, replace: true });
      return;
    }
    if (isAuthenticated) {
      fetchProfileData();
    }
  }, [isAuthenticated, authLoading, navigate, fetchProfileData]);

  const handleCancelReservation = async (code) => {
    setActionError(null);
    try {
      await api.put(`reservations/${code}/cancel/`);
      setConfirmCancelCode(null);
      fetchProfileData();
    } catch (err) {
      setActionError(err.message || 'Failed to cancel reservation.');
    }
  };

  const handleCancelOrder = async (orderNumber) => {
    setActionError(null);
    try {
      await api.put(`orders/${orderNumber}/cancel/`);
      setConfirmCancelOrder(null);
      fetchProfileData();
    } catch (err) {
      setActionError(err.message || 'Failed to cancel order.');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      await api.put('auth/profile/', profileForm);
      if (refreshProfile) await refreshProfile();
      setProfileMsg({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: err.message || 'Unable to update profile.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    setPasswordMsg(null);
    try {
      const res = await api.put('auth/password/change/', passwordForm);
      setPasswordForm({ old_password: '', new_password: '' });
      setPasswordMsg({ type: 'success', text: res?.message || 'Password updated successfully.' });
    } catch (err) {
      setPasswordMsg({ type: 'error', text: err.message || 'Unable to update password.' });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleInitiatePendingPayment = async (order) => {
    setActionError(null);
    try {
      const initRes = await api.post('orders/payments/initiate/', { order_number: order.order_number });
      setPayingOrder({
        orderNumber: order.order_number,
        paymentId: initRes.payment_id,
        amount: initRes.amount,
        method: order.payment_method,
        verifying: false,
        error: null,
      });
    } catch (err) {
      setActionError(err.message || 'Unable to initiate payment for this order.');
    }
  };

  const handleConfirmPendingPayment = async () => {
    if (!payingOrder || payingOrder.verifying) return;
    setPayingOrder((prev) => ({ ...prev, verifying: true, error: null }));
    setActionError(null);
    try {
      await api.post('orders/payments/verify/', {
        order_number: payingOrder.orderNumber,
        payment_id: payingOrder.paymentId,
      });
      setPayingOrder(null);
      await fetchProfileData();
    } catch (err) {
      setPayingOrder((prev) => ({
        ...prev,
        verifying: false,
        error: err.message || 'Payment verification failed.',
      }));
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-xs uppercase tracking-[0.22em] text-[#D5A044]/70">
          Opening patron ledger...
        </p>
      </div>
    );
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [y, m, d] = dateStr.split('-').map(Number);
      const localDate = new Date(y, m - 1, d);
      if (Number.isNaN(localDate.getTime())) return dateStr;
      return localDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    }
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return 'N/A';
    return parsed.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const guestLabels = {
    '1-2': '1–2 Guests',
    '3-5': '3–5 Guests',
    '6-10': '6–10 Guests',
    '10-25': '10–25 (Private)',
    '25+': '25+ (Full Salon)',
  };

  const scopeLabels = {
    table: 'Standard Table',
    partial: 'Exclusive Sanctuary',
    full: 'Grand Buyout',
  };

  const tierProgressPct = (() => {
    const tokens = user?.tokens || 0;
    const remaining = user?.next_tier_tokens || 0;
    if (remaining === 0) return 100;
    return Math.min(100, Math.round((tokens / (tokens + remaining)) * 100));
  })();

  return (
    <div className="min-h-screen text-[#F3E6D2] font-body pt-32 pb-28">
      <div className="max-w-screen-xl mx-auto px-6 sm:px-10">
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-8 pb-12 border-b border-[#D5A044]/20 mb-10">
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#D5A044]/75">
              {user?.profile?.active_membership
                ? user.profile.active_membership.title
                : user?.loyalty_tier_display || 'Patron'}
            </p>
            <h1 className="font-headline text-5xl sm:text-6xl font-normal text-[#F3E6D2]">
              {user?.username}
            </h1>
            <p className="text-sm text-[#F3E6D2]/65">
              {user?.profile?.active_membership
                ? `Active Lineage: ${user.profile.active_membership.title}`
                : `Patron since ${formatDate(user?.profile?.created_at)}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="hb-frame px-6 py-3">
              <span className="text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/70 block">
                Tea Tokens
              </span>
              <span className="font-headline text-3xl text-[#D5A044] tabular-nums">{user?.tokens || 0}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                syncProfileForm(user);
                setProfileMsg(null);
                setPasswordMsg(null);
                setShowSettingsModal(true);
              }}
              className="px-5 py-3.5 border border-[#D5A044]/40 text-[#D5A044] hover:border-[#D5A044] text-[11px] uppercase tracking-[0.16em]"
            >
              Account Settings
            </button>

            <button
              type="button"
              onClick={logout}
              className="px-5 py-3.5 border border-[#D5A044]/35 text-[#F3E6D2]/80 hover:bg-[#D5A044] hover:text-[#180407] transition-colors text-[11px] uppercase tracking-[0.16em]"
            >
              Sign Out
            </button>
          </div>
        </header>

        {error && (
          <div className="mb-8 p-4 hb-frame text-sm flex justify-between items-center">
            <span>{error}</span>
            <button type="button" onClick={fetchProfileData} className="underline text-xs uppercase tracking-wider text-[#D5A044]">
              Retry
            </button>
          </div>
        )}
        {actionError && (
          <div className="mb-8 p-4 border border-[#D5A044] bg-[#180407] text-sm text-[#D5A044]">
            {actionError}
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-8 mb-10 border-b border-[#D5A044]/20">
          {[
            { id: 'orders', label: 'Order Archives' },
            { id: 'rewards', label: 'Token Treasury' },
            { id: 'reservations', label: 'Reservations' },
          ].map((tab) => (
            <button
              type="button"
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3.5 text-xs uppercase tracking-[0.18em] border-b transition-colors ${
                activeTab === tab.id
                  ? 'border-[#D5A044] text-[#D5A044] font-medium'
                  : 'border-transparent text-[#F3E6D2]/55 hover:text-[#F3E6D2]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Views */}
        <div>
          {activeTab === 'orders' && (
            <div className="space-y-6">
              {orders.length === 0 ? (
                <div className="hb-frame p-16 text-center space-y-4">
                  <p className="font-headline text-2xl">Your ledger is currently blank</p>
                  <Link
                    to="/menu"
                    className="inline-block text-xs uppercase tracking-[0.18em] text-[#D5A044] underline underline-offset-4"
                  >
                    Browse the Treasury →
                  </Link>
                </div>
              ) : (
                orders.map((order) => (
                  <div key={order.id} className="hb-frame">
                    <div className="p-6 sm:p-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[#D5A044]/16">
                      <div>
                        <div className="flex items-center gap-3 mb-1">
                          <span className="font-headline text-2xl text-[#D5A044]">{order.order_number}</span>
                          <span className="px-2.5 py-0.5 border border-[#D5A044]/30 text-[#D5A044] text-[10px] uppercase tracking-[0.16em]">
                            {(order.status || 'placed').replace(/_/g, ' ')}
                          </span>
                        </div>
                        <p className="text-xs text-[#F3E6D2]/55 uppercase tracking-[0.14em]">
                          Archived {formatDate(order.created_at)}
                        </p>
                      </div>
                      <div className="sm:text-right">
                        <p className="text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/60">Total</p>
                        <p className="font-headline text-3xl text-[#F3E6D2] tabular-nums">₹{order.total}</p>
                      </div>
                    </div>

                    <div className="p-6 sm:p-8 space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {(order.items || []).map((item, idx) => (
                          <div key={idx} className="flex items-center gap-3 text-sm">
                            <span className="px-2 py-1 border border-[#D5A044]/30 text-[#D5A044] text-xs tabular-nums">
                              {item.quantity}×
                            </span>
                            <div>
                              <p className="font-medium text-[#F3E6D2]">{item.product_name}</p>
                              <p className="text-xs text-[#D5A044]/75 tabular-nums">₹{item.product_price}</p>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="pt-5 border-t border-[#D5A044]/14 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xs">
                        <p className="text-[#F3E6D2]/65">
                          {order.address}, {order.city}
                        </p>
                        <div className="flex flex-wrap items-center gap-4">
                          <span className="uppercase tracking-[0.14em] text-[#F3E6D2]/70">
                            {(order.payment_method || 'N/A').toUpperCase()} ({order.payment_status || 'pending'})
                          </span>

                          {order.payment_status !== 'paid' &&
                            order.payment_status !== 'refunded' &&
                            order.payment_method !== 'cod' &&
                            order.status !== 'cancelled' && (
                              <button
                                type="button"
                                onClick={() => handleInitiatePendingPayment(order)}
                                className="px-4 py-2 hb-btn-gold text-[10px] uppercase tracking-[0.16em] font-semibold"
                              >
                                Complete Payment
                              </button>
                            )}

                          {['placed', 'confirmed'].includes(order.status) && (
                            confirmCancelOrder === order.order_number ? (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleCancelOrder(order.order_number)}
                                  className="px-3 py-1.5 hb-btn-gold text-[10px] uppercase tracking-[0.14em] font-semibold"
                                >
                                  Confirm Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelOrder(null)}
                                  className="px-2.5 py-1.5 border border-[#D5A044]/35 text-[10px] uppercase"
                                >
                                  Keep
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmCancelOrder(order.order_number)}
                                className="underline text-[#F3E6D2]/75 hover:text-[#D5A044] uppercase tracking-[0.14em]"
                              >
                                Cancel Order
                              </button>
                            )
                          )}

                          <Link
                            to={`/invoice/${order.order_number}`}
                            className="underline uppercase tracking-[0.14em] text-[#D5A044]"
                          >
                            Invoice
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'rewards' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-4 hb-frame p-7 space-y-5 h-fit">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#D5A044]/70">
                  Archival Standing
                </p>
                <h2 className="font-headline text-3xl font-normal text-[#D5A044]">
                  {user?.loyalty_tier_display || 'New Patron'}
                </h2>
                <div className="h-[2px] w-full bg-[#D5A044]/20">
                  <div
                    className="h-full bg-[#D5A044] transition-all duration-500"
                    style={{ width: `${tierProgressPct}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] uppercase tracking-[0.14em] text-[#F3E6D2]/65 tabular-nums">
                  <span>{user?.tokens || 0} pts</span>
                  <span>
                    {user?.next_tier_tokens
                      ? `${user.next_tier_tokens} pts to next tier`
                      : 'Max Tier Achieved'}
                  </span>
                </div>
                <Link
                  to="/rewards"
                  className="inline-block text-xs uppercase tracking-[0.16em] text-[#D5A044] underline underline-offset-4 pt-2"
                >
                  Explore Tiers →
                </Link>
              </div>

              <div className="lg:col-span-8 hb-frame p-7">
                <h3 className="font-headline text-2xl font-normal text-[#D5A044] pb-4 border-b border-[#D5A044]/16">
                  Activity Log
                </h3>
                {rewards.length === 0 ? (
                  <p className="text-sm text-[#F3E6D2]/55 py-12 text-center">
                    No token activity recorded yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#D5A044]/14">
                    {rewards.map((trans, i) => (
                      <div key={trans.id || i} className="py-4 flex justify-between items-center gap-4">
                        <div>
                          <p className="text-sm font-medium text-[#F3E6D2]">{trans.reason || trans.description}</p>
                          <p className="text-xs text-[#F3E6D2]/50">{formatDate(trans.created_at)}</p>
                        </div>
                        <span className="font-headline text-2xl text-[#D5A044] tabular-nums">
                          {trans.amount >= 0 ? `+${trans.amount}` : trans.amount}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'reservations' && (
            <div className="space-y-6">
              {reservations.length === 0 ? (
                <div className="hb-frame p-16 text-center space-y-4">
                  <p className="font-headline text-2xl">No table reservations yet</p>
                  <Link
                    to="/reservation"
                    className="inline-block text-xs uppercase tracking-[0.18em] text-[#D5A044] underline underline-offset-4"
                  >
                    Reserve a Table →
                  </Link>
                </div>
              ) : (
                reservations.map((res) => (
                  <div key={res.id} className="hb-frame p-6 sm:p-8 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs tracking-[0.2em] border border-[#D5A044]/35 text-[#D5A044] px-3 py-1">
                          {res.confirmation_code}
                        </span>
                        <span className="text-[10px] uppercase tracking-[0.16em] text-[#F3E6D2]/70">
                          {res.status}
                        </span>
                      </div>
                      <h3 className="font-headline text-3xl font-normal text-[#F3E6D2]">
                        {formatDate(res.date)} · {res.time_or_duration}
                      </h3>
                      <p className="text-xs text-[#F3E6D2]/65">
                        {res.patron_name} · {guestLabels[res.guests] || res.guests} · {scopeLabels[res.scope] || res.scope}
                        {res.occasion ? ` · ${res.occasion.replace(/_/g, ' ')}` : ''}
                      </p>
                    </div>

                    {res.status !== 'cancelled' && res.status !== 'completed' && (
                      confirmCancelCode === res.confirmation_code ? (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleCancelReservation(res.confirmation_code)}
                            className="hb-btn-gold py-2 px-4 text-[10px] uppercase tracking-[0.16em] font-semibold"
                          >
                            Confirm Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmCancelCode(null)}
                            className="border border-[#D5A044]/35 py-2 px-4 text-[10px] uppercase tracking-[0.16em]"
                          >
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelCode(res.confirmation_code)}
                          className="border border-[#D5A044]/40 text-[#D5A044] hover:bg-[#D5A044] hover:text-[#180407] py-2.5 px-5 text-[10px] uppercase tracking-[0.16em] transition-colors"
                        >
                          Cancel Reservation
                        </button>
                      )
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Pending Payment Modal */}
      {payingOrder && (
        <div className="fixed inset-0 z-[410] flex items-center justify-center p-4 bg-[#180407]/85">
          <div className="w-full max-w-md hb-frame p-8 text-center space-y-6">
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#D5A044]/70 mb-2">
                {(payingOrder.method || 'online').toUpperCase()} Settlement
              </p>
              <h2 className="font-headline text-3xl font-normal">Complete Payment</h2>
              <p className="text-xs text-[#F3E6D2]/60 mt-1">Order #{payingOrder.orderNumber}</p>
            </div>
            <div className="border-y border-[#D5A044]/18 py-5">
              <span className="font-headline text-4xl text-[#D5A044] tabular-nums block">
                ₹{Number(payingOrder.amount).toLocaleString('en-IN')}
              </span>
              <span className="block text-[10px] text-[#F3E6D2]/50 mt-1">
                Ref: {payingOrder.paymentId}
              </span>
            </div>
            {payingOrder.error && <p className="text-xs underline text-[#D5A044]">{payingOrder.error}</p>}
            <div className="space-y-3">
              <button
                type="button"
                disabled={payingOrder.verifying}
                onClick={handleConfirmPendingPayment}
                className="w-full py-3.5 hb-btn-gold text-[11px] uppercase tracking-[0.18em] font-semibold disabled:opacity-40"
              >
                {payingOrder.verifying ? 'Verifying...' : 'Authorize & Pay Now'}
              </button>
              <button
                type="button"
                disabled={payingOrder.verifying}
                onClick={() => setPayingOrder(null)}
                className="w-full py-3 border border-[#D5A044]/35 text-[#D5A044] text-xs uppercase tracking-[0.16em]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Account Settings Modal */}
      {showSettingsModal && (
        <div
          className="fixed inset-0 z-[400] flex items-center justify-center p-4 bg-[#180407]/85"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSettingsModal(false);
          }}
        >
          <div className="w-full max-w-2xl hb-frame p-6 sm:p-8 max-h-[90vh] overflow-y-auto space-y-8">
            <div className="flex justify-between items-center border-b border-[#D5A044]/18 pb-4">
              <h2 className="font-headline text-3xl font-normal text-[#D5A044]">Account &amp; Security</h2>
              <button
                type="button"
                aria-label="Close profile settings"
                onClick={() => setShowSettingsModal(false)}
                className="text-[#D5A044]/70 hover:text-[#D5A044]"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <h3 className="text-xs uppercase tracking-[0.18em] text-[#D5A044]/75">
                Contact &amp; Delivery Defaults
              </h3>
              {profileMsg && (
                <p className="text-xs p-3 border border-[#D5A044]/40 bg-[#180407] text-[#D5A044]">{profileMsg.text}</p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="First Name"
                  value={profileForm.first_name}
                  onChange={(e) => setProfileForm({ ...profileForm, first_name: e.target.value })}
                  className="bg-[#180407] border border-[#D5A044]/28 px-3 py-2 text-sm text-[#F3E6D2] placeholder-[#F3E6D2]/35 focus:border-[#D5A044] focus:ring-0 outline-none"
                />
                <input
                  type="text"
                  placeholder="Last Name"
                  value={profileForm.last_name}
                  onChange={(e) => setProfileForm({ ...profileForm, last_name: e.target.value })}
                  className="bg-[#180407] border border-[#D5A044]/28 px-3 py-2 text-sm text-[#F3E6D2] placeholder-[#F3E6D2]/35 focus:border-[#D5A044] focus:ring-0 outline-none"
                />
                <input
                  type="email"
                  required
                  placeholder="Email"
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  className="bg-[#180407] border border-[#D5A044]/28 px-3 py-2 text-sm text-[#F3E6D2] placeholder-[#F3E6D2]/35 focus:border-[#D5A044] focus:ring-0 outline-none"
                />
                <input
                  type="tel"
                  maxLength={15}
                  placeholder="Phone Number"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="bg-[#180407] border border-[#D5A044]/28 px-3 py-2 text-sm text-[#F3E6D2] placeholder-[#F3E6D2]/35 focus:border-[#D5A044] focus:ring-0 outline-none"
                />
              </div>
              <input
                type="text"
                placeholder="Default Delivery Address"
                value={profileForm.default_address}
                onChange={(e) => setProfileForm({ ...profileForm, default_address: e.target.value })}
                className="w-full bg-[#180407] border border-[#D5A044]/28 px-3 py-2 text-sm text-[#F3E6D2] placeholder-[#F3E6D2]/35 focus:border-[#D5A044] focus:ring-0 outline-none"
              />
              <div className="grid grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="City"
                  value={profileForm.default_city}
                  onChange={(e) => setProfileForm({ ...profileForm, default_city: e.target.value })}
                  className="bg-[#180407] border border-[#D5A044]/28 px-3 py-2 text-sm text-[#F3E6D2] placeholder-[#F3E6D2]/35 focus:border-[#D5A044] focus:ring-0 outline-none"
                />
                <input
                  type="text"
                  placeholder="Pincode"
                  value={profileForm.default_pincode}
                  onChange={(e) => setProfileForm({ ...profileForm, default_pincode: e.target.value })}
                  className="bg-[#180407] border border-[#D5A044]/28 px-3 py-2 text-sm text-[#F3E6D2] placeholder-[#F3E6D2]/35 focus:border-[#D5A044] focus:ring-0 outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-6 py-2.5 hb-btn-gold text-[11px] uppercase tracking-[0.18em] font-semibold disabled:opacity-40"
              >
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </form>

            <form onSubmit={handleChangePassword} className="space-y-4 pt-6 border-t border-[#D5A044]/16">
              <h3 className="text-xs uppercase tracking-[0.18em] text-[#D5A044]/75">
                Update Password
              </h3>
              {passwordMsg && (
                <p className="text-xs p-3 border border-[#D5A044]/40 bg-[#180407] text-[#D5A044]">{passwordMsg.text}</p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="password"
                  required
                  placeholder="Current Password"
                  value={passwordForm.old_password}
                  onChange={(e) => setPasswordForm({ ...passwordForm, old_password: e.target.value })}
                  className="bg-[#180407] border border-[#D5A044]/28 px-3 py-2 text-sm text-[#F3E6D2] placeholder-[#F3E6D2]/35 focus:border-[#D5A044] focus:ring-0 outline-none"
                />
                <input
                  type="password"
                  required
                  placeholder="New Password"
                  value={passwordForm.new_password}
                  onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })}
                  className="bg-[#180407] border border-[#D5A044]/28 px-3 py-2 text-sm text-[#F3E6D2] placeholder-[#F3E6D2]/35 focus:border-[#D5A044] focus:ring-0 outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={savingPassword}
                className="px-6 py-2.5 border border-[#D5A044]/50 text-[#D5A044] hover:bg-[#D5A044] hover:text-[#180407] transition-colors text-[11px] uppercase tracking-[0.18em] disabled:opacity-40"
              >
                {savingPassword ? 'Updating...' : 'Change Password'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
