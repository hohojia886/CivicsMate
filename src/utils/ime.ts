import type { KeyboardEvent } from 'react';

/**
 * Prevents premature form/answer submission when users confirm IME
 * conversion candidates (e.g., Traditional Chinese / Japanese / Korean).
 * Includes keyCode === 229 fallback for Safari's event-ordering quirk.
 */
export function isImeEnter(event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>): boolean {
  if (event.key !== 'Enter') return false;
  return Boolean(event.nativeEvent.isComposing || event.keyCode === 229);
}
