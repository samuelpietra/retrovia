import type { ReactNode, Ref } from 'react';
import { useTranslations } from 'next-intl';
import { Gantry } from '@/components/gantry';
import type { Screen } from '../entrance';

const SIGN_IN = { to: 'signIn', href: '/sign-in' } as const;
const EXITS = {
  signIn: { to: 'signUp', href: '/sign-up' },
  signUp: SIGN_IN,
  forgotPassword: SIGN_IN,
} as const;

type EntranceSignProps = {
  name: Screen;
  titleRef?: Ref<HTMLHeadingElement>;
};

function EntranceSign({ name, titleRef }: EntranceSignProps) {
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

/** Each screen draws the sign of the others too, because the car drives between them. */
export const entranceSigns: Record<
  Screen,
  (title?: Ref<HTMLHeadingElement>) => ReactNode
> = {
  signIn: (title) => <EntranceSign name="signIn" titleRef={title} />,
  signUp: (title) => <EntranceSign name="signUp" titleRef={title} />,
  forgotPassword: (title) => (
    <EntranceSign name="forgotPassword" titleRef={title} />
  ),
};
