import webpush from 'web-push';
import { createClient } from '@/lib/supabase/server';

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
}

export interface PushScope {
  tournamentId?: string;
  registrationId?: string;
  everyone?: boolean;
}

interface Target {
  endpoint: string;
  p256dh: string;
  auth_key: string;
}

let configured = false;

function configure(): boolean {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT ?? 'mailto:support@booyahleague.app';
  if (!publicKey || !privateKey) return false;
  if (!configured) {
    webpush.setVapidDetails(subject, publicKey, privateKey);
    configured = true;
  }
  return true;
}

/** Sends a push to the chosen players. Never throws, so a failed push cannot block the admin action. */
export async function pushToTargets(scope: PushScope, payload: PushPayload): Promise<{ sent: number; failed: number }> {
  try {
    if (!configure()) return { sent: 0, failed: 0 };
    const supabase = createClient();
    const { data, error } = await supabase.rpc('push_targets', {
      p_tournament: scope.tournamentId ?? null,
      p_registration: scope.registrationId ?? null,
      p_everyone: scope.everyone ?? false,
    });
    if (error || !data) return { sent: 0, failed: 0 };

    const body = JSON.stringify(payload);
    let sent = 0;
    let failed = 0;
    await Promise.all(
      (data as Target[]).map(async (t) => {
        try {
          await webpush.sendNotification({ endpoint: t.endpoint, keys: { p256dh: t.p256dh, auth: t.auth_key } }, body);
          sent += 1;
        } catch (err) {
          failed += 1;
          const code = (err as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) {
            await supabase.rpc('remove_push_subscription', { p_endpoint: t.endpoint });
          }
        }
      }),
    );
    return { sent, failed };
  } catch {
    return { sent: 0, failed: 0 };
  }
}