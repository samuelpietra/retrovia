'use client';

import {
  createContext,
  useContext,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import type { ServiceVisit } from '@retrovia/shared/schemas/service-visit';

/** The visit that was just saved, for the next screen to say so. */
type SavedVisit = { carId: string; visit: ServiceVisit } | null;

const SavedVisitContext = createContext<
  [SavedVisit, Dispatch<SetStateAction<SavedVisit>>]
>([null, () => {}]);

export function SavedVisitProvider({ children }: { children: ReactNode }) {
  return (
    <SavedVisitContext value={useState<SavedVisit>(null)}>
      {children}
    </SavedVisitContext>
  );
}

export const useSavedVisit = () => useContext(SavedVisitContext);
