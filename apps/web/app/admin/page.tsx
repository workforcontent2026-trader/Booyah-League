import Link from 'next/link';
import { requireStaff } from '@/lib/auth/session';

export default async function AdminPage() {
  const profile = await requireStaff();
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-6 py-12">
      <p className="font-display text-xs tracking-[0.3em] text-muted">ADMIN</p>
      <h1 className="font-display text-3xl font-black uppercase">Admin dashboard</h1>
      <p className="text-muted">Signed in as {profile.username} ({profile.role}).</p>
      <div className="grid gap-4 md:grid-cols-2">
        <Link href="/admin/tournaments" className="glass p-6 hover:shadow-glow">
          <h2 className="font-display text-lg font-bold uppercase">Tournaments</h2>
          <p className="mt-2 text-sm text-muted">Create tournaments, schedule matches, post room details, and enter results.</p>
        </Link>
        <Link href="/admin/disputes" className="glass p-6 hover:shadow-glow">
          <h2 className="font-display text-lg font-bold uppercase">Disputes</h2>
          <p className="mt-2 text-sm text-muted">Review result complaints and record decisions.</p>
        </Link>
      </div>
    </main>
  );
}
