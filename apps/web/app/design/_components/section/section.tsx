import type { ReactNode } from 'react';

export function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="pt-10">
      <h2 className="pb-4 text-section font-heavy tracking-tight">{title}</h2>
      {children}
    </section>
  );
}
