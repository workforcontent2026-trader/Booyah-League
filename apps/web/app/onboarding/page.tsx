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
      subtitle="Your account is signed in, but BOOYAH LEAGUE needs a few details before you can compete."
      error={param(searchParams, 'error')}
    >
      <form action={completeOnboarding} className="space-y-4">
        <Field label="Username" name="username" required hint="3 to 20 letters, numbers or underscores" />
        <Field label="Full name" name="fullName" required />
        <Field label="Date of birth" name="dateOfBirth" type="date" required />
        <Field label="State (optional)" name="state" />
        <button className="btn-primary w-full" type="submit">
          Save and continue
        </button>
      </form>
    </AuthCard>
  );
}
