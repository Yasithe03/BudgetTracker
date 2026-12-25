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
import type { AdminPresets, BudgetItem, ItemType, TournamentType } from '../types/budget';
import { auditLineItem } from '../utils/audit';
import { formatCurrency } from '../utils/format';
import { NumberInput } from './NumberInput';

interface LineItemEditorProps {
  tournamentType: TournamentType;
  items: BudgetItem[];
  currency: string;
  incomeCategories: string[];
  expenseCategories: string[];
  presets: AdminPresets;
  onUpdateItem: (id: string, patch: Partial<BudgetItem>) => void;
  onAddItem: (type: ItemType, category: string, description: string) => void;
  onDeleteItem: (id: string) => void;
  onClearSection: (type: ItemType, category: string) => void;
  onClearAll: () => void;
  onRecalculateAll: () => void;
}

function getPresetOptionsForCategory(
  category: string,
  presets: AdminPresets,
  tournamentType: TournamentType
): string[] {
  const lower = category.toLowerCase();
  if (lower.includes('sponsor')) return presets.sponsorshipTypes ?? [];
  if (lower.includes('official')) return presets.officialTypes ?? [];
  if (lower.includes('venue') || lower.includes('court')) return presets.venueTypes ?? [];
  if (lower.includes('entity') || lower.includes('entry') || lower.includes('gift')) {
    return tournamentType === 'team' ? presets.teamTypes ?? [] : presets.entityFeeTypes ?? [];
  }
  if (lower.includes('team')) return presets.teamTypes ?? [];
  return [];
}

export const LineItemEditor: React.FC<LineItemEditorProps> = ({
  tournamentType,
  items,
  currency,
  incomeCategories,
  expenseCategories,
  presets,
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

  // Section-level dropdown add picker state
  const [activeAddSection, setActiveAddSection] = useState<{ type: ItemType; category: string } | null>(null);
  const [pickedOption, setPickedOption] = useState<string>('');
  const [customName, setCustomName] = useState<string>('');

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

  const openSectionAddPicker = (type: ItemType, category: string) => {
    const opts = getPresetOptionsForCategory(category, presets, tournamentType);
    setActiveAddSection({ type, category });
    setPickedOption(opts[0] ?? '__custom__');
    setCustomName('');
  };

  const confirmSectionAdd = () => {
    if (!activeAddSection) return;
    const desc =
      pickedOption === '__custom__' ? customName.trim() || 'New item' : pickedOption;
    onAddItem(activeAddSection.type, activeAddSection.category, desc);
    setActiveAddSection(null);
    setCustomName('');
  };

  // Top bar add picker state
  const [barType, setBarType] = useState<ItemType>('income');
  const [barCat, setBarCat] = useState<string>(incomeCategories[0] ?? 'Sponsorships');
  const barPresetOpts = getPresetOptionsForCategory(barCat, presets, tournamentType);
  const [barPicked, setBarPicked] = useState<string>(barPresetOpts[0] ?? '__custom__');
  const [barCustom, setBarCustom] = useState<string>('');

  const handleBarTypeChange = (t: ItemType) => {
    setBarType(t);
    const nextCat = (t === 'income' ? incomeCategories[0] : expenseCategories[0]) ?? 'General';
    setBarCat(nextCat);
    const opts = getPresetOptionsForCategory(nextCat, presets, tournamentType);
    setBarPicked(opts[0] ?? '__custom__');
  };

  const handleBarCatChange = (cat: string) => {
    setBarCat(cat);
    const opts = getPresetOptionsForCategory(cat, presets, tournamentType);
    setBarPicked(opts[0] ?? '__custom__');
  };

  const handleBarAdd = () => {
    const opts = getPresetOptionsForCategory(barCat, presets, tournamentType);
    const useCustom = opts.length === 0 || barPicked === '__custom__';
    const desc = useCustom ? barCustom.trim() || 'New item' : barPicked;
    onAddItem(barType, barCat, desc);
    setBarCustom('');
  };

  const targetAddCategories = barType === 'income' ? incomeCategories : expenseCategories;

  return (
    <div className="space-y-4">
      {/* Add Item Using Admin-Configured Dropdown */}
      <div className="glass-card flex flex-col gap-3 rounded-3xl p-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-extrabold text-slate-800">Add Item:</span>
          <select
            value={barType}
            onChange={(e) => handleBarTypeChange(e.target.value as ItemType)}
            className="rounded-xl border border-white/90 bg-white/85 px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-sky-400"
          >
            <option value="income">💚 Money In</option>
            <option value="expense">🩷 Money Out</option>
          </select>
          <select
            value={barCat}
            onChange={(e) => handleBarCatChange(e.target.value)}
            className="rounded-xl border border-white/90 bg-white/85 px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-sky-400"
          >
            {targetAddCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {barPresetOpts.length > 0 ? (
            <select
              value={barPicked}
              onChange={(e) => setBarPicked(e.target.value)}
              className="rounded-xl border border-sky-200 bg-sky-50/90 px-3 py-1.5 text-xs font-bold text-slate-900 outline-none focus:border-sky-400"
            >
              {barPresetOpts.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
              <option value="__custom__">✏️ Custom item name...</option>
            </select>
          ) : null}

          {(barPresetOpts.length === 0 || barPicked === '__custom__') && (
            <input
              type="text"
              value={barCustom}
              onChange={(e) => setBarCustom(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleBarAdd()}
              placeholder="Type item name..."
              className="w-44 rounded-xl border border-white/90 bg-white/90 px-3 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-sky-400"
            />
          )}

          <button
            onClick={handleBarAdd}
            className="glass-btn-primary inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs font-bold transition"
          >
            <Plus className="h-3.5 w-3.5" /> Add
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

      {/* Grouped Category Cards */}
      {grouped.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center">
          <div className="text-4xl">📋</div>
          <p className="mt-2 text-sm font-bold text-slate-800">No items here yet!</p>
          <p className="mt-1 text-xs text-slate-500">
            Use the &ldquo;Add Item&rdquo; dropdown above to start adding Money In or Money Out items.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map((group) => {
            const isPickerOpen =
              activeAddSection?.type === group.type && activeAddSection?.category === group.category;
            const sectionPresetOpts = getPresetOptionsForCategory(
              group.category,
              presets,
              tournamentType
            );

            return (
              <div
                key={`${group.type}-${group.category}`}
                className="glass-card overflow-hidden rounded-3xl"
              >
                {/* Category Header */}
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
                      onClick={() => openSectionAddPicker(group.type, group.category)}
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

                {/* Inline Dropdown Picker when user clicks "+ Add" on this section */}
                {isPickerOpen && (
                  <div className="flex flex-wrap items-center gap-2 border-b border-sky-200/70 bg-sky-50/80 px-4 py-2.5 text-xs">
                    <span className="font-bold text-sky-900">Choose type to add:</span>
                    {sectionPresetOpts.length > 0 ? (
                      <select
                        value={pickedOption}
                        onChange={(e) => setPickedOption(e.target.value)}
                        autoFocus
                        className="rounded-xl border border-sky-300 bg-white px-3 py-1.5 font-bold text-slate-900 outline-none"
                      >
                        {sectionPresetOpts.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                        <option value="__custom__">✏️ Custom item name...</option>
                      </select>
                    ) : null}
                    {(sectionPresetOpts.length === 0 || pickedOption === '__custom__') && (
                      <input
                        type="text"
                        value={customName}
                        onChange={(e) => setCustomName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && confirmSectionAdd()}
                        placeholder="Type item name..."
                        autoFocus={sectionPresetOpts.length === 0}
                        className="rounded-xl border border-sky-300 bg-white px-3 py-1.5 font-medium text-slate-900 outline-none"
                      />
                    )}
                    <button
                      onClick={confirmSectionAdd}
                      className="rounded-xl bg-emerald-500 px-3 py-1.5 font-bold text-white hover:bg-emerald-600"
                    >
                      Add Selected
                    </button>
                    <button
                      onClick={() => setActiveAddSection(null)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </div>
                )}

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
                              <NumberInput
                                min={0}
                                value={item.units}
                                onValueChange={(units) => {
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
                              <NumberInput
                                min={0}
                                value={item.unitPrice}
                                onValueChange={(unitPrice) => {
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
                              <NumberInput
                                min={0}
                                value={item.total}
                                onValueChange={(total) => onUpdateItem(item.id, { total })}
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
            );
          })}
        </div>
      )}
    </div>
  );
};
