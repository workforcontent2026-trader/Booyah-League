# BOOYAH LEAGUE

PLAY. COMPETE. CONQUER.

Free Fire and Free Fire MAX esports tournament platform: tournaments, teams, scored match results,
and leaderboards.

## Guardrails
- Competitive esports only. No betting, wagering, prediction markets, random cash rewards, or
  player-versus-player stakes.
- Free tournaments need no payment.
- Paid entry, wallets, and withdrawals are behind feature flags that are OFF
  (`packages/shared/src/feature-flags.ts`) until qualified Indian legal counsel signs off.

## Structure
```
apps/web                 Website (Next.js, TypeScript, Tailwind, Supabase Auth)
packages/shared          Scoring engine, design tokens, labels, feature flags, validation schemas
supabase/migrations      0001 core schema and security, 0002 auth and profiles
supabase/seed.sql        Development-only sample data
docs/AUTH_SETUP.md       Browser-only setup for Supabase and Google sign-in
```

## Setup
Follow the browser-only guide in the chat, then `docs/AUTH_SETUP.md`.

## Status
- Phase 1: scaffold, scoring engine (tested), design system, core database schema.
- Phase 2: sign-up with email verification, login, Google sign-in, password reset, onboarding,
  profile editing, route protection, role-based admin gate.
- Phase 3: tournaments, admin management, teams, registration with duplicate-UID checks.
- Phase 4: match scheduling, scored results with audit trail, encrypted room credentials,
  disputes, notifications, standings, and leaderboards.
- Policy pages: Rules, Fair Play, Anti-Cheating, Privacy, Terms, Refunds, Prizes, Disputes,
  Player Safety, About, FAQ, Contact. All are drafts pending counsel review (see docs/LEGAL_REVIEW.md).
- Not built: payments, wallets, withdrawals (disabled by feature flag pending legal clearance).
- Next: Android app (Expo) in apps/mobile.
