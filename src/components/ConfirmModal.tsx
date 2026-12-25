import React from 'react';
import { AlertTriangle, CheckCircle2, Info, Trash2, X } from 'lucide-react';

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning' | 'success' | 'info';
  onConfirm: () => void;
}

interface ConfirmModalProps {
  dialog: ConfirmDialogOptions | null;
  onClose: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({ dialog, onClose }) => {
  if (!dialog) return null;

  const tone = dialog.tone ?? 'warning';

  const iconWrap =
    tone === 'danger'
      ? 'bg-pink-100 text-pink-600'
      : tone === 'success'
        ? 'bg-emerald-100 text-emerald-600'
        : tone === 'info'
          ? 'bg-sky-100 text-sky-600'
          : 'bg-amber-100 text-amber-600';

  const confirmBtn =
    tone === 'danger'
      ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white hover:brightness-105 shadow-md shadow-pink-200/70'
      : tone === 'success'
        ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white hover:brightness-105 shadow-md shadow-emerald-200/70'
        : tone === 'info'
          ? 'bg-gradient-to-r from-sky-500 to-blue-500 text-white hover:brightness-105 shadow-md shadow-sky-200/70'
          : 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-900 hover:brightness-105 shadow-md shadow-amber-200/70';

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-sm">
      <div className="glass-card w-full max-w-md overflow-hidden rounded-3xl shadow-2xl">
        <div className="flex items-start justify-between gap-3 p-5 pb-3">
          <div className="flex items-start gap-3">
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${iconWrap}`}>
              {tone === 'danger' ? (
                <Trash2 className="h-5 w-5" />
              ) : tone === 'success' ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : tone === 'info' ? (
                <Info className="h-5 w-5" />
              ) : (
                <AlertTriangle className="h-5 w-5" />
              )}
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">{dialog.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{dialog.message}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white/80 hover:text-slate-600"
            aria-label="Close confirmation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2.5 px-5 pt-2 pb-5">
          <button
            onClick={onClose}
            className="rounded-2xl border border-slate-200/90 bg-white/80 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-white"
          >
            {dialog.cancelLabel ?? 'Cancel'}
          </button>
          <button
            id="btn-confirm-dialog"
            onClick={() => {
              dialog.onConfirm();
              onClose();
            }}
            className={`rounded-2xl px-4 py-2 text-xs font-bold transition ${confirmBtn}`}
          >
            {dialog.confirmLabel ?? 'Yes, Continue'}
          </button>
        </div>
      </div>
    </div>
  );
};
