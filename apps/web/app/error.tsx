'use client';

import { ErrorPage } from '@/components/error-page';

export default function ScreenError({ retry }: { retry: () => void }) {
  return <ErrorPage retry={retry} />;
}
