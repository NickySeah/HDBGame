import type { State } from '../engine/state'
import { SCENES } from '../story'

const KEY = 'first-keys-save'

/** Storage can be blocked or damaged. Either way, the game starts fresh. */
export const load = (): State | null => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as State | null
    if (!s || s.v !== 1 || (s.scene !== 'ending' && !SCENES[s.scene])) return null
    if (s.scene === 'ending') { if (!s.apart && !s.home) return null } else { SCENES[s.scene].lines(s); SCENES[s.scene].choices(s) }
    // Saves from before people had a body type.
    s.looks.forEach((l, i) => { l.body ??= i as 0 | 1 })
    return s
  } catch { return null }
}
export const save = (s: State | null) => {
  try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY) } catch { /* play on without saving */ }
}
