import React from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Scale,
  TrendingDown,
  TrendingUp,
  Wallet,
  Target,
} from 'lucide-react';
import type { BudgetSummary } from '../types/budget';
import { formatCurrency, formatPercent } from '../utils/format';

interface KpiStripProps {
  summary: BudgetSummary;
  currency: string;
  baselineSummary?: BudgetSummary;
  labelPrefix?: string;
}

export const KpiStrip: React.FC<KpiStripProps> = ({
  summary,
  currency,
  baselineSummary,
  labelPrefix,
}) => {
  const isProfitable = summary.netProfitLoss >= 0;
  const breakEvenPct =
    summary.totalExpenses > 0
      ? Math.min(100, Math.max(0, (summary.totalIncome / summary.totalExpenses) * 100))
      : 100;

  const renderDelta = (current: number, base?: number) => {
    if (!base) return null;
    const diff = current - base;
    if (Math.abs(diff) < 1) return null;
    const positive = diff > 0;
    return (
      <span
        className={`inline-flex items-center gap-0.5 text-[11px] font-semibold font-num ${
          positive ? 'text-emerald-600' : 'text-rose-600'
        }`}
      >
        {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
        {positive ? '+' : ''}
        {Math.round(diff).toLocaleString()}
      </span>
    );
  };

  return (
    <section
      aria-label="Executive Budget KPIs"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
    >
      {/* Total Income */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            {labelPrefix ? `${labelPrefix} ` : ''}Total Income
          </span>
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <TrendingUp className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 font-num text-lg font-bold tracking-tight text-slate-900">
          {formatCurrency(summary.totalIncome, currency, 0)}
        </div>
        <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
          <span>{summary.totalEntries} total entries</span>
          {renderDelta(summary.totalIncome, baselineSummary?.totalIncome)}
        </div>
      </div>

      {/* Total Expenses */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            {labelPrefix ? `${labelPrefix} ` : ''}Total Expenses
          </span>
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
            <Wallet className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 font-num text-lg font-bold tracking-tight text-slate-900">
          {formatCurrency(summary.totalExpenses, currency, 0)}
        </div>
        <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
          <span>{summary.expenseByCategory.length} expense groups</span>
          {renderDelta(summary.totalExpenses, baselineSummary?.totalExpenses)}
        </div>
      </div>

      {/* Net Profit / Loss */}
      <div
        className={`rounded-xl border p-4 shadow-xs transition ${
          isProfitable
            ? 'border-emerald-200 bg-emerald-50/40'
            : 'border-rose-200 bg-rose-50/40'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wider text-slate-600 uppercase">
            Net Profit / Loss
          </span>
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-lg ${
              isProfitable ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
            }`}
          >
            {isProfitable ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
          </span>
        </div>
        <div
          className={`mt-2 font-num text-lg font-bold tracking-tight ${
            isProfitable ? 'text-emerald-700' : 'text-rose-700'
          }`}
        >
          {formatCurrency(summary.netProfitLoss, currency, 0)}
        </div>
        <div className="mt-1 flex items-center justify-between text-[11px]">
          <span className={`font-semibold ${isProfitable ? 'text-emerald-700' : 'text-rose-700'}`}>
            {isProfitable ? 'Operating Surplus' : 'Operating Deficit'}
          </span>
          {renderDelta(summary.netProfitLoss, baselineSummary?.netProfitLoss)}
        </div>
      </div>

      {/* Profit Margin */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            Profit Margin
          </span>
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
            <Scale className="h-4 w-4" />
          </span>
        </div>
        <div
          className={`mt-2 font-num text-lg font-bold tracking-tight ${
            summary.profitMarginPct >= 0 ? 'text-emerald-700' : 'text-rose-700'
          }`}
        >
          {formatPercent(summary.profitMarginPct, 2)}
        </div>
        <div className="mt-1 text-[11px] text-slate-500">
          Net P/L ÷ Total Income
        </div>
      </div>

      {/* Break-Even Gap */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            Break-Even Gap
          </span>
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
            <Target className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 font-num text-lg font-bold tracking-tight text-slate-900">
          {isProfitable ? 'Covered' : formatCurrency(Math.abs(summary.breakEvenGap), currency, 0)}
        </div>
        <div className="mt-2">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isProfitable ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
              style={{ width: `${breakEvenPct}%` }}
            />
          </div>
          <div className="mt-1 flex justify-between text-[10px] font-medium text-slate-500">
            <span>{breakEvenPct.toFixed(1)}% covered</span>
            <span>{isProfitable ? 'Above target' : 'Needed'}</span>
          </div>
        </div>
      </div>
    </section>
  );
};
