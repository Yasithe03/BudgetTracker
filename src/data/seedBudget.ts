import type {
  AdminPresets,
  AppState,
  AuditLogEntry,
  BudgetItem,
  PrizeShare,
  PrizePoolSettings,
  SimulatorState,
  TournamentBudget,
  TournamentType,
} from '../types/budget';

export const ALL_21_CATEGORIES = [
  'U09 Boys',
  'U09 Girls',
  'U11 Boys',
  'U11 Girls',
  'U13 Boys',
  'U13 Girls',
  'U15 Boys',
  'U15 Girls',
  'U17 Boys',
  'U17 Girls',
  'U19 Boys',
  'U19 Girls',
  'Open Mens',
  'Open Womens',
  'Open Mixed',
  'Over 30 Mens',
  'Over 30 Womens',
  'Over 40 Mens',
  'Over 40 Womens',
  'Over 50 Mens',
  'Over 50 Womens',
];

export const DEFAULT_ADMIN_PRESETS: AdminPresets = {
  sponsorshipTypes: [
    'Gold Sponsor',
    'Silver Sponsor',
    'Bronze Sponsor',
    'Banner Sponsor',
    'Certificate Sponsor',
    'Stall Sponsor',
    'Food Sponsor',
  ],
  officialTypes: [
    'Line Judges',
    'Umpires',
    'Compere boy',
    'Referee',
    'Table Operations & Technical support',
  ],
  venueTypes: [
    'Indoor Stadium',
    'Additional Court',
  ],
  entityFeeTypes: [...ALL_21_CATEGORIES],
  teamTypes: [
    'Junior Team (U15)',
    'School Team (U19)',
    'Open Club Team',
    'Veterans Team',
  ],
};

export const DEFAULT_INCOME_CATEGORIES = [
  'Sponsorships',
  'Entity Fees',
  'Merchandise',
];

export const DEFAULT_EXPENSE_CATEGORIES = [
  'Venue (Badminton Courts)',
  'Meals (Lunch & Tea)',
  'Refreshments',
  'Tournament Officials',
  'Transportation',
  'Shuttles',
  'Awards & Certificates',
  'Gifts & Others',
  'Other Expenses',
];

export const LOGO_PRESETS = ['🏸', '🏆', '🥇', '🎯', '🌟', '💎', '🎪', '🛡️'];

export const TOURNAMENT_META: Record<
  TournamentType,
  { label: string; shortLabel: string; emoji: string; description: string; defaultMargin: number; defaultFee: number }
> = {
  singles: {
    label: 'Singles Tournament',
    shortLabel: 'Singles',
    emoji: '🎯',
    description: '1 vs 1 individual player matches across age groups',
    defaultMargin: 50,
    defaultFee: 2000,
  },
  doubles: {
    label: 'Doubles Tournament',
    shortLabel: 'Doubles',
    emoji: '🏸',
    description: '2 vs 2 pairs tournament (includes ANDBC 2026 baseline)',
    defaultMargin: 50,
    defaultFee: 3500,
  },
  team: {
    label: 'Team Tournament',
    shortLabel: 'Team',
    emoji: '🏆',
    description: 'Club & school squad championships',
    defaultMargin: 45,
    defaultFee: 10000,
  },
};

export function createStandardPrizeShares(): PrizeShare[] {
  return [
    {
      id: 'champions',
      label: '2 Champions',
      countLabel: '1st Place (2 winners)',
      sharePct: 40,
      note: 'Share total prize allocation',
    },
    {
      id: 'runners-up',
      label: '2 Runners-up',
      countLabel: '2nd Place (2 runners-up)',
      sharePct: 30,
      note: 'Semi-final losers (Share total)',
    },
    {
      id: 'second-runners-up',
      label: '4 Second Runners-up',
      countLabel: '3rd Place (4 second runners-up)',
      sharePct: 30,
      note: 'Quarter-final losers (Share total)',
    },
  ];
}

export function createOtherCategoriesPrizeShares(): PrizeShare[] {
  return [
    {
      id: 'champions',
      label: '1 Champion',
      countLabel: '1st Place (1 winner)',
      sharePct: 40,
      note: 'Finals winner',
    },
    {
      id: 'runners-up',
      label: '1 Runner-up',
      countLabel: '2nd Place (1 runner-up)',
      sharePct: 30,
      note: 'Finals runner-up',
    },
    {
      id: 'second-runners-up',
      label: '2 Second Runners-up',
      countLabel: '3rd Place (2 second runners-up)',
      sharePct: 30,
      note: 'Semi-final losers (Share total)',
    },
  ];
}

export const SEED_ITEMS: BudgetItem[] = [
  // INCOME 1: Sponsorships (Sub Total: 172,000.00)
  { id: 'inc-spon-1', type: 'income', category: 'Sponsorships', code: 1, description: 'Gold Sponsor', units: 0, unitPrice: 150000, total: 60000, remarks: 'Sheet override: 60,000 committed' },
  { id: 'inc-spon-2', type: 'income', category: 'Sponsorships', code: 2, description: 'Silver Sponsor', units: 0, unitPrice: 100000, total: 0, remarks: '' },
  { id: 'inc-spon-3', type: 'income', category: 'Sponsorships', code: 3, description: 'Bronze Sponsor', units: 0, unitPrice: 75000, total: 0, remarks: '' },
  { id: 'inc-spon-4', type: 'income', category: 'Sponsorships', code: 4, description: 'Banner Sponsor', units: 2, unitPrice: 10000, total: 20000, remarks: '' },
  { id: 'inc-spon-5', type: 'income', category: 'Sponsorships', code: 5, description: 'Certificate Sponsor', units: 1, unitPrice: 30000, total: 15000, remarks: 'Half value received in draft' },
  { id: 'inc-spon-6', type: 'income', category: 'Sponsorships', code: 6, description: 'Stall Sponsor', units: 2, unitPrice: 20000, total: 40000, remarks: '' },
  { id: 'inc-spon-7', type: 'income', category: 'Sponsorships', code: 7, description: 'Food Sponsor', units: 1, unitPrice: 37000, total: 37000, remarks: '' },

  // INCOME 2: Entity Fees (Sub Total: 800,000.00 across 215 entries)
  { id: 'inc-ent-1', type: 'income', category: 'Entity Fees', code: 1, description: 'Under 09 Boys', units: 6, unitPrice: 3000, total: 18000, remarks: '' },
  { id: 'inc-ent-2', type: 'income', category: 'Entity Fees', code: 2, description: 'Under 09 Girls', units: 10, unitPrice: 3000, total: 30000, remarks: '' },
  { id: 'inc-ent-3', type: 'income', category: 'Entity Fees', code: 3, description: 'Under 11 Boys', units: 10, unitPrice: 3500, total: 35000, remarks: '' },
  { id: 'inc-ent-4', type: 'income', category: 'Entity Fees', code: 4, description: 'Under 11 Girls', units: 21, unitPrice: 3500, total: 73500, remarks: '' },
  { id: 'inc-ent-5', type: 'income', category: 'Entity Fees', code: 5, description: 'Under 13 Boys', units: 21, unitPrice: 3500, total: 73500, remarks: '' },
  { id: 'inc-ent-6', type: 'income', category: 'Entity Fees', code: 6, description: 'Under 13 Girls', units: 32, unitPrice: 3500, total: 112000, remarks: '' },
  { id: 'inc-ent-7', type: 'income', category: 'Entity Fees', code: 7, description: 'Under 15 Boys', units: 23, unitPrice: 3500, total: 80500, remarks: '' },
  { id: 'inc-ent-8', type: 'income', category: 'Entity Fees', code: 8, description: 'Under 15 Girls', units: 17, unitPrice: 3500, total: 59500, remarks: '' },
  { id: 'inc-ent-9', type: 'income', category: 'Entity Fees', code: 9, description: 'Under 17 Boys', units: 13, unitPrice: 3500, total: 45500, remarks: '' },
  { id: 'inc-ent-10', type: 'income', category: 'Entity Fees', code: 10, description: 'Under 17 Girls', units: 9, unitPrice: 3500, total: 31500, remarks: '' },
  { id: 'inc-ent-11', type: 'income', category: 'Entity Fees', code: 11, description: 'Under 19 Boys', units: 4, unitPrice: 3500, total: 14000, remarks: '' },
  { id: 'inc-ent-12', type: 'income', category: 'Entity Fees', code: 12, description: 'Under 19 Girls', units: 4, unitPrice: 3500, total: 14000, remarks: '' },
  { id: 'inc-ent-13', type: 'income', category: 'Entity Fees', code: 13, description: 'Open Mens', units: 11, unitPrice: 5000, total: 55000, remarks: '' },
  { id: 'inc-ent-14', type: 'income', category: 'Entity Fees', code: 14, description: 'Open Womens', units: 7, unitPrice: 5000, total: 35000, remarks: '' },
  { id: 'inc-ent-15', type: 'income', category: 'Entity Fees', code: 15, description: 'Mixed Doubles', units: 15, unitPrice: 5000, total: 75000, remarks: '' },
  { id: 'inc-ent-16', type: 'income', category: 'Entity Fees', code: 16, description: 'Over 30 Mens', units: 4, unitPrice: 4000, total: 16000, remarks: '' },
  { id: 'inc-ent-17', type: 'income', category: 'Entity Fees', code: 17, description: 'Over 30 Womens', units: 0, unitPrice: 4000, total: 0, remarks: '' },
  { id: 'inc-ent-18', type: 'income', category: 'Entity Fees', code: 18, description: 'Over 40 Mens', units: 4, unitPrice: 4000, total: 16000, remarks: '' },
  { id: 'inc-ent-19', type: 'income', category: 'Entity Fees', code: 19, description: 'Over 40 Womens', units: 0, unitPrice: 4000, total: 0, remarks: '' },
  { id: 'inc-ent-20', type: 'income', category: 'Entity Fees', code: 20, description: 'Over 50 Mens', units: 4, unitPrice: 4000, total: 16000, remarks: '' },
  { id: 'inc-ent-21', type: 'income', category: 'Entity Fees', code: 21, description: 'Over 50 Womens', units: 0, unitPrice: 4000, total: 0, remarks: '' },

  // INCOME 3: Merchandise (Sub Total: 306,120.00)
  { id: 'inc-mer-1', type: 'income', category: 'Merchandise', code: 1, description: 'KDBA T shirts', units: 150, unitPrice: 2000, total: 300000, remarks: '' },
  { id: 'inc-mer-2', type: 'income', category: 'Merchandise', code: 2, description: 'KDBA T shirts (Discount/Addon)', units: 34, unitPrice: 180, total: 6120, remarks: '' },
  { id: 'inc-mer-3', type: 'income', category: 'Merchandise', code: 3, description: 'KDBA T shirts - For OF', units: 0, unitPrice: 0, total: 0, remarks: '' },

  // EXPENSE 1: Venue (Sub Total: 88,520.00)
  { id: 'exp-ven-1', type: 'expense', category: 'Venue (Badminton Courts)', code: 1, description: 'Indoor Stadium', units: 3, unitPrice: 24000, total: 72000, remarks: '3 days' },
  { id: 'exp-ven-2', type: 'expense', category: 'Venue (Badminton Courts)', code: 2, description: 'Additional', units: 7, unitPrice: 2360, total: 16520, remarks: '' },

  // EXPENSE 2: Meals (Sub Total: 81,400.00)
  { id: 'exp-meal-1', type: 'expense', category: 'Meals (Lunch & Tea)', code: 1, description: 'Lunch - 03 days', units: 25, unitPrice: 500, total: 37000, remarks: '3-day total in draft (25×500×3=37,500)' },
  { id: 'exp-meal-2', type: 'expense', category: 'Meals (Lunch & Tea)', code: 2, description: 'Morning Tea Break - 03 days', units: 25, unitPrice: 300, total: 22200, remarks: '3-day total in draft (25×300×3=22,500)' },
  { id: 'exp-meal-3', type: 'expense', category: 'Meals (Lunch & Tea)', code: 3, description: 'Evening Tea Break - 03 days', units: 25, unitPrice: 300, total: 22200, remarks: '3-day total in draft (25×300×3=22,500)' },

  // EXPENSE 3: Refreshments (Sub Total: 4,000.00)
  { id: 'exp-ref-1', type: 'expense', category: 'Refreshments', code: 1, description: 'Water Bottles', units: 0, unitPrice: 180, total: 0, remarks: '' },
  { id: 'exp-ref-2', type: 'expense', category: 'Refreshments', code: 2, description: 'Cool Drinks', units: 0, unitPrice: 600, total: 0, remarks: '' },
  { id: 'exp-ref-3', type: 'expense', category: 'Refreshments', code: 3, description: 'Closing ceremony refreshments', units: 1, unitPrice: 4000, total: 4000, remarks: '' },

  // EXPENSE 4: Tournament Officials (Sub Total: 236,000.00)
  { id: 'exp-off-1', type: 'expense', category: 'Tournament Officials', code: 1, description: 'Line Judges', units: 12, unitPrice: 2500, total: 90000, remarks: 'Multiplied by 3 days (12×2,500×3)' },
  { id: 'exp-off-2', type: 'expense', category: 'Tournament Officials', code: 2, description: 'Umpires', units: 8, unitPrice: 4000, total: 96000, remarks: 'Multiplied by 3 days (8×4,000×3)' },
  { id: 'exp-off-3', type: 'expense', category: 'Tournament Officials', code: 3, description: 'Compere boy', units: 1, unitPrice: 2000, total: 2000, remarks: '' },
  { id: 'exp-off-4', type: 'expense', category: 'Tournament Officials', code: 4, description: 'Referee', units: 1, unitPrice: 6000, total: 18000, remarks: 'Multiplied by 3 days (1×6,000×3)' },
  { id: 'exp-off-5', type: 'expense', category: 'Tournament Officials', code: 5, description: 'Table Operations & Technical support', units: 2, unitPrice: 5000, total: 30000, remarks: 'Multiplied by 3 days (2×5,000×3)' },

  // EXPENSE 5: Transportation (Sub Total: 6,000.00)
  { id: 'exp-trn-1', type: 'expense', category: 'Transportation', code: 1, description: 'Transportation of Equipments - Lorry', units: 4, unitPrice: 1500, total: 6000, remarks: '' },
  { id: 'exp-trn-2', type: 'expense', category: 'Transportation', code: 2, description: 'Extra', units: 0, unitPrice: 1000, total: 0, remarks: '' },

  // EXPENSE 6: Shuttles (Sub Total: 104,000.00)
  { id: 'exp-shu-1', type: 'expense', category: 'Shuttles', code: 1, description: 'Marvis 600', units: 8, unitPrice: 4700, total: 37600, remarks: '' },
  { id: 'exp-shu-2', type: 'expense', category: 'Shuttles', code: 2, description: 'Lingmei 40', units: 8, unitPrice: 8300, total: 66400, remarks: '' },

  // EXPENSE 7: Awards & Certificates (Sub Total: 128,705.00)
  { id: 'exp-awd-1', type: 'expense', category: 'Awards & Certificates', code: 1, description: 'Champion Medal', units: 44, unitPrice: 300, total: 13200, remarks: '' },
  { id: 'exp-awd-2', type: 'expense', category: 'Awards & Certificates', code: 2, description: 'Runnerup Medal', units: 44, unitPrice: 300, total: 13200, remarks: '' },
  { id: 'exp-awd-3', type: 'expense', category: 'Awards & Certificates', code: 3, description: '2nd Runnerup Medal', units: 46, unitPrice: 300, total: 13800, remarks: '' },
  { id: 'exp-awd-4', type: 'expense', category: 'Awards & Certificates', code: 4, description: 'Certificates', units: 495, unitPrice: 90, total: 44505, remarks: 'Sheet value 44,505 (495×90=44,550)' },
  { id: 'exp-awd-5', type: 'expense', category: 'Awards & Certificates', code: 5, description: 'Teddy', units: 88, unitPrice: 500, total: 44000, remarks: '' },

  // EXPENSE 8: Gifts & Others (Sub Total: 519,000.00)
  { id: 'exp-gft-1', type: 'expense', category: 'Gifts & Others', code: 1, description: 'Under 09 Boys', units: 1, unitPrice: 24000, total: 24000, remarks: '' },
  { id: 'exp-gft-2', type: 'expense', category: 'Gifts & Others', code: 2, description: 'Under 09 Girls', units: 1, unitPrice: 24000, total: 24000, remarks: '' },
  { id: 'exp-gft-3', type: 'expense', category: 'Gifts & Others', code: 3, description: 'Under 11 Boys', units: 1, unitPrice: 24000, total: 24000, remarks: '' },
  { id: 'exp-gft-4', type: 'expense', category: 'Gifts & Others', code: 4, description: 'Under 11 Girls', units: 1, unitPrice: 24000, total: 24000, remarks: '' },
  { id: 'exp-gft-5', type: 'expense', category: 'Gifts & Others', code: 5, description: 'Under 13 Boys', units: 1, unitPrice: 24000, total: 24000, remarks: '' },
  { id: 'exp-gft-6', type: 'expense', category: 'Gifts & Others', code: 6, description: 'Under 13 Girls', units: 1, unitPrice: 24000, total: 24000, remarks: '' },
  { id: 'exp-gft-7', type: 'expense', category: 'Gifts & Others', code: 7, description: 'Under 15 Boys', units: 1, unitPrice: 24000, total: 24000, remarks: '' },
  { id: 'exp-gft-8', type: 'expense', category: 'Gifts & Others', code: 8, description: 'Under 15 Girls', units: 1, unitPrice: 24000, total: 24000, remarks: '' },
  { id: 'exp-gft-9', type: 'expense', category: 'Gifts & Others', code: 9, description: 'Under 17 Boys', units: 1, unitPrice: 24000, total: 24000, remarks: '' },
  { id: 'exp-gft-10', type: 'expense', category: 'Gifts & Others', code: 10, description: 'Under 17 Girls', units: 1, unitPrice: 24000, total: 24000, remarks: '' },
  { id: 'exp-gft-11', type: 'expense', category: 'Gifts & Others', code: 11, description: 'Under 19 Boys', units: 1, unitPrice: 24000, total: 24000, remarks: '' },
  { id: 'exp-gft-12', type: 'expense', category: 'Gifts & Others', code: 12, description: 'Under 19 Girls', units: 1, unitPrice: 24000, total: 24000, remarks: '' },
  { id: 'exp-gft-13', type: 'expense', category: 'Gifts & Others', code: 13, description: 'Open Mens', units: 1, unitPrice: 43000, total: 43000, remarks: '' },
  { id: 'exp-gft-14', type: 'expense', category: 'Gifts & Others', code: 14, description: 'Open Womens', units: 1, unitPrice: 43000, total: 43000, remarks: '' },
  { id: 'exp-gft-15', type: 'expense', category: 'Gifts & Others', code: 15, description: 'Mixed Doubles', units: 1, unitPrice: 43000, total: 43000, remarks: '' },
  { id: 'exp-gft-16', type: 'expense', category: 'Gifts & Others', code: 16, description: 'Over 30 Mens', units: 1, unitPrice: 34000, total: 34000, remarks: '' },
  { id: 'exp-gft-17', type: 'expense', category: 'Gifts & Others', code: 17, description: 'Over 30 Womens', units: 0, unitPrice: 34000, total: 0, remarks: '' },
  { id: 'exp-gft-18', type: 'expense', category: 'Gifts & Others', code: 18, description: 'Over 40 Mens', units: 1, unitPrice: 34000, total: 34000, remarks: '' },
  { id: 'exp-gft-19', type: 'expense', category: 'Gifts & Others', code: 19, description: 'Over 40 Womens', units: 0, unitPrice: 34000, total: 0, remarks: '' },
  { id: 'exp-gft-20', type: 'expense', category: 'Gifts & Others', code: 20, description: 'Over 50 Mens', units: 1, unitPrice: 34000, total: 34000, remarks: '' },
  { id: 'exp-gft-21', type: 'expense', category: 'Gifts & Others', code: 21, description: 'Over 50 Womens', units: 0, unitPrice: 34000, total: 0, remarks: '' },

  // EXPENSE 9: Other Expenses (Sub Total: 372,000.00)
  { id: 'exp-oth-1', type: 'expense', category: 'Other Expenses', code: 1, description: 'Mic stand & Podium', units: 1, unitPrice: 3000, total: 3000, remarks: '' },
  { id: 'exp-oth-2', type: 'expense', category: 'Other Expenses', code: 2, description: 'Stationary', units: 1, unitPrice: 3000, total: 3000, remarks: '' },
  { id: 'exp-oth-3', type: 'expense', category: 'Other Expenses', code: 3, description: 'Chairs & Table', units: 3, unitPrice: 7000, total: 21000, remarks: '' },
  { id: 'exp-oth-4', type: 'expense', category: 'Other Expenses', code: 4, description: 'Backdrop', units: 1, unitPrice: 25000, total: 25000, remarks: '' },
  { id: 'exp-oth-5', type: 'expense', category: 'Other Expenses', code: 5, description: 'Sounds', units: 3, unitPrice: 5333, total: 16000, remarks: 'Rounded up by 1 LKR in draft' },
  { id: 'exp-oth-6', type: 'expense', category: 'Other Expenses', code: 6, description: 'KDBA T-shirt', units: 200, unitPrice: 1420, total: 284000, remarks: 'Production cost for 200 shirts' },
  { id: 'exp-oth-7', type: 'expense', category: 'Other Expenses', code: 7, description: 'Activities', units: 1, unitPrice: 20000, total: 20000, remarks: '' },
];

export function isUnder9Or11(categoryKey: string): boolean {
  const lower = categoryKey.toLowerCase();
  return (
    lower.includes('under 09') ||
    lower.includes('under 9') ||
    lower.includes('u09') ||
    lower.includes('u9') ||
    lower.includes('under 11') ||
    lower.includes('u11')
  );
}

export function buildDefaultPrizeSettings(
  items: BudgetItem[] = SEED_ITEMS,
  defaultProfitMarginPct = 50,
  defaultEntryFee = 3500
): PrizePoolSettings {
  const entityItems = items.filter((i) => i.type === 'income' && i.category === 'Entity Fees');
  return {
    defaultEntryFee,
    defaultProfitMarginPct,
    defaultShares: createStandardPrizeShares(),
    otherShares: createOtherCategoriesPrizeShares(),
    categories: entityItems.map((item) => ({
      categoryKey: item.description,
      entries: item.units,
      entryFeeOverride: item.unitPrice,
      profitMarginOverride: null,
      sharesOverride: null,
    })),
  };
}

export function createStarterItemsForTournament(type: TournamentType): BudgetItem[] {
  const stamp = Date.now();
  if (type === 'singles') {
    const categories = [...ALL_21_CATEGORIES];
    return [
      { id: `sg-sp-1-${stamp}`, type: 'income', category: 'Sponsorships', code: 1, description: 'Gold Sponsor', units: 0, unitPrice: 100000, total: 0, remarks: '' },
      { id: `sg-sp-2-${stamp}`, type: 'income', category: 'Sponsorships', code: 2, description: 'Banner Sponsor', units: 0, unitPrice: 10000, total: 0, remarks: '' },
      ...categories.map((name, idx) => ({
        id: `sg-en-${idx + 1}-${stamp}`,
        type: 'income' as const,
        category: 'Entity Fees',
        code: idx + 1,
        description: name,
        units: 0,
        unitPrice: idx < 4 ? 1500 : idx < 12 ? 2000 : idx < 15 ? 3000 : 2500,
        total: 0,
        remarks: 'Per player entry',
      })),
      { id: `sg-vn-1-${stamp}`, type: 'expense', category: 'Venue (Badminton Courts)', code: 1, description: 'Indoor Stadium', units: 0, unitPrice: 20000, total: 0, remarks: '' },
      { id: `sg-of-1-${stamp}`, type: 'expense', category: 'Tournament Officials', code: 1, description: 'Umpires', units: 0, unitPrice: 4000, total: 0, remarks: '' },
      ...categories.map((name, idx) => ({
        id: `sg-gf-${idx + 1}-${stamp}`,
        type: 'expense' as const,
        category: 'Gifts & Others',
        code: idx + 1,
        description: name,
        units: 0,
        unitPrice: 0,
        total: 0,
        remarks: '',
      })),
    ];
  }

  if (type === 'team') {
    const categories = [...DEFAULT_ADMIN_PRESETS.teamTypes];
    return [
      { id: `tm-sp-1-${stamp}`, type: 'income', category: 'Sponsorships', code: 1, description: 'Gold Sponsor', units: 0, unitPrice: 200000, total: 0, remarks: '' },
      ...categories.map((name, idx) => ({
        id: `tm-en-${idx + 1}-${stamp}`,
        type: 'income' as const,
        category: 'Entity Fees',
        code: idx + 1,
        description: name,
        units: 0,
        unitPrice: idx < 2 ? 8000 : 12000,
        total: 0,
        remarks: 'Per team entry',
      })),
      { id: `tm-vn-1-${stamp}`, type: 'expense', category: 'Venue (Badminton Courts)', code: 1, description: 'Indoor Stadium', units: 0, unitPrice: 25000, total: 0, remarks: '' },
      { id: `tm-of-1-${stamp}`, type: 'expense', category: 'Tournament Officials', code: 1, description: 'Referee', units: 0, unitPrice: 5000, total: 0, remarks: '' },
      ...categories.map((name, idx) => ({
        id: `tm-gf-${idx + 1}-${stamp}`,
        type: 'expense' as const,
        category: 'Gifts & Others',
        code: idx + 1,
        description: name,
        units: 0,
        unitPrice: 0,
        total: 0,
        remarks: '',
      })),
    ];
  }

  // doubles starter (all 21 categories)
  return createStarterItemsForTournament('singles').map((i) => ({
    ...i,
    id: `db-${i.id}`,
    unitPrice: i.category === 'Entity Fees' ? 3500 : i.unitPrice,
    remarks: i.category === 'Entity Fees' ? 'Per pair entry' : i.remarks,
  }));
}

export function createBlankTournamentBudget(
  type: TournamentType,
  withStarterRows: boolean,
  customTitle?: string
): TournamentBudget {
  const meta = TOURNAMENT_META[type];
  const items = withStarterRows ? createStarterItemsForTournament(type) : [];
  return {
    type,
    label: meta.label,
    title: customTitle?.trim() || `${meta.shortLabel} Tournament Budget`,
    subtitle: withStarterRows ? 'Created from starter template' : 'Blank budget — start adding items',
    items,
    prizeSettings: buildDefaultPrizeSettings(items, meta.defaultMargin, meta.defaultFee),
    lastUpdated: new Date().toISOString(),
  };
}

export function createAuditEntry(
  action: AuditLogEntry['action'],
  section: string,
  message: string,
  tournament?: TournamentType
): AuditLogEntry {
  return {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    action,
    section,
    tournament,
    message,
  };
}

export function createInitialAppState(): AppState {
  const doublesItems = SEED_ITEMS.map((item) => ({ ...item }));
  return {
    appName: 'Tournament Budget Planner',
    appSubtitle: 'Plan Singles, Doubles & Team Budgets Easily',
    logoType: 'emoji',
    logoValue: '🏸',
    currency: 'LKR',
    eventDays: 3,
    activeTournament: 'doubles',
    incomeCategories: [...DEFAULT_INCOME_CATEGORIES],
    expenseCategories: [...DEFAULT_EXPENSE_CATEGORIES],
    presets: {
      sponsorshipTypes: [...DEFAULT_ADMIN_PRESETS.sponsorshipTypes],
      officialTypes: [...DEFAULT_ADMIN_PRESETS.officialTypes],
      venueTypes: [...DEFAULT_ADMIN_PRESETS.venueTypes],
      entityFeeTypes: [...DEFAULT_ADMIN_PRESETS.entityFeeTypes],
      teamTypes: [...DEFAULT_ADMIN_PRESETS.teamTypes],
    },
    tournaments: {
      singles: createBlankTournamentBudget('singles', true, 'Singles Tournament 2026'),
      doubles: {
        type: 'doubles',
        label: 'Doubles Tournament',
        title: 'Budget Draft - ATC 2026',
        subtitle: 'ANDBC 2026 Estimated Tournament Budget',
        items: doublesItems,
        prizeSettings: buildDefaultPrizeSettings(doublesItems, 50, 3500),
        lastUpdated: new Date().toISOString(),
      },
      team: createBlankTournamentBudget('team', true, 'Team Championship 2026'),
    },
    auditLogs: [
      createAuditEntry(
        'config',
        'System',
        'Initialized app with Singles, Doubles (ANDBC 2026 baseline), and Team tournaments.',
        'doubles'
      ),
    ],
  };
}

export function createDefaultSimulatorState(): SimulatorState {
  return {
    goldSponsorUnits: 0,
    silverSponsorUnits: 0,
    bronzeSponsorUnits: 0,
    entryFeeGrowthPct: 0,
    merchNetMarginDeltaPct: 0,
    giftsReductionPct: 0,
    officialsReductionPct: 0,
    otherExpensesReductionPct: 0,
  };
}
