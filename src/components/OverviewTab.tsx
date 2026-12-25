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
  '#10b981', // green
  '#3b82f6', // blue
  '#ec4899', // pink
  '#f59e0b', // yellow/amber
  '#06b6d4', // sky
  '#f472b6', // soft pink
  '#34d399', // mint
  '#60a5fa', // light blue
  '#facc15', // bright yellow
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
      name: c.name.length > 14 ? c.name.slice(0, 13) + '…' : c.name,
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
      {/* Friendly Action Banners */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {summary.unresolvedMismatchCount > 0 && (
          <div className="glass-card flex items-center justify-between gap-3 rounded-3xl px-4 py-3 ring-1 ring-amber-300/70">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
              <div>
                <p className="text-xs font-extrabold text-amber-950">
                  {summary.unresolvedMismatchCount} item{summary.unresolvedMismatchCount > 1 ? 's need' : ' needs'} a quick math check
                </p>
                <p className="text-[11px] text-amber-900/75">
                  Total does not match Units × Price on a few rows. Tap Review to fix or keep.
                </p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('editor')}
              className="inline-flex shrink-0 items-center gap-1 rounded-2xl bg-amber-300 px-3 py-1.5 text-[11px] font-bold text-amber-950 transition hover:bg-amber-400"
            >
              Review <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        )}

        <div className="glass-card flex items-center justify-between gap-3 rounded-3xl px-4 py-3 ring-1 ring-sky-200/80">
          <div className="flex items-start gap-2.5">
            <Trophy className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" />
            <div>
              <p className="text-xs font-extrabold text-slate-900">
                Prize Pool Check: {formatCurrency(calculatedPrizePoolTotal, currency, 0)}
              </p>
              <p className="text-[11px] text-slate-600">
                Gifts budget is {formatCurrency(currentGiftsTotal, currency, 0)} ({prizeVariance >= 0 ? '+' : ''}
                {formatCurrency(prizeVariance, currency, 0)} diff).
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('prizes')}
            className="glass-btn-primary inline-flex shrink-0 items-center gap-1 rounded-2xl px-3 py-1.5 text-[11px] font-bold transition"
          >
            Open Prizes <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="glass-card rounded-3xl p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Money In vs. Biggest Costs</h2>
              <p className="text-xs text-slate-500">Easy picture of where money comes from and goes</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-bold text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Money In
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-pink-400" /> Money Out
              </span>
            </div>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={incomeVsExpenseData} margin={{ top: 8, right: 12, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" vertical={false} />
                <XAxis
                  dataKey="name"
                  height={64}
                  tick={{ fontSize: 10, fill: '#475569' }}
                  angle={-30}
                  textAnchor="end"
                  interval={0}
                  axisLine={{ stroke: 'rgba(148,163,184,0.4)' }}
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
                    borderRadius: '14px',
                    border: '1px solid rgba(255,255,255,0.9)',
                    background: 'rgba(255,255,255,0.92)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="Income" fill="#10b981" radius={[8, 8, 0, 0]} maxBarSize={36} />
                <Bar dataKey="Expense" fill="#ec4899" radius={[8, 8, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-3xl p-5 lg:col-span-5">
          <div className="mb-3">
            <h2 className="text-sm font-extrabold text-slate-900">Cost Share Donut</h2>
            <p className="text-xs text-slate-500">
              Total Money Out:{' '}
              <span className="font-num font-bold text-slate-800">
                {formatCurrency(summary.totalExpenses, currency, 0)}
              </span>
            </p>
          </div>
          {expensePieData.length === 0 ? (
            <div className="flex h-52 items-center justify-center text-xs text-slate-500">
              No costs added yet!
            </div>
          ) : (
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
                    paddingAngle={3}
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
                      borderRadius: '14px',
                      border: '1px solid rgba(255,255,255,0.9)',
                      background: 'rgba(255,255,255,0.92)',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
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
                    <span className="truncate text-slate-700">
                      {entry.name.replace(' (Badminton Courts)', '').replace(' (Lunch & Tea)', '')}
                    </span>
                  </span>
                  <span className="font-num shrink-0 font-bold text-slate-800">{pct.toFixed(1)}%</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Waterfall + Category Totals */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="glass-card rounded-3xl p-5 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Break-Even Bridge</h2>
              <p className="text-xs text-slate-500">Gap to reach {currency} 0 (no loss)</p>
            </div>
            <button
              onClick={() => onNavigate('simulator')}
              className="text-xs font-bold text-sky-700 hover:text-sky-900"
            >
              Try What-If →
            </button>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={waterfallData} margin={{ top: 12, right: 12, left: 0, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: '#475569' }}
                  axisLine={{ stroke: 'rgba(148,163,184,0.4)' }}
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
                    borderRadius: '14px',
                    border: '1px solid rgba(255,255,255,0.9)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="range" radius={[8, 8, 8, 8]} maxBarSize={56}>
                  {waterfallData.map((step, i) => (
                    <Cell
                      key={i}
                      fill={
                        step.isTotal
                          ? step.isPositive
                            ? '#10b981'
                            : '#ec4899'
                          : '#3b82f6'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-3xl p-5 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Section Totals Summary</h2>
              <p className="text-xs text-slate-500">All sections added up automatically</p>
            </div>
            <button
              onClick={() => onNavigate('editor')}
              className="text-xs font-bold text-sky-700 hover:text-sky-900"
            >
              Edit Items →
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <h3 className="mb-2 text-[11px] font-extrabold tracking-wider text-emerald-700 uppercase">
                Money In Sections
              </h3>
              <ul className="divide-y divide-white/80 rounded-2xl border border-white/90 bg-white/60">
                {summary.incomeByCategory.map((c) => (
                  <li key={c.name} className="flex items-center justify-between px-3 py-2 text-xs">
                    <span className="text-slate-700">{c.name}</span>
                    <span className="font-num font-bold text-emerald-700">
                      {formatCurrency(c.total, currency, 0)}
                    </span>
                  </li>
                ))}
                <li className="flex items-center justify-between bg-emerald-100/75 px-3 py-2 text-xs font-extrabold">
                  <span className="text-emerald-950">Total Money In</span>
                  <span className="font-num text-emerald-800">
                    {formatCurrency(summary.totalIncome, currency, 0)}
                  </span>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="mb-2 text-[11px] font-extrabold tracking-wider text-pink-700 uppercase">
                Money Out Sections
              </h3>
              <ul className="max-h-64 divide-y divide-white/80 overflow-y-auto rounded-2xl border border-white/90 bg-white/60">
                {summary.expenseByCategory.map((c) => (
                  <li key={c.name} className="flex items-center justify-between px-3 py-1.5 text-xs">
                    <span className="truncate pr-2 text-slate-700">{c.name}</span>
                    <span className="font-num shrink-0 font-semibold text-slate-900">
                      {formatCurrency(c.total, currency, 0)}
                    </span>
                  </li>
                ))}
                <li className="flex items-center justify-between bg-pink-100/75 px-3 py-2 text-xs font-extrabold">
                  <span className="text-pink-950">Total Money Out</span>
                  <span className="font-num text-pink-800">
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
