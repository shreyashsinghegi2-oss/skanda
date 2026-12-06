import type { Metadata } from 'next';
import AboutClient from './AboutClient';
import { loadPaper } from '@/lib/paper-source';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'About SKANDA and its developer',
  description:
    'SKANDA puts the world’s open signals on one live, honestly labelled globe. Why it exists, who it helps, how it works, and the developer behind it: Shreyash.',
  alternates: { canonical: '/about' },
};

export default function AboutPage() {
  return <AboutClient paper={loadPaper()} />;
}
