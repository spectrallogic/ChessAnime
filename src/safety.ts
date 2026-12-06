/**
 * Photosensitivity budget. Impacts are never full-screen, never a red strobe,
 * and luminance changes stay under 3 Hz and inside a small area.
 * Reduce mode skips impacts entirely.
 */
export const MIN_IMPACT_GAP_MS = 420;
export const MAX_IMPACT_AREA = 0.1;

export function allowImpact(opts: { reduce: boolean; now: number; last: number; area: number }): boolean {
  if (opts.reduce) return false;
  if (opts.area <= 0 || opts.area > MAX_IMPACT_AREA) return false;
  if (opts.last > 0 && opts.now - opts.last < MIN_IMPACT_GAP_MS) return false;
  return true;
}
