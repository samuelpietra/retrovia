import { useEffect, useEffectEvent, useRef, useState } from 'react';

/**
 * Stops a reload, a closed tab and the back button of the browser from losing
 * what was typed. A page can only show its own question for the last one.
 * With `onBack`, the back button first goes through the steps of the form.
 */
export function useAskBeforeLeaving(hasChanges: boolean, onBack?: () => void) {
  /** How many pages of the history away the person wanted to go. */
  const [steps, setSteps] = useState<number>();
  const isLeaving = useRef(false);
  const goBack = useEffectEvent((steps: number) => {
    if (steps === -1 && onBack) onBack();
    else setSteps(steps);
  });

  useEffect(() => {
    if (!hasChanges) return;

    const askInTheBrowser = (event: BeforeUnloadEvent) => {
      if (!isLeaving.current) event.preventDefault();
    };
    const askHere = (event: NavigateEvent) => {
      if (event.navigationType !== 'traverse' || !event.cancelable) return;
      if (isLeaving.current) return;
      event.preventDefault();
      goBack(
        event.destination.index - (window.navigation.currentEntry?.index ?? 0),
      );
    };

    // Firefox before 147 and Safari before 26.2 don't have it.
    const navigation = 'navigation' in window ? window.navigation : undefined;
    window.addEventListener('beforeunload', askInTheBrowser);
    navigation?.addEventListener('navigate', askHere);
    return () => {
      window.removeEventListener('beforeunload', askInTheBrowser);
      navigation?.removeEventListener('navigate', askHere);
    };
  }, [hasChanges]);

  return {
    isAsking: steps !== undefined,
    stay: () => setSteps(undefined),
    leave: () => {
      isLeaving.current = true;
      window.history.go(steps);
    },
  };
}
