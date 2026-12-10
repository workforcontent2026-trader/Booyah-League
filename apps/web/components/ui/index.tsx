import Link from 'next/link';
import type { ReactNode } from 'react';

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-6">
      <div className="space-y-2">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="font-display text-3xl font-black uppercase tracking-tight md:text-4xl">{title}</h1>
        {description && <p className="max-w-2xl text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </header>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="glass flex flex-col items-center gap-4 px-6 py-12 text-center">
      <div className="h-12 w-12 rounded-full border border-brand-orange/40 bg-brand-orange/10" aria-hidden />
      <h3 className="font-display text-lg font-bold uppercase">{title}</h3>
      <p className="max-w-md text-sm text-muted">{description}</p>
      {action && (
        <Link href={action.href} className="btn-primary mt-2">
          {action.label}
        </Link>
      )}
    </div>
  );
}

export function Steps({ items }: { items: { title: string; text: string }[] }) {
  return (
    <ol className="grid gap-4 md:grid-cols-2">
      {items.map((item, i) => (
        <li key={item.title} className="glass flex gap-4 p-5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-brand-orange font-display text-sm font-bold text-brand-orange">
            {i + 1}
          </span>
          <div className="space-y-1">
            <p className="font-medium">{item.title}</p>
            <p className="text-sm text-muted">{item.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function StatCard({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="glass p-5">
      <p className="text-xs uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-2 font-display text-3xl font-black text-brand-orange">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-xl font-bold uppercase tracking-tight">{title}</h2>
        {action && (
          <Link href={action.href} className="text-sm text-brand-orange hover:underline">
            {action.label}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export function ProgressBar({ percent }: { percent: number }) {
  const safe = Math.max(0, Math.min(100, percent));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-border" role="progressbar" aria-valuenow={safe} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-2 rounded-full bg-brand-orange transition-all" style={{ width: `${safe}%` }} />
    </div>
  );
}