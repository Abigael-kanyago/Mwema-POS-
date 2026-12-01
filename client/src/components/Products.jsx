import React, { useState } from 'react';
import { Package, Plus, Search, Edit3, Sliders, AlertTriangle, Lock } from 'lucide-react';
import { fetchJson, formatCurrency, formatNumber } from '../api';
import AdminPinModal from './AdminPinModal';

export default function Products({ products = [], settings, onDataChange, isAdmin, setIsAdmin }) {
  const currency = settings?.currency_symbol || 'KES';
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [newProd, setNewProd] = useState({
    name: '',
    category: 'FLOUR',
    sku: '',
    unit_size_kg: 2,
    package_type: 'Packet (2kg)',
    current_stock: 0,
    min_stock_alert: 20,
    cost_price: 140,
    selling_price: 180,
    wholesale_price: 170
  });

  const [adjustment, setAdjustment] = useState({
    product_id: '',
    quantity: 0,
    reason: 'Inventory Audit Adjustment',
    adjustment_type: 'FINISHED_PRODUCT'
  });

  const requireAdmin = (action) => {
    if (isAdmin) {
      action();
    } else {
      setPendingAction(() => action);
      setShowPinModal(true);
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchCat = selectedCategory === 'ALL' || p.category === selectedCategory;
    const matchSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.sku && p.sku.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchCat && matchSearch;
  });

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await fetchJson('/products', {
        method: 'POST',
        body: JSON.stringify(newProd)
      });
      setShowAddModal(false);
      setNewProd({
        name: '',
        category: 'FLOUR',
        sku: '',
        unit_size_kg: 2,
        package_type: 'Packet (2kg)',
        current_stock: 0,
        min_stock_alert: 20,
        cost_price: 140,
        selling_price: 180,
        wholesale_price: 170
      });
      if (onDataChange) onDataChange();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdjustStock = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await fetchJson('/products/adjust-stock', {
        method: 'POST',
        body: JSON.stringify(adjustment)
      });
      setShowAdjustModal(false);
      if (onDataChange) onDataChange();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-3.5 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      {/* Top Bar with Filters and Actions */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search product name or SKU..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-[#165b37]"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
            {['ALL', 'FLOUR', 'BY_PRODUCT', 'PACKAGING'].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-[#165b37] text-white font-bold'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {cat === 'ALL' ? 'All' : cat === 'FLOUR' ? 'Flour' : cat === 'BY_PRODUCT' ? 'Bran' : 'Bags'}
              </button>
            ))}
          </div>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              onClick={() => requireAdmin(() => setShowAddModal(true))}
              className="flex items-center gap-1.5 px-4 py-2 bg-[#0d2e1c] hover:bg-[#14422b] text-white font-bold text-xs rounded-xl shadow-xs transition"
            >
              <Plus className="w-4 h-4 text-[#f3a818]" />
              <span>Add Product</span>
            </button>
          </div>
        )}
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-600 uppercase font-semibold">
              <tr>
                <th className="py-3 px-4">Product Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Pack Size</th>
                <th className="py-3 px-4 text-right">In Stock</th>
                <th className="py-3 px-4 text-right">Cost Price</th>
                <th className="py-3 px-4 text-right">Selling Price</th>
                <th className="py-3 px-4 text-right">Wholesale Price</th>
                <th className="py-3 px-4 text-center">Status</th>
                {isAdmin && <th className="py-3 px-4 text-center">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.map((p) => {
                const inStock = p.current_stock > 0;
                const isLow = p.current_stock <= p.min_stock_alert && inStock;
                return (
                  <tr key={p.id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900 block">{p.name}</span>
                      <span className="text-[11px] text-slate-400 font-mono">{p.sku}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-medium text-[11px]">
                        {p.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-medium">
                      {p.package_type} ({p.unit_size_kg} kg)
                    </td>
                    <td className="py-3 px-4 text-right font-black text-slate-900">
                      {formatNumber(p.current_stock, 0)} units
                    </td>
                    <td className="py-3 px-4 text-right text-slate-500 font-medium">
                      {formatCurrency(p.cost_price, currency)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">
                      {formatCurrency(p.selling_price, currency)}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-[#165b37]">
                      {formatCurrency(p.wholesale_price, currency)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                        !inStock
                          ? 'bg-rose-100 text-rose-700'
                          : isLow
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-[#165b37]'
                      }`}>
                        {!inStock ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock'}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => {
                            requireAdmin(() => {
                              setAdjustment({
                                product_id: p.id,
                                quantity: 0,
                                reason: 'Stock Audit / Breakage',
                                adjustment_type: 'FINISHED_PRODUCT'
                              });
                              setSelectedProduct(p);
                              setShowAdjustModal(true);
                            });
                          }}
                          className="px-2.5 py-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded text-[11px] font-semibold transition"
                        >
                          Adjust Stock
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Product Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full overflow-hidden flex flex-col">
            <div className="p-4 bg-[#0d2e1c] text-white flex items-center justify-between border-b border-[#165b37]">
              <h3 className="font-bold text-sm">Add New Finished Product (Admin)</h3>
              <button onClick={() => setShowAddModal(false)} className="text-emerald-200 hover:text-white">✕</button>
            </div>
            <form onSubmit={handleCreateProduct} className="p-6 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. MWEMA Fortified Flour (5kg)"
                  value={newProd.name}
                  onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={newProd.category}
                    onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="FLOUR">Flour (Unga)</option>
                    <option value="BY_PRODUCT">By-Product (Bran/Pumba)</option>
                    <option value="PACKAGING">Packaging Bags</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">SKU / Code</label>
                  <input
                    type="text"
                    placeholder="MW-FL-..."
                    value={newProd.sku}
                    onChange={(e) => setNewProd({ ...newProd, sku: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit Weight (Kg) *</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={newProd.unit_size_kg}
                    onChange={(e) => setNewProd({ ...newProd, unit_size_kg: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Package Type</label>
                  <input
                    type="text"
                    placeholder="e.g. Packet (2kg) or Bag (50kg)"
                    value={newProd.package_type}
                    onChange={(e) => setNewProd({ ...newProd, package_type: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Cost Price ({currency})</label>
                  <input
                    type="number"
                    value={newProd.cost_price}
                    onChange={(e) => setNewProd({ ...newProd, cost_price: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Selling Price ({currency}) *</label>
                  <input
                    type="number"
                    required
                    value={newProd.selling_price}
                    onChange={(e) => setNewProd({ ...newProd, selling_price: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Wholesale Price</label>
                  <input
                    type="number"
                    value={newProd.wholesale_price}
                    onChange={(e) => setNewProd({ ...newProd, wholesale_price: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Initial Stock</label>
                  <input
                    type="number"
                    value={newProd.current_stock}
                    onChange={(e) => setNewProd({ ...newProd, current_stock: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Low Stock Alert Threshold</label>
                  <input
                    type="number"
                    value={newProd.min_stock_alert}
                    onChange={(e) => setNewProd({ ...newProd, min_stock_alert: e.target.value })}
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
                  className="px-5 py-2 bg-[#165b37] hover:bg-[#124c2e] text-white font-bold rounded-lg"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Adjust Stock Modal */}
      {showAdjustModal && selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden">
            <div className="p-4 bg-[#0d2e1c] text-white flex items-center justify-between border-b border-[#165b37]">
              <h3 className="font-bold text-sm">Adjust Stock (Admin): {selectedProduct.name}</h3>
              <button onClick={() => setShowAdjustModal(false)} className="text-emerald-200 hover:text-white">✕</button>
            </div>
            <form onSubmit={handleAdjustStock} className="p-6 space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg flex justify-between items-center text-slate-700">
                <span>Current Stock:</span>
                <span className="font-black text-slate-900">{selectedProduct.current_stock} units</span>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Quantity to Adjust (+ to add, - to subtract)
                </label>
                <input
                  type="number"
                  required
                  placeholder="e.g. -5 or 10"
                  value={adjustment.quantity}
                  onChange={(e) => setAdjustment({ ...adjustment, quantity: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reason for Adjustment</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Burst packet, physical stock audit variance"
                  value={adjustment.reason}
                  onChange={(e) => setAdjustment({ ...adjustment, reason: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAdjustModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#f3a818] text-[#0d2e1c] font-black rounded-lg hover:bg-[#d9910d]"
                >
                  Apply Adjustment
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
        title="Admin: Authorize Product Action"
      />
    </div>
  );
}
