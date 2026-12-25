import React, { useState } from 'react';
import {
  BarChart3,
  Check,
  Download,
  FilePlus2,
  PencilLine,
  Settings2,
  SlidersHorizontal,
  Trophy,
  Upload,
} from 'lucide-react';
import type { ActiveTab, TournamentType } from '../types/budget';
import { TOURNAMENT_META } from '../data/seedBudget';

interface HeaderProps {
  appName: string;
  appSubtitle: string;
  logoType: 'emoji' | 'image';
  logoValue: string;
  budgetTitle: string;
  currency: string;
  eventDays: number;
  activeTournament: TournamentType;
  activeTab: ActiveTab;
  unresolvedMismatches: number;
  onSelectTournament: (t: TournamentType) => void;
  onTabChange: (tab: ActiveTab) => void;
  onUpdateBudgetTitle: (title: string) => void;
  onOpenNewBudget: () => void;
  onOpenImport: () => void;
  onOpenReport: () => void;
}

const TABS: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Home & Charts', icon: BarChart3 },
  { id: 'editor', label: 'Money In / Out', icon: PencilLine },
  { id: 'prizes', label: 'Prizes & Margins', icon: Trophy },
  { id: 'simulator', label: 'Try What-If', icon: SlidersHorizontal },
  { id: 'admin', label: 'Admin Panel', icon: Settings2 },
];

const TOURNAMENT_ORDER: TournamentType[] = ['singles', 'doubles', 'team'];

export const Header: React.FC<HeaderProps> = ({
  appName,
  appSubtitle,
  logoType,
  logoValue,
  budgetTitle,
  currency,
  eventDays,
  activeTournament,
  activeTab,
  unresolvedMismatches,
  onSelectTournament,
  onTabChange,
  onUpdateBudgetTitle,
  onOpenNewBudget,
  onOpenImport,
  onOpenReport,
}) => {
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(budgetTitle);

  const commitTitle = () => {
    const trimmed = draftTitle.trim();
    if (trimmed && trimmed !== budgetTitle) {
      onUpdateBudgetTitle(trimmed);
    }
    setEditingTitle(false);
  };

  return (
    <header className="glass-header sticky top-0 z-30 no-print">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Row: Brand + Quick Actions */}
        <div className="flex flex-col gap-3 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/80 bg-gradient-to-br from-emerald-400 via-sky-400 to-pink-400 text-2xl shadow-md">
              {logoType === 'image' && logoValue ? (
                <img src={logoValue} alt="App logo" className="h-full w-full object-cover" />
              ) : (
                <span>{logoValue || '🏸'}</span>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                  {appName}
                </h1>
                <span className="glass-pill rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
                  {currency} • {eventDays} Days
                </span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                {editingTitle ? (
                  <span className="inline-flex items-center gap-1">
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && commitTitle()}
                      autoFocus
                      className="rounded-lg border border-sky-400 bg-white px-2 py-0.5 text-xs font-semibold text-slate-900 outline-none"
                    />
                    <button
                      onClick={commitTitle}
                      className="rounded-lg bg-emerald-500 p-1 text-white hover:bg-emerald-600"
                      title="Save budget name"
                    >
                      <Check className="h-3 w-3" />
                    </button>
                  </span>
                ) : (
                  <button
                    onClick={() => {
                      setDraftTitle(budgetTitle);
                      setEditingTitle(true);
                    }}
                    className="group inline-flex items-center gap-1 font-semibold text-slate-800 hover:text-sky-700"
                    title="Click to rename this budget"
                  >
                    <span>{budgetTitle}</span>
                    <PencilLine className="h-3 w-3 opacity-50 group-hover:opacity-100" />
                  </button>
                )}
                <span className="hidden text-slate-300 sm:inline">•</span>
                <span className="hidden truncate sm:inline">{appSubtitle}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              id="btn-new-budget"
              onClick={onOpenNewBudget}
              className="glass-pill inline-flex items-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-bold text-pink-700 transition hover:bg-white"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              New Budget
            </button>
            <button
              id="btn-import-csv"
              onClick={onOpenImport}
              className="glass-pill inline-flex items-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-white"
            >
              <Upload className="h-3.5 w-3.5 text-sky-600" />
              Import CSV
            </button>
            <button
              id="btn-download-report"
              onClick={onOpenReport}
              className="glass-btn-primary inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold transition"
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF / Export
            </button>
          </div>
        </div>

        {/* Second Row: 3-Tournament Switcher + Navigation Tabs */}
        <div className="flex flex-col gap-2.5 pb-2.5 lg:flex-row lg:items-center lg:justify-between">
          {/* Singles / Doubles / Team Switcher */}
          <div className="inline-flex w-fit items-center gap-1 rounded-2xl border border-white/85 bg-white/55 p-1 shadow-xs">
            {TOURNAMENT_ORDER.map((t) => {
              const meta = TOURNAMENT_META[t];
              const active = activeTournament === t;
              const activeStyle =
                t === 'singles'
                  ? 'bg-gradient-to-r from-amber-300 to-yellow-300 text-slate-900 shadow-xs'
                  : t === 'doubles'
                    ? 'bg-gradient-to-r from-emerald-400 to-sky-400 text-white shadow-xs'
                    : 'bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-xs';
              return (
                <button
                  key={t}
                  id={`switch-tournament-${t}`}
                  onClick={() => onSelectTournament(t)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                    active ? activeStyle : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
                  }`}
                >
                  <span>{meta.emoji}</span>
                  <span>{meta.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Simple Kid-Friendly Navigation Tabs */}
          <nav className="flex gap-1.5 overflow-x-auto pb-0.5" aria-label="Main sections">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`tab-${tab.id}`}
                  onClick={() => onTabChange(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold transition ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm ring-1 ring-sky-200/80'
                      : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${
                      active ? 'text-emerald-600' : 'text-slate-500'
                    }`}
                  />
                  <span>{tab.label}</span>
                  {tab.id === 'editor' && unresolvedMismatches > 0 && (
                    <span className="ml-0.5 inline-flex items-center rounded-full bg-amber-300 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-950">
                      {unresolvedMismatches}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
};
