import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Check, RotateCcw, Sparkles } from 'lucide-react';
import type { BudgetItem, BudgetSummary, SimulatorState } from '../types/budget';
import { applySimulation, buildBreakEvenWaterfall } from '../utils/audit';
import { formatCompactCurrency, formatCurrency, formatPercent } from '../utils/format';

interface SimulatorTabProps {
  baseItems: BudgetItem[];
  baselineSummary: BudgetSummary;
  simulator: SimulatorState;
  currency: string;
  onChangeSimulator: (next: SimulatorState) => void;
  onResetSimulator: () => void;
  onCommitScenario: (simulatedItems: BudgetItem[]) => void;
}

export const SimulatorTab: React.FC<SimulatorTabProps> = ({
  baseItems,
  baselineSummary,
  simulator,
  currency,
  onChangeSimulator,
  onResetSimulator,
  onCommitScenario,
}) => {
  const result = useMemo(() => applySimulation(baseItems, simulator), [baseItems, simulator]);
  const waterfallData = useMemo(
    () => buildBreakEvenWaterfall(baselineSummary.netProfitLoss, result.deltas),
    [baselineSummary.netProfitLoss, result.deltas]
  );

  const netImprovement = result.summary.netProfitLoss - baselineSummary.netProfitLoss;
  const isBreakEven = result.summary.netProfitLoss >= 0;

  const presets: { label: string; desc: string; state: SimulatorState }[] = [
    {
      label: 'Break-Even Mix',
      desc: '1 Gold + 1 Silver + 10% entry growth',
      state: {
        goldSponsorUnits: 1,
        silverSponsorUnits: 1,
        bronzeSponsorUnits: 0,
        entryFeeGrowthPct: 10,
        merchNetMarginDeltaPct: 0,
        giftsReductionPct: 0,
        officialsReductionPct: 0,
        otherExpensesReductionPct: 0,
      },
    },
    {
      label: 'Sponsor Push',
      desc: '1 Gold + 2 Silver + 2 Bronze',
      state: {
        goldSponsorUnits: 1,
        silverSponsorUnits: 2,
        bronzeSponsorUnits: 2,
        entryFeeGrowthPct: 0,
        merchNetMarginDeltaPct: 0,
        giftsReductionPct: 0,
        officialsReductionPct: 0,
        otherExpensesReductionPct: 0,
      },
    },
    {
      label: 'Lean Cost Discipline',
      desc: '15% Gifts cut + 10% Officials + 10% Entry',
      state: {
        goldSponsorUnits: 1,
        silverSponsorUnits: 0,
        bronzeSponsorUnits: 1,
        entryFeeGrowthPct: 10,
        merchNetMarginDeltaPct: 5,
        giftsReductionPct: 15,
        officialsReductionPct: 10,
        otherExpensesReductionPct: 5,
      },
    },
  ];

  const comparisonData = [
    {
      metric: 'Total Income',
      Baseline: baselineSummary.totalIncome,
      Simulated: result.summary.totalIncome,
    },
    {
      metric: 'Total Expenses',
      Baseline: baselineSummary.totalExpenses,
      Simulated: result.summary.totalExpenses,
    },
  ];

  const goldPrice = baseItems.find((i) => i.description === 'Gold Sponsor')?.unitPrice ?? 150000;
  const silverPrice = baseItems.find((i) => i.description === 'Silver Sponsor')?.unitPrice ?? 100000;
  const bronzePrice = baseItems.find((i) => i.description === 'Bronze Sponsor')?.unitPrice ?? 75000;

  return (
    <div className="space-y-5">
      {/* Presets Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <Sparkles className="h-3.5 w-3.5 text-teal-700" /> Quick Scenarios:
          </span>
          {presets.map((p) => (
            <button
              key={p.label}
              onClick={() => onChangeSimulator(p.state)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-left transition hover:border-teal-300 hover:bg-teal-50"
            >
              <span className="block text-xs font-semibold text-slate-800">{p.label}</span>
              <span className="block text-[10px] text-slate-500">{p.desc}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onResetSimulator}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Sliders
          </button>
          <button
            onClick={() => onCommitScenario(result.items)}
            disabled={Math.abs(netImprovement) < 1}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Check className="h-3.5 w-3.5" /> Apply to Live Budget
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Controls Column */}
        <div className="space-y-4 lg:col-span-5">
          {/* Revenue Levers */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-bold text-emerald-800">Income Growth Levers</h2>
            <p className="mb-4 text-xs text-slate-500">Test additional sponsors, entries, and merch uplift</p>

            <div className="space-y-4">
              {/* Sponsor Counters */}
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { label: 'Gold Sponsor', key: 'goldSponsorUnits' as const, price: goldPrice, max: 5 },
                  { label: 'Silver Sponsor', key: 'silverSponsorUnits' as const, price: silverPrice, max: 6 },
                  { label: 'Bronze Sponsor', key: 'bronzeSponsorUnits' as const, price: bronzePrice, max: 8 },
                ].map((sp) => (
                  <div key={sp.key} className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                    <div className="text-[11px] font-semibold text-slate-700">{sp.label}</div>
                    <div className="text-[10px] text-slate-400">
                      +{sp.price.toLocaleString()}/unit
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-1">
                      <button
                        onClick={() =>
                          onChangeSimulator({
                            ...simulator,
                            [sp.key]: Math.max(0, simulator[sp.key] - 1),
                          })
                        }
                        className="flex h-6 w-6 items-center justify-center rounded border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        −
                      </button>
                      <span className="font-num text-sm font-bold text-blue-700">
                        {simulator[sp.key]}
                      </span>
                      <button
                        onClick={() =>
                          onChangeSimulator({
                            ...simulator,
                            [sp.key]: Math.min(sp.max, simulator[sp.key] + 1),
                          })
                        }
                        className="flex h-6 w-6 items-center justify-center rounded border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Entry Fee Growth Slider */}
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">Entry Fee Revenue Growth</span>
                  <span className="font-num font-bold text-emerald-700">
                    +{simulator.entryFeeGrowthPct}% (+{Math.round(result.deltas.entryFees).toLocaleString()})
                  </span>
                </div>
                <input
                  type="range"
                  min={-30}
                  max={60}
                  step={1}
                  value={simulator.entryFeeGrowthPct}
                  onChange={(e) =>
                    onChangeSimulator({ ...simulator, entryFeeGrowthPct: Number(e.target.value) })
                  }
                  className="sim-slider w-full"
                />
                <div className="mt-0.5 flex justify-between text-[10px] text-slate-400">
                  <span>-30%</span>
                  <span>0%</span>
                  <span>+60%</span>
                </div>
              </div>

              {/* Merchandise Margin Slider */}
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">Merchandise Revenue Delta</span>
                  <span className="font-num font-bold text-emerald-700">
                    {simulator.merchNetMarginDeltaPct >= 0 ? '+' : ''}
                    {simulator.merchNetMarginDeltaPct}% ({result.deltas.merchandise >= 0 ? '+' : ''}
                    {Math.round(result.deltas.merchandise).toLocaleString()})
                  </span>
                </div>
                <input
                  type="range"
                  min={-30}
                  max={50}
                  step={1}
                  value={simulator.merchNetMarginDeltaPct}
                  onChange={(e) =>
                    onChangeSimulator({
                      ...simulator,
                      merchNetMarginDeltaPct: Number(e.target.value),
                    })
                  }
                  className="sim-slider w-full"
                />
              </div>
            </div>
          </div>

          {/* Cost Optimization Levers */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-bold text-rose-800">Expense Optimization Levers</h2>
            <p className="mb-4 text-xs text-slate-500">Model reductions in high-impact cost categories</p>

            <div className="space-y-4">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">Gifts &amp; Others Reduction</span>
                  <span className="font-num font-bold text-teal-700">
                    −{simulator.giftsReductionPct}% (saves {Math.round(result.deltas.giftsReduction).toLocaleString()})
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={50}
                  step={1}
                  value={simulator.giftsReductionPct}
                  onChange={(e) =>
                    onChangeSimulator({ ...simulator, giftsReductionPct: Number(e.target.value) })
                  }
                  className="sim-slider w-full"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">Tournament Officials Reduction</span>
                  <span className="font-num font-bold text-teal-700">
                    −{simulator.officialsReductionPct}% (saves{' '}
                    {Math.round(result.deltas.officialsReduction).toLocaleString()})
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={40}
                  step={1}
                  value={simulator.officialsReductionPct}
                  onChange={(e) =>
                    onChangeSimulator({
                      ...simulator,
                      officialsReductionPct: Number(e.target.value),
                    })
                  }
                  className="sim-slider w-full"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">Other Expenses Reduction</span>
                  <span className="font-num font-bold text-teal-700">
                    −{simulator.otherExpensesReductionPct}% (saves{' '}
                    {Math.round(result.deltas.otherReduction).toLocaleString()})
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={40}
                  step={1}
                  value={simulator.otherExpensesReductionPct}
                  onChange={(e) =>
                    onChangeSimulator({
                      ...simulator,
                      otherExpensesReductionPct: Number(e.target.value),
                    })
                  }
                  className="sim-slider w-full"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Live Outcome Column */}
        <div className="space-y-5 lg:col-span-7">
          {/* Projected Result Banner */}
          <div
            className={`rounded-xl border p-5 shadow-xs ${
              isBreakEven
                ? 'border-emerald-200 bg-emerald-50/70'
                : 'border-rose-200 bg-rose-50/60'
            }`}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div
                  className={`text-[11px] font-bold tracking-wider uppercase ${
                    isBreakEven ? 'text-emerald-800' : 'text-rose-800'
                  }`}
                >
                  {isBreakEven ? 'Projected Profitable Scenario' : 'Still Below Break-Even'}
                </div>
                <div
                  className={`font-num mt-1 text-2xl font-extrabold ${
                    isBreakEven ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {formatCurrency(result.summary.netProfitLoss, currency, 0)}
                </div>
                <div className="mt-0.5 text-xs text-slate-600">
                  Projected Margin:{' '}
                  <strong className="font-num">
                    {formatPercent(result.summary.profitMarginPct, 2)}
                  </strong>{' '}
                  • Change from baseline:{' '}
                  <strong className="font-num text-teal-800">
                    {netImprovement >= 0 ? '+' : ''}
                    {formatCurrency(netImprovement, currency, 0)}
                  </strong>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-right">
                <div>
                  <div className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                    Sim Income
                  </div>
                  <div className="font-num text-sm font-bold text-slate-900">
                    {formatCurrency(result.summary.totalIncome, currency, 0)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                    Sim Expenses
                  </div>
                  <div className="font-num text-sm font-bold text-slate-900">
                    {formatCurrency(result.summary.totalExpenses, currency, 0)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Break-Even Waterfall Bridge */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900">Simulated Break-Even Bridge</h3>
            <p className="mb-3 text-xs text-slate-500">
              How each lever moves your budget from baseline P/L to the projected outcome
            </p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={waterfallData} margin={{ top: 12, right: 12, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: '#475569' }}
                    angle={-15}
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
                  <Bar dataKey="range" radius={[4, 4, 4, 4]} maxBarSize={48}>
                    {waterfallData.map((step, i) => (
                      <Cell
                        key={i}
                        fill={
                          step.isTotal
                            ? step.isPositive
                              ? '#059669'
                              : '#dc2626'
                            : step.isPositive
                              ? '#0d9488'
                              : '#f59e0b'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Baseline vs Simulated Comparison */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900">Baseline vs. Simulated Totals</h3>
            <div className="mt-3 h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonData} layout="vertical" margin={{ top: 4, right: 20, left: 20, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 10, fill: '#64748b' }}
                    tickFormatter={(v) => formatCompactCurrency(v, '')}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="metric"
                    tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }}
                    width={95}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value) => formatCurrency(Number(value), currency, 0)}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="Baseline" fill="#94a3b8" radius={[0, 4, 4, 0]} barSize={18} />
                  <Bar dataKey="Simulated" fill="#0f766e" radius={[0, 4, 4, 0]} barSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
