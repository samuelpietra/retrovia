import { mdiMapMarker } from '@mdi/js';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

const maps = [
  { name: 'Waze', url: 'https://waze.com/ul?q=' },
  {
    name: 'Google Maps',
    url: 'https://www.google.com/maps/search/?api=1&query=',
  },
  { name: 'Apple Maps', url: 'https://maps.apple.com/search?query=' },
];

type ShopProps = { name: string; address: string | null };

/** A tap opens the shop in the map that the person uses. */
export function Shop({ name, address }: ShopProps) {
  const t = useTranslations('visit');
  const place = encodeURIComponent(address ? `${name}, ${address}` : name);
  const isApple = /Mac|iPhone|iPad/.test(navigator.userAgent);

  return (
    <Dialog>
      <DialogTrigger className="mt-4 block min-h-touch text-start">
        <span className="flex items-center gap-1.5 text-control font-bold">
          <Icon path={mdiMapMarker} className="-ms-1 size-5.5 -mt-optical" />
          <span className={cn(!address && 'underline underline-offset-4')}>
            {name}
          </span>
        </span>
        {address ? (
          <span className="mt-1 block text-small text-muted underline underline-offset-4">
            {address}
          </span>
        ) : null}
      </DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>{t('openIn')}</DialogTitle>
        <ul className="mt-2 mb-5 divide-y divide-rule">
          {maps
            .filter(({ name }) => isApple || name !== 'Apple Maps')
            .map(({ name, url }) => (
              <li key={name}>
                <DialogClose asChild>
                  <a
                    href={url + place}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-cta items-center pt-optical text-control font-semibold"
                  >
                    {name}
                  </a>
                </DialogClose>
              </li>
            ))}
        </ul>
        <DialogClose asChild>
          <Button variant="outline">{t('cancel')}</Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
