import { FORMAT_LABELS, GAME_LABELS, MODE_LABELS, TOURNAMENT_LABELS } from '@booyah/shared';
import { DateQuickSet } from '@/components/DateQuickSet';

export interface TournamentFormValues {
  title?: string;
  description?: string | null;
  banner_url?: string | null;
  game_version?: string;
  game_mode?: string;
  format?: string;
  map_name?: string | null;
  max_entrants?: number;
  min_age?: number;
  registration_deadline?: string;
  starts_at?: string;
  rules_md?: string | null;
  placement_points?: number[];
  kill_points?: number;
}

const inputClass =
  'w-full rounded-button border border-border bg-background px-4 py-3 text-text focus:border-brand-orange focus:outline-none';

function Select({ name, label, options, value }: { name: string; label: string; options: Record<string, string>; value?: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      <select name={name} defaultValue={value} className={inputClass}>
        {Object.entries(options).map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

function Input({ name, label, hint, ...rest }: { name: string; label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      <input name={name} className={inputClass} {...rest} />
      {hint && <span className="block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function TournamentForm({
  action,
  values = {},
  id,
  submitLabel,
}: {
  action: (formData: FormData) => Promise<void>;
  values?: TournamentFormValues;
  id?: string;
  submitLabel: string;
}) {
  return (
    <form action={action} className="glass space-y-6 p-6">
      {id && <input type="hidden" name="id" value={id} />}

      <DateQuickSet />
      <div className="grid gap-5 md:grid-cols-2">
        <div className="md:col-span-2">
          <Input name="title" label="Tournament title" required defaultValue={values.title} maxLength={120} />
        </div>
        <label className="block space-y-1.5 md:col-span-2">
          <span className="text-sm font-medium">Description</span>
          <textarea name="description" rows={3} defaultValue={values.description ?? ''} className={inputClass} />
        </label>
        <div className="md:col-span-2">
          <Input name="bannerUrl" label="Banner image link (https)" defaultValue={values.banner_url ?? ''} type="url" hint="Optional. Use a link to an image you have the rights to." />
        </div>
        <Select name="gameVersion" label="Game" options={GAME_LABELS} value={values.game_version ?? 'free_fire'} />
        <Select name="gameMode" label="Mode" options={MODE_LABELS} value={values.game_mode ?? 'squad'} />
        <Select name="format" label="Format" options={FORMAT_LABELS} value={values.format ?? 'single_match'} />
        <Input name="mapName" label="Map" defaultValue={values.map_name ?? ''} />
        <Input name="maxEntrants" label="Maximum entrants" type="number" min={2} max={500} required defaultValue={values.max_entrants ?? 12} hint="Teams for duo and squad, players for solo." />
        <Input name="minAge" label="Minimum age" type="number" min={0} max={99} required defaultValue={values.min_age ?? 13} />
        <Input name="registrationDeadline" label="Registration closes (India time)" type="datetime-local" autoComplete="off" required defaultValue={values.registration_deadline ?? ''} />
        <Input name="startsAt" label="Starts (India time)" type="datetime-local" autoComplete="off" required defaultValue={values.starts_at ?? ''} />
      </div>

      <div className="space-y-5 rounded-card border border-border p-5">
        <h3 className="font-display text-sm font-bold uppercase tracking-wider">Scoring (published to players)</h3>
        <Input
          name="placementPoints"
          label="Placement points, 1st to last"
          required
          defaultValue={(values.placement_points ?? [12, 9, 8, 7, 6, 5, 4, 3, 2, 1]).join(',')}
          hint="Comma-separated. Places beyond this list score 0."
        />
        <Input name="killPoints" label="Points per kill" type="number" min={0} max={10} required defaultValue={values.kill_points ?? 1} />
      </div>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Rules and instructions</span>
        <textarea name="rulesMd" rows={6} defaultValue={values.rules_md ?? ''} className={inputClass} />
      </label>

      <p className="text-xs text-muted">
        Entry is free. Paid entry is not available: {TOURNAMENT_LABELS.paidEntry} stays disabled until legal approval.
      </p>

      <button className="btn-primary w-full" type="submit">
        {submitLabel}
      </button>
    </form>
  );
}
