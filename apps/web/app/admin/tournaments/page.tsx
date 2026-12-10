import Link from 'next/link';
import { requireAdmin } from '@/lib/auth/session';
import { StatusBadge, badgeKindFor } from '@/components/StatusBadge';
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
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-display text-xs tracking-[0.3em] text-muted">ADMIN</p>
          <h1 className="font-display text-3xl font-black uppercase">Tournaments</h1>
        </div>
        <Link href="/admin/tournaments/new" className="btn-primary">New tournament</Link>
      </div>
      <ul className="glass divide-y divide-border">
        {rows.length === 0 && <li className="p-6 text-muted">No tournaments yet.</li>}
        {rows.map((t) => (
          <li key={t.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="space-y-2">
              <StatusBadge kind={badgeKindFor(t.status)} />
              <p className="font-medium">{t.title}</p>
              <p className="text-xs text-muted">Starts {formatIst(t.starts_at)} · {t.max_entrants} slots</p>
            </div>
            <Link href={`/admin/tournaments/${t.id}`} className="btn-secondary">Manage</Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
