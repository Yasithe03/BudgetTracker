import type { BudgetItem, BudgetState, ItemType } from '../types/budget';
import { auditLineItem, computeBudgetSummary } from './audit';
import { formatPercent } from './format';

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function cleanNumber(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/["LKR,\s%]/gi, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

export interface ParsedCsvResult {
  title?: string;
  items: BudgetItem[];
  warnings: string[];
}

/**
 * Supports both:
 * 1) Exported flat format: Type,Category,Code,Description,Units,Unit Price,Total,Remarks,...
 * 2) Original ANDBC/ATC draft spreadsheet layout
 */
export function parseBudgetCsv(csvText: string): ParsedCsvResult {
  const rawLines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);

  if (rawLines.length === 0) {
    return { items: [], warnings: ['CSV file is empty.'] };
  }

  const firstCols = parseCsvLine(rawLines[0]);
  const isFlatExport =
    firstCols[0]?.toLowerCase() === 'type' &&
    firstCols[1]?.toLowerCase() === 'category' &&
    firstCols[3]?.toLowerCase() === 'description';

  const items: BudgetItem[] = [];
  const warnings: string[] = [];

  if (isFlatExport) {
    for (let i = 1; i < rawLines.length; i++) {
      const cols = parseCsvLine(rawLines[i]);
      const rawType = (cols[0] ?? '').toLowerCase();
      if (rawType !== 'income' && rawType !== 'expense') continue;
      const category = cols[1] || 'Uncategorized';
      const code = cleanNumber(cols[2]) || items.length + 1;
      const description = cols[3] || '';
      if (!description) continue;
      const units = cleanNumber(cols[4]);
      const unitPrice = cleanNumber(cols[5]);
      const total = cleanNumber(cols[6]);
      const remarks = cols[7] ?? '';
      const manualOverride = cols[8]?.toLowerCase() === 'manual override';

      items.push({
        id: `csv-${rawType}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        type: rawType as ItemType,
        category,
        code,
        description,
        units,
        unitPrice,
        total,
        remarks,
        manualOverride,
      });
    }

    if (items.length === 0) {
      warnings.push('No valid Income or Expense rows found in CSV.');
    }
    return { items, warnings };
  }

  // Original ANDBC / ATC draft format
  let title = firstCols.find((c) => c.length > 0) || 'Imported Tournament Budget';
  let currentType: ItemType = 'income';
  let currentCategory = 'General';
  let rowSeq = 0;

  for (let i = 0; i < rawLines.length; i++) {
    const cols = parseCsvLine(rawLines[i]);
    const joined = cols.join(' ').toLowerCase();

    if (i === 0 && cols[1]) {
      title = cols[1].trim();
      continue;
    }
    if (joined.includes('project incomes')) {
      currentType = 'income';
      continue;
    }
    if (joined.includes('event expenses')) {
      currentType = 'expense';
      continue;
    }
    if (
      joined.includes('sub total') ||
      joined.includes('total incomes') ||
      joined.includes('profit/loss') ||
      joined.includes('profit margin') ||
      (cols[1]?.toLowerCase() === 'total' && !cols[3])
    ) {
      continue;
    }
    if (cols[1]?.toLowerCase() === 'description') {
      continue;
    }

    // Category header row: col[1] is numeric code, col[2] is category name
    if (cols[1] && /^\d+$/.test(cols[1]) && cols[2]) {
      currentCategory = cols[2].trim();
      continue;
    }

    // Line item row: col[2] is numeric code, col[3] is description
    if (cols[2] && /^\d+$/.test(cols[2]) && cols[3] && cols[3].trim().length > 0) {
      rowSeq += 1;
      const code = Number(cols[2]);
      const description = cols[3].trim();
      const units = cleanNumber(cols[4]);
      const unitPrice = cleanNumber(cols[5]);
      const total = cleanNumber(cols[6]);
      const remarks = (cols[7] ?? '').trim();

      items.push({
        id: `imp-${currentType}-${rowSeq}`,
        type: currentType,
        category: currentCategory,
        code,
        description,
        units,
        unitPrice,
        total,
        remarks,
      });
    }
  }

  if (items.length === 0) {
    warnings.push('Could not detect budget line items. Try using the exported CSV template.');
  }

  return { title, items, warnings };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportBudgetToCsv(state: BudgetState, includeAudit = true): string {
  const headers = [
    'Type',
    'Category',
    'Code',
    'Description',
    'Units',
    'Unit Price',
    'Total',
    'Remarks',
    ...(includeAudit ? ['Audit Status', 'Expected (Units × Price)', 'Variance'] : []),
  ];

  const rows = state.items.map((item) => {
    const audit = auditLineItem(item);
    const status = audit.isMismatch
      ? item.manualOverride
        ? 'Manual Override'
        : 'Formula Mismatch'
      : 'OK';
    return [
      item.type,
      item.category,
      item.code,
      item.description,
      item.units,
      item.unitPrice,
      item.total,
      item.remarks,
      ...(includeAudit ? [status, audit.expectedTotal.toFixed(2), audit.difference.toFixed(2)] : []),
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const summary = computeBudgetSummary(state.items);
  const footer = [
    '',
    `Summary,,,Total Income,,,${summary.totalIncome.toFixed(2)},${state.currency}`,
    `Summary,,,Total Expenses,,,${summary.totalExpenses.toFixed(2)},${state.currency}`,
    `Summary,,,Net Profit/Loss,,,${summary.netProfitLoss.toFixed(2)},${formatPercent(summary.profitMarginPct)} Margin`,
  ];

  return [headers.join(','), ...rows, ...footer].join('\n');
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/csv;charset=utf-8;') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
