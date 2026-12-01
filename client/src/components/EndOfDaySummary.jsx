import React from 'react';
import {
  Wheat,
  Factory,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Clock,
  ArrowRight,
  ShieldAlert,
  Coins,
  PackageCheck
} from 'lucide-react';
import { formatCurrency, formatNumber } from '../api';

export default function EndOfDaySummary({ endOfDay = {}, setActiveTab, currency = 'KES' }) {
  const pendingCount =
    (endOfDay.pendingDebtorsCount > 0 ? 1 : 0) +
    (endOfDay.pendingSupplierPayables > 0 ? 1 : 0) +
    (endOfDay.lowStockAlertsCount > 0 ? 1 : 0) +
    (endOfDay.todayUnsettledCredit > 0 ? 1 : 0);

  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-sm p-4 sm:p-6 space-y-4 sm:space-y-5">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 sm:p-2.5 rounded-2xl bg-amber-500/10 text-[#d97706] border border-amber-500/20 shrink-0">
            <Clock className="w-5 h-5 text-[#d97706]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-black text-slate-900 text-base sm:text-lg tracking-tight">
                Daily Operational Tally & End-of-Day Closing
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold bg-[#0d2e1c] text-[#f3a818] border border-emerald-900/30">
                {endOfDay.formattedDate || 'Today'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Live close-of-business counts for raw grain bags, packaged maize flour, revenue realization & pending accounts
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {pendingCount > 0 ? (
            <span className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>{pendingCount} Pending to Settle</span>
            </span>
          ) : (
            <span className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-[#165b37] text-xs font-bold">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>Operations Balanced</span>
            </span>
          )}
        </div>
      </div>

      {/* 4 Closing Pillar Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* 1. Total Maize Bags Available */}
        <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200/80 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                <Wheat className="w-4 h-4 text-[#f3a818]" />
                Maize Bags Available
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-black bg-amber-100 text-amber-900">
                In Store
              </span>
            </div>

            <div className="mt-2">
              <div className="text-2xl font-black text-amber-950">
                {formatNumber(endOfDay.maizeBagsAvailable || 0, 1)}{' '}
                <span className="text-sm font-semibold text-amber-800">Bags (90kg)</span>
              </div>
              <p className="text-xs text-amber-800 font-medium mt-1">
                Total Weight: <span className="font-bold">{formatNumber(endOfDay.maizeKgAvailable || 0)} kg</span>
              </p>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-amber-200/60 flex items-center justify-between text-xs">
            <span className="text-amber-800/80">Valuation:</span>
            <span className="font-bold text-amber-950">
              {formatCurrency(endOfDay.maizeStockValue || 0, currency)}
            </span>
          </div>
        </div>

        {/* 2. Produced Maize Flour */}
        <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200/80 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#165b37] flex items-center gap-1.5">
                <Factory className="w-4 h-4 text-[#165b37]" />
                Produced Maize Flour
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-black bg-emerald-100 text-[#165b37]">
                Today
              </span>
            </div>

            <div className="mt-2">
              <div className="text-2xl font-black text-[#0d2e1c]">
                {formatNumber(endOfDay.flourProducedTodayKg || 0)}{' '}
                <span className="text-sm font-semibold text-[#165b37]">kg Today</span>
              </div>
              <p className="text-xs text-emerald-800 font-medium mt-1">
                From {endOfDay.todayBatchesCount || 0} milling runs today
              </p>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-emerald-200/60 space-y-1 text-xs">
            <div className="flex justify-between text-[#165b37]">
              <span>Warehouse Flour:</span>
              <span className="font-bold">{formatNumber(endOfDay.totalFlourKgInStock || 0)} kg</span>
            </div>
            <div className="flex justify-between text-slate-500 text-[11px]">
              <span>Ready Packets & Sacks:</span>
              <span className="font-semibold text-slate-800">{formatNumber(endOfDay.totalFlourUnitsInStock || 0, 0)} units</span>
            </div>
          </div>
        </div>

        {/* 3. Sales & Cash Realized Today */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                Sales & Realized Cash
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-black bg-emerald-100 text-emerald-800">
                Realized
              </span>
            </div>

            <div className="mt-2">
              <div className="text-2xl font-black text-slate-900">
                {formatCurrency(endOfDay.todayRevenue || 0, currency)}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                From <span className="font-bold text-slate-800">{endOfDay.todaySalesCount || 0}</span> dispatches today
              </p>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200 space-y-1 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Cash / M-Pesa:</span>
              <span className="font-bold text-[#165b37]">{formatCurrency(endOfDay.todayCashCollected || 0, currency)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Net Profit Today:</span>
              <span className={`font-black ${(endOfDay.todayNetProfit || 0) >= 0 ? 'text-[#165b37]' : 'text-rose-600'}`}>
                {formatCurrency(endOfDay.todayNetProfit || 0, currency)}
              </span>
            </div>
          </div>
        </div>

        {/* 4. Pending Things (Closing Checklist) */}
        <div className="p-4 rounded-2xl bg-rose-50/40 border border-rose-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-900 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                Pending Things
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-black bg-rose-100 text-rose-800">
                Follow Up
              </span>
            </div>

            <div className="mt-2 space-y-2 text-xs">
              {/* Customer Debt */}
              <div className="flex items-center justify-between">
                <span className="text-slate-600 truncate">Customer Debts:</span>
                <span className={`font-black ${(endOfDay.totalPendingCustomerDebt || 0) > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                  {formatCurrency(endOfDay.totalPendingCustomerDebt || 0, currency)}
                </span>
              </div>

              {/* Supplier Payables */}
              <div className="flex items-center justify-between">
                <span className="text-slate-600 truncate">Supplier Payables:</span>
                <span className={`font-black ${(endOfDay.pendingSupplierPayables || 0) > 0 ? 'text-amber-800' : 'text-emerald-700'}`}>
                  {formatCurrency(endOfDay.pendingSupplierPayables || 0, currency)}
                </span>
              </div>

              {/* Low Stock SKUs */}
              <div className="flex items-center justify-between">
                <span className="text-slate-600 truncate">Stock Alerts:</span>
                <span className={`font-bold ${(endOfDay.lowStockAlertsCount || 0) > 0 ? 'text-amber-700 font-black' : 'text-slate-500'}`}>
                  {(endOfDay.lowStockAlertsCount || 0) > 0
                    ? `${endOfDay.lowStockAlertsCount} Low Stock`
                    : 'All Levels Safe'}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-rose-200/60 flex items-center justify-between text-xs">
            <span className="text-slate-500">Action:</span>
            <button
              onClick={() => setActiveTab('customers')}
              className="font-bold text-[#e26d20] hover:text-[#c45610] flex items-center gap-1 hover:underline"
            >
              <span>Review Ledgers</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
