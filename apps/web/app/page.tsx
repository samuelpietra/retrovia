import { useState } from 'react';
import { brand } from '@retrovia/shared';

export default function HomePage() {
  const [open, setOpen] = useState(false);
  return (
    <main>
      <h1>{brand.name}</h1>
      <p>{brand.descriptor}</p>
      <p>{brand.tagline}</p>
      <button onClick={() => setOpen(!open)}>{open ? 'Close' : 'Open'}</button>
    </main>
  );
}
