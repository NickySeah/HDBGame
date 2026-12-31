import type { FlatClass } from '../facts'

/**
 * A simplified model made for this game. HDB's real ballot is more detailed.
 * With r couples per flat, a normal first-timer couple (2 chances) wins about 1 time in r.
 */
export const ballotOdds = (applicantsPerFlat: number, chances = 2) => {
  const base = Math.min(0.95, 1 / applicantsPerFlat)
  return Math.min(0.95, 1 - (1 - base) ** (chances / 2))
}

/** 2 for first-timers, 3 once married, plus 1 for each Standard try after two failed ones. At most 5. */
export const ballotChances = (o: { married: boolean; failedStandard: number; cls: FlatClass }) => {
  const extra = o.cls === 'Standard' ? Math.max(0, o.failedStandard - 1) : 0
  return Math.min(5, (o.married ? 3 : 2) + extra)
}
