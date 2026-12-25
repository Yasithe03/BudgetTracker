import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type {
  ActiveTab,
  BudgetItem,
  BudgetState,
  ItemType,
  PrizePoolSettings,
  SimulatorState,
} from './types/budget';
import {
  buildDefaultPrizeSettings,
  createDefaultSimulatorState,
  createSeedBudgetState,
} from './data/seedBudget';
import {
  auditLineItem,
  calculatePrizeCategory,
  computeBudgetSummary,
} from './utils/audit';
import { downloadTextFile, exportBudgetToCsv } from './utils/csv';
import { Header } from './components/Header';
import { KpiStrip } from './components/KpiStrip';
import { OverviewTab } from './components/OverviewTab';
import { LineItemEditor } from './components/LineItemEditor';
import { PrizePoolTab } from './components/PrizePoolTab';
import { SimulatorTab } from './components/SimulatorTab';
import { ImportModal } from './components/ImportModal';
import { ReportModal } from './components/ReportModal';

const STORAGE_KEY = 'tournament-budget-planner-v1';

function loadInitialState(): BudgetState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedBudgetState();
    const parsed = JSON.parse(raw) as BudgetState;
    if (Array.isArray(parsed?.items) && parsed.items.length > 0 && parsed.prizeSettings) {
      return parsed;
    }
  } catch {
    // Fall back to seed data if storage is unavailable or corrupted
  }
  return createSeedBudgetState();
}

export function App() {
  const [state, setState] = useState<BudgetState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [simulator, setSimulator] = useState<SimulatorState>(createDefaultSimulatorState);
  const [importOpen, setImportOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.clearTimeout((window as unknown as { __btToast?: number }).__btToast);
    (window as unknown as { __btToast?: number }).__btToast = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  };

  const summary = useMemo(() => computeBudgetSummary(state.items), [state.items]);

  const calculatedPrizePoolTotal = useMemo(() => {
    return state.prizeSettings.categories.reduce(
      (sum, cat) => sum + calculatePrizeCategory(cat, state.prizeSettings).prizePool,
      0
    );
  }, [state.prizeSettings]);

  const currentGiftsTotal = useMemo(
    () =>
      state.items
        .filter((i) => i.type === 'expense' && i.category === 'Gifts & Others')
        .reduce((sum, i) => sum + i.total, 0),
    [state.items]
  );

  const currentEntityFeesTotal = useMemo(
    () =>
      state.items
        .filter((i) => i.type === 'income' && i.category === 'Entity Fees')
        .reduce((sum, i) => sum + i.total, 0),
    [state.items]
  );

  const handleUpdateMeta = (patch: Partial<Pick<BudgetState, 'title' | 'subtitle' | 'currency' | 'eventDays'>>) => {
    setState((prev) => ({
      ...prev,
      ...patch,
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleUpdateItem = (id: string, patch: Partial<BudgetItem>) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleAddItem = (type: ItemType, category: string) => {
    setState((prev) => {
      const siblings = prev.items.filter((i) => i.type === type && i.category === category);
      const nextCode = siblings.length > 0 ? Math.max(...siblings.map((s) => s.code)) + 1 : 1;
      const newItem: BudgetItem = {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type,
        category,
        code: nextCode,
        description: 'New line item',
        units: 1,
        unitPrice: 0,
        total: 0,
        remarks: '',
      };
      const idx = prev.items.map((i) => i.type === type && i.category === category).lastIndexOf(true);
      const nextItems = [...prev.items];
      if (idx >= 0) nextItems.splice(idx + 1, 0, newItem);
      else nextItems.push(newItem);
      return { ...prev, items: nextItems, lastUpdated: new Date().toISOString() };
    });
    showToast(`Added new item under ${category}`);
  };

  const handleDeleteItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== id),
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleRecalculateAll = () => {
    let fixed = 0;
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) => {
        const audit = auditLineItem(item);
        if (audit.isMismatch && !item.manualOverride) {
          fixed += 1;
          return { ...item, total: audit.expectedTotal };
        }
        return item;
      }),
      lastUpdated: new Date().toISOString(),
    }));
    showToast(`Recalculated ${fixed} formula mismatch${fixed === 1 ? '' : 'es'}.`);
  };

  const handleChangePrizeSettings = (prizeSettings: PrizePoolSettings) => {
    setState((prev) => ({
      ...prev,
      prizeSettings,
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleSyncEntriesFromBudget = () => {
    setState((prev) => {
      const entityItems = prev.items.filter((i) => i.type === 'income' && i.category === 'Entity Fees');
      const nextCategories = prev.prizeSettings.categories.map((cat) => {
        const match = entityItems.find(
          (i) => i.description.toLowerCase() === cat.categoryKey.toLowerCase()
        );
        if (!match) return cat;
        return {
          ...cat,
          entries: match.units,
          entryFeeOverride: match.unitPrice,
        };
      });
      return {
        ...prev,
        prizeSettings: { ...prev.prizeSettings, categories: nextCategories },
        lastUpdated: new Date().toISOString(),
      };
    });
    showToast('Pulled latest entry counts & fees from the budget sheet.');
  };

  const handleApplyPrizesToBudget = () => {
    setState((prev) => {
      const calcMap = new Map(
        prev.prizeSettings.categories.map((c) => [
          c.categoryKey.toLowerCase(),
          calculatePrizeCategory(c, prev.prizeSettings),
        ])
      );

      const nextItems = prev.items.map((item) => {
        const calc = calcMap.get(item.description.toLowerCase());
        if (!calc) return item;

        if (item.type === 'income' && item.category === 'Entity Fees') {
          return {
            ...item,
            units: calc.entries,
            unitPrice: calc.entryFee,
            total: Math.round(calc.totalRevenue),
            manualOverride: false,
          };
        }
        if (item.type === 'expense' && item.category === 'Gifts & Others') {
          const roundedPool = Math.round(calc.prizePool);
          return {
            ...item,
            units: calc.entries > 0 ? 1 : 0,
            unitPrice: roundedPool,
            total: roundedPool,
            remarks: `Synced from Prize Pool (${calc.profitMarginPct}% profit margin)`,
            manualOverride: false,
          };
        }
        return item;
      });

      return { ...prev, items: nextItems, lastUpdated: new Date().toISOString() };
    });
    showToast('Synced Entry Fees & Calculated Prize Pools to the live budget!');
  };

  const handleCommitScenario = (simulatedItems: BudgetItem[]) => {
    setState((prev) => ({
      ...prev,
      items: simulatedItems,
      lastUpdated: new Date().toISOString(),
    }));
    setSimulator(createDefaultSimulatorState());
    showToast('Applied simulated scenario to live budget!');
  };

  const handleImportCsv = (items: BudgetItem[], title?: string) => {
    setState((prev) => ({
      ...prev,
      title: title || prev.title,
      items,
      prizeSettings: buildDefaultPrizeSettings(items).categories.length > 0
        ? buildDefaultPrizeSettings(items)
        : prev.prizeSettings,
      lastUpdated: new Date().toISOString(),
    }));
    showToast(`Imported ${items.length} line items successfully.`);
  };

  const handleQuickExportCsv = () => {
    const csv = exportBudgetToCsv(state, true);
    const slug = state.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    downloadTextFile(`${slug || 'tournament-budget'}.csv`, csv);
    showToast('Downloaded CSV with Formula Audit columns.');
  };

  const handleResetBaseline = () => {
    const confirmed = window.confirm(
      'Reset all edits and restore the baseline ANDBC 2026 (ATC 2026) budget dataset?'
    );
    if (!confirmed) return;
    setState(createSeedBudgetState());
    setSimulator(createDefaultSimulatorState());
    showToast('Restored baseline ANDBC 2026 dataset.');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header
        title={state.title}
        subtitle={state.subtitle}
        currency={state.currency}
        eventDays={state.eventDays}
        activeTab={activeTab}
        unresolvedMismatches={summary.unresolvedMismatchCount}
        onTabChange={setActiveTab}
        onUpdateMeta={handleUpdateMeta}
        onOpenImport={() => setImportOpen(true)}
        onOpenReport={() => setReportOpen(true)}
        onQuickExportCsv={handleQuickExportCsv}
        onResetBaseline={handleResetBaseline}
      />

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
        <KpiStrip summary={summary} currency={state.currency} />

        {activeTab === 'overview' && (
          <OverviewTab
            summary={summary}
            currency={state.currency}
            calculatedPrizePoolTotal={calculatedPrizePoolTotal}
            currentGiftsTotal={currentGiftsTotal}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'editor' && (
          <LineItemEditor
            items={state.items}
            currency={state.currency}
            onUpdateItem={handleUpdateItem}
            onAddItem={handleAddItem}
            onDeleteItem={handleDeleteItem}
            onRecalculateAll={handleRecalculateAll}
          />
        )}

        {activeTab === 'prizes' && (
          <PrizePoolTab
            settings={state.prizeSettings}
            currency={state.currency}
            currentGiftsTotal={currentGiftsTotal}
            currentEntityFeesTotal={currentEntityFeesTotal}
            onChangeSettings={handleChangePrizeSettings}
            onSyncFromBudget={handleSyncEntriesFromBudget}
            onApplyToBudget={handleApplyPrizesToBudget}
          />
        )}

        {activeTab === 'simulator' && (
          <SimulatorTab
            baseItems={state.items}
            baselineSummary={summary}
            simulator={simulator}
            currency={state.currency}
            onChangeSimulator={setSimulator}
            onResetSimulator={() => setSimulator(createDefaultSimulatorState())}
            onCommitScenario={handleCommitScenario}
          />
        )}
      </main>

      <footer className="mt-8 border-t border-slate-200 bg-white py-4 text-center text-[11px] text-slate-500 no-print">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-1 px-4 sm:flex-row sm:px-6 lg:px-8">
          <span>Tournament Budget Planner &amp; Simulator • Changes auto-saved locally in browser</span>
          <span>
            Last updated:{' '}
            {new Date(state.lastUpdated).toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        </div>
      </footer>

      <ImportModal
        open={importOpen}
        currency={state.currency}
        onClose={() => setImportOpen(false)}
        onImport={handleImportCsv}
      />

      <ReportModal open={reportOpen} state={state} onClose={() => setReportOpen(false)} />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed right-5 bottom-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-200 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
