import type { PolicyDoc } from '@/lib/content/policies';

export function PolicyPage({ doc }: { doc: PolicyDoc }) {
  return (
    <main className="mx-auto max-w-3xl space-y-10 px-6 py-12">
      <div className="rounded-button border border-status-registrationOpen/50 bg-status-registrationOpen/10 px-4 py-3 text-sm">
        <b>Draft for legal review.</b> This page is not final until qualified Indian counsel has approved it.
      </div>
      <header className="space-y-3">
        <h1 className="font-display text-3xl font-black uppercase tracking-tight">{doc.title}</h1>
        <p className="text-xs text-muted">Last updated {doc.updated}</p>
        {doc.intro && <p className="text-muted">{doc.intro}</p>}
      </header>
      {doc.sections.map((s) => (
        <section key={s.heading} className="space-y-3">
          <h2 className="font-display text-lg font-bold uppercase">{s.heading}</h2>
          {s.paragraphs?.map((p, i) => (
            <p key={i} className="text-sm leading-relaxed text-muted">{p}</p>
          ))}
          {s.items && (
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted">
              {s.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </main>
  );
}
