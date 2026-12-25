export type ItemType = 'income' | 'expense';

export interface BudgetItem {
  id: string;
  type: ItemType;
  category: string;
  code: number;
  description: string;
  units: number;
  unitPrice: number;
  total: number;
  remarks: string;
  /** When true, user explicitly chose to keep manual total override despite mismatch with units * unitPrice */
  manualOverride?: boolean;
}

export interface PrizeShare {
  id: string;
  label: string;
  countLabel: string;
  sharePct: number; // e.g., 40, 30, 30
  note: string;
}

export interface PrizeCategoryConfig {
  /** Matches the Entity Fees item description (e.g., "Under 09 Boys") */
  categoryKey: string;
  entries: number;
  /** null means use global defaultEntryFee */
  entryFeeOverride: number | null;
  /** null means use global defaultProfitMarginPct */
  profitMarginOverride: number | null;
  /** null means use global shares */
  sharesOverride: PrizeShare[] | null;
}

export interface PrizePoolSettings {
  defaultEntryFee: number;
  /** Percentage of entry revenue reserved as profit (remaining goes to prize pool) */
  defaultProfitMarginPct: number;
  defaultShares: PrizeShare[];
  categories: PrizeCategoryConfig[];
}

export interface SimulatorState {
  goldSponsorUnits: number;
  silverSponsorUnits: number;
  bronzeSponsorUnits: number;
  entryFeeGrowthPct: number;
  merchNetMarginDeltaPct: number;
  giftsReductionPct: number;
  officialsReductionPct: number;
  otherExpensesReductionPct: number;
}

export interface BudgetState {
  title: string;
  subtitle: string;
  currency: string;
  eventDays: number;
  items: BudgetItem[];
  prizeSettings: PrizePoolSettings;
  lastUpdated: string;
}

export interface AuditResult {
  isMismatch: boolean;
  expectedTotal: number;
  difference: number;
}

export interface BudgetSummary {
  totalIncome: number;
  totalExpenses: number;
  netProfitLoss: number;
  profitMarginPct: number;
  breakEvenGap: number; // negative means deficit needed to reach 0; >= 0 means surplus above break-even
  totalEntries: number;
  mismatchCount: number;
  unresolvedMismatchCount: number;
  incomeByCategory: { name: string; total: number }[];
  expenseByCategory: { name: string; total: number }[];
}

export type ActiveTab = 'overview' | 'editor' | 'prizes' | 'simulator';
