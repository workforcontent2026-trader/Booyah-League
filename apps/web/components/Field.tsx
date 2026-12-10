import type { InputHTMLAttributes } from 'react';

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string };

export function Field({ label, hint, ...input }: FieldProps) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      <input
        {...input}
        className="w-full rounded-button border border-border bg-background px-4 py-3 text-text placeholder:text-muted focus:border-brand-orange focus:outline-none"
      />
      {hint && <span className="block text-xs text-muted">{hint}</span>}
    </label>
  );
}
