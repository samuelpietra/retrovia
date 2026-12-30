'use client';

import {
  createContext,
  use,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

/** The screens that lead to each other. */
export type Screen = 'signIn' | 'signUp' | 'forgotPassword';

type Entrance = {
  email: string;
  setEmail: (email: string) => void;
  screen?: Screen;
  setScreen: (screen?: Screen) => void;
};

const EntranceContext = createContext<Entrance | null>(null);

/** Keeps what goes along from one screen to the other. The password never does. */
export function EntranceProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState('');
  const [screen, setScreen] = useState<Screen>();
  const entrance = useMemo(
    () => ({ email, setEmail, screen, setScreen }),
    [email, screen],
  );

  return <EntranceContext value={entrance}>{children}</EntranceContext>;
}

/** `cameFrom` is the screen where the person was just before, if any. */
export function useEntrance(current: Screen) {
  const entrance = use(EntranceContext);
  if (!entrance) throw new Error('EntranceProvider is missing');
  const { email, setEmail, screen, setScreen } = entrance;
  // The previous screen is still there while this one draws for the first time.
  const [cameFrom] = useState(screen);

  useEffect(() => {
    setScreen(current);
    return () => setScreen(undefined);
  }, [current, setScreen]);

  return { email, setEmail, cameFrom };
}
