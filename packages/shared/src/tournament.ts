import { z } from 'zod';
import type { TiebreakKey } from './scoring';

export const TOURNAMENT_STATUSES = [
  'draft',
  'published',
  'registration_open',
  'registration_closed',
  'live',
  'completed',
  'cancelled',
] as const;
export type TournamentStatus = (typeof TOURNAMENT_STATUSES)[number];

/** Allowed manual status changes. Organizers move a tournament forward one step at a time. */
const TRANSITIONS: Record<TournamentStatus, readonly TournamentStatus[]> = {
  draft: ['published', 'cancelled'],
  published: ['registration_open', 'cancelled'],
  registration_open: ['registration_closed', 'cancelled'],
  registration_closed: ['registration_open', 'live', 'cancelled'],
  live: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export function allowedNextStatuses(from: TournamentStatus): readonly TournamentStatus[] {
  return TRANSITIONS[from];
}

export function canTransition(from: TournamentStatus, to: TournamentStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

/** Players per registration for each mode. Solo entries are single players. */
export const ENTRANT_SIZE = { solo: 1, duo: 2, squad: 4 } as const;
export const TEAM_MAX_MEMBERS = 6;
export const DEFAULT_TIEBREAK: readonly TiebreakKey[] = ['total_points', 'wins', 'kills'];

const optionalText = (schema: z.ZodTypeAny) =>
  z.union([z.literal(''), schema]).optional().transform((v) => (v ? v : undefined));

const localDateTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, 'Enter a valid date and time.');

const placementList = z
  .string()
  .transform((s) =>
    s
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean)
      .map(Number),
  )
  .refine(
    (arr) => arr.length >= 1 && arr.length <= 50 && arr.every((n) => Number.isInteger(n) && n >= 0),
    'Placement points must be whole numbers separated by commas.',
  );

export const tournamentSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(120),
  description: optionalText(z.string().trim().max(2000)),
  bannerUrl: optionalText(z.string().trim().url('Enter a full banner link.').startsWith('https://', 'Banner must start with https://')),
  gameVersion: z.enum(['free_fire', 'free_fire_max']),
  gameMode: z.enum(['solo', 'duo', 'squad']),
  format: z.enum(['single_match', 'multi_round', 'league', 'knockout', 'custom']),
  mapName: optionalText(z.string().trim().max(40)),
  maxEntrants: z.coerce.number().int().min(2, 'At least 2 entrants.').max(500),
  minAge: z.coerce.number().int().min(0).max(99),
  registrationDeadline: localDateTime,
  startsAt: localDateTime,
  rulesMd: optionalText(z.string().max(10000)),
  placementPoints: placementList,
  killPoints: z.coerce.number().int().min(0).max(10),
});

export type TournamentInput = z.infer<typeof tournamentSchema>;
