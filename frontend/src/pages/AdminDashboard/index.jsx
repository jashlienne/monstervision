import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './AdminDashboard.css';

function AdminDashboard() {
  const navigate = useNavigate();
  const { user, logout, isAuthenticated } = useAuth();

  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [timeSlots, setTimeSlots] = useState([]);
  const [pricingPrograms, setPricingPrograms] = useState([]);
  const [loadingPricing, setLoadingPricing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [paymentStats, setPaymentStats] = useState(null);
  const [allPayments, setAllPayments] = useState([]);

  const [formData, setFormData] = useState({
    date: '', startTime: '', endTime: '', court: 1,
    coach: '', sessionType: 'private', maxCapacity: 1, price: 0, notes: ''
  });

  const [filters, setFilters] = useState({ date: '', court: '', sessionType: '' });
  const [editingUser, setEditingUser] = useState(null);
  const [editFormData, setEditFormData] = useState({ firstName: '', lastName: '', phone: '' });
  const [paymentHistoryUser, setPaymentHistoryUser] = useState(null);
  const [userPayments, setUserPayments] = useState([]);

  const BASE = process.env.REACT_APP_API_URL || 'http://localhost:5001';

  const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

  // ── useCallback so it can be in useEffect deps safely ──────────────────────
  const loadTimeSlots = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams();
      if (filters.date)        params.append('date', filters.date);
      if (filters.court)       params.append('court', filters.court);
      if (filters.sessionType) params.append('sessionType', filters.sessionType);
      const res  = await fetch(`${BASE}/api/timeslots?${params}`, { headers: authHeader() });
      const data = await res.json();
      if (data.success) setTimeSlots(data.timeSlots || []);
      else setError(data.message || 'Failed to load TimeSlots');
    } catch (err) {
      setError('Error loading TimeSlots: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [filters, BASE]);

  const loadUsers = useCallback(async () => {
    try {
      setLoadingUsers(true);
      const res = await fetch(`${BASE}/api/users`, {
        headers: authHeader(),
      });

      const data = await res.json();

      if (data.success) {
        setUsers(data.users || []);
      } else {
        setError(data.message || 'Failed to load users');
      }
    } catch (err) {
      setError('Error loading users: ' + err.message);
    } finally {
      setLoadingUsers(false);
    }
  }, [BASE]);

  const loadBookings = useCallback(async () => {
    try {
      setLoadingBookings(true);
      const res = await fetch(`${BASE}/api/bookings/admin`, {
        headers: authHeader(),
      });

      const data = await res.json();

      if (data.success) {
        setBookings(data.bookings || []);
      } else {
        setError(data.message || 'Failed to load bookings');
      }
    } catch (err) {
      setError('Error loading bookings: ' + err.message);
    } finally {
      setLoadingBookings(false);
    }
  }, [BASE]);

  const loadPricingPrograms = useCallback(async () => {
    try {
      setLoadingPricing(true);
      const res  = await fetch(`${BASE}/api/pricing`, { headers: authHeader() });
      const data = await res.json();
      if (data.success) setPricingPrograms(data.pricing || []);
      else setError(data.message || 'Failed to load pricing');
    } catch (err) {
      setError('Error loading pricing: ' + err.message);
    } finally {
      setLoadingPricing(false);
    }
  }, [BASE]);

  const loadSalesData = useCallback(async () => {
    try {
      const [sRes, pRes] = await Promise.all([
        fetch(`${BASE}/api/payments/admin/stats`, { headers: authHeader() }),
        fetch(`${BASE}/api/payments/admin/all`,   { headers: authHeader() }),
      ]);
      if (sRes.ok) setPaymentStats((await sRes.json()).data);
      if (pRes.ok) setAllPayments((await pRes.json()).data || []);
    } catch (err) {
      console.error('Sales load error:', err);
    }
  }, [BASE]);

  useEffect(() => {
    if (!isAuthenticated) { navigate('/login'); return; }
    if (user && user.role !== 'admin') { navigate('/dashboard'); return; }
    loadTimeSlots();
    loadPricingPrograms();
    loadSalesData();
    loadUsers();
    loadBookings();
  }, [isAuthenticated, user, navigate, loadTimeSlots, loadPricingPrograms, loadSalesData, loadUsers, loadBookings]);

  // ── Timeslot actions ───────────────────────────────────────────────────────
  const createTimeSlot = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    try {
      const res  = await fetch(`${BASE}/api/timeslots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeader() },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (data.success) {
        setSuccess('TimeSlot created!');
        setFormData({ date:'', startTime:'', endTime:'', court:1, coach:'', sessionType:'private', maxCapacity:1, price:0, notes:'' });
        loadTimeSlots();
      } else setError(data.message || 'Failed to create');
    } catch (err) { setError('Error: ' + err.message); }
  };

  const deleteTimeSlot = async (id) => {
    if (!window.confirm('Delete this TimeSlot?')) return;
    try {
      const res  = await fetch(`${BASE}/api/timeslots/${id}`, { method: 'DELETE', headers: authHeader() });
      const data = await res.json();
      if (data.success) { setSuccess('Deleted!'); loadTimeSlots(); }
      else setError(data.message || 'Failed to delete');
    } catch (err) { setError('Error: ' + err.message); }
  };

  // ── Pricing actions ────────────────────────────────────────────────────────
  const loadSeedData = async () => {
    if (!window.confirm('Load all pricing programs? (use once)')) return;
    try {
      setLoadingPricing(true); setError(''); setSuccess('');
      const res  = await fetch(`${BASE}/api/pricing/seed/initial`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeader() },
      });
      const data = await res.json();
      if (data.success) { setSuccess('Pricing loaded!'); loadPricingPrograms(); }
      else setError(data.message || 'Failed');
    } catch (err) { setError('Error: ' + err.message); }
    finally { setLoadingPricing(false); }
  };

  const handlePriceChange = (programId, pkgIdx, val) => {
    setPricingPrograms(prev => prev.map(p => {
      if (p._id !== programId) return p;
      const packages = [...p.packages];
      packages[pkgIdx] = { ...packages[pkgIdx], price: val, pricePerClass: (val / packages[pkgIdx].numberOfClasses).toFixed(2) };
      return { ...p, packages };
    }));
  };

  const handleTrialFeeChange        = (id, val) => setPricingPrograms(prev => prev.map(p => p._id === id ? { ...p, trialFee: val } : p));
  const handleRegistrationFeeChange = (id, val) => setPricingPrograms(prev => prev.map(p => p._id === id ? { ...p, registrationFee: val } : p));

  const savePricingUpdates = async (programId) => {
    try {
      setError(''); setSuccess('');
      const program = pricingPrograms.find(p => p._id === programId);
      if (!program) return;
      const res  = await fetch(`${BASE}/api/pricing/${programId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeader() },
        body: JSON.stringify({ packages: program.packages, trialFee: program.trialFee, registrationFee: program.registrationFee }),
      });
      const data = await res.json();
      if (data.success) { setSuccess('Pricing updated!'); loadPricingPrograms(); }
      else setError(data.message || 'Failed');
    } catch (err) { setError('Error: ' + err.message); }
  };

  const deletePricingProgram = async (id) => {
    if (!window.confirm('Delete this pricing program?')) return;
    try {
      const res  = await fetch(`${BASE}/api/pricing/${id}`, { method: 'DELETE', headers: authHeader() });
      const data = await res.json();
      if (data.success) { setSuccess('Deleted!'); loadPricingPrograms(); }
      else setError(data.message || 'Failed');
    } catch (err) { setError('Error: ' + err.message); }
  };

  const handleRefund = async (paymentId) => {
    if (!window.confirm('Issue a full refund?')) return;
    try {
      const res = await fetch(`${BASE}/api/payments/admin/refund/${paymentId}`, {
        method: 'POST', headers: authHeader(),
      });
      if (res.ok) {
        setSuccess('Refund issued!');
        setAllPayments(prev => prev.map(p => p._id === paymentId ? { ...p, status: 'refunded' } : p));
      } else setError('Refund failed');
    } catch (err) { setError('Error: ' + err.message); }
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: ['maxCapacity','price','court'].includes(name) ? parseInt(value) : value }));
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  // ── Booking & User Actions ────────────────────────────────────────────────
  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Cancel this booking?')) return;
    
    try {
      const res = await fetch(`${BASE}/api/bookings/${bookingId}/cancel`, {
        method: 'PUT',
        headers: authHeader(),
      });
      const data = await res.json();
      
      if (data.success) {
        setSuccess('Booking cancelled!');
        setBookings(prev => 
          prev.map(b => b._id === bookingId ? { ...b, status: 'cancelled' } : b)
        );
      } else {
        setError(data.message || 'Failed to cancel booking');
      }
    } catch (err) {
      setError('Error: ' + err.message);
    }
  };

  const handleToggleUserStatus = async (userId, currentlyActive) => {
    if (!window.confirm(`${currentlyActive ? 'Block' : 'Unblock'} this user?`)) return;
    
    try {
      const res = await fetch(`${BASE}/api/users/${userId}/toggle-status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeader() },
        body: JSON.stringify({ isActive: !currentlyActive }),
      });
      const data = await res.json();
      
      if (data.success) {
        setSuccess(`User ${!currentlyActive ? 'unblocked' : 'blocked'}!`);
        setUsers(prev =>
          prev.map(u => u._id === userId ? { ...u, isActive: !currentlyActive } : u)
        );
      } else {
        setError(data.message || 'Failed to update user status');
      }
    } catch (err) {
      setError('Error: ' + err.message);
    }
  };

  const openEditModal = (user) => {
    setEditingUser(user._id);
    setEditFormData({
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone || ''
    });
  };

  const closeEditModal = () => {
    setEditingUser(null);
    setEditFormData({ firstName: '', lastName: '', phone: '' });
  };

  const handleEditFormChange = (e) => {
    const { name, value } = e.target;
    setEditFormData(prev => ({ ...prev, [name]: value }));
  };

  const saveUserChanges = async () => {
    if (!editingUser) return;
    try {
      const res = await fetch(`${BASE}/api/users/${editingUser}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeader() },
        body: JSON.stringify(editFormData),
      });
      const data = await res.json();
      
      if (data.success) {
        setSuccess('User updated!');
        setUsers(prev =>
          prev.map(u => u._id === editingUser ? { ...u, ...editFormData } : u)
        );
        closeEditModal();
      } else {
        setError(data.message || 'Failed to update user');
      }
    } catch (err) {
      setError('Error: ' + err.message);
    }
  };

  const loadPaymentHistory = async (userId, firstName, lastName) => {
    try {
      const res = await fetch(`${BASE}/api/payments/user/${userId}`, {
        headers: authHeader(),
      });
      const data = await res.json();
      
      if (data.success) {
        setPaymentHistoryUser({ userId, firstName, lastName });
        setUserPayments(data.payments || []);
      } else {
        setError(data.message || 'Failed to load payment history');
      }
    } catch (err) {
      setError('Error: ' + err.message);
    }
  };

  const handleDeleteStudent = async (userId, firstName, lastName) => {
    if (!window.confirm(`Delete student ${firstName} ${lastName}? This cannot be undone.`)) return;
    
    try {
      const res = await fetch(`${BASE}/api/users/${userId}`, {
        method: 'DELETE',
        headers: authHeader(),
      });
      const data = await res.json();
      
      if (data.success) {
        setSuccess('Student deleted!');
        setUsers(prev => prev.filter(u => u._id !== userId));
      } else {
        setError(data.message || 'Failed to delete student');
      }
    } catch (err) {
      setError('Error: ' + err.message);
    }
  };

  if (!user) return (
    <div className="loading-container">
      <div className="spinner-large" /><p>Loading...</p>
    </div>
  );

  return (
    <div className="admin-dashboard">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="sidebar-logo">
          <span className="logo-icon">🎾</span>
          <span className="logo-text">Admin Panel</span>
        </div>
        <nav className="sidebar-nav">
          {[
            { id: 'overview',  icon: '📊', label: 'Overview'         },
            { id: 'timeslots', icon: '📅', label: 'TimeSlots'        },
            { id: 'bookings',  icon: '📝', label: 'Bookings'         },
            { id: 'sales',     icon: '💰', label: 'Sales'            },
            { id: 'users',     icon: '👥', label: 'Users'            },
            { id: 'pricing',   icon: '🏷️', label: 'Pricing'          },
          ].map(({ id, icon, label }) => (
            <button key={id} className={`nav-item ${activeTab === id ? 'active' : ''}`} onClick={() => setActiveTab(id)}>
              {icon} {label}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="user-avatar">👤</div>
            <div className="user-info">
              <p className="user-name">{user.firstName} {user.lastName}</p>
              <p className="user-role">{user.role}</p>
            </div>
          </div>
          <button className="btn-logout" onClick={() => { logout(); navigate('/login'); }}>Logout</button>
        </div>
      </aside>

      {/* Main */}
      <main className="admin-main">
        <header className="admin-header">
          <h1>Admin Dashboard</h1>
          <p className="header-subtitle">Manage your tennis academy operations</p>
        </header>

        {error   && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <div className="tab-content">

          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <section className="tab-pane">
              <h2>Overview</h2>
              <div className="stats-grid">
                <div className="stat-card"><div className="stat-icon">📅</div><div className="stat-details"><p className="stat-value">{timeSlots.length}</p><p className="stat-label">Total TimeSlots</p></div></div>
                <div className="stat-card"><div className="stat-icon">✅</div><div className="stat-details"><p className="stat-value">{timeSlots.filter(ts => ts.isAvailable).length}</p><p className="stat-label">Available</p></div></div>
                <div className="stat-card"><div className="stat-icon">🔴</div><div className="stat-details"><p className="stat-value">{timeSlots.filter(ts => ts.isFull).length}</p><p className="stat-label">Full</p></div></div>
                <div className="stat-card"><div className="stat-icon">💰</div><div className="stat-details"><p className="stat-value">RM {paymentStats?.monthRevenue?.toLocaleString() || '0'}</p><p className="stat-label">Revenue (MTD)</p></div></div>
                <div className="stat-card"><div className="stat-icon">📦</div><div className="stat-details"><p className="stat-value">{paymentStats?.activePackages || 0}</p><p className="stat-label">Active Packages</p></div></div>
                <div className="stat-card"><div className="stat-icon">👥</div><div className="stat-details"><p className="stat-value">{paymentStats?.totalStudents || 0}</p><p className="stat-label">Paying Students</p></div></div>
              </div>
            </section>
          )}

          {/* TIMESLOTS */}
          {activeTab === 'timeslots' && (
            <section className="tab-pane">
              <h2>Manage TimeSlots</h2>
              <div className="admin-container">
                <div className="form-section">
                  <h3>Create New TimeSlot</h3>
                  <form onSubmit={createTimeSlot} className="admin-form">
                    <div className="form-row">
                      <div className="form-group"><label>Date</label><input type="date" name="date" value={formData.date} onChange={handleFormChange} required /></div>
                      <div className="form-group"><label>Start Time</label><input type="time" name="startTime" value={formData.startTime} onChange={handleFormChange} required /></div>
                      <div className="form-group"><label>End Time</label><input type="time" name="endTime" value={formData.endTime} onChange={handleFormChange} required /></div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Court</label>
                        <select name="court" value={formData.court} onChange={handleFormChange}>
                          {[1,2,3,4,5].map(n => <option key={n} value={n}>Court {n}</option>)}
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Session Type</label>
                        <select name="sessionType" value={formData.sessionType} onChange={handleFormChange}>
                          <option value="private">Private</option>
                          <option value="group">Group</option>
                          <option value="tournament">Tournament</option>
                          <option value="blocked">Blocked</option>
                        </select>
                      </div>
                      <div className="form-group"><label>Max Capacity</label><input type="number" name="maxCapacity" value={formData.maxCapacity} onChange={handleFormChange} min="1" max="4" /></div>
                    </div>
                    <div className="form-row">
                      <div className="form-group"><label>Price (RM)</label><input type="number" name="price" value={formData.price} onChange={handleFormChange} step="0.01" min="0" /></div>
                      <div className="form-group"><label>Notes</label><input type="text" name="notes" value={formData.notes} onChange={handleFormChange} placeholder="Optional notes…" /></div>
                    </div>
                    <button type="submit" className="btn-submit">Create TimeSlot</button>
                  </form>
                </div>

                <div className="list-section">
                  <h3>TimeSlots List</h3>
                  <div className="filters">
                    <div className="filter-group"><label>Date</label><input type="date" name="date" value={filters.date} onChange={handleFilterChange} /></div>
                    <div className="filter-group">
                      <label>Court</label>
                      <select name="court" value={filters.court} onChange={handleFilterChange}>
                        <option value="">All Courts</option>
                        {[1,2,3,4,5].map(n => <option key={n} value={n}>Court {n}</option>)}
                      </select>
                    </div>
                    <div className="filter-group">
                      <label>Type</label>
                      <select name="sessionType" value={filters.sessionType} onChange={handleFilterChange}>
                        <option value="">All Types</option>
                        <option value="private">Private</option>
                        <option value="group">Group</option>
                        <option value="tournament">Tournament</option>
                        <option value="blocked">Blocked</option>
                      </select>
                    </div>
                    <button className="btn-filter" onClick={loadTimeSlots}>Apply Filters</button>
                  </div>

                  {loading ? <div className="loading">Loading…</div> : timeSlots.length === 0 ? (
                    <div className="empty-state"><p>No TimeSlots found.</p></div>
                  ) : (
                    <div className="table-responsive">
                      <table className="timeslots-table">
                        <thead><tr><th>Date</th><th>Time</th><th>Court</th><th>Type</th><th>Capacity</th><th>Booked</th><th>Status</th><th>Price</th><th>Actions</th></tr></thead>
                        <tbody>
                          {timeSlots.map(slot => (
                            <tr key={slot._id}>
                              <td>{new Date(slot.date).toLocaleDateString()}</td>
                              <td>{slot.startTime} - {slot.endTime}</td>
                              <td>Court {slot.court}</td>
                              <td><span className={`badge badge-${slot.sessionType}`}>{slot.sessionType}</span></td>
                              <td>{slot.maxCapacity}</td>
                              <td>{slot.currentBookings}/{slot.maxCapacity}</td>
                              <td><span className={`status ${slot.isAvailable ? 'available' : 'unavailable'}`}>{slot.isAvailable ? '✅ Available' : '🔴 Unavailable'}</span></td>
                              <td>RM {slot.price?.toFixed(2)}</td>
                              <td><button className="btn-delete" onClick={() => deleteTimeSlot(slot._id)}>🗑️</button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* SALES */}
          {activeTab === 'sales' && (
            <section className="tab-pane">
              <h2>Sales Dashboard</h2>
              {paymentStats && (
                <div className="stats-grid" style={{ marginBottom: 24 }}>
                  <div className="stat-card"><div className="stat-icon">💰</div><div className="stat-details"><p className="stat-value">RM {paymentStats.totalRevenue?.toLocaleString()}</p><p className="stat-label">Total Revenue</p></div></div>
                  <div className="stat-card"><div className="stat-icon">📅</div><div className="stat-details"><p className="stat-value">RM {paymentStats.monthRevenue?.toLocaleString()}</p><p className="stat-label">This Month</p></div></div>
                  <div className="stat-card"><div className="stat-icon">📦</div><div className="stat-details"><p className="stat-value">{paymentStats.activePackages}</p><p className="stat-label">Active Packages</p></div></div>
                  <div className="stat-card"><div className="stat-icon">👥</div><div className="stat-details"><p className="stat-value">{paymentStats.totalStudents}</p><p className="stat-label">Paying Students</p></div></div>
                </div>
              )}

              {paymentStats?.revenueByType?.length > 0 && (
                <div style={{ background: 'white', borderRadius: 10, padding: 20, marginBottom: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
                  <h3 style={{ marginBottom: 14 }}>Revenue by Session Type</h3>
                  {paymentStats.revenueByType.map(t => {
                    const pct = paymentStats.totalRevenue > 0 ? Math.round((t.revenue / paymentStats.totalRevenue) * 100) : 0;
                    return (
                      <div key={t._id} style={{ display: 'grid', gridTemplateColumns: '140px 1fr 100px', gap: 12, alignItems: 'center', marginBottom: 10 }}>
                        <div><div style={{ fontWeight: 600, fontSize: 13 }}>{t._id}</div><div style={{ fontSize: 11, color: '#94a3b8' }}>{t.count} sales</div></div>
                        <div style={{ height: 8, background: '#e2e8f0', borderRadius: 4, overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${pct}%`, background: '#2563eb', borderRadius: 4 }} />
                        </div>
                        <div style={{ fontWeight: 600, fontSize: 13, textAlign: 'right' }}>RM {t.revenue.toLocaleString()}</div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div style={{ background: 'white', borderRadius: 10, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
                <h3 style={{ marginBottom: 14 }}>All Payments</h3>
                {allPayments.length > 0 ? (
                  <div className="table-responsive">
                    <table className="timeslots-table">
                      <thead>
                        <tr><th>Student</th><th>Package</th><th>Sessions</th><th>Amount</th><th>Promo</th><th>Status</th><th>Paid</th><th>Actions</th></tr>
                      </thead>
                      <tbody>
                        {allPayments.map(p => (
                          <tr key={p._id}>
                            <td>
                              <div style={{ fontWeight: 600 }}>{p.student?.firstName} {p.student?.lastName}</div>
                              <div style={{ fontSize: 11, color: '#94a3b8' }}>{p.student?.email}</div>
                            </td>
                            <td>{p.sessionType} · {p.duration} min</td>
                            <td>{p.sessionsUsed}/{p.totalClasses} <span style={{ color: '#94a3b8', fontSize: 11 }}>({p.totalClasses - p.sessionsUsed} left)</span></td>
                            <td>
                              RM {p.totalPaid?.toLocaleString()}
                              {p.registrationFee > 0 && <div style={{ fontSize: 11, color: '#94a3b8' }}>incl. RM {p.registrationFee} reg</div>}
                            </td>
                            <td>{p.promoCode ? <span style={{ color: '#10b981', fontSize: 11 }}>{p.promoCode}</span> : <span style={{ color: '#94a3b8', fontSize: 11 }}>—</span>}</td>
                            <td><span className={`badge badge-${p.status}`}>{p.status}</span></td>
                            <td style={{ fontSize: 12 }}>{p.paidAt ? new Date(p.paidAt).toLocaleDateString('en-MY') : '—'}</td>
                            <td>
                              {p.status === 'active' && (
                                <button className="btn-delete" onClick={() => handleRefund(p._id)} title="Refund">↩️</button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <p style={{ color: '#94a3b8', textAlign: 'center', padding: 24 }}>No payments yet.</p>}
              </div>
            </section>
          )}

          {/* PRICING */}
          {activeTab === 'pricing' && (
            <section className="tab-pane">
              <h2>Manage Pricing</h2>
              <div className="pricing-management">
                <div className="seed-section">
                  <h3>Initialize Pricing Data</h3>
                  <p style={{ color: '#718096', marginBottom: '1rem' }}>Load all Monster Tennis pricing programs (use only once)</p>
                  <button className="btn-seed" onClick={loadSeedData}>Load Pricing Data</button>
                </div>
                <div className="pricing-list-section">
                  <h3>Current Programs</h3>
                  {loadingPricing ? <div className="loading">Loading…</div> : pricingPrograms.length === 0 ? (
                    <div className="empty-state"><p>No programs yet. Click "Load Pricing Data" above.</p></div>
                  ) : (
                    <div className="pricing-cards">
                      {pricingPrograms.map(program => (
                        <div key={program._id} className="pricing-card">
                          <div className="program-header">
                            <h4>{program.programName}</h4>
                            <span className="duration-badge">{program.duration} mins</span>
                          </div>
                          <p className="program-type">{program.sessionType?.toUpperCase()}</p>
                          <p className="program-desc">{program.description}</p>
                          <div className="packages-section">
                            <p className="packages-title">Packages:</p>
                            <div className="packages-list">
                              {program.packages.map((pkg, idx) => (
                                <div key={idx} className="package-item">
                                  <div className="package-info">
                                    <span className="package-name">{pkg.packageName}</span>
                                    <span className="price-per-class">RM {pkg.pricePerClass} per class</span>
                                  </div>
                                  <div className="package-price">
                                    <input type="number" value={pkg.price} onChange={e => handlePriceChange(program._id, idx, parseFloat(e.target.value))} className="price-input" step="0.01" min="0" />
                                    <span className="currency">RM</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                          <div className="program-fees">
                            <p className="fees-title">One-time Fees:</p>
                            <div className="fee-item"><label>Trial Fee:</label><input type="number" value={program.trialFee} onChange={e => handleTrialFeeChange(program._id, parseFloat(e.target.value))} step="0.01" className="fee-input" /><span>RM</span></div>
                            <div className="fee-item"><label>Registration Fee:</label><input type="number" value={program.registrationFee} onChange={e => handleRegistrationFeeChange(program._id, parseFloat(e.target.value))} step="0.01" className="fee-input" /><span>RM</span></div>
                          </div>
                          <div className="program-actions">
                            <button className="btn-save-pricing" onClick={() => savePricingUpdates(program._id)}>Save Changes</button>
                            <button className="btn-delete-pricing" onClick={() => deletePricingProgram(program._id)}>Delete</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* BOOKINGS */}
          {activeTab === 'bookings' && (
            <section className="tab-pane">
              <h2>Booking Management</h2>

              <div className="filters" style={{ marginBottom: 20, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
                <div className="filter-group">
                  <label>Student Name</label>
                  <input
                    type="text"
                    placeholder="Search…"
                    onChange={(e) => setFilters(prev => ({ ...prev, bookingStudentSearch: e.target.value }))}
                  />
                </div>
                <div className="filter-group">
                  <label>Date</label>
                  <input
                    type="date"
                    onChange={(e) => setFilters(prev => ({ ...prev, bookingDate: e.target.value }))}
                  />
                </div>
                <div className="filter-group">
                  <label>Status</label>
                  <select onChange={(e) => setFilters(prev => ({ ...prev, bookingStatus: e.target.value }))} defaultValue="">
                    <option value="">All Status</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div className="filter-group">
                  <label>Court</label>
                  <select onChange={(e) => setFilters(prev => ({ ...prev, bookingCourt: e.target.value }))} defaultValue="">
                    <option value="">All Courts</option>
                    {[1,2,3,4,5].map(n => <option key={n} value={n}>Court {n}</option>)}
                  </select>
                </div>
              </div>

              {loadingBookings ? (
                <div className="loading">Loading bookings…</div>
              ) : bookings.length === 0 ? (
                <div className="empty-state"><p>No bookings found.</p></div>
              ) : (
                <div className="table-responsive">
                  <table className="timeslots-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Email</th>
                        <th>Date</th>
                        <th>Time</th>
                        <th>Court</th>
                        <th>Type</th>
                        <th>Coach</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookings
                        .filter(b => {
                          if (filters.bookingStudentSearch && !`${b.student?.firstName || ''} ${b.student?.lastName || ''}`.toLowerCase().includes(filters.bookingStudentSearch.toLowerCase())) return false;
                          if (filters.bookingDate && new Date(b.date).toISOString().split('T')[0] !== filters.bookingDate) return false;
                          if (filters.bookingStatus && b.status !== filters.bookingStatus) return false;
                          if (filters.bookingCourt && b.court !== parseInt(filters.bookingCourt)) return false;
                          return true;
                        })
                        .map(b => (
                          <tr key={b._id}>
                            <td><div style={{ fontWeight: 600 }}>{b.student?.firstName} {b.student?.lastName}</div></td>
                            <td><div style={{ fontSize: 11, color: '#94a3b8' }}>{b.student?.email}</div></td>
                            <td>{new Date(b.date).toLocaleDateString('en-MY')}</td>
                            <td>{b.startTime} - {b.endTime}</td>
                            <td>Court {b.court}</td>
                            <td><span className={`badge badge-${b.sessionType || 'private'}`}>{b.sessionType || 'private'}</span></td>
                            <td>{b.coach?.firstName} {b.coach?.lastName}</td>
                            <td><span className={`badge badge-${b.status}`}>{b.status}</span></td>
                            <td>
                              {b.status === 'confirmed' && (
                                <button
                                  className="btn-delete"
                                  onClick={() => handleCancelBooking(b._id)}
                                  title="Cancel"
                                  style={{ padding: '6px 10px', fontSize: '12px' }}
                                >
                                  ✕ Cancel
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* USERS */}
          {activeTab === 'users' && (
            <section className="tab-pane">
              <h2>User Management</h2>

              <div className="filters" style={{ marginBottom: 20, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
                <div className="filter-group">
                  <label>Search Name/Email</label>
                  <input
                    type="text"
                    placeholder="Search…"
                    onChange={(e) => setFilters(prev => ({ ...prev, userSearch: e.target.value }))}
                  />
                </div>
                <div className="filter-group">
                  <label>Role</label>
                  <select onChange={(e) => setFilters(prev => ({ ...prev, userRole: e.target.value }))} defaultValue="">
                    <option value="">All Roles</option>
                    <option value="admin">Admin</option>
                    <option value="coach">Coach</option>
                    <option value="student">Student</option>
                  </select>
                </div>
                <div className="filter-group">
                  <label>Status</label>
                  <select onChange={(e) => setFilters(prev => ({ ...prev, userStatus: e.target.value }))} defaultValue="">
                    <option value="">All Status</option>
                    <option value="active">Active</option>
                    <option value="blocked">Blocked</option>
                  </select>
                </div>
              </div>

              {loadingUsers ? (
                <div className="loading">Loading users…</div>
              ) : users.length === 0 ? (
                <div className="empty-state"><p>No users found.</p></div>
              ) : (
                <div className="table-responsive">
                  <table className="timeslots-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Phone</th>
                        <th>Joined</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users
                        .filter(u => {
                          const searchStr = `${u.firstName || ''} ${u.lastName || ''} ${u.email || ''}`.toLowerCase();
                          if (filters.userSearch && !searchStr.includes(filters.userSearch.toLowerCase())) return false;
                          if (filters.userRole && u.role !== filters.userRole) return false;
                          if (filters.userStatus === 'active' && !u.isActive) return false;
                          if (filters.userStatus === 'blocked' && u.isActive) return false;
                          return true;
                        })
                        .map(u => (
                          <tr key={u._id}>
                            <td><div style={{ fontWeight: 600 }}>{u.firstName} {u.lastName}</div></td>
                            <td><div style={{ fontSize: 11, color: '#94a3b8' }}>{u.email}</div></td>
                            <td><span className={`badge badge-${u.role}`}>{u.role}</span></td>
                            <td>{u.phone || '—'}</td>
                            <td>{u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-MY') : '—'}</td>
                            <td>
                              <span className={`status ${u.isActive ? 'available' : 'unavailable'}`}>
                                {u.isActive ? '✅ Active' : '🔴 Blocked'}
                              </span>
                            </td>
                            <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              <button
                                className="btn-submit"
                                onClick={() => openEditModal(u)}
                                title="Edit"
                                style={{ padding: '6px 10px', fontSize: '12px' }}
                              >
                                ✏️ Edit
                              </button>
                              {u.role === 'student' && (
                                <button
                                  className="btn-submit"
                                  onClick={() => loadPaymentHistory(u._id, u.firstName, u.lastName)}
                                  title="Payment History"
                                  style={{ padding: '6px 10px', fontSize: '12px' }}
                                >
                                  💳 History
                                </button>
                              )}
                              <button
                                className={u.isActive ? 'btn-delete' : 'btn-submit'}
                                onClick={() => handleToggleUserStatus(u._id, u.isActive)}
                                title={u.isActive ? 'Block User' : 'Unblock User'}
                                style={{ padding: '6px 10px', fontSize: '12px' }}
                              >
                                {u.isActive ? '🔒 Block' : '🔓 Unblock'}
                              </button>
                              {u.role === 'student' && (
                                <button
                                  className="btn-delete"
                                  onClick={() => handleDeleteStudent(u._id, u.firstName, u.lastName)}
                                  title="Delete"
                                  style={{ padding: '6px 10px', fontSize: '12px' }}
                                >
                                  🗑️ Delete
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Edit User Modal */}
              {editingUser && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                  <div style={{ background: 'white', borderRadius: 10, padding: 24, maxWidth: 400, width: '90%' }}>
                    <h3>Edit User</h3>
                    <div className="form-group" style={{ marginBottom: 16 }}>
                      <label>First Name</label>
                      <input type="text" name="firstName" value={editFormData.firstName} onChange={handleEditFormChange} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 16 }}>
                      <label>Last Name</label>
                      <input type="text" name="lastName" value={editFormData.lastName} onChange={handleEditFormChange} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 20 }}>
                      <label>Phone</label>
                      <input type="text" name="phone" value={editFormData.phone} onChange={handleEditFormChange} />
                    </div>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <button className="btn-submit" onClick={saveUserChanges} style={{ flex: 1 }}>Save</button>
                      <button className="btn-delete" onClick={closeEditModal} style={{ flex: 1 }}>Cancel</button>
                    </div>
                  </div>
                </div>
              )}

              {/* Payment History Modal */}
              {paymentHistoryUser && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                  <div style={{ background: 'white', borderRadius: 10, padding: 24, maxWidth: 600, width: '90%', maxHeight: '80vh', overflowY: 'auto' }}>
                    <h3>{paymentHistoryUser.firstName} {paymentHistoryUser.lastName} - Payment History</h3>
                    {userPayments.length > 0 ? (
                      <div className="table-responsive" style={{ marginTop: 16 }}>
                        <table className="timeslots-table">
                          <thead>
                            <tr>
                              <th>Package</th>
                              <th>Sessions</th>
                              <th>Amount</th>
                              <th>Status</th>
                              <th>Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {userPayments.map(p => (
                              <tr key={p._id}>
                                <td>{p.sessionType} · {p.duration} min</td>
                                <td>{p.sessionsUsed}/{p.totalClasses}</td>
                                <td>RM {p.totalPaid?.toLocaleString()}</td>
                                <td><span className={`badge badge-${p.status}`}>{p.status}</span></td>
                                <td>{p.paidAt ? new Date(p.paidAt).toLocaleDateString('en-MY') : '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p style={{ color: '#94a3b8', textAlign: 'center', padding: 24 }}>No payments found.</p>
                    )}
                    <div style={{ marginTop: 20 }}>
                      <button className="btn-delete" onClick={() => setPaymentHistoryUser(null)} style={{ width: '100%' }}>Close</button>
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

        </div>
      </main>
    </div>
  );
}

export default AdminDashboard;