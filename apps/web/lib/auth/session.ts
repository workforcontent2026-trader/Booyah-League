import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export type UserRole = 'player' | 'moderator' | 'admin' | 'super_admin';
export const STAFF_ROLES: readonly UserRole[] = ['moderator', 'admin', 'super_admin'];
export const ADMIN_ROLES: readonly UserRole[] = ['admin', 'super_admin'];

export interface ProfileRow {
  id: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
  phone: string | null;
  country: string;
  state: string | null;
  date_of_birth: string;
  preferred_game: 'free_fire' | 'free_fire_max';
  ff_ign: string | null;
  ff_uid: string | null;
  role: UserRole;
  account_status: 'active' | 'suspended' | 'banned';
  created_at: string;
}

export async function getSessionProfile() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { user: null, profile: null as ProfileRow | null };
  const { data } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  return { user, profile: (data as ProfileRow | null) ?? null };
}

/** Server-side gate. Row Level Security in the database is the real enforcement. */
export async function requireProfile(): Promise<ProfileRow> {
  const { user, profile } = await getSessionProfile();
  if (!user) redirect('/login?next=/dashboard');
  if (!profile) redirect('/onboarding');
  if (profile.account_status !== 'active') redirect('/account-restricted');
  return profile;
}

export async function requireStaff(): Promise<ProfileRow> {
  const profile = await requireProfile();
  if (!STAFF_ROLES.includes(profile.role)) redirect('/dashboard');
  return profile;
}

export async function requireAdmin(): Promise<ProfileRow> {
  const profile = await requireProfile();
  if (!ADMIN_ROLES.includes(profile.role)) redirect('/dashboard');
  return profile;
}
