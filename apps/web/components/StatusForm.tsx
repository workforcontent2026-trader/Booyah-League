import { allowedNextStatuses, type TournamentStatus } from '@booyah/shared';
import { changeTournamentStatus } from '@/lib/tournaments/actions';

export function StatusForm({ id, current }: { id: string; current: TournamentStatus }) {
  const options = allowedNextStatuses(current);
  if (options.length === 0) {
    return <p className="text-sm text-muted">This tournament is {current}. No further status changes.</p>;
  }
  return (
    <form action={changeTournamentStatus} className="glass flex flex-wrap items-end gap-3 p-6">
      <input type="hidden" name="id" value={id} />
      <label className="block flex-1 space-y-1.5">
        <span className="text-sm font-medium">Change status</span>
        <select name="to" className="w-full rounded-button border border-border bg-background px-4 py-3 text-text">
          {options.map((o) => (
            <option key={o} value={o}>
              {o.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
      </label>
      <button className="btn-secondary" type="submit">
        Update status
      </button>
    </form>
  );
}
