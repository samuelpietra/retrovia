import type { Ref } from 'react';
import { useTranslations } from 'next-intl';
import { Gantry } from '@/components/gantry';
import type { Screen } from '../entrance';

const EXITS = {
  signIn: { to: 'signUp', href: '/sign-up' },
  signUp: { to: 'signIn', href: '/sign-in' },
} as const;

type EntranceSignProps = {
  name: Screen;
  titleRef?: Ref<HTMLHeadingElement>;
};

/** Both screens draw both signs, because the car drives from one to the other. */
export function EntranceSign({ name, titleRef }: EntranceSignProps) {
  const t = useTranslations();
  const { to, href } = EXITS[name];

  return (
    <Gantry
      title={t(`${name}.title`)}
      titleRef={titleRef}
      exit={{ href, label: t(`${to}.title`) }}
    />
  );
}
