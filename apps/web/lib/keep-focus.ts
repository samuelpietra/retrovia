import type { MouseEvent } from 'react';

/** Leaving a field can show an error, which would move a button away from the click. */
export function keepFocus(event: MouseEvent) {
  event.preventDefault();
}
