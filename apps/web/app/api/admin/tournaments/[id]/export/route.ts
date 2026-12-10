import { NextResponse, type NextRequest } from 'next/server';
import { ADMIN_ROLES, getSessionProfile } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';

interface ExportRow {
  registration_code: string;
  created_at: string;
  teams: { name: string } | null;
  registration_players: {
    user_id: string;
    is_active: boolean;
    profiles: { username: string; full_name: string; ff_uid: string | null } | null;
  }[];
}

function cell(value: string | null | undefined): string {
  return `"${(value ?? '').replace(/"/g, '""')}"`;
}

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  const { profile } = await getSessionProfile();
  if (!profile || profile.account_status !== 'active' || !ADMIN_ROLES.includes(profile.role)) {
    return new NextResponse('Forbidden', { status: 403 });
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from('registrations')
    .select('registration_code, created_at, teams(name), registration_players(user_id, is_active, profiles(username, full_name, ff_uid))')
    .eq('tournament_id', params.id)
    .eq('status', 'confirmed')
    .order('created_at', { ascending: true });
  if (error) return new NextResponse('Could not export participants.', { status: 500 });

  const header = ['registration_code', 'team', 'player_username', 'player_full_name', 'free_fire_uid', 'registered_at'];
  const lines = [header.map((h) => cell(h)).join(',')];
  for (const r of (data ?? []) as ExportRow[]) {
    for (const m of r.registration_players.filter((x) => x.is_active)) {
      lines.push(
        [
          cell(r.registration_code),
          cell(r.teams?.name),
          cell(m.profiles?.username),
          cell(m.profiles?.full_name),
          cell(m.profiles?.ff_uid),
          cell(r.created_at),
        ].join(','),
      );
    }
  }

  return new NextResponse(lines.join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="participants-${params.id}.csv"`,
    },
  });
}