import React, { useState, useEffect } from 'react';
import { Receipt, Plus, Trash2, Search, Zap, Fuel, Wrench, Package, Truck, Home, Lock } from 'lucide-react';
import { fetchJson, formatCurrency } from '../api';
import AdminPinModal from './AdminPinModal';

export default function Expenses({ settings, onDataChange, isAdmin, setIsAdmin }) {
  const currency = settings?.currency_symbol || 'KES';
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    expense_date: new Date().toISOString().split('T')[0],
    category: 'ELECTRICITY',
    title: '',
    amount: '',
    payment_method: 'MPESA',
    reference: '',
    paid_to: '',
    notes: ''
  });

  const loadExpenses = async () => {
    try {
      setLoading(true);
      const res = await fetchJson('/expenses');
      setExpenses(res.expenses || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExpenses();
  }, []);

  const requireAdmin = (action) => {
    if (isAdmin) {
      action();
    } else {
      setPendingAction(() => action);
      setShowPinModal(true);
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!form.title || !form.amount) {
      alert('Please fill all required fields');
      return;
    }
    setSubmitting(true);
    try {
      await fetchJson('/expenses', {
        method: 'POST',
        body: JSON.stringify(form)
      });
      setShowAddModal(false);
      setForm({
        expense_date: new Date().toISOString().split('T')[0],
        category: 'ELECTRICITY',
        title: '',
        amount: '',
        payment_method: 'MPESA',
        reference: '',
        paid_to: '',
        notes: ''
      });
      loadExpenses();
      if (onDataChange) onDataChange();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id) => {
    requireAdmin(async () => {
      if (!window.confirm('Delete this expense?')) return;
      try {
        await fetchJson(`/expenses/${id}`, { method: 'DELETE' });
        loadExpenses();
        if (onDataChange) onDataChange();
      } catch (err) {
        alert(err.message);
      }
    });
  };

  const filtered = expenses.filter((e) =>
    e.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (e.paid_to && e.paid_to.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const totalExpense = filtered.reduce((sum, e) => sum + e.amount, 0);

  const getCategoryIcon = (cat) => {
    switch (cat) {
      case 'ELECTRICITY': return <Zap className="w-3.5 h-3.5 text-[#f3a818]" />;
      case 'FUEL': return <Fuel className="w-3.5 h-3.5 text-rose-500" />;
      case 'MAINTENANCE': return <Wrench className="w-3.5 h-3.5 text-blue-500" />;
      case 'PACKAGING': return <Package className="w-3.5 h-3.5 text-[#165b37]" />;
      case 'TRANSPORT': return <Truck className="w-3.5 h-3.5 text-purple-500" />;
      default: return <Receipt className="w-3.5 h-3.5 text-slate-500" />;
    }
  };

  return (
    <div className="p-3.5 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase">Operating Expenses</p>
            <h3 className="text-2xl font-black text-slate-900">{formatCurrency(totalExpense, currency)}</h3>
            <p className="text-xs text-slate-400">Total recorded factory operational costs</p>
          </div>
        </div>

        {isAdmin && (
          <button
            onClick={() => requireAdmin(() => setShowAddModal(true))}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#0d2e1c] hover:bg-[#14422b] text-white font-bold text-xs rounded-xl shadow-xs transition"
          >
            <Plus className="w-4 h-4 text-[#f3a818]" />
            <span>Record Expense</span>
          </button>
        )}
      </div>

      {/* Expenses Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search expenses, power tokens, payee..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-[#165b37]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-600 uppercase font-semibold">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Expense Description</th>
                <th className="py-3 px-4">Paid To</th>
                <th className="py-3 px-4">Payment Method</th>
                <th className="py-3 px-4 text-right">Amount</th>
                {isAdmin && <th className="py-3 px-4 text-center">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50 transition">
                  <td className="py-3 px-4 text-slate-600 font-medium">{e.expense_date}</td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-semibold text-[10px]">
                      {getCategoryIcon(e.category)}
                      {e.category}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-900">{e.title}</td>
                  <td className="py-3 px-4 text-slate-600">{e.paid_to || '-'}</td>
                  <td className="py-3 px-4 text-slate-600 font-medium">
                    {e.payment_method}
                    {e.reference && <span className="block text-[10px] text-slate-400 font-mono">{e.reference}</span>}
                  </td>
                  <td className="py-3 px-4 text-right font-black text-slate-900">{formatCurrency(e.amount, currency)}</td>
                  {isAdmin && (
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleDelete(e.id)}
                        className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded transition"
                        title="Delete Expense"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-slate-400">
                    No operating expenses recorded yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Expense Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden">
            <div className="p-4 bg-[#0d2e1c] text-white flex items-center justify-between border-b border-[#165b37]">
              <h3 className="font-bold text-sm">Record Operating Expense (Admin)</h3>
              <button onClick={() => setShowAddModal(false)} className="text-emerald-200 hover:text-white">✕</button>
            </div>
            <form onSubmit={handleAddExpense} className="p-6 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={form.expense_date}
                    onChange={(e) => setForm({ ...form, expense_date: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="ELECTRICITY">Electricity / Power Tokens</option>
                    <option value="FUEL">Generator Fuel / Diesel</option>
                    <option value="MAINTENANCE">Machine Repairs & Grease</option>
                    <option value="PACKAGING">Packaging Bags & Sacks</option>
                    <option value="TRANSPORT">Transport & Haulage</option>
                    <option value="RENT">Rent & Premises</option>
                    <option value="LICENSES">Licensing & Regulatory</option>
                    <option value="OTHER">Other Operational Expense</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Expense Title / Description *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kenya Power 3-Phase Factory Tokens"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount ({currency}) *</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 15000"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Paid To / Payee</label>
                  <input
                    type="text"
                    placeholder="e.g. Kenya Power"
                    value={form.paid_to}
                    onChange={(e) => setForm({ ...form, paid_to: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={form.payment_method}
                    onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="MPESA">M-Pesa</option>
                    <option value="CASH">Cash</option>
                    <option value="BANK">Bank Transfer</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Reference / Token Code</label>
                  <input
                    type="text"
                    placeholder="Token ref or receipt #"
                    value={form.reference}
                    onChange={(e) => setForm({ ...form, reference: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg uppercase"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#165b37] text-white font-bold rounded-lg hover:bg-[#124c2e]"
                >
                  Save Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin PIN Unlock Modal */}
      <AdminPinModal
        isOpen={showPinModal}
        onClose={() => {
          setShowPinModal(false);
          setPendingAction(null);
        }}
        onSuccess={() => {
          setIsAdmin(true);
          if (pendingAction) {
            pendingAction();
            setPendingAction(null);
          }
        }}
        title="Admin: Authorize Expense Action"
      />
    </div>
  );
}
