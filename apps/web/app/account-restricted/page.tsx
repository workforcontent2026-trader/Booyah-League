import { AuthCard } from '@/components/AuthCard';
import { signOut } from '@/lib/auth/actions';
import { getSessionProfile } from '@/lib/auth/session';
import { redirect } from 'next/navigation';

export default async function AccountRestrictedPage() {
  const { user, profile } = await getSessionProfile();
  if (!user) redirect('/login');
  return (
    <AuthCard
      title="Account restricted"
      error={`This account is ${profile?.account_status ?? 'restricted'}. Contact support if you think this is a mistake.`}
    >
      <form action={signOut}>
        <button className="btn-secondary w-full" type="submit">
          Sign out
        </button>
      </form>
    </AuthCard>
  );
}
