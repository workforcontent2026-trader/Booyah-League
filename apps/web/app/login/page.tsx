import { AuthCard } from '@/components/AuthCard';
import { signInWithGoogle } from '@/lib/auth/actions';
import { param, type SearchParams } from '@/lib/params';

export default function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AuthCard
      title="Sign in"
      subtitle="Continue with your Google account to join tournaments, manage your team, and track your results."
      message={param(searchParams, 'message')}
      error={param(searchParams, 'error')}
    >
      <form action={signInWithGoogle} className="space-y-4">
        <button className="btn-primary w-full" type="submit">
          Continue with Google
        </button>
      </form>
      <p className="mt-6 text-center text-xs text-muted">
        By continuing, you agree to our{' '}
        <a href="/terms" className="text-brand-orange hover:underline">terms</a> and{' '}
        <a href="/privacy" className="text-brand-orange hover:underline">privacy policy</a>.
      </p>
    </AuthCard>
  );
}