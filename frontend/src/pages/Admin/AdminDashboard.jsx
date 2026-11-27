import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  FiPackage,
  FiCalendar,
  FiUsers,
  FiDatabase,
  FiSearch,
  FiPlus,
  FiUser,
  FiCheckCircle,
  FiClock,
  FiTrendingUp,
  FiChevronDown,
  FiArrowLeft,
  FiLogOut,
  FiMenu,
  FiX,
} from 'react-icons/fi';
import { api } from '../../api';
import { resolveImageSrc } from '../../utils/image';

const OCCASION_OPTIONS = [
  { value: 'diwali', label: 'Diwali' },
  { value: 'anniversary', label: 'Anniversary' },
  { value: 'corporate', label: 'Corporate' },
  { value: 'wedding', label: 'Wedding' },
  { value: 'birthday', label: 'Birthday' },
  { value: 'general', label: 'General' },
];

function AdminDashboard() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [curations, setCurations] = useState([]);
  const [hampers, setHampers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [statsData, setStatsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingBulk, setSavingBulk] = useState(false);
  const [creatingItem, setCreatingItem] = useState(false);
  const [error, setError] = useState('');
  const [modalError, setModalError] = useState('');
  const [userOrdersError, setUserOrdersError] = useState({});
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [addType, setAddType] = useState('product');
  const [newItem, setNewItem] = useState({
    name: '',
    description: '',
    price: '',
    stock_quantity: 10,
    image_url: '',
    category: '',
    origin: '',
    occasion: 'general',
    contents: '',
    badge_text: '',
    tagline: '',
    features: '',
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null);
  const [expandedUser, setExpandedUser] = useState(null);
  const [userOrders, setUserOrders] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [currentFilter, setCurrentFilter] = useState('All');
  const [saveStatus, setSaveStatus] = useState({ type: '', message: '', id: null });
  const [pendingChanges, setPendingChanges] = useState({});
  const statusTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    };
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const res = await api.get('auth/admin/stats/');
      setStatsData(res);
    } catch (err) {
      console.error('Failed to fetch imperial metrics:', err.message);
    }
  }, []);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await api.get('catalog/categories/');
      const list = Array.isArray(res) ? res : res?.results || [];
      setCategories(list);
      if (list.length > 0) {
        setNewItem((prev) => (prev.category ? prev : { ...prev, category: list[0].id }));
      }
    } catch (err) {
      console.error('Failed to fetch categories:', err.message);
    }
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (activeTab === 'orders') {
        const res = await api.get('orders/admin/all/');
        setOrders(res?.results || res || []);
      } else if (activeTab === 'reservations') {
        const res = await api.get('reservations/admin/all/');
        setReservations(res?.results || res || []);
      } else if (activeTab === 'patrons') {
        const res = await api.get('auth/admin/users/');
        setUsers(res?.results || res || []);
      } else if (activeTab === 'vault') {
        const [prodRes, curRes, hamRes] = await Promise.all([
          api.get('catalog/admin/products/'),
          api.get('catalog/admin/curations/'),
          api.get('catalog/admin/gifts/'),
        ]);
        setProducts(prodRes?.results || prodRes || []);
        setCurations(curRes?.results || curRes || []);
        setHampers(hamRes?.results || hamRes || []);
      }
    } catch (err) {
      setError(err.message || 'The decree retrieval failed. Check your imperial credentials.');
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    fetchData();
    if (activeTab === 'vault' && categories.length === 0) {
      fetchCategories();
    }
    setCurrentFilter('All');
  }, [activeTab, fetchData, fetchCategories, categories.length]);

  const handleAddItem = async (e) => {
    e.preventDefault();
    setCreatingItem(true);
    setModalError('');
    try {
      let endpoint = '';
      const formData = new FormData();
      formData.append('name', newItem.name);
      formData.append('description', newItem.description);
      formData.append('price', newItem.price);
      formData.append('stock_quantity', newItem.stock_quantity);
      if (newItem.image_url) formData.append('image_url', newItem.image_url);

      if (addType === 'product') {
        endpoint = 'catalog/admin/products/create/';
        formData.append('category', newItem.category);
        formData.append('origin', newItem.origin);
      } else if (addType === 'curation') {
        endpoint = 'catalog/admin/curations/create/';
        formData.append('tagline', newItem.tagline);
        formData.append('badge_text', newItem.badge_text);
        const features = newItem.features
          ? newItem.features.split(',').map((f) => f.trim()).filter(Boolean)
          : [];
        formData.append('features', JSON.stringify(features));
      } else if (addType === 'hamper') {
        endpoint = 'catalog/admin/gifts/create/';
        formData.append('occasion', newItem.occasion || 'general');
        formData.append('badge_text', newItem.badge_text);
        const contentsList = newItem.contents
          ? newItem.contents.split(',').map((c) => c.trim()).filter(Boolean)
          : [];
        formData.append('contents', JSON.stringify(contentsList));
      }

      if (selectedFile) {
        formData.append('image', selectedFile);
      }

      await api.post(endpoint, formData);
      setShowAddModal(false);
      setSelectedFile(null);
      setModalError('');
      setNewItem({
        name: '',
        description: '',
        price: '',
        stock_quantity: 10,
        image_url: '',
        category: categories[0]?.id || '',
        origin: '',
        occasion: 'general',
        contents: '',
        badge_text: '',
        tagline: '',
        features: '',
      });
      fetchData();
      fetchStats();
    } catch (err) {
      setModalError(err.message || 'Failed to inscribe the new item into the vault.');
    } finally {
      setCreatingItem(false);
    }
  };

  const updateOrderStatus = async (orderNumber, field, value) => {
    try {
      await api.put(`orders/admin/${orderNumber}/`, { [field]: value });
      fetchData();
      fetchStats();
    } catch (err) {
      setError(err.message || 'Failed to update order status.');
    }
  };

  const updateReservationStatus = async (code, value) => {
    try {
      await api.put(`reservations/admin/${code}/`, { status: value });
      fetchData();
      fetchStats();
    } catch (err) {
      setError(err.message || 'Failed to update reservation status.');
    }
  };

  const handleFieldChange = (type, id, field, value) => {
    const key = `${type}-${id}`;
    setPendingChanges((prev) => ({
      ...prev,
      [key]: { ...prev[key], type, id, [field]: value },
    }));
  };

  const handleBulkUpdate = async () => {
    setSavingBulk(true);
    setError('');
    try {
      const updates = Object.values(pendingChanges).map((entry) => {
        const cleaned = { ...entry };
        if (cleaned.stock_quantity === '' || cleaned.stock_quantity === undefined) {
          delete cleaned.stock_quantity;
        } else {
          cleaned.stock_quantity = Math.max(0, parseInt(cleaned.stock_quantity, 10) || 0);
        }
        if (cleaned.price === '' || cleaned.price === undefined) {
          delete cleaned.price;
        } else {
          const parsedPrice = parseFloat(cleaned.price);
          if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
            throw new Error('All edited prices must be valid non-negative numbers.');
          }
          cleaned.price = parsedPrice;
        }
        return cleaned;
      });
      const validUpdates = updates.filter((u) => 'stock_quantity' in u || 'price' in u);
      if (validUpdates.length === 0) {
        setPendingChanges({});
        return;
      }
      await Promise.all(
        validUpdates.map(({ type, id, ...data }) => {
          const endpoint =
            type === 'product'
              ? `catalog/admin/products/${id}/`
              : type === 'curation'
              ? `catalog/admin/curations/${id}/`
              : `catalog/admin/gifts/${id}/`;
          return api.patch(endpoint, data);
        })
      );
      setPendingChanges({});
      setSaveStatus({ type: 'success', message: 'All Changes Saved', id: 'bulk' });
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
      statusTimerRef.current = setTimeout(
        () => setSaveStatus({ type: '', message: '', id: null }),
        3000
      );
      fetchData();
      fetchStats();
    } catch (err) {
      setError('Bulk update failed: ' + err.message);
    } finally {
      setSavingBulk(false);
    }
  };

  const updateVaultItem = async (type, id, field, value) => {
    const itemId = `${type}-${id}`;
    try {
      setSaveStatus({ type: 'saving', message: 'Saving...', id: itemId });
      const endpoint =
        type === 'product'
          ? `catalog/admin/products/${id}/`
          : type === 'curation'
          ? `catalog/admin/curations/${id}/`
          : `catalog/admin/gifts/${id}/`;
      await api.patch(endpoint, { [field]: value });
      setSaveStatus({ type: 'success', message: 'Saved', id: itemId });
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
      statusTimerRef.current = setTimeout(
        () => setSaveStatus((prev) => (prev.id === itemId ? { type: '', message: '', id: null } : prev)),
        2000
      );
      fetchData();
      fetchStats();
    } catch (err) {
      setSaveStatus({ type: 'error', message: 'Failed', id: itemId });
      setError(err.message || 'Failed to update vault item.');
    }
  };

  const allVaultItems = useMemo(
    () => [
      ...products.map((p) => ({ ...p, type: 'product' })),
      ...curations.map((c) => ({ ...c, type: 'curation', category_name: 'Curation' })),
      ...hampers.map((h) => ({ ...h, type: 'hamper', category_name: 'Gift Hamper' })),
    ],
    [products, curations, hampers]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return allVaultItems.filter((item) => {
      const matchesSearch =
        item.name?.toLowerCase().includes(q) || item.category_name?.toLowerCase().includes(q);
      if (!matchesSearch) return false;
      if (currentFilter === 'All') return true;
      if (currentFilter === 'Royal Menu') {
        return ['Heritage Teas', 'Coffee Roasts', 'Savory Snacks', 'Royal Sweets', 'Shade-Grown Coffees', 'Namkeen & Snacks', 'Mithai & Sweets'].includes(
          item.category_name
        );
      }
      if (currentFilter === 'Curations') return item.type === 'curation';
      if (currentFilter === 'Estate Vault') return item.category_name === 'The Estate Vault';
      if (currentFilter === 'Gift Hamper') return item.type === 'hamper';
      return item.category_name === currentFilter;
    });
  }, [allVaultItems, searchQuery, currentFilter]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return (Array.isArray(orders) ? orders : []).filter((o) => {
      const matchesSearch =
        o.order_number?.toLowerCase().includes(q) || o.patron_name?.toLowerCase().includes(q);
      const matchesFilter =
        currentFilter === 'All' ||
        o.status?.toLowerCase() === currentFilter.toLowerCase() ||
        (currentFilter === 'Completed' && o.status === 'delivered') ||
        (currentFilter === 'Pending' && ['placed', 'confirmed', 'preparing', 'shipped', 'out_for_delivery'].includes(o.status));
      return matchesSearch && matchesFilter;
    });
  }, [orders, searchQuery, currentFilter]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return (Array.isArray(users) ? users : []).filter(
      (u) =>
        u.username?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        `${u.first_name} ${u.last_name}`.toLowerCase().includes(q)
    );
  }, [users, searchQuery]);

  const filteredReservations = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return (Array.isArray(reservations) ? reservations : []).filter((r) => {
      const matchesSearch =
        r.confirmation_code?.toLowerCase().includes(q) || r.patron_name?.toLowerCase().includes(q);
      const matchesFilter =
        currentFilter === 'All' || r.status?.toLowerCase() === currentFilter.toLowerCase();
      return matchesSearch && matchesFilter;
    });
  }, [reservations, searchQuery, currentFilter]);

  const toggleUserOrders = async (userId) => {
    if (expandedUser === userId) {
      setExpandedUser(null);
      return;
    }
    setExpandedUser(userId);
    if (!userOrders[userId]) {
      setUserOrdersError((prev) => ({ ...prev, [userId]: '' }));
      try {
        const res = await api.get(`orders/admin/user/${userId}/`);
        setUserOrders((prev) => ({ ...prev, [userId]: res?.results || res || [] }));
      } catch (err) {
        setUserOrdersError((prev) => ({
          ...prev,
          [userId]: err.message || 'Unable to load patron history.',
        }));
      }
    }
  };

  const stats = [
    { label: 'Royal Revenue', value: statsData?.total_revenue || '₹0', icon: <FiTrendingUp />, delta: statsData?.revenue_delta || '---' },
    { label: 'Active Decrees', value: statsData?.active_decrees || 0, icon: <FiPackage />, delta: 'Live' },
    { label: 'Haveli Occupancy', value: statsData?.haveli_occupancy || '0%', icon: <FiCalendar />, delta: statsData?.occupancy_delta || '---' },
    { label: 'Vault Reserves', value: statsData?.vault_reserves || '0 items', icon: <FiDatabase />, delta: 'Stable' },
    { label: 'Royal Patrons', value: statsData?.total_patrons ?? '0', icon: <FiUsers />, delta: 'Verified' },
  ];

  return (
    <div className="flex min-h-screen bg-[#0a0806] text-amber-50 selection:bg-[#F4C430] selection:text-black font-space">
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/70 z-20 md:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`w-64 lg:w-72 bg-[#0c0a08] border-r border-[#F4C430]/10 flex flex-col fixed h-screen z-30 transition-transform duration-300 ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="p-8 pb-10 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 bg-[#F4C430] rounded-sm transform rotate-45 flex items-center justify-center">
                <span className="transform -rotate-45 text-black font-bold text-xs">HB</span>
              </div>
              <h2 className="text-xl font-bold tracking-widest text-[#F4C430] uppercase">Heritage</h2>
            </div>
            <p className="text-[10px] tracking-[0.3em] text-gray-500 uppercase ml-11">Royal Registry</p>
          </div>
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setMobileSidebarOpen(false)}
            className="md:hidden text-gray-400 hover:text-white p-1"
          >
            <FiX className="text-xl" />
          </button>
        </div>

        <nav className="flex-1 relative">
          <SidebarItem id="orders" label="Patron Orders" icon={<FiPackage />} activeTab={activeTab} setActiveTab={(t) => { setActiveTab(t); setMobileSidebarOpen(false); }} />
          <SidebarItem id="reservations" label="Reservations" icon={<FiCalendar />} activeTab={activeTab} setActiveTab={(t) => { setActiveTab(t); setMobileSidebarOpen(false); }} />
          <SidebarItem id="patrons" label="Royal Patrons" icon={<FiUsers />} activeTab={activeTab} setActiveTab={(t) => { setActiveTab(t); setMobileSidebarOpen(false); }} />
          <SidebarItem id="vault" label="Vault Catalog" icon={<FiDatabase />} activeTab={activeTab} setActiveTab={(t) => { setActiveTab(t); setMobileSidebarOpen(false); }} />
        </nav>

        <div className="p-6 border-t border-[#F4C430]/10">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-3 text-gray-400 hover:text-[#F4C430] transition-colors text-sm font-medium w-full group mb-4 px-2"
          >
            <FiArrowLeft className="group-hover:-translate-x-1 transition-transform" />
            <span>Return to Estate</span>
          </button>

          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-3 text-red-400/80 hover:text-red-400 transition-colors text-sm font-medium w-full group mb-6 px-2"
          >
            <FiLogOut className="group-hover:translate-x-1 transition-transform" />
            <span>Sign Out Registry</span>
          </button>

          <div className="flex items-center gap-4 bg-[#17130e] p-4 rounded-xl border border-[#F4C430]/10">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#F4C430] to-[#b58e1d] flex items-center justify-center text-black">
              <FiUser />
            </div>
            <div>
              <p className="text-sm font-bold">The Archivist</p>
              <p className="text-[10px] text-gray-500">Super Admin</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 md:ml-64 lg:ml-72 p-4 sm:p-8 pt-6 md:pt-10 min-w-0">
        <header className="flex flex-wrap justify-between items-end gap-6 mb-10">
          <div className="flex items-start gap-4">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileSidebarOpen(true)}
              className="md:hidden mt-1 p-2 rounded-lg bg-[#17130e] border border-[#F4C430]/20 text-[#F4C430]"
            >
              <FiMenu className="text-xl" />
            </button>
            <div>
            <h1 className="text-3xl md:text-[2.5rem] font-bold text-white mb-2 tracking-tight">
              {activeTab === 'orders'
                ? 'Patron Orders'
                : activeTab === 'reservations'
                ? 'Haveli Reservations'
                : activeTab === 'patrons'
                ? 'Royal Patrons'
                : 'Vault Inventory'}
            </h1>
              <p className="text-gray-500 text-sm italic">
                &quot;The digital echoes of heritage, managed with precision.&quot;
              </p>
            </div>
          </div>

          <div className="relative group">
            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-[#F4C430]" />
            <input
              type="text"
              aria-label="Search registry"
              placeholder="Search the registry..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-[#120e0a] border border-[#F4C430]/15 rounded-full py-2.5 pl-11 pr-6 text-sm outline-none focus:border-[#F4C430]/40 w-64"
            />
          </div>
        </header>

        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-10">
          {stats.map((stat, idx) => (
            <div
              key={idx}
              className="bg-[#17130e] border border-[#F4C430]/15 p-5 rounded-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-4 text-[#F4C430]/20 text-3xl">{stat.icon}</div>
              <p className="text-gray-400 text-xs font-medium tracking-widest uppercase mb-3">
                {stat.label}
              </p>
              <div className="flex items-end justify-between">
                <h3 className="text-2xl font-bold text-white">{stat.value}</h3>
                <span className="text-[10px] bg-[#F4C430]/10 text-[#F4C430] px-2 py-1 rounded-md font-bold">
                  {stat.delta}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Main Feed */}
        <div className="bg-[#120e0a] rounded-3xl p-6 md:p-8 border border-[#F4C430]/10 relative">
          {error && (
            <div className="bg-red-950/40 border border-red-500/30 p-4 rounded-xl text-red-200 mb-6 flex items-center justify-between gap-4">
              <p className="text-sm font-medium">{error}</p>
              <button type="button" onClick={() => setError('')} className="text-xs underline">
                Dismiss
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <div className="flex flex-wrap gap-2">
              {(activeTab === 'orders'
                ? ['All', 'Pending', 'Completed', 'Cancelled']
                : activeTab === 'reservations'
                ? ['All', 'Pending', 'Confirmed', 'Cancelled']
                : activeTab === 'patrons'
                ? ['All']
                : ['All', 'Royal Menu', 'Curations', 'Estate Vault', 'Gift Hamper']
              ).map((filter) => (
                <button
                  type="button"
                  key={filter}
                  onClick={() => setCurrentFilter(filter)}
                  className={`px-4 py-1.5 text-xs rounded-full border transition-colors ${
                    currentFilter === filter
                      ? 'border-[#F4C430] bg-[#F4C430]/15 text-[#F4C430]'
                      : 'border-white/10 bg-white/5 hover:bg-white/10 text-gray-400'
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>

            {activeTab === 'vault' && (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setModalError('');
                    setSelectedFile(null);
                    setShowAddModal(true);
                  }}
                  className="flex items-center gap-2 text-xs px-5 py-2 rounded-full border border-[#F4C430]/35 text-[#F4C430] hover:bg-[#F4C430]/10"
                >
                  <FiPlus /> Add New Item
                </button>
                <button
                  type="button"
                  onClick={handleBulkUpdate}
                  disabled={savingBulk || Object.keys(pendingChanges).length === 0}
                  className={`flex items-center gap-2 text-xs px-5 py-2 rounded-full border transition-all ${
                    Object.keys(pendingChanges).length > 0
                      ? 'bg-[#F4C430] text-black border-[#F4C430]'
                      : 'bg-white/5 border-white/10 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  <FiCheckCircle />{' '}
                  {savingBulk
                    ? 'Saving...'
                    : `Save Changes${
                        Object.keys(pendingChanges).length > 0
                          ? ` (${Object.keys(pendingChanges).length})`
                          : ''
                      }`}
                </button>
              </div>
            )}
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="w-10 h-10 border-2 border-[#F4C430]/20 border-t-[#F4C430] rounded-full animate-spin" />
              <p className="text-gray-500 text-sm font-medium uppercase tracking-widest">
                Consulting the Archives...
              </p>
            </div>
          ) : (
            <div className="space-y-3 overflow-x-auto pb-2">
              {activeTab === 'orders' && (
                <div className="min-w-[680px] space-y-3">
                  {filteredOrders.length > 0 ? (
                    filteredOrders.map((order, idx) => (
                      <div
                        key={order.order_number}
                        className="bg-[#17130e]/60 border border-white/5 hover:border-[#F4C430]/20 rounded-2xl overflow-hidden"
                      >
                        <div
                          className="grid grid-cols-[1fr_2fr_1fr_1.5fr_1.5fr_0.5fr] items-center gap-4 p-5 cursor-pointer"
                          onClick={() =>
                            setExpandedRow(expandedRow === order.order_number ? null : order.order_number)
                          }
                        >
                          <div className="font-mono text-xs text-[#F4C430]">#{order.order_number}</div>
                          <div>
                            <p className="text-sm font-bold text-white">{order.patron_name}</p>
                            <p className="text-[10px] text-gray-500 uppercase tracking-widest">
                              Patron #{idx + 1}
                            </p>
                          </div>
                          <div className="font-bold text-sm">₹{order.total}</div>
                          <div>
                            <select
                              aria-label={`Payment status for ${order.order_number}`}
                              value={order.payment_status}
                              onChange={(e) =>
                                updateOrderStatus(order.order_number, 'payment_status', e.target.value)
                              }
                              onClick={(e) => e.stopPropagation()}
                              className="bg-[#120e0a] border border-white/10 text-[11px] font-bold uppercase tracking-widest text-[#F4C430] p-1.5 rounded"
                            >
                              <option value="pending">Pending</option>
                              <option value="paid">Paid</option>
                              <option value="failed">Failed</option>
                              <option value="refunded">Refunded</option>
                            </select>
                          </div>
                          <div className="flex justify-end">
                            <select
                              aria-label={`Order status for ${order.order_number}`}
                              value={order.status}
                              onChange={(e) =>
                                updateOrderStatus(order.order_number, 'status', e.target.value)
                              }
                              onClick={(e) => e.stopPropagation()}
                              className="bg-[#120e0a] text-[10px] font-bold uppercase tracking-widest px-3 py-2 rounded-full border border-[#F4C430]/30 text-[#F4C430]"
                            >
                              <option value="placed">Placed</option>
                              <option value="confirmed">Confirmed</option>
                              <option value="preparing">Preparing</option>
                              <option value="shipped">Shipped</option>
                              <option value="out_for_delivery">Out for Delivery</option>
                              <option value="delivered">Delivered</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                          </div>
                          <div className="text-gray-500 flex justify-center">
                            <FiChevronDown
                              className={`transition-transform duration-200 ${
                                expandedRow === order.order_number ? 'rotate-180' : ''
                              }`}
                            />
                          </div>
                        </div>

                        {expandedRow === order.order_number && (
                          <div className="border-t border-[#F4C430]/10 bg-black/25 p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="space-y-3">
                              <p className="text-[10px] uppercase tracking-[0.2em] text-[#F4C430] font-bold opacity-70">
                                Imperial Provisions
                              </p>
                              {(order.items || []).map((item, i) => (
                                <div
                                  key={i}
                                  className="flex justify-between items-center bg-white/[0.03] p-3 border border-white/[0.06]"
                                >
                                  <div className="flex items-center gap-3">
                                    <span className="px-2 py-1 rounded bg-[#F4C430]/10 text-[10px] font-bold text-[#F4C430]">
                                      {item.quantity}x
                                    </span>
                                    <p className="text-sm font-medium text-white/85">{item.product_name}</p>
                                  </div>
                                  <p className="text-sm font-mono text-[#F4C430]">₹{item.product_price}</p>
                                </div>
                              ))}
                            </div>
                            <div className="space-y-4">
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <p className="text-[10px] text-gray-500 uppercase mb-1">Contact</p>
                                  <p className="text-sm border-l-2 border-[#F4C430]/30 pl-3">{order.phone}</p>
                                </div>
                                <div>
                                  <p className="text-[10px] text-gray-500 uppercase mb-1">Method</p>
                                  <p className="text-sm border-l-2 border-[#F4C430]/30 pl-3 uppercase">
                                    {order.payment_method}
                                  </p>
                                </div>
                              </div>
                              <div>
                                <p className="text-[10px] text-gray-500 uppercase mb-1">Address</p>
                                <p className="text-sm text-white/75 italic">
                                  {order.address}, {order.city} - {order.pincode}
                                </p>
                              </div>
                              {order.special_instructions && (
                                <p className="text-xs bg-[#F4C430]/5 p-3 border-l-2 border-[#F4C430] italic">
                                  &quot;{order.special_instructions}&quot;
                                </p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-16 text-gray-500">No matching orders found.</div>
                  )}
                </div>
              )}

              {activeTab === 'reservations' && (
                <div className="min-w-[680px] space-y-3">
                  {filteredReservations.length > 0 ? (
                    filteredReservations.map((res) => (
                      <div
                        key={res.confirmation_code}
                        className="grid grid-cols-[1fr_2fr_2fr_1.5fr_1.5fr] items-center gap-4 p-5 bg-[#17130e]/60 border border-white/5 rounded-2xl"
                      >
                        <div className="font-mono text-xs text-[#F4C430]">{res.confirmation_code}</div>
                        <div>
                          <p className="text-sm font-bold text-white">{res.patron_name}</p>
                          <p className="text-[10px] text-gray-500">{res.phone}</p>
                        </div>
                        <div className="text-xs">
                          <p className="text-gray-300 font-medium flex items-center gap-2">
                            <FiCalendar className="text-[#F4C430]" /> {res.date}
                          </p>
                          <p className="text-gray-500 flex items-center gap-2 mt-1">
                            <FiClock className="text-[#F4C430]/50" /> {res.time_or_duration}
                          </p>
                        </div>
                        <div className="text-[10px] font-bold uppercase tracking-widest text-gray-300 bg-white/5 py-1.5 px-3 rounded-md w-fit">
                          {res.scope}
                        </div>
                        <div className="flex justify-end">
                          <select
                            aria-label={`Reservation status for ${res.confirmation_code}`}
                            value={res.status}
                            onChange={(e) =>
                              updateReservationStatus(res.confirmation_code, e.target.value)
                            }
                            className="bg-[#120e0a] text-[10px] font-bold uppercase tracking-widest px-3 py-2 rounded-full border border-[#F4C430]/30 text-[#F4C430]"
                          >
                            <option value="pending">Pending</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-16 text-gray-500">No reservations found.</div>
                  )}
                </div>
              )}

              {activeTab === 'patrons' && (
                <div className="min-w-[680px] space-y-3">
                  {filteredUsers.length > 0 ? (
                    filteredUsers.map((u) => (
                      <div
                        key={u.id}
                        className="bg-[#17130e]/60 border border-white/5 rounded-2xl overflow-hidden"
                      >
                        <div
                          className="grid grid-cols-[0.5fr_2fr_1.5fr_1fr_1fr_0.5fr] items-center gap-4 p-5 cursor-pointer"
                          onClick={() => toggleUserOrders(u.id)}
                        >
                          <div className="w-9 h-9 rounded-full bg-[#F4C430]/10 flex items-center justify-center text-[#F4C430]">
                            <FiUser />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-white truncate">
                              {u.first_name} {u.last_name} ({u.username})
                            </p>
                            <p className="text-[10px] text-gray-500 truncate">{u.email}</p>
                          </div>
                          <div className="text-xs text-gray-400">Joined: {u.date_joined}</div>
                          <div className="text-center">
                            <p className="text-[10px] text-gray-500 uppercase">Orders</p>
                            <p className="font-mono text-[#F4C430]">{u.order_count}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] text-gray-500 uppercase">Treasury</p>
                            <p className="font-mono text-white font-bold">₹{u.total_spent}</p>
                          </div>
                          <div className="text-gray-500 flex justify-center">
                            <FiChevronDown
                              className={`transition-transform duration-200 ${
                                expandedUser === u.id ? 'rotate-180' : ''
                              }`}
                            />
                          </div>
                        </div>

                        {expandedUser === u.id && (
                          <div className="border-t border-[#F4C430]/10 bg-black/25 p-6">
                            <h4 className="text-[10px] uppercase tracking-[0.2em] text-[#F4C430] font-bold opacity-70 mb-3">
                              Official Purchase Ledger
                            </h4>
                            {userOrdersError[u.id] ? (
                              <p className="text-xs text-red-400">{userOrdersError[u.id]}</p>
                            ) : userOrders[u.id] ? (
                              userOrders[u.id].length > 0 ? (
                                <div className="space-y-2">
                                  {userOrders[u.id].map((order) => (
                                    <div
                                      key={order.order_number}
                                      className="flex justify-between items-center bg-white/[0.03] p-3 border border-white/[0.06] rounded-xl"
                                    >
                                      <div>
                                        <span className="text-xs font-mono text-[#F4C430] mr-4">
                                          {order.order_number}
                                        </span>
                                        <span className="text-xs text-gray-400 uppercase">
                                          {order.status}
                                        </span>
                                      </div>
                                      <span className="font-mono text-white font-bold">₹{order.total}</span>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-xs text-gray-500 italic">No purchase history found.</p>
                              )
                            ) : (
                              <p className="text-xs text-gray-500">Loading patron orders...</p>
                            )}
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-16 text-gray-500">No patrons found.</div>
                  )}
                </div>
              )}

              {activeTab === 'vault' && (
                <div className="min-w-[740px]">
                  <div className="grid grid-cols-12 gap-4 px-6 py-3 border-b border-[#F4C430]/15 text-[10px] uppercase tracking-[0.2em] font-bold text-gray-500 mb-3">
                    <div className="col-span-1">SR.</div>
                    <div className="col-span-4">Heritage Item</div>
                    <div className="col-span-2">Collection</div>
                    <div className="col-span-1 text-center">Stock</div>
                    <div className="col-span-2 text-right">Value</div>
                    <div className="col-span-2 text-right">Status</div>
                  </div>

                  {filteredItems.length > 0 ? (
                    filteredItems.map((item, idx) => (
                      <div
                        key={`${item.type}-${item.id}`}
                        className="grid grid-cols-12 gap-4 px-6 py-4 mb-2 bg-[#17130e] border border-white/[0.05] rounded-xl items-center"
                      >
                        <div className="col-span-1 font-mono text-xs text-[#F4C430] opacity-60">
                          {idx + 1}
                        </div>
                        <div className="col-span-4 flex items-center gap-3">
                          <img
                            src={resolveImageSrc(item.display_image || item.image || item.image_url)}
                            alt={item.name}
                            loading="lazy"
                            decoding="async"
                            className="w-10 h-10 rounded-lg object-cover border border-[#F4C430]/20 flex-shrink-0"
                            onError={(e) => {
                              e.currentTarget.src = '/images/loose_tea_leaves.webp';
                            }}
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-white truncate">{item.name}</p>
                            <p className="text-[10px] text-gray-500 truncate">
                              {item.description || item.tagline}
                            </p>
                          </div>
                        </div>
                        <div className="col-span-2">
                          <span className="px-2 py-1 bg-white/[0.04] rounded text-[10px] uppercase font-bold text-gray-300">
                            {item.category_name}
                          </span>
                        </div>
                        <div className="col-span-1 text-center">
                          <input
                            type="number"
                            min="0"
                            aria-label={`Stock for ${item.name}`}
                            value={
                              pendingChanges[`${item.type}-${item.id}`]?.stock_quantity ??
                              item.stock_quantity ??
                              10
                            }
                            onChange={(e) =>
                              handleFieldChange(
                                item.type,
                                item.id,
                                'stock_quantity',
                                e.target.value
                              )
                            }
                            className="bg-transparent font-mono font-bold w-14 outline-none border-b border-white/10 focus:border-[#F4C430] text-center text-white"
                          />
                        </div>
                        <div className="col-span-2 flex justify-end items-center gap-1">
                          <span className="text-sm text-gray-500">₹</span>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            aria-label={`Price for ${item.name}`}
                            value={pendingChanges[`${item.type}-${item.id}`]?.price ?? item.price}
                            onChange={(e) =>
                              handleFieldChange(item.type, item.id, 'price', e.target.value)
                            }
                            className="bg-transparent font-mono font-bold w-24 outline-none border-b border-white/10 focus:border-[#F4C430] text-right text-white"
                          />
                        </div>
                        <div className="col-span-2 flex justify-end items-center gap-2">
                          {saveStatus.id === `${item.type}-${item.id}` && saveStatus.message && (
                            <span className="text-[10px] text-[#F4C430] uppercase tracking-wider">
                              {saveStatus.message}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              updateVaultItem(
                                item.type,
                                item.id,
                                item.type === 'product' ? 'is_available' : 'is_active',
                                !(item.is_available ?? item.is_active)
                              )
                            }
                            className={`px-3 py-1 text-[10px] uppercase tracking-widest font-bold rounded-full ${
                              item.is_available ?? item.is_active
                                ? 'bg-green-500/15 text-green-400'
                                : 'bg-red-500/15 text-red-400'
                            }`}
                          >
                            {item.is_available ?? item.is_active ? 'Live' : 'Hidden'}
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-16 text-gray-500">No items match your filter.</div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {saveStatus.message && saveStatus.id === 'bulk' && (
          <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[100] px-8 py-3 bg-[#F4C430] text-black font-bold rounded-full shadow-2xl flex items-center gap-3">
            <FiCheckCircle className="text-xl" />
            <span className="text-sm">{saveStatus.message}</span>
          </div>
        )}

        {/* Add Item Modal */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <div className="relative w-full max-w-2xl bg-[#1a1510] border border-[#F4C430]/20 rounded-3xl overflow-hidden shadow-2xl">
              <div className="p-8 border-b border-[#F4C430]/10">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-headline font-bold text-white mb-1">
                      Inscribe New Heritage
                    </h2>
                    <p className="text-xs text-[#F4C430]/60 uppercase tracking-widest">
                      Adding to the Digital Vault
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close modal"
                    onClick={() => {
                      setShowAddModal(false);
                      setSelectedFile(null);
                      setModalError('');
                    }}
                    className="p-2 hover:bg-white/5 rounded-full text-gray-400"
                  >
                    ✕
                  </button>
                </div>

                <div className="flex gap-2 mt-6">
                  {['product', 'curation', 'hamper'].map((type) => (
                    <button
                      type="button"
                      key={type}
                      onClick={() => {
                        setAddType(type);
                        setModalError('');
                      }}
                      className={`px-6 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest border ${
                        addType === type
                          ? 'bg-[#F4C430] text-black border-[#F4C430]'
                          : 'bg-white/5 border-white/10 text-gray-400'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {modalError && (
                <div className="mx-6 sm:mx-8 mt-4 bg-red-950/50 border border-red-500/40 p-3 rounded-xl text-red-200 text-xs">
                  {modalError}
                </div>
              )}

              <form onSubmit={handleAddItem} className="p-6 sm:p-8 space-y-5 max-h-[65vh] overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-[#F4C430]/70 font-bold block mb-1">
                      Item Name
                    </label>
                    <input
                      required
                      value={newItem.name}
                      onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-[#F4C430]"
                      placeholder="e.g. Imperial Darjeeling"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-[#F4C430]/70 font-bold block mb-1">
                      Price (₹)
                    </label>
                    <input
                      required
                      min="1"
                      step="0.01"
                      type="number"
                      value={newItem.price}
                      onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-[#F4C430]"
                      placeholder="1200"
                    />
                  </div>
                </div>

                {addType !== 'curation' && (
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-[#F4C430]/70 font-bold block mb-1">
                      Description
                    </label>
                    <textarea
                      required
                      value={newItem.description}
                      onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                      rows={2}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-[#F4C430]"
                      placeholder="Describe the lineage and flavor profile..."
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-[#F4C430]/70 font-bold block mb-1">
                      Image Source
                    </label>
                    <div className="flex gap-2 min-w-0">
                      <input
                        type="text"
                        value={newItem.image_url}
                        onChange={(e) => setNewItem({ ...newItem, image_url: e.target.value })}
                        className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-[#F4C430]"
                        placeholder="Image URL (Optional)"
                      />
                      <label className="cursor-pointer bg-[#F4C430]/10 border border-[#F4C430]/25 rounded-xl px-3 py-2.5 flex items-center justify-center hover:bg-[#F4C430]/20">
                        <FiPlus className="text-[#F4C430]" />
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => setSelectedFile(e.target.files[0])}
                          accept="image/*"
                        />
                      </label>
                    </div>
                    {selectedFile && (
                      <p className="text-[10px] text-[#F4C430] mt-1">Attached: {selectedFile.name}</p>
                    )}
                  </div>
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-[#F4C430]/70 font-bold block mb-1">
                      Initial Stock
                    </label>
                    <input
                      required
                      min="0"
                      type="number"
                      value={newItem.stock_quantity}
                      onChange={(e) => setNewItem({ ...newItem, stock_quantity: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-[#F4C430]"
                    />
                  </div>
                </div>

                {addType === 'product' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-[#F4C430]/70 font-bold block mb-1">
                        Category
                      </label>
                      <select
                        required
                        value={newItem.category}
                        onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                        className="w-full bg-[#120e0a] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                      >
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-[#F4C430]/70 font-bold block mb-1">
                        Origin Estate
                      </label>
                      <input
                        value={newItem.origin}
                        onChange={(e) => setNewItem({ ...newItem, origin: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                        placeholder="e.g. Assam, Darjeeling"
                      />
                    </div>
                  </div>
                )}

                {addType === 'curation' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-[#F4C430]/70 font-bold block mb-1">
                        Tagline
                      </label>
                      <input
                        value={newItem.tagline}
                        onChange={(e) => setNewItem({ ...newItem, tagline: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                        placeholder="Short hook text..."
                      />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-[#F4C430]/70 font-bold block mb-1">
                        Badge Text
                      </label>
                      <input
                        value={newItem.badge_text}
                        onChange={(e) => setNewItem({ ...newItem, badge_text: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                        placeholder="e.g. Royal Circle"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[10px] uppercase tracking-widest text-[#F4C430]/70 font-bold block mb-1">
                        Features (Comma Separated)
                      </label>
                      <input
                        value={newItem.features}
                        onChange={(e) => setNewItem({ ...newItem, features: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                        placeholder="Rare Teas, Brass Spoon..."
                      />
                    </div>
                  </div>
                )}

                {addType === 'hamper' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] uppercase tracking-widest text-[#F4C430]/70 font-bold block mb-1">
                          Occasion
                        </label>
                        <select
                          value={newItem.occasion}
                          onChange={(e) => setNewItem({ ...newItem, occasion: e.target.value })}
                          className="w-full bg-[#120e0a] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                        >
                          {OCCASION_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] uppercase tracking-widest text-[#F4C430]/70 font-bold block mb-1">
                          Badge Text
                        </label>
                        <input
                          value={newItem.badge_text}
                          onChange={(e) => setNewItem({ ...newItem, badge_text: e.target.value })}
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                          placeholder="e.g. Limited Edition"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-[#F4C430]/70 font-bold block mb-1">
                        Contents (Comma Separated)
                      </label>
                      <input
                        value={newItem.contents}
                        onChange={(e) => setNewItem({ ...newItem, contents: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                        placeholder="Zaffrani Chai 200g, Brass Kulhad Set"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={creatingItem}
                  className="w-full bg-[#F4C430] text-black py-4 rounded-xl font-bold uppercase tracking-[0.2em] text-xs hover:brightness-110 transition-all disabled:opacity-50"
                >
                  {creatingItem ? 'Consulting the Archives...' : 'Inscribe into Registry'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const SidebarItem = ({ id, label, icon, activeTab, setActiveTab }) => (
  <button
    type="button"
    onClick={() => setActiveTab(id)}
    className={`flex items-center gap-4 w-full px-6 py-4 transition-all duration-200 group relative ${
      activeTab === id ? 'text-[#F4C430] border-l-4 border-[#F4C430] bg-[#F4C430]/5' : 'text-gray-500 hover:text-gray-300'
    }`}
  >
    <div className="text-xl">{icon}</div>
    <span className="font-medium tracking-wide">{label}</span>
  </button>
);

export default AdminDashboard;
