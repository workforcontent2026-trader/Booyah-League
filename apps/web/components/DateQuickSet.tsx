'use client';

function istDate(offsetDays: number): string {
  const d = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

function fill(button: HTMLButtonElement, deadlineDays: number, startDays: number) {
  const form = button.closest('form');
  if (!form) return;
  const set = (name: string, value: string) => {
    const input = form.elements.namedItem(name) as HTMLInputElement | null;
    if (!input) return;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  set('registrationDeadline', `${istDate(deadlineDays)}T18:00`);
  set('startsAt', `${istDate(startDays)}T21:25`);
}

const PRESETS = [
  { label: 'Today', deadline: 0, start: 0 },
  { label: 'Tomorrow', deadline: 1, start: 1 },
  { label: 'Next 7 days', deadline: 7, start: 8 },
  { label: 'Next 30 days', deadline: 30, start: 31 },
];

export function DateQuickSet() {
  return (
    <div className="space-y-3 rounded-card border border-border p-4">
      <p className="text-sm text-muted">
        Quick dates (India time). Registration closes at 6:00 PM on the deadline day. The match starts at 9:25 PM the day after.
      </p>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={(e) => fill(e.currentTarget, p.deadline, p.start)}
            className="btn-secondary px-4 py-2 text-xs"
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}