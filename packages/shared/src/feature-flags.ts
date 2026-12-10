/**
 * Feature flags. Money features stay OFF until qualified Indian legal counsel
 * confirms the required approvals. Do not flip these without that sign-off.
 */
export const FEATURE_FLAGS = {
  /** Free tournaments are always available and are not gated by this file. */
  paidTournaments: false,
  /** Cash wallet with stored balances. Off. */
  wallets: false,
  /** Cash withdrawals. Off. */
  withdrawals: false,
} as const;

export type FeatureFlag = keyof typeof FEATURE_FLAGS;

export function isEnabled(flag: FeatureFlag): boolean {
  return FEATURE_FLAGS[flag];
}
