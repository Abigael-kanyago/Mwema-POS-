import React, { useState, useEffect } from 'react';
import { BarChart3, Download, FileSpreadsheet, Calendar, TrendingUp, DollarSign, Factory, ShieldCheck, Printer } from 'lucide-react';
import { fetchJson, formatCurrency, formatNumber } from '../api';
import { downloadElementAsPdf, exportFinancialsToExcel } from '../exportUtils';

export default function FinancialReports({ settings }) {
  const currency = settings?.currency_symbol || 'KES';
  const [activeReportTab, setActiveReportTab] = useState('PNL'); // 'PNL', 'YIELD', 'BALANCE_SHEET'
  const [financials, setFinancials] = useState(null);
  const [yieldData, setYieldData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  // Date filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadReports = async () => {
    try {
      setLoading(true);
      let query = '';
      if (startDate && endDate) {
        query = `?start_date=${startDate}&end_date=${endDate}`;
      }
      const [finRes, yieldRes] = await Promise.all([
        fetchJson(`/reports/financials${query}`),
        fetchJson('/reports/production-yield')
      ]);
      setFinancials(finRes.data || null);
      setYieldData(yieldRes.data || null);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [startDate, endDate]);

  const handleDownloadPdf = async () => {
    setGeneratingPdf(true);
    try {
      const reportName = activeReportTab === 'PNL' ? 'Income-Statement-PnL' : activeReportTab === 'YIELD' ? 'Extraction-Yield' : 'Balance-Sheet';
      const filename = `JENMA-${reportName}-${new Date().toISOString().split('T')[0]}.pdf`;
      await downloadElementAsPdf('mwema-report-content', filename);
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handleDownloadExcel = () => {
    exportFinancialsToExcel(activeReportTab, pnl, yieldSummary, balanceSheet, settings);
  };

  const pnl = financials?.pnl;
  const balanceSheet = financials?.balanceSheet;
  const yieldSummary = yieldData?.summary;

  return (
    <div className="p-3.5 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      {/* Controls Bar (Hidden during print) */}
      <div className="no-print flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-xs">
        {/* Report Selector Pills */}
        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'PNL', label: 'Profit & Loss Statement (P&L)' },
            { id: 'YIELD', label: 'Milling & Extraction Yield' },
            { id: 'BALANCE_SHEET', label: 'Balance Sheet & Assets' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveReportTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                activeReportTab === tab.id
                  ? 'bg-[#0d2e1c] text-[#f3a818] shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Date Filters & Download Buttons */}
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
          <div className="flex items-center gap-1 text-xs">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="p-1.5 border border-slate-200 rounded-lg text-xs"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="p-1.5 border border-slate-200 rounded-lg text-xs"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleDownloadPdf}
              disabled={generatingPdf}
              title="Download Statement as PDF Document"
              className="flex items-center gap-1.5 px-3 py-2 bg-[#f3a818] hover:bg-[#d9910d] text-[#0d2e1c] font-black text-xs rounded-xl shadow-xs transition disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{generatingPdf ? 'Generating...' : 'Download PDF'}</span>
            </button>
            <button
              onClick={handleDownloadExcel}
              title="Download Statement as Excel Spreadsheet"
              className="flex items-center gap-1.5 px-3 py-2 bg-[#165b37] hover:bg-[#124c2e] text-white font-bold text-xs rounded-xl shadow-xs transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#f3a818]" />
              <span>Download Excel</span>
            </button>
          </div>
        </div>
      </div>

      {/* PRINTABLE / DOWNLOADABLE REPORT CONTAINER */}
      <div id="mwema-report-content" className="printable-report bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-8 text-slate-900">
        {/* Printable Header with Official Logo */}
        <div className="border-b-2 border-[#165b37] pb-5 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-20 h-16 rounded-xl bg-[#0b1114] overflow-hidden shrink-0 border border-emerald-900/20 shadow-xs">
              <img
                src="/logo.jpeg"
                alt="Jenma Millers Logo"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight uppercase text-[#0d2e1c]">
                {settings?.business_name || 'Jenma Millers Ltd'}
              </h1>
              <p className="text-xs text-[#165b37] font-bold">
                Grade 1 Sifted Maize Flour • "Quality Guaranteed"
              </p>
              <p className="text-xs text-slate-500 mt-1">{settings?.address} • Tel: {settings?.phone}</p>
            </div>
          </div>
          <div className="text-left sm:text-right">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#0d2e1c] bg-[#f3a818]/30 border border-[#f3a818] px-2.5 py-0.5 rounded-md">
              Official Financial Statement
            </span>
            <h3 className="text-base font-bold text-slate-900 mt-1">
              {activeReportTab === 'PNL' && 'Comprehensive Income Statement (P&L)'}
              {activeReportTab === 'YIELD' && 'Production & Extraction Yield Analysis'}
              {activeReportTab === 'BALANCE_SHEET' && 'Balance Sheet & Financial Position'}
            </h3>
            <p className="text-xs text-slate-400">
              Generated: {new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
        </div>

        {/* 1. PROFIT AND LOSS STATEMENT */}
        {activeReportTab === 'PNL' && pnl && (
          <div className="space-y-6 text-xs">
            {/* Executive Highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 no-print">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-slate-500 font-medium">Total Revenue</span>
                <p className="text-lg font-black text-slate-900 mt-1">{formatCurrency(pnl.revenue, currency)}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-slate-500 font-medium">Cost of Goods Sold</span>
                <p className="text-lg font-black text-slate-700 mt-1">{formatCurrency(pnl.cogs, currency)}</p>
              </div>
              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200">
                <span className="text-[#165b37] font-bold">Gross Profit</span>
                <p className="text-lg font-black text-[#165b37] mt-1">{formatCurrency(pnl.grossProfit, currency)}</p>
              </div>
              <div className={`p-4 rounded-xl border ${pnl.netProfit >= 0 ? 'bg-emerald-50 border-emerald-300' : 'bg-rose-50 border-rose-200'}`}>
                <span className="font-bold text-slate-800">Net Profit</span>
                <p className={`text-xl font-black mt-1 ${pnl.netProfit >= 0 ? 'text-[#165b37]' : 'text-rose-700'}`}>
                  {formatCurrency(pnl.netProfit, currency)}
                </p>
                <span className="text-[10px] text-slate-600 font-bold">{pnl.netProfitMargin}% Net Margin</span>
              </div>
            </div>

            {/* Detailed Statement Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left">
                <tbody>
                  {/* Revenue Section */}
                  <tr className="bg-[#0d2e1c] text-white font-bold text-xs uppercase">
                    <td colSpan="2" className="py-2.5 px-4">1. OPERATING REVENUE</td>
                  </tr>
                  {pnl.salesByCategory?.map((cat, idx) => (
                    <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-2 px-6 text-slate-700">
                        Sales: {cat.category === 'FLOUR' ? 'MWEMA Sifted Flour (Packets, Bales & Sacks)' : cat.category === 'BY_PRODUCT' ? 'Maize Bran & Animal Feeds' : 'Packaging & Other'}
                      </td>
                      <td className="py-2 px-4 text-right font-semibold text-slate-900">
                        {formatCurrency(cat.category_revenue, currency)}
                      </td>
                    </tr>
                  ))}
                  {pnl.salesSummary?.total_discounts > 0 && (
                    <tr className="border-b border-slate-100 text-rose-600">
                      <td className="py-2 px-6">Less: Customer Discounts Allowed</td>
                      <td className="py-2 px-4 text-right">-{formatCurrency(pnl.salesSummary.total_discounts, currency)}</td>
                    </tr>
                  )}
                  <tr className="bg-slate-50 font-bold border-b border-slate-200 text-slate-900">
                    <td className="py-2.5 px-4">Total Net Revenue</td>
                    <td className="py-2.5 px-4 text-right">{formatCurrency(pnl.revenue, currency)}</td>
                  </tr>

                  {/* COGS Section */}
                  <tr className="bg-[#14422b] text-white font-bold text-xs uppercase">
                    <td colSpan="2" className="py-2.5 px-4">2. COST OF GOODS SOLD (COGS)</td>
                  </tr>
                  <tr className="border-b border-slate-100">
                    <td className="py-2 px-6 text-slate-700">Raw Maize Grain Utilized in Sales (at average landing cost)</td>
                    <td className="py-2 px-4 text-right font-semibold text-slate-700">{formatCurrency(pnl.cogs, currency)}</td>
                  </tr>
                  <tr className="bg-emerald-50/80 font-bold border-b border-slate-200 text-[#0d2e1c] text-sm">
                    <td className="py-2.5 px-4">GROSS PROFIT</td>
                    <td className="py-2.5 px-4 text-right font-black">{formatCurrency(pnl.grossProfit, currency)}</td>
                  </tr>

                  {/* Operating Expenses Section */}
                  <tr className="bg-[#14422b] text-white font-bold text-xs uppercase">
                    <td colSpan="2" className="py-2.5 px-4">3. FACTORY OPERATING EXPENSES & OVERHEADS</td>
                  </tr>
                  <tr className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="py-2 px-6 text-slate-700">Mill Staff Wages & Payroll (Millers, Packers, Cashier)</td>
                    <td className="py-2 px-4 text-right font-semibold text-slate-900">{formatCurrency(pnl.wages, currency)}</td>
                  </tr>
                  {pnl.expensesByCategory?.map((exp, idx) => (
                    <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-2 px-6 text-slate-700">
                        {exp.category === 'ELECTRICITY' && 'Electricity / Power Tokens (Kenya Power 3-Phase)'}
                        {exp.category === 'FUEL' && 'Generator Diesel & Fuel'}
                        {exp.category === 'MAINTENANCE' && 'Mill Maintenance, Screens & Machine Repairs'}
                        {exp.category === 'PACKAGING' && 'Empty Branded Packaging Bags & Twine'}
                        {exp.category === 'TRANSPORT' && 'Logistics, Haulage & Deliveries'}
                        {exp.category === 'RENT' && 'Mill Premises Rent & County Rates'}
                        {exp.category === 'LICENSES' && 'KEBS, Public Health & Business Permits'}
                        {exp.category === 'OTHER' && 'Other Operating & Consumable Expenses'}
                      </td>
                      <td className="py-2 px-4 text-right font-semibold text-slate-900">
                        {formatCurrency(exp.total_amount, currency)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-bold border-b border-slate-200 text-slate-900">
                    <td className="py-2.5 px-4">Total Operating Expenses</td>
                    <td className="py-2.5 px-4 text-right">{formatCurrency(pnl.totalOperatingExpenses, currency)}</td>
                  </tr>

                  {/* Net Profit */}
                  <tr className={`font-black text-base ${pnl.netProfit >= 0 ? 'bg-emerald-100 text-[#0d2e1c]' : 'bg-rose-100 text-rose-950'}`}>
                    <td className="py-3 px-4">NET OPERATING PROFIT / (LOSS)</td>
                    <td className="py-3 px-4 text-right">{formatCurrency(pnl.netProfit, currency)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 2. PRODUCTION EXTRACTION & YIELD ANALYSIS */}
        {activeReportTab === 'YIELD' && yieldSummary && (
          <div className="space-y-6 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="p-4 bg-amber-50 rounded-xl border border-amber-200">
                <span className="text-amber-800 font-semibold uppercase">Total Maize Milled</span>
                <p className="text-xl font-black text-amber-950 mt-1">{formatNumber(yieldSummary.total_maize_consumed_kg)} kg</p>
                <p className="text-[11px] text-amber-700 mt-0.5">≈ {(yieldSummary.total_maize_consumed_kg / 90).toFixed(0)} bags (90kg)</p>
              </div>

              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200">
                <span className="text-[#165b37] font-semibold uppercase">Flour Produced</span>
                <p className="text-xl font-black text-[#165b37] mt-1">{formatNumber(yieldSummary.total_flour_kg)} kg</p>
                <p className="text-[11px] text-emerald-700 mt-0.5">Sifted flour packets & sacks</p>
              </div>

              <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
                <span className="text-blue-800 font-semibold uppercase">Bran / Feeds Recovery</span>
                <p className="text-xl font-black text-blue-950 mt-1">{formatNumber(yieldSummary.total_bran_kg)} kg</p>
                <p className="text-[11px] text-blue-700 mt-0.5">Animal feeds by-product</p>
              </div>

              <div className="p-4 bg-[#0d2e1c] text-white rounded-xl border border-[#165b37]">
                <span className="text-emerald-300 font-semibold uppercase">Avg Extraction Yield</span>
                <p className="text-2xl font-black text-[#f3a818] mt-1">{yieldSummary.avg_extraction_rate.toFixed(1)}%</p>
                <p className="text-[11px] text-emerald-200/70 mt-0.5">Industry standard is 75 - 80%</p>
              </div>
            </div>

            {/* Yield Breakdown Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden mt-6">
              <div className="p-3.5 bg-[#0d2e1c] text-white font-bold text-xs uppercase">
                Grain Conversion & Milling Efficiency Log
              </div>
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-600 uppercase font-semibold text-[11px] border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4">Batch Number</th>
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">Miller</th>
                    <th className="py-2.5 px-4 text-right">Maize Input</th>
                    <th className="py-2.5 px-4 text-right">Flour Yield</th>
                    <th className="py-2.5 px-4 text-right">Bran Yield</th>
                    <th className="py-2.5 px-4 text-right">Dust Loss</th>
                    <th className="py-2.5 px-4 text-center">Extraction %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {yieldData.batches?.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-mono font-bold text-slate-900">{b.batch_number}</td>
                      <td className="py-2.5 px-4 text-slate-600">{b.production_date}</td>
                      <td className="py-2.5 px-4 text-slate-800">{b.miller_name}</td>
                      <td className="py-2.5 px-4 text-right font-medium text-slate-900">{formatNumber(b.maize_consumed_kg)} kg</td>
                      <td className="py-2.5 px-4 text-right font-bold text-[#165b37]">{formatNumber(b.flour_total_weight_kg)} kg</td>
                      <td className="py-2.5 px-4 text-right text-blue-600">{formatNumber(b.bran_total_weight_kg)} kg</td>
                      <td className="py-2.5 px-4 text-right text-slate-400">{formatNumber(b.waste_weight_kg)} kg</td>
                      <td className="py-2.5 px-4 text-center">
                        <span className="font-bold text-[#0d2e1c] bg-[#f3a818]/30 px-2.5 py-0.5 rounded-full border border-[#f3a818]/50">
                          {b.extraction_rate_percent}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. BALANCE SHEET / FINANCIAL POSITION */}
        {activeReportTab === 'BALANCE_SHEET' && balanceSheet && (
          <div className="space-y-6 text-xs">
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left">
                <tbody>
                  {/* Assets */}
                  <tr className="bg-[#0d2e1c] text-white font-bold text-xs uppercase">
                    <td colSpan="2" className="py-2.5 px-4">CURRENT ASSETS</td>
                  </tr>
                  <tr className="border-b border-slate-100">
                    <td className="py-2.5 px-6 text-slate-700">Cash in Hand & Mobile/Bank Accounts (From Paid Sales)</td>
                    <td className="py-2.5 px-4 text-right font-semibold text-slate-900">{formatCurrency(balanceSheet.cashCollected, currency)}</td>
                  </tr>
                  <tr className="border-b border-slate-100">
                    <td className="py-2.5 px-6 text-slate-700">Accounts Receivable (Outstanding Customer Debts)</td>
                    <td className="py-2.5 px-4 text-right font-semibold text-slate-900">{formatCurrency(balanceSheet.accountsReceivable, currency)}</td>
                  </tr>
                  <tr className="border-b border-slate-100">
                    <td className="py-2.5 px-6 text-slate-700">
                      Raw Maize Grain Inventory Valuation ({formatNumber(balanceSheet.rawMaizeStockKg)} kg in silos)
                    </td>
                    <td className="py-2.5 px-4 text-right font-semibold text-slate-900">{formatCurrency(balanceSheet.rawMaizeStockValue, currency)}</td>
                  </tr>
                  <tr className="border-b border-slate-100">
                    <td className="py-2.5 px-6 text-slate-700">Finished Goods Inventory Valuation (Flour packs & Bran in warehouse)</td>
                    <td className="py-2.5 px-4 text-right font-semibold text-slate-900">{formatCurrency(balanceSheet.finishedGoodsStockValue, currency)}</td>
                  </tr>
                  <tr className="bg-slate-50 font-black text-sm text-slate-900 border-b border-slate-300">
                    <td className="py-3 px-4">TOTAL CURRENT ASSETS</td>
                    <td className="py-3 px-4 text-right text-[#165b37]">{formatCurrency(balanceSheet.totalCurrentAssets, currency)}</td>
                  </tr>

                  {/* Liabilities */}
                  <tr className="bg-[#14422b] text-white font-bold text-xs uppercase">
                    <td colSpan="2" className="py-2.5 px-4">CURRENT LIABILITIES</td>
                  </tr>
                  <tr className="border-b border-slate-100">
                    <td className="py-2.5 px-6 text-slate-700">Accounts Payable (Unpaid Raw Maize Consignments to Grain Suppliers)</td>
                    <td className="py-2.5 px-4 text-right font-semibold text-rose-600">{formatCurrency(balanceSheet.accountsPayableToSuppliers, currency)}</td>
                  </tr>
                  <tr className="bg-slate-50 font-black text-sm text-slate-900 border-b border-slate-300">
                    <td className="py-3 px-4">TOTAL LIABILITIES</td>
                    <td className="py-3 px-4 text-right text-rose-600">{formatCurrency(balanceSheet.accountsPayableToSuppliers, currency)}</td>
                  </tr>

                  {/* Equity */}
                  <tr className="bg-emerald-100 text-[#0d2e1c] font-black text-base">
                    <td className="py-3.5 px-4">NET BUSINESS EQUITY (Assets - Liabilities)</td>
                    <td className="py-3.5 px-4 text-right">{formatCurrency(balanceSheet.netBusinessEquity, currency)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Report Footer / Signature */}
        <div className="mt-12 pt-6 border-t border-dashed border-slate-300 flex items-center justify-between text-xs text-slate-500">
          <div>
            <p className="font-semibold text-slate-700">Prepared by: Operations Accountant</p>
            <p className="mt-6 border-t border-slate-400 w-48 text-[11px]">Signature & Date</p>
          </div>
          <div className="text-right">
            <p className="font-semibold text-slate-700">Approved by: Managing Director</p>
            <p className="mt-6 border-t border-slate-400 w-48 text-[11px] ml-auto">Signature & Date</p>
          </div>
        </div>
      </div>
    </div>
  );
}
