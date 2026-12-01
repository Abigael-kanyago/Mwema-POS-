import React, { useState, useEffect } from 'react';
import { Wheat, Plus, Search, Truck, CheckCircle2, AlertCircle, Calendar, Phone, Lock } from 'lucide-react';
import { fetchJson, formatCurrency, formatNumber } from '../api';
import AdminPinModal from './AdminPinModal';

export default function MaizePurchases({ settings, onDataChange, isAdmin, setIsAdmin }) {
  const currency = settings?.currency_symbol || 'KES';
  const [purchases, setPurchases] = useState([]);
  const [stockSummary, setStockSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    purchase_date: new Date().toISOString().split('T')[0],
    supplier_name: '',
    supplier_phone: '',
    bags_count: '',
    weight_per_bag_kg: 90,
    moisture_content: 13.5,
    price_per_bag: '',
    transport_cost: 0,
    other_costs: 0,
    amount_paid: '',
    payment_method: 'Cash',
    notes: ''
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await fetchJson('/maize-purchases');
      setPurchases(res.purchases || []);
      setStockSummary(res.stockSummary || null);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenRecordModal = () => {
    if (!isAdmin) {
      setShowPinModal(true);
    } else {
      setShowModal(true);
    }
  };

  // Dynamic calculations for the modal
  const bags = parseFloat(formData.bags_count) || 0;
  const bagWeight = parseFloat(formData.weight_per_bag_kg) || 90;
  const totalWeightKg = bags * bagWeight;
  const pricePerBag = parseFloat(formData.price_per_bag) || 0;
  const transport = parseFloat(formData.transport_cost) || 0;
  const other = parseFloat(formData.other_costs) || 0;
  const totalCost = (bags * pricePerBag) + transport + other;
  const effectiveCostPerKg = totalWeightKg > 0 ? (totalCost / totalWeightKg).toFixed(2) : 0;
  const paidVal = formData.amount_paid === '' ? totalCost : parseFloat(formData.amount_paid) || 0;
  const supplierBalanceDue = Math.max(0, totalCost - paidVal);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.supplier_name.trim()) {
      setErrorMsg('Please enter supplier or farmer name.');
      return;
    }
    if (bags <= 0 || pricePerBag <= 0) {
      setErrorMsg('Please specify valid bags count and price per bag.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    try {
      await fetchJson('/maize-purchases', {
        method: 'POST',
        body: JSON.stringify({
          ...formData,
          amount_paid: paidVal
        })
      });

      setShowModal(false);
      setFormData({
        purchase_date: new Date().toISOString().split('T')[0],
        supplier_name: '',
        supplier_phone: '',
        bags_count: '',
        weight_per_bag_kg: 90,
        moisture_content: 13.5,
        price_per_bag: '',
        transport_cost: 0,
        other_costs: 0,
        amount_paid: '',
        payment_method: 'Cash',
        notes: ''
      });
      loadData();
      if (onDataChange) onDataChange();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save purchase');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredPurchases = purchases.filter((p) =>
    p.supplier_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.supplier_phone && p.supplier_phone.includes(searchTerm))
  );

  return (
    <div className="p-3.5 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      {/* Top Raw Maize Stock Overview Banner */}
      {stockSummary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
            <div className="p-3 bg-amber-50 text-[#f3a818] rounded-xl">
              <Wheat className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase">Maize in Store</p>
              <h3 className="text-xl font-black text-slate-900">{formatNumber(stockSummary.currentMaizeKg)} kg</h3>
              <p className="text-xs text-amber-700 font-bold">≈ {stockSummary.currentMaizeBags} bags (90kg)</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
            <div className="p-3 bg-emerald-50 text-[#165b37] rounded-xl">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase">Total Grain Purchased</p>
              <h3 className="text-xl font-black text-slate-900">{formatNumber(stockSummary.totalPurchasedKg)} kg</h3>
              <p className="text-xs text-slate-500 font-medium">From {purchases.length} consignments</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase">Average Cost / Kg</p>
              <h3 className="text-xl font-black text-slate-900">{formatCurrency(stockSummary.avgCostPerKg, currency)}</h3>
              <p className="text-xs text-slate-500 font-medium">Weighted procurement cost</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
            <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase">Supplier Payables</p>
              <h3 className="text-xl font-black text-rose-600">{formatCurrency(stockSummary.supplierDebt, currency)}</h3>
              <p className="text-xs text-rose-500 font-semibold">Pending grain settlements</p>
            </div>
          </div>
        </div>
      )}

      {/* Main Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Table Toolbar */}
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50/50">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search supplier or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-[#165b37]"
            />
          </div>

          {isAdmin && (
            <button
              onClick={handleOpenRecordModal}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 bg-[#f3a818] hover:bg-[#d9910d] text-[#0d2e1c] font-black text-xs rounded-xl shadow-xs transition"
            >
              <Plus className="w-4 h-4" />
              <span>Record Maize Purchase</span>
            </button>
          )}
        </div>

        {/* Purchases Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-600 uppercase font-semibold">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Supplier / Farmer</th>
                <th className="py-3 px-4 text-right">Bags</th>
                <th className="py-3 px-4 text-right">Total Kg</th>
                <th className="py-3 px-4 text-center">Moisture</th>
                <th className="py-3 px-4 text-right">Price / Bag</th>
                <th className="py-3 px-4 text-right">Transport</th>
                <th className="py-3 px-4 text-right">Total Cost</th>
                <th className="py-3 px-4 text-right">Cost / Kg</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPurchases.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50 transition">
                  <td className="py-3 px-4 text-slate-600 font-medium">{p.purchase_date}</td>
                  <td className="py-3 px-4">
                    <span className="font-bold text-slate-900 block">{p.supplier_name}</span>
                    {p.supplier_phone && <span className="text-[11px] text-slate-500">{p.supplier_phone}</span>}
                  </td>
                  <td className="py-3 px-4 text-right font-semibold text-slate-800">{p.bags_count}</td>
                  <td className="py-3 px-4 text-right font-bold text-slate-900">{formatNumber(p.total_weight_kg)} kg</td>
                  <td className="py-3 px-4 text-center">
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-mono text-[11px]">
                      {p.moisture_content ? `${p.moisture_content}%` : '-'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-medium text-slate-700">{formatCurrency(p.price_per_bag, currency)}</td>
                  <td className="py-3 px-4 text-right text-slate-500">{formatCurrency(p.transport_cost, currency)}</td>
                  <td className="py-3 px-4 text-right font-bold text-slate-900">{formatCurrency(p.total_cost, currency)}</td>
                  <td className="py-3 px-4 text-right font-bold text-amber-700">{formatCurrency(p.cost_per_kg, currency)}</td>
                  <td className="py-3 px-4 text-center">
                    <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                      p.payment_status === 'PAID'
                        ? 'bg-emerald-100 text-[#165b37]'
                        : p.payment_status === 'PARTIAL'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-700'
                    }`}>
                      {p.payment_status}
                    </span>
                  </td>
                </tr>
              ))}
              {filteredPurchases.length === 0 && (
                <tr>
                  <td colSpan="10" className="py-8 text-center text-slate-400">
                    No maize purchases recorded yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Maize Purchase Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-xl w-full overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 bg-[#0d2e1c] text-white flex items-center justify-between border-b border-[#165b37]">
              <div className="flex items-center gap-2">
                <Wheat className="w-5 h-5 text-[#f3a818]" />
                <h3 className="font-bold text-sm">Record Raw Maize Consignment (Admin Stock-In)</h3>
              </div>
              <button onClick={() => setShowModal(false)} className="text-emerald-200 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto text-xs">
              {errorMsg && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Purchase Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.purchase_date}
                    onChange={(e) => setFormData({ ...formData, purchase_date: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Supplier / Farmer Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Kiprono Grain Farms"
                    value={formData.supplier_name}
                    onChange={(e) => setFormData({ ...formData, supplier_name: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Supplier Phone</label>
                  <input
                    type="text"
                    placeholder="0700..."
                    value={formData.supplier_phone}
                    onChange={(e) => setFormData({ ...formData, supplier_phone: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Number of Bags *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 100"
                    value={formData.bags_count}
                    onChange={(e) => setFormData({ ...formData, bags_count: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Weight / Bag (Kg)</label>
                  <input
                    type="number"
                    value={formData.weight_per_bag_kg}
                    onChange={(e) => setFormData({ ...formData, weight_per_bag_kg: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Price / Bag ({currency}) *</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 3200"
                    value={formData.price_per_bag}
                    onChange={(e) => setFormData({ ...formData, price_per_bag: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Moisture % (Optional)</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="e.g. 13.5"
                    value={formData.moisture_content}
                    onChange={(e) => setFormData({ ...formData, moisture_content: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Transport Cost ({currency})</label>
                  <input
                    type="number"
                    value={formData.transport_cost}
                    onChange={(e) => setFormData({ ...formData, transport_cost: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              {/* Real-time Calculation Summary Box */}
              <div className="bg-amber-50/80 border border-amber-200 p-3.5 rounded-xl space-y-1.5">
                <div className="flex justify-between text-slate-700">
                  <span>Total Grain Weight:</span>
                  <span className="font-bold text-slate-900">{formatNumber(totalWeightKg)} kg</span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>Grain Subtotal:</span>
                  <span className="font-semibold text-slate-900">{formatCurrency(bags * pricePerBag, currency)}</span>
                </div>
                <div className="flex justify-between text-slate-700 font-bold border-t border-amber-200 pt-1">
                  <span>Total Purchase Cost:</span>
                  <span className="text-slate-950 text-sm">{formatCurrency(totalCost, currency)}</span>
                </div>
                <div className="flex justify-between text-amber-900 font-bold">
                  <span>Effective Landed Cost / Kg:</span>
                  <span>{formatCurrency(effectiveCostPerKg, currency)} / kg</span>
                </div>
              </div>

              {/* Payment Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount Paid ({currency})</label>
                  <input
                    type="number"
                    placeholder={totalCost.toString()}
                    value={formData.amount_paid}
                    onChange={(e) => setFormData({ ...formData, amount_paid: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg font-bold"
                  />
                  <div className="flex gap-2 mt-1">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, amount_paid: totalCost.toString() })}
                      className="text-[10px] text-amber-800 underline font-semibold"
                    >
                      Pay Full
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, amount_paid: '0' })}
                      className="text-[10px] text-slate-500 underline"
                    >
                      Zero (Credit)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={formData.payment_method}
                    onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="Cash">Cash</option>
                    <option value="M-Pesa">M-Pesa</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Credit">Credit / Unpaid</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes / Batch Remarks</label>
                <input
                  type="text"
                  placeholder="e.g. Delivered by lorry KCD 123A, clean grade A dry maize"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#f3a818] hover:bg-[#d9910d] font-black text-[#0d2e1c] rounded-lg transition"
                >
                  {submitting ? 'Saving...' : 'Confirm Stock-In'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Authorization Modal */}
      <AdminPinModal
        isOpen={showPinModal}
        onClose={() => setShowPinModal(false)}
        onSuccess={() => {
          setIsAdmin(true);
          setShowModal(true);
        }}
        title="Admin: Authorize Maize Purchase"
      />
    </div>
  );
}
