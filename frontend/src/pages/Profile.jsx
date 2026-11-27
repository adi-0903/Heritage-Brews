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
      <div className="min-h-screen bg-[#120e0a] flex items-center justify-center">
        <div className="text-[#F4C430] font-headline text-2xl animate-pulse italic">
          Opening the Royal Ledger...
        </div>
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
    '1-2': '1–2 Connoisseurs',
    '3-5': '3–5 Patrons',
    '6-10': '6–10 Patrons',
    '10-25': '10–25 (Private)',
    '25+': '25+ (Grand Celebration)',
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
    <div className="min-h-screen bg-[#120e0a] text-[#fcf9ee] pt-40 pb-24">
      <style>{`
        .glass-card {
          background: rgba(26, 21, 16, 0.55);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(244, 196, 48, 0.12);
        }
        .status-badge {
          padding: 4px 12px;
          font-size: 10px;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          font-weight: 700;
        }
      `}</style>

      <div className="max-w-[1400px] mx-auto px-6 md:px-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-14 gap-8 pb-10 border-b border-[#F4C430]/10">
          <div className="flex items-center gap-8">
            <div className="w-20 h-20 md:w-28 md:h-28 border-2 border-[#F4C430] rotate-45 flex items-center justify-center bg-[#1a1510]">
              <span className="material-symbols-outlined text-[48px] md:text-[68px] text-[#F4C430] -rotate-45">
                account_circle
              </span>
            </div>
            <div>
              <span className="font-label text-[#d6aa54] uppercase tracking-[0.4em] text-xs mb-2 block font-bold">
                {user?.profile?.active_membership
                  ? user.profile.active_membership.title
                  : user?.loyalty_tier_display || 'Patron'}
              </span>
              <h1 className="font-headline text-4xl md:text-5xl text-[#fcf9ee] mb-1">
                {user?.username}
              </h1>
              <p className="font-body text-base text-[#c4bcae] italic opacity-75">
                {user?.profile?.active_membership
                  ? `Ascended Lineage: ${user.profile.active_membership.title}`
                  : `Patron since ${formatDate(user?.profile?.created_at)}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="glass-card px-8 py-6 text-center border border-[#F4C430]/25">
              <span className="block text-[#F4C430] font-headline text-4xl mb-1">
                {user?.tokens || 0}
              </span>
              <span className="block text-[10px] uppercase tracking-[0.25em] font-black text-[#F4C430]/70">
                Tea Tokens Balance
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                syncProfileForm(user);
                setProfileMsg(null);
                setPasswordMsg(null);
                setShowSettingsModal(true);
              }}
              className="px-5 py-4 glass-card hover:border-[#F4C430]/50 transition-all text-xs uppercase tracking-widest text-[#F4C430] font-bold flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-lg">manage_accounts</span>
              Edit Profile
            </button>
            <button
              type="button"
              aria-label="Log out"
              onClick={logout}
              className="p-5 glass-card hover:bg-red-900/20 hover:border-red-900/40 transition-all group"
            >
              <span className="material-symbols-outlined text-red-400 group-hover:text-red-300 text-2xl">
                logout
              </span>
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-8 p-4 bg-red-950/40 border border-red-500/30 text-red-200 text-sm flex justify-between items-center">
            <span>{error}</span>
            <button type="button" onClick={fetchProfileData} className="underline text-[#F4C430]">
              Retry
            </button>
          </div>
        )}
        {actionError && (
          <div className="mb-8 p-4 bg-red-950/40 border border-red-500/30 text-red-200 text-sm">
            {actionError}
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-x-10 gap-y-4 mb-10 border-b border-white/10">
          {[
            { id: 'orders', label: 'Order Archives' },
            { id: 'rewards', label: 'Token Treasury' },
            { id: 'reservations', label: 'Sanctuary Ledger' },
          ].map((tab) => (
            <button
              type="button"
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-4 font-geometric text-sm uppercase tracking-[0.2em] font-bold transition-all relative ${
                activeTab === tab.id ? 'text-[#F4C430]' : 'text-white/40 hover:text-white/70'
              }`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <div className="absolute bottom-0 left-0 w-full h-[2px] bg-[#F4C430]" />
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="min-h-[420px]">
          {activeTab === 'orders' && (
            <div className="grid gap-8">
              {orders.length === 0 ? (
                <div className="text-center py-20 glass-card">
                  <span className="material-symbols-outlined text-6xl text-[#F4C430]/25 mb-4">
                    history_edu
                  </span>
                  <h3 className="font-headline text-xl text-white/60">
                    Your ledger is currently blank.
                  </h3>
                  <Link
                    to="/menu"
                    className="text-[#F4C430] uppercase text-xs tracking-widest mt-4 inline-block border-b border-[#F4C430]"
                  >
                    Begin your journey
                  </Link>
                </div>
              ) : (
                orders.map((order) => (
                  <div
                    key={order.id}
                    className="glass-card overflow-hidden hover:border-[#F4C430]/30 transition-all"
                  >
                    <div className="p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border-b border-white/5">
                      <div>
                        <div className="flex items-center gap-3 mb-1">
                          <span className="font-headline text-2xl text-[#F4C430]">
                            {order.order_number}
                          </span>
                          <span
                            className={`status-badge rounded-sm ${
                              order.status === 'delivered'
                                ? 'bg-green-900/30 text-green-400'
                                : order.status === 'cancelled'
                                ? 'bg-red-900/30 text-red-400'
                                : 'bg-[#F4C430]/20 text-[#F4C430]'
                            }`}
                          >
                            {(order.status || 'placed').replace(/_/g, ' ')}
                          </span>
                        </div>
                        <p className="text-sm text-white/50 uppercase tracking-[0.2em] font-body">
                          Archived on {formatDate(order.created_at)}
                        </p>
                      </div>
                      <div className="text-left md:text-right w-full md:w-auto">
                        <p className="text-xs uppercase tracking-[0.3em] font-black text-white/40 mb-1">
                          Patron Total Contribution
                        </p>
                        <p className="font-headline text-3xl text-[#fcf9ee]">₹{order.total}</p>
                      </div>
                    </div>
                    <div className="p-6 md:px-8 bg-white/5">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {(order.items || []).map((item, idx) => (
                          <div key={idx} className="flex gap-4 items-center">
                            <div className="w-12 h-12 glass-card flex items-center justify-center text-sm text-[#F4C430] font-bold">
                              {item.quantity}x
                            </div>
                            <div>
                              <p className="text-base font-medium text-white/90">{item.product_name}</p>
                              <p className="text-xs text-[#F4C430]/70 uppercase tracking-widest">
                                ₹{item.product_price}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="mt-6 pt-6 border-t border-white/5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-sm">
                        <div className="flex items-center gap-2 text-white/55 italic">
                          <span className="material-symbols-outlined text-base">location_on</span>
                          {order.address}, {order.city}
                        </div>
                        <div className="flex flex-wrap items-center gap-4">
                          <span className="text-white/55 uppercase tracking-widest font-medium">
                            Payment: {(order.payment_method || 'N/A').toUpperCase()} ({order.payment_status || 'pending'})
                          </span>
                          {order.payment_status !== 'paid' &&
                            order.payment_status !== 'refunded' &&
                            order.payment_method !== 'cod' &&
                            order.status !== 'cancelled' && (
                              <button
                                type="button"
                                onClick={() => handleInitiatePendingPayment(order)}
                                className="px-3 py-1 bg-[#F4C430] text-[#120e0a] text-[10px] uppercase tracking-widest font-bold hover:bg-white transition-colors"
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
                                  className="px-3 py-1 bg-red-600 text-white text-[10px] uppercase tracking-widest font-bold"
                                >
                                  Confirm Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelOrder(null)}
                                  className="px-2 py-1 border border-white/20 text-white/70 text-[10px] uppercase"
                                >
                                  Keep
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmCancelOrder(order.order_number)}
                                className="text-red-400 hover:underline uppercase tracking-wider text-xs font-bold"
                              >
                                Cancel Order
                              </button>
                            )
                          )}
                          <Link
                            to={`/invoice/${order.order_number}`}
                            className="text-[#F4C430] hover:underline uppercase tracking-tighter font-bold flex items-center gap-1"
                          >
                            <span className="material-symbols-outlined text-base">article</span>
                            Download Invoice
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
              <div className="lg:col-span-4 flex flex-col gap-8">
                <div className="glass-card p-8 relative overflow-hidden">
                  <span className="font-label text-[#d6aa54] uppercase tracking-[0.3em] text-[10px] mb-4 block">
                    Loyalty Tier
                  </span>
                  <h3 className="font-headline text-3xl mb-1 text-[#F4C430]">
                    {user?.loyalty_tier_display || 'New Patron'}
                  </h3>
                  <p className="text-white/60 text-sm italic mb-6">
                    Elevating your status with every visit.
                  </p>
                  <div className="w-full bg-white/10 h-1.5 relative mb-2">
                    <div
                      className="bg-[#F4C430] h-full transition-all duration-700"
                      style={{ width: `${tierProgressPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] uppercase tracking-widest text-[#F4C430]/70">
                    <span>{user?.tokens || 0} pts</span>
                    <span>
                      {user?.next_tier_tokens
                        ? `Next Milestone: ${user.next_tier_tokens} pts away`
                        : 'Max Tier Achieved'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-8">
                <div className="glass-card p-8">
                  <h4 className="font-headline text-2xl mb-6 border-b border-white/10 pb-4">
                    Activity Log
                  </h4>
                  <div className="space-y-4">
                    {rewards.length === 0 ? (
                      <p className="text-white/40 italic text-center py-12">
                        No recent token activity recorded.
                      </p>
                    ) : (
                      rewards.map((trans, i) => (
                        <div
                          key={trans.id || i}
                          className="flex justify-between items-center py-4 border-b border-white/5 last:border-0 px-2"
                        >
                          <div className="flex items-center gap-4">
                            <div
                              className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                trans.amount >= 0
                                  ? 'bg-green-900/20 text-green-400'
                                  : 'bg-red-900/20 text-red-400'
                              }`}
                            >
                              <span className="material-symbols-outlined text-lg">
                                {trans.amount >= 0 ? 'add' : 'remove'}
                              </span>
                            </div>
                            <div>
                              <p className="font-headline text-lg text-white/90">
                                {trans.reason || trans.description}
                              </p>
                              <p className="text-xs uppercase tracking-widest text-white/45">
                                {formatDate(trans.created_at)}
                              </p>
                            </div>
                          </div>
                          <div
                            className={`font-headline text-xl ${
                              trans.amount >= 0 ? 'text-green-400' : 'text-red-400'
                            }`}
                          >
                            {trans.amount >= 0 ? `+${trans.amount}` : trans.amount}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="mt-8 text-center">
                    <Link
                      to="/rewards"
                      className="bg-[#F4C430]/10 text-[#F4C430] py-3 px-8 text-[10px] uppercase tracking-[0.2em] font-bold hover:bg-[#F4C430] hover:text-[#120e0a] transition-all inline-block"
                    >
                      Explore Full Rewards System
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'reservations' && (
            <div className="grid gap-8">
              {reservations.length === 0 ? (
                <div className="text-center py-20 glass-card">
                  <span className="material-symbols-outlined text-6xl text-[#F4C430]/25 mb-4">
                    event_repeat
                  </span>
                  <h3 className="font-headline text-xl text-white/60">
                    Your sanctuary ledger is empty.
                  </h3>
                  <Link
                    to="/reservation"
                    className="text-[#F4C430] uppercase text-xs tracking-widest mt-4 inline-block border-b border-[#F4C430]"
                  >
                    Schedule a visitation
                  </Link>
                </div>
              ) : (
                reservations.map((res) => (
                  <div
                    key={res.id}
                    className="glass-card p-8 hover:border-[#F4C430]/30 transition-all relative overflow-hidden"
                  >
                    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8">
                      <div className="flex-1 space-y-4">
                        <div className="flex flex-wrap items-center gap-4">
                          <div className="px-5 py-2.5 bg-[#F4C430]/5 border border-[#F4C430]/20 rounded-lg text-center">
                            <span className="text-[8px] uppercase tracking-[0.3em] text-[#F4C430]/60 font-black block mb-1">
                              Booking Code
                            </span>
                            <span className="text-xl text-[#F4C430] font-headline tracking-[0.25em] select-all">
                              {(res.confirmation_code || '').split('').join(' ')}
                            </span>
                          </div>

                          <span
                            className={`status-badge rounded-full border text-[10px] ${
                              res.status === 'confirmed'
                                ? 'bg-green-900/20 border-green-500/30 text-green-400'
                                : res.status === 'cancelled'
                                ? 'bg-red-900/20 border-red-500/30 text-red-400'
                                : 'bg-[#F4C430]/10 border-[#F4C430]/30 text-[#F4C430]'
                            }`}
                          >
                            {res.status}
                          </span>
                        </div>

                        <h4 className="font-headline text-3xl text-[#fcf9ee] tracking-tight">
                          {formatDate(res.date)}{' '}
                          <span className="text-[#F4C430] mx-2 font-body opacity-40 text-xl italic">at</span>{' '}
                          {res.time_or_duration}
                        </h4>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-4 border-y border-white/5">
                          <div>
                            <span className="text-[9px] uppercase tracking-widest text-white/40 block mb-1">
                              Patron
                            </span>
                            <span className="text-xs font-medium text-white/80 uppercase">
                              {res.patron_name}
                            </span>
                          </div>
                          <div>
                            <span className="text-[9px] uppercase tracking-widest text-white/40 block mb-1">
                              Connoisseur Count
                            </span>
                            <span className="text-xs font-medium text-white/80">
                              {guestLabels[res.guests] || res.guests}
                            </span>
                          </div>
                          <div>
                            <span className="text-[9px] uppercase tracking-widest text-white/40 block mb-1">
                              Scope
                            </span>
                            <span className="text-xs font-medium text-white/80">
                              {scopeLabels[res.scope] || res.scope}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-4 w-full lg:w-auto items-start lg:items-end">
                        <div>
                          <span className="text-[9px] uppercase tracking-[0.3em] text-[#F4C430]/50 block mb-1">
                            Intent
                          </span>
                          <span className="text-white/80 font-body italic text-base px-4 py-1.5 bg-white/5 rounded-md border border-white/5 inline-block">
                            {(res.occasion || '').replace(/_/g, ' ')}
                          </span>
                        </div>

                        {res.status !== 'cancelled' && res.status !== 'completed' && (
                          confirmCancelCode === res.confirmation_code ? (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleCancelReservation(res.confirmation_code)}
                                className="bg-red-600 text-white py-2 px-4 text-[10px] uppercase tracking-widest font-bold"
                              >
                                Confirm Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmCancelCode(null)}
                                className="border border-white/20 text-white/70 py-2 px-4 text-[10px] uppercase tracking-widest"
                              >
                                Keep
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmCancelCode(res.confirmation_code)}
                              className="border border-red-500/30 text-red-400 py-2.5 px-6 text-[10px] uppercase tracking-[0.2em] font-black hover:bg-red-500/10 transition-all"
                            >
                              Revoke Access
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {payingOrder && (
        <div className="fixed inset-0 z-[410] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-md bg-[#1c1511] border-2 border-[#F4C430]/40 p-8 text-center space-y-6">
            <span className="material-symbols-outlined text-5xl text-[#F4C430]">verified_user</span>
            <div>
              <p className="text-[10px] uppercase tracking-[0.35em] text-[#F4C430]/70 font-bold mb-2">
                {(payingOrder.method || 'online').toUpperCase()} Settlement
              </p>
              <h2 className="font-headline text-3xl text-white font-bold">Complete Payment</h2>
              <p className="text-sm text-[#c4bcae] mt-1">Order #{payingOrder.orderNumber}</p>
            </div>
            <div className="bg-black/40 border border-[#F4C430]/15 p-5">
              <span className="font-headline text-4xl text-[#F4C430] font-bold">
                ₹{Number(payingOrder.amount).toLocaleString('en-IN')}
              </span>
              <span className="block text-[10px] font-mono text-white/50 mt-2">
                Ref: {payingOrder.paymentId}
              </span>
            </div>
            {payingOrder.error && (
              <p className="text-red-400 text-xs bg-red-950/40 border border-red-500/30 p-3">
                {payingOrder.error}
              </p>
            )}
            <div className="space-y-3">
              <button
                type="button"
                disabled={payingOrder.verifying}
                onClick={handleConfirmPendingPayment}
                className="w-full py-4 bg-[#F4C430] text-[#120e0a] font-bold uppercase tracking-widest text-xs hover:bg-white transition-colors disabled:opacity-50"
              >
                {payingOrder.verifying ? 'Verifying...' : 'Authorize & Pay Now'}
              </button>
              <button
                type="button"
                disabled={payingOrder.verifying}
                onClick={() => setPayingOrder(null)}
                className="w-full py-3 border border-white/15 text-xs uppercase tracking-widest text-white/60 hover:text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {showSettingsModal && (
        <div
          className="fixed inset-0 z-[400] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSettingsModal(false);
          }}
        >
          <div className="relative w-full max-w-2xl bg-[#16120e] border border-[#F4C430]/30 p-6 md:p-8 max-h-[90vh] overflow-y-auto space-y-8">
            <div className="flex justify-between items-center border-b border-white/10 pb-4">
              <h2 className="font-headline text-2xl text-[#F4C430] font-bold">
                Patron Details &amp; Security
              </h2>
              <button
                type="button"
                aria-label="Close profile settings"
                onClick={() => setShowSettingsModal(false)}
                className="text-white/60 hover:text-[#F4C430]"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <h3 className="text-xs uppercase tracking-[0.25em] text-white/60 font-bold">
                Contact &amp; Delivery Defaults
              </h3>
              {profileMsg && (
                <p
                  className={`text-sm p-3 border ${
                    profileMsg.type === 'success'
                      ? 'border-[#F4C430]/40 bg-[#F4C430]/10 text-[#F4C430]'
                      : 'border-red-500/40 bg-red-950/40 text-red-300'
                  }`}
                >
                  {profileMsg.text}
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="First Name"
                  value={profileForm.first_name}
                  onChange={(e) => setProfileForm({ ...profileForm, first_name: e.target.value })}
                  className="bg-black/40 border border-white/15 px-4 py-2.5 text-sm text-white focus:border-[#F4C430] focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="Last Name"
                  value={profileForm.last_name}
                  onChange={(e) => setProfileForm({ ...profileForm, last_name: e.target.value })}
                  className="bg-black/40 border border-white/15 px-4 py-2.5 text-sm text-white focus:border-[#F4C430] focus:outline-none"
                />
                <input
                  type="email"
                  required
                  placeholder="Email"
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  className="bg-black/40 border border-white/15 px-4 py-2.5 text-sm text-white focus:border-[#F4C430] focus:outline-none"
                />
                <input
                  type="tel"
                  maxLength={15}
                  placeholder="Phone Number"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="bg-black/40 border border-white/15 px-4 py-2.5 text-sm text-white focus:border-[#F4C430] focus:outline-none"
                />
              </div>
              <input
                type="text"
                placeholder="Default Delivery Address"
                value={profileForm.default_address}
                onChange={(e) => setProfileForm({ ...profileForm, default_address: e.target.value })}
                className="w-full bg-black/40 border border-white/15 px-4 py-2.5 text-sm text-white focus:border-[#F4C430] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="City"
                  value={profileForm.default_city}
                  onChange={(e) => setProfileForm({ ...profileForm, default_city: e.target.value })}
                  className="bg-black/40 border border-white/15 px-4 py-2.5 text-sm text-white focus:border-[#F4C430] focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="Pincode"
                  value={profileForm.default_pincode}
                  onChange={(e) => setProfileForm({ ...profileForm, default_pincode: e.target.value })}
                  className="bg-black/40 border border-white/15 px-4 py-2.5 text-sm text-white focus:border-[#F4C430] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-6 py-3 bg-[#F4C430] text-[#120e0a] text-xs uppercase tracking-widest font-bold hover:bg-white transition-colors disabled:opacity-50"
              >
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </form>

            <form onSubmit={handleChangePassword} className="space-y-4 pt-6 border-t border-white/10">
              <h3 className="text-xs uppercase tracking-[0.25em] text-white/60 font-bold">
                Update Password
              </h3>
              {passwordMsg && (
                <p
                  className={`text-sm p-3 border ${
                    passwordMsg.type === 'success'
                      ? 'border-[#F4C430]/40 bg-[#F4C430]/10 text-[#F4C430]'
                      : 'border-red-500/40 bg-red-950/40 text-red-300'
                  }`}
                >
                  {passwordMsg.text}
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="password"
                  required
                  placeholder="Current Password"
                  value={passwordForm.old_password}
                  onChange={(e) => setPasswordForm({ ...passwordForm, old_password: e.target.value })}
                  className="bg-black/40 border border-white/15 px-4 py-2.5 text-sm text-white focus:border-[#F4C430] focus:outline-none"
                />
                <input
                  type="password"
                  required
                  placeholder="New Password"
                  value={passwordForm.new_password}
                  onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })}
                  className="bg-black/40 border border-white/15 px-4 py-2.5 text-sm text-white focus:border-[#F4C430] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={savingPassword}
                className="px-6 py-3 border border-[#F4C430] text-[#F4C430] text-xs uppercase tracking-widest font-bold hover:bg-[#F4C430] hover:text-[#120e0a] transition-colors disabled:opacity-50"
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
