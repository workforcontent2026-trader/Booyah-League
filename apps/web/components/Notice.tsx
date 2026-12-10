export function Notice({ message, error }: { message?: string; error?: string }) {
  return (
    <>
      {message && (
        <p role="status" className="rounded-button border border-status-freeEntry/40 bg-status-freeEntry/10 px-4 py-3 text-sm">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-button border border-status-live/50 bg-status-live/10 px-4 py-3 text-sm">
          {error}
        </p>
      )}
    </>
  );
}
