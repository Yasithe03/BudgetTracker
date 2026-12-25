import React, { useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eraser,
  FilePlus2,
  History,
  Image as ImageIcon,
  ListChecks,
  Plus,
  RotateCcw,
  Save,
  Settings2,
  Tag,
  Trash2,
  Trophy,
  Upload,
} from 'lucide-react';
import type {
  AdminPresets,
  AppState,
  AuditActionType,
  ItemType,
  TournamentType,
} from '../types/budget';
import { LOGO_PRESETS, TOURNAMENT_META } from '../data/seedBudget';
import { NumberInput } from './NumberInput';

interface AdminPanelProps {
  state: AppState;
  onSaveBranding: (patch: {
    appName: string;
    appSubtitle: string;
    logoType: 'emoji' | 'image';
    logoValue: string;
    currency: string;
    eventDays: number;
  }) => void;
  onUpdateTournamentConfig: (
    type: TournamentType,
    patch: { title?: string; marginPct?: number; defaultFee?: number }
  ) => void;
  onOpenNewBudget: () => void;
  onAddCategory: (type: ItemType, name: string) => void;
  onRemoveCategory: (type: ItemType, name: string) => void;
  onAddPreset: (listKey: keyof AdminPresets, name: string) => void;
  onRemovePreset: (listKey: keyof AdminPresets, name: string) => void;
  onClearActiveTournament: () => void;
  onClearAuditLogs: () => void;
  onResetEntireApp: () => void;
}

const LOGS_PER_PAGE = 10;

const ACTION_BADGE: Record<AuditActionType, string> = {
  create: 'bg-emerald-100 text-emerald-800',
  update: 'bg-sky-100 text-sky-800',
  delete: 'bg-pink-100 text-pink-800',
  clear: 'bg-rose-100 text-rose-800',
  config: 'bg-amber-100 text-amber-900',
  import: 'bg-blue-100 text-blue-800',
  export: 'bg-teal-100 text-teal-800',
  sync: 'bg-yellow-100 text-yellow-900',
};

const PRESET_CONFIG: {
  key: keyof AdminPresets;
  title: string;
  emoji: string;
  placeholder: string;
  badgeClass: string;
  boxClass: string;
  btnClass: string;
}[] = [
  {
    key: 'sponsorshipTypes',
    title: 'Sponsorship Types',
    emoji: '🤝',
    placeholder: 'e.g., Title Sponsor, Media Partner',
    badgeClass: 'border-emerald-200 bg-white/90 text-slate-800',
    boxClass: 'border-emerald-200/80 bg-emerald-50/50',
    btnClass: 'bg-emerald-500 hover:bg-emerald-600 text-white',
  },
  {
    key: 'officialTypes',
    title: 'Tournament Officials Types',
    emoji: '🧑‍⚖️',
    placeholder: 'e.g., Chief Referee, Scorer',
    badgeClass: 'border-sky-200 bg-white/90 text-slate-800',
    boxClass: 'border-sky-200/80 bg-sky-50/50',
    btnClass: 'bg-sky-500 hover:bg-sky-600 text-white',
  },
  {
    key: 'venueTypes',
    title: 'Venue (Badminton Courts)',
    emoji: '🏟️',
    placeholder: 'e.g., Practice Court, VIP Hall',
    badgeClass: 'border-amber-200 bg-white/90 text-slate-800',
    boxClass: 'border-amber-200/80 bg-amber-50/50',
    btnClass: 'bg-amber-400 hover:bg-amber-500 text-slate-900',
  },
  {
    key: 'entityFeeTypes',
    title: 'Entity Fees (Categories)',
    emoji: '📋',
    placeholder: 'e.g., U21 Boys, Veterans Mixed',
    badgeClass: 'border-pink-200 bg-white/90 text-slate-800',
    boxClass: 'border-pink-200/80 bg-pink-50/50',
    btnClass: 'bg-pink-500 hover:bg-pink-600 text-white',
  },
  {
    key: 'teamTypes',
    title: 'Teams',
    emoji: '👥',
    placeholder: 'e.g., Corporate Team, Mixed Club Team',
    badgeClass: 'border-blue-200 bg-white/90 text-slate-800',
    boxClass: 'border-blue-200/80 bg-blue-50/50',
    btnClass: 'bg-blue-500 hover:bg-blue-600 text-white',
  },
];

export const AdminPanel: React.FC<AdminPanelProps> = ({
  state,
  onSaveBranding,
  onUpdateTournamentConfig,
  onOpenNewBudget,
  onAddCategory,
  onRemoveCategory,
  onAddPreset,
  onRemovePreset,
  onClearActiveTournament,
  onClearAuditLogs,
  onResetEntireApp,
}) => {
  const [appName, setAppName] = useState(state.appName);
  const [appSubtitle, setAppSubtitle] = useState(state.appSubtitle);
  const [logoType, setLogoType] = useState<'emoji' | 'image'>(state.logoType);
  const [logoValue, setLogoValue] = useState(state.logoValue);
  const [currency, setCurrency] = useState(state.currency);
  const [eventDays, setEventDays] = useState(state.eventDays);

  const [newIncomeCat, setNewIncomeCat] = useState('');
  const [newExpenseCat, setNewExpenseCat] = useState('');
  const [presetInputs, setPresetInputs] = useState<Record<keyof AdminPresets, string>>({
    sponsorshipTypes: '',
    officialTypes: '',
    venueTypes: '',
    entityFeeTypes: '',
    teamTypes: '',
  });
  const [logPage, setLogPage] = useState(1);

  const logoInputRef = useRef<HTMLInputElement>(null);

  const handleUploadLogo = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoType('image');
        setLogoValue(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const totalLogs = state.auditLogs.length;
  const totalPages = Math.max(1, Math.ceil(totalLogs / LOGS_PER_PAGE));
  const safePage = Math.min(logPage, totalPages);
  const visibleLogs = state.auditLogs.slice(
    (safePage - 1) * LOGS_PER_PAGE,
    safePage * LOGS_PER_PAGE
  );

  return (
    <div className="space-y-5">
      {/* Row 1: App Branding + Tournament Config */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Branding & Logo Config */}
        <div className="glass-card rounded-3xl p-5 lg:col-span-6">
          <div className="mb-4 flex items-center gap-2.5 border-b border-white/80 pb-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-emerald-400 text-white shadow-xs">
              <Settings2 className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">App Name, Logo &amp; Settings</h2>
              <p className="text-xs text-slate-500">Rename your app and pick or upload a logo</p>
            </div>
          </div>

          <div className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-[11px] font-bold text-slate-700">App Name</span>
                <input
                  id="input-admin-app-name"
                  type="text"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/90 bg-white/80 px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:border-sky-400 focus:bg-white"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-bold text-slate-700">Short Tagline</span>
                <input
                  type="text"
                  value={appSubtitle}
                  onChange={(e) => setAppSubtitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/90 bg-white/80 px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-sky-400 focus:bg-white"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-[11px] font-bold text-slate-700">Currency</span>
                <input
                  type="text"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                  className="mt-1 w-full rounded-xl border border-white/90 bg-white/80 px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:border-sky-400 focus:bg-white"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-bold text-slate-700">Tournament Days</span>
                <NumberInput
                  min={1}
                  max={30}
                  value={eventDays}
                  onValueChange={(val) => setEventDays(Math.max(1, val))}
                  className="font-num mt-1 w-full rounded-xl border border-white/90 bg-white/80 px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:border-sky-400 focus:bg-white"
                />
              </label>
            </div>

            {/* Logo Picker */}
            <div className="rounded-2xl border border-white/90 bg-white/55 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                  <ImageIcon className="h-3.5 w-3.5 text-pink-500" /> App Logo
                </span>
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-700 hover:bg-sky-100"
                >
                  <Upload className="h-3 w-3" /> Upload Image
                </button>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadLogo(f);
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl border border-white bg-gradient-to-br from-emerald-400 via-sky-400 to-pink-400 text-xl shadow-xs">
                  {logoType === 'image' && logoValue ? (
                    <img src={logoValue} alt="Preview" className="h-full w-full object-cover" />
                  ) : (
                    <span>{logoValue}</span>
                  )}
                </div>
                {LOGO_PRESETS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      setLogoType('emoji');
                      setLogoValue(emoji);
                    }}
                    className={`flex h-9 w-9 items-center justify-center rounded-xl border text-lg transition ${
                      logoType === 'emoji' && logoValue === emoji
                        ? 'border-sky-400 bg-white shadow-sm ring-2 ring-sky-200'
                        : 'border-white/80 bg-white/60 hover:bg-white'
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            <button
              id="btn-save-branding"
              onClick={() =>
                onSaveBranding({
                  appName: appName.trim() || 'Tournament Budget Planner',
                  appSubtitle: appSubtitle.trim(),
                  logoType,
                  logoValue,
                  currency: currency.trim() || 'LKR',
                  eventDays,
                })
              }
              className="glass-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition"
            >
              <Save className="h-4 w-4" /> Save App Name &amp; Logo
            </button>
          </div>
        </div>

        {/* Three Tournaments Config (includes Budget Names!) */}
        <div className="glass-card rounded-3xl p-5 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between border-b border-white/80 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 to-pink-400 text-slate-900 shadow-xs">
                <Trophy className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  Tournament Names &amp; Profit Margins
                </h2>
                <p className="text-xs text-slate-500">
                  Rename each budget and set its default profit % &amp; entry fee
                </p>
              </div>
            </div>
            <button
              onClick={onOpenNewBudget}
              className="glass-pill inline-flex items-center gap-1 rounded-2xl px-3 py-1.5 text-[11px] font-bold text-pink-700 hover:bg-white"
            >
              <FilePlus2 className="h-3.5 w-3.5" /> Create New
            </button>
          </div>

          <div className="space-y-3">
            {(['singles', 'doubles', 'team'] as TournamentType[]).map((t) => {
              const meta = TOURNAMENT_META[t];
              const tb = state.tournaments[t];
              return (
                <div
                  key={t}
                  className="rounded-2xl border border-white/90 bg-white/65 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{meta.emoji}</span>
                      <div>
                        <div className="text-xs font-extrabold text-slate-900">{meta.label}</div>
                        <div className="text-[10px] text-slate-500">
                          {tb.items.length} items • U9/11: 2/2/4 • Others: 1/1/2
                        </div>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                      {tb.prizeSettings.defaultProfitMarginPct}% Profit /{' '}
                      {100 - tb.prizeSettings.defaultProfitMarginPct}% Prize
                    </span>
                  </div>

                  <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <label className="text-[11px] font-semibold text-slate-700 sm:col-span-1">
                      Budget Name
                      <input
                        type="text"
                        value={tb.title}
                        onChange={(e) =>
                          onUpdateTournamentConfig(t, { title: e.target.value })
                        }
                        className="mt-1 w-full rounded-xl border border-white bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 outline-none focus:border-sky-400"
                      />
                    </label>
                    <label className="text-[11px] font-semibold text-slate-700">
                      Profit Margin %
                      <NumberInput
                        min={0}
                        max={100}
                        value={tb.prizeSettings.defaultProfitMarginPct}
                        onValueChange={(val) =>
                          onUpdateTournamentConfig(t, {
                            marginPct: Math.max(0, Math.min(100, val)),
                          })
                        }
                        className="font-num mt-1 w-full rounded-xl border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-bold text-blue-600 outline-none focus:border-emerald-400"
                      />
                    </label>
                    <label className="text-[11px] font-semibold text-slate-700">
                      Entry Fee ({state.currency})
                      <NumberInput
                        min={0}
                        value={tb.prizeSettings.defaultEntryFee}
                        onValueChange={(val) =>
                          onUpdateTournamentConfig(t, { defaultFee: Math.max(0, val) })
                        }
                        className="font-num mt-1 w-full rounded-xl border border-sky-200 bg-white px-2.5 py-1.5 text-xs font-bold text-blue-600 outline-none focus:border-sky-400"
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 2: 5 Configurable Dropdown Preset Lists (Sponsorships, Officials, Venue, Entity Fees, Teams) */}
      <div className="glass-card rounded-3xl p-5">
        <div className="mb-4 flex items-center gap-2.5 border-b border-white/80 pb-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-400 to-yellow-300 text-slate-900 shadow-xs">
            <ListChecks className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              Dropdown Item Types (Used when adding rows in Money In / Out)
            </h2>
            <p className="text-xs text-slate-500">
              Add or remove Sponsorship types, Tournament Officials, Venues, Entity Fee categories, and Teams
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {PRESET_CONFIG.map((cfg) => {
            const list = state.presets[cfg.key] ?? [];
            const val = presetInputs[cfg.key] ?? '';
            const handleAdd = () => {
              const trimmed = val.trim();
              if (!trimmed) return;
              onAddPreset(cfg.key, trimmed);
              setPresetInputs((prev) => ({ ...prev, [cfg.key]: '' }));
            };
            return (
              <div
                key={cfg.key}
                className={`rounded-2xl border p-4 ${cfg.boxClass} ${
                  cfg.key === 'entityFeeTypes' ? 'md:col-span-2' : ''
                }`}
              >
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-extrabold tracking-wider text-slate-800 uppercase">
                    {cfg.emoji} {cfg.title} ({list.length})
                  </h3>
                </div>
                <div className="mb-3 flex gap-2">
                  <input
                    type="text"
                    value={val}
                    onChange={(e) =>
                      setPresetInputs((prev) => ({ ...prev, [cfg.key]: e.target.value }))
                    }
                    onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                    placeholder={cfg.placeholder}
                    className="flex-1 rounded-xl border border-white bg-white/90 px-3 py-1.5 text-xs font-medium outline-none focus:border-sky-400"
                  />
                  <button
                    onClick={handleAdd}
                    className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition ${cfg.btnClass}`}
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
                <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto pr-1">
                  {list.map((name) => (
                    <span
                      key={name}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${cfg.badgeClass}`}
                    >
                      <span>{name}</span>
                      <button
                        onClick={() => onRemovePreset(cfg.key, name)}
                        title={`Remove ${name}`}
                        className="rounded-full p-0.5 text-slate-400 hover:bg-pink-100 hover:text-pink-600"
                      >
                        <Trash2 className="h-2.5 w-2.5" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Row 3: Add / Remove Income & Expense Sections */}
      <div className="glass-card rounded-3xl p-5">
        <div className="mb-4 flex items-center gap-2.5 border-b border-white/80 pb-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-yellow-300 text-slate-900 shadow-xs">
            <Tag className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              Manage Income &amp; Expense Sections
            </h2>
            <p className="text-xs text-slate-500">
              Add new top-level Money In or Money Out sections or remove ones you don&apos;t need
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4">
            <h3 className="mb-2 text-xs font-extrabold tracking-wider text-emerald-800 uppercase">
              💚 Money In (Income Sections)
            </h3>
            <div className="mb-3 flex gap-2">
              <input
                type="text"
                value={newIncomeCat}
                onChange={(e) => setNewIncomeCat(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newIncomeCat.trim()) {
                    onAddCategory('income', newIncomeCat.trim());
                    setNewIncomeCat('');
                  }
                }}
                placeholder="e.g., Food Stalls, Donations"
                className="flex-1 rounded-xl border border-white bg-white/90 px-3 py-1.5 text-xs font-medium outline-none focus:border-emerald-400"
              />
              <button
                onClick={() => {
                  if (newIncomeCat.trim()) {
                    onAddCategory('income', newIncomeCat.trim());
                    setNewIncomeCat('');
                  }
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-600"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {state.incomeCategories.map((cat) => (
                <span
                  key={cat}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white/90 px-3 py-1 text-xs font-semibold text-slate-800"
                >
                  <span>{cat}</span>
                  <button
                    onClick={() => onRemoveCategory('income', cat)}
                    title={`Remove ${cat}`}
                    className="rounded-full p-0.5 text-slate-400 hover:bg-pink-100 hover:text-pink-600"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-pink-200/80 bg-pink-50/50 p-4">
            <h3 className="mb-2 text-xs font-extrabold tracking-wider text-pink-800 uppercase">
              🩷 Money Out (Expense Sections)
            </h3>
            <div className="mb-3 flex gap-2">
              <input
                type="text"
                value={newExpenseCat}
                onChange={(e) => setNewExpenseCat(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newExpenseCat.trim()) {
                    onAddCategory('expense', newExpenseCat.trim());
                    setNewExpenseCat('');
                  }
                }}
                placeholder="e.g., First Aid, Photography"
                className="flex-1 rounded-xl border border-white bg-white/90 px-3 py-1.5 text-xs font-medium outline-none focus:border-pink-400"
              />
              <button
                onClick={() => {
                  if (newExpenseCat.trim()) {
                    onAddCategory('expense', newExpenseCat.trim());
                    setNewExpenseCat('');
                  }
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-pink-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-pink-600"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {state.expenseCategories.map((cat) => (
                <span
                  key={cat}
                  className="inline-flex items-center gap-1.5 rounded-full border border-pink-200 bg-white/90 px-3 py-1 text-xs font-semibold text-slate-800"
                >
                  <span>{cat}</span>
                  <button
                    onClick={() => onRemoveCategory('expense', cat)}
                    title={`Remove ${cat}`}
                    className="rounded-full p-0.5 text-slate-400 hover:bg-pink-100 hover:text-pink-600"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 4: Audit Logs with Pagination (Top 10 Visible) */}
      <div className="glass-card overflow-hidden rounded-3xl">
        <div className="flex flex-col gap-2 border-b border-white/80 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-400 to-pink-400 text-white shadow-xs">
              <History className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Audit Logs (History)
              </h2>
              <p className="text-xs text-slate-500">
                Shows the latest 10 actions per page • {totalLogs} total record{totalLogs !== 1 ? 's' : ''}
              </p>
            </div>
          </div>

          <button
            onClick={onClearAuditLogs}
            disabled={totalLogs === 0}
            className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-slate-200 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-white disabled:opacity-45"
          >
            <Eraser className="h-3.5 w-3.5 text-pink-500" /> Clear Logs
          </button>
        </div>

        {visibleLogs.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">No audit logs recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/80 bg-white/45 text-[10px] font-bold text-slate-500 uppercase">
                  <th className="w-40 px-4 py-2.5">Date &amp; Time</th>
                  <th className="w-24 px-3 py-2.5">Action</th>
                  <th className="w-28 px-3 py-2.5">Tournament</th>
                  <th className="w-32 px-3 py-2.5">Section</th>
                  <th className="px-4 py-2.5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/70">
                {visibleLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/55">
                    <td className="px-4 py-2.5 font-num text-[11px] text-slate-500">
                      {new Date(log.timestamp).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                          ACTION_BADGE[log.action]
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-700 capitalize">
                      {log.tournament ?? 'All'}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{log.section}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-800">{log.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-white/80 bg-white/40 px-5 py-3 text-xs">
          <span className="font-medium text-slate-600">
            Page <strong>{safePage}</strong> of <strong>{totalPages}</strong> (showing up to 10 per page)
          </span>
          <div className="flex items-center gap-2">
            <button
              id="btn-logs-prev"
              disabled={safePage <= 1}
              onClick={() => setLogPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-white/90 bg-white/85 px-3 py-1.5 font-bold text-slate-700 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <button
              id="btn-logs-next"
              disabled={safePage >= totalPages}
              onClick={() => setLogPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-white/90 bg-white/85 px-3 py-1.5 font-bold text-slate-700 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Row 5: Danger / Clear Data Zone */}
      <div className="glass-card flex flex-col gap-3 rounded-3xl border-pink-200/70 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-extrabold text-pink-800">Reset or Clear Data</h3>
          <p className="text-xs text-slate-600">
            Every clear or reset asks for your confirmation first so nothing is lost by accident.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onClearActiveTournament}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-pink-200 bg-pink-50 px-3.5 py-2 text-xs font-bold text-pink-700 transition hover:bg-pink-100"
          >
            <Eraser className="h-3.5 w-3.5" /> Clear Active Tournament
          </button>
          <button
            onClick={onResetEntireApp}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-rose-300 bg-rose-500 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-rose-600"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Entire App
          </button>
        </div>
      </div>
    </div>
  );
};
