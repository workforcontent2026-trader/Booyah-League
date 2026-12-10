import type { Metadata } from 'next';
import { PolicyPage } from '@/components/PolicyPage';
import { POLICIES } from '@/lib/content/policies';

export const metadata: Metadata = { title: `${POLICIES['responsible-gaming'].title} | BOOYAH LEAGUE` };

export default function Page() {
  return <PolicyPage doc={POLICIES['responsible-gaming']} />;
}
