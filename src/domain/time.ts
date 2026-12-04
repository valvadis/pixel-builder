export const TICKS_PER_SECOND = 60;
export const DAY_NIGHT_TICKS = 120 * TICKS_PER_SECOND;
const TWILIGHT_TICKS = 15 * TICKS_PER_SECOND;

export function nightBlend(ticks: number): number {
  const phase = ticks % DAY_NIGHT_TICKS;
  const dusk =
    (phase - (DAY_NIGHT_TICKS / 2 - TWILIGHT_TICKS)) / TWILIGHT_TICKS;
  const dawn = (DAY_NIGHT_TICKS - phase) / TWILIGHT_TICKS;
  const blend = Math.max(0, Math.min(1, dusk, dawn));
  return blend * blend * (3 - 2 * blend);
}
