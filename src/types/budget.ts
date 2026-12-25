export type ItemType = 'income' | 'expense';

export type TournamentType = 'singles' | 'doubles' | 'team';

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
  /** null means use default group shares (U9/U11 or Other) */
  sharesOverride: PrizeShare[] | null;
}

export interface PrizePoolSettings {
  defaultEntryFee: number;
  /** Percentage of entry revenue reserved as profit (remaining goes to prize pool) */
  defaultProfitMarginPct: number;
  /** Prize distribution for Under 9 and Under 11 categories */
  defaultShares: PrizeShare[];
  /** Prize distribution for all other categories (Under 13+, Open, Over 30/40/50, Team) */
  otherShares: PrizeShare[];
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

export interface TournamentBudget {
  type: TournamentType;
  label: string;
  title: string;
  subtitle: string;
  items: BudgetItem[];
  prizeSettings: PrizePoolSettings;
  lastUpdated: string;
}

export type AuditActionType =
  | 'create'
  | 'update'
  | 'delete'
  | 'clear'
  | 'config'
  | 'import'
  | 'export'
  | 'sync';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: AuditActionType;
  section: string;
  tournament?: TournamentType;
  message: string;
}

export interface AdminPresets {
  sponsorshipTypes: string[];
  officialTypes: string[];
  venueTypes: string[];
  entityFeeTypes: string[];
  teamTypes: string[];
}

export interface AppState {
  appName: string;
  appSubtitle: string;
  logoType: 'emoji' | 'image';
  logoValue: string;
  currency: string;
  eventDays: number;
  activeTournament: TournamentType;
  incomeCategories: string[];
  expenseCategories: string[];
  presets: AdminPresets;
  tournaments: Record<TournamentType, TournamentBudget>;
  auditLogs: AuditLogEntry[];
}

/** Legacy shape used by CSV/Report helpers for a single tournament budget */
export interface BudgetState {
  appName?: string;
  logoType?: 'emoji' | 'image';
  logoValue?: string;
  tournamentType?: TournamentType;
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

export type ActiveTab = 'overview' | 'editor' | 'prizes' | 'simulator' | 'admin';
