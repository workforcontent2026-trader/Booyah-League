'use server';

import { redirect } from 'next/navigation';
import { requireProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';

export async function markAllNotificationsRead() {
  const profile = await requireProfile();
  const supabase = createClient();
  await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('user_id', profile.id)
    .is('read_at', null);
  redirect('/notifications');
}
