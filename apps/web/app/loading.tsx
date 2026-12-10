export default function Loading() {
  return (
    <main className="flex min-h-[60vh] items-center justify-center px-6">
      <div className="flex flex-col items-center gap-4">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-border border-t-brand-orange" aria-hidden />
        <p className="font-display text-xs uppercase tracking-[0.3em] text-muted">Loading</p>
      </div>
    </main>
  );
}