import Link from 'next/link';
import { AuthCard } from '@/components/AuthCard';
import { Field } from '@/components/Field';
import { updatePassword } from '@/lib/auth/actions';
import { getSessionProfile } from '@/lib/auth/session';
import { param, type SearchParams } from '@/lib/params';

export default async function ResetPasswordPage({ searchParams }: { searchParams: SearchParams }) {
  const { user } = await getSessionProfile();
  if (!user) {
    return (
      <AuthCard title="Link expired" subtitle="Open the reset link from your email, or request a new one.">
        <Link href="/forgot-password" className="btn-primary w-full">
          Request new link
        </Link>
      </AuthCard>
    );
  }
  return (
    <AuthCard title="Choose a new password" error={param(searchParams, 'error')}>
      <form action={updatePassword} className="space-y-4">
        <Field label="New password" name="password" type="password" autoComplete="new-password" required minLength={8} />
        <Field label="Confirm password" name="confirm" type="password" autoComplete="new-password" required />
        <button className="btn-primary w-full" type="submit">
          Save password
        </button>
      </form>
    </AuthCard>
  );
}
