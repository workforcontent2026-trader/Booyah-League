const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export function formatIst(iso: string | null | undefined): string {
  if (!iso) return 'TBA';
  return (
    new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso)) + ' IST'
  );
}

/** Converts a datetime-local value entered by an organizer in India time to an ISO timestamp. */
export function istLocalToIso(local: string): string {
  return new Date(`${local}:00+05:30`).toISOString();
}

/** Converts an ISO timestamp to a datetime-local value in India time, for form defaults. */
export function isoToIstLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  return new Date(new Date(iso).getTime() + IST_OFFSET_MS).toISOString().slice(0, 16);
}
