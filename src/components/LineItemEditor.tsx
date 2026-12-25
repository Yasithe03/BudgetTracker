import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Eraser,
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
  incomeCategories: string[];
  expenseCategories: string[];
  onUpdateItem: (id: string, patch: Partial<BudgetItem>) => void;
  onAddItem: (type: ItemType, category: string) => void;
  onDeleteItem: (id: string) => void;
  onClearSection: (type: ItemType, category: string) => void;
  onClearAll: () => void;
  onRecalculateAll: () => void;
}

export const LineItemEditor: React.FC<LineItemEditorProps> = ({
  items,
  currency,
  incomeCategories,
  expenseCategories,
  onUpdateItem,
  onAddItem,
  onDeleteItem,
  onClearSection,
  onClearAll,
  onRecalculateAll,
}) => {
  const [typeFilter, setTypeFilter] = useState<'all' | ItemType>('all');
  const [auditOnly, setAuditOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [newRowType, setNewRowType] = useState<ItemType>('income');
  const [newRowCat, setNewRowCat] = useState<string>(incomeCategories[0] ?? 'Sponsorships');

  const allCategories = useMemo(() => {
    const base =
      typeFilter === 'income'
        ? incomeCategories
        : typeFilter === 'expense'
          ? expenseCategories
          : [...incomeCategories, ...expenseCategories];
    const fromItems = items
      .filter((i) => typeFilter === 'all' || i.type === typeFilter)
      .map((i) => i.category);
    return Array.from(new Set([...base, ...fromItems]));
  }, [items, typeFilter, incomeCategories, expenseCategories]);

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

  const targetAddCategories = newRowType === 'income' ? incomeCategories : expenseCategories;

  return (
    <div className="space-y-4">
      {/* Quick Add Row Bar */}
      <div className="glass-card flex flex-col gap-3 rounded-3xl p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-extrabold text-slate-800">Add a New Line:</span>
          <select
            value={newRowType}
            onChange={(e) => {
              const t = e.target.value as ItemType;
              setNewRowType(t);
              setNewRowCat((t === 'income' ? incomeCategories[0] : expenseCategories[0]) ?? 'General');
            }}
            className="rounded-xl border border-white/90 bg-white/80 px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-sky-400"
          >
            <option value="income">💚 Money In (Income)</option>
            <option value="expense">🩷 Money Out (Expense)</option>
          </select>
          <select
            value={newRowCat}
            onChange={(e) => setNewRowCat(e.target.value)}
            className="rounded-xl border border-white/90 bg-white/80 px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-sky-400"
          >
            {targetAddCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            onClick={() => onAddItem(newRowType, newRowCat)}
            className="glass-btn-primary inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs font-bold transition"
          >
            <Plus className="h-3.5 w-3.5" /> Add Item
          </button>
        </div>

        <button
          id="btn-clear-all-budget"
          onClick={onClearAll}
          disabled={items.length === 0}
          className="inline-flex w-fit items-center gap-1.5 rounded-2xl border border-pink-200 bg-pink-50/90 px-3.5 py-1.5 text-xs font-bold text-pink-700 transition hover:bg-pink-100 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Eraser className="h-3.5 w-3.5" />
          Clear All Budget Data
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="glass-card flex flex-col gap-3 rounded-3xl p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-2xl border border-white/90 bg-white/55 p-0.5 text-xs font-bold">
            {(['all', 'income', 'expense'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => {
                  setTypeFilter(mode);
                  setSelectedCategory('all');
                }}
                className={`rounded-xl px-3 py-1.5 capitalize transition ${
                  typeFilter === mode
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {mode === 'all' ? 'All' : mode === 'income' ? 'Money In' : 'Money Out'}
              </button>
            ))}
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter by category"
            className="rounded-xl border border-white/90 bg-white/80 px-3 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-sky-400"
          >
            <option value="all">All Sections</option>
            {allCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <button
            id="btn-filter-audit"
            onClick={() => setAuditOnly((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              auditOnly
                ? 'border-amber-300 bg-amber-200/80 text-amber-950'
                : 'border-white/90 bg-white/75 text-slate-700 hover:bg-white'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
            Check Math Only
            {mismatchCount > 0 && (
              <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] text-white">
                {mismatchCount}
              </span>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-56 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search any item..."
              className="w-full rounded-xl border border-white/90 bg-white/75 py-1.5 pr-3 pl-8 text-xs font-medium text-slate-800 outline-none focus:border-sky-400 focus:bg-white"
            />
          </div>
          {mismatchCount > 0 && (
            <button
              onClick={onRecalculateAll}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-300 px-3 py-1.5 text-xs font-bold text-amber-950 transition hover:bg-amber-400"
            >
              <Calculator className="h-3.5 w-3.5" />
              Fix All Math
            </button>
          )}
        </div>
      </div>

      {/* Friendly Legend */}
      <div className="flex flex-wrap items-center gap-4 px-2 text-[11px] font-medium text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-500" /> Blue numbers = type to edit
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Yellow = math check needed (Total ≠ Units × Price)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-400" /> Grey = locked manual amount
        </span>
      </div>

      {/* Grouped Category Cards */}
      {grouped.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center">
          <div className="text-4xl">📋</div>
          <p className="mt-2 text-sm font-bold text-slate-800">No items here yet!</p>
          <p className="mt-1 text-xs text-slate-500">
            Use the &ldquo;Add a New Line&rdquo; bar above to start adding Money In or Money Out items.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map((group) => (
            <div
              key={`${group.type}-${group.category}`}
              className="glass-card overflow-hidden rounded-3xl"
            >
              {/* Category Header with Clear Section Button */}
              <div
                className={`flex flex-wrap items-center justify-between gap-2 border-b border-white/80 px-4 py-3 ${
                  group.type === 'income'
                    ? 'bg-gradient-to-r from-emerald-100/80 via-white/60 to-sky-100/60'
                    : 'bg-gradient-to-r from-pink-100/80 via-white/60 to-amber-100/60'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider uppercase ${
                      group.type === 'income'
                        ? 'bg-emerald-500 text-white'
                        : 'bg-pink-500 text-white'
                    }`}
                  >
                    {group.type === 'income' ? 'Money In' : 'Money Out'}
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900">{group.category}</h3>
                  <span className="text-[11px] font-medium text-slate-500">
                    ({group.items.length} item{group.items.length !== 1 ? 's' : ''})
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`font-num text-sm font-extrabold ${
                      group.type === 'income' ? 'text-emerald-700' : 'text-pink-700'
                    }`}
                  >
                    {formatCurrency(group.subTotal, currency)}
                  </span>
                  <button
                    onClick={() => onAddItem(group.type, group.category)}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/90 bg-white/85 px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:bg-white hover:text-emerald-700"
                  >
                    <Plus className="h-3 w-3" /> Add
                  </button>
                  <button
                    onClick={() => onClearSection(group.type, group.category)}
                    title={`Clear all rows in ${group.category}`}
                    className="inline-flex items-center gap-1 rounded-xl border border-pink-200 bg-pink-50/90 px-2.5 py-1 text-[11px] font-bold text-pink-700 transition hover:bg-pink-100"
                  >
                    <Eraser className="h-3 w-3" /> Clear Section
                  </button>
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[920px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200/60 bg-white/40 text-[11px] font-bold text-slate-500 uppercase">
                      <th className="w-10 px-3 py-2 text-center">#</th>
                      <th className="px-3 py-2">Item Name</th>
                      <th className="w-24 px-3 py-2 text-right">Units</th>
                      <th className="w-32 px-3 py-2 text-right">Unit Price ({currency})</th>
                      <th className="w-36 px-3 py-2 text-right">Total ({currency})</th>
                      <th className="w-64 px-3 py-2">Math Check</th>
                      <th className="px-3 py-2">Note</th>
                      <th className="w-10 px-2 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/70">
                    {group.items.map((item) => {
                      const audit = auditLineItem(item);
                      return (
                        <tr
                          key={item.id}
                          className={`transition hover:bg-white/60 ${
                            audit.isMismatch && !item.manualOverride ? 'bg-amber-100/45' : ''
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
                              className="w-full rounded-lg border border-transparent bg-transparent px-1.5 py-1 font-semibold text-slate-800 outline-none hover:border-white focus:border-sky-400 focus:bg-white"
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
                              className="font-num w-full rounded-lg border border-transparent bg-transparent px-2 py-1 text-right font-bold text-blue-600 outline-none hover:border-white focus:border-blue-400 focus:bg-white"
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
                              className="font-num w-full rounded-lg border border-transparent bg-transparent px-2 py-1 text-right font-bold text-blue-600 outline-none hover:border-white focus:border-blue-400 focus:bg-white"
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
                              className="font-num w-full rounded-lg border border-transparent bg-transparent px-2 py-1 text-right font-extrabold text-slate-900 outline-none hover:border-white focus:border-sky-400 focus:bg-white"
                            />
                          </td>
                          <td className="px-3 py-1.5">
                            {!audit.isMismatch ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Looks Good
                              </span>
                            ) : (
                              <div className="flex flex-col gap-1">
                                <span
                                  className={`inline-flex w-fit items-center gap-1 whitespace-nowrap rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                                    item.manualOverride
                                      ? 'bg-slate-200/90 text-slate-700'
                                      : 'bg-amber-200/90 text-amber-950'
                                  }`}
                                >
                                  {item.manualOverride ? (
                                    <Lock className="h-2.5 w-2.5" />
                                  ) : (
                                    <AlertTriangle className="h-2.5 w-2.5" />
                                  )}
                                  {item.manualOverride ? 'Manual Override' : 'Check Math'}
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
                                    className="rounded-lg bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white transition hover:bg-emerald-600"
                                  >
                                    Recalc ({audit.expectedTotal.toLocaleString()})
                                  </button>
                                  <button
                                    onClick={() =>
                                      onUpdateItem(item.id, {
                                        manualOverride: !item.manualOverride,
                                      })
                                    }
                                    className="inline-flex items-center gap-0.5 rounded-lg border border-slate-300 bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-slate-700 transition hover:bg-white"
                                  >
                                    {item.manualOverride ? (
                                      <>
                                        <Unlock className="h-2.5 w-2.5" /> Unlock
                                      </>
                                    ) : (
                                      <>
                                        <Lock className="h-2.5 w-2.5" /> Keep Manual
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
                              placeholder="Add a note..."
                              onChange={(e) => onUpdateItem(item.id, { remarks: e.target.value })}
                              className="w-full rounded-lg border border-transparent bg-transparent px-1.5 py-1 text-[11px] text-slate-600 outline-none placeholder:text-slate-400 hover:border-white focus:border-sky-400 focus:bg-white"
                            />
                          </td>
                          <td className="px-2 py-1.5 text-center">
                            <button
                              onClick={() => onDeleteItem(item.id)}
                              title="Delete item"
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-pink-100 hover:text-pink-600"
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
