import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';
import { 
  Copy, 
  Trash2, 
  MessageSquare, 
  Plus, 
  Save, 
  X, 
  Edit,
  UserPlus,
  ShieldCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  Users,
  Lock,
  Filter,
  Calendar,
  RotateCcw,
  Search,
  FileDown
} from 'lucide-react';
import { Issue, IssueType, User, AdminType, IssueStatus } from '../types';
import { cn, copyToClipboard, formatDate, exportToExcel } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

// --- FIXING VIEW ---
export function FixingView() {
  const [tokens, setTokens] = useState<Issue[]>([]);
  const [issueTypes, setIssueTypes] = useState<IssueType[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    issue: '',
    date: '',
    fixedDate: '',
    status: '',
    search: ''
  });

  useEffect(() => {
    fetchTokens();
    fetchIssueTypes();
    const subscription = supabase
      .channel('public:issue_all')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'issue' }, () => {
        fetchTokens();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, []);

  const fetchTokens = async () => {
    const { data } = await supabase.from('issue').select('*').order('date', { ascending: false });
    if (data) setTokens(data as Issue[]);
    setLoading(false);
  };

  const fetchIssueTypes = async () => {
    const { data } = await supabase.from('issue_item').select('*').order('issue_type');
    if (data) setIssueTypes(data as IssueType[]);
  };

  const filteredTokens = tokens.filter(token => {
    const issueMatch = !filters.issue || token.issue === filters.issue;
    const statusMatch = !filters.status || token.status === filters.status;
    const dateMatch = !filters.date || (token.date && token.date.startsWith(filters.date));
    const fixedDateMatch = !filters.fixedDate || (token.fixed_date && token.fixed_date.startsWith(filters.fixedDate));
    
    const searchLower = filters.search.toLowerCase();
    const searchMatch = !filters.search || 
      token.name?.toLowerCase().includes(searchLower) || 
      token.phone?.includes(filters.search) || 
      token.pcaid?.toLowerCase().includes(searchLower) ||
      token.admin?.toLowerCase().includes(searchLower);

    return issueMatch && statusMatch && dateMatch && fixedDateMatch && searchMatch;
  });

  const handleExport = () => {
    if (filteredTokens.length === 0) {
      toast.error('No data to export');
      return;
    }

    const exportData = filteredTokens.map((t, index) => ({
      'No': index + 1,
      'Date': formatDate(t.date),
      'Issue': t.issue,
      'Note': t.note || '',
      'Phone': t.phone,
      'PCAID': t.pcaid,
      'Name': t.name,
      'Admin': t.admin,
      'Status': t.status,
      'Fixed Date': formatDate(t.fixed_date)
    }));

    exportToExcel(exportData, `Fixing_Report_${new Date().toISOString().split('T')[0]}`);
    toast.success('Excel file downloaded');
  };

  const handleStatusChange = async (tokenId: string, newStatus: IssueStatus) => {
    try {
      const updates: any = { status: newStatus };
      if (newStatus === 'Done') {
        updates.fixed_date = new Date().toISOString();
      } else {
        updates.fixed_date = null;
      }

      const { error } = await supabase
        .from('issue')
        .update(updates)
        .eq('id', tokenId);

      if (error) throw error;
      toast.success(`Status updated to ${newStatus}`);
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const handleDelete = async (tokenId: string) => {
    try {
      const { error } = await supabase.from('issue').delete().eq('id', tokenId);
      if (error) throw error;
      toast.success('Token deleted');
      setDeletingId(null);
      fetchTokens();
    } catch (err) {
      toast.error('Failed to delete token');
    }
  };

  const handleWhatsApp = (token: Issue) => {
    const message = `${token.issue} is Fixed`;
    copyToClipboard(message);
    toast.success('WhatsApp message generated and copied!');
    window.open(`https://wa.me/${token.phone.replace(/\D/g,'')}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const handleCopyConfirmMessage = (token: Issue) => {
    const message = `${token.issue} is Fixed.✅`;
    copyToClipboard(message);
    toast.success('Confirmation message copied!');
  };

  if (loading) return <div className="space-y-4">...Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold text-gray-900 border-l-4 border-teal-600 pl-4">Fixing</h2>
        
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative group">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-teal-600 transition-colors" />
            <input
              type="text"
              placeholder="Search Name, Phone, PCAID, Admin..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              className="pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:border-teal-600 outline-none transition-all w-full md:w-[200px]"
            />
          </div>

          <div className="relative group">
            <Filter size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-teal-600 transition-colors" />
            <select
              value={filters.issue}
              onChange={(e) => setFilters({ ...filters, issue: e.target.value })}
              className="pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:border-teal-600 outline-none transition-all appearance-none min-w-[140px]"
            >
              <option value="">All Issues</option>
              {issueTypes.map(it => (
                <option key={it.id} value={it.issue_type}>{it.issue_type}</option>
              ))}
            </select>
          </div>

          <div className="relative group">
            <Calendar size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-teal-600 transition-colors" />
            <input
              type="date"
              value={filters.date}
              onChange={(e) => setFilters({ ...filters, date: e.target.value })}
              className="pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:border-teal-600 outline-none transition-all"
              title="Filter by Issue Date"
            />
          </div>

          <div className="relative group">
            <Calendar size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-teal-600/50 group-focus-within:text-teal-600 transition-colors" />
            <input
              type="date"
              value={filters.fixedDate}
              onChange={(e) => setFilters({ ...filters, fixedDate: e.target.value })}
              className="pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:border-teal-600 outline-none transition-all"
              title="Filter by Fixed Date"
            />
          </div>

          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:border-teal-600 outline-none transition-all min-w-[120px]"
          >
            <option value="">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Progress">Progress</option>
            <option value="Done">Done</option>
          </select>

          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-bold transition-all shadow-sm active:scale-95"
            title="Export to Excel"
          >
            <FileDown size={18} />
            <span className="hidden sm:inline">Export</span>
          </button>

          {(filters.issue || filters.date || filters.fixedDate || filters.status || filters.search) && (
            <button
              onClick={() => setFilters({ issue: '', date: '', fixedDate: '', status: '', search: '' })}
              className="p-2 text-gray-400 hover:text-red-500 transition-colors"
              title="Clear Filters"
            >
              <RotateCcw size={18} />
            </button>
          )}
        </div>
      </div>

      <div className="max-h-[600px] overflow-auto bg-white rounded-2xl shadow-sm border border-gray-100 relative">
        <table className="w-full text-left border-collapse min-w-[1200px]">
          <thead className="sticky top-0 z-30">
            <tr className="bg-orange-200">
              <th className="p-4 font-bold text-gray-800 text-center sticky left-0 top-0 z-30 bg-orange-200 w-[60px]">No</th>
              <th className="p-4 font-bold text-gray-800 sticky left-[60px] top-0 z-30 bg-orange-200 w-[140px]">Date</th>
              <th className="p-4 font-bold text-gray-800 sticky left-[200px] top-0 z-30 bg-orange-200 min-w-[150px]">Issue</th>
              <th className="p-4 font-bold text-gray-800 sticky left-[350px] top-0 z-30 bg-orange-200 w-[140px]">Phone</th>
              <th className="p-4 font-bold text-gray-800 min-w-[200px] bg-orange-200 sticky top-0">Note</th>
              <th className="p-4 font-bold text-gray-800 min-w-[140px] bg-orange-200 sticky top-0">PCAID</th>
              <th className="p-4 font-bold text-gray-800 min-w-[160px] bg-orange-200 sticky top-0">Name</th>
              <th className="p-4 font-bold text-gray-800 min-w-[140px] bg-orange-200 sticky top-0">Admin</th>
              <th className="p-4 font-bold text-gray-800 min-w-[120px] bg-orange-200 sticky top-0">Status</th>
              <th className="p-4 font-bold text-gray-800 min-w-[140px] bg-orange-200 sticky top-0">Fixed Date</th>
              <th className="p-4 font-bold text-gray-800 text-center min-w-[120px] bg-orange-200 sticky top-0">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredTokens.length === 0 ? (
              <tr>
                <td colSpan={11} className="p-10 text-center text-gray-500 font-medium whitespace-nowrap">
                  {tokens.length === 0 ? "No tokens found" : "No results match your filters"}
                </td>
              </tr>
            ) : (
              filteredTokens.map((token, index) => (
              <tr key={token.id} className="border-t border-gray-100 hover:bg-orange-50/30 transition-colors group">
                <td className="p-4 text-center text-gray-500 sticky left-0 z-10 bg-white group-hover:bg-orange-50/30">{index + 1}</td>
                <td className="p-4 text-xs text-gray-400 capitalize whitespace-nowrap sticky left-[60px] z-10 bg-white group-hover:bg-orange-50/30">{formatDate(token.date)}</td>
                <td className="p-4 sticky left-[200px] z-10 bg-white group-hover:bg-orange-50/30 min-w-[150px]">
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-medium text-gray-900">{token.issue}</span>
                    <button onClick={() => toast.success(copyToClipboard(token.issue, 'Issue'))} className="p-1 text-teal-600 hover:bg-teal-50 rounded">
                      <Copy size={14} />
                    </button>
                  </div>
                </td>
                <td className="p-4 sticky left-[350px] z-10 bg-white group-hover:bg-orange-50/30 w-[140px]">
                   <div className="flex items-center gap-1">
                    <span className="text-sm font-mono text-gray-700">{token.phone}</span>
                    <button onClick={() => toast.success(copyToClipboard(token.phone, 'Phone'))} className="p-1 text-teal-600 hover:bg-teal-50 rounded">
                      <Copy size={14} />
                    </button>
                  </div>
                </td>
                <td className="p-4 text-sm text-gray-600 min-w-[200px] max-w-[300px]" title={token.note || ''}>
                  <div className="flex items-center justify-between gap-1 overflow-hidden">
                    <span className="truncate">{token.note || '-'}</span>
                    {token.note && (
                      <button onClick={() => toast.success(copyToClipboard(token.note!, 'Note'))} className="p-1 text-teal-600 hover:bg-teal-50 rounded shrink-0">
                        <Copy size={14} />
                      </button>
                    )}
                  </div>
                </td>
                <td className="p-4 min-w-[140px]">
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-mono text-gray-700">{token.pcaid}</span>
                    <button onClick={() => toast.success(copyToClipboard(token.pcaid, 'PCAID'))} className="p-1 text-teal-600 hover:bg-teal-50 rounded">
                      <Copy size={14} />
                    </button>
                  </div>
                </td>
                <td className="p-4 min-w-[160px]">
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-medium text-gray-900">{token.name}</span>
                    <button onClick={() => toast.success(copyToClipboard(token.name, 'Name'))} className="p-1 text-teal-600 hover:bg-teal-50 rounded">
                      <Copy size={14} />
                    </button>
                  </div>
                </td>
                <td className="p-4 text-sm font-semibold text-teal-700 uppercase min-w-[140px]">{token.admin}</td>
                <td className="p-4 min-w-[120px]">
                  <select
                    value={token.status}
                    onChange={(e) => handleStatusChange(token.id, e.target.value as IssueStatus)}
                    className={cn(
                      "px-2 py-1 rounded-md text-xs font-bold uppercase focus:ring-2 focus:ring-teal-200 outline-none cursor-pointer",
                      token.status === 'Pending' && "bg-yellow-100 text-yellow-700",
                      token.status === 'Progress' && "bg-blue-100 text-blue-700",
                      token.status === 'Done' && "bg-green-100 text-green-700"
                    )}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Progress">Progress</option>
                    <option value="Done">Done</option>
                  </select>
                </td>
                <td className="p-4 text-xs text-gray-400 capitalize whitespace-nowrap min-w-[140px]">{formatDate(token.fixed_date)}</td>
                <td className="p-4 text-center min-w-[120px]">
                  <div className="flex items-center justify-center gap-1">
                    <button onClick={() => handleWhatsApp(token)} className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors" title="WhatsApp Message">
                      <MessageSquare size={18} />
                    </button>
                    <button onClick={() => handleCopyConfirmMessage(token)} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Copy Finished Message">
                      <Copy size={18} />
                    </button>
                    {deletingId === token.id ? (
                      <div className="flex gap-1 animate-in fade-in zoom-in-95 duration-200">
                        <button onClick={() => handleDelete(token.id)} className="px-2 py-1 bg-red-600 text-white text-[10px] font-bold rounded uppercase">Del</button>
                        <button onClick={() => setDeletingId(null)} className="px-2 py-1 bg-gray-200 text-gray-700 text-[10px] font-bold rounded uppercase">No</button>
                      </div>
                    ) : (
                      <button onClick={() => setDeletingId(token.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Delete">
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            )))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// --- ITEM VIEW ---
export function ItemsView() {
  const [items, setItems] = useState<IssueType[]>([]);
  const [newItem, setNewItem] = useState('');
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    const { data } = await supabase.from('issue_item').select('*').order('issue_type');
    if (data) setItems(data as IssueType[]);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem) return;
    setLoading(true);
    try {
      const { error } = await supabase.from('issue_item').insert({ issue_type: newItem });
      if (error) throw error;
      toast.success('New issue type added');
      setNewItem('');
      fetchItems();
    } catch (err) {
      toast.error('Failed to add issue type');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (id: string) => {
    try {
      const { error } = await supabase.from('issue_item').update({ issue_type: editText }).eq('id', id);
      if (error) throw error;
      toast.success('Issue type updated');
      setEditingItem(null);
      fetchItems();
    } catch (err) {
      toast.error('Failed to update');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.from('issue_item').delete().eq('id', id);
      if (error) throw error;
      toast.success('Deleted');
      setDeletingId(null);
      fetchItems();
    } catch (err) {
      toast.error('Failed to delete');
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-8">
      <h2 className="text-2xl font-bold text-gray-900 border-l-4 border-teal-600 pl-4">Items</h2>
      
      <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-2 sm:gap-4">
        <label className="text-lg font-medium text-gray-700 shrink-0">New Issue Type</label>
        <div className="flex gap-2 flex-1 w-full">
          <input
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            className="flex-1 px-4 py-2 border-2 border-gray-200 rounded-lg focus:border-teal-600 outline-none min-w-0"
            placeholder="Enter issue type"
          />
          <button
            type="submit"
            disabled={loading}
            className="p-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50 shrink-0"
          >
            <Plus size={24} />
          </button>
        </div>
      </form>

      <div className="bg-white rounded-2xl border-2 border-gray-100 p-6 shadow-sm min-h-[300px]">
        <div className="space-y-3">
          {items.map(item => (
            <div key={item.id} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-xl transition-colors group">
              {editingItem === item.id ? (
                <div className="flex flex-1 gap-2">
                  <input
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    className="flex-1 px-3 py-1 border-2 border-teal-600 rounded-md outline-none"
                    autoFocus
                  />
                  <button onClick={() => handleUpdate(item.id)} className="text-green-600 p-1 hover:bg-green-50 rounded"><Save size={20}/></button>
                  <button onClick={() => setEditingItem(null)} className="text-red-500 p-1 hover:bg-red-50 rounded"><X size={20}/></button>
                </div>
              ) : deletingId === item.id ? (
                <div className="flex flex-1 items-center justify-between bg-red-50 p-2 rounded-lg border border-red-100 animate-in fade-in slide-in-from-right-2">
                  <span className="text-sm font-bold text-red-700">Delete "{item.issue_type}"?</span>
                  <div className="flex gap-2">
                    <button onClick={() => handleDelete(item.id)} className="px-3 py-1 bg-red-600 text-white text-xs font-bold rounded-full hover:bg-red-700">Confirm</button>
                    <button onClick={() => setDeletingId(null)} className="px-3 py-1 bg-gray-200 text-gray-700 text-xs font-bold rounded-full hover:bg-gray-300">Cancel</button>
                  </div>
                </div>
              ) : (
                <>
                  <span className="text-lg text-gray-700 font-medium break-words flex-1 min-w-0 pr-2">{item.issue_type}</span>
                  <div className="flex gap-1 sm:gap-2 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    <button onClick={() => { setEditingItem(item.id); setEditText(item.issue_type); }} className="p-2 text-indigo-500 hover:bg-indigo-50 rounded-lg transition-colors">
                      <Edit size={20} />
                    </button>
                    <button onClick={() => setDeletingId(item.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                      <Trash2 size={20} />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
          {items.length === 0 && <p className="text-gray-400 text-center py-10">No items added yet</p>}
        </div>
      </div>
    </div>
  );
}

// --- SIGNUP VIEW ---
export function SignupView() {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    admin_type: 'admin' as AdminType
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.username || !formData.password) {
      toast.error('All fields are required');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.from('user').insert({
        ...formData,
        joined_date: new Date().toISOString()
      });

      if (error) {
        if (error.code === '23505') throw new Error('Username already exists');
        throw error;
      }

      toast.success('Account created successfully!');
      setFormData({ username: '', password: '', admin_type: 'admin' });
    } catch (err: any) {
      toast.error(err.message || 'Failed to create account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <div className="flex items-center justify-between mb-8 border-l-4 border-teal-600 pl-4">
        <h2 className="text-2xl font-bold text-gray-900">Signup</h2>
        <div className="w-12 h-12 rounded-full border-4 border-gray-900 flex items-center justify-center">
            <UserPlus size={24} className="text-gray-900" />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8 bg-white p-6 md:p-10 rounded-3xl shadow-sm border border-gray-100">
        <div className="space-y-6">
          <div className="flex flex-col md:grid md:grid-cols-[140px_1fr] md:items-center gap-2 md:gap-6">
            <label className="text-xl md:text-2xl font-bold text-gray-800">Username</label>
            <input
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              className="block w-full px-6 py-4 bg-white border-4 border-gray-900 rounded-full text-lg md:text-xl focus:outline-none focus:ring-4 focus:ring-teal-100"
              placeholder="Enter username"
            />
          </div>

          <div className="flex flex-col md:grid md:grid-cols-[140px_1fr] md:items-center gap-2 md:gap-6">
            <label className="text-xl md:text-2xl font-bold text-gray-800">Password</label>
            <div className="relative group">
              <input
                type={showPassword ? "text" : "password"}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="block w-full px-6 py-4 pr-16 bg-white border-4 border-gray-900 rounded-full text-lg md:text-xl focus:outline-none focus:ring-4 focus:ring-teal-100"
                placeholder="Enter password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-6 flex items-center text-teal-700 hover:text-teal-800"
              >
                {showPassword ? <EyeOff size={28} /> : <Eye size={28} />}
              </button>
            </div>
          </div>

          <div className="flex flex-col md:grid md:grid-cols-[140px_1fr] md:items-center gap-2 md:gap-6">
            <label className="text-xl md:text-2xl font-bold text-gray-800">Admin Type</label>
            <select
              value={formData.admin_type}
              onChange={(e) => setFormData({ ...formData, admin_type: e.target.value as AdminType })}
              className="block w-full px-6 py-4 bg-white border-4 border-gray-900 rounded-full text-lg md:text-xl focus:outline-none focus:ring-4 focus:ring-teal-100 appearance-none bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2214%22%20height%3D%2214%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22currentColor%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M6%209l6%206%206-6%22%2F%3E%3C%2Fsvg%3E')] bg-[length:24px_24px] bg-[right_1.5rem_center] bg-no-repeat"
            >
              <option value="admin">Admin</option>
              <option value="super_admin">Super Admin</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-5 bg-teal-600 hover:bg-teal-700 text-white text-xl md:text-2xl font-bold rounded-full transition-all shadow-lg hover:shadow-teal-900/10 disabled:opacity-50"
        >
          {loading ? 'Creating...' : 'Signup'}
        </button>
      </form>
    </div>
  );
}

// --- ADMINS LIST VIEW ---
export function AdminsView() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [showEditPassword, setShowEditPassword] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    const { data } = await supabase.from('user').select('*').order('joined_date', { ascending: false });
    if (data) setUsers(data as User[]);
    setLoading(false);
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      const { error } = await supabase.from('user').delete().eq('id', userId);
      if (error) throw error;
      toast.success('Admin account deleted');
      setDeletingId(null);
      fetchUsers();
    } catch (err: any) {
      toast.error('Failed to delete account');
    }
  };

  const handleUpdateUser = async () => {
    if (!editingUser) return;
    try {
      const { error } = await supabase
        .from('user')
        .update({
          username: editingUser.username,
          password: editingUser.password,
          admin_type: editingUser.admin_type
        })
        .eq('id', editingUser.id);
      
      if (error) throw error;
      toast.success('Admin profile updated');
      setEditingUser(null);
      fetchUsers();
    } catch (err: any) {
      toast.error('Failed to update admin');
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-600 border-t-transparent"></div>
    </div>
  );

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900 border-l-4 border-teal-600 pl-4">Admins List</h2>
      <div className="overflow-x-auto bg-white rounded-2xl shadow-sm border border-gray-100">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-orange-200">
              <th className="p-4 font-bold text-gray-800 text-center">No</th>
              <th className="p-4 font-bold text-gray-800">Username</th>
              <th className="p-4 font-bold text-gray-800">Role</th>
              <th className="p-4 font-bold text-gray-800">Joined Date</th>
              <th className="p-4 font-bold text-gray-800">Password</th>
              <th className="p-4 font-bold text-gray-800 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((userItem, index) => (
              <tr key={userItem.id} className="border-t border-gray-100 hover:bg-orange-50/30 transition-colors">
                <td className="p-4 text-center text-gray-500">{index + 1}</td>
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-gray-900">{userItem.username}</span>
                    {userItem.admin_type === 'super_admin' && (
                      <ShieldCheck size={16} className="text-teal-600" />
                    )}
                  </div>
                </td>
                <td className="p-4">
                  <span className={cn(
                    "px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                    userItem.admin_type === 'super_admin' ? "bg-teal-100 text-teal-700" : "bg-gray-100 text-gray-700"
                  )}>
                    {userItem.admin_type.replace('_', ' ')}
                  </span>
                </td>
                <td className="p-4 text-xs text-gray-500 whitespace-nowrap">{formatDate(userItem.joined_date)}</td>
                <td className="p-4 font-mono text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <span>{userItem.password}</span>
                    <button 
                      onClick={() => {
                        const text = `username: ${userItem.username}\npassword: ${userItem.password}`;
                        toast.success(copyToClipboard(text, 'Admin credentials'));
                      }}
                      className="p-1 text-teal-600 hover:bg-teal-50 rounded transition-colors"
                      title="Copy credentials"
                    >
                      <Copy size={16} />
                    </button>
                  </div>
                </td>
                <td className="p-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <button 
                      onClick={() => {
                        setEditingUser(userItem);
                        setShowEditPassword(false);
                      }}
                      className="p-2 text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
                      title="Edit Admin"
                    >
                      <Edit size={18} />
                    </button>
                    {deletingId === userItem.id ? (
                      <div className="flex gap-1 animate-in fade-in zoom-in-95 duration-200">
                        <button onClick={() => handleDeleteUser(userItem.id)} className="px-2 py-1 bg-red-600 text-white text-[10px] font-bold rounded uppercase">Del</button>
                        <button onClick={() => setDeletingId(null)} className="px-2 py-1 bg-gray-200 text-gray-700 text-[10px] font-bold rounded uppercase">No</button>
                      </div>
                    ) : (
                      <button 
                        onClick={() => setDeletingId(userItem.id)} 
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors" 
                        title="Delete Admin"
                        disabled={users.length <= 1 && userItem.admin_type === 'super_admin'}
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Admin Edit Modal */}
      <AnimatePresence>
        {editingUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingUser(null)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl p-8"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold text-gray-900 border-l-4 border-teal-600 pl-4">Edit Admin</h3>
                <button onClick={() => setEditingUser(null)} className="p-2 hover:bg-gray-100 rounded-full">
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700">Username</label>
                  <input
                    type="text"
                    value={editingUser.username}
                    onChange={(e) => setEditingUser({ ...editingUser, username: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:border-teal-600 outline-none transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700">Password</label>
                  <div className="relative">
                    <input
                      type={showEditPassword ? "text" : "password"}
                      value={editingUser.password}
                      onChange={(e) => setEditingUser({ ...editingUser, password: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:border-teal-600 outline-none transition-all pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowEditPassword(!showEditPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-teal-600 hover:text-teal-700"
                    >
                      {showEditPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700">Admin Role</label>
                  <select
                    value={editingUser.admin_type}
                    onChange={(e) => setEditingUser({ ...editingUser, admin_type: e.target.value as AdminType })}
                    className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:border-teal-600 outline-none transition-all appearance-none"
                  >
                    <option value="admin">Admin</option>
                    <option value="super_admin">Super Admin</option>
                  </select>
                </div>

                <div className="flex gap-4 pt-4">
                  <button
                    onClick={() => setEditingUser(null)}
                    className="flex-1 py-4 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-full transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleUpdateUser}
                    className="flex-1 py-4 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-full transition-all shadow-lg shadow-teal-600/20"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
