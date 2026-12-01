import React, { useState, useEffect } from 'react';
import { Wallet, Plus, Users, Calendar, CheckCircle2, DollarSign, Printer, Lock } from 'lucide-react';
import { fetchJson, formatCurrency, formatNumber } from '../api';
import AdminPinModal from './AdminPinModal';

export default function Wages({ settings, onDataChange, isAdmin, setIsAdmin }) {
  const currency = settings?.currency_symbol || 'KES';
  const [employees, setEmployees] = useState([]);
  const [wages, setWages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showPayModal, setShowPayModal] = useState(false);
  const [showAddEmpModal, setShowAddEmpModal] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State for Wage Payment
  const [wageForm, setWageForm] = useState({
    employee_id: '',
    payment_date: new Date().toISOString().split('T')[0],
    period_start: '',
    period_end: '',
    days_worked: 0,
    bags_handled: 0,
    gross_amount: '',
    advances_deducted: 0,
    payment_method: 'CASH',
    reference: '',
    notes: ''
  });

  // Form State for Adding Worker
  const [empForm, setEmpForm] = useState({
    name: '',
    phone: '',
    role: 'Miller',
    wage_type: 'DAILY',
    base_rate: 1000
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [empRes, wageRes] = await Promise.all([
        fetchJson('/employees'),
        fetchJson('/wages')
      ]);
      setEmployees(empRes.employees || []);
      setWages(wageRes.wages || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const requireAdmin = (action) => {
    if (isAdmin) {
      action();
    } else {
      setPendingAction(() => action);
      setShowPinModal(true);
    }
  };

  // When selected employee changes in wage payment modal, auto-fill base calculations
  const handleEmployeeSelect = (empId) => {
    const emp = employees.find((e) => e.id === parseInt(empId));
    if (!emp) return;

    let initialGross = 0;
    if (emp.wage_type === 'MONTHLY') {
      initialGross = emp.base_rate;
    } else if (emp.wage_type === 'DAILY') {
      initialGross = emp.base_rate * 6; // default 6 days
    }

    setWageForm((prev) => ({
      ...prev,
      employee_id: emp.id,
      days_worked: emp.wage_type === 'DAILY' ? 6 : 0,
      bags_handled: emp.wage_type === 'PIECE_RATE' ? 100 : 0,
      gross_amount: initialGross.toString()
    }));
  };

  const selectedEmp = employees.find((e) => e.id === parseInt(wageForm.employee_id));

  const handleDaysChange = (days) => {
    const d = parseFloat(days) || 0;
    const gross = selectedEmp?.wage_type === 'DAILY' ? d * selectedEmp.base_rate : parseFloat(wageForm.gross_amount) || 0;
    setWageForm((prev) => ({ ...prev, days_worked: d, gross_amount: gross.toString() }));
  };

  const handleBagsChange = (bags) => {
    const b = parseFloat(bags) || 0;
    const gross = selectedEmp?.wage_type === 'PIECE_RATE' ? b * selectedEmp.base_rate : parseFloat(wageForm.gross_amount) || 0;
    setWageForm((prev) => ({ ...prev, bags_handled: b, gross_amount: gross.toString() }));
  };

  const grossVal = parseFloat(wageForm.gross_amount) || 0;
  const advanceVal = parseFloat(wageForm.advances_deducted) || 0;
  const netPaid = Math.max(0, grossVal - advanceVal);

  const handleSaveWage = async (e) => {
    e.preventDefault();
    if (!wageForm.employee_id) {
      alert('Please select an employee.');
      return;
    }
    setSubmitting(true);
    try {
      await fetchJson('/wages', {
        method: 'POST',
        body: JSON.stringify(wageForm)
      });
      setShowPayModal(false);
      loadData();
      if (onDataChange) onDataChange();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddEmployee = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await fetchJson('/employees', {
        method: 'POST',
        body: JSON.stringify(empForm)
      });
      setShowAddEmpModal(false);
      setEmpForm({ name: '', phone: '', role: 'Miller', wage_type: 'DAILY', base_rate: 1000 });
      loadData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const totalWagesPaid = wages.reduce((sum, w) => sum + w.net_amount_paid, 0);

  return (
    <div className="p-3.5 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-[#f3a818] rounded-xl">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase">Total Workers</p>
            <h3 className="text-xl font-black text-slate-900">{employees.length} Staff</h3>
            <p className="text-xs text-slate-400">Millers, packers & cashiers</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-[#165b37] rounded-xl">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase">Total Wages Paid Out</p>
            <h3 className="text-xl font-black text-[#165b37]">{formatCurrency(totalWagesPaid, currency)}</h3>
            <p className="text-xs text-slate-400">All-time payroll payouts</p>
          </div>
        </div>

        {isAdmin ? (
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase">Payroll Operations</p>
              <h4 className="text-sm font-bold text-slate-900 mt-0.5">Pay Staff Wages</h4>
              <p className="text-xs text-slate-400">Record wage voucher / payout</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => requireAdmin(() => setShowAddEmpModal(true))}
                className="p-2 border border-slate-200 hover:bg-slate-50 rounded-xl font-semibold text-xs text-slate-700"
                title="Add Worker"
              >
                + Staff
              </button>
              <button
                onClick={() => {
                  requireAdmin(() => {
                    if (employees.length > 0) handleEmployeeSelect(employees[0].id);
                    setShowPayModal(true);
                  });
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-[#f3a818] hover:bg-[#d9910d] text-[#0d2e1c] font-black text-xs rounded-xl shadow-xs transition"
              >
                <Plus className="w-4 h-4" />
                <span>Record Wage</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase">Payroll Status</p>
              <h3 className="text-xl font-black text-slate-900">{wages.length} Payouts</h3>
              <p className="text-xs text-slate-400">Disbursed to workforce</p>
            </div>
          </div>
        )}
      </div>

      {/* Staff Roster and Wages History Tabs/Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Staff Roster */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
            <h3 className="font-bold text-slate-900 text-sm">Mill Workers & Pay Rates</h3>
            {isAdmin && (
              <button
                onClick={() => requireAdmin(() => setShowAddEmpModal(true))}
                className="text-xs font-bold text-[#165b37] hover:underline"
              >
                + Add Staff
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {employees.map((emp) => (
              <div key={emp.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-xs text-slate-900">{emp.name}</h4>
                  <p className="text-[11px] text-slate-500">{emp.role} • {emp.phone || 'No phone'}</p>
                </div>
                <div className="text-right">
                  <span className="font-bold text-xs text-slate-900 block">
                    {formatCurrency(emp.base_rate, currency)}
                  </span>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">
                    {emp.wage_type === 'DAILY' ? 'per day' : emp.wage_type === 'PIECE_RATE' ? 'per bag' : 'per month'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Wage Payment History */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm">Wage Payouts & Payroll Register</h3>
            <span className="text-xs text-slate-400">{wages.length} records</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-slate-600 uppercase font-semibold">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-4">Work Metric</th>
                  <th className="py-3 px-4 text-right">Gross</th>
                  <th className="py-3 px-4 text-right">Advances</th>
                  <th className="py-3 px-4 text-right">Net Paid</th>
                  <th className="py-3 px-4 text-center">Method</th>
                  <th className="py-3 px-4">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {wages.map((w) => (
                  <tr key={w.id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4 text-slate-600">{w.payment_date}</td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900 block">{w.employee_name}</span>
                      <span className="text-[10px] text-slate-400">{w.role}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {w.days_worked > 0 ? `${w.days_worked} days` : w.bags_handled > 0 ? `${w.bags_handled} bags` : 'Monthly'}
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-slate-700">{formatCurrency(w.gross_amount, currency)}</td>
                    <td className="py-3 px-4 text-right text-rose-500">
                      {w.advances_deducted > 0 ? `-${formatCurrency(w.advances_deducted, currency)}` : '-'}
                    </td>
                    <td className="py-3 px-4 text-right font-black text-slate-900">{formatCurrency(w.net_amount_paid, currency)}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-medium text-[10px]">
                        {w.payment_method}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500">{w.notes || '-'}</td>
                  </tr>
                ))}
                {wages.length === 0 && (
                  <tr>
                    <td colSpan="8" className="py-8 text-center text-slate-400">
                      No wage payouts recorded yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Record Wage Payment Modal */}
      {showPayModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full overflow-hidden">
            <div className="p-4 bg-[#0d2e1c] text-white flex items-center justify-between border-b border-[#165b37]">
              <h3 className="font-bold text-sm">Record Worker Wage Payment Voucher (Admin)</h3>
              <button onClick={() => setShowPayModal(false)} className="text-emerald-200 hover:text-white">✕</button>
            </div>
            <form onSubmit={handleSaveWage} className="p-6 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select Employee *</label>
                <select
                  value={wageForm.employee_id}
                  onChange={(e) => handleEmployeeSelect(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-white font-semibold"
                >
                  <option value="">-- Choose Worker --</option>
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name} ({e.role} - {e.wage_type})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Date *</label>
                  <input
                    type="date"
                    required
                    value={wageForm.payment_date}
                    onChange={(e) => setWageForm({ ...wageForm, payment_date: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={wageForm.payment_method}
                    onChange={(e) => setWageForm({ ...wageForm, payment_method: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="CASH">Cash</option>
                    <option value="MPESA">M-Pesa</option>
                    <option value="BANK">Bank Transfer</option>
                  </select>
                </div>
              </div>

              {selectedEmp?.wage_type === 'DAILY' && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Days Worked (Rate: {formatCurrency(selectedEmp.base_rate, currency)} / day)
                  </label>
                  <input
                    type="number"
                    value={wageForm.days_worked}
                    onChange={(e) => handleDaysChange(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-lg font-bold"
                  />
                </div>
              )}

              {selectedEmp?.wage_type === 'PIECE_RATE' && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Bags Loaded / Packed (Rate: {formatCurrency(selectedEmp.base_rate, currency)} / bag)
                  </label>
                  <input
                    type="number"
                    value={wageForm.bags_handled}
                    onChange={(e) => handleBagsChange(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-lg font-bold"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Gross Wage ({currency}) *</label>
                  <input
                    type="number"
                    required
                    value={wageForm.gross_amount}
                    onChange={(e) => setWageForm({ ...wageForm, gross_amount: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Advance Deductions ({currency})</label>
                  <input
                    type="number"
                    value={wageForm.advances_deducted}
                    onChange={(e) => setWageForm({ ...wageForm, advances_deducted: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg text-rose-600 font-bold"
                  />
                </div>
              </div>

              {/* Net Payout Banner */}
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-[#0d2e1c]">
                <span className="font-semibold text-xs">Net Amount Paid to Worker:</span>
                <span className="font-black text-base">{formatCurrency(netPaid, currency)}</span>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Remarks / Note</label>
                <input
                  type="text"
                  placeholder="e.g. Weekly milling shift wages"
                  value={wageForm.notes}
                  onChange={(e) => setWageForm({ ...wageForm, notes: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowPayModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#165b37] hover:bg-[#124c2e] text-white font-bold rounded-lg"
                >
                  Confirm Payout
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Employee Modal */}
      {showAddEmpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden">
            <div className="p-4 bg-[#0d2e1c] text-white flex items-center justify-between border-b border-[#165b37]">
              <h3 className="font-bold text-sm">Add Mill Worker / Staff (Admin)</h3>
              <button onClick={() => setShowAddEmpModal(false)} className="text-emerald-200 hover:text-white">✕</button>
            </div>
            <form onSubmit={handleAddEmployee} className="p-6 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Worker Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Samuel Mutiso"
                  value={empForm.name}
                  onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="07..."
                    value={empForm.phone}
                    onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Role / Job Title</label>
                  <select
                    value={empForm.role}
                    onChange={(e) => setEmpForm({ ...empForm, role: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="Head Miller">Head Miller</option>
                    <option value="Assistant Miller">Assistant Miller</option>
                    <option value="Packer & Loader">Packer & Loader</option>
                    <option value="Cashier / Sales">Cashier / Sales</option>
                    <option value="Driver / Logistics">Driver / Logistics</option>
                    <option value="Storekeeper">Storekeeper</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Wage Payment Type</label>
                  <select
                    value={empForm.wage_type}
                    onChange={(e) => setEmpForm({ ...empForm, wage_type: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="DAILY">Daily Rate</option>
                    <option value="PIECE_RATE">Piece Rate (Per Bag)</option>
                    <option value="MONTHLY">Monthly Salary</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Base Rate ({currency}) *</label>
                  <input
                    type="number"
                    required
                    placeholder="1000"
                    value={empForm.base_rate}
                    onChange={(e) => setEmpForm({ ...empForm, base_rate: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg font-bold"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddEmpModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#165b37] text-white font-bold rounded-lg hover:bg-[#124c2e]"
                >
                  Save Worker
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
        title="Admin: Authorize Wages Action"
      />
    </div>
  );
}
