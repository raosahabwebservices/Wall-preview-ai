import React, { useState, useEffect } from 'react';
import {
  Shield,
  Users,
  MessageSquare,
  Image as ImageIcon,
  LogOut,
  Lock,
  Mail,
  Phone,
  Calendar,
  Search,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Database,
  Server,
  Layers
} from 'lucide-react';

export const AdminDashboard: React.FC<{ onExit: () => void }> = ({ onExit }) => {
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState<boolean>(() => {
    return !!localStorage.getItem('wallpreview_admin_token');
  });

  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Admin Data
  const [stats, setStats] = useState({ totalUsers: 0, totalInquiries: 0, totalDesigns: 0 });
  const [users, setUsers] = useState<any[]>([]);
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [designs, setDesigns] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'users' | 'inquiries' | 'designs'>('users');
  const [searchTerm, setSearchTerm] = useState('');

  // Manual User Subscription & Quota Editing Modal State
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [editPlan, setEditPlan] = useState<string>('free');
  const [editLimit, setEditLimit] = useState<number>(5);
  const [editPdfs, setEditPdfs] = useState<number>(0);
  const [editApproval, setEditApproval] = useState<string>('approved');

  const handleOpenEditUser = (u: any) => {
    setEditingUser(u);
    setEditPlan(u.subscriptionPlan || 'free');
    setEditLimit(u.freePreviewsLimit || 5);
    setEditPdfs(u.pdfsUploaded || 0);
    setEditApproval(u.subscriptionApprovalStatus || 'approved');
  };

  const handleSaveUserQuota = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    const token = localStorage.getItem('wallpreview_admin_token');
    if (!token) return;

    try {
      const res = await fetch('/api/admin/update-user-quota', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          uid: editingUser.uid,
          subscriptionPlan: editPlan,
          freePreviewsLimit: Number(editLimit),
          pdfsUploaded: Number(editPdfs),
          subscriptionApprovalStatus: editApproval,
        }),
      });
      if (res.ok) {
        setEditingUser(null);
        fetchAdminData(token);
      }
    } catch (err) {
      console.error('Failed to update user quota:', err);
    }
  };

  const handleApproveUser = async (uid: string, status: 'approved' | 'rejected') => {
    const token = localStorage.getItem('wallpreview_admin_token');
    if (!token) return;
    try {
      const res = await fetch('/api/admin/approve-user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ uid, status }),
      });
      if (res.ok) {
        fetchAdminData(token);
      }
    } catch (err) {
      console.error('Failed to update user approval:', err);
    }
  };

  const fetchAdminData = async (token: string) => {
    try {
      const res = await fetch('/api/admin/dashboard', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
        setUsers(data.users || []);
        setInquiries(data.inquiries || []);
        setDesigns(data.designs || []);
      } else {
        localStorage.removeItem('wallpreview_admin_token');
        setIsAdminLoggedIn(false);
      }
    } catch (err) {
      console.error('Failed to fetch admin dashboard data:', err);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('wallpreview_admin_token');
    if (token && isAdminLoggedIn) {
      fetchAdminData(token);
    }
  }, [isAdminLoggedIn]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput.trim(), password: passwordInput }),
      });

      const data = await res.json();
      setIsSubmitting(false);

      if (!res.ok || !data.success) {
        setError(data.error || 'Invalid admin credentials');
      } else {
        localStorage.setItem('wallpreview_admin_token', data.token);
        setIsAdminLoggedIn(true);
        fetchAdminData(data.token);
      }
    } catch (err: any) {
      setIsSubmitting(false);
      setError(err.message || 'Connection error');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('wallpreview_admin_token');
    setIsAdminLoggedIn(false);
    setEmailInput('');
    setPasswordInput('');
  };

  const filteredUsers = users.filter(
    (u) =>
      u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.phone?.includes(searchTerm)
  );

  const filteredInquiries = inquiries.filter(
    (i) =>
      i.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      i.phone?.includes(searchTerm) ||
      i.materialSummary?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredDesigns = designs.filter(
    (d) =>
      d.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.userUid?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isAdminLoggedIn) {
    return (
      <div className="min-h-screen bg-stone-950 flex items-center justify-center p-4">
        <div className="bg-stone-900 border border-stone-800 w-full max-w-md rounded-2xl p-8 shadow-2xl text-stone-100">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight">Admin Secure Portal</h2>
              <p className="text-xs text-stone-400">Restricted Access Control</p>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-950/60 border border-red-800 text-red-300 rounded-xl text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-400 mb-1.5">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 w-4 h-4 text-stone-500" />
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="hy399035@gmail.com"
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-stone-100 placeholder-stone-600 focus:outline-none focus:border-amber-500 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-400 mb-1.5">
                Admin Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 w-4 h-4 text-stone-500" />
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-stone-100 placeholder-stone-600 focus:outline-none focus:border-amber-500 transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2 py-3 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold rounded-xl text-sm transition-all shadow-lg flex items-center justify-center space-x-2"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-stone-950 border-t-transparent rounded-full animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <span>Access Admin Panel</span>
              )}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-stone-800 text-center">
            <button
              onClick={onExit}
              className="text-xs text-stone-400 hover:text-stone-200 transition-colors cursor-pointer"
            >
              ← Return to WallPreview App
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 flex flex-col">
      {/* Admin Navbar */}
      <header className="bg-stone-900 border-b border-stone-800 px-6 py-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-stone-950 font-bold flex items-center justify-center shadow-md">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight">WallPreview Admin Command Center</h1>
            <p className="text-xs text-stone-400">Secure Management System (hy399035@gmail.com)</p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => {
              const token = localStorage.getItem('wallpreview_admin_token');
              if (token) fetchAdminData(token);
            }}
            className="flex items-center space-x-1.5 px-3 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Data</span>
          </button>
          <button
            onClick={onExit}
            className="px-3 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            App View
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-red-900/40 hover:bg-red-900/60 border border-red-800 text-red-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-stone-900 border border-stone-800 rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider">Total Registered Users</p>
              <h3 className="text-3xl font-extrabold text-white mt-1">{stats.totalUsers}</h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-stone-900 border border-stone-800 rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider">Contact & Quote Inquiries</p>
              <h3 className="text-3xl font-extrabold text-white mt-1">{stats.totalInquiries}</h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <MessageSquare className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-stone-900 border border-stone-800 rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider">Saved Wall Designs</p>
              <h3 className="text-3xl font-extrabold text-white mt-1">{stats.totalDesigns}</h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
              <ImageIcon className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Tab Navigation & Search */}
        <div className="bg-stone-900 border border-stone-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <button
              onClick={() => setActiveTab('users')}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'users'
                  ? 'bg-amber-500 text-stone-950 shadow-md'
                  : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
              }`}
            >
              Registered Users ({users.length})
            </button>
            <button
              onClick={() => setActiveTab('inquiries')}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'inquiries'
                  ? 'bg-amber-500 text-stone-950 shadow-md'
                  : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
              }`}
            >
              Contact History ({inquiries.length})
            </button>
            <button
              onClick={() => setActiveTab('designs')}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'designs'
                  ? 'bg-amber-500 text-stone-950 shadow-md'
                  : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
              }`}
            >
              User Designs ({designs.length})
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-stone-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search records..."
              className="w-full bg-stone-950 border border-stone-800 rounded-xl pl-10 pr-4 py-2 text-xs text-stone-100 placeholder-stone-500 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Tab Content Tables */}
        <div className="bg-stone-900 border border-stone-800 rounded-2xl overflow-hidden shadow-xl">
          {activeTab === 'users' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-stone-950/80 border-b border-stone-800 text-stone-400 uppercase font-bold tracking-wider">
                    <th className="py-3 px-4">User Name & Location</th>
                    <th className="py-3 px-4">Mobile Number</th>
                    <th className="py-3 px-4">Gmail / Email</th>
                    <th className="py-3 px-4">Previews Used / Limit</th>
                    <th className="py-3 px-4">PDFs Uploaded</th>
                    <th className="py-3 px-4">Subscription & Approval State</th>
                    <th className="py-3 px-4">Admin Action & Manual Quota</th>
                    <th className="py-3 px-4">Registered On</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-800">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-stone-500">
                        No registered users found.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const approval = u.subscriptionApprovalStatus || 'none';
                      return (
                        <tr key={u.uid} className="hover:bg-stone-800/50 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-white">
                            <div className="flex items-center space-x-2">
                              <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold shrink-0">
                                {u.name ? u.name.charAt(0).toUpperCase() : 'U'}
                              </div>
                              <div>
                                <span className="block text-white">{u.name}</span>
                                <span className="block text-[10px] text-stone-400 font-normal">
                                  📍 {u.location || 'Location not specified'}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-stone-300">
                            {u.phone ? `+91 ${u.phone}` : 'N/A'}
                          </td>
                          <td className="py-3.5 px-4 text-stone-300">{u.email}</td>
                          <td className="py-3.5 px-4 font-mono text-amber-400 font-bold">
                            {u.previewsUsed || 0} / {u.freePreviewsLimit || 5} limit
                          </td>
                          <td className="py-3.5 px-4 font-mono text-emerald-400 font-bold">
                            {u.pdfsUploaded || 0} / 3 PDFs
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="space-y-1">
                              <span className="font-bold uppercase text-amber-400 block">
                                {u.subscriptionPlan || 'free'} plan
                              </span>
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                                  approval === 'approved'
                                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                    : approval === 'pending'
                                    ? 'bg-amber-950 text-amber-300 border border-amber-800 animate-pulse'
                                    : 'bg-stone-800 text-stone-400'
                                }`}
                              >
                                {approval.toUpperCase()}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center space-x-1.5 flex-wrap gap-1">
                              {approval !== 'approved' ? (
                                <button
                                  type="button"
                                  onClick={() => handleApproveUser(u.uid, 'approved')}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-bold rounded-lg text-[11px] transition-colors cursor-pointer"
                                >
                                  Approve
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleApproveUser(u.uid, 'rejected')}
                                  className="px-2.5 py-1 bg-stone-800 hover:bg-stone-700 text-stone-300 font-bold rounded-lg text-[11px] transition-colors cursor-pointer"
                                >
                                  Revoke
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleOpenEditUser(u)}
                                className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold rounded-lg text-[11px] transition-colors cursor-pointer"
                              >
                                Edit Quota & Plan
                              </button>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-stone-400">
                            {new Date(u.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'inquiries' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-stone-950/80 border-b border-stone-800 text-stone-400 uppercase font-bold tracking-wider">
                    <th className="py-3 px-4">Customer Name</th>
                    <th className="py-3 px-4">Phone Number</th>
                    <th className="py-3 px-4">Wall Size</th>
                    <th className="py-3 px-4">Material Summary</th>
                    <th className="py-3 px-4">Message / Notes</th>
                    <th className="py-3 px-4">Inquiry Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-800">
                  {filteredInquiries.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-stone-500">
                        No contact / quotation history found.
                      </td>
                    </tr>
                  ) : (
                    filteredInquiries.map((i) => (
                      <tr key={i.id} className="hover:bg-stone-800/50 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-white">{i.name}</td>
                        <td className="py-3.5 px-4 font-mono text-amber-400">+91 {i.phone}</td>
                        <td className="py-3.5 px-4 text-stone-300">{i.wallSize || 'N/A'}</td>
                        <td className="py-3.5 px-4 text-stone-300 max-w-xs truncate">
                          {i.materialSummary || 'Custom Interior'}
                        </td>
                        <td className="py-3.5 px-4 text-stone-400 max-w-xs truncate">
                          {i.message || 'No additional notes'}
                        </td>
                        <td className="py-3.5 px-4 text-stone-400">
                          {i.createdAt ? new Date(i.createdAt).toLocaleString() : 'Recent'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'designs' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-stone-950/80 border-b border-stone-800 text-stone-400 uppercase font-bold tracking-wider">
                    <th className="py-3 px-4">Preview</th>
                    <th className="py-3 px-4">Design Title</th>
                    <th className="py-3 px-4">User UID</th>
                    <th className="py-3 px-4">Created Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-800">
                  {filteredDesigns.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-stone-500">
                        No user wall designs saved yet.
                      </td>
                    </tr>
                  ) : (
                    filteredDesigns.map((d) => (
                      <tr key={d.id} className="hover:bg-stone-800/50 transition-colors">
                        <td className="py-3.5 px-4">
                          {d.previewUrl ? (
                            <img
                              src={d.previewUrl}
                              alt={d.title}
                              className="w-14 h-10 object-cover rounded-lg border border-stone-700"
                            />
                          ) : (
                            <div className="w-14 h-10 bg-stone-800 rounded-lg flex items-center justify-center text-stone-600">
                              <ImageIcon className="w-4 h-4" />
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-white">{d.title}</td>
                        <td className="py-3.5 px-4 font-mono text-[11px] text-stone-400">{d.userUid}</td>
                        <td className="py-3.5 px-4 text-stone-400">
                          {d.createdAt ? new Date(d.createdAt).toLocaleString() : 'Recent'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Manual User Quota & Subscription Edit Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-stone-900 border border-stone-800 rounded-3xl max-w-lg w-full p-6 text-stone-100 shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <div>
                <h3 className="text-base font-bold text-white">Manual Subscription & Quota Management</h3>
                <p className="text-xs text-stone-400">{editingUser.name} ({editingUser.email})</p>
              </div>
              <button
                onClick={() => setEditingUser(null)}
                className="w-8 h-8 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveUserQuota} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-stone-300 mb-1">Subscription Plan</label>
                <select
                  value={editPlan}
                  onChange={(e) => setEditPlan(e.target.value)}
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2.5 text-stone-100 font-bold focus:outline-none focus:border-amber-500"
                >
                  <option value="free">Free Tier</option>
                  <option value="starter">Starter Plan</option>
                  <option value="pro">Pro Unlimited Plan</option>
                  <option value="enterprise">Enterprise Dealer Plan</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-stone-300 mb-1">Approval Status</label>
                <select
                  value={editApproval}
                  onChange={(e) => setEditApproval(e.target.value)}
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2.5 text-stone-100 font-bold focus:outline-none focus:border-amber-500"
                >
                  <option value="approved">Approved (Active)</option>
                  <option value="pending">Pending</option>
                  <option value="rejected">Rejected</option>
                  <option value="none">None</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-stone-300 mb-1">Free Previews Limit (Total Allowed)</label>
                <input
                  type="number"
                  min="0"
                  max="999999"
                  value={editLimit}
                  onChange={(e) => setEditLimit(Number(e.target.value))}
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2.5 text-stone-100 font-mono font-bold focus:outline-none focus:border-amber-500"
                />
                <span className="text-[10px] text-stone-500 mt-0.5 block">e.g. 5 for free, 30 for starter, 999999 for unlimited pro</span>
              </div>

              <div>
                <label className="block font-bold text-stone-300 mb-1">PDF Catalogue Uploads Count</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={editPdfs}
                  onChange={(e) => setEditPdfs(Number(e.target.value))}
                  className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2.5 text-stone-100 font-mono font-bold focus:outline-none focus:border-amber-500"
                />
                <span className="text-[10px] text-stone-500 mt-0.5 block">e.g. 0 to 3 free PDF catalogue uploads</span>
              </div>

              <div className="pt-4 border-t border-stone-800 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-stone-300 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-stone-950 font-black rounded-xl shadow-md cursor-pointer"
                >
                  Save Quota & Subscription
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
