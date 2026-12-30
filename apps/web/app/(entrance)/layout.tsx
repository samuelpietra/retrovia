import type { ReactNode } from 'react';
import { ApiProvider } from '@/components/api-provider';
import { EntranceProvider } from './_components/entrance';

export default function EntranceLayout({ children }: { children: ReactNode }) {
  return (
    <ApiProvider>
      <EntranceProvider>{children}</EntranceProvider>
    </ApiProvider>
  );
}
