import type {
  AuditResult,
  BudgetItem,
  BudgetSummary,
  PrizeCategoryConfig,
  PrizePoolSettings,
  SimulatorState,
} from '../types/budget';

export function auditLineItem(item: BudgetItem): AuditResult {
  const expectedTotal = Math.round(item.units * item.unitPrice * 100) / 100;
  const difference = Math.round((item.total - expectedTotal) * 100) / 100;
  return {
    isMismatch: Math.abs(difference) > 0.01,
    expectedTotal,
    difference,
  };
}

export function computeBudgetSummary(items: BudgetItem[]): BudgetSummary {
  const incomeMap = new Map<string, number>();
  const expenseMap = new Map<string, number>();

  let totalIncome = 0;
  let totalExpenses = 0;
  let totalEntries = 0;
  let mismatchCount = 0;
  let unresolvedMismatchCount = 0;

  for (const item of items) {
    const audit = auditLineItem(item);
    if (audit.isMismatch) {
      mismatchCount += 1;
      if (!item.manualOverride) unresolvedMismatchCount += 1;
    }

    if (item.type === 'income') {
      totalIncome += item.total;
      incomeMap.set(item.category, (incomeMap.get(item.category) ?? 0) + item.total);
      if (item.category === 'Entity Fees') {
        totalEntries += item.units;
      }
    } else {
      totalExpenses += item.total;
      expenseMap.set(item.category, (expenseMap.get(item.category) ?? 0) + item.total);
    }
  }

  const netProfitLoss = totalIncome - totalExpenses;
  const profitMarginPct = totalIncome > 0 ? (netProfitLoss / totalIncome) * 100 : 0;

  return {
    totalIncome,
    totalExpenses,
    netProfitLoss,
    profitMarginPct,
    breakEvenGap: netProfitLoss,
    totalEntries,
    mismatchCount,
    unresolvedMismatchCount,
    incomeByCategory: Array.from(incomeMap.entries()).map(([name, total]) => ({ name, total })),
    expenseByCategory: Array.from(expenseMap.entries()).map(([name, total]) => ({ name, total })),
  };
}

export interface SimulatedResult {
  items: BudgetItem[];
  summary: BudgetSummary;
  deltas: {
    goldSponsors: number;
    silverSponsors: number;
    bronzeSponsors: number;
    entryFees: number;
    merchandise: number;
    giftsReduction: number;
    officialsReduction: number;
    otherReduction: number;
  };
}

export function applySimulation(baseItems: BudgetItem[], sim: SimulatorState): SimulatedResult {
  const goldUnit = baseItems.find((i) => i.description === 'Gold Sponsor')?.unitPrice ?? 150000;
  const silverUnit = baseItems.find((i) => i.description === 'Silver Sponsor')?.unitPrice ?? 100000;
  const bronzeUnit = baseItems.find((i) => i.description === 'Bronze Sponsor')?.unitPrice ?? 75000;

  const deltas = {
    goldSponsors: sim.goldSponsorUnits * goldUnit,
    silverSponsors: sim.silverSponsorUnits * silverUnit,
    bronzeSponsors: sim.bronzeSponsorUnits * bronzeUnit,
    entryFees: 0,
    merchandise: 0,
    giftsReduction: 0,
    officialsReduction: 0,
    otherReduction: 0,
  };

  const simItems = baseItems.map((item) => {
    const next = { ...item };

    if (item.type === 'income' && item.category === 'Sponsorships') {
      if (item.description === 'Gold Sponsor' && sim.goldSponsorUnits > 0) {
        next.units = item.units + sim.goldSponsorUnits;
        next.total = item.total + deltas.goldSponsors;
      } else if (item.description === 'Silver Sponsor' && sim.silverSponsorUnits > 0) {
        next.units = item.units + sim.silverSponsorUnits;
        next.total = item.total + deltas.silverSponsors;
      } else if (item.description === 'Bronze Sponsor' && sim.bronzeSponsorUnits > 0) {
        next.units = item.units + sim.bronzeSponsorUnits;
        next.total = item.total + deltas.bronzeSponsors;
      }
    } else if (item.type === 'income' && item.category === 'Entity Fees') {
      const added = item.total * (sim.entryFeeGrowthPct / 100);
      next.total = Math.round(item.total + added);
      deltas.entryFees += next.total - item.total;
    } else if (item.type === 'income' && item.category === 'Merchandise') {
      const added = item.total * (sim.merchNetMarginDeltaPct / 100);
      next.total = Math.round(item.total + added);
      deltas.merchandise += next.total - item.total;
    } else if (item.type === 'expense' && item.category === 'Gifts & Others') {
      const saved = item.total * (sim.giftsReductionPct / 100);
      next.total = Math.round(Math.max(0, item.total - saved));
      deltas.giftsReduction += item.total - next.total;
    } else if (item.type === 'expense' && item.category === 'Tournament Officials') {
      const saved = item.total * (sim.officialsReductionPct / 100);
      next.total = Math.round(Math.max(0, item.total - saved));
      deltas.officialsReduction += item.total - next.total;
    } else if (item.type === 'expense' && item.category === 'Other Expenses') {
      const saved = item.total * (sim.otherExpensesReductionPct / 100);
      next.total = Math.round(Math.max(0, item.total - saved));
      deltas.otherReduction += item.total - next.total;
    }

    return next;
  });

  return {
    items: simItems,
    summary: computeBudgetSummary(simItems),
    deltas,
  };
}

export interface CalculatedPrizeCategory {
  categoryKey: string;
  entries: number;
  entryFee: number;
  isFeeOverridden: boolean;
  profitMarginPct: number;
  isMarginOverridden: boolean;
  totalRevenue: number;
  profitReserved: number;
  prizePool: number;
  shares: {
    id: string;
    label: string;
    sharePct: number;
    amount: number;
    note: string;
  }[];
  shareSumPct: number;
  isShareValid: boolean;
}

export function calculatePrizeCategory(
  cat: PrizeCategoryConfig,
  settings: PrizePoolSettings
): CalculatedPrizeCategory {
  const entryFee = cat.entryFeeOverride ?? settings.defaultEntryFee;
  const profitMarginPct = cat.profitMarginOverride ?? settings.defaultProfitMarginPct;
  const lower = cat.categoryKey.toLowerCase();
  const isU9Or11 =
    lower.includes('under 09') ||
    lower.includes('under 9') ||
    lower.includes('u09') ||
    lower.includes('u9') ||
    lower.includes('under 11') ||
    lower.includes('u11');
  const activeShares =
    cat.sharesOverride ?? (isU9Or11 ? settings.defaultShares : (settings.otherShares ?? settings.defaultShares));

  const totalRevenue = cat.entries * entryFee;
  const profitReserved = totalRevenue * (profitMarginPct / 100);
  const prizePool = totalRevenue - profitReserved;

  const shareSumPct = activeShares.reduce((acc, s) => acc + s.sharePct, 0);

  return {
    categoryKey: cat.categoryKey,
    entries: cat.entries,
    entryFee,
    isFeeOverridden: cat.entryFeeOverride !== null,
    profitMarginPct,
    isMarginOverridden: cat.profitMarginOverride !== null,
    totalRevenue,
    profitReserved,
    prizePool,
    shares: activeShares.map((s) => ({
      id: s.id,
      label: s.label,
      sharePct: s.sharePct,
      amount: prizePool * (s.sharePct / 100),
      note: s.note,
    })),
    shareSumPct,
    isShareValid: Math.abs(shareSumPct - 100) < 0.01,
  };
}

export interface WaterfallStep {
  name: string;
  value: number; // actual delta or total
  range: [number, number];
  isTotal?: boolean;
  isPositive?: boolean;
  deltaLabel: string;
}

export function buildBreakEvenWaterfall(
  baselineNet: number,
  deltas?: SimulatedResult['deltas']
): WaterfallStep[] {
  const steps: WaterfallStep[] = [];
  let running = baselineNet;

  steps.push({
    name: 'Baseline P/L',
    value: baselineNet,
    range: baselineNet < 0 ? [baselineNet, 0] : [0, baselineNet],
    isTotal: true,
    isPositive: baselineNet >= 0,
    deltaLabel: `${baselineNet >= 0 ? '+' : ''}${Math.round(baselineNet).toLocaleString()}`,
  });

  if (deltas) {
    const levers: { name: string; val: number }[] = [
      { name: 'Gold/Slv/Brz', val: deltas.goldSponsors + deltas.silverSponsors + deltas.bronzeSponsors },
      { name: 'Entry Growth', val: deltas.entryFees },
      { name: 'Merch Margin', val: deltas.merchandise },
      { name: 'Gifts Saved', val: deltas.giftsReduction },
      { name: 'Officials Saved', val: deltas.officialsReduction },
      { name: 'Other Saved', val: deltas.otherReduction },
    ];

    for (const lever of levers) {
      if (Math.abs(lever.val) < 1) continue;
      const next = running + lever.val;
      steps.push({
        name: lever.name,
        value: lever.val,
        range: [Math.min(running, next), Math.max(running, next)],
        isPositive: lever.val >= 0,
        deltaLabel: `${lever.val >= 0 ? '+' : ''}${Math.round(lever.val).toLocaleString()}`,
      });
      running = next;
    }
  } else if (baselineNet < 0) {
    const needed = Math.abs(baselineNet);
    steps.push({
      name: 'Needed to Break Even',
      value: needed,
      range: [baselineNet, 0],
      isPositive: true,
      deltaLabel: `+${Math.round(needed).toLocaleString()}`,
    });
    running = 0;
  }

  steps.push({
    name: deltas ? 'Projected P/L' : 'Break-Even Target',
    value: running,
    range: running < 0 ? [running, 0] : [0, running],
    isTotal: true,
    isPositive: running >= 0,
    deltaLabel: `${running >= 0 ? '+' : ''}${Math.round(running).toLocaleString()}`,
  });

  return steps;
}
