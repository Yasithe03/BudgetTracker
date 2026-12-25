import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { BudgetState } from '../types/budget';
import { auditLineItem, calculatePrizeCategory, computeBudgetSummary } from './audit';
import { formatCurrency, formatPercent } from './format';

export function downloadBudgetPdf(state: BudgetState): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const summary = computeBudgetSummary(state.items);
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner
  doc.setFillColor(16, 185, 129); // Emerald
  doc.rect(0, 0, pageWidth, 82, 'F');
  doc.setFillColor(14, 165, 233); // Sky accent bar
  doc.rect(0, 82, pageWidth, 6, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(state.appName || 'Tournament Budget Planner', 40, 36);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(`${state.title} — ${state.subtitle}`, 40, 56);
  doc.setFontSize(9);
  doc.text(
    `Generated: ${new Date().toLocaleString('en-US')}   |   Currency: ${state.currency}   |   ${state.eventDays} Days`,
    40,
    72
  );

  // Executive KPI Summary Table
  autoTable(doc, {
    startY: 106,
    head: [['Total Money In', 'Total Money Out', 'Net Profit / Loss', 'Profit Margin %', 'Total Entries']],
    body: [
      [
        formatCurrency(summary.totalIncome, state.currency, 0),
        formatCurrency(summary.totalExpenses, state.currency, 0),
        formatCurrency(summary.netProfitLoss, state.currency, 0),
        formatPercent(summary.profitMarginPct, 2),
        String(summary.totalEntries),
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [59, 130, 246], textColor: 255, fontSize: 9, halign: 'center' },
    bodyStyles: { fontSize: 10, fontStyle: 'bold', halign: 'center', textColor: [15, 23, 42] },
    margin: { left: 40, right: 40 },
  });

  let nextY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 160;

  const renderSection = (type: 'income' | 'expense', title: string, color: [number, number, number]) => {
    const filtered = state.items.filter((i) => i.type === type);
    if (filtered.length === 0) return;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(color[0], color[1], color[2]);
    if (nextY > 720) {
      doc.addPage();
      nextY = 48;
    }
    doc.text(title, 40, nextY + 24);

    const rows = filtered.map((item) => {
      const audit = auditLineItem(item);
      const status = audit.isMismatch
        ? item.manualOverride
          ? 'Override'
          : 'Check Math'
        : 'OK';
      return [
        item.category,
        item.description,
        item.units.toLocaleString(),
        item.unitPrice.toLocaleString('en-US', { minimumFractionDigits: 2 }),
        item.total.toLocaleString('en-US', { minimumFractionDigits: 2 }),
        status,
      ];
    });

    autoTable(doc, {
      startY: nextY + 32,
      head: [['Section', 'Item Name', 'Units', `Unit Price (${state.currency})`, `Total (${state.currency})`, 'Audit']],
      body: rows,
      theme: 'striped',
      headStyles: { fillColor: color, textColor: 255, fontSize: 8.5 },
      bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
      columnStyles: {
        2: { halign: 'right' },
        3: { halign: 'right' },
        4: { halign: 'right', fontStyle: 'bold' },
        5: { halign: 'center' },
      },
      margin: { left: 40, right: 40 },
    });

    nextY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? nextY + 80;
  };

  renderSection('income', 'Money In (Income)', [16, 185, 129]);
  renderSection('expense', 'Money Out (Expenses)', [236, 72, 153]);

  // Prize Pool Summary
  const prizeCalcs = state.prizeSettings.categories
    .map((c) => calculatePrizeCategory(c, state.prizeSettings))
    .filter((c) => c.entries > 0);

  if (prizeCalcs.length > 0) {
    if (nextY > 680) {
      doc.addPage();
      nextY = 48;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(14, 165, 233);
    doc.text(
      `Entry Profit Margin & Prize Pool (${state.prizeSettings.defaultProfitMarginPct}% Profit Reserved)`,
      40,
      nextY + 24
    );

    autoTable(doc, {
      startY: nextY + 32,
      head: [['Category', 'Entries', 'Fee', 'Revenue', 'Margin %', 'Profit Saved', 'Prize Pool']],
      body: prizeCalcs.map((c) => [
        c.categoryKey,
        String(c.entries),
        c.entryFee.toLocaleString(),
        c.totalRevenue.toLocaleString(),
        `${c.profitMarginPct}%`,
        Math.round(c.profitReserved).toLocaleString(),
        Math.round(c.prizePool).toLocaleString(),
      ]),
      theme: 'striped',
      headStyles: { fillColor: [14, 165, 233], textColor: 255, fontSize: 8.5 },
      bodyStyles: { fontSize: 8 },
      columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right' },
        3: { halign: 'right' },
        4: { halign: 'right' },
        5: { halign: 'right' },
        6: { halign: 'right', fontStyle: 'bold' },
      },
      margin: { left: 40, right: 40 },
    });
  }

  const slug = state.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  doc.save(`${slug || 'tournament-budget'}.pdf`);
}
