'use server';

import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/auth/session';
import { errorUrl } from '@/lib/config';
import { createClient } from '@/lib/supabase/server';
import { pushToTargets } from '@/lib/push/send';

function str(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === 'string' ? v.trim() : '';
}

export async function setAccountStatus(formData: FormData) {
  await requireAdmin();
  const back = `/admin/users?q=${encodeURIComponent(str(formData, 'q'))}`;
  const reason = str(formData, 'reason');
  if (reason.length < 3) redirect(`${back}&error=${encodeURIComponent('Enter a reason of at least 3 characters.')}`);

  const supabase = createClient();
  const { error } = await supabase.rpc('admin_set_account_status', {
    p_user: str(formData, 'userId'),
    p_status: str(formData, 'status'),
    p_reason: reason,
  });
  if (error) redirect(`${back}&error=${encodeURIComponent(error.message)}`);
  redirect(`${back}&message=${encodeURIComponent('Account status updated and logged.')}`);
}

export async function setUserRole(formData: FormData) {
  await requireAdmin();
  const back = `/admin/users?q=${encodeURIComponent(str(formData, 'q'))}`;
  const reason = str(formData, 'reason');
  if (reason.length < 3) redirect(`${back}&error=${encodeURIComponent('Enter a reason of at least 3 characters.')}`);

  const supabase = createClient();
  const { error } = await supabase.rpc('admin_set_role', {
    p_user: str(formData, 'userId'),
    p_role: str(formData, 'role'),
    p_reason: reason,
  });
  if (error) redirect(`${back}&error=${encodeURIComponent(error.message)}`);
  redirect(`${back}&message=${encodeURIComponent('Role updated and logged.')}`);
}

export async function setRegistrationStatus(formData: FormData) {
  await requireAdmin();
  const tournamentId = str(formData, 'tournamentId');
  const back = `/admin/tournaments/${tournamentId}/registrations`;
  const reason = str(formData, 'reason');
  if (reason.length < 3) redirect(`${back}?error=${encodeURIComponent('Enter a reason of at least 3 characters.')}`);

  const supabase = createClient();
  const { error } = await supabase.rpc('admin_set_registration_status', {
    p_registration: str(formData, 'registrationId'),
    p_status: str(formData, 'status'),
    p_reason: reason,
  });
  if (error) redirect(`${back}?error=${encodeURIComponent(error.message)}`);
  await pushToTargets({ registrationId: str(formData, 'registrationId') }, { title: 'Registration updated', body: 'Open My tournaments to see your latest status.', url: '/my-tournaments' });
  redirect(`${back}?message=${encodeURIComponent('Registration updated and logged.')}`);
}

export async function publishAnnouncement(formData: FormData) {
  await requireAdmin();
  const title = str(formData, 'title');
  const body = str(formData, 'body');
  if (title.length < 3 || title.length > 120) {
    redirect(errorUrl('/admin/announcements', 'Title must be 3 to 120 characters.'));
  }
  if (body.length < 3 || body.length > 2000) {
    redirect(errorUrl('/admin/announcements', 'Message must be 3 to 2000 characters.'));
  }

  const supabase = createClient();
  const { error } = await supabase.rpc('publish_announcement', { p_title: title, p_body: body });
  if (error) redirect(errorUrl('/admin/announcements', error.message));
  await pushToTargets({ everyone: true }, { title: 'New announcement', body: title, url: '/notifications' });
  redirect(`/admin/announcements?message=${encodeURIComponent('Announcement published to all active players.')}`);
}