import type { ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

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

const iconVariants = cva(
  'grid size-10.5 shrink-0 place-items-center rounded-control bg-on-solid',
  {
    variants: {
      kind: {
        car: 'text-sign-car',
        list: 'text-sign-list',
        record: 'text-sign-record',
        settings: 'text-sign-settings',
      },
    },
  },
);

type SignProps = {
  /** One of the items of a screen, instead of its title. */
  small?: boolean;
  kind: NonNullable<VariantProps<typeof signVariants>['kind']>;
  title: string;
  /** Says what kind of record it is. */
  icon?: string;
  subtitle?: string;
  start?: ReactNode;
  end?: ReactNode;
};

export function Sign({
  small,
  kind,
  title,
  icon,
  subtitle,
  start,
  end,
}: SignProps) {
  const Title = small ? 'h2' : 'h1';

  return (
    <header className={signVariants({ kind })}>
      <div className="rounded-sign border border-on-solid">
        <div className="mx-auto max-w-157 px-3.5">
          <Title
            className={cn(
              'font-semibold tracking-tight',
              small ? 'pt-3.5 text-step' : 'text-sign',
              !small &&
                (icon ? 'flex items-center gap-3 pt-4 pb-2' : 'pt-5 pb-1'),
            )}
          >
            {icon ? (
              <span className={iconVariants({ kind })}>
                <Icon path={icon} className="size-8" />
              </span>
            ) : null}
            {title}
          </Title>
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
