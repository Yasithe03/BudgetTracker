import React, { useState } from 'react';
import {
  BarChart3,
  Calculator,
  Download,
  FileSpreadsheet,
  PencilLine,
  RotateCcw,
  SlidersHorizontal,
  Trophy,
  Upload,
  Check,
} from 'lucide-react';
import type { ActiveTab } from '../types/budget';

interface HeaderProps {
  title: string;
  subtitle: string;
  currency: string;
  eventDays: number;
  activeTab: ActiveTab;
  unresolvedMismatches: number;
  onTabChange: (tab: ActiveTab) => void;
  onUpdateMeta: (patch: { title?: string; subtitle?: string; currency?: string; eventDays?: number }) => void;
  onOpenImport: () => void;
  onOpenReport: () => void;
  onQuickExportCsv: () => void;
  onResetBaseline: () => void;
}

const TABS: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview & Charts', icon: BarChart3 },
  { id: 'editor', label: 'Line-Item Editor', icon: PencilLine },
  { id: 'prizes', label: 'Entry Margins & Prize Pool', icon: Trophy },
  { id: 'simulator', label: 'What-If Simulator', icon: SlidersHorizontal },
];

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  currency,
  eventDays,
  activeTab,
  unresolvedMismatches,
  onTabChange,
  onUpdateMeta,
  onOpenImport,
  onOpenReport,
  onQuickExportCsv,
  onResetBaseline,
}) => {
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(title);

  const commitTitle = () => {
    const trimmed = draftTitle.trim();
    if (trimmed) onUpdateMeta({ title: trimmed });
    setEditingTitle(false);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md no-print">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 py-3.5 md:flex-row md:items-center md:justify-between">
          {/* Brand & Editable Title */}
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
              <Calculator className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                  Tournament Budget Planner &amp; Simulator
                </h1>
                <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  {currency} • {eventDays} Days
                </span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                {editingTitle ? (
                  <span className="inline-flex items-center gap-1">
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && commitTitle()}
                      autoFocus
                      className="rounded border border-teal-400 bg-white px-2 py-0.5 text-xs font-medium text-slate-800 outline-none"
                    />
                    <button
                      onClick={commitTitle}
                      className="rounded bg-teal-700 p-0.5 text-white hover:bg-teal-800"
                      title="Save title"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ) : (
                  <button
                    onClick={() => {
                      setDraftTitle(title);
                      setEditingTitle(true);
                    }}
                    className="group inline-flex items-center gap-1 font-medium text-slate-700 hover:text-teal-700"
                    title="Click to rename budget draft"
                  >
                    <span>{title}</span>
                    <PencilLine className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
                  </button>
                )}
                <span className="hidden text-slate-300 sm:inline">|</span>
                <span className="truncate">{subtitle}</span>
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              id="btn-import-csv"
              onClick={onOpenImport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5 text-slate-500" />
              Import CSV
            </button>
            <button
              id="btn-export-csv"
              onClick={onQuickExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              Export CSV
            </button>
            <button
              id="btn-download-report"
              onClick={onOpenReport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800"
            >
              <Download className="h-3.5 w-3.5" />
              Download Report
            </button>
            <button
              id="btn-reset-baseline"
              onClick={onResetBaseline}
              title="Reset to baseline ANDBC 2026 dataset"
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="-mb-px flex gap-1 overflow-x-auto" aria-label="Main sections">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`tab-${tab.id}`}
                onClick={() => onTabChange(tab.id)}
                className={`relative inline-flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? 'border-teal-700 text-teal-800'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {tab.id === 'editor' && unresolvedMismatches > 0 && (
                  <span className="ml-0.5 inline-flex items-center rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                    {unresolvedMismatches}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
