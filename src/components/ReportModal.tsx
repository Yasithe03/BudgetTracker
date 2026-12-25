import React, { useState } from 'react';
import { Download, FileSpreadsheet, FileText, Printer, X } from 'lucide-react';
import type { BudgetState } from '../types/budget';
import { downloadTextFile, exportBudgetToCsv } from '../utils/csv';
import { downloadBudgetPdf } from '../utils/pdf';
import { generateHtmlReport } from '../utils/report';

interface ReportModalProps {
  open: boolean;
  state: BudgetState;
  onClose: () => void;
  onExported?: (format: string) => void;
}

export const ReportModal: React.FC<ReportModalProps> = ({ open, state, onClose, onExported }) => {
  const [includeAudit, setIncludeAudit] = useState(true);

  if (!open) return null;

  const safeSlug = state.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const handleDownloadPdf = () => {
    downloadBudgetPdf(state);
    onExported?.('PDF');
  };

  const handleDownloadHtml = () => {
    const html = generateHtmlReport(state);
    downloadTextFile(`${safeSlug || 'tournament-budget'}-report.html`, html, 'text/html;charset=utf-8;');
    onExported?.('HTML');
  };

  const handleDownloadCsv = () => {
    const csv = exportBudgetToCsv(state, includeAudit);
    downloadTextFile(`${safeSlug || 'tournament-budget'}.csv`, csv, 'text/csv;charset=utf-8;');
    onExported?.('CSV');
  };

  const handleDownloadJson = () => {
    const json = JSON.stringify(state, null, 2);
    downloadTextFile(`${safeSlug || 'tournament-budget'}.json`, json, 'application/json;charset=utf-8;');
    onExported?.('JSON');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-sm">
      <div className="glass-card w-full max-w-lg overflow-hidden rounded-3xl shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/80 px-6 py-4">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Download Final Budget</h2>
            <p className="text-xs text-slate-500">
              Save your complete budget as a PDF, Excel CSV, or backup file
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-white/80 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-6">
          {/* Primary PDF Download Button */}
          <button
            id="btn-download-pdf"
            onClick={handleDownloadPdf}
            className="glass-btn-pink flex w-full items-center justify-between rounded-2xl p-4 text-left transition hover:brightness-105"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/25 text-white">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold">Download Final Budget as PDF</div>
                <div className="text-xs text-white/90">
                  Instant ready-to-share PDF with Money In, Money Out, Profit/Loss &amp; Prize Pools.
                </div>
              </div>
            </div>
            <Download className="h-5 w-5 shrink-0" />
          </button>

          {/* CSV Export */}
          <div className="rounded-2xl border border-white/90 bg-white/75 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <FileSpreadsheet className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">CSV Spreadsheet Export</div>
                  <div className="text-xs text-slate-500">Opens in Excel or Google Sheets.</div>
                  <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={includeAudit}
                      onChange={(e) => setIncludeAudit(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    Include Math Check audit columns
                  </label>
                </div>
              </div>
              <button
                onClick={handleDownloadCsv}
                className="shrink-0 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-600"
              >
                Download CSV
              </button>
            </div>
          </div>

          {/* Secondary options */}
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={handleDownloadHtml}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/90 bg-white/75 px-2.5 py-2.5 text-[11px] font-bold text-slate-700 hover:bg-white"
            >
              <FileText className="h-3.5 w-3.5 text-sky-600" /> HTML
            </button>
            <button
              onClick={() => {
                onClose();
                setTimeout(() => window.print(), 150);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/90 bg-white/75 px-2.5 py-2.5 text-[11px] font-bold text-slate-700 hover:bg-white"
            >
              <Printer className="h-3.5 w-3.5 text-pink-500" /> Print
            </button>
            <button
              onClick={handleDownloadJson}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/90 bg-white/75 px-2.5 py-2.5 text-[11px] font-bold text-slate-700 hover:bg-white"
            >
              <Download className="h-3.5 w-3.5 text-amber-600" /> JSON
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
