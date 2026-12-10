import { PageHeader } from '@/components/ui';
import { Notice } from '@/components/Notice';
import { requireAdmin } from '@/lib/auth/session';
import { setAccountStatus, setUserRole } from '@/lib/admin/actions';
import { formatIst } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';
import { param, type SearchParams } from '@/lib/params';

interface UserRow {
  id: string;
  username: string;
  full_name: string;
  role: string;
  account_status: string;
  ff_uid: string | null;
  created_at: string;
}

const selectClass = 'rounded-button border border-border bg-background px-3 py-2 text-sm text-text';
const inputClass = 'rounded-button border border-border bg-background px-3 py-2 text-sm text-text placeholder:text-muted';
const STATUS_STYLE: Record<string, string> = {
  active: 'text-status-freeEntry',
  suspended: 'text-status-registrationOpen',
  banned: 'text-status-live',
};

export default async function AdminUsersPage({ searchParams }: { searchParams: SearchParams }) {
  const admin = await requireAdmin();
  const q = (param(searchParams, 'q') ?? '').replace(/[%_,()*\\]/g, '').slice(0, 40).trim();
  const supabase = createClient();

  let query = supabase
    .from('profiles')
    .select('id, username, full_name, role, account_status, ff_uid, created_at')
    .order('created_at', { ascending: false })
    .limit(100);
  if (q) query = query.or(`username.ilike.*${q}*,full_name.ilike.*${q}*`);

  const { data } = await query;
  const users = (data ?? []) as UserRow[];
  const isSuperAdmin = admin.role === 'super_admin';

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-6 py-12">
      <PageHeader
        eyebrow="Admin"
        title="Users"
        description="Search players, change account status, and manage roles. Every change needs a reason and is logged."
      />
      <Notice message={param(searchParams, 'message')} error={param(searchParams, 'error')} />

      <form method="get" className="glass flex flex-wrap gap-3 p-5">
        <input name="q" defaultValue={q} placeholder="Search by username or name" className={`${inputClass} flex-1`} />
        <button className="btn-primary px-5 py-2 text-xs" type="submit">Search</button>
      </form>

      <p className="text-sm text-muted">
        {users.length} shown{q ? ` for "${q}"` : ''}. Most recent first.
      </p>

      <div className="space-y-4">
        {users.map((u) => {
          const isSelf = u.id === admin.id;
          return (
            <div key={u.id} className="glass grid gap-4 p-5 lg:grid-cols-[1fr_1.4fr]">
              <div className="space-y-1">
                <p className="font-medium">
                  {u.full_name} <span className="text-muted">@{u.username}</span>
                </p>
                <p className="text-xs text-muted">Role: {u.role} · Joined {formatIst(u.created_at)}</p>
                <p className="text-xs text-muted">Free Fire UID: {u.ff_uid ?? 'not added'}</p>
                <p className={`text-xs font-semibold uppercase ${STATUS_STYLE[u.account_status] ?? ''}`}>{u.account_status}</p>
              </div>

              {isSelf ? (
                <p className="self-center text-sm text-muted">This is your account.</p>
              ) : (
                <div className="space-y-3">
                  <form action={setAccountStatus} className="flex flex-wrap gap-2">
                    <input type="hidden" name="userId" value={u.id} />
                    <input type="hidden" name="q" value={q} />
                    <select name="status" defaultValue={u.account_status} className={selectClass}>
                      <option value="active">Active</option>
                      <option value="suspended">Suspended</option>
                      <option value="banned">Banned</option>
                    </select>
                    <input name="reason" required minLength={3} placeholder="Reason (required)" className={`${inputClass} flex-1`} />
                    <button className="btn-secondary px-4 py-2 text-xs" type="submit">Update status</button>
                  </form>

                  {isSuperAdmin && (
                    <form action={setUserRole} className="flex flex-wrap gap-2">
                      <input type="hidden" name="userId" value={u.id} />
                      <input type="hidden" name="q" value={q} />
                      <select name="role" defaultValue={u.role} className={selectClass}>
                        <option value="player">Player</option>
                        <option value="moderator">Moderator</option>
                        <option value="admin">Admin</option>
                        <option value="super_admin">Super admin</option>
                      </select>
                      <input name="reason" required minLength={3} placeholder="Reason (required)" className={`${inputClass} flex-1`} />
                      <button className="btn-secondary px-4 py-2 text-xs" type="submit">Update role</button>
                    </form>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
}