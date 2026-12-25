import React from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Scale,
  Target,
  TrendingDown,
  TrendingUp,
  Wallet,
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
      : summary.totalIncome > 0
        ? 100
        : 0;

  const renderDelta = (current: number, base?: number) => {
    if (!base) return null;
    const diff = current - base;
    if (Math.abs(diff) < 1) return null;
    const positive = diff > 0;
    return (
      <span
        className={`inline-flex items-center gap-0.5 text-[11px] font-semibold font-num ${
          positive ? 'text-emerald-600' : 'text-pink-600'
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
      {/* Money In / Total Income */}
      <div className="glass-card rounded-3xl p-4 transition hover:-translate-y-0.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-wider text-emerald-700 uppercase">
            {labelPrefix ? `${labelPrefix} ` : ''}Money In (Income)
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-400 text-white shadow-sm">
            <TrendingUp className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 font-num text-lg font-extrabold tracking-tight text-slate-900">
          {formatCurrency(summary.totalIncome, currency, 0)}
        </div>
        <div className="mt-1 flex items-center justify-between text-[11px] text-slate-600">
          <span>{summary.totalEntries} total entries</span>
          {renderDelta(summary.totalIncome, baselineSummary?.totalIncome)}
        </div>
      </div>

      {/* Money Out / Total Expenses */}
      <div className="glass-card rounded-3xl p-4 transition hover:-translate-y-0.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-wider text-pink-700 uppercase">
            {labelPrefix ? `${labelPrefix} ` : ''}Money Out (Cost)
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-400 to-rose-400 text-white shadow-sm">
            <Wallet className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 font-num text-lg font-extrabold tracking-tight text-slate-900">
          {formatCurrency(summary.totalExpenses, currency, 0)}
        </div>
        <div className="mt-1 flex items-center justify-between text-[11px] text-slate-600">
          <span>{summary.expenseByCategory.length} cost sections</span>
          {renderDelta(summary.totalExpenses, baselineSummary?.totalExpenses)}
        </div>
      </div>

      {/* Net Profit / Loss */}
      <div
        className={`glass-card rounded-3xl p-4 transition hover:-translate-y-0.5 ${
          isProfitable ? 'ring-1 ring-emerald-300/80' : 'ring-1 ring-pink-300/80'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-wider text-slate-600 uppercase">
            Profit or Loss
          </span>
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-2xl text-white shadow-sm ${
              isProfitable
                ? 'bg-gradient-to-br from-emerald-500 to-sky-500'
                : 'bg-gradient-to-br from-pink-500 to-amber-500'
            }`}
          >
            {isProfitable ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
          </span>
        </div>
        <div
          className={`mt-2 font-num text-lg font-extrabold tracking-tight ${
            isProfitable ? 'text-emerald-700' : 'text-pink-700'
          }`}
        >
          {formatCurrency(summary.netProfitLoss, currency, 0)}
        </div>
        <div className="mt-1 flex items-center justify-between text-[11px]">
          <span className={`font-bold ${isProfitable ? 'text-emerald-700' : 'text-pink-700'}`}>
            {isProfitable ? 'You make profit!' : 'Currently a loss'}
          </span>
          {renderDelta(summary.netProfitLoss, baselineSummary?.netProfitLoss)}
        </div>
      </div>

      {/* Profit Margin */}
      <div className="glass-card rounded-3xl p-4 transition hover:-translate-y-0.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-wider text-sky-700 uppercase">
            Profit %
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-blue-500 text-white shadow-sm">
            <Scale className="h-4 w-4" />
          </span>
        </div>
        <div
          className={`mt-2 font-num text-lg font-extrabold tracking-tight ${
            summary.profitMarginPct >= 0 ? 'text-emerald-700' : 'text-pink-700'
          }`}
        >
          {formatPercent(summary.profitMarginPct, 2)}
        </div>
        <div className="mt-1 text-[11px] text-slate-600">
          Profit ÷ Money In
        </div>
      </div>

      {/* Break-Even Goal */}
      <div className="glass-card rounded-3xl p-4 transition hover:-translate-y-0.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-wider text-amber-700 uppercase">
            Break-Even Goal
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-2xl bg-gradient-to-br from-yellow-400 to-amber-400 text-slate-900 shadow-sm">
            <Target className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2 font-num text-lg font-extrabold tracking-tight text-slate-900">
          {isProfitable ? 'Goal Reached!' : formatCurrency(Math.abs(summary.breakEvenGap), currency, 0)}
        </div>
        <div className="mt-2">
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/80 ring-1 ring-slate-200/70">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isProfitable
                  ? 'bg-gradient-to-r from-emerald-400 to-sky-400'
                  : 'bg-gradient-to-r from-amber-400 to-pink-400'
              }`}
              style={{ width: `${breakEvenPct}%` }}
            />
          </div>
          <div className="mt-1 flex justify-between text-[10px] font-semibold text-slate-600">
            <span>{breakEvenPct.toFixed(1)}% covered</span>
            <span>{isProfitable ? 'All paid!' : 'Still needed'}</span>
          </div>
        </div>
      </div>
    </section>
  );
};
