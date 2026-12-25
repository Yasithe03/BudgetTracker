import React, { useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Upload, X } from 'lucide-react';
import type { BudgetItem } from '../types/budget';
import { parseBudgetCsv } from '../utils/csv';
import { formatCurrency } from '../utils/format';
import { computeBudgetSummary } from '../utils/audit';

interface ImportModalProps {
  open: boolean;
  currency: string;
  onClose: () => void;
  onImport: (items: BudgetItem[], title?: string) => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({ open, currency, onClose, onImport }) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [parsedTitle, setParsedTitle] = useState<string | undefined>();
  const [parsedItems, setParsedItems] = useState<BudgetItem[] | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [fileName, setFileName] = useState<string>('');

  if (!open) return null;

  const handleFile = (file: File) => {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const result = parseBudgetCsv(text);
      setParsedTitle(result.title);
      setParsedItems(result.items);
      setWarnings(result.warnings);
    };
    reader.readAsText(file);
  };

  const previewSummary = parsedItems ? computeBudgetSummary(parsedItems) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Import Budget CSV</h2>
            <p className="text-xs text-slate-500">
              Supports the original ANDBC/ATC draft sheet and exported app CSVs
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div
            onClick={() => fileRef.current?.click()}
            className="cursor-pointer rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-8 text-center transition hover:border-teal-500 hover:bg-teal-50/40"
          >
            <Upload className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-slate-700">
              {fileName || 'Click to choose a .csv budget file'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Your existing data stays intact until you confirm import.
            </p>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
              }}
            />
          </div>

          {warnings.length > 0 && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>{warnings.join(' ')}</div>
            </div>
          )}

          {parsedItems && previewSummary && parsedItems.length > 0 && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs">
              <div className="flex items-center gap-2 font-bold text-emerald-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Ready to import {parsedItems.length} line items
                {parsedTitle ? ` — "${parsedTitle}"` : ''}
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 font-num">
                <div>
                  <div className="text-[10px] text-slate-500 uppercase">Income</div>
                  <div className="font-bold text-emerald-700">
                    {formatCurrency(previewSummary.totalIncome, currency, 0)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase">Expenses</div>
                  <div className="font-bold text-rose-700">
                    {formatCurrency(previewSummary.totalExpenses, currency, 0)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase">Net P/L</div>
                  <div className="font-bold text-slate-900">
                    {formatCurrency(previewSummary.netProfitLoss, currency, 0)}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-3.5">
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            disabled={!parsedItems || parsedItems.length === 0}
            onClick={() => {
              if (parsedItems && parsedItems.length > 0) {
                onImport(parsedItems, parsedTitle);
                setParsedItems(null);
                setFileName('');
                onClose();
              }
            }}
            className="rounded-lg bg-teal-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-45"
          >
            Confirm Import
          </button>
        </div>
      </div>
    </div>
  );
};
