import type { Metadata } from 'next';
import { FAQ } from '@/lib/content/policies';

export const metadata: Metadata = { title: 'FAQ | BOOYAH LEAGUE' };

export default function FaqPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-8 px-6 py-12">
      <h1 className="font-display text-3xl font-black uppercase">Frequently asked questions</h1>
      <div className="space-y-4">
        {FAQ.map((item) => (
          <details key={item.q} className="glass group p-5">
            <summary className="cursor-pointer list-none font-medium">{item.q}</summary>
            <p className="mt-3 text-sm leading-relaxed text-muted">{item.a}</p>
          </details>
        ))}
      </div>
    </main>
  );
}
