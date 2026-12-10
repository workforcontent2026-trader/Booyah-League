/**
 * Tournament scoring engine.
 *
 * Total points = placement points + kill points.
 * Scores are calculated only from admin-entered or verified match data.
 * This module does not import results from the game.
 */

export const DEFAULT_PLACEMENT_POINTS: readonly number[] = [12, 9, 8, 7, 6, 5, 4, 3, 2, 1];
export const MAX_KILLS_PER_ENTRY = 99;

export type TiebreakKey = 'total_points' | 'wins' | 'kills' | 'best_placement';

export interface ScoringRules {
  /** Index 0 is 1st place. Placements beyond the array score 0. */
  placementPoints: readonly number[];
  killPoints: number;
  /** Applied in order. First criterion that differs decides the ranking. */
  tiebreak: readonly TiebreakKey[];
}

export const DEFAULT_SCORING_RULES: ScoringRules = {
  placementPoints: DEFAULT_PLACEMENT_POINTS,
  killPoints: 1,
  tiebreak: ['total_points', 'wins', 'kills'],
};

export interface MatchEntry {
  /** Registration ID for teams or entrants. */
  entrantId: string;
  placement: number;
  kills: number;
}

export interface ScoredEntry extends MatchEntry {
  placementPoints: number;
  killPoints: number;
  totalPoints: number;
}

export interface EntrantStanding {
  entrantId: string;
  matchesPlayed: number;
  wins: number;
  kills: number;
  placementPoints: number;
  totalPoints: number;
  bestPlacement: number | null;
  rank: number;
}

export class ScoringError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ScoringError';
  }
}

export function validateScoringRules(rules: ScoringRules): string[] {
  const errors: string[] = [];
  if (rules.placementPoints.length === 0 || rules.placementPoints.length > 50) {
    errors.push('Placement points must contain 1 to 50 values.');
  }
  if (rules.placementPoints.some((p) => !Number.isInteger(p) || p < 0)) {
    errors.push('Placement points must be whole numbers of 0 or more.');
  }
  if (!Number.isInteger(rules.killPoints) || rules.killPoints < 0) {
    errors.push('Kill points must be a whole number of 0 or more.');
  }
  if (rules.tiebreak.length === 0) {
    errors.push('At least one tie-breaking criterion is required.');
  }
  if (new Set(rules.tiebreak).size !== rules.tiebreak.length) {
    errors.push('Tie-breaking criteria must not repeat.');
  }
  return errors;
}

export function validateMatchEntries(entries: readonly MatchEntry[]): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const places = new Set<number>();

  if (entries.length === 0) errors.push('A match needs at least one entry.');

  for (const e of entries) {
    if (!e.entrantId) errors.push('Every entry needs an entrant.');
    if (ids.has(e.entrantId)) errors.push(`Entrant ${e.entrantId} appears more than once.`);
    ids.add(e.entrantId);

    if (!Number.isInteger(e.placement) || e.placement < 1 || e.placement > entries.length) {
      errors.push(`Placement must be between 1 and ${entries.length}.`);
    } else if (places.has(e.placement)) {
      errors.push(`Placement ${e.placement} is used more than once.`);
    }
    places.add(e.placement);

    if (!Number.isInteger(e.kills) || e.kills < 0 || e.kills > MAX_KILLS_PER_ENTRY) {
      errors.push(`Kills must be between 0 and ${MAX_KILLS_PER_ENTRY}.`);
    }
  }
  return errors;
}

export function placementPointsFor(placement: number, rules: ScoringRules = DEFAULT_SCORING_RULES): number {
  if (!Number.isInteger(placement) || placement < 1) return 0;
  return rules.placementPoints[placement - 1] ?? 0;
}

/** Validates a match and calculates points for each entry. Throws ScoringError when invalid. */
export function scoreMatch(
  entries: readonly MatchEntry[],
  rules: ScoringRules = DEFAULT_SCORING_RULES,
): ScoredEntry[] {
  const errors = [...validateScoringRules(rules), ...validateMatchEntries(entries)];
  if (errors.length > 0) throw new ScoringError(errors.join(' '));

  return entries.map((e) => {
    const placementPoints = placementPointsFor(e.placement, rules);
    const killPoints = e.kills * rules.killPoints;
    return { ...e, placementPoints, killPoints, totalPoints: placementPoints + killPoints };
  });
}

type Aggregate = Omit<EntrantStanding, 'rank'>;

function compareByTiebreak(a: Aggregate, b: Aggregate, keys: readonly TiebreakKey[]): number {
  for (const key of keys) {
    let diff = 0;
    switch (key) {
      case 'total_points':
        diff = b.totalPoints - a.totalPoints;
        break;
      case 'wins':
        diff = b.wins - a.wins;
        break;
      case 'kills':
        diff = b.kills - a.kills;
        break;
      case 'best_placement':
        // Lower placement number is better.
        diff = (a.bestPlacement ?? Number.MAX_SAFE_INTEGER) - (b.bestPlacement ?? Number.MAX_SAFE_INTEGER);
        break;
    }
    if (diff !== 0) return diff;
  }
  return 0;
}

/**
 * Aggregates scored matches into standings. Entrants with identical records share a rank
 * (competition ranking: 1, 1, 3). Output is sorted best-first.
 */
export function buildStandings(
  matches: readonly (readonly ScoredEntry[])[],
  rules: ScoringRules = DEFAULT_SCORING_RULES,
): EntrantStanding[] {
  const errors = validateScoringRules(rules);
  if (errors.length > 0) throw new ScoringError(errors.join(' '));

  const agg = new Map<string, Aggregate>();
  for (const match of matches) {
    for (const e of match) {
      let s = agg.get(e.entrantId);
      if (!s) {
        s = {
          entrantId: e.entrantId,
          matchesPlayed: 0,
          wins: 0,
          kills: 0,
          placementPoints: 0,
          totalPoints: 0,
          bestPlacement: null,
        };
        agg.set(e.entrantId, s);
      }
      s.matchesPlayed += 1;
      if (e.placement === 1) s.wins += 1;
      s.kills += e.kills;
      s.placementPoints += e.placementPoints;
      s.totalPoints += e.totalPoints;
      s.bestPlacement = s.bestPlacement === null ? e.placement : Math.min(s.bestPlacement, e.placement);
    }
  }

  const rows = [...agg.values()].sort(
    (a, b) => compareByTiebreak(a, b, rules.tiebreak) || a.entrantId.localeCompare(b.entrantId),
  );

  const result: EntrantStanding[] = [];
  let rank = 0;
  rows.forEach((row, index) => {
    const prev = rows[index - 1];
    if (!prev || compareByTiebreak(prev, row, rules.tiebreak) !== 0) rank = index + 1;
    result.push({ ...row, rank });
  });
  return result;
}
