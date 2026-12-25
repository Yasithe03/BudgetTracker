import React, { useState } from 'react';
import { Download, FileSpreadsheet, FileText, Printer, X } from 'lucide-react';
import type { BudgetState } from '../types/budget';
import { downloadTextFile, exportBudgetToCsv } from '../utils/csv';
import { generateHtmlReport } from '../utils/report';

interface ReportModalProps {
  open: boolean;
  state: BudgetState;
  onClose: () => void;
}

export const ReportModal: React.FC<ReportModalProps> = ({ open, state, onClose }) => {
  const [includeAudit, setIncludeAudit] = useState(true);

  if (!open) return null;

  const safeSlug = state.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const handleDownloadHtml = () => {
    const html = generateHtmlReport(state);
    downloadTextFile(`${safeSlug || 'tournament-budget'}-report.html`, html, 'text/html;charset=utf-8;');
  };

  const handleDownloadCsv = () => {
    const csv = exportBudgetToCsv(state, includeAudit);
    downloadTextFile(`${safeSlug || 'tournament-budget'}.csv`, csv, 'text/csv;charset=utf-8;');
  };

  const handleDownloadJson = () => {
    const json = JSON.stringify(state, null, 2);
    downloadTextFile(`${safeSlug || 'tournament-budget'}.json`, json, 'application/json;charset=utf-8;');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Download Budget Report</h2>
            <p className="text-xs text-slate-500">
              Export your live calculations, profit/loss, formula audits, and prize pool summary
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-5">
          {/* Executive HTML Report */}
          <button
            onClick={handleDownloadHtml}
            className="flex w-full items-center justify-between rounded-xl border border-teal-200 bg-teal-50/50 p-4 text-left transition hover:border-teal-400 hover:bg-teal-50"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white">
                <FileText className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">Executive HTML Report</div>
                <div className="text-xs text-slate-600">
                  Formatted standalone report with KPI summary, line items, and prize pool breakdown. Ready to print to PDF.
                </div>
              </div>
            </div>
            <Download className="h-4 w-4 shrink-0 text-teal-700" />
          </button>

          {/* CSV Export */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                  <FileSpreadsheet className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">CSV Spreadsheet Export</div>
                  <div className="text-xs text-slate-500">
                    Open in Excel or Google Sheets. Re-importable anytime.
                  </div>
                  <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={includeAudit}
                      onChange={(e) => setIncludeAudit(e.target.checked)}
                      className="rounded border-slate-300 text-teal-700 focus:ring-teal-500"
                    />
                    Include Formula Audit columns (Status, Expected, Variance)
                  </label>
                </div>
              </div>
              <button
                onClick={handleDownloadCsv}
                className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Download CSV
              </button>
            </div>
          </div>

          {/* Print / JSON Row */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => {
                onClose();
                setTimeout(() => window.print(), 150);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Printer className="h-3.5 w-3.5" /> Print Current View
            </button>
            <button
              onClick={handleDownloadJson}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5" /> Backup JSON
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
