'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

export function BreakScreen() {
  const [broken, setBroken] = useState(false);
  if (broken) throw new Error('Broken on purpose');

  return (
    <Button variant="outline" onClick={() => setBroken(true)}>
      Break this screen
    </Button>
  );
}
