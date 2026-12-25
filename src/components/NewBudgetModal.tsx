import React, { useState } from 'react';
import { FilePlus2, Sparkles, X } from 'lucide-react';
import type { TournamentType } from '../types/budget';
import { TOURNAMENT_META } from '../data/seedBudget';

interface NewBudgetModalProps {
  open: boolean;
  defaultTournament: TournamentType;
  onClose: () => void;
  onCreate: (type: TournamentType, title: string, withStarterRows: boolean) => void;
}

const TYPES: TournamentType[] = ['singles', 'doubles', 'team'];

export const NewBudgetModal: React.FC<NewBudgetModalProps> = ({
  open,
  defaultTournament,
  onClose,
  onCreate,
}) => {
  const [selectedType, setSelectedType] = useState<TournamentType>(defaultTournament);
  const [title, setTitle] = useState(`${TOURNAMENT_META[defaultTournament].shortLabel} Budget 2026`);
  const [mode, setMode] = useState<'starter' | 'blank'>('starter');

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-sm">
      <div className="glass-card w-full max-w-lg overflow-hidden rounded-3xl shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/70 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-400 to-amber-300 text-white shadow-sm">
              <FilePlus2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Create Budget from Scratch</h2>
              <p className="text-xs text-slate-500">Pick a tournament type and start fresh!</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-white/80 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div>
            <label className="mb-2 block text-xs font-bold text-slate-700">
              1. Which tournament is this for?
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {TYPES.map((t) => {
                const meta = TOURNAMENT_META[t];
                const active = selectedType === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setSelectedType(t);
                      setTitle(`${meta.shortLabel} Tournament Budget`);
                    }}
                    className={`rounded-2xl border p-3 text-center transition ${
                      active
                        ? 'border-sky-400 bg-white shadow-sm ring-2 ring-sky-200/80'
                        : 'border-white/80 bg-white/55 hover:bg-white/80'
                    }`}
                  >
                    <div className="text-2xl">{meta.emoji}</div>
                    <div className="mt-1 text-xs font-bold text-slate-900">{meta.shortLabel}</div>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                      Default {meta.defaultMargin}% profit
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              2. Name your budget
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., School Badminton Championship 2026"
              className="w-full rounded-2xl border border-white/90 bg-white/80 px-4 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-sky-400 focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold text-slate-700">
              3. How would you like to start?
            </label>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMode('starter')}
                className={`rounded-2xl border p-3.5 text-left transition ${
                  mode === 'starter'
                    ? 'border-emerald-400 bg-emerald-50/80 ring-2 ring-emerald-200/70'
                    : 'border-white/80 bg-white/55 hover:bg-white/80'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                  <Sparkles className="h-3.5 w-3.5" /> Ready-Made Starter
                </div>
                <p className="mt-1 text-[11px] text-slate-600">
                  Adds sample age groups &amp; common items with 0 values so it&apos;s super easy to fill in.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('blank')}
                className={`rounded-2xl border p-3.5 text-left transition ${
                  mode === 'blank'
                    ? 'border-pink-400 bg-pink-50/80 ring-2 ring-pink-200/70'
                    : 'border-white/80 bg-white/55 hover:bg-white/80'
                }`}
              >
                <div className="text-xs font-bold text-pink-800">Totally Blank Sheet</div>
                <p className="mt-1 text-[11px] text-slate-600">
                  Starts with 0 rows. Add your own Money In &amp; Money Out items one by one.
                </p>
              </button>
            </div>
          </div>

          <p className="rounded-xl bg-amber-100/70 px-3 py-2 text-[11px] text-amber-900">
            Heads up: Creating a new budget will replace the current draft for{' '}
            <strong>{TOURNAMENT_META[selectedType].label}</strong>. Your other two tournaments stay safe!
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-white/70 px-6 py-4">
          <button
            onClick={onClose}
            className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-white"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onCreate(selectedType, title.trim() || `${TOURNAMENT_META[selectedType].shortLabel} Budget`, mode === 'starter');
              onClose();
            }}
            className="glass-btn-primary rounded-2xl px-5 py-2 text-xs font-bold transition"
          >
            Create Budget
          </button>
        </div>
      </div>
    </div>
  );
};
