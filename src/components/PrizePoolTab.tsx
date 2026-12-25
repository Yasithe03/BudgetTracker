import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  Trophy,
  ArrowRightLeft,
} from 'lucide-react';
import type { PrizeCategoryConfig, PrizePoolSettings } from '../types/budget';
import { calculatePrizeCategory } from '../utils/audit';
import { formatCurrency } from '../utils/format';

interface PrizePoolTabProps {
  settings: PrizePoolSettings;
  currency: string;
  currentGiftsTotal: number;
  currentEntityFeesTotal: number;
  onChangeSettings: (next: PrizePoolSettings) => void;
  onSyncFromBudget: () => void;
  onApplyToBudget: () => void;
}

export const PrizePoolTab: React.FC<PrizePoolTabProps> = ({
  settings,
  currency,
  currentGiftsTotal,
  currentEntityFeesTotal,
  onChangeSettings,
  onSyncFromBudget,
  onApplyToBudget,
}) => {
  const [selectedKey, setSelectedKey] = useState<string>(
    settings.categories[0]?.categoryKey ?? 'Under 09 Boys'
  );

  const calculated = useMemo(
    () => settings.categories.map((cat) => calculatePrizeCategory(cat, settings)),
    [settings]
  );

  const totals = useMemo(() => {
    return calculated.reduce(
      (acc, c) => ({
        entries: acc.entries + c.entries,
        revenue: acc.revenue + c.totalRevenue,
        profitReserved: acc.profitReserved + c.profitReserved,
        prizePool: acc.prizePool + c.prizePool,
      }),
      { entries: 0, revenue: 0, profitReserved: 0, prizePool: 0 }
    );
  }, [calculated]);

  const defaultShareSum = settings.defaultShares.reduce((acc, s) => acc + s.sharePct, 0);
  const isDefaultShareValid = Math.abs(defaultShareSum - 100) < 0.01;

  const selectedCalc =
    calculated.find((c) => c.categoryKey === selectedKey) ?? calculated[0];
  const selectedConfig =
    settings.categories.find((c) => c.categoryKey === selectedKey) ?? settings.categories[0];

  const updateGlobalShare = (id: string, sharePct: number) => {
    onChangeSettings({
      ...settings,
      defaultShares: settings.defaultShares.map((s) =>
        s.id === id ? { ...s, sharePct: Math.max(0, Math.min(100, sharePct)) } : s
      ),
    });
  };

  const updateCategory = (categoryKey: string, patch: Partial<PrizeCategoryConfig>) => {
    onChangeSettings({
      ...settings,
      categories: settings.categories.map((cat) =>
        cat.categoryKey === categoryKey ? { ...cat, ...patch } : cat
      ),
    });
  };

  const updateCategoryShare = (categoryKey: string, shareId: string, sharePct: number) => {
    const target = settings.categories.find((c) => c.categoryKey === categoryKey);
    if (!target) return;
    const baseShares = target.sharesOverride ?? settings.defaultShares;
    const nextShares = baseShares.map((s) =>
      s.id === shareId ? { ...s, sharePct: Math.max(0, Math.min(100, sharePct)) } : s
    );
    updateCategory(categoryKey, { sharesOverride: nextShares });
  };

  const clearAllOverrides = () => {
    onChangeSettings({
      ...settings,
      categories: settings.categories.map((cat) => ({
        ...cat,
        profitMarginOverride: null,
        sharesOverride: null,
      })),
    });
  };

  const prizePoolDeltaVsBudget = currentGiftsTotal - totals.prizePool;
  const entryRevDeltaVsBudget = totals.revenue - currentEntityFeesTotal;

  return (
    <div className="space-y-5">
      {/* Global Defaults Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-teal-700" />
              <h2 className="text-sm font-bold text-slate-900">
                Entry Profit Margin &amp; Prize Pool Defaults
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Configure the global margin split between reserved profit and tournament prize pool.
              <span className="ml-2 inline-flex items-center gap-2 text-[11px]">
                <span className="font-semibold text-blue-700">● Blue = Input</span>
                <span className="text-slate-600">● Black = Formula</span>
                <span className="font-semibold text-emerald-700">● Green = Result</span>
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onSyncFromBudget}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5 text-slate-500" />
              Pull Entries from Budget
            </button>
            <button
              onClick={clearAllOverrides}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
              Reset Overrides
            </button>
            <button
              id="btn-sync-prizes-to-budget"
              onClick={onApplyToBudget}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800"
            >
              <ArrowRightLeft className="h-3.5 w-3.5" />
              Sync to Budget Sheet
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Default Entry Fee & Profit Margin */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-5">
            <label className="rounded-lg border border-slate-200 bg-blue-50/40 p-3">
              <span className="block text-[11px] font-semibold tracking-wider text-slate-600 uppercase">
                Default Entry Fee ({currency})
              </span>
              <input
                type="number"
                min={0}
                step={100}
                value={settings.defaultEntryFee}
                onChange={(e) =>
                  onChangeSettings({
                    ...settings,
                    defaultEntryFee: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="font-num mt-1 w-full rounded border border-blue-200 bg-white px-2.5 py-1.5 text-base font-bold text-blue-700 outline-none focus:border-blue-500"
              />
              <span className="mt-1 block text-[11px] text-slate-500">
                Used when a category has no custom fee
              </span>
            </label>

            <div className="rounded-lg border border-slate-200 bg-blue-50/40 p-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-wider text-slate-600 uppercase">
                  Default Profit Margin %
                </span>
                <span className="font-num text-sm font-bold text-blue-700">
                  {settings.defaultProfitMarginPct}%
                </span>
              </div>
              <input
                id="input-default-profit-margin"
                type="number"
                min={0}
                max={100}
                step={1}
                value={settings.defaultProfitMarginPct}
                onChange={(e) =>
                  onChangeSettings({
                    ...settings,
                    defaultProfitMarginPct: Math.max(
                      0,
                      Math.min(100, Number(e.target.value) || 0)
                    ),
                  })
                }
                className="font-num mt-1 w-full rounded border border-blue-200 bg-white px-2.5 py-1.5 text-base font-bold text-blue-700 outline-none focus:border-blue-500"
              />
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={settings.defaultProfitMarginPct}
                onChange={(e) =>
                  onChangeSettings({
                    ...settings,
                    defaultProfitMarginPct: Number(e.target.value),
                  })
                }
                className="sim-slider mt-2 w-full"
              />
              <span className="mt-1 block text-[11px] text-slate-600">
                <strong>{settings.defaultProfitMarginPct}%</strong> reserved for profit,{' '}
                <strong>{100 - settings.defaultProfitMarginPct}%</strong> for prize pool
              </span>
            </div>
          </div>

          {/* Default Prize Distribution Shares */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 lg:col-span-7">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold tracking-wider text-slate-600 uppercase">
                Default Prize Distribution (Must Total 100%)
              </span>
              {isDefaultShareValid ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                  <CheckCircle2 className="h-3 w-3" /> Shares = 100%
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-800">
                  <AlertCircle className="h-3 w-3" /> Shares = {defaultShareSum.toFixed(0)}%
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {settings.defaultShares.map((s) => (
                <div key={s.id} className="rounded-lg border border-slate-200 bg-white p-2.5">
                  <div className="text-xs font-semibold text-slate-800">{s.label}</div>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={s.sharePct}
                      onChange={(e) => updateGlobalShare(s.id, Number(e.target.value) || 0)}
                      className="font-num w-full rounded border border-blue-200 bg-blue-50/40 px-2 py-1 text-right text-sm font-bold text-blue-700 outline-none focus:border-blue-500 focus:bg-white"
                    />
                    <span className="text-xs font-bold text-slate-500">%</span>
                  </div>
                  <div className="mt-1 text-[10px] text-slate-500">{s.note}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <div className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
              Total Entry Revenue
            </div>
            <div className="font-num mt-0.5 text-base font-bold text-slate-900">
              {formatCurrency(totals.revenue, currency, 0)}
            </div>
            <div className="text-[10px] text-slate-500">
              {totals.entries} pairs •{' '}
              {entryRevDeltaVsBudget === 0
                ? 'Matches budget'
                : `${entryRevDeltaVsBudget > 0 ? '+' : ''}${Math.round(entryRevDeltaVsBudget).toLocaleString()} vs sheet`}
            </div>
          </div>

          <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5">
            <div className="text-[10px] font-semibold tracking-wider text-emerald-800 uppercase">
              Total Profit Reserved
            </div>
            <div className="font-num mt-0.5 text-base font-bold text-emerald-700">
              {formatCurrency(totals.profitReserved, currency, 0)}
            </div>
            <div className="text-[10px] text-emerald-700/80">
              Retained for tournament costs &amp; surplus
            </div>
          </div>

          <div className="rounded-lg border border-blue-200 bg-blue-50/60 px-3.5 py-2.5">
            <div className="text-[10px] font-semibold tracking-wider text-blue-800 uppercase">
              Calculated Prize Pool
            </div>
            <div className="font-num mt-0.5 text-base font-bold text-blue-700">
              {formatCurrency(totals.prizePool, currency, 0)}
            </div>
            <div className="text-[10px] text-blue-700/80">
              Distributed across active categories
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
            <div className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
              Gifts &amp; Others Variance
            </div>
            <div
              className={`font-num mt-0.5 text-base font-bold ${
                prizePoolDeltaVsBudget >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {prizePoolDeltaVsBudget >= 0 ? '+' : ''}
              {formatCurrency(prizePoolDeltaVsBudget, currency, 0)}
            </div>
            <div className="text-[10px] text-slate-500">
              Budget: {formatCurrency(currentGiftsTotal, currency, 0)}
            </div>
          </div>
        </div>
      </div>

      {/* Split View: Interactive Sheet Detail Card + All 21 Categories Table */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Selected Category Detail Card (Mirrors Screenshot Layout) */}
        {selectedCalc && selectedConfig && (
          <div className="overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm xl:col-span-5">
            <div className="bg-slate-900 px-4 py-3 text-white">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-bold">
                  <span>🏸</span>
                  <span>{selectedCalc.categoryKey} Doubles — Prize Money</span>
                </h3>
                <select
                  value={selectedKey}
                  onChange={(e) => setSelectedKey(e.target.value)}
                  className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs font-medium text-white outline-none"
                >
                  {settings.categories.map((c) => (
                    <option key={c.categoryKey} value={c.categoryKey}>
                      {c.categoryKey}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mt-1 flex items-center gap-3 text-[10px] text-slate-300">
                <span>🔵 Blue = Input</span>
                <span>⚫ Formula = Auto</span>
                <span>🟢 Green = Result</span>
              </div>
            </div>

            {/* INPUTS */}
            <div className="border-b border-slate-200 bg-blue-700/90 px-4 py-1.5 text-[11px] font-bold tracking-wider text-white uppercase">
              Inputs
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              <div className="flex items-center justify-between px-4 py-2">
                <div>
                  <div className="font-medium text-slate-800">Number of Entries (Pairs)</div>
                  <div className="text-[10px] text-slate-400">Edit this value directly</div>
                </div>
                <input
                  type="number"
                  min={0}
                  value={selectedConfig.entries}
                  onChange={(e) =>
                    updateCategory(selectedConfig.categoryKey, {
                      entries: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="font-num w-24 rounded border border-blue-200 bg-blue-50/50 px-2 py-1 text-right font-bold text-blue-700 outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-between px-4 py-2">
                <div>
                  <div className="font-medium text-slate-800">Entry Fee ({currency})</div>
                  <div className="text-[10px] text-slate-400">Override default if needed (per pair)</div>
                </div>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={selectedCalc.entryFee}
                  onChange={(e) =>
                    updateCategory(selectedConfig.categoryKey, {
                      entryFeeOverride: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="font-num w-24 rounded border border-blue-200 bg-blue-50/50 px-2 py-1 text-right font-bold text-blue-700 outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-between px-4 py-2">
                <div>
                  <div className="font-medium text-slate-800">Profit Margin %</div>
                  <div className="text-[10px] text-slate-400">
                    {selectedCalc.isMarginOverridden ? 'Custom override active' : 'Using global default'}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={selectedCalc.profitMarginPct}
                    onChange={(e) =>
                      updateCategory(selectedConfig.categoryKey, {
                        profitMarginOverride: Math.max(
                          0,
                          Math.min(100, Number(e.target.value) || 0)
                        ),
                      })
                    }
                    className="font-num w-20 rounded border border-blue-200 bg-blue-50/50 px-2 py-1 text-right font-bold text-blue-700 outline-none focus:border-blue-500"
                  />
                  <span className="text-xs font-bold text-blue-700">%</span>
                </div>
              </div>
            </div>

            {/* CALCULATIONS */}
            <div className="border-y border-slate-200 bg-blue-700/90 px-4 py-1.5 text-[11px] font-bold tracking-wider text-white uppercase">
              Calculations
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              <div className="flex items-center justify-between px-4 py-2">
                <span className="text-slate-700">Total Revenue ({currency})</span>
                <span className="font-num font-semibold text-slate-900">
                  {selectedCalc.totalRevenue.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-2">
                <span className="text-slate-700">Profit Reserved ({currency})</span>
                <span className="font-num font-semibold text-slate-900">
                  {selectedCalc.profitReserved.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between bg-emerald-50 px-4 py-2.5 font-bold">
                <span className="text-emerald-950">Total Prize Pool ({currency})</span>
                <span className="font-num text-sm text-emerald-700">
                  {selectedCalc.prizePool.toLocaleString()}
                </span>
              </div>
            </div>

            {/* PRIZE DISTRIBUTION */}
            <div className="border-y border-slate-200 bg-blue-700/90 px-4 py-1.5 text-[11px] font-bold tracking-wider text-white uppercase">
              Prize Distribution (Must Total 100%)
            </div>
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-semibold text-slate-600 uppercase">
                  <th className="px-3 py-2 text-left">Place</th>
                  <th className="w-20 px-2 py-2 text-center">Share %</th>
                  <th className="px-3 py-2 text-right">Prize ({currency})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {selectedCalc.shares.map((s, idx) => (
                  <tr key={s.id}>
                    <td className="px-3 py-2">
                      <div className="font-medium text-slate-800">
                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'} {s.label}
                      </div>
                      <div className="text-[10px] text-slate-400">{s.note}</div>
                    </td>
                    <td className="px-2 py-2 text-center">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={s.sharePct}
                        onChange={(e) =>
                          updateCategoryShare(
                            selectedConfig.categoryKey,
                            s.id,
                            Number(e.target.value) || 0
                          )
                        }
                        className="font-num w-14 rounded border border-blue-200 bg-blue-50/40 px-1 py-0.5 text-center font-bold text-blue-700 outline-none focus:border-blue-500"
                      />
                    </td>
                    <td className="px-3 py-2 text-right font-num font-semibold text-slate-900">
                      {Math.round(s.amount).toLocaleString()}
                    </td>
                  </tr>
                ))}
                <tr className={selectedCalc.isShareValid ? 'bg-emerald-50' : 'bg-rose-50'}>
                  <td className="px-3 py-2 font-bold text-slate-900">TOTAL</td>
                  <td
                    className={`px-2 py-2 text-center font-num font-bold ${
                      selectedCalc.isShareValid ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {selectedCalc.shareSumPct.toFixed(0)}%
                  </td>
                  <td className="px-3 py-2 text-right font-num font-bold text-emerald-800">
                    {Math.round(
                      selectedCalc.shares.reduce((acc, s) => acc + s.amount, 0)
                    ).toLocaleString()}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* All 21 Categories Summary Matrix */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs xl:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">All Categories Margin &amp; Prize Matrix</h3>
              <p className="text-[11px] text-slate-500">Click any row to inspect &amp; edit its full payout breakdown</p>
            </div>
          </div>
          <div className="max-h-[540px] overflow-auto">
            <table className="w-full min-w-[640px] border-collapse text-xs">
              <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-100 text-[10px] font-bold text-slate-600 uppercase">
                <tr>
                  <th className="px-3 py-2 text-left">Category</th>
                  <th className="w-16 px-2 py-2 text-right">Entries</th>
                  <th className="w-24 px-2 py-2 text-right">Fee</th>
                  <th className="w-24 px-2 py-2 text-right">Revenue</th>
                  <th className="w-20 px-2 py-2 text-right">Margin %</th>
                  <th className="w-24 px-2 py-2 text-right">Profit Res.</th>
                  <th className="w-24 px-3 py-2 text-right">Prize Pool</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {calculated.map((c) => {
                  const active = c.categoryKey === selectedKey;
                  const config = settings.categories.find((x) => x.categoryKey === c.categoryKey)!;
                  return (
                    <tr
                      key={c.categoryKey}
                      onClick={() => setSelectedKey(c.categoryKey)}
                      className={`cursor-pointer transition ${
                        active ? 'bg-teal-50/80' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="px-3 py-2 font-medium text-slate-800">
                        {c.categoryKey}
                        {c.entries === 0 && (
                          <span className="ml-1.5 text-[10px] text-slate-400">(No entries)</span>
                        )}
                      </td>
                      <td className="px-2 py-1.5 text-right" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="number"
                          min={0}
                          value={config.entries}
                          onChange={(e) =>
                            updateCategory(c.categoryKey, {
                              entries: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="font-num w-14 rounded border border-transparent bg-transparent px-1 py-0.5 text-right font-semibold text-blue-700 outline-none hover:border-slate-200 focus:border-blue-500 focus:bg-white"
                        />
                      </td>
                      <td className="px-2 py-1.5 text-right font-num text-slate-700">
                        {c.entryFee.toLocaleString()}
                      </td>
                      <td className="px-2 py-1.5 text-right font-num text-slate-800">
                        {c.totalRevenue.toLocaleString()}
                      </td>
                      <td className="px-2 py-1.5 text-right" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={c.profitMarginPct}
                          onChange={(e) =>
                            updateCategory(c.categoryKey, {
                              profitMarginOverride: Math.max(
                                0,
                                Math.min(100, Number(e.target.value) || 0)
                              ),
                            })
                          }
                          className="font-num w-14 rounded border border-transparent bg-transparent px-1 py-0.5 text-right font-semibold text-blue-700 outline-none hover:border-slate-200 focus:border-blue-500 focus:bg-white"
                        />
                      </td>
                      <td className="px-2 py-1.5 text-right font-num font-medium text-emerald-700">
                        {Math.round(c.profitReserved).toLocaleString()}
                      </td>
                      <td className="px-3 py-1.5 text-right font-num font-bold text-blue-700">
                        {Math.round(c.prizePool).toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-bold text-slate-900">
                <tr>
                  <td className="px-3 py-2.5">TOTAL</td>
                  <td className="px-2 py-2.5 text-right font-num">{totals.entries}</td>
                  <td className="px-2 py-2.5" />
                  <td className="px-2 py-2.5 text-right font-num">
                    {totals.revenue.toLocaleString()}
                  </td>
                  <td className="px-2 py-2.5 text-right font-num text-xs text-slate-500">
                    {totals.revenue > 0
                      ? `${((totals.profitReserved / totals.revenue) * 100).toFixed(1)}%`
                      : '—'}
                  </td>
                  <td className="px-2 py-2.5 text-right font-num text-emerald-700">
                    {Math.round(totals.profitReserved).toLocaleString()}
                  </td>
                  <td className="px-3 py-2.5 text-right font-num text-blue-700">
                    {Math.round(totals.prizePool).toLocaleString()}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
