import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type {
  ActiveTab,
  AdminPresets,
  AppState,
  AuditActionType,
  BudgetItem,
  BudgetState,
  ItemType,
  PrizePoolSettings,
  SimulatorState,
  TournamentType,
} from './types/budget';
import {
  DEFAULT_ADMIN_PRESETS,
  TOURNAMENT_META,
  buildDefaultPrizeSettings,
  createAuditEntry,
  createBlankTournamentBudget,
  createDefaultSimulatorState,
  createInitialAppState,
} from './data/seedBudget';
import {
  auditLineItem,
  calculatePrizeCategory,
  computeBudgetSummary,
} from './utils/audit';
import {
  getPresetKeyForCategory,
  normalizePresetName,
  propagateSinglePreset,
  syncAllPresetsIntoState,
} from './utils/presetSync';
import {
  pushStateToCloud,
  subscribeToCloudBudget,
  type SyncStatus,
} from './lib/cloudSync';
import { isFirebaseConfigured } from './lib/firebase';
import { Header } from './components/Header';
import { KpiStrip } from './components/KpiStrip';
import { OverviewTab } from './components/OverviewTab';
import { LineItemEditor } from './components/LineItemEditor';
import { PrizePoolTab } from './components/PrizePoolTab';
import { SimulatorTab } from './components/SimulatorTab';
import { AdminPanel } from './components/AdminPanel';
import { ImportModal } from './components/ImportModal';
import { ReportModal } from './components/ReportModal';
import { NewBudgetModal } from './components/NewBudgetModal';
import { ConfirmModal, type ConfirmDialogOptions } from './components/ConfirmModal';

const STORAGE_KEY = 'tournament-budget-planner-v2';

function loadInitialAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return syncAllPresetsIntoState(createInitialAppState());
    const parsed = JSON.parse(raw) as AppState;
    if (
      parsed?.tournaments?.singles &&
      parsed?.tournaments?.doubles &&
      parsed?.tournaments?.team &&
      Array.isArray(parsed.incomeCategories) &&
      Array.isArray(parsed.expenseCategories)
    ) {
      const migrated: AppState = {
        ...parsed,
        presets: {
          sponsorshipTypes: parsed.presets?.sponsorshipTypes ?? [...DEFAULT_ADMIN_PRESETS.sponsorshipTypes],
          officialTypes: parsed.presets?.officialTypes ?? [...DEFAULT_ADMIN_PRESETS.officialTypes],
          venueTypes: parsed.presets?.venueTypes ?? [...DEFAULT_ADMIN_PRESETS.venueTypes],
          entityFeeTypes: parsed.presets?.entityFeeTypes ?? [...DEFAULT_ADMIN_PRESETS.entityFeeTypes],
          teamTypes: parsed.presets?.teamTypes ?? [...DEFAULT_ADMIN_PRESETS.teamTypes],
        },
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      };
      return syncAllPresetsIntoState(migrated);
    }
  } catch {
    // Fallback to initial seed state if storage is unreadable
  }
  return syncAllPresetsIntoState(createInitialAppState());
}

export function App() {
  const [appState, setAppState] = useState<AppState>(loadInitialAppState);
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [simulator, setSimulator] = useState<SimulatorState>(createDefaultSimulatorState);
  const [importOpen, setImportOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [newBudgetOpen, setNewBudgetOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogOptions | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    isFirebaseConfigured ? 'connecting' : 'local'
  );
  const [syncError, setSyncError] = useState<string | null>(null);

  const isRemoteUpdateRef = useRef(false);
  const cloudReadyRef = useRef(false);
  const latestStateRef = useRef(appState);
  latestStateRef.current = appState;

  // Persist locally in browser for instant startup & offline fallback
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
    } catch {
      // Ignore quota errors
    }
  }, [appState]);

  // Subscribe to real-time Firebase Firestore updates
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setSyncStatus('local');
      return;
    }

    const unsubscribe = subscribeToCloudBudget(
      (remoteState, isInitialEmpty) => {
        cloudReadyRef.current = true;
        if (isInitialEmpty) {
          // Seed Firestore with our current local state on first connection
          pushStateToCloud(latestStateRef.current).catch((err) => {
            console.error('[Firebase Sync] Initial seed failed:', err);
            setSyncStatus('error');
            setSyncError(err?.message || 'Initial cloud save failed');
          });
          return;
        }
        isRemoteUpdateRef.current = true;
        setAppState(syncAllPresetsIntoState(remoteState));
      },
      (status, errorMessage) => {
        setSyncStatus(status);
        setSyncError(errorMessage ?? null);
      }
    );

    return () => {
      unsubscribe?.();
    };
  }, []);

  // Debounced push to Firestore whenever the user changes local state
  useEffect(() => {
    if (!isFirebaseConfigured || !cloudReadyRef.current) return;
    if (isRemoteUpdateRef.current) {
      isRemoteUpdateRef.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      setSyncStatus('saving');
      pushStateToCloud(appState)
        .then(() => {
          setSyncStatus('synced');
          setSyncError(null);
        })
        .catch((err) => {
          console.error('[Firebase Sync] Save error:', err);
          setSyncStatus('error');
          setSyncError(err?.message || 'Cloud save failed');
        });
    }, 450);

    return () => window.clearTimeout(timer);
  }, [appState]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.clearTimeout((window as unknown as { __btToast?: number }).__btToast);
    (window as unknown as { __btToast?: number }).__btToast = window.setTimeout(() => {
      setToast(null);
    }, 3400);
  };

  const pushLog = (
    prev: AppState,
    action: AuditActionType,
    section: string,
    message: string,
    tournament?: TournamentType
  ) => [createAuditEntry(action, section, message, tournament), ...prev.auditLogs].slice(0, 500);

  const activeTournament = appState.tournaments[appState.activeTournament];
  const summary = useMemo(() => computeBudgetSummary(activeTournament.items), [activeTournament.items]);

  const calculatedPrizePoolTotal = useMemo(() => {
    return activeTournament.prizeSettings.categories.reduce(
      (sum, cat) => sum + calculatePrizeCategory(cat, activeTournament.prizeSettings).prizePool,
      0
    );
  }, [activeTournament.prizeSettings]);

  const currentGiftsTotal = useMemo(
    () =>
      activeTournament.items
        .filter((i) => i.type === 'expense' && i.category === 'Gifts & Others')
        .reduce((sum, i) => sum + i.total, 0),
    [activeTournament.items]
  );

  const currentEntityFeesTotal = useMemo(
    () =>
      activeTournament.items
        .filter((i) => i.type === 'income' && i.category === 'Entity Fees')
        .reduce((sum, i) => sum + i.total, 0),
    [activeTournament.items]
  );

  const reportBudgetState: BudgetState = useMemo(
    () => ({
      appName: appState.appName,
      logoType: appState.logoType,
      logoValue: appState.logoValue,
      tournamentType: appState.activeTournament,
      title: activeTournament.title,
      subtitle: activeTournament.subtitle,
      currency: appState.currency,
      eventDays: appState.eventDays,
      items: activeTournament.items,
      prizeSettings: activeTournament.prizeSettings,
      lastUpdated: activeTournament.lastUpdated,
    }),
    [appState, activeTournament]
  );

  const updateActiveTournament = (
    updater: (prev: typeof activeTournament) => typeof activeTournament,
    log?: { action: AuditActionType; section: string; message: string }
  ) => {
    setAppState((prev) => {
      const t = prev.activeTournament;
      const updated = updater(prev.tournaments[t]);
      return {
        ...prev,
        tournaments: {
          ...prev.tournaments,
          [t]: { ...updated, lastUpdated: new Date().toISOString() },
        },
        auditLogs: log ? pushLog(prev, log.action, log.section, log.message, t) : prev.auditLogs,
      };
    });
  };

  // Switch between Singles / Doubles / Team
  const handleSelectTournament = (t: TournamentType) => {
    setAppState((prev) => ({
      ...prev,
      activeTournament: t,
    }));
    setSimulator(createDefaultSimulatorState());
    showToast(`Switched to ${TOURNAMENT_META[t].label}`);
  };

  // Create budget from scratch for any of the 3 tournament types
  const handleCreateNewBudget = (type: TournamentType, title: string, withStarterRows: boolean) => {
    setConfirmDialog({
      title: `Create new ${TOURNAMENT_META[type].shortLabel} budget?`,
      message: `This will replace the current draft for ${TOURNAMENT_META[type].label} with "${title}" (${
        withStarterRows ? 'starter template' : 'completely blank sheet'
      }). Your other tournaments will stay safe.`,
      confirmLabel: 'Yes, Create It',
      tone: 'warning',
      onConfirm: () => {
        setAppState((prev) => ({
          ...prev,
          activeTournament: type,
          tournaments: {
            ...prev.tournaments,
            [type]: createBlankTournamentBudget(type, withStarterRows, title),
          },
          auditLogs: pushLog(
            prev,
            'create',
            'New Budget',
            `Created "${title}" (${withStarterRows ? 'starter rows' : 'blank'}) for ${TOURNAMENT_META[type].label}.`,
            type
          ),
        }));
        setActiveTab('editor');
        showToast(`Created new ${TOURNAMENT_META[type].shortLabel} budget!`);
      },
    });
  };

  // Line-Item Editor handlers
  const handleUpdateItem = (id: string, patch: Partial<BudgetItem>) => {
    updateActiveTournament((curr) => ({
      ...curr,
      items: curr.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const handleAddItem = (type: ItemType, category: string, description = 'New item') => {
    const trimmed = description.trim() || 'New item';
    setAppState((prev) => {
      const t = prev.activeTournament;
      const curr = prev.tournaments[t];
      const siblings = curr.items.filter((i) => i.type === type && i.category === category);
      const nextCode = siblings.length > 0 ? Math.max(...siblings.map((s) => s.code)) + 1 : 1;
      const newItem: BudgetItem = {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type,
        category,
        code: nextCode,
        description: trimmed,
        units: 0,
        unitPrice: 0,
        total: 0,
        remarks: '',
      };
      const idx = curr.items.map((i) => i.type === type && i.category === category).lastIndexOf(true);
      const nextItems = [...curr.items];
      if (idx >= 0) nextItems.splice(idx + 1, 0, newItem);
      else nextItems.push(newItem);

      let nextTournaments: typeof prev.tournaments = {
        ...prev.tournaments,
        [t]: { ...curr, items: nextItems, lastUpdated: new Date().toISOString() },
      };

      let nextPresets = prev.presets;
      let addedToAdmin = false;
      const presetKey = getPresetKeyForCategory(category, t);
      if (presetKey && trimmed.toLowerCase() !== 'new item') {
        const norm = normalizePresetName(trimmed);
        const alreadyInList = prev.presets[presetKey].some(
          (p) => normalizePresetName(p) === norm
        );
        if (!alreadyInList) {
          nextPresets = {
            ...prev.presets,
            [presetKey]: [...prev.presets[presetKey], trimmed],
          };
          nextTournaments = propagateSinglePreset(nextTournaments, presetKey, trimmed);
          addedToAdmin = true;
        }
      }

      return {
        ...prev,
        presets: nextPresets,
        tournaments: nextTournaments,
        auditLogs: pushLog(
          prev,
          'create',
          category,
          addedToAdmin
            ? `Added "${trimmed}" under "${category}" and synced it to Admin Panel.`
            : `Added "${trimmed}" under "${category}".`,
          t
        ),
      };
    });
    showToast(`Added "${trimmed}" under ${category}`);
  };

  const handleDeleteItem = (id: string) => {
    const target = activeTournament.items.find((i) => i.id === id);
    if (!target) return;
    setConfirmDialog({
      title: 'Delete this item?',
      message: `Are you sure you want to delete "${target.description}" from ${target.category}?`,
      confirmLabel: 'Yes, Delete',
      tone: 'danger',
      onConfirm: () => {
        updateActiveTournament(
          (curr) => ({
            ...curr,
            items: curr.items.filter((i) => i.id !== id),
          }),
          {
            action: 'delete',
            section: target.category,
            message: `Deleted "${target.description}" (${appState.currency} ${target.total.toLocaleString()}).`,
          }
        );
        showToast(`Deleted "${target.description}"`);
      },
    });
  };

  const handleClearSection = (type: ItemType, category: string) => {
    const count = activeTournament.items.filter((i) => i.type === type && i.category === category).length;
    setConfirmDialog({
      title: `Clear "${category}" section?`,
      message: `This will remove all ${count} item${count === 1 ? '' : 's'} inside ${category} for ${activeTournament.label}.`,
      confirmLabel: 'Yes, Clear Section',
      tone: 'danger',
      onConfirm: () => {
        updateActiveTournament(
          (curr) => ({
            ...curr,
            items: curr.items.filter((i) => !(i.type === type && i.category === category)),
          }),
          {
            action: 'clear',
            section: category,
            message: `Cleared all ${count} item(s) in section "${category}".`,
          }
        );
        showToast(`Cleared "${category}" section`);
      },
    });
  };

  const handleClearAllActive = () => {
    setConfirmDialog({
      title: `Clear ALL data in ${activeTournament.label}?`,
      message: `This will delete all ${activeTournament.items.length} Money In & Money Out items in "${activeTournament.title}". Your other tournaments stay safe.`,
      confirmLabel: 'Yes, Clear All Data',
      tone: 'danger',
      onConfirm: () => {
        updateActiveTournament(
          (curr) => ({
            ...curr,
            items: [],
            prizeSettings: { ...curr.prizeSettings, categories: [] },
          }),
          {
            action: 'clear',
            section: 'Full Budget',
            message: `Cleared all budget items in "${activeTournament.title}".`,
          }
        );
        showToast(`Cleared all data in ${activeTournament.label}`);
      },
    });
  };

  const handleRecalculateAll = () => {
    setConfirmDialog({
      title: 'Fix all math mismatches?',
      message: 'This will recalculate Total = Units × Unit Price for every row that is not locked as a Manual Override.',
      confirmLabel: 'Yes, Fix All',
      tone: 'info',
      onConfirm: () => {
        let fixed = 0;
        updateActiveTournament(
          (curr) => ({
            ...curr,
            items: curr.items.map((item) => {
              const audit = auditLineItem(item);
              if (audit.isMismatch && !item.manualOverride) {
                fixed += 1;
                return { ...item, total: audit.expectedTotal };
              }
              return item;
            }),
          }),
          { action: 'update', section: 'Math Audit', message: `Recalculated all non-locked math mismatches.` }
        );
        showToast(`Fixed ${fixed} math mismatch${fixed === 1 ? '' : 'es'}!`);
      },
    });
  };

  // Prize Pool handlers
  const handleChangePrizeSettings = (prizeSettings: PrizePoolSettings) => {
    updateActiveTournament((curr) => ({ ...curr, prizeSettings }));
  };

  const handleSyncEntriesFromBudget = () => {
    updateActiveTournament(
      (curr) => {
        const entityItems = curr.items.filter((i) => i.type === 'income' && i.category === 'Entity Fees');
        const nextCategories = entityItems.map((match) => {
          const existing = curr.prizeSettings.categories.find(
            (c) => c.categoryKey.toLowerCase() === match.description.toLowerCase()
          );
          return {
            categoryKey: match.description,
            entries: match.units,
            entryFeeOverride: match.unitPrice,
            profitMarginOverride: existing?.profitMarginOverride ?? null,
            sharesOverride: existing?.sharesOverride ?? null,
          };
        });
        return {
          ...curr,
          prizeSettings: { ...curr.prizeSettings, categories: nextCategories },
        };
      },
      { action: 'sync', section: 'Prize Pool', message: 'Pulled latest entry counts and fees from budget sheet.' }
    );
    showToast('Pulled latest entries from the budget sheet!');
  };

  const handleApplyPrizesToBudget = () => {
    setConfirmDialog({
      title: 'Save prize pool calculations to budget?',
      message: `This will update Entity Fees (Money In) and Gifts & Others (Money Out) in ${activeTournament.label} to match your Prize Pool calculator.`,
      confirmLabel: 'Yes, Save to Sheet',
      tone: 'success',
      onConfirm: () => {
        updateActiveTournament(
          (curr) => {
            const calcMap = new Map(
              curr.prizeSettings.categories.map((c) => [
                c.categoryKey.toLowerCase(),
                calculatePrizeCategory(c, curr.prizeSettings),
              ])
            );
            const nextItems = curr.items.map((item) => {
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
            return { ...curr, items: nextItems };
          },
          { action: 'sync', section: 'Prize Pool', message: 'Saved Entry Fees & Prize Pools to live budget sheet.' }
        );
        showToast('Saved Prize Pool values to the budget sheet!');
      },
    });
  };

  // Simulator commit with confirmation
  const handleCommitScenario = (simulatedItems: BudgetItem[]) => {
    setConfirmDialog({
      title: 'Save this What-If scenario?',
      message: `This will update the live numbers for ${activeTournament.label} using your simulated sliders.`,
      confirmLabel: 'Yes, Apply Changes',
      tone: 'success',
      onConfirm: () => {
        updateActiveTournament(
          (curr) => ({ ...curr, items: simulatedItems }),
          { action: 'update', section: 'What-If Simulator', message: 'Applied simulated scenario to live budget.' }
        );
        setSimulator(createDefaultSimulatorState());
        showToast('Applied What-If scenario to your budget!');
      },
    });
  };

  // CSV Import
  const handleImportCsv = (items: BudgetItem[], title?: string) => {
    updateActiveTournament(
      (curr) => ({
        ...curr,
        title: title || curr.title,
        items,
        prizeSettings:
          buildDefaultPrizeSettings(
            items,
            curr.prizeSettings.defaultProfitMarginPct,
            curr.prizeSettings.defaultEntryFee
          ).categories.length > 0
            ? buildDefaultPrizeSettings(
                items,
                curr.prizeSettings.defaultProfitMarginPct,
                curr.prizeSettings.defaultEntryFee
              )
            : curr.prizeSettings,
      }),
      { action: 'import', section: 'CSV Import', message: `Imported ${items.length} line items from CSV.` }
    );
    showToast(`Imported ${items.length} items!`);
  };

  // Admin Panel handlers
  const handleSaveBranding = (patch: {
    appName: string;
    appSubtitle: string;
    logoType: 'emoji' | 'image';
    logoValue: string;
    currency: string;
    eventDays: number;
  }) => {
    setConfirmDialog({
      title: 'Save app name & logo?',
      message: `Update app branding to "${patch.appName}" (${patch.currency}, ${patch.eventDays} days)?`,
      confirmLabel: 'Yes, Save',
      tone: 'success',
      onConfirm: () => {
        setAppState((prev) => ({
          ...prev,
          ...patch,
          auditLogs: pushLog(
            prev,
            'config',
            'Admin Branding',
            `Updated app name to "${patch.appName}", logo (${patch.logoType}), currency ${patch.currency}.`
          ),
        }));
        showToast('Saved app name, logo & settings!');
      },
    });
  };

  const handleUpdateTournamentConfig = (
    type: TournamentType,
    patch: { title?: string; marginPct?: number; defaultFee?: number }
  ) => {
    setAppState((prev) => {
      const target = prev.tournaments[type];
      return {
        ...prev,
        tournaments: {
          ...prev.tournaments,
          [type]: {
            ...target,
            title: patch.title !== undefined ? patch.title : target.title,
            prizeSettings: {
              ...target.prizeSettings,
              defaultProfitMarginPct:
                patch.marginPct !== undefined
                  ? patch.marginPct
                  : target.prizeSettings.defaultProfitMarginPct,
              defaultEntryFee:
                patch.defaultFee !== undefined
                  ? patch.defaultFee
                  : target.prizeSettings.defaultEntryFee,
            },
            lastUpdated: new Date().toISOString(),
          },
        },
        auditLogs: pushLog(
          prev,
          'config',
          'Tournament Settings',
          `Updated ${TOURNAMENT_META[type].shortLabel} settings.`,
          type
        ),
      };
    });
  };

  const handleAddPreset = (listKey: keyof AdminPresets, name: string) => {
    if (appState.presets[listKey].some((item) => item.toLowerCase() === name.toLowerCase())) {
      showToast(`"${name}" is already in the list!`);
      return;
    }
    setAppState((prev) => ({
      ...prev,
      presets: {
        ...prev.presets,
        [listKey]: [...prev.presets[listKey], name],
      },
      tournaments: propagateSinglePreset(prev.tournaments, listKey, name),
      auditLogs: pushLog(
        prev,
        'create',
        'Admin Presets',
        `Added "${name}" to ${listKey} and synced it to all relevant sections & prize matrices.`
      ),
    }));
    showToast(`Added "${name}" everywhere it belongs!`);
  };

  const handleRemovePreset = (listKey: keyof AdminPresets, name: string) => {
    setConfirmDialog({
      title: `Remove "${name}"?`,
      message: `Remove "${name}" from the dropdown list? Existing rows in your budgets stay safe.`,
      confirmLabel: 'Yes, Remove',
      tone: 'danger',
      onConfirm: () => {
        setAppState((prev) => ({
          ...prev,
          presets: {
            ...prev.presets,
            [listKey]: prev.presets[listKey].filter((item) => item !== name),
          },
          auditLogs: pushLog(prev, 'delete', 'Admin Presets', `Removed "${name}" from ${listKey}.`),
        }));
        showToast(`Removed "${name}"`);
      },
    });
  };

  const handleAddCategory = (type: ItemType, name: string) => {
    const key = type === 'income' ? 'incomeCategories' : 'expenseCategories';
    if (appState[key].some((c) => c.toLowerCase() === name.toLowerCase())) {
      showToast(`"${name}" already exists!`);
      return;
    }
    setAppState((prev) => ({
      ...prev,
      [key]: [...prev[key], name],
      auditLogs: pushLog(prev, 'create', 'Admin Categories', `Added new ${type} section "${name}".`),
    }));
    showToast(`Added "${name}" to ${type === 'income' ? 'Money In' : 'Money Out'} sections!`);
  };

  const handleRemoveCategory = (type: ItemType, name: string) => {
    setConfirmDialog({
      title: `Remove "${name}" section?`,
      message: `This removes "${name}" from the dropdown list of ${type === 'income' ? 'Income' : 'Expense'} types. Existing line items remain safe.`,
      confirmLabel: 'Yes, Remove',
      tone: 'danger',
      onConfirm: () => {
        const key = type === 'income' ? 'incomeCategories' : 'expenseCategories';
        setAppState((prev) => ({
          ...prev,
          [key]: prev[key].filter((c) => c !== name),
          auditLogs: pushLog(prev, 'delete', 'Admin Categories', `Removed ${type} section "${name}".`),
        }));
        showToast(`Removed "${name}" section`);
      },
    });
  };

  const handleClearAuditLogs = () => {
    setConfirmDialog({
      title: 'Clear all audit logs?',
      message: 'This will empty the activity history in the Admin Panel.',
      confirmLabel: 'Yes, Clear Logs',
      tone: 'danger',
      onConfirm: () => {
        setAppState((prev) => ({
          ...prev,
          auditLogs: [createAuditEntry('clear', 'Audit Logs', 'Cleared previous audit log history.')],
        }));
        showToast('Cleared audit logs');
      },
    });
  };

  const handleResetEntireApp = () => {
    setConfirmDialog({
      title: 'Reset the entire app to defaults?',
      message:
        'This restores the default app name, logo, all 3 tournaments (including the ANDBC 2026 baseline), categories, and logs.',
      confirmLabel: 'Yes, Reset Everything',
      tone: 'danger',
      onConfirm: () => {
        setAppState(createInitialAppState());
        setSimulator(createDefaultSimulatorState());
        setActiveTab('overview');
        showToast('App reset to default settings!');
      },
    });
  };

  const handleExported = (format: string) => {
    setAppState((prev) => ({
      ...prev,
      auditLogs: pushLog(
        prev,
        'export',
        'Export',
        `Downloaded "${activeTournament.title}" as ${format}.`,
        prev.activeTournament
      ),
    }));
    showToast(`Downloaded ${format} report!`);
  };

  return (
    <div className="relative min-h-screen overflow-x-clip text-slate-900">
      {/* Liquid Glass Ambient Orbs (Green, Yellow, Pink, Blue) */}
      <div className="liquid-orb -top-24 -left-24 h-80 w-80 bg-emerald-300" />
      <div className="liquid-orb top-16 -right-24 h-96 w-96 bg-sky-300" />
      <div className="liquid-orb bottom-12 left-1/4 h-72 w-72 bg-yellow-200" />
      <div className="liquid-orb right-1/4 -bottom-24 h-80 w-80 bg-pink-300" />

      <div className="relative z-10">
        <Header
          appName={appState.appName}
          appSubtitle={appState.appSubtitle}
          logoType={appState.logoType}
          logoValue={appState.logoValue}
          budgetTitle={activeTournament.title}
          currency={appState.currency}
          eventDays={appState.eventDays}
          activeTournament={appState.activeTournament}
          activeTab={activeTab}
          unresolvedMismatches={summary.unresolvedMismatchCount}
          syncStatus={syncStatus}
          syncError={syncError}
          onSelectTournament={handleSelectTournament}
          onTabChange={setActiveTab}
          onOpenNewBudget={() => setNewBudgetOpen(true)}
          onOpenImport={() => setImportOpen(true)}
          onOpenReport={() => setReportOpen(true)}
        />

        <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:px-8">
          <KpiStrip summary={summary} currency={appState.currency} />

          {activeTab === 'overview' && (
            <OverviewTab
              summary={summary}
              currency={appState.currency}
              calculatedPrizePoolTotal={calculatedPrizePoolTotal}
              currentGiftsTotal={currentGiftsTotal}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'editor' && (
            <LineItemEditor
              tournamentType={appState.activeTournament}
              items={activeTournament.items}
              currency={appState.currency}
              incomeCategories={appState.incomeCategories}
              expenseCategories={appState.expenseCategories}
              presets={appState.presets}
              onUpdateItem={handleUpdateItem}
              onAddItem={handleAddItem}
              onDeleteItem={handleDeleteItem}
              onClearSection={handleClearSection}
              onClearAll={handleClearAllActive}
              onRecalculateAll={handleRecalculateAll}
            />
          )}

          {activeTab === 'prizes' && (
            <PrizePoolTab
              tournamentType={appState.activeTournament}
              settings={activeTournament.prizeSettings}
              currency={appState.currency}
              currentGiftsTotal={currentGiftsTotal}
              currentEntityFeesTotal={currentEntityFeesTotal}
              onChangeSettings={handleChangePrizeSettings}
              onSyncFromBudget={handleSyncEntriesFromBudget}
              onApplyToBudget={handleApplyPrizesToBudget}
            />
          )}

          {activeTab === 'simulator' && (
            <SimulatorTab
              baseItems={activeTournament.items}
              baselineSummary={summary}
              simulator={simulator}
              currency={appState.currency}
              onChangeSimulator={setSimulator}
              onResetSimulator={() => setSimulator(createDefaultSimulatorState())}
              onCommitScenario={handleCommitScenario}
            />
          )}

          {activeTab === 'admin' && (
            <AdminPanel
              state={appState}
              onSaveBranding={handleSaveBranding}
              onUpdateTournamentConfig={handleUpdateTournamentConfig}
              onOpenNewBudget={() => setNewBudgetOpen(true)}
              onAddCategory={handleAddCategory}
              onRemoveCategory={handleRemoveCategory}
              onAddPreset={handleAddPreset}
              onRemovePreset={handleRemovePreset}
              onClearActiveTournament={handleClearAllActive}
              onClearAuditLogs={handleClearAuditLogs}
              onResetEntireApp={handleResetEntireApp}
            />
          )}
        </main>

        <footer className="mt-8 border-t border-white/70 bg-white/45 py-4 text-center text-[11px] font-medium text-slate-600 backdrop-blur no-print">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-1 px-4 sm:flex-row sm:px-6 lg:px-8">
            <span>
              {appState.appName} • {TOURNAMENT_META[appState.activeTournament].label} • Auto-saved locally
            </span>
            <span>
              Last updated:{' '}
              {new Date(activeTournament.lastUpdated).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>
        </footer>
      </div>

      <NewBudgetModal
        open={newBudgetOpen}
        defaultTournament={appState.activeTournament}
        onClose={() => setNewBudgetOpen(false)}
        onCreate={handleCreateNewBudget}
      />

      <ImportModal
        open={importOpen}
        currency={appState.currency}
        onClose={() => setImportOpen(false)}
        onImport={handleImportCsv}
      />

      <ReportModal
        open={reportOpen}
        state={reportBudgetState}
        onClose={() => setReportOpen(false)}
        onExported={handleExported}
      />

      <ConfirmModal dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />

      {/* Friendly Toast Confirmation */}
      {toast && (
        <div className="fixed right-5 bottom-5 z-[80] flex items-center gap-2 rounded-2xl border border-white/80 bg-slate-900/90 px-4 py-3 text-xs font-bold text-white shadow-xl backdrop-blur-md">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
