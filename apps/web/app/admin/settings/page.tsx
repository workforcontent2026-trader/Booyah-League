import { DEFAULT_SCORING_RULES, FEATURE_FLAGS } from '@booyah/shared';
import { PageHeader, Section } from '@/components/ui';
import { requireAdmin } from '@/lib/auth/session';
import { supportEmail } from '@/lib/config';

const FLAG_LABELS: Record<string, string> = {
  paidTournaments: 'Paid entry',
  wallets: 'Wallets',
  withdrawals: 'Withdrawals',
};

export default async function AdminSettingsPage() {
  await requireAdmin();
  const configured = (value: string | undefined) => (value ? 'Set' : 'Not set');

  return (
    <main className="mx-auto max-w-4xl space-y-10 px-6 py-12">
      <PageHeader
        eyebrow="Configuration"
        title="Settings"
        description="Read-only status. Change values in the project's environment variables and feature flag file."
      />

      <Section title="Feature flags">
        <div className="glass divide-y divide-border">
          {Object.entries(FEATURE_FLAGS).map(([key, enabled]) => (
            <div key={key} className="flex items-center justify-between gap-4 p-5">
              <div>
                <p className="font-medium">{FLAG_LABELS[key] ?? key}</p>
                <p className="text-xs text-muted">{enabled ? 'Enabled' : 'Disabled until legal approval'}</p>
              </div>
              <span className={enabled ? 'text-status-freeEntry' : 'text-muted'}>{enabled ? 'On' : 'Off'}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Default scoring">
        <div className="glass space-y-2 p-6 text-sm text-muted">
          <p>Placement points: {DEFAULT_SCORING_RULES.placementPoints.join(', ')}</p>
          <p>Points per kill: {DEFAULT_SCORING_RULES.killPoints}</p>
          <p>Tiebreak order: {DEFAULT_SCORING_RULES.tiebreak.join(' → ')}</p>
          <p className="pt-2 text-xs">Each tournament can set its own scoring before it goes live.</p>
        </div>
      </Section>

      <Section title="Configuration status">
        <div className="glass divide-y divide-border text-sm">
          <div className="flex justify-between p-5"><span>Supabase URL</span><span>{configured(process.env.NEXT_PUBLIC_SUPABASE_URL)}</span></div>
          <div className="flex justify-between p-5"><span>Supabase publishable key</span><span>{configured(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)}</span></div>
          <div className="flex justify-between p-5"><span>Room credential key</span><span>{configured(process.env.ROOM_CREDENTIAL_KEY)}</span></div>
          <div className="flex justify-between p-5"><span>Support email</span><span>{supportEmail() ? 'Set' : 'Not set'}</span></div>
        </div>
      </Section>
    </main>
  );
}