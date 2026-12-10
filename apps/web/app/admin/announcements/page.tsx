import { PageHeader, Section } from '@/components/ui';
import { Notice } from '@/components/Notice';
import { requireAdmin } from '@/lib/auth/session';
import { publishAnnouncement } from '@/lib/admin/actions';
import { formatIst } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';
import { param, type SearchParams } from '@/lib/params';

const inputClass = 'w-full rounded-button border border-border bg-background px-4 py-3 text-text placeholder:text-muted';

export default async function AdminAnnouncementsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const supabase = createClient();
  const { data } = await supabase
    .from('announcements')
    .select('id, title, body, created_at')
    .order('created_at', { ascending: false })
    .limit(20);
  const rows = (data ?? []) as { id: string; title: string; body: string; created_at: string }[];

  return (
    <main className="mx-auto max-w-4xl space-y-10 px-6 py-12">
      <PageHeader
        eyebrow="Communication"
        title="Announcements"
        description="Publish news to every active player. It appears in their notifications and on this list."
      />
      <Notice message={param(searchParams, 'message')} error={param(searchParams, 'error')} />

      <Section title="New announcement">
        <form action={publishAnnouncement} className="glass space-y-4 p-6">
          <input name="title" required minLength={3} maxLength={120} placeholder="Title" className={inputClass} />
          <textarea name="body" required minLength={3} maxLength={2000} rows={5} placeholder="Message" className={inputClass} />
          <button className="btn-primary" type="submit">Publish to all players</button>
        </form>
      </Section>

      <Section title="Recent announcements">
        {rows.length === 0 ? (
          <p className="text-muted">No announcements yet.</p>
        ) : (
          <ul className="glass divide-y divide-border">
            {rows.map((a) => (
              <li key={a.id} className="space-y-2 p-5">
                <p className="font-medium">{a.title}</p>
                <p className="whitespace-pre-wrap text-sm text-muted">{a.body}</p>
                <p className="text-xs text-muted">{formatIst(a.created_at)}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </main>
  );
}