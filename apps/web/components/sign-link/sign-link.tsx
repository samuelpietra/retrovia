import type { ComponentProps } from 'react';
import Link from 'next/link';
import { mdiChevronLeft } from '@mdi/js';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

export function SignLink({
  back = false,
  className,
  children,
  ...props
}: ComponentProps<typeof Link> & { back?: boolean }) {
  return (
    <Link
      className={cn('inline-flex min-h-touch items-center', className)}
      {...props}
    >
      {back ? (
        <Icon path={mdiChevronLeft} className="-ms-2 size-6 rtl:-scale-x-100" />
      ) : null}
      <span className="pt-optical">{children}</span>
    </Link>
  );
}
