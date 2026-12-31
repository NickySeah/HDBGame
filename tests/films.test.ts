import { describe, expect, it, vi } from 'vitest'
import { newGame, type State } from '../src/engine/state'
import { choose, SCENES } from '../src/story'

vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) })
const { film, filmFor, still } = await import('../src/three/films')

const look = { body: 0 as const, skin: 0, hair: 0, top: 0 }
const start = (seed: number): State => newGame({ names: ['Alex', 'Sam'], looks: [look, look], start: (['early', 'mid', 'high'] as const)[seed % 3], priority: 'price', parentsTown: 'yishun', seed })

describe('cutscenes', () => {
  it('turns up all through the story, for good and bad outcomes', () => {
    const seen = new Set<string>(['opening'])
    let least = 99
    for (let seed = 1; seed <= 400; seed++) {
      let s = start(seed), r = seed * 7919 + 1, count = 1
      for (let step = 0; step < 400 && s.scene !== 'ending'; step++) {
        expect(still(SCENES[s.scene].place, s, s.scene).cam).toHaveLength(4)
        const open = SCENES[s.scene].choices(s).flatMap((c, i) => (c.off ? [] : [i]))
        const n = choose(s, open[(r = (r * 48271) % 2147483647) % open.length])
        const f = filmFor(s.scene, n.outcome, n.state)
        if (f) {
          seen.add(f); count++
          const shots = film(f, n.state)
          for (const x of shots) { expect(x.secs).toBeGreaterThan(2); expect(`${x.line}${x.by ?? ''}`).not.toMatch(/undefined|NaN/) }
          expect(shots.reduce((t, x) => t + x.secs, 0)).toBeLessThan(25)
        }
        s = n.state
      }
      least = Math.min(least, count)
    }
    expect([...seen].sort()).toEqual(['apart', 'booked', 'build', 'finale', 'keys', 'letter', 'lose', 'missed', 'opening', 'over', 'reno', 'wedding', 'win'])
    expect(least).toBeGreaterThanOrEqual(4)
  })
  it('plays the ballot cutscene that matches the result', () => {
    const s = start(1)
    expect(filmFor('size', { next: 'won' }, s)).toBe('win')
    expect(filmFor('size', { next: 'lost' }, s)).toBe('lose')
    expect(filmFor('size', { next: 'launch' }, s)).toBeNull()
  })
})
