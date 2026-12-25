import type {
  AdminPresets,
  AppState,
  BudgetItem,
  ItemType,
  TournamentBudget,
  TournamentType,
} from '../types/budget';

/**
 * Normalizes category names so "Under 09 Boys" and "U09 Boys" are treated as the same entry,
 * preventing duplicates when migrating older saved localStorage budgets.
 */
export function normalizePresetName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\bunder\s*0?(\d+)\b/g, (_, d: string) => `u${d.padStart(2, '0')}`)
    .replace(/\bu(\d)\b/g, (_, d: string) => `u0${d}`)
    .replace(/\s+/g, ' ');
}

function appendMissingRow(
  items: BudgetItem[],
  type: ItemType,
  category: string,
  description: string,
  defaultUnitPrice = 0,
  remarks = ''
): { items: BudgetItem[]; added: boolean } {
  const norm = normalizePresetName(description);
  const exists = items.some(
    (i) =>
      i.type === type &&
      i.category === category &&
      normalizePresetName(i.description) === norm
  );
  if (exists) return { items, added: false };

  const siblings = items.filter((i) => i.type === type && i.category === category);
  const nextCode = siblings.length > 0 ? Math.max(...siblings.map((s) => s.code)) + 1 : 1;
  const newItem: BudgetItem = {
    id: `sync-${type}-${category.replace(/\W+/g, '').slice(0, 6)}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    category,
    code: nextCode,
    description,
    units: 0,
    unitPrice: defaultUnitPrice,
    total: 0,
    remarks,
  };

  const lastIdx = items
    .map((i) => i.type === type && i.category === category)
    .lastIndexOf(true);
  const next = [...items];
  if (lastIdx >= 0) next.splice(lastIdx + 1, 0, newItem);
  else next.push(newItem);

  return { items: next, added: true };
}

function appendMissingPrizeCategory(
  tb: TournamentBudget,
  categoryKey: string,
  entryFeeOverride: number | null = null
): { tb: TournamentBudget; added: boolean } {
  const norm = normalizePresetName(categoryKey);
  const exists = tb.prizeSettings.categories.some(
    (c) => normalizePresetName(c.categoryKey) === norm
  );
  if (exists) return { tb, added: false };

  return {
    tb: {
      ...tb,
      prizeSettings: {
        ...tb.prizeSettings,
        categories: [
          ...tb.prizeSettings.categories,
          {
            categoryKey,
            entries: 0,
            entryFeeOverride,
            profitMarginOverride: null,
            sharesOverride: null,
          },
        ],
      },
    },
    added: true,
  };
}

/**
 * Propagates a single preset item (added from Admin Panel) into every relevant section
 * and prize matrix across the applicable tournaments.
 */
export function propagateSinglePreset(
  tournaments: Record<TournamentType, TournamentBudget>,
  listKey: keyof AdminPresets,
  name: string
): Record<TournamentType, TournamentBudget> {
  const next: Record<TournamentType, TournamentBudget> = {
    singles: { ...tournaments.singles },
    doubles: { ...tournaments.doubles },
    team: { ...tournaments.team },
  };

  if (listKey === 'entityFeeTypes') {
    for (const t of ['singles', 'doubles'] as const) {
      let tb = next[t];
      const fee = tb.prizeSettings.defaultEntryFee;
      const r1 = appendMissingRow(tb.items, 'income', 'Entity Fees', name, fee, t === 'singles' ? 'Per player entry' : 'Per pair entry');
      const r2 = appendMissingRow(r1.items, 'expense', 'Gifts & Others', name, 0, '');
      tb = { ...tb, items: r2.items };
      tb = appendMissingPrizeCategory(tb, name, fee).tb;
      next[t] = tb;
    }
  } else if (listKey === 'teamTypes') {
    let tb = next.team;
    const fee = tb.prizeSettings.defaultEntryFee;
    const r1 = appendMissingRow(tb.items, 'income', 'Entity Fees', name, fee, 'Per team entry');
    const r2 = appendMissingRow(r1.items, 'expense', 'Gifts & Others', name, 0, '');
    tb = { ...tb, items: r2.items };
    tb = appendMissingPrizeCategory(tb, name, fee).tb;
    next.team = tb;
  } else if (listKey === 'sponsorshipTypes') {
    for (const t of ['singles', 'doubles', 'team'] as const) {
      const r = appendMissingRow(next[t].items, 'income', 'Sponsorships', name, 0, '');
      next[t] = { ...next[t], items: r.items };
    }
  } else if (listKey === 'officialTypes') {
    for (const t of ['singles', 'doubles', 'team'] as const) {
      const r = appendMissingRow(next[t].items, 'expense', 'Tournament Officials', name, 0, '');
      next[t] = { ...next[t], items: r.items };
    }
  } else if (listKey === 'venueTypes') {
    for (const t of ['singles', 'doubles', 'team'] as const) {
      const r = appendMissingRow(next[t].items, 'expense', 'Venue (Badminton Courts)', name, 0, '');
      next[t] = { ...next[t], items: r.items };
    }
  }

  return next;
}

/**
 * Maps a budget section category name to its matching Admin Panel preset list key.
 */
export function getPresetKeyForCategory(
  category: string,
  tournamentType: TournamentType
): keyof AdminPresets | null {
  const lower = category.toLowerCase();
  if (lower.includes('sponsor')) return 'sponsorshipTypes';
  if (lower.includes('official')) return 'officialTypes';
  if (lower.includes('venue') || lower.includes('court')) return 'venueTypes';
  if (lower.includes('entity') || lower.includes('entry') || lower.includes('gift')) {
    return tournamentType === 'team' ? 'teamTypes' : 'entityFeeTypes';
  }
  if (lower.includes('team')) return 'teamTypes';
  return null;
}

/**
 * Absorbs any custom items already added inside Money In / Out sections back into
 * the corresponding Admin Panel preset list (so e.g. "Kandy Line" appears in Admin Panel).
 */
export function absorbItemsIntoPresets(state: AppState): AdminPresets {
  const next: AdminPresets = {
    sponsorshipTypes: [...state.presets.sponsorshipTypes],
    officialTypes: [...state.presets.officialTypes],
    venueTypes: [...state.presets.venueTypes],
    entityFeeTypes: [...state.presets.entityFeeTypes],
    teamTypes: [...state.presets.teamTypes],
  };

  for (const t of ['singles', 'doubles', 'team'] as const) {
    for (const item of state.tournaments[t].items) {
      const desc = item.description.trim();
      if (!desc || desc.toLowerCase() === 'new item') continue;
      const key = getPresetKeyForCategory(item.category, t);
      if (!key) continue;
      const norm = normalizePresetName(desc);
      const exists = next[key].some((p) => normalizePresetName(p) === norm);
      if (!exists) {
        next[key].push(desc);
      }
    }
  }

  return next;
}

/**
 * Ensures two-way sync between state.presets and all relevant sections & prize matrices
 * without overwriting or deleting any existing user numbers.
 */
export function syncAllPresetsIntoState(state: AppState): AppState {
  const presets = absorbItemsIntoPresets(state);
  let tournaments = state.tournaments;

  for (const name of presets.entityFeeTypes) {
    tournaments = propagateSinglePreset(tournaments, 'entityFeeTypes', name);
  }
  for (const name of presets.teamTypes) {
    tournaments = propagateSinglePreset(tournaments, 'teamTypes', name);
  }
  for (const name of presets.sponsorshipTypes) {
    tournaments = propagateSinglePreset(tournaments, 'sponsorshipTypes', name);
  }
  for (const name of presets.officialTypes) {
    tournaments = propagateSinglePreset(tournaments, 'officialTypes', name);
  }
  for (const name of presets.venueTypes) {
    tournaments = propagateSinglePreset(tournaments, 'venueTypes', name);
  }

  return {
    ...state,
    presets,
    tournaments,
  };
}
