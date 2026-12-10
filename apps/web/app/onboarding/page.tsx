import { redirect } from 'next/navigation';
import { AuthCard } from '@/components/AuthCard';
import { Field } from '@/components/Field';
import { completeOnboarding } from '@/lib/auth/actions';
import { getSessionProfile } from '@/lib/auth/session';
import { param, type SearchParams } from '@/lib/params';

export default async function OnboardingPage({ searchParams }: { searchParams: SearchParams }) {
  const { user, profile } = await getSessionProfile();
  if (!user) redirect('/login?next=/onboarding');
  if (profile) redirect('/dashboard');

  return (
    <AuthCard
      title="Complete your profile"
      subtitle="Welcome. Add a few details so other players and organizers can recognize you. Fields marked required must be filled in."
      error={param(searchParams, 'error')}
    >
      <form action={completeOnboarding} className="space-y-4">
        <Field label="Username (required)" name="username" required hint="3 to 20 letters, numbers or underscores" />
        <Field label="Full name (required)" name="fullName" required />
        <Field label="Date of birth (required)" name="dateOfBirth" type="date" required />
        <Field
          label="Phone number (required)"
          name="phone"
          type="tel"
          inputMode="numeric"
          required
          hint="10-digit Indian mobile number. Used for account security and tournament contact. Never shown publicly."
        />
        <Field label="State (optional)" name="state" />
        <button className="btn-primary w-full" type="submit">
          Save and continue
        </button>
      </form>
    </AuthCard>
  );
}