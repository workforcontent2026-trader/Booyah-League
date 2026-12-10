import Link from 'next/link';
import { AuthCard } from '@/components/AuthCard';
import { Field } from '@/components/Field';
import { signIn, signInWithGoogle } from '@/lib/auth/actions';
import { param, type SearchParams } from '@/lib/params';

export default function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AuthCard
      title="Sign in"
      subtitle="Welcome back to BOOYAH LEAGUE."
      message={param(searchParams, 'message')}
      error={param(searchParams, 'error')}
    >
      <form action={signIn} className="space-y-4">
        <input type="hidden" name="next" value={param(searchParams, 'next') ?? '/dashboard'} />
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        <button className="btn-primary w-full" type="submit">
          Sign in
        </button>
      </form>
      <form action={signInWithGoogle} className="mt-4">
        <button className="btn-secondary w-full" type="submit">
          Continue with Google
        </button>
      </form>
      <div className="mt-6 flex justify-between text-sm text-muted">
        <Link href="/forgot-password" className="hover:text-text">
          Forgot password?
        </Link>
        <Link href="/register" className="hover:text-text">
          Create account
        </Link>
      </div>
    </AuthCard>
  );
}
