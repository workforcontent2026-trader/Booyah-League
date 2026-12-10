import Link from 'next/link';
import { PageHeader } from '@/components/ui';
import { StatusBadge, badgeKindFor } from '@/components/StatusBadge';
import { requireAdmin } from '@/lib/auth/session';
import { formatIst } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';

export default async function AdminTournamentsPage() {
  await requireAdmin();
  const supabase = createClient();
  const { data } = await supabase
    .from('tournaments')
    .select('id, slug, title, status, starts_at, max_entrants')
    .order('starts_at', { ascending: false });
  const rows = (data ?? []) as { id: string; title: string; status: string; starts_at: string; max_entrants: number }[];

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-6 py-12">
      <PageHeader
        eyebrow="Admin"
        title="Tournaments"
        description="Create events, schedule matches, manage registrations, and publish results."
        actions={<Link href="/admin/tournaments/new" className="btn-primary px-4 py-2 text-xs">New tournament</Link>}
      />
      <ul className="glass divide-y divide-border">
        {rows.length === 0 && <li className="p-6 text-muted">No tournaments yet.</li>}
        {rows.map((t) => (
          <li key={t.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="space-y-2">
              <StatusBadge kind={badgeKindFor(t.status)} />
              <p className="font-medium">{t.title}</p>
              <p className="text-xs text-muted">Starts {formatIst(t.starts_at)} · {t.max_entrants} slots</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href={`/admin/tournaments/${t.id}`} className="btn-secondary px-4 py-2 text-xs">Settings</Link>
              <Link href={`/admin/tournaments/${t.id}/matches`} className="btn-secondary px-4 py-2 text-xs">Matches</Link>
              <Link href={`/admin/tournaments/${t.id}/registrations`} className="btn-secondary px-4 py-2 text-xs">Registrations</Link>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}