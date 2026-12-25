import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import type { PrizeCategoryConfig, PrizePoolSettings, TournamentType } from '../types/budget';
import { TOURNAMENT_META, isUnder9Or11 } from '../data/seedBudget';
import { calculatePrizeCategory } from '../utils/audit';
import { formatCurrency } from '../utils/format';

interface PrizePoolTabProps {
  tournamentType: TournamentType;
  settings: PrizePoolSettings;
  currency: string;
  currentGiftsTotal: number;
  currentEntityFeesTotal: number;
  onChangeSettings: (next: PrizePoolSettings) => void;
  onSyncFromBudget: () => void;
  onApplyToBudget: () => void;
}

export const PrizePoolTab: React.FC<PrizePoolTabProps> = ({
  tournamentType,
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

  const u911Sum = settings.defaultShares.reduce((acc, s) => acc + s.sharePct, 0);
  const u911Valid = Math.abs(u911Sum - 100) < 0.01;

  const otherSharesList = settings.otherShares ?? settings.defaultShares;
  const otherSum = otherSharesList.reduce((acc, s) => acc + s.sharePct, 0);
  const otherValid = Math.abs(otherSum - 100) < 0.01;

  const selectedCalc =
    calculated.find((c) => c.categoryKey === selectedKey) ?? calculated[0];
  const selectedConfig =
    settings.categories.find((c) => c.categoryKey === selectedKey) ?? settings.categories[0];

  const updateGroupShare = (group: 'u911' | 'other', id: string, sharePct: number) => {
    const clamped = Math.max(0, Math.min(100, sharePct));
    if (group === 'u911') {
      onChangeSettings({
        ...settings,
        defaultShares: settings.defaultShares.map((s) =>
          s.id === id ? { ...s, sharePct: clamped } : s
        ),
      });
    } else {
      onChangeSettings({
        ...settings,
        otherShares: otherSharesList.map((s) =>
          s.id === id ? { ...s, sharePct: clamped } : s
        ),
      });
    }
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
    const baseShares =
      target.sharesOverride ?? (isUnder9Or11(categoryKey) ? settings.defaultShares : otherSharesList);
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
  const meta = TOURNAMENT_META[tournamentType];

  return (
    <div className="space-y-5">
      {/* Global Defaults Card */}
      <div className="glass-card rounded-3xl p-5">
        <div className="flex flex-col gap-3 border-b border-white/80 pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 to-pink-400 text-slate-900 shadow-xs">
                <Trophy className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-extrabold text-slate-900">
                {meta.emoji} {meta.label} — Profit Margin &amp; Prize Money
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Choose how much of each entry fee is saved as <strong>Profit</strong> and how much goes to <strong>Prizes</strong>.
              <span className="ml-2 inline-flex items-center gap-2 text-[11px]">
                <span className="font-bold text-blue-600">● Blue = Input</span>
                <span className="text-slate-600">● Auto Math</span>
                <span className="font-bold text-emerald-600">● Green = Result</span>
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onSyncFromBudget}
              className="glass-pill inline-flex items-center gap-1.5 rounded-2xl px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-white"
            >
              <RefreshCw className="h-3.5 w-3.5 text-sky-600" />
              Pull Entries from Sheet
            </button>
            <button
              onClick={clearAllOverrides}
              className="glass-pill inline-flex items-center gap-1.5 rounded-2xl px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-white"
            >
              <RotateCcw className="h-3.5 w-3.5 text-pink-500" />
              Reset Overrides
            </button>
            <button
              id="btn-sync-prizes-to-budget"
              onClick={onApplyToBudget}
              className="glass-btn-primary inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-1.5 text-xs font-bold transition"
            >
              <ArrowRightLeft className="h-3.5 w-3.5" />
              Save to Budget Sheet
            </button>
          </div>
        </div>

        {/* Margin + Default Fee */}
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <label className="rounded-2xl border border-white/90 bg-sky-50/60 p-4">
            <span className="block text-[11px] font-bold tracking-wider text-sky-800 uppercase">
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
              className="font-num mt-1.5 w-full rounded-xl border border-sky-200 bg-white px-3 py-2 text-lg font-extrabold text-blue-600 outline-none focus:border-blue-500"
            />
            <span className="mt-1 block text-[11px] text-slate-600">
              Used when a category does not have its own fee.
            </span>
          </label>

          <div className="rounded-2xl border border-white/90 bg-emerald-50/60 p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wider text-emerald-800 uppercase">
                Profit Margin % ({meta.shortLabel})
              </span>
              <span className="font-num text-base font-extrabold text-blue-600">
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
              className="font-num mt-1.5 w-full rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-lg font-extrabold text-blue-600 outline-none focus:border-emerald-500"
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
              className="sim-slider mt-2.5 w-full"
            />
            <span className="mt-1 block text-[11px] text-slate-700">
              <strong>{settings.defaultProfitMarginPct}%</strong> saved for profit •{' '}
              <strong>{100 - settings.defaultProfitMarginPct}%</strong> goes to prize money
            </span>
          </div>
        </div>

        {/* Two Prize Distribution Groups: U9 & U11 vs All Other Categories */}
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Group 1: Under 9 & Under 11 */}
          <div className="rounded-2xl border border-white/90 bg-yellow-50/60 p-4">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold text-amber-950">
                  Under 9 &amp; Under 11 Prize Split
                </div>
                <div className="text-[10px] text-amber-900/75">
                  2 Champions • 2 Runners-up • 4 Second Runners-up
                </div>
              </div>
              {u911Valid ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                  <CheckCircle2 className="h-3 w-3" /> = 100%
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-pink-100 px-2.5 py-0.5 text-[10px] font-bold text-pink-800">
                  <AlertCircle className="h-3 w-3" /> = {u911Sum}%
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {settings.defaultShares.map((s) => (
                <div key={s.id} className="rounded-xl border border-white bg-white/85 p-2">
                  <div className="text-[11px] font-bold text-slate-800">{s.label}</div>
                  <div className="mt-1 flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={s.sharePct}
                      onChange={(e) =>
                        updateGroupShare('u911', s.id, Number(e.target.value) || 0)
                      }
                      className="font-num w-full rounded-lg border border-blue-200 bg-sky-50/60 px-1.5 py-1 text-right text-xs font-bold text-blue-600 outline-none focus:bg-white"
                    />
                    <span className="text-[11px] font-bold text-slate-500">%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Group 2: All Other Categories */}
          <div className="rounded-2xl border border-white/90 bg-pink-50/60 p-4">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold text-pink-950">
                  All Other Categories Prize Split
                </div>
                <div className="text-[10px] text-pink-900/75">
                  1 Champion • 1 Runner-up • 2 Second Runners-up
                </div>
              </div>
              {otherValid ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                  <CheckCircle2 className="h-3 w-3" /> = 100%
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-pink-100 px-2.5 py-0.5 text-[10px] font-bold text-pink-800">
                  <AlertCircle className="h-3 w-3" /> = {otherSum}%
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {otherSharesList.map((s) => (
                <div key={s.id} className="rounded-xl border border-white bg-white/85 p-2">
                  <div className="text-[11px] font-bold text-slate-800">{s.label}</div>
                  <div className="mt-1 flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={s.sharePct}
                      onChange={(e) =>
                        updateGroupShare('other', s.id, Number(e.target.value) || 0)
                      }
                      className="font-num w-full rounded-lg border border-blue-200 bg-sky-50/60 px-1.5 py-1 text-right text-xs font-bold text-blue-600 outline-none focus:bg-white"
                    />
                    <span className="text-[11px] font-bold text-slate-500">%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/90 bg-white/75 px-3.5 py-2.5">
            <div className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
              Total Entry Money
            </div>
            <div className="font-num mt-0.5 text-base font-extrabold text-slate-900">
              {formatCurrency(totals.revenue, currency, 0)}
            </div>
            <div className="text-[10px] text-slate-500">
              {totals.entries} entries •{' '}
              {entryRevDeltaVsBudget === 0
                ? 'Matches sheet'
                : `${entryRevDeltaVsBudget > 0 ? '+' : ''}${Math.round(entryRevDeltaVsBudget).toLocaleString()} vs sheet`}
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/80 px-3.5 py-2.5">
            <div className="text-[10px] font-bold tracking-wider text-emerald-800 uppercase">
              Profit Saved
            </div>
            <div className="font-num mt-0.5 text-base font-extrabold text-emerald-700">
              {formatCurrency(totals.profitReserved, currency, 0)}
            </div>
            <div className="text-[10px] text-emerald-700/80">Reserved for tournament</div>
          </div>

          <div className="rounded-2xl border border-sky-200/80 bg-sky-50/80 px-3.5 py-2.5">
            <div className="text-[10px] font-bold tracking-wider text-sky-800 uppercase">
              Total Prize Money
            </div>
            <div className="font-num mt-0.5 text-base font-extrabold text-blue-700">
              {formatCurrency(totals.prizePool, currency, 0)}
            </div>
            <div className="text-[10px] text-sky-700/80">Shared across winners</div>
          </div>

          <div className="rounded-2xl border border-white/90 bg-white/75 px-3.5 py-2.5">
            <div className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
              Gifts Budget Diff
            </div>
            <div
              className={`font-num mt-0.5 text-base font-extrabold ${
                prizePoolDeltaVsBudget >= 0 ? 'text-emerald-700' : 'text-pink-700'
              }`}
            >
              {prizePoolDeltaVsBudget >= 0 ? '+' : ''}
              {formatCurrency(prizePoolDeltaVsBudget, currency, 0)}
            </div>
            <div className="text-[10px] text-slate-500">
              Sheet budget: {formatCurrency(currentGiftsTotal, currency, 0)}
            </div>
          </div>
        </div>
      </div>

      {/* Empty state if tournament created blank */}
      {settings.categories.length === 0 ? (
        <div className="glass-card rounded-3xl p-10 text-center">
          <div className="text-4xl">🏆</div>
          <p className="mt-2 text-sm font-bold text-slate-800">
            No entry categories yet for {meta.label}!
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Add rows under <strong>Entity Fees</strong> in the <strong>Money In / Out</strong> tab, then click <strong>Pull Entries from Sheet</strong>.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Selected Category Detail Card */}
          {selectedCalc && selectedConfig && (
            <div className="glass-card overflow-hidden rounded-3xl xl:col-span-5">
              <div className="bg-gradient-to-r from-sky-500 via-emerald-500 to-teal-500 px-4 py-3.5 text-white">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-extrabold">
                    <span>{meta.emoji}</span>
                    <span>{selectedCalc.categoryKey} — Prize Money</span>
                  </h3>
                  <select
                    value={selectedKey}
                    onChange={(e) => setSelectedKey(e.target.value)}
                    className="rounded-xl border border-white/40 bg-white/20 px-2 py-1 text-xs font-bold text-white outline-none backdrop-blur"
                  >
                    {settings.categories.map((c) => (
                      <option key={c.categoryKey} value={c.categoryKey} className="text-slate-900">
                        {c.categoryKey}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="mt-1 flex items-center gap-2 text-[11px] text-white/90">
                  <span>
                    {isUnder9Or11(selectedCalc.categoryKey)
                      ? 'Group: Under 9 & 11'
                      : 'Group: All Other Categories'}
                  </span>
                  <span>•</span>
                  <span>
                    {isUnder9Or11(selectedCalc.categoryKey)
                      ? '2 Champions, 2 Runners-up, 4 2nd Runners-up'
                      : '1 Champion, 1 Runner-up, 2 2nd Runners-up'}
                  </span>
                </div>
              </div>

              <div className="divide-y divide-white/70 text-xs">
                <div className="flex items-center justify-between px-4 py-2.5">
                  <div>
                    <div className="font-bold text-slate-800">Number of Entries</div>
                    <div className="text-[10px] text-slate-500">Edit directly</div>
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
                    className="font-num w-24 rounded-xl border border-blue-200 bg-white px-2.5 py-1 text-right font-bold text-blue-600 outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex items-center justify-between px-4 py-2.5">
                  <div>
                    <div className="font-bold text-slate-800">Entry Fee ({currency})</div>
                    <div className="text-[10px] text-slate-500">Per entry / pair / team</div>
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
                    className="font-num w-24 rounded-xl border border-blue-200 bg-white px-2.5 py-1 text-right font-bold text-blue-600 outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex items-center justify-between px-4 py-2.5">
                  <div>
                    <div className="font-bold text-slate-800">Profit Margin %</div>
                    <div className="text-[10px] text-slate-500">
                      {selectedCalc.isMarginOverridden ? 'Custom override' : 'Tournament default'}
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
                      className="font-num w-20 rounded-xl border border-blue-200 bg-white px-2 py-1 text-right font-bold text-blue-600 outline-none focus:border-blue-500"
                    />
                    <span className="font-bold text-blue-600">%</span>
                  </div>
                </div>
              </div>

              <div className="border-y border-white/80 bg-white/55 divide-y divide-white/70 text-xs">
                <div className="flex items-center justify-between px-4 py-2">
                  <span className="font-medium text-slate-700">Total Revenue ({currency})</span>
                  <span className="font-num font-bold text-slate-900">
                    {selectedCalc.totalRevenue.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-2">
                  <span className="font-medium text-slate-700">Profit Saved ({currency})</span>
                  <span className="font-num font-bold text-emerald-700">
                    {selectedCalc.profitReserved.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between bg-emerald-100/70 px-4 py-2.5 font-extrabold">
                  <span className="text-emerald-950">Total Prize Pool ({currency})</span>
                  <span className="font-num text-sm text-emerald-700">
                    {selectedCalc.prizePool.toLocaleString()}
                  </span>
                </div>
              </div>

              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-white/80 bg-white/40 text-[10px] font-bold text-slate-600 uppercase">
                    <th className="px-4 py-2 text-left">Place</th>
                    <th className="w-20 px-2 py-2 text-center">Share %</th>
                    <th className="px-4 py-2 text-right">Prize ({currency})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/70">
                  {selectedCalc.shares.map((s, idx) => (
                    <tr key={s.id}>
                      <td className="px-4 py-2">
                        <div className="font-bold text-slate-800">
                          {idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'} {s.label}
                        </div>
                        <div className="text-[10px] text-slate-500">{s.note}</div>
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
                          className="font-num w-14 rounded-lg border border-blue-200 bg-white px-1 py-0.5 text-center font-bold text-blue-600 outline-none"
                        />
                      </td>
                      <td className="px-4 py-2 text-right font-num font-bold text-slate-900">
                        {Math.round(s.amount).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  <tr className={selectedCalc.isShareValid ? 'bg-emerald-100/70' : 'bg-pink-100/80'}>
                    <td className="px-4 py-2.5 font-extrabold text-slate-900">TOTAL</td>
                    <td
                      className={`px-2 py-2.5 text-center font-num font-extrabold ${
                        selectedCalc.isShareValid ? 'text-emerald-700' : 'text-pink-700'
                      }`}
                    >
                      {selectedCalc.shareSumPct.toFixed(0)}%
                    </td>
                    <td className="px-4 py-2.5 text-right font-num font-extrabold text-emerald-800">
                      {Math.round(
                        selectedCalc.shares.reduce((acc, s) => acc + s.amount, 0)
                      ).toLocaleString()}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* All Categories Matrix */}
          <div className="glass-card overflow-hidden rounded-3xl xl:col-span-7">
            <div className="border-b border-white/80 bg-white/45 px-4 py-3">
              <h3 className="text-sm font-extrabold text-slate-900">All Categories Prize Matrix</h3>
              <p className="text-[11px] text-slate-500">
                Click any row to see its Champions, Runners-up &amp; 2nd Runners-up breakdown
              </p>
            </div>
            <div className="max-h-[540px] overflow-auto">
              <table className="w-full min-w-[640px] border-collapse text-xs">
                <thead className="sticky top-0 z-10 border-b border-white/90 bg-white/90 text-[10px] font-bold text-slate-600 uppercase backdrop-blur">
                  <tr>
                    <th className="px-3 py-2 text-left">Category</th>
                    <th className="w-16 px-2 py-2 text-right">Entries</th>
                    <th className="w-24 px-2 py-2 text-right">Fee</th>
                    <th className="w-24 px-2 py-2 text-right">Revenue</th>
                    <th className="w-20 px-2 py-2 text-right">Margin %</th>
                    <th className="w-24 px-2 py-2 text-right">Profit</th>
                    <th className="w-24 px-3 py-2 text-right">Prize Pool</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/70">
                  {calculated.map((c) => {
                    const active = c.categoryKey === selectedKey;
                    const config = settings.categories.find((x) => x.categoryKey === c.categoryKey)!;
                    return (
                      <tr
                        key={c.categoryKey}
                        onClick={() => setSelectedKey(c.categoryKey)}
                        className={`cursor-pointer transition ${
                          active ? 'bg-sky-100/70' : 'hover:bg-white/60'
                        }`}
                      >
                        <td className="px-3 py-2 font-semibold text-slate-800">
                          <span>{c.categoryKey}</span>
                          {isUnder9Or11(c.categoryKey) && (
                            <span className="ml-1.5 rounded-full bg-amber-200/90 px-1.5 py-0.5 text-[9px] font-bold text-amber-950">
                              U9/11
                            </span>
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
                            className="font-num w-14 rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-right font-bold text-blue-600 outline-none focus:border-blue-400 focus:bg-white"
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
                            className="font-num w-14 rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-right font-bold text-blue-600 outline-none focus:border-blue-400 focus:bg-white"
                          />
                        </td>
                        <td className="px-2 py-1.5 text-right font-num font-bold text-emerald-700">
                          {Math.round(c.profitReserved).toLocaleString()}
                        </td>
                        <td className="px-3 py-1.5 text-right font-num font-extrabold text-blue-700">
                          {Math.round(c.prizePool).toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="border-t-2 border-white bg-white/75 font-extrabold text-slate-900">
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
      )}
    </div>
  );
};
