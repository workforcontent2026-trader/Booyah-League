import Link from 'next/link';
import { AuthCard } from '@/components/AuthCard';
import { Field } from '@/components/Field';
import { signUp } from '@/lib/auth/actions';
import { param, type SearchParams } from '@/lib/params';

export default function RegisterPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AuthCard
      title="Create account"
      subtitle="Join BOOYAH LEAGUE. You will confirm your email before signing in."
      error={param(searchParams, 'error')}
    >
      <form action={signUp} className="space-y-4">
        <Field label="Username" name="username" autoComplete="username" required hint="3 to 20 letters, numbers or underscores" />
        <Field label="Full name" name="fullName" autoComplete="name" required />
        <Field label="Date of birth" name="dateOfBirth" type="date" required />
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters" />
        <button className="btn-primary w-full" type="submit">
          Create account
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Already registered?{' '}
        <Link href="/login" className="text-brand-orange hover:underline">
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
}
