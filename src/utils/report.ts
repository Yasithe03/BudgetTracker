import type { BudgetState } from '../types/budget';
import { auditLineItem, calculatePrizeCategory, computeBudgetSummary } from './audit';
import { formatCurrency, formatPercent } from './format';

export function generateHtmlReport(state: BudgetState): string {
  const summary = computeBudgetSummary(state.items);
  const generatedAt = new Date().toLocaleString('en-US', {
    dateStyle: 'long',
    timeStyle: 'short',
  });

  const prizeCalcs = state.prizeSettings.categories.map((cat) =>
    calculatePrizeCategory(cat, state.prizeSettings)
  );
  const totalEntryRevenue = prizeCalcs.reduce((acc, c) => acc + c.totalRevenue, 0);
  const totalProfitReserved = prizeCalcs.reduce((acc, c) => acc + c.profitReserved, 0);
  const totalPrizePool = prizeCalcs.reduce((acc, c) => acc + c.prizePool, 0);

  const renderSection = (type: 'income' | 'expense', heading: string) => {
    const filtered = state.items.filter((i) => i.type === type);
    const categories = Array.from(new Set(filtered.map((i) => i.category)));

    return `
      <section style="margin-top: 28px;">
        <h2 style="font-size: 16px; margin: 0 0 12px; color: #0f172a; border-bottom: 2px solid ${
          type === 'income' ? '#059669' : '#dc2626'
        }; padding-bottom: 6px;">${heading}</h2>
        ${categories
          .map((cat) => {
            const items = filtered.filter((i) => i.category === cat);
            const subTotal = items.reduce((s, i) => s + i.total, 0);
            return `
              <div style="margin-bottom: 18px; break-inside: avoid;">
                <div style="display:flex; justify-content:space-between; background:#f1f5f9; padding:6px 10px; font-weight:600; font-size:13px; border-radius:4px 4px 0 0;">
                  <span>${cat}</span>
                  <span style="font-family:monospace;">${formatCurrency(subTotal, state.currency)}</span>
                </div>
                <table style="width:100%; border-collapse:collapse; font-size:12px;">
                  <thead>
                    <tr style="border-bottom:1px solid #cbd5e1; color:#475569; text-align:left;">
                      <th style="padding:5px 8px; width:40px;">#</th>
                      <th style="padding:5px 8px;">Description</th>
                      <th style="padding:5px 8px; text-align:right; width:70px;">Units</th>
                      <th style="padding:5px 8px; text-align:right; width:110px;">Unit Price</th>
                      <th style="padding:5px 8px; text-align:right; width:120px;">Total</th>
                      <th style="padding:5px 8px;">Audit / Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${items
                      .map((item) => {
                        const audit = auditLineItem(item);
                        const auditTag = audit.isMismatch
                          ? item.manualOverride
                            ? '<span style="color:#b45309;font-weight:600;">[Override]</span> '
                            : '<span style="color:#dc2626;font-weight:600;">[Check Formula]</span> '
                          : '';
                        return `
                          <tr style="border-bottom:1px solid #e2e8f0;">
                            <td style="padding:5px 8px; color:#64748b;">${item.code}</td>
                            <td style="padding:5px 8px;">${item.description}</td>
                            <td style="padding:5px 8px; text-align:right; font-family:monospace;">${item.units.toLocaleString()}</td>
                            <td style="padding:5px 8px; text-align:right; font-family:monospace;">${item.unitPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                            <td style="padding:5px 8px; text-align:right; font-family:monospace; font-weight:600;">${item.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                            <td style="padding:5px 8px; color:#64748b; font-size:11px;">${auditTag}${item.remarks || ''}</td>
                          </tr>
                        `;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>
            `;
          })
          .join('')}
      </section>
    `;
  };

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${state.title} — Executive Budget Report</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color:#0f172a; background:#ffffff; margin:0; padding:32px; line-height:1.45; }
    .container { max-width: 1040px; margin: 0 auto; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 20px; }
    .kpi { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px; background: #f8fafc; }
    .kpi-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: #64748b; font-weight: 600; }
    .kpi-value { font-size: 18px; font-weight: 700; font-family: monospace; margin-top: 4px; }
    @media print { body { padding: 12px; } .no-print { display:none; } }
  </style>
</head>
<body>
  <div class="container">
    <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #0f766e; padding-bottom:16px;">
      <div>
        <div style="font-size:11px; font-weight:700; letter-spacing:0.08em; text-transform:uppercase; color:#0f766e;">Tournament Budget Report</div>
        <h1 style="margin:4px 0; font-size:24px; color:#0f172a;">${state.title}</h1>
        <div style="font-size:13px; color:#475569;">${state.subtitle}</div>
      </div>
      <div style="text-align:right; font-size:12px; color:#64748b;">
        <div>Generated: ${generatedAt}</div>
        <div>Currency: ${state.currency} • ${state.eventDays} Days</div>
        <button class="no-print" onclick="window.print()" style="margin-top:8px; background:#0f766e; color:#fff; border:none; padding:6px 12px; border-radius:6px; cursor:pointer; font-size:12px;">Print / Save as PDF</button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi">
        <div class="kpi-label">Total Income</div>
        <div class="kpi-value" style="color:#059669;">${formatCurrency(summary.totalIncome, state.currency)}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Total Expenses</div>
        <div class="kpi-value" style="color:#dc2626;">${formatCurrency(summary.totalExpenses, state.currency)}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Net Profit / Loss</div>
        <div class="kpi-value" style="color:${summary.netProfitLoss >= 0 ? '#059669' : '#dc2626'};">${formatCurrency(summary.netProfitLoss, state.currency)}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Profit Margin</div>
        <div class="kpi-value" style="color:${summary.profitMarginPct >= 0 ? '#059669' : '#dc2626'};">${formatPercent(summary.profitMarginPct)}</div>
      </div>
    </div>

    ${renderSection('income', 'Project Incomes')}
    ${renderSection('expense', 'Event Expenses')}

    <section style="margin-top: 32px; break-inside: avoid;">
      <h2 style="font-size:16px; margin:0 0 12px; color:#0f172a; border-bottom:2px solid #2563eb; padding-bottom:6px;">
        Entry Profit Margin & Prize Pool Summary (Default Profit Reserved: ${state.prizeSettings.defaultProfitMarginPct}%)
      </h2>
      <div class="kpi-grid" style="grid-template-columns: repeat(3, 1fr); margin-top: 0; margin-bottom: 14px;">
        <div class="kpi"><div class="kpi-label">Total Entry Revenue</div><div class="kpi-value">${formatCurrency(totalEntryRevenue, state.currency)}</div></div>
        <div class="kpi"><div class="kpi-label">Profit Reserved</div><div class="kpi-value" style="color:#059669;">${formatCurrency(totalProfitReserved, state.currency)}</div></div>
        <div class="kpi"><div class="kpi-label">Total Prize Pool</div><div class="kpi-value" style="color:#2563eb;">${formatCurrency(totalPrizePool, state.currency)}</div></div>
      </div>
      <table style="width:100%; border-collapse:collapse; font-size:12px;">
        <thead>
          <tr style="background:#f1f5f9; border-bottom:1px solid #cbd5e1; text-align:left;">
            <th style="padding:6px 8px;">Category</th>
            <th style="padding:6px 8px; text-align:right;">Entries</th>
            <th style="padding:6px 8px; text-align:right;">Fee (${state.currency})</th>
            <th style="padding:6px 8px; text-align:right;">Revenue</th>
            <th style="padding:6px 8px; text-align:right;">Margin %</th>
            <th style="padding:6px 8px; text-align:right;">Profit Reserved</th>
            <th style="padding:6px 8px; text-align:right;">Prize Pool</th>
          </tr>
        </thead>
        <tbody>
          ${prizeCalcs
            .filter((c) => c.entries > 0)
            .map(
              (c) => `
              <tr style="border-bottom:1px solid #e2e8f0;">
                <td style="padding:5px 8px;">${c.categoryKey}</td>
                <td style="padding:5px 8px; text-align:right; font-family:monospace;">${c.entries}</td>
                <td style="padding:5px 8px; text-align:right; font-family:monospace;">${c.entryFee.toLocaleString()}</td>
                <td style="padding:5px 8px; text-align:right; font-family:monospace;">${c.totalRevenue.toLocaleString()}</td>
                <td style="padding:5px 8px; text-align:right; font-family:monospace;">${c.profitMarginPct}%</td>
                <td style="padding:5px 8px; text-align:right; font-family:monospace; color:#059669;">${c.profitReserved.toLocaleString()}</td>
                <td style="padding:5px 8px; text-align:right; font-family:monospace; font-weight:600; color:#2563eb;">${c.prizePool.toLocaleString()}</td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </section>

    <footer style="margin-top: 28px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b; display:flex; justify-content:space-between;">
      <span>Tournament Budget Planner &amp; Simulator</span>
      <span>Formula Mismatches Flagged: ${summary.mismatchCount} (${summary.unresolvedMismatchCount} unresolved)</span>
    </footer>
  </div>
</body>
</html>`;
}
