import { requireProfile } from '@/lib/auth/session';
import { markAllNotificationsRead } from '@/lib/notifications/actions';
import { formatIst } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';

export default async function NotificationsPage() {
  const profile = await requireProfile();
  const supabase = createClient();
  const { data } = await supabase
    .from('notifications')
    .select('id, kind, title, body, read_at, created_at')
    .eq('user_id', profile.id)
    .order('created_at', { ascending: false })
    .limit(100);
  const rows = (data ?? []) as { id: string; title: string; body: string; read_at: string | null; created_at: string }[];
  const unread = rows.filter((r) => !r.read_at).length;

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-black uppercase">Notifications</h1>
          <p className="text-sm text-muted">{unread} unread</p>
        </div>
        {unread > 0 && (
          <form action={markAllNotificationsRead}>
            <button className="btn-secondary" type="submit">Mark all read</button>
          </form>
        )}
      </div>
      {rows.length === 0 ? (
        <div className="glass p-8 text-center text-muted">Room details, schedule changes, and results will appear here.</div>
      ) : (
        <ul className="glass divide-y divide-border">
          {rows.map((n) => (
            <li key={n.id} className="p-5">
              <p className={`font-medium ${n.read_at ? 'text-muted' : ''}`}>
                {!n.read_at && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-brand-orange" aria-label="Unread" />}
                {n.title}
              </p>
              <p className="mt-1 text-sm text-muted">{n.body}</p>
              <p className="mt-2 text-xs text-muted">{formatIst(n.created_at)}</p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
