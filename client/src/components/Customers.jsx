import React, { useState } from 'react';
import { Users, Plus, Search, DollarSign, Phone, CheckCircle2, AlertCircle } from 'lucide-react';
import { fetchJson, formatCurrency } from '../api';

export default function Customers({ customers = [], settings, onDataChange, isAdmin }) {
  const currency = settings?.currency_symbol || 'KES';
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Add Customer Form
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    phone: '',
    customer_type: 'WHOLESALE',
    credit_limit: 50000,
    address: '',
    notes: ''
  });

  // Pay Debt Form
  const [paymentData, setPaymentData] = useState({
    amount: '',
    payment_method: 'CASH',
    reference: '',
    notes: '',
    payment_date: new Date().toISOString().split('T')[0]
  });

  const filtered = customers.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.phone && c.phone.includes(searchTerm))
  );

  const totalOutstanding = customers.reduce((sum, c) => sum + (c.current_balance || 0), 0);

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await fetchJson('/customers', {
        method: 'POST',
        body: JSON.stringify(newCustomer)
      });
      setShowAddModal(false);
      setNewCustomer({
        name: '',
        phone: '',
        customer_type: 'WHOLESALE',
        credit_limit: 50000,
        address: '',
        notes: ''
      });
      if (onDataChange) onDataChange();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDebtPayment = async (e) => {
    e.preventDefault();
    if (!selectedCustomer) return;

    const amt = parseFloat(paymentData.amount) || 0;
    if (amt <= 0) {
      setErrorMsg('Please enter a valid payment amount.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    try {
      await fetchJson(`/customers/${selectedCustomer.id}/payments`, {
        method: 'POST',
        body: JSON.stringify(paymentData)
      });
      setShowPaymentModal(false);
      setPaymentData({
        amount: '',
        payment_method: 'CASH',
        reference: '',
        notes: '',
        payment_date: new Date().toISOString().split('T')[0]
      });
      if (onDataChange) onDataChange();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-3.5 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase">Active Customers</p>
            <h3 className="text-xl font-black text-slate-900">{customers.length} Accounts</h3>
            <p className="text-xs text-slate-400">Wholesale & retail clients</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase">Total Uncollected Debt</p>
            <h3 className="text-xl font-black text-amber-600">{formatCurrency(totalOutstanding, currency)}</h3>
            <p className="text-xs text-slate-400">Pending customer ledger balances</p>
          </div>
        </div>

        {isAdmin ? (
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase">Register</p>
              <h4 className="text-sm font-bold text-slate-900 mt-0.5">New Customer Account</h4>
              <p className="text-xs text-slate-400">Setup credit limit & billing info</p>
            </div>
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs transition"
            >
              <Plus className="w-4 h-4 text-amber-400" />
              <span>Add Customer</span>
            </button>
          </div>
        ) : (
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
            <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase">Credit Policy</p>
              <h3 className="text-xl font-black text-slate-900">Terms Enforced</h3>
              <p className="text-xs text-slate-400">Accounts verified by Admin</p>
            </div>
          </div>
        )}
      </div>

      {/* Customer Ledger Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search customer by name or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-amber-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-600 uppercase font-semibold">
              <tr>
                <th className="py-3 px-4">Customer Name</th>
                <th className="py-3 px-4">Contact Phone</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Address / Shop</th>
                <th className="py-3 px-4 text-right">Lifetime Spend</th>
                <th className="py-3 px-4 text-right">Credit Limit</th>
                <th className="py-3 px-4 text-right">Current Balance Due</th>
                {isAdmin && <th className="py-3 px-4 text-center">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50 transition">
                  <td className="py-3 px-4 font-bold text-slate-900">{c.name}</td>
                  <td className="py-3 px-4 text-slate-600 font-medium">{c.phone || '-'}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-semibold text-[10px]">
                      {c.customer_type}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-500">{c.address || '-'}</td>
                  <td className="py-3 px-4 text-right font-medium text-slate-700">{formatCurrency(c.lifetime_spend || 0, currency)}</td>
                  <td className="py-3 px-4 text-right text-slate-500">{formatCurrency(c.credit_limit || 0, currency)}</td>
                  <td className="py-3 px-4 text-right">
                    <span className={`font-black ${c.current_balance > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                      {formatCurrency(c.current_balance || 0, currency)}
                    </span>
                  </td>
                  {isAdmin && (
                    <td className="py-3 px-4 text-center">
                      {c.current_balance > 0 ? (
                        <button
                          onClick={() => {
                            setSelectedCustomer(c);
                            setPaymentData((prev) => ({ ...prev, amount: c.current_balance.toString() }));
                            setShowPaymentModal(true);
                          }}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] shadow-xs transition"
                        >
                          Receive Payment
                        </button>
                      ) : (
                        <span className="text-emerald-600 font-bold text-[11px]">Clear</span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-400">
                    No customers found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Customer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">Add Customer Profile</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <form onSubmit={handleCreateCustomer} className="p-6 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Customer / Business Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mama Kevin Wholesale"
                  value={newCustomer.name}
                  onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="07..."
                    value={newCustomer.phone}
                    onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Customer Category</label>
                  <select
                    value={newCustomer.customer_type}
                    onChange={(e) => setNewCustomer({ ...newCustomer, customer_type: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="WHOLESALE">Wholesale Merchant</option>
                    <option value="RETAIL">Retail Shop / Kiosk</option>
                    <option value="DISTRIBUTOR">Regional Distributor</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Credit Limit ({currency})</label>
                  <input
                    type="number"
                    value={newCustomer.credit_limit}
                    onChange={(e) => setNewCustomer({ ...newCustomer, credit_limit: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Address / Stall #</label>
                  <input
                    type="text"
                    placeholder="e.g. Market Stall B12"
                    value={newCustomer.address}
                    onChange={(e) => setNewCustomer({ ...newCustomer, address: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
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
                  className="px-5 py-2 bg-slate-900 text-white font-bold rounded-lg hover:bg-slate-800"
                >
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Debt Collection Payment Modal */}
      {showPaymentModal && selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">Receive Customer Debt Payment</h3>
              <button onClick={() => setShowPaymentModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <form onSubmit={handleDebtPayment} className="p-6 space-y-3 text-xs">
              {errorMsg && (
                <div className="p-2 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg">
                  {errorMsg}
                </div>
              )}

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-slate-500 block">Customer:</span>
                <span className="font-bold text-slate-900 text-sm">{selectedCustomer.name}</span>
                <div className="mt-2 flex justify-between font-bold text-slate-700">
                  <span>Current Outstanding Debt:</span>
                  <span className="text-rose-600">{formatCurrency(selectedCustomer.current_balance, currency)}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Date</label>
                  <input
                    type="date"
                    required
                    value={paymentData.payment_date}
                    onChange={(e) => setPaymentData({ ...paymentData, payment_date: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount Paid ({currency}) *</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 5000"
                    value={paymentData.amount}
                    onChange={(e) => setPaymentData({ ...paymentData, amount: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={paymentData.payment_method}
                    onChange={(e) => setPaymentData({ ...paymentData, payment_method: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="CASH">Cash</option>
                    <option value="MPESA">M-Pesa</option>
                    <option value="BANK">Bank Transfer</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Reference Code</label>
                  <input
                    type="text"
                    placeholder="Mpesa ref / Cheque #"
                    value={paymentData.reference}
                    onChange={(e) => setPaymentData({ ...paymentData, reference: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg uppercase"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg"
                >
                  Confirm Settlement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
