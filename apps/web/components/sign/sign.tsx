import type { ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

const signVariants = cva('p-1.25 text-on-solid', {
  variants: {
    kind: {
      car: 'bg-sign-car',
      list: 'bg-sign-list',
      record: 'bg-sign-record',
      settings: 'bg-sign-settings',
    },
  },
});

type SignProps = {
  kind: NonNullable<VariantProps<typeof signVariants>['kind']>;
  title: string;
  subtitle?: string;
  start?: ReactNode;
  end?: ReactNode;
};

export function Sign({ kind, title, subtitle, start, end }: SignProps) {
  return (
    <header className={signVariants({ kind })}>
      <div className="rounded-sign border border-on-solid">
        <div className="mx-auto max-w-157 px-3.5">
          <h1 className="pt-5 pb-1 text-sign font-semibold tracking-tight">
            {title}
          </h1>
          {subtitle ? <p className="pb-2 text-body">{subtitle}</p> : null}
          {start || end ? (
            <div className="flex min-h-touch items-center justify-between gap-4 border-t-2 border-on-solid font-semibold">
              {start}
              {end ? <span className="ms-auto">{end}</span> : null}
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
