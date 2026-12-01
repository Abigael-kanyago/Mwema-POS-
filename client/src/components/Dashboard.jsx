import React from 'react';
import {
  AlertTriangle,
  Factory,
  ArrowRight,
  Receipt
} from 'lucide-react';
import { formatCurrency, formatNumber } from '../api';
import ProfitLossGraph from './ProfitLossGraph';
import EndOfDaySummary from './EndOfDaySummary';

export default function Dashboard({ data, setActiveTab, settings }) {
  if (!data) return <div className="p-8 text-center text-slate-500 font-medium">Loading dashboard data...</div>;

  const currency = settings?.currency_symbol || 'KES';
  const {
    lowStockAlerts = [],
    recentSales = [],
    recentBatches = [],
    pnlTrend = [],
    endOfDay = {},
    financialSummary = {}
  } = data;

  return (
    <div className="p-3.5 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      {/* 1. LOW STOCK ALERT (If any items need attention) */}
      {lowStockAlerts.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 flex items-center justify-between text-xs shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span className="text-amber-950 font-bold">
              Low Stock Notice: {lowStockAlerts.length} product{lowStockAlerts.length > 1 ? 's' : ''} below minimum threshold ({lowStockAlerts.map(i => i.name).slice(0, 2).join(', ')}...).
            </span>
          </div>
          <button
            onClick={() => setActiveTab('products')}
            className="font-bold text-amber-900 hover:text-amber-950 underline flex items-center gap-1 shrink-0 ml-3"
          >
            Review Stock <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* 3. CORE END-OF-DAY OPERATIONS CLOSING TALLY */}
      <EndOfDaySummary
        endOfDay={endOfDay}
        setActiveTab={setActiveTab}
        currency={currency}
      />

      {/* 4. PROFIT & LOSS PERFORMANCE GRAPH */}
      <ProfitLossGraph
        pnlTrend={pnlTrend}
        financialSummary={financialSummary}
        currency={currency}
      />

      {/* 5. RECENT ACTIVITY: LATEST MILLING BATCHES & SALES INVOICES */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Latest Milling Runs & Extraction Yield */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Factory className="w-4 h-4 text-[#165b37]" />
                <h3 className="font-bold text-[#0d2e1c] text-sm">Latest Milling Batches</h3>
              </div>
              <button
                onClick={() => setActiveTab('production')}
                className="text-xs font-bold text-[#165b37] hover:underline"
              >
                View Production
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px]">
                  <tr>
                    <th className="py-2 px-3">Batch #</th>
                    <th className="py-2 px-3">Date</th>
                    <th className="py-2 px-3 text-right">Maize In</th>
                    <th className="py-2 px-3 text-right">Flour Yield</th>
                    <th className="py-2 px-3 text-center">Extraction %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentBatches.slice(0, 5).map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50 transition">
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-900">{b.batch_number}</td>
                      <td className="py-2.5 px-3 text-slate-600">{b.production_date}</td>
                      <td className="py-2.5 px-3 text-right font-medium text-slate-800">{formatNumber(b.maize_consumed_kg)} kg</td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#165b37]">{formatNumber(b.flour_total_weight_kg)} kg</td>
                      <td className="py-2.5 px-3 text-center">
                        <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-amber-50 text-[#0d2e1c] border border-amber-200">
                          {b.extraction_rate_percent}%
                        </span>
                      </td>
                    </tr>
                  ))}
                  {recentBatches.length === 0 && (
                    <tr>
                      <td colSpan="5" className="py-6 text-center text-slate-400">
                        No production batches recorded yet
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right: Recent Sales & Dispatches */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#165b37]" />
                <h3 className="font-bold text-[#0d2e1c] text-sm">Recent Sales Invoices</h3>
              </div>
              <button
                onClick={() => setActiveTab('sales')}
                className="text-xs font-bold text-[#165b37] hover:underline"
              >
                View All Sales
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px]">
                  <tr>
                    <th className="py-2 px-3">Invoice #</th>
                    <th className="py-2 px-3">Customer</th>
                    <th className="py-2 px-3 text-right">Amount</th>
                    <th className="py-2 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentSales.slice(0, 5).map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50 transition">
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-900">{s.invoice_number}</td>
                      <td className="py-2.5 px-3 font-medium text-slate-800 truncate max-w-[140px]">{s.customer_name}</td>
                      <td className="py-2.5 px-3 text-right font-black text-slate-900">{formatCurrency(s.total_amount, currency)}</td>
                      <td className="py-2.5 px-3 text-center">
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
                    </tr>
                  ))}
                  {recentSales.length === 0 && (
                    <tr>
                      <td colSpan="4" className="py-6 text-center text-slate-400">
                        No sales transactions recorded yet
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
