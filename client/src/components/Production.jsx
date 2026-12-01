import React, { useState, useEffect, useMemo } from 'react';
import { Factory, Plus, Wheat, Package, AlertCircle, CheckCircle2, Gauge, Zap, Lock } from 'lucide-react';
import { fetchJson, formatCurrency, formatNumber } from '../api';
import AdminPinModal from './AdminPinModal';

export default function Production({ products = [], settings, onDataChange, isAdmin, setIsAdmin }) {
  const currency = settings?.currency_symbol || 'KES';
  const [batches, setBatches] = useState([]);
  const [stockSummary, setStockSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Form State
  const [batchData, setBatchData] = useState({
    production_date: new Date().toISOString().split('T')[0],
    miller_name: 'Head Miller',
    maize_consumed_kg: '',
    milling_hours: 4,
    electricity_units: 80,
    labor_cost: 0,
    notes: '',
    outputs: [] // [{ product_id, quantity_produced }]
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await fetchJson('/production');
      setBatches(res.batches || []);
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

  const handleOpenModal = () => {
    if (!isAdmin) {
      setShowPinModal(true);
    } else {
      openNewBatchModal();
    }
  };

  // Initialize output entries for flour & bran products when modal opens
  const openNewBatchModal = () => {
    const initialOutputs = products
      .filter((p) => p.category === 'FLOUR' || p.category === 'BY_PRODUCT')
      .map((p) => ({
        product_id: p.id,
        product_name: p.name,
        category: p.category,
        unit_size_kg: p.unit_size_kg,
        package_type: p.package_type,
        quantity_produced: 0
      }));

    setBatchData({
      production_date: new Date().toISOString().split('T')[0],
      miller_name: 'Head Miller',
      maize_consumed_kg: '',
      milling_hours: 4,
      electricity_units: 80,
      labor_cost: 0,
      notes: '',
      outputs: initialOutputs
    });
    setErrorMsg('');
    setShowModal(true);
  };

  const updateOutputQty = (productId, qty) => {
    setBatchData((prev) => ({
      ...prev,
      outputs: prev.outputs.map((out) =>
        out.product_id === productId
          ? { ...out, quantity_produced: parseFloat(qty) || 0 }
          : out
      )
    }));
  };

  // Live calculations for extraction rate & yields
  const consumedMaize = parseFloat(batchData.maize_consumed_kg) || 0;

  const yieldCalc = useMemo(() => {
    let flourKg = 0;
    let branKg = 0;

    batchData.outputs.forEach((item) => {
      const totalWeight = item.quantity_produced * item.unit_size_kg;
      if (item.category === 'FLOUR') {
        flourKg += totalWeight;
      } else if (item.category === 'BY_PRODUCT') {
        branKg += totalWeight;
      }
    });

    const totalOutputKg = flourKg + branKg;
    const wasteKg = Math.max(0, consumedMaize - totalOutputKg);
    const extractionRate = consumedMaize > 0 ? ((flourKg / consumedMaize) * 100).toFixed(1) : 0;
    const branRate = consumedMaize > 0 ? ((branKg / consumedMaize) * 100).toFixed(1) : 0;
    const wasteRate = consumedMaize > 0 ? ((wasteKg / consumedMaize) * 100).toFixed(1) : 0;

    return {
      flourKg,
      branKg,
      totalOutputKg,
      wasteKg,
      extractionRate,
      branRate,
      wasteRate,
      isOverOutput: totalOutputKg > consumedMaize && consumedMaize > 0
    };
  }, [batchData.outputs, consumedMaize]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (consumedMaize <= 0) {
      setErrorMsg('Please specify how many KGs of raw maize were fed into the mill.');
      return;
    }

    if (stockSummary && consumedMaize > stockSummary.currentMaizeKg) {
      setErrorMsg(`Not enough maize in store! Available: ${stockSummary.currentMaizeKg} kg, Entered: ${consumedMaize} kg`);
      return;
    }

    if (yieldCalc.totalOutputKg <= 0) {
      setErrorMsg('Please enter produced quantities for at least one flour or bran product.');
      return;
    }

    if (yieldCalc.isOverOutput) {
      setErrorMsg(`Total outputs (${yieldCalc.totalOutputKg} kg) cannot exceed raw maize input (${consumedMaize} kg)!`);
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    try {
      const payload = {
        production_date: batchData.production_date,
        miller_name: batchData.miller_name,
        maize_consumed_kg: consumedMaize,
        milling_hours: batchData.milling_hours,
        electricity_units: batchData.electricity_units,
        labor_cost: batchData.labor_cost,
        outputs: batchData.outputs
          .filter((out) => out.quantity_produced > 0)
          .map((out) => ({
            product_id: out.product_id,
            quantity_produced: out.quantity_produced
          })),
        notes: batchData.notes
      };

      await fetchJson('/production', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      setShowModal(false);
      loadData();
      if (onDataChange) onDataChange();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to record batch');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-3.5 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      {/* Header Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-[#f3a818] rounded-xl">
            <Wheat className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase">Raw Grain Available</p>
            <h3 className="text-xl font-black text-slate-900">{formatNumber(stockSummary?.currentMaizeKg)} kg</h3>
            <p className="text-xs text-amber-700 font-bold">Ready for milling</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-[#165b37] rounded-xl">
            <Gauge className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase">Total Batches Milled</p>
            <h3 className="text-xl font-black text-slate-900">{batches.length} Runs</h3>
            <p className="text-xs text-slate-500 font-medium">Standard extraction rate ~78%</p>
          </div>
        </div>

        {isAdmin ? (
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase">Production Action</p>
              <h4 className="text-sm font-bold text-slate-900 mt-1">Start New Milling Batch</h4>
              <p className="text-xs text-slate-400">Admin conversion of grain into packaged flour</p>
            </div>
            <button
              onClick={handleOpenModal}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-[#165b37] hover:bg-[#124c2e] text-white font-bold text-xs rounded-xl shadow-xs transition"
            >
              <Plus className="w-4 h-4 text-[#f3a818]" />
              <span>New Batch</span>
            </button>
          </div>
        ) : (
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
            <div className="p-3 bg-amber-50 text-[#f3a818] rounded-xl">
              <Zap className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase">Milling Extraction</p>
              <h3 className="text-xl font-black text-slate-900">78% Yield</h3>
              <p className="text-xs text-slate-400">Standard flour extraction</p>
            </div>
          </div>
        )}
      </div>

      {/* Production Batches List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Milling Batches & Extraction History</h3>
            <p className="text-xs text-slate-500">Record of maize input converted to flour and bran products</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 text-slate-600 uppercase font-semibold">
              <tr>
                <th className="py-3 px-4">Batch Number</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Miller</th>
                <th className="py-3 px-4 text-right">Maize Milled</th>
                <th className="py-3 px-4 text-right">Flour Yield (Kg)</th>
                <th className="py-3 px-4 text-right">Bran Yield (Kg)</th>
                <th className="py-3 px-4 text-right">Wastage (Kg)</th>
                <th className="py-3 px-4 text-center">Extraction %</th>
                <th className="py-3 px-4">Packaged Outputs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {batches.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50 transition">
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">{b.batch_number}</td>
                  <td className="py-3 px-4 text-slate-600">{b.production_date}</td>
                  <td className="py-3 px-4 text-slate-800 font-medium">{b.miller_name}</td>
                  <td className="py-3 px-4 text-right font-bold text-slate-900">{formatNumber(b.maize_consumed_kg)} kg</td>
                  <td className="py-3 px-4 text-right font-bold text-[#165b37]">{formatNumber(b.flour_total_weight_kg)} kg</td>
                  <td className="py-3 px-4 text-right font-medium text-blue-600">{formatNumber(b.bran_total_weight_kg)} kg</td>
                  <td className="py-3 px-4 text-right text-slate-400">{formatNumber(b.waste_weight_kg)} kg</td>
                  <td className="py-3 px-4 text-center">
                    <span className="px-2.5 py-1 bg-amber-100 text-amber-900 rounded-full font-bold text-[11px] border border-amber-200">
                      {b.extraction_rate_percent}%
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="space-y-1">
                      {b.outputs?.map((out, idx) => (
                        <span key={idx} className="inline-block mr-1.5 mb-1 px-2 py-0.5 bg-emerald-50 text-[#165b37] border border-emerald-200 rounded text-[10px] font-semibold">
                          {out.quantity_produced}x {out.product_name}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
              {batches.length === 0 && (
                <tr>
                  <td colSpan="9" className="py-8 text-center text-slate-400">
                    No production batches recorded yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record New Batch Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[92vh]">
            <div className="p-4 bg-[#0d2e1c] text-white flex items-center justify-between border-b border-[#165b37]">
              <div className="flex items-center gap-2">
                <Factory className="w-5 h-5 text-[#f3a818]" />
                <h3 className="font-bold text-sm">Record Milling Batch & Output Yield (Admin)</h3>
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

              {/* Input Maize & Miller */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Production Date *</label>
                  <input
                    type="date"
                    required
                    value={batchData.production_date}
                    onChange={(e) => setBatchData({ ...batchData, production_date: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Miller / Operator *</label>
                  <input
                    type="text"
                    required
                    value={batchData.miller_name}
                    onChange={(e) => setBatchData({ ...batchData, miller_name: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Maize Input (Kg) * <span className="text-[10px] text-amber-800 font-bold">({stockSummary?.currentMaizeKg || 0} in store)</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 5000"
                    value={batchData.maize_consumed_kg}
                    onChange={(e) => setBatchData({ ...batchData, maize_consumed_kg: e.target.value })}
                    className="w-full p-2 border border-amber-300 rounded-lg font-bold text-slate-900 bg-amber-50/40"
                  />
                </div>
              </div>

              {/* Operating Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Milling Time (Hours)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={batchData.milling_hours}
                    onChange={(e) => setBatchData({ ...batchData, milling_hours: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Electricity Tokens / Units (kWh)</label>
                  <input
                    type="number"
                    value={batchData.electricity_units}
                    onChange={(e) => setBatchData({ ...batchData, electricity_units: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Direct Labor Cost ({currency})</label>
                  <input
                    type="number"
                    value={batchData.labor_cost}
                    onChange={(e) => setBatchData({ ...batchData, labor_cost: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              {/* Output Products Produced */}
              <div>
                <label className="block font-bold text-slate-900 mb-2">
                  Finished Goods & By-Products Produced
                </label>
                <div className="space-y-2 border border-slate-200 rounded-xl p-3 bg-slate-50/50 max-h-48 overflow-y-auto">
                  {batchData.outputs.map((out) => (
                    <div key={out.product_id} className="flex items-center justify-between gap-3 p-2 bg-white border border-slate-200 rounded-lg">
                      <div className="flex-1">
                        <span className="font-bold text-slate-900 block">{out.product_name}</span>
                        <span className="text-[11px] text-slate-500">
                          {out.package_type} ({out.unit_size_kg} kg each)
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold text-slate-600">Qty Packets/Bags:</span>
                        <input
                          type="number"
                          min="0"
                          value={out.quantity_produced || ''}
                          onChange={(e) => updateOutputQty(out.product_id, e.target.value)}
                          placeholder="0"
                          className="w-20 p-1.5 border border-slate-300 rounded font-bold text-right text-xs"
                        />
                        <span className="w-16 text-right font-medium text-slate-500 text-[11px]">
                          = {(out.quantity_produced * out.unit_size_kg).toFixed(0)} kg
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Live Extraction Yield Calculation Dashboard */}
              <div className="bg-[#0d2e1c] text-white p-4 rounded-xl space-y-2 border border-[#165b37]">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-emerald-200">Total Sifted Flour Output:</span>
                  <span className="font-bold text-[#f3a818] text-sm">
                    {formatNumber(yieldCalc.flourKg)} kg ({yieldCalc.extractionRate}%)
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-emerald-200">Total Bran & Animal Feed:</span>
                  <span className="font-bold text-blue-300 text-sm">
                    {formatNumber(yieldCalc.branKg)} kg ({yieldCalc.branRate}%)
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs border-t border-[#184e32] pt-2">
                  <span className="text-emerald-200">Milling Loss / Dust Wastage:</span>
                  <span className={`font-bold text-sm ${yieldCalc.isOverOutput ? 'text-rose-400' : 'text-slate-300'}`}>
                    {yieldCalc.isOverOutput ? 'Outputs exceed input!' : `${formatNumber(yieldCalc.wasteKg)} kg (${yieldCalc.wasteRate}%)`}
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Milling Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Sieve 45 used, moisture optimal, clean dry flour"
                  value={batchData.notes}
                  onChange={(e) => setBatchData({ ...batchData, notes: e.target.value })}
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
                  className="px-5 py-2 bg-[#165b37] hover:bg-[#124c2e] font-bold text-white rounded-lg transition"
                >
                  {submitting ? 'Recording Batch...' : 'Confirm Production Run'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin PIN Unlock Modal */}
      <AdminPinModal
        isOpen={showPinModal}
        onClose={() => setShowPinModal(false)}
        onSuccess={() => {
          setIsAdmin(true);
          openNewBatchModal();
        }}
        title="Admin: Authorize Milling Batch"
      />
    </div>
  );
}
