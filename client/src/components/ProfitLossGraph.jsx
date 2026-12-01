import React, { useState } from 'react';
import { TrendingUp, TrendingDown, DollarSign, Calendar, BarChart2, Info, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { formatCurrency } from '../api';

export default function ProfitLossGraph({ pnlTrend = [], financialSummary = {}, currency = 'KES' }) {
  const [timeRange, setTimeRange] = useState(7); // 7 or 14 days
  const [hoveredDay, setHoveredDay] = useState(null);

  // Filter data according to timeRange
  const trendData = pnlTrend.slice(-timeRange);

  // Calculate min & max values for SVG graph scaling
  const maxNet = Math.max(...trendData.map((d) => d.netProfit), 1000);
  const minNet = Math.min(...trendData.map((d) => d.netProfit), 0);
  const maxRev = Math.max(...trendData.map((d) => d.revenue), 1000);

  // Range from min to max with padding
  const graphMax = Math.max(maxNet, maxRev, 2000) * 1.15;
  const graphMin = Math.min(minNet * 1.25, -2000);
  const totalRange = graphMax - graphMin;

  // SVG dimensions
  const svgWidth = 720;
  const svgHeight = 260;
  const paddingBottom = 40;
  const paddingTop = 20;
  const paddingLeft = 55;
  const paddingRight = 20;

  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;

  // Function to calculate Y position on the SVG
  const getY = (val) => {
    const ratio = (val - graphMin) / totalRange;
    return paddingTop + chartHeight - ratio * chartHeight;
  };

  const zeroY = getY(0);

  const barWidth = Math.min(38, (chartWidth / trendData.length) * 0.55);
  const slotWidth = chartWidth / trendData.length;

  // Period totals
  const periodRevenue = trendData.reduce((sum, d) => sum + d.revenue, 0);
  const periodCogs = trendData.reduce((sum, d) => sum + d.cogs, 0);
  const periodExpenses = trendData.reduce((sum, d) => sum + d.expenses, 0);
  const periodNetProfit = trendData.reduce((sum, d) => sum + d.netProfit, 0);
  const periodMargin = periodRevenue > 0 ? ((periodNetProfit / periodRevenue) * 100).toFixed(1) : 0;

  return (
    <div className="bg-white p-3.5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4 sm:space-y-5">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-50 text-[#165b37]">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-[#0d2e1c] text-base">Profit & Loss Performance Graph</h3>
              <p className="text-xs text-slate-500">
                Visual tracking of revenue vs. raw maize COGS, staff wages, and operating expenses
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setTimeRange(7)}
              className={`px-3 py-1.5 rounded-lg transition ${
                timeRange === 7
                  ? 'bg-[#0d2e1c] text-white shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Last 7 Days
            </button>
            <button
              onClick={() => setTimeRange(14)}
              className={`px-3 py-1.5 rounded-lg transition ${
                timeRange === 14
                  ? 'bg-[#0d2e1c] text-white shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Last 14 Days
            </button>
          </div>
        </div>
      </div>

      {/* KPI Highlights Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50/70 p-3.5 rounded-xl border border-slate-100">
        <div>
          <span className="text-[11px] font-semibold text-slate-500 uppercase">Period Sales</span>
          <p className="text-base font-black text-slate-900 mt-0.5">{formatCurrency(periodRevenue, currency)}</p>
          <span className="text-[10px] text-slate-400">Gross sales revenue</span>
        </div>

        <div>
          <span className="text-[11px] font-semibold text-slate-500 uppercase">Maize Grain COGS</span>
          <p className="text-base font-black text-amber-700 mt-0.5">{formatCurrency(periodCogs, currency)}</p>
          <span className="text-[10px] text-slate-400">Direct production cost</span>
        </div>

        <div>
          <span className="text-[11px] font-semibold text-slate-500 uppercase">Expenses & Wages</span>
          <p className="text-base font-black text-slate-700 mt-0.5">{formatCurrency(periodExpenses, currency)}</p>
          <span className="text-[10px] text-slate-400">Power, mill & payroll</span>
        </div>

        <div>
          <span className="text-[11px] font-semibold text-slate-500 uppercase">Net Profit / (Loss)</span>
          <div className="flex items-center gap-1 mt-0.5">
            <p className={`text-base font-black ${periodNetProfit >= 0 ? 'text-[#165b37]' : 'text-rose-600'}`}>
              {formatCurrency(periodNetProfit, currency)}
            </p>
            {periodNetProfit >= 0 ? (
              <ArrowUpRight className="w-4 h-4 text-[#165b37]" />
            ) : (
              <ArrowDownRight className="w-4 h-4 text-rose-600" />
            )}
          </div>
          <span className="text-[10px] text-slate-600 font-bold">{periodMargin}% Net Margin</span>
        </div>
      </div>

      {/* Interactive SVG Chart */}
      <div className="relative overflow-x-auto pt-2 pb-2 -mx-1 px-1">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full min-w-[500px] h-60 sm:h-64 overflow-visible"
        >
          {/* Horizontal Grid lines */}
          {[graphMax, graphMax / 2, 0, graphMin / 2, graphMin].map((val, idx) => {
            const yPos = getY(val);
            const isZero = Math.abs(val) < 1;
            return (
              <g key={idx}>
                <line
                  x1={paddingLeft}
                  y1={yPos}
                  x2={svgWidth - paddingRight}
                  y2={yPos}
                  stroke={isZero ? '#0d2e1c' : '#e2e8f0'}
                  strokeWidth={isZero ? 1.5 : 1}
                  strokeDasharray={isZero ? 'none' : '4 4'}
                />
                <text
                  x={paddingLeft - 8}
                  y={yPos + 3.5}
                  textAnchor="end"
                  className={`text-[9px] font-mono ${isZero ? 'fill-slate-900 font-bold' : 'fill-slate-400'}`}
                >
                  {formatCurrency(Math.round(val), currency)}
                </text>
              </g>
            );
          })}

          {/* Baseline Label */}
          <text
            x={paddingLeft}
            y={zeroY - 4}
            className="text-[9px] fill-slate-400 font-bold tracking-wider uppercase"
          >
            Zero Break-Even
          </text>

          {/* Daily Bars */}
          {trendData.map((d, idx) => {
            const xCenter = paddingLeft + idx * slotWidth + slotWidth / 2;
            const xBar = xCenter - barWidth / 2;

            const isPositive = d.netProfit >= 0;
            const yVal = getY(d.netProfit);
            const barHeight = Math.max(3, Math.abs(zeroY - yVal));
            const yTop = isPositive ? yVal : zeroY;

            // Revenue ghost bar for context
            const revY = getY(d.revenue);
            const revHeight = Math.max(0, zeroY - revY);

            const isHovered = hoveredDay?.date === d.date;

            return (
              <g
                key={idx}
                onMouseEnter={() => setHoveredDay(d)}
                onMouseLeave={() => setHoveredDay(null)}
                className="cursor-pointer group"
              >
                {/* Background hover highlight column */}
                <rect
                  x={paddingLeft + idx * slotWidth + 2}
                  y={paddingTop}
                  width={slotWidth - 4}
                  height={chartHeight}
                  fill={isHovered ? '#f1f5f9' : 'transparent'}
                  rx={6}
                  className="transition-colors"
                />

                {/* Revenue comparison bar (soft amber backdrop) */}
                {d.revenue > 0 && (
                  <rect
                    x={xBar - 3}
                    y={revY}
                    width={barWidth + 6}
                    height={revHeight}
                    fill="#f3a818"
                    opacity={isHovered ? 0.35 : 0.2}
                    rx={3}
                  />
                )}

                {/* Net Profit / Loss Solid Bar */}
                <rect
                  x={xBar}
                  y={yTop}
                  width={barWidth}
                  height={barHeight}
                  fill={isPositive ? (isHovered ? '#0d2e1c' : '#165b37') : (isHovered ? '#be123c' : '#e11d48')}
                  rx={4}
                  className="transition-all"
                />

                {/* Day Label on X Axis */}
                <text
                  x={xCenter}
                  y={svgHeight - 12}
                  textAnchor="middle"
                  className={`text-[10px] font-medium transition-colors ${
                    isHovered ? 'fill-[#0d2e1c] font-bold' : 'fill-slate-500'
                  }`}
                >
                  {d.label}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Hover Tooltip Box */}
        {hoveredDay && (
          <div className="mt-3 p-3 bg-[#0d2e1c] text-white rounded-xl shadow-lg border border-[#165b37] flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#f3a818]" />
              <span className="font-bold text-sm text-white">{hoveredDay.label}</span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                hoveredDay.netProfit >= 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
              }`}>
                {hoveredDay.netProfit >= 0 ? 'Operating Profit' : 'Operating Loss'}
              </span>
            </div>

            <div className="flex items-center gap-5">
              <div>
                <span className="text-emerald-200/70 text-[10px] block">Sales Revenue</span>
                <span className="font-bold text-white">{formatCurrency(hoveredDay.revenue, currency)}</span>
              </div>
              <div>
                <span className="text-emerald-200/70 text-[10px] block">Maize COGS</span>
                <span className="font-bold text-[#f3a818]">{formatCurrency(hoveredDay.cogs, currency)}</span>
              </div>
              <div>
                <span className="text-emerald-200/70 text-[10px] block">Overheads / Wages</span>
                <span className="font-bold text-slate-300">{formatCurrency(hoveredDay.expenses, currency)}</span>
              </div>
              <div className="border-l border-emerald-700/60 pl-4">
                <span className="text-emerald-200/70 text-[10px] block">Net Operating Result</span>
                <span className={`font-black text-sm ${hoveredDay.netProfit >= 0 ? 'text-[#f3a818]' : 'text-rose-400'}`}>
                  {formatCurrency(hoveredDay.netProfit, currency)}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Legend / Explanatory Footer */}
      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-2">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#165b37]"></span>
            <span>Net Profit (Surplus)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#e11d48]"></span>
            <span>Net Loss (Deficit)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#f3a818]/40 border border-[#f3a818]"></span>
            <span>Gross Revenue Volume</span>
          </div>
        </div>

        <div className="text-[11px] text-slate-400 italic">
          *Calculated as: Sales Revenue - (Maize Grain COGS + Wages + Mill Operating Expenses)
        </div>
      </div>
    </div>
  );
}
