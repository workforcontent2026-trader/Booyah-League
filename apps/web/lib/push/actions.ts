'use server';

import { createClient } from '@/lib/supabase/server';

export async function savePushSubscription(
  endpoint: string,
  p256dh: string,
  authKey: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!endpoint.startsWith('https://') || p256dh.length < 20 || authKey.length < 8) {
    return { ok: false, error: 'This device could not be registered. Try again.' };
  }
  const supabase = createClient();
  const { error } = await supabase.rpc('save_push_subscription', {
    p_endpoint: endpoint,
    p_p256dh: p256dh,
    p_auth: authKey,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function removePushSubscription(endpoint: string): Promise<{ ok: boolean }> {
  const supabase = createClient();
  const { error } = await supabase.rpc('remove_push_subscription', { p_endpoint: endpoint });
  return { ok: !error };
}