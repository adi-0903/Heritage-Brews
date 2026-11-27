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
  FiCheckCircle,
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
      console.error('Failed to fetch metrics:', err.message);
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
      setError(err.message || 'Unable to retrieve records. Verify administrator permissions.');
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
      setModalError(err.message || 'Failed to add the item.');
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
      setSaveStatus({ type: 'success', message: 'All changes saved', id: 'bulk' });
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
      setError(err.message || 'Failed to update catalog item.');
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
    { label: 'Revenue', value: statsData?.total_revenue || '₹0' },
    { label: 'Active Orders', value: statsData?.active_decrees || 0 },
    { label: 'Occupancy', value: statsData?.haveli_occupancy || '0%' },
    { label: 'Catalog', value: statsData?.vault_reserves || '0 items' },
    { label: 'Patrons', value: statsData?.total_patrons ?? '0' },
  ];

  return (
    <div className="flex min-h-screen text-[#F3E6D2] font-body">
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-[#180407]/80 z-20 md:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`w-64 bg-gradient-to-b from-[#570B19] to-[#180407] border-r border-[#D5A044]/20 flex flex-col fixed h-screen z-30 transition-transform duration-200 ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="p-7 border-b border-[#D5A044]/16 flex items-start justify-between">
          <div>
            <h2 className="font-headline text-2xl font-normal text-[#D5A044]">Heritage Brews</h2>
            <p className="text-[10px] tracking-[0.22em] text-[#F3E6D2]/50 uppercase mt-1">
              Royal Registry
            </p>
          </div>
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setMobileSidebarOpen(false)}
            className="md:hidden text-[#D5A044]/70 hover:text-[#D5A044] p-1"
          >
            <FiX />
          </button>
        </div>

        <nav className="flex-1 py-4">
          <SidebarItem id="orders" label="Orders" icon={<FiPackage />} activeTab={activeTab} setActiveTab={(t) => { setActiveTab(t); setMobileSidebarOpen(false); }} />
          <SidebarItem id="reservations" label="Reservations" icon={<FiCalendar />} activeTab={activeTab} setActiveTab={(t) => { setActiveTab(t); setMobileSidebarOpen(false); }} />
          <SidebarItem id="patrons" label="Patrons" icon={<FiUsers />} activeTab={activeTab} setActiveTab={(t) => { setActiveTab(t); setMobileSidebarOpen(false); }} />
          <SidebarItem id="vault" label="Vault Catalog" icon={<FiDatabase />} activeTab={activeTab} setActiveTab={(t) => { setActiveTab(t); setMobileSidebarOpen(false); }} />
        </nav>

        <div className="p-6 border-t border-[#D5A044]/16 space-y-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-3 text-xs uppercase tracking-[0.16em] text-[#F3E6D2]/70 hover:text-[#D5A044] w-full py-1.5"
          >
            <FiArrowLeft />
            <span>Storefront</span>
          </button>
          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-3 text-xs uppercase tracking-[0.16em] text-[#F3E6D2]/55 hover:text-[#D5A044] w-full py-1.5"
          >
            <FiLogOut />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 md:ml-64 p-5 sm:p-8 lg:p-10 min-w-0">
        <header className="flex flex-wrap justify-between items-end gap-6 mb-8 pb-6 border-b border-[#D5A044]/20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileSidebarOpen(true)}
              className="md:hidden p-2 border border-[#D5A044]/30 text-[#D5A044]"
            >
              <FiMenu />
            </button>
            <h1 className="font-headline text-4xl font-normal text-[#D5A044]">
              {activeTab === 'orders'
                ? 'Orders'
                : activeTab === 'reservations'
                  ? 'Reservations'
                  : activeTab === 'patrons'
                    ? 'Patrons'
                    : 'Vault Catalog'}
            </h1>
          </div>

          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[#D5A044]/60" />
            <input
              type="text"
              aria-label="Search registry"
              placeholder="Search registry..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-[#180407] border border-[#D5A044]/30 py-2 pl-9 pr-4 text-sm text-[#F3E6D2] placeholder-[#F3E6D2]/35 outline-none focus:border-[#D5A044] focus:ring-0 w-60"
            />
          </div>
        </header>

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border border-[#D5A044]/22 bg-[#180407]/85 divide-y sm:divide-y-0 sm:divide-x divide-[#D5A044]/16 mb-10">
          {stats.map((stat, idx) => (
            <div key={idx} className="p-5">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/65 mb-2">
                {stat.label}
              </p>
              <p className="font-headline text-3xl text-[#F3E6D2] tabular-nums">{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Workspace */}
        <div className="hb-frame p-5 sm:p-7">
          {error && (
            <div className="border border-[#D5A044] p-4 mb-6 flex items-center justify-between gap-4 text-xs text-[#D5A044]">
              <span>{error}</span>
              <button type="button" onClick={() => setError('')} className="underline uppercase">
                Dismiss
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-5 border-b border-[#D5A044]/16">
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
                  className={`px-3.5 py-1.5 text-[11px] uppercase tracking-[0.14em] border transition-colors ${
                    currentFilter === filter
                      ? 'hb-btn-gold border-transparent font-semibold'
                      : 'border-[#D5A044]/28 text-[#F3E6D2]/75 hover:border-[#D5A044]'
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
                  className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] px-4 py-2 border border-[#D5A044]/40 text-[#D5A044] hover:border-[#D5A044]"
                >
                  <FiPlus /> Add Item
                </button>
                <button
                  type="button"
                  onClick={handleBulkUpdate}
                  disabled={savingBulk || Object.keys(pendingChanges).length === 0}
                  className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] px-4 py-2 hb-btn-gold font-semibold disabled:opacity-30"
                >
                  <FiCheckCircle />
                  {savingBulk
                    ? 'Saving...'
                    : `Save Changes${Object.keys(pendingChanges).length > 0 ? ` (${Object.keys(pendingChanges).length})` : ''}`}
                </button>
              </div>
            )}
          </div>

          {loading ? (
            <div className="py-16 text-center text-xs uppercase tracking-[0.2em] text-[#D5A044]/60">
              Loading records...
            </div>
          ) : (
            <div className="overflow-x-auto">
              {activeTab === 'orders' && (
                <div className="min-w-[680px] divide-y divide-[#D5A044]/14">
                  {filteredOrders.length > 0 ? (
                    filteredOrders.map((order) => (
                      <div key={order.order_number}>
                        <div
                          className="grid grid-cols-[1fr_2fr_1fr_1.5fr_1.5fr_0.5fr] items-center gap-4 py-4 px-2 cursor-pointer hover:bg-[#D5A044]/[0.04]"
                          onClick={() =>
                            setExpandedRow(expandedRow === order.order_number ? null : order.order_number)
                          }
                        >
                          <div className="font-mono text-xs text-[#D5A044]">{order.order_number}</div>
                          <div className="text-sm font-medium text-[#F3E6D2]">{order.patron_name}</div>
                          <div className="text-sm tabular-nums text-[#D5A044]">₹{order.total}</div>
                          <div>
                            <select
                              aria-label={`Payment status for ${order.order_number}`}
                              value={order.payment_status}
                              onChange={(e) => updateOrderStatus(order.order_number, 'payment_status', e.target.value)}
                              onClick={(e) => e.stopPropagation()}
                              className="bg-[#180407] border border-[#D5A044]/30 text-[#F3E6D2] text-xs py-1 px-2"
                            >
                              <option value="pending">Pending</option>
                              <option value="paid">Paid</option>
                              <option value="failed">Failed</option>
                              <option value="refunded">Refunded</option>
                            </select>
                          </div>
                          <div>
                            <select
                              aria-label={`Order status for ${order.order_number}`}
                              value={order.status}
                              onChange={(e) => updateOrderStatus(order.order_number, 'status', e.target.value)}
                              onClick={(e) => e.stopPropagation()}
                              className="bg-[#180407] border border-[#D5A044]/30 text-[#F3E6D2] text-xs py-1 px-2"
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
                          <div className="flex justify-center text-[#D5A044]/60">
                            <FiChevronDown className={expandedRow === order.order_number ? 'rotate-180' : ''} />
                          </div>
                        </div>

                        {expandedRow === order.order_number && (
                          <div className="bg-[#180407]/90 p-5 border-t border-[#D5A044]/14 grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                            <div className="space-y-2">
                              <p className="uppercase tracking-[0.16em] text-[#D5A044]/65">Items</p>
                              {(order.items || []).map((item, i) => (
                                <div key={i} className="flex justify-between py-1 border-b border-[#D5A044]/12">
                                  <span>{item.quantity}× {item.product_name}</span>
                                  <span className="tabular-nums text-[#D5A044]">₹{item.product_price}</span>
                                </div>
                              ))}
                            </div>
                            <div className="space-y-2">
                              <p><span className="text-[#D5A044]/65">Contact:</span> {order.phone}</p>
                              <p><span className="text-[#D5A044]/65">Method:</span> {order.payment_method?.toUpperCase()}</p>
                              <p><span className="text-[#D5A044]/65">Address:</span> {order.address}, {order.city} {order.pincode}</p>
                              {order.special_instructions && (
                                <p><span className="text-[#D5A044]/65">Note:</span> {order.special_instructions}</p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="py-12 text-center text-xs text-[#F3E6D2]/50">No matching orders found.</div>
                  )}
                </div>
              )}

              {activeTab === 'reservations' && (
                <div className="min-w-[680px] divide-y divide-[#D5A044]/14">
                  {filteredReservations.length > 0 ? (
                    filteredReservations.map((res) => (
                      <div key={res.confirmation_code} className="grid grid-cols-[1fr_2fr_2fr_1.5fr_1.5fr] items-center gap-4 py-4 px-2">
                        <div className="font-mono text-xs text-[#D5A044]">{res.confirmation_code}</div>
                        <div>
                          <p className="text-sm font-medium text-[#F3E6D2]">{res.patron_name}</p>
                          <p className="text-xs text-[#F3E6D2]/50">{res.phone}</p>
                        </div>
                        <div className="text-xs text-[#F3E6D2]/75">
                          <p>{res.date}</p>
                          <p>{res.time_or_duration}</p>
                        </div>
                        <div className="text-xs uppercase tracking-wider text-[#D5A044]/80">{res.scope}</div>
                        <div className="flex justify-end">
                          <select
                            aria-label={`Reservation status for ${res.confirmation_code}`}
                            value={res.status}
                            onChange={(e) => updateReservationStatus(res.confirmation_code, e.target.value)}
                            className="bg-[#180407] border border-[#D5A044]/30 text-[#F3E6D2] text-xs py-1 px-2"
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
                    <div className="py-12 text-center text-xs text-[#F3E6D2]/50">No reservations found.</div>
                  )}
                </div>
              )}

              {activeTab === 'patrons' && (
                <div className="min-w-[680px] divide-y divide-[#D5A044]/14">
                  {filteredUsers.length > 0 ? (
                    filteredUsers.map((u) => (
                      <div key={u.id}>
                        <div
                          className="grid grid-cols-[2fr_1.5fr_1fr_1fr_0.5fr] items-center gap-4 py-4 px-2 cursor-pointer hover:bg-[#D5A044]/[0.04]"
                          onClick={() => toggleUserOrders(u.id)}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate text-[#F3E6D2]">
                              {u.first_name} {u.last_name} ({u.username})
                            </p>
                            <p className="text-xs text-[#F3E6D2]/50 truncate">{u.email}</p>
                          </div>
                          <div className="text-xs text-[#F3E6D2]/65">Joined {u.date_joined}</div>
                          <div className="text-xs tabular-nums text-[#D5A044]">{u.order_count} orders</div>
                          <div className="text-sm tabular-nums text-right text-[#D5A044]">₹{u.total_spent}</div>
                          <div className="flex justify-center text-[#D5A044]/60">
                            <FiChevronDown className={expandedUser === u.id ? 'rotate-180' : ''} />
                          </div>
                        </div>

                        {expandedUser === u.id && (
                          <div className="bg-[#180407]/90 p-5 border-t border-[#D5A044]/14 text-xs space-y-2">
                            {userOrdersError[u.id] ? (
                              <p className="underline">{userOrdersError[u.id]}</p>
                            ) : userOrders[u.id] ? (
                              userOrders[u.id].length > 0 ? (
                                userOrders[u.id].map((o) => (
                                  <div key={o.order_number} className="flex justify-between py-1.5 border-b border-[#D5A044]/12">
                                    <span>{o.order_number} · {o.status}</span>
                                    <span className="tabular-nums text-[#D5A044]">₹{o.total}</span>
                                  </div>
                                ))
                              ) : (
                                <p className="text-[#F3E6D2]/55">No orders placed.</p>
                              )
                            ) : (
                              <p className="text-[#F3E6D2]/55">Loading orders...</p>
                            )}
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="py-12 text-center text-xs text-[#F3E6D2]/50">No patrons found.</div>
                  )}
                </div>
              )}

              {activeTab === 'vault' && (
                <div className="min-w-[740px]">
                  <div className="grid grid-cols-12 gap-4 px-2 py-3 border-b border-[#D5A044]/20 text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/65">
                    <div className="col-span-1">No.</div>
                    <div className="col-span-4">Item</div>
                    <div className="col-span-2">Category</div>
                    <div className="col-span-1 text-center">Stock</div>
                    <div className="col-span-2 text-right">Price</div>
                    <div className="col-span-2 text-right">Status</div>
                  </div>
                  <div className="divide-y divide-[#D5A044]/14">
                    {filteredItems.length > 0 ? (
                      filteredItems.map((item, idx) => (
                        <div key={`${item.type}-${item.id}`} className="grid grid-cols-12 gap-4 px-2 py-3.5 items-center">
                          <div className="col-span-1 text-xs tabular-nums text-[#D5A044]/60">{idx + 1}</div>
                          <div className="col-span-4 flex items-center gap-3 min-w-0">
                            <img
                              src={resolveImageSrc(item.display_image || item.image || item.image_url)}
                              alt={item.name}
                              loading="lazy"
                              decoding="async"
                              className="w-9 h-9 object-cover border border-[#D5A044]/25 flex-shrink-0"
                              onError={(e) => {
                                e.currentTarget.src = '/images/loose_tea_leaves.webp';
                              }}
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-medium truncate text-[#F3E6D2]">{item.name}</p>
                              <p className="text-xs text-[#F3E6D2]/50 truncate">{item.description || item.tagline}</p>
                            </div>
                          </div>
                          <div className="col-span-2 text-xs text-[#F3E6D2]/70">{item.category_name}</div>
                          <div className="col-span-1 text-center">
                            <input
                              type="number"
                              min="0"
                              aria-label={`Stock for ${item.name}`}
                              value={pendingChanges[`${item.type}-${item.id}`]?.stock_quantity ?? item.stock_quantity ?? 10}
                              onChange={(e) => handleFieldChange(item.type, item.id, 'stock_quantity', e.target.value)}
                              className="bg-transparent w-14 border-b border-[#D5A044]/30 focus:border-[#D5A044] text-center text-sm text-[#F3E6D2] tabular-nums focus:ring-0"
                            />
                          </div>
                          <div className="col-span-2 flex justify-end items-center gap-1">
                            <span className="text-xs text-[#D5A044]/60">₹</span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              aria-label={`Price for ${item.name}`}
                              value={pendingChanges[`${item.type}-${item.id}`]?.price ?? item.price}
                              onChange={(e) => handleFieldChange(item.type, item.id, 'price', e.target.value)}
                              className="bg-transparent w-20 border-b border-[#D5A044]/30 focus:border-[#D5A044] text-right text-sm text-[#D5A044] tabular-nums focus:ring-0"
                            />
                          </div>
                          <div className="col-span-2 flex justify-end items-center gap-2">
                            {saveStatus.id === `${item.type}-${item.id}` && saveStatus.message && (
                              <span className="text-[10px] uppercase text-[#D5A044]/75">{saveStatus.message}</span>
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
                              className={`px-3 py-1 text-[10px] uppercase tracking-[0.14em] border ${
                                item.is_available ?? item.is_active
                                  ? 'hb-btn-gold border-transparent font-semibold'
                                  : 'border-[#D5A044]/28 text-[#F3E6D2]/50'
                              }`}
                            >
                              {item.is_available ?? item.is_active ? 'Live' : 'Hidden'}
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-12 text-center text-xs text-[#F3E6D2]/50">No matching items found.</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {saveStatus.message && saveStatus.id === 'bulk' && (
          <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] px-6 py-2.5 hb-btn-gold text-xs uppercase tracking-[0.16em] font-semibold">
            {saveStatus.message}
          </div>
        )}

        {/* Add Item Modal */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#180407]/85">
            <div className="w-full max-w-2xl hb-frame overflow-hidden">
              <div className="p-6 sm:p-8 border-b border-[#D5A044]/18">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-headline text-3xl font-normal text-[#D5A044]">Add Catalog Item</h2>
                    <p className="text-[10px] uppercase tracking-[0.2em] text-[#F3E6D2]/55 mt-1">
                      Create product, curation, or gift hamper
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
                    className="p-2 text-[#D5A044]/70 hover:text-[#D5A044]"
                  >
                    ✕
                  </button>
                </div>

                <div className="flex gap-2 mt-5">
                  {['product', 'curation', 'hamper'].map((type) => (
                    <button
                      type="button"
                      key={type}
                      onClick={() => {
                        setAddType(type);
                        setModalError('');
                      }}
                      className={`px-4 py-1.5 text-[10px] uppercase tracking-[0.16em] border ${
                        addType === type
                          ? 'hb-btn-gold border-transparent font-semibold'
                          : 'border-[#D5A044]/30 text-[#F3E6D2]/70'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {modalError && (
                <div className="mx-6 sm:mx-8 mt-4 border border-[#D5A044] p-3 text-xs text-[#D5A044]">{modalError}</div>
              )}

              <form onSubmit={handleAddItem} className="p-6 sm:p-8 space-y-5 max-h-[65vh] overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/75 block mb-1">
                      Item Name
                    </label>
                    <input
                      required
                      value={newItem.name}
                      onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                      className="w-full bg-[#180407] border border-[#D5A044]/30 px-3 py-2 text-sm text-[#F3E6D2] outline-none focus:border-[#D5A044] focus:ring-0"
                      placeholder="e.g. Imperial Darjeeling"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/75 block mb-1">
                      Price (₹)
                    </label>
                    <input
                      required
                      min="1"
                      step="0.01"
                      type="number"
                      value={newItem.price}
                      onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                      className="w-full bg-[#180407] border border-[#D5A044]/30 px-3 py-2 text-sm text-[#F3E6D2] outline-none focus:border-[#D5A044] focus:ring-0"
                      placeholder="1200"
                    />
                  </div>
                </div>

                {addType !== 'curation' && (
                  <div>
                    <label className="text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/75 block mb-1">
                      Description
                    </label>
                    <textarea
                      required
                      value={newItem.description}
                      onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                      rows={2}
                      className="w-full bg-[#180407] border border-[#D5A044]/30 px-3 py-2 text-sm text-[#F3E6D2] outline-none focus:border-[#D5A044] focus:ring-0"
                      placeholder="Flavor notes and origin details..."
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/75 block mb-1">
                      Image Source
                    </label>
                    <div className="flex gap-2 min-w-0">
                      <input
                        type="text"
                        value={newItem.image_url}
                        onChange={(e) => setNewItem({ ...newItem, image_url: e.target.value })}
                        className="flex-1 min-w-0 bg-[#180407] border border-[#D5A044]/30 px-3 py-2 text-sm text-[#F3E6D2] outline-none focus:border-[#D5A044] focus:ring-0"
                        placeholder="Image URL (Optional)"
                      />
                      <label className="cursor-pointer border border-[#D5A044]/35 text-[#D5A044] px-3 py-2 flex items-center justify-center hover:border-[#D5A044]">
                        <FiPlus />
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => setSelectedFile(e.target.files[0])}
                          accept="image/*"
                        />
                      </label>
                    </div>
                    {selectedFile && <p className="text-[10px] text-[#D5A044] mt-1">Attached: {selectedFile.name}</p>}
                  </div>
                  <div>
                    <label className="text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/75 block mb-1">
                      Initial Stock
                    </label>
                    <input
                      required
                      min="0"
                      type="number"
                      value={newItem.stock_quantity}
                      onChange={(e) => setNewItem({ ...newItem, stock_quantity: e.target.value })}
                      className="w-full bg-[#180407] border border-[#D5A044]/30 px-3 py-2 text-sm text-[#F3E6D2] outline-none focus:border-[#D5A044] focus:ring-0"
                    />
                  </div>
                </div>

                {addType === 'product' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/75 block mb-1">
                        Category
                      </label>
                      <select
                        required
                        value={newItem.category}
                        onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                        className="w-full bg-[#180407] border border-[#D5A044]/30 px-3 py-2 text-sm text-[#F3E6D2] outline-none"
                      >
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/75 block mb-1">
                        Origin Estate
                      </label>
                      <input
                        value={newItem.origin}
                        onChange={(e) => setNewItem({ ...newItem, origin: e.target.value })}
                        className="w-full bg-[#180407] border border-[#D5A044]/30 px-3 py-2 text-sm text-[#F3E6D2] outline-none"
                        placeholder="e.g. Assam, Darjeeling"
                      />
                    </div>
                  </div>
                )}

                {addType === 'curation' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/75 block mb-1">
                        Tagline
                      </label>
                      <input
                        value={newItem.tagline}
                        onChange={(e) => setNewItem({ ...newItem, tagline: e.target.value })}
                        className="w-full bg-[#180407] border border-[#D5A044]/30 px-3 py-2 text-sm text-[#F3E6D2] outline-none"
                        placeholder="Short tagline..."
                      />
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/75 block mb-1">
                        Badge Text
                      </label>
                      <input
                        value={newItem.badge_text}
                        onChange={(e) => setNewItem({ ...newItem, badge_text: e.target.value })}
                        className="w-full bg-[#180407] border border-[#D5A044]/30 px-3 py-2 text-sm text-[#F3E6D2] outline-none"
                        placeholder="e.g. Flagship"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/75 block mb-1">
                        Features (Comma Separated)
                      </label>
                      <input
                        value={newItem.features}
                        onChange={(e) => setNewItem({ ...newItem, features: e.target.value })}
                        className="w-full bg-[#180407] border border-[#D5A044]/30 px-3 py-2 text-sm text-[#F3E6D2] outline-none"
                        placeholder="Rare Teas, Brass Spoon..."
                      />
                    </div>
                  </div>
                )}

                {addType === 'hamper' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/75 block mb-1">
                          Occasion
                        </label>
                        <select
                          value={newItem.occasion}
                          onChange={(e) => setNewItem({ ...newItem, occasion: e.target.value })}
                          className="w-full bg-[#180407] border border-[#D5A044]/30 px-3 py-2 text-sm text-[#F3E6D2] outline-none"
                        >
                          {OCCASION_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/75 block mb-1">
                          Badge Text
                        </label>
                        <input
                          value={newItem.badge_text}
                          onChange={(e) => setNewItem({ ...newItem, badge_text: e.target.value })}
                          className="w-full bg-[#180407] border border-[#D5A044]/30 px-3 py-2 text-sm text-[#F3E6D2] outline-none"
                          placeholder="e.g. Limited Edition"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] uppercase tracking-[0.18em] text-[#D5A044]/75 block mb-1">
                        Contents (Comma Separated)
                      </label>
                      <input
                        value={newItem.contents}
                        onChange={(e) => setNewItem({ ...newItem, contents: e.target.value })}
                        className="w-full bg-[#180407] border border-[#D5A044]/30 px-3 py-2 text-sm text-[#F3E6D2] outline-none"
                        placeholder="Zaffrani Chai 200g, Brass Cup Set"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={creatingItem}
                  className="w-full hb-btn-gold py-3.5 uppercase tracking-[0.18em] text-[11px] font-semibold disabled:opacity-40"
                >
                  {creatingItem ? 'Saving...' : 'Add Item to Catalog'}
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
    className={`flex items-center gap-3 w-full px-7 py-3.5 text-xs uppercase tracking-[0.16em] transition-colors ${
      activeTab === id
        ? 'text-[#D5A044] font-medium border-l-2 border-[#D5A044] bg-[#D5A044]/[0.08]'
        : 'text-[#F3E6D2]/60 hover:text-[#D5A044]'
    }`}
  >
    <span className="text-base">{icon}</span>
    <span>{label}</span>
  </button>
);

export default AdminDashboard;
