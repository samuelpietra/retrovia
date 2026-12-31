import type { ReactNode } from 'react';
import { ApiProvider } from '@/components/api-provider';
import { SavedVisitProvider } from './_hooks/use-saved-visit';

export default function CarsLayout({ children }: { children: ReactNode }) {
  return (
    <ApiProvider>
      <SavedVisitProvider>{children}</SavedVisitProvider>
    </ApiProvider>
  );
}
