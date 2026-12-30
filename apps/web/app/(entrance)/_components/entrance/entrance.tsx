'use client';

import {
  createContext,
  use,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

/** The two screens that lead to each other. */
export type Screen = 'signIn' | 'signUp';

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

/** `cameFrom` is the other screen, when the person was just there. */
export function useEntrance(current: Screen) {
  const entrance = use(EntranceContext);
  if (!entrance) throw new Error('EntranceProvider is missing');
  const { email, setEmail, screen, setScreen } = entrance;
  // The other screen is still there while this one draws for the first time.
  const [cameFrom] = useState(screen);

  useEffect(() => {
    setScreen(current);
    return () => setScreen(undefined);
  }, [current, setScreen]);

  return { email, setEmail, cameFrom };
}
