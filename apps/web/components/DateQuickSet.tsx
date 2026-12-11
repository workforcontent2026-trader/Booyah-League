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

function fill(button: HTMLButtonElement, offsetDays: number) {
  const form = button.closest('form');
  if (!form) return;
  const date = istDate(offsetDays);
  const deadline = form.elements.namedItem('registrationDeadline') as HTMLInputElement | null;
  const starts = form.elements.namedItem('startsAt') as HTMLInputElement | null;
  if (deadline) {
    deadline.value = `${date}T18:00`;
    deadline.dispatchEvent(new Event('input', { bubbles: true }));
  }
  if (starts) {
    starts.value = `${date}T21:25`;
    starts.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

export function DateQuickSet() {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-card border border-border p-4">
      <p className="text-sm text-muted">Set dates quickly (India time). Registration closes at 6:00 PM, the match starts at 9:25 PM.</p>
      <button type="button" onClick={(e) => fill(e.currentTarget, 0)} className="btn-secondary px-4 py-2 text-xs">
        Today
      </button>
      <button type="button" onClick={(e) => fill(e.currentTarget, 1)} className="btn-secondary px-4 py-2 text-xs">
        Tomorrow
      </button>
    </div>
  );
}