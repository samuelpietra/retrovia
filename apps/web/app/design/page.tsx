import type { Metadata } from 'next';
import { Sign, SignLink } from '@/components/sign';
import { Demo } from './demo';

export const metadata: Metadata = {
  title: 'Design · Retrovia',
  robots: { index: false },
};

export default function DesignPage() {
  return (
    <>
      <Sign
        kind="settings"
        title="Design"
        start={
          <SignLink back href="/">
            Home
          </SignLink>
        }
      />
      <main className="column pb-16">
        <Demo />
      </main>
    </>
  );
}
