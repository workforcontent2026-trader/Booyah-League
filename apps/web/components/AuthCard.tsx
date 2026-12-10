import type { ReactNode } from 'react';

interface AuthCardProps {
  title: string;
  subtitle?: string;
  message?: string;
  error?: string;
  children: ReactNode;
}

export function AuthCard({ title, subtitle, message, error, children }: AuthCardProps) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-16">
      <div className="glass w-full max-w-md p-8">
        <h1 className="font-display text-2xl font-black uppercase tracking-tight">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
        {message && (
          <p role="status" className="mt-4 rounded-button border border-status-freeEntry/40 bg-status-freeEntry/10 px-4 py-3 text-sm">
            {message}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-4 rounded-button border border-status-live/50 bg-status-live/10 px-4 py-3 text-sm">
            {error}
          </p>
        )}
        <div className="mt-6">{children}</div>
      </div>
    </main>
  );
}
