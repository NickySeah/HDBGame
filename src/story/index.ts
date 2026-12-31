import type { State } from '../engine/state'
import { eventScenes } from './events'
import { mainScenes } from './main'
import { resaleScenes } from './resale'
import type { Outcome, Scene } from './types'

export const SCENES: Record<string, Scene> = {
  ...mainScenes, ...eventScenes, ...resaleScenes,
  // Coming back to the BTO path from the resale viewings.
  lost2: { ...mainScenes.lost, title: 'Back to the ballot', lines: () => ['You close the property app. The ballot is still there, and so is the next launch.'] },
}
export const CHAPTERS = ['The group chat', 'The letter', 'The launch', 'The ballot', 'Choosing a flat', 'Signing', 'The wait', 'Keys', 'First night']

/** Runs a choice on a copy, so the screen never sees a half-finished turn. */
export const choose = (s: State, index: number): { state: State; outcome: Outcome } => {
  const c = SCENES[s.scene].choices(s)[index]
  if (!c || c.off) return { state: s, outcome: { next: s.scene } }
  const state = structuredClone(s)
  const outcome = c.run(state)
  state.scene = outcome.next
  return { state, outcome }
}
