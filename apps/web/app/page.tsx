import { brand } from '@retrovia/shared';

export default function HomePage() {
  return (
    <main>
      <h1>{brand.name}</h1>
      <p>{brand.descriptor}</p>
      <p>{brand.tagline}</p>
    </main>
  );
}
