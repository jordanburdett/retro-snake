/**
 * Device detection utilities.
 * Extracted here so they are NOT exported from a component file.
 */

/** Returns true when the primary pointer is coarse (touch device). */
export function isTouchDevice(): boolean {
  return window.matchMedia('(pointer: coarse)').matches
}
