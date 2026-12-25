import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Lock,
  Plus,
  Search,
  Trash2,
  Unlock,
} from 'lucide-react';
import type { BudgetItem, ItemType } from '../types/budget';
import { auditLineItem } from '../utils/audit';
import { formatCurrency } from '../utils/format';

interface LineItemEditorProps {
  items: BudgetItem[];
  currency: string;
  onUpdateItem: (id: string, patch: Partial<BudgetItem>) => void;
  onAddItem: (type: ItemType, category: string) => void;
  onDeleteItem: (id: string) => void;
  onRecalculateAll: () => void;
}

export const LineItemEditor: React.FC<LineItemEditorProps> = ({
  items,
  currency,
  onUpdateItem,
  onAddItem,
  onDeleteItem,
  onRecalculateAll,
}) => {
  const [typeFilter, setTypeFilter] = useState<'all' | ItemType>('all');
  const [auditOnly, setAuditOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const allCategories = useMemo(() => {
    const filtered = typeFilter === 'all' ? items : items.filter((i) => i.type === typeFilter);
    return Array.from(new Set(filtered.map((i) => i.category)));
  }, [items, typeFilter]);

  const mismatchCount = useMemo(
    () => items.filter((i) => auditLineItem(i).isMismatch && !i.manualOverride).length,
    [items]
  );

  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = items.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (auditOnly && !auditLineItem(item).isMismatch) return false;
      if (
        q &&
        !item.description.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q) &&
        !item.remarks.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const groups: { type: ItemType; category: string; items: BudgetItem[]; subTotal: number }[] = [];
    for (const item of filtered) {
      let g = groups.find((x) => x.type === item.type && x.category === item.category);
      if (!g) {
        g = { type: item.type, category: item.category, items: [], subTotal: 0 };
        groups.push(g);
      }
      g.items.push(item);
      g.subTotal += item.total;
    }
    return groups;
  }, [items, typeFilter, selectedCategory, auditOnly, search]);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
            {(['all', 'income', 'expense'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => {
                  setTypeFilter(mode);
                  setSelectedCategory('all');
                }}
                className={`rounded-md px-3 py-1.5 capitalize transition ${
                  typeFilter === mode
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter by category"
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-teal-500"
          >
            <option value="all">All Categories</option>
            {allCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <button
            id="btn-filter-audit"
            onClick={() => setAuditOnly((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              auditOnly
                ? 'border-amber-300 bg-amber-100 text-amber-900'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
            Formula Audit Only
            {mismatchCount > 0 && (
              <span className="rounded-full bg-amber-600 px-1.5 py-0.5 text-[10px] text-white">
                {mismatchCount}
              </span>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-56 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search items or remarks..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-800 outline-none focus:border-teal-500 focus:bg-white"
            />
          </div>
          {mismatchCount > 0 && (
            <button
              onClick={onRecalculateAll}
              title="Recalculate all non-overridden rows where Total != Units × Unit Price"
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
            >
              <Calculator className="h-3.5 w-3.5" />
              Fix All Formulas
            </button>
          )}
        </div>
      </div>

      {/* Inline Convention Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-500">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-blue-600" /> Blue values are editable inputs
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-500" /> Formula mismatch (Total ≠ Units × Price)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-slate-400" /> Manual override locked
          </span>
        </div>
        <span>Editing Units or Unit Price automatically updates Total unless locked as a manual override.</span>
      </div>

      {/* Grouped Category Tables */}
      {grouped.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          No budget line items match your current filter.
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map((group) => (
            <div
              key={`${group.type}-${group.category}`}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
            >
              {/* Category Header */}
              <div
                className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5 ${
                  group.type === 'income'
                    ? 'border-emerald-100 bg-emerald-50/60'
                    : 'border-rose-100 bg-rose-50/50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase ${
                      group.type === 'income'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {group.type}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900">{group.category}</h3>
                  <span className="text-[11px] text-slate-500">
                    ({group.items.length} item{group.items.length !== 1 ? 's' : ''})
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`font-num text-sm font-bold ${
                      group.type === 'income' ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {formatCurrency(group.subTotal, currency)}
                  </span>
                  <button
                    onClick={() => onAddItem(group.type, group.category)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-teal-300 hover:text-teal-700"
                  >
                    <Plus className="h-3 w-3" /> Add Row
                  </button>
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[920px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold text-slate-500 uppercase">
                      <th className="w-10 px-3 py-2 text-center">#</th>
                      <th className="px-3 py-2">Description</th>
                      <th className="w-24 px-3 py-2 text-right">Units</th>
                      <th className="w-32 px-3 py-2 text-right">Unit Price ({currency})</th>
                      <th className="w-36 px-3 py-2 text-right">Total ({currency})</th>
                      <th className="w-64 px-3 py-2">Formula Audit</th>
                      <th className="px-3 py-2">Remarks</th>
                      <th className="w-10 px-2 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {group.items.map((item) => {
                      const audit = auditLineItem(item);
                      return (
                        <tr
                          key={item.id}
                          className={`transition hover:bg-slate-50/80 ${
                            audit.isMismatch && !item.manualOverride ? 'bg-amber-50/40' : ''
                          }`}
                        >
                          <td className="px-3 py-2 text-center font-num text-slate-400">
                            {item.code}
                          </td>
                          <td className="px-3 py-1.5">
                            <input
                              type="text"
                              value={item.description}
                              onChange={(e) => onUpdateItem(item.id, { description: e.target.value })}
                              className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 font-medium text-slate-800 outline-none hover:border-slate-200 focus:border-blue-400 focus:bg-white"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="number"
                              min={0}
                              step="any"
                              value={item.units}
                              onChange={(e) => {
                                const units = Number(e.target.value) || 0;
                                const patch: Partial<BudgetItem> = { units };
                                if (!item.manualOverride) {
                                  patch.total = Math.round(units * item.unitPrice * 100) / 100;
                                }
                                onUpdateItem(item.id, patch);
                              }}
                              className="font-num w-full rounded border border-transparent bg-transparent px-2 py-1 text-right font-semibold text-blue-700 outline-none hover:border-slate-200 focus:border-blue-500 focus:bg-white"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="number"
                              min={0}
                              step="any"
                              value={item.unitPrice}
                              onChange={(e) => {
                                const unitPrice = Number(e.target.value) || 0;
                                const patch: Partial<BudgetItem> = { unitPrice };
                                if (!item.manualOverride) {
                                  patch.total = Math.round(item.units * unitPrice * 100) / 100;
                                }
                                onUpdateItem(item.id, patch);
                              }}
                              className="font-num w-full rounded border border-transparent bg-transparent px-2 py-1 text-right font-semibold text-blue-700 outline-none hover:border-slate-200 focus:border-blue-500 focus:bg-white"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="number"
                              min={0}
                              step="any"
                              value={item.total}
                              onChange={(e) =>
                                onUpdateItem(item.id, { total: Number(e.target.value) || 0 })
                              }
                              className="font-num w-full rounded border border-transparent bg-transparent px-2 py-1 text-right font-bold text-slate-900 outline-none hover:border-slate-200 focus:border-teal-500 focus:bg-white"
                            />
                          </td>
                          <td className="px-3 py-1.5">
                            {!audit.isMismatch ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                OK
                              </span>
                            ) : (
                              <div className="flex flex-col gap-1">
                                <span
                                  className={`inline-flex w-fit items-center gap-1 whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                    item.manualOverride
                                      ? 'bg-slate-200 text-slate-700'
                                      : 'bg-amber-100 text-amber-900'
                                  }`}
                                >
                                  {item.manualOverride ? (
                                    <Lock className="h-2.5 w-2.5" />
                                  ) : (
                                    <AlertTriangle className="h-2.5 w-2.5" />
                                  )}
                                  {item.manualOverride ? 'Manual Override' : 'Formula Mismatch'}
                                  <span className="font-num font-normal opacity-80">
                                    (Exp: {audit.expectedTotal.toLocaleString()})
                                  </span>
                                </span>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    onClick={() =>
                                      onUpdateItem(item.id, {
                                        total: audit.expectedTotal,
                                        manualOverride: false,
                                      })
                                    }
                                    className="rounded bg-teal-700 px-1.5 py-0.5 text-[10px] font-semibold text-white transition hover:bg-teal-800"
                                  >
                                    Recalc ({audit.expectedTotal.toLocaleString()})
                                  </button>
                                  <button
                                    onClick={() =>
                                      onUpdateItem(item.id, {
                                        manualOverride: !item.manualOverride,
                                      })
                                    }
                                    className="inline-flex items-center gap-0.5 rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-700 transition hover:bg-slate-100"
                                  >
                                    {item.manualOverride ? (
                                      <>
                                        <Unlock className="h-2.5 w-2.5" /> Unlock
                                      </>
                                    ) : (
                                      <>
                                        <Lock className="h-2.5 w-2.5" /> Keep Override
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                            )}
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="text"
                              value={item.remarks}
                              placeholder="Add note..."
                              onChange={(e) => onUpdateItem(item.id, { remarks: e.target.value })}
                              className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-[11px] text-slate-600 outline-none placeholder:text-slate-300 hover:border-slate-200 focus:border-teal-400 focus:bg-white"
                            />
                          </td>
                          <td className="px-2 py-1.5 text-center">
                            <button
                              onClick={() => onDeleteItem(item.id)}
                              title="Delete row"
                              className="rounded p-1 text-slate-300 transition hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
