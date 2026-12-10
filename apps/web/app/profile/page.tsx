import { GAME_LABELS } from '@booyah/shared';
import { Field } from '@/components/Field';
import { updateProfile } from '@/lib/auth/actions';
import { requireProfile } from '@/lib/auth/session';
import { param, type SearchParams } from '@/lib/params';

export default async function ProfilePage({ searchParams }: { searchParams: SearchParams }) {
  const profile = await requireProfile();
  const error = param(searchParams, 'error');
  const message = param(searchParams, 'message');

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="font-display text-3xl font-black uppercase">Your profile</h1>
      <p className="mt-2 text-muted">Keep your details accurate. Organizers use them to verify registrations. Fields marked required must be filled in.</p>

      {message && (
        <p role="status" className="mt-6 rounded-button border border-status-freeEntry/40 bg-status-freeEntry/10 px-4 py-3 text-sm">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-6 rounded-button border border-status-live/50 bg-status-live/10 px-4 py-3 text-sm">
          {error}
        </p>
      )}

      <form action={updateProfile} className="glass mt-8 space-y-5 p-6">
        <Field label="Full name (required)" name="fullName" defaultValue={profile.full_name} required />
        <Field label="Username (required)" name="username" defaultValue={profile.username} required />
        <Field
          label="Phone number (required)"
          name="phone"
          type="tel"
          inputMode="numeric"
          defaultValue={profile.phone ?? ''}
          required
          hint="10-digit Indian mobile number. Used for account security and tournament contact. Never shown publicly."
        />
        <Field label="State (optional)" name="state" defaultValue={profile.state ?? ''} />

        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Preferred game</span>
          <select
            name="preferredGame"
            defaultValue={profile.preferred_game}
            className="w-full rounded-button border border-border bg-background px-4 py-3 text-text focus:border-brand-orange focus:outline-none"
          >
            {Object.entries(GAME_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <Field label="Free Fire in-game name (optional)" name="ffIgn" defaultValue={profile.ff_ign ?? ''} />
        <Field
          label="Free Fire UID (required for tournaments)"
          name="ffUid"
          defaultValue={profile.ff_uid ?? ''}
          inputMode="numeric"
          hint="Digits only. Used to prevent duplicate registrations."
        />

        <button className="btn-primary w-full" type="submit">
          Save changes
        </button>
      </form>
    </main>
  );
}