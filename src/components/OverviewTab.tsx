import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, ArrowRight, Trophy } from 'lucide-react';
import type { ActiveTab, BudgetSummary } from '../types/budget';
import { buildBreakEvenWaterfall } from '../utils/audit';
import { formatCompactCurrency, formatCurrency, formatPercent } from '../utils/format';

interface OverviewTabProps {
  summary: BudgetSummary;
  currency: string;
  calculatedPrizePoolTotal: number;
  currentGiftsTotal: number;
  onNavigate: (tab: ActiveTab) => void;
}

const EXPENSE_COLORS = [
  '#0f766e',
  '#0d9488',
  '#0284c7',
  '#2563eb',
  '#475569',
  '#64748b',
  '#d97706',
  '#e11d48',
  '#94a3b8',
];

export const OverviewTab: React.FC<OverviewTabProps> = ({
  summary,
  currency,
  calculatedPrizePoolTotal,
  currentGiftsTotal,
  onNavigate,
}) => {
  const incomeVsExpenseData = [
    ...summary.incomeByCategory.map((c) => ({
      name: c.name.length > 16 ? c.name.slice(0, 15) + '…' : c.name,
      fullName: c.name,
      Income: c.total,
      Expense: 0,
    })),
    ...summary.expenseByCategory
      .sort((a, b) => b.total - a.total)
      .slice(0, 6)
      .map((c) => ({
        name: c.name.replace(' (Badminton Courts)', '').replace(' (Lunch & Tea)', ''),
        fullName: c.name,
        Income: 0,
        Expense: c.total,
      })),
  ];

  const expensePieData = [...summary.expenseByCategory]
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);

  const waterfallData = buildBreakEvenWaterfall(summary.netProfitLoss);

  const prizeVariance = currentGiftsTotal - calculatedPrizePoolTotal;

  return (
    <div className="space-y-5">
      {/* Contextual Action Banners */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {summary.unresolvedMismatchCount > 0 && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="text-xs font-semibold text-amber-900">
                  {summary.unresolvedMismatchCount} formula audit warning
                  {summary.unresolvedMismatchCount > 1 ? 's' : ''} detected
                </p>
                <p className="text-[11px] text-amber-800/80">
                  Some rows have Total ≠ Units × Unit Price (e.g., 3-day official fees or rounding).
                </p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('editor')}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-amber-700"
            >
              Review <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50/60 px-4 py-3">
          <div className="flex items-start gap-2.5">
            <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
            <div>
              <p className="text-xs font-semibold text-teal-950">
                Prize Pool Check: {formatCurrency(calculatedPrizePoolTotal, currency, 0)} calculated
              </p>
              <p className="text-[11px] text-teal-900/75">
                Current Gifts &amp; Others budget is {formatCurrency(currentGiftsTotal, currency, 0)} (
                {prizeVariance >= 0 ? '+' : ''}
                {formatCurrency(prizeVariance, currency, 0)} variance).
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('prizes')}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-teal-800"
          >
            Configure <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Income vs Expense Grouped Bar */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Income vs. Top Expense Categories</h2>
              <p className="text-xs text-slate-500">All income streams alongside the 6 largest expense groups</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" /> Income
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" /> Expense
              </span>
            </div>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={incomeVsExpenseData} margin={{ top: 8, right: 12, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="name"
                  height={64}
                  tick={{ fontSize: 10, fill: '#475569' }}
                  angle={-30}
                  textAnchor="end"
                  interval={0}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#64748b' }}
                  tickFormatter={(v) => formatCompactCurrency(v, '')}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => formatCurrency(Number(value), currency, 0)}
                  labelFormatter={(_label, payload) => payload?.[0]?.payload?.fullName ?? _label}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                    boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                  }}
                />
                <Bar dataKey="Income" fill="#059669" radius={[4, 4, 0, 0]} maxBarSize={36} />
                <Bar dataKey="Expense" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expense Share Donut */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <div className="mb-3">
            <h2 className="text-sm font-bold text-slate-900">Expense Share Breakdown</h2>
            <p className="text-xs text-slate-500">
              Total expenses: <span className="font-num font-semibold text-slate-700">{formatCurrency(summary.totalExpenses, currency, 0)}</span>
            </p>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={expensePieData}
                  dataKey="total"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={2}
                >
                  {expensePieData.map((entry, idx) => (
                    <Cell key={entry.name} fill={EXPENSE_COLORS[idx % EXPENSE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => [
                    `${formatCurrency(Number(value), currency, 0)} (${formatPercent(
                      (Number(value) / Math.max(1, summary.totalExpenses)) * 100,
                      1
                    )})`,
                    'Amount',
                  ]}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid max-h-28 grid-cols-2 gap-x-3 gap-y-1.5 overflow-y-auto pr-1 text-[11px]">
            {expensePieData.map((entry, idx) => {
              const pct = summary.totalExpenses > 0 ? (entry.total / summary.totalExpenses) * 100 : 0;
              return (
                <div key={entry.name} className="flex items-center justify-between gap-1.5">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: EXPENSE_COLORS[idx % EXPENSE_COLORS.length] }}
                    />
                    <span className="truncate text-slate-600">
                      {entry.name.replace(' (Badminton Courts)', '').replace(' (Lunch & Tea)', '')}
                    </span>
                  </span>
                  <span className="font-num shrink-0 font-medium text-slate-800">{pct.toFixed(1)}%</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Break-Even Bridge Waterfall + Quick Summary Tables */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Break-Even Bridge</h2>
              <p className="text-xs text-slate-500">
                Gap from current P/L to break-even ({currency} 0)
              </p>
            </div>
            <button
              onClick={() => onNavigate('simulator')}
              className="text-xs font-semibold text-teal-700 hover:text-teal-800"
            >
              Simulate →
            </button>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={waterfallData} margin={{ top: 12, right: 12, left: 0, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: '#475569' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#64748b' }}
                  tickFormatter={(v) => formatCompactCurrency(v, '')}
                  axisLine={false}
                  tickLine={false}
                />
                <ReferenceLine y={0} stroke="#0f172a" strokeWidth={1.5} />
                <Tooltip
                  formatter={(_v, _name, item) => [
                    `${item?.payload?.deltaLabel} ${currency}`,
                    item?.payload?.name,
                  ]}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="range" radius={[4, 4, 4, 4]} maxBarSize={56}>
                  {waterfallData.map((step, i) => (
                    <Cell
                      key={i}
                      fill={
                        step.isTotal
                          ? step.isPositive
                            ? '#059669'
                            : '#dc2626'
                          : '#0d9488'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Totals Table */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Category Financial Summary</h2>
              <p className="text-xs text-slate-500">Live subtotals aggregated from the line-item ledger</p>
            </div>
            <button
              onClick={() => onNavigate('editor')}
              className="text-xs font-semibold text-teal-700 hover:text-teal-800"
            >
              Edit Items →
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <h3 className="mb-2 text-[11px] font-bold tracking-wider text-emerald-700 uppercase">
                Income Sections
              </h3>
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-100">
                {summary.incomeByCategory.map((c) => (
                  <li key={c.name} className="flex items-center justify-between px-3 py-2 text-xs">
                    <span className="text-slate-700">{c.name}</span>
                    <span className="font-num font-semibold text-emerald-700">
                      {formatCurrency(c.total, currency, 0)}
                    </span>
                  </li>
                ))}
                <li className="flex items-center justify-between bg-emerald-50/70 px-3 py-2 text-xs font-bold">
                  <span className="text-emerald-900">Total Income</span>
                  <span className="font-num text-emerald-800">
                    {formatCurrency(summary.totalIncome, currency, 0)}
                  </span>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="mb-2 text-[11px] font-bold tracking-wider text-rose-700 uppercase">
                Expense Sections
              </h3>
              <ul className="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-100">
                {summary.expenseByCategory.map((c) => (
                  <li key={c.name} className="flex items-center justify-between px-3 py-1.5 text-xs">
                    <span className="truncate pr-2 text-slate-700">{c.name}</span>
                    <span className="font-num shrink-0 font-medium text-slate-900">
                      {formatCurrency(c.total, currency, 0)}
                    </span>
                  </li>
                ))}
                <li className="flex items-center justify-between bg-rose-50/70 px-3 py-2 text-xs font-bold">
                  <span className="text-rose-900">Total Expenses</span>
                  <span className="font-num text-rose-800">
                    {formatCurrency(summary.totalExpenses, currency, 0)}
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
