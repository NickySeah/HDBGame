import type { State } from '../engine/state'
import type { TermId } from './terms'

export type Place = 'bedroom' | 'kopitiam' | 'desk' | 'gallery' | 'phone' | 'hub' | 'site' | 'corridor' | 'empty' | 'home'
export interface Outcome {
  next: string
  say?: string
  /** Shown when a choice cost the player something they could have avoided. */
  lesson?: string
  bill?: [string, string][]
}
export interface Choice {
  label: string
  detail?: string
  /** Why this cannot be picked right now. */
  off?: string | false
  run: (s: State) => Outcome
}
export interface Scene {
  chapter: number
  title: string
  place: Place
  terms?: TermId[]
  lines: (s: State) => string[]
  choices: (s: State) => Choice[]
}
