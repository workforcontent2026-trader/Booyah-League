import Link from 'next/link';
import { AuthCard } from '@/components/AuthCard';
import { Field } from '@/components/Field';
import { requestPasswordReset } from '@/lib/auth/actions';
import { param, type SearchParams } from '@/lib/params';

export default function ForgotPasswordPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AuthCard
      title="Reset password"
      subtitle="Enter your email and we will send a reset link."
      message={param(searchParams, 'message')}
      error={param(searchParams, 'error')}
    >
      <form action={requestPasswordReset} className="space-y-4">
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <button className="btn-primary w-full" type="submit">
          Send reset link
        </button>
      </form>
      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="text-muted hover:text-text">
          Back to sign in
        </Link>
      </p>
    </AuthCard>
  );
}
