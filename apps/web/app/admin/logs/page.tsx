import { PageHeader } from '@/components/ui';
import { requireAdmin } from '@/lib/auth/session';
import { formatIst } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';

interface LogRow {
  id: number;
  action: string;
  entity_type: string;
  entity_id: string;
  reason: string | null;
  created_at: string;
  actor: { username: string } | null;
}

export default async function AdminLogsPage() {
  await requireAdmin();
  const supabase = createClient();
  const { data } = await supabase
    .from('admin_logs')
    .select('id, action, entity_type, entity_id, reason, created_at, actor:profiles!actor_id(username)')
    .order('created_at', { ascending: false })
    .limit(100);
  const rows = (data ?? []) as unknown as LogRow[];

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-6 py-12">
      <PageHeader
        eyebrow="Audit"
        title="Activity log"
        description="Every admin action, newest first. Entries cannot be edited or deleted."
      />
      {rows.length === 0 ? (
        <p className="text-muted">No activity recorded yet.</p>
      ) : (
        <div className="glass overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3">Who</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Reason</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-border align-top">
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">{formatIst(r.created_at)}</td>
                  <td className="px-4 py-3">{r.actor?.username ?? 'system'}</td>
                  <td className="px-4 py-3 font-mono text-xs">{r.action}</td>
                  <td className="px-4 py-3 text-xs text-muted">{r.entity_type}</td>
                  <td className="px-4 py-3 text-xs text-muted">{r.reason ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}