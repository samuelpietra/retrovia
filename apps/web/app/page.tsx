import { brand } from '@retrovia/shared';
import { Sign } from '@/components/sign';

export default function HomePage() {
  return (
    <>
      <Sign kind="car" title={brand.name} subtitle={brand.descriptor} />
      <main className="column py-6">
        <p>{brand.tagline}</p>
      </main>
    </>
  );
}
