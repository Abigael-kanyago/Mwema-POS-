import React, { useState, useEffect } from 'react';
import { History, Search, Download, FileSpreadsheet, Plus, Trash2, Calendar, Lock, AlertCircle, CheckCircle2, DollarSign, FileText } from 'lucide-react';
import { fetchJson, formatCurrency } from '../api';
import ReceiptModal from './ReceiptModal';
import AdminPinModal from './AdminPinModal';
import { exportSalesListToExcel } from '../exportUtils';

export default function SalesHistory({ settings, products = [], customers = [], onSaleComplete, isAdmin, setIsAdmin }) {
  const currency = settings?.currency_symbol || 'KES';
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedSale, setSelectedSale] = useState(null);

  // New Sale Modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Sale form state
  const [saleForm, setSaleForm] = useState({
    sale_date: new Date().toISOString().split('T')[0],
    customer_id: '',
    customer_name: 'Walk-in Customer',
    items: [], // [{ product_id, quantity, unit_price }]
    discount: 0,
    payment_method: 'CASH',
    payment_reference: '',
    amount_paid: '',
    served_by: 'Admin / Dispatch',
    notes: ''
  });

  const loadSales = async () => {
    try {
      setLoading(true);
      const res = await fetchJson('/sales');
      setSales(res.sales || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSales();
  }, []);

  const openNewSale = () => {
    if (!isAdmin) {
      setShowPinModal(true);
      return;
    }

    // Initialize with 1 empty item if products exist
    const defaultItem = products.length > 0 ? [{
      product_id: products[0].id,
      quantity: 1,
      unit_price: products[0].selling_price
    }] : [];

    setSaleForm({
      sale_date: new Date().toISOString().split('T')[0],
      customer_id: '',
      customer_name: 'Walk-in Customer',
      items: defaultItem,
      discount: 0,
      payment_method: 'CASH',
      payment_reference: '',
      amount_paid: '',
      served_by: 'Admin / Dispatch',
      notes: ''
    });
    setErrorMsg('');
    setShowAddModal(true);
  };

  const addItemRow = () => {
    if (products.length === 0) return;
    setSaleForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          product_id: products[0].id,
          quantity: 1,
          unit_price: products[0].selling_price
        }
      ]
    }));
  };

  const updateItemRow = (index, field, value) => {
    setSaleForm((prev) => {
      const newItems = [...prev.items];
      if (field === 'product_id') {
        const prod = products.find((p) => p.id === parseInt(value));
        newItems[index] = {
          ...newItems[index],
          product_id: parseInt(value),
          unit_price: prod ? prod.selling_price : 0
        };
      } else if (field === 'quantity') {
        newItems[index].quantity = parseFloat(value) || 0;
      } else if (field === 'unit_price') {
        newItems[index].unit_price = parseFloat(value) || 0;
      }
      return { ...prev, items: newItems };
    });
  };

  const removeItemRow = (index) => {
    setSaleForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  // Calculations for modal
  const subtotal = saleForm.items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
  const discountVal = parseFloat(saleForm.discount) || 0;
  const grandTotal = Math.max(0, subtotal - discountVal);
  const paidVal = saleForm.amount_paid === '' ? grandTotal : parseFloat(saleForm.amount_paid) || 0;
  const balanceDue = Math.max(0, grandTotal - paidVal);

  const handleSaveSale = async (e) => {
    e.preventDefault();
    if (saleForm.items.length === 0) {
      setErrorMsg('Please add at least one product item.');
      return;
    }

    if (balanceDue > 0 && !saleForm.customer_id) {
      setErrorMsg('Please select a customer account for credit or partial sales.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    try {
      const selectedCustomer = customers.find((c) => c.id === parseInt(saleForm.customer_id));
      const payload = {
        sale_date: saleForm.sale_date,
        customer_id: saleForm.customer_id ? parseInt(saleForm.customer_id) : null,
        customer_name: selectedCustomer ? selectedCustomer.name : saleForm.customer_name,
        items: saleForm.items.map((i) => {
          const prod = products.find((p) => p.id === i.product_id);
          return {
            product_id: i.product_id,
            product_name: prod ? prod.name : 'Flour',
            quantity: i.quantity,
            unit_price: i.unit_price
          };
        }),
        discount: discountVal,
        tax: 0,
        payment_method: saleForm.payment_method,
        payment_reference: saleForm.payment_reference,
        amount_paid: paidVal,
        served_by: saleForm.served_by,
        notes: saleForm.notes
      };

      const res = await fetchJson('/sales', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      setShowAddModal(false);
      loadSales();
      if (onSaleComplete) onSaleComplete();

      // Show receipt view for the recorded sale
      setSelectedSale({
        invoice_number: res.data.invoiceNumber,
        sale_date: payload.sale_date,
        customer_name: payload.customer_name,
        served_by: payload.served_by,
        items: payload.items.map((i) => ({
          ...i,
          total_price: i.quantity * i.unit_price
        })),
        subtotal,
        discount: discountVal,
        total_amount: grandTotal,
        amount_paid: paidVal,
        balance_due: balanceDue,
        payment_method: payload.payment_method,
        payment_reference: payload.payment_reference
      });
    } catch (err) {
      setErrorMsg(err.message || 'Failed to record sale');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredSales = sales.filter((s) => {
    const matchStatus = statusFilter === 'ALL' || s.payment_status === statusFilter;
    const matchSearch =
      s.invoice_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.customer_name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchStatus && matchSearch;
  });

  const totals = filteredSales.reduce(
    (acc, s) => ({
      total: acc.total + s.total_amount,
      paid: acc.paid + s.amount_paid,
      balance: acc.balance + s.balance_due
    }),
    { total: 0, paid: 0, balance: 0 }
  );

  return (
    <div className="p-3.5 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      {/* Summary KPI Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 font-semibold uppercase">Total Sales In View</span>
          <p className="text-xl font-black text-slate-900 mt-1">{formatCurrency(totals.total, currency)}</p>
          <p className="text-xs text-slate-400 mt-0.5">{filteredSales.length} invoices recorded</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 font-semibold uppercase">Cash Collected</span>
          <p className="text-xl font-black text-[#165b37] mt-1">{formatCurrency(totals.paid, currency)}</p>
          <p className="text-xs text-slate-400 mt-0.5">Realized revenue</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs text-slate-500 font-semibold uppercase">Uncollected Credit</span>
          <p className="text-xl font-black text-amber-700 mt-1">{formatCurrency(totals.balance, currency)}</p>
          <p className="text-xs text-slate-400 mt-0.5">Customer balance due</p>
        </div>
        {isAdmin ? (
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500 font-semibold uppercase">Action</span>
              <h4 className="text-sm font-bold text-slate-900 mt-0.5">New Sale Record</h4>
              <p className="text-xs text-slate-400">Wholesale & retail invoice</p>
            </div>
            <button
              onClick={openNewSale}
              className="flex items-center gap-1.5 px-3.5 py-2.5 bg-[#165b37] hover:bg-[#124c2e] text-white font-bold text-xs rounded-xl shadow-xs transition"
            >
              <Plus className="w-4 h-4 text-[#f3a818]" />
              <span>Record Sale</span>
            </button>
          </div>
        ) : (
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-xs text-slate-500 font-semibold uppercase">Total Invoices</span>
            <p className="text-xl font-black text-slate-900 mt-1">{filteredSales.length}</p>
            <p className="text-xs text-slate-400 mt-0.5">Completed dispatch records</p>
          </div>
        )}
      </div>

      {/* Sales Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Filters */}
        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search invoice # or customer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-[#165b37]"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="flex items-center gap-1.5">
              {['ALL', 'PAID', 'PARTIAL', 'CREDIT'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    statusFilter === st
                      ? 'bg-[#0d2e1c] text-white font-bold'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <button
              onClick={() => exportSalesListToExcel(filteredSales, currency)}
              title="Export filtered sales list to Excel (.xlsx)"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#165b37] hover:bg-[#124c2e] text-white text-xs font-bold rounded-lg transition shrink-0 ml-auto"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#f3a818]" />
              <span>Export Excel</span>
            </button>
          </div>
        </div>

        {/* Invoices List */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-600 uppercase font-semibold">
              <tr>
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Items Summary</th>
                <th className="py-3 px-4">Payment Method</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">Paid</th>
                <th className="py-3 px-4 text-right">Balance Due</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSales.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50 transition">
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">{s.invoice_number}</td>
                  <td className="py-3 px-4 text-slate-600">{s.sale_date}</td>
                  <td className="py-3 px-4 font-semibold text-slate-900">{s.customer_name}</td>
                  <td className="py-3 px-4 text-slate-600">
                    {s.items?.map((i) => `${i.quantity}x ${i.product_name}`).join(', ')}
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-medium text-[11px]">
                      {s.payment_method}
                    </span>
                    {s.payment_reference && (
                      <span className="block text-[10px] text-slate-400 font-mono mt-0.5">
                        {s.payment_reference}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-black text-slate-900">{formatCurrency(s.total_amount, currency)}</td>
                  <td className="py-3 px-4 text-right font-bold text-[#165b37]">{formatCurrency(s.amount_paid, currency)}</td>
                  <td className="py-3 px-4 text-right font-bold text-amber-700">
                    {s.balance_due > 0 ? formatCurrency(s.balance_due, currency) : '-'}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                      s.payment_status === 'PAID'
                        ? 'bg-emerald-100 text-[#165b37]'
                        : s.payment_status === 'PARTIAL'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-700'
                    }`}>
                      {s.payment_status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <button
                      onClick={() => setSelectedSale(s)}
                      className="p-1.5 hover:bg-slate-100 text-[#165b37] hover:text-[#0d2e1c] rounded-lg transition"
                      title="View & Download Invoice (PDF / Excel)"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredSales.length === 0 && (
                <tr>
                  <td colSpan="10" className="py-8 text-center text-slate-400">
                    No sales invoices found matching filter
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record New Sale Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[92vh]">
            <div className="p-4 bg-[#0d2e1c] text-white flex items-center justify-between border-b border-[#165b37]">
              <div className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-[#f3a818]" />
                <h3 className="font-bold text-sm">Record Sale & Dispatch Invoice</h3>
              </div>
              <button onClick={() => setShowAddModal(false)} className="text-emerald-200 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleSaveSale} className="p-6 space-y-4 overflow-y-auto text-xs">
              {errorMsg && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Customer and Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Sale Date *</label>
                  <input
                    type="date"
                    required
                    value={saleForm.sale_date}
                    onChange={(e) => setSaleForm({ ...saleForm, sale_date: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Customer / Account</label>
                  <select
                    value={saleForm.customer_id}
                    onChange={(e) => {
                      const cid = e.target.value;
                      const c = customers.find((cust) => cust.id === parseInt(cid));
                      setSaleForm({
                        ...saleForm,
                        customer_id: cid,
                        customer_name: c ? c.name : 'Walk-in Customer'
                      });
                    }}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white font-medium"
                  >
                    <option value="">-- Walk-in Retail Customer --</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.current_balance > 0 ? `(Owes ${formatCurrency(c.current_balance, currency)})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Line Items Table */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="font-bold text-slate-900">Products Sold *</label>
                  <button
                    type="button"
                    onClick={addItemRow}
                    className="text-xs font-bold text-[#165b37] hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Product Item
                  </button>
                </div>

                <div className="space-y-2 border border-slate-200 rounded-xl p-3 bg-slate-50/50 max-h-48 overflow-y-auto">
                  {saleForm.items.map((item, idx) => {
                    const prod = products.find((p) => p.id === item.product_id);
                    return (
                      <div key={idx} className="flex items-center gap-2 p-2 bg-white border border-slate-200 rounded-lg">
                        <select
                          value={item.product_id}
                          onChange={(e) => updateItemRow(idx, 'product_id', e.target.value)}
                          className="flex-1 p-1.5 border border-slate-200 rounded font-semibold text-xs"
                        >
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.current_stock} in stock)
                            </option>
                          ))}
                        </select>

                        <div className="w-20">
                          <input
                            type="number"
                            min="1"
                            title="Quantity"
                            placeholder="Qty"
                            value={item.quantity}
                            onChange={(e) => updateItemRow(idx, 'quantity', e.target.value)}
                            className="w-full p-1.5 border border-slate-200 rounded text-right font-bold text-xs"
                          />
                        </div>

                        <div className="w-24">
                          <input
                            type="number"
                            title="Unit Price"
                            placeholder="Price"
                            value={item.unit_price}
                            onChange={(e) => updateItemRow(idx, 'unit_price', e.target.value)}
                            className="w-full p-1.5 border border-slate-200 rounded text-right font-semibold text-xs"
                          />
                        </div>

                        <span className="w-24 text-right font-black text-slate-900 text-xs">
                          {formatCurrency(item.quantity * item.unit_price, currency)}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeItemRow(idx)}
                          className="p-1 text-slate-400 hover:text-rose-600 transition"
                          title="Remove Item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}

                  {saleForm.items.length === 0 && (
                    <div className="p-4 text-center text-slate-400">
                      No items added. Click "Add Product Item" above.
                    </div>
                  )}
                </div>
              </div>

              {/* Totals & Discounts */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal:</span>
                  <span className="font-semibold">{formatCurrency(subtotal, currency)}</span>
                </div>
                <div className="flex justify-between items-center text-slate-600">
                  <span>Discount ({currency}):</span>
                  <input
                    type="number"
                    min="0"
                    value={saleForm.discount}
                    onChange={(e) => setSaleForm({ ...saleForm, discount: e.target.value })}
                    className="w-24 p-1 border border-slate-200 rounded text-right font-semibold"
                  />
                </div>
                <div className="flex justify-between font-black text-base text-[#0d2e1c] pt-1 border-t border-slate-200">
                  <span>Grand Total:</span>
                  <span className="text-[#165b37]">{formatCurrency(grandTotal, currency)}</span>
                </div>
              </div>

              {/* Payment Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={saleForm.payment_method}
                    onChange={(e) => {
                      const pm = e.target.value;
                      setSaleForm({
                        ...saleForm,
                        payment_method: pm,
                        amount_paid: pm === 'CREDIT' ? '0' : saleForm.amount_paid
                      });
                    }}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="CASH">Cash</option>
                    <option value="MPESA">M-Pesa</option>
                    <option value="BANK_TRANSFER">Bank Transfer / Cheque</option>
                    <option value="CREDIT">Credit (On Account)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Reference / Code</label>
                  <input
                    type="text"
                    placeholder="e.g. M-Pesa Code / Bank Ref"
                    value={saleForm.payment_reference}
                    onChange={(e) => setSaleForm({ ...saleForm, payment_reference: e.target.value.toUpperCase() })}
                    className="w-full p-2 border border-slate-200 rounded-lg font-mono uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount Paid ({currency})</label>
                  <input
                    type="number"
                    placeholder={grandTotal.toString()}
                    value={saleForm.amount_paid}
                    onChange={(e) => setSaleForm({ ...saleForm, amount_paid: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Balance Due</label>
                  <div className={`p-2 rounded-lg font-bold ${balanceDue > 0 ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-[#165b37]'}`}>
                    {formatCurrency(balanceDue, currency)}
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes / Dispatch Remarks</label>
                <input
                  type="text"
                  placeholder="e.g. Dispatched to Mama Kevin Wholesale Store"
                  value={saleForm.notes}
                  onChange={(e) => setSaleForm({ ...saleForm, notes: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#165b37] hover:bg-[#124c2e] font-black text-white rounded-lg transition"
                >
                  {submitting ? 'Recording...' : 'Confirm Sale & View Receipt'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reprint Receipt Modal */}
      {selectedSale && (
        <ReceiptModal
          sale={selectedSale}
          settings={settings}
          onClose={() => setSelectedSale(null)}
        />
      )}

      {/* Admin Authorization Modal */}
      <AdminPinModal
        isOpen={showPinModal}
        onClose={() => setShowPinModal(false)}
        onSuccess={() => {
          setIsAdmin(true);
          openNewSale();
        }}
        title="Admin: Authorize Sale Record"
      />
    </div>
  );
}
