import { describe, expect, it } from 'vitest'
import { newGame, type Priority, type Start, type State } from '../src/engine/state'
import { PROJECTS } from '../src/facts'
import { checklist, fit } from '../src/story/ending'
import { choose, SCENES } from '../src/story'
import { TERMS } from '../src/story/terms'

const look = { body: 0 as const, skin: 0, hair: 0, top: 0 }
const starts: Start[] = ['early', 'mid', 'high']
const priorities: Priority[] = ['location', 'price', 'speed', 'parents']

const play = (seed: number) => {
  let s: State = newGame({ names: ['Alex', 'Sam'], looks: [look, look], start: starts[seed % 3], priority: priorities[seed % 4], parentsTown: PROJECTS[seed % 6].id, seed })
  let r = seed * 7919 + 1
  const rand = () => ((r = (r * 48271) % 2147483647) / 2147483647)
  const seen: string[] = []
  for (let step = 0; step < 400; step++) {
    if (s.scene === 'ending') return { s, seen }
    const scene = SCENES[s.scene]
    if (!scene) throw new Error(`No scene called ${s.scene}`)
    seen.push(s.scene)
    const text = JSON.stringify([scene.lines(s), scene.choices(s).map(c => [c.label, c.detail])])
    if (/NaN|undefined|Infinity/.test(text)) throw new Error(`Bad text in ${s.scene}: ${text}`)
    const open = scene.choices(s).map((c, i) => (c.off ? -1 : i)).filter(i => i >= 0)
    if (!open.length) throw new Error(`Stuck in ${s.scene} with seed ${seed}`)
    const before = JSON.stringify(s)
    const next = choose(s, open[Math.floor(rand() * open.length)])
    if (JSON.stringify(s) !== before) throw new Error(`${s.scene} changed the old state`)
    if (/NaN|undefined/.test(JSON.stringify(next.outcome))) throw new Error(`Bad outcome from ${s.scene}: ${JSON.stringify(next.outcome)}`)
    s = next.state
    expect(s.cash).toBeGreaterThanOrEqual(0)
    expect(s.cpf).toBeGreaterThanOrEqual(0)
  }
  throw new Error(`Seed ${seed} never ended`)
}

describe('story', () => {
  it('always reaches an ending, whatever you tap', () => {
    const seen = new Set<string>()
    const ends = { bto: 0, resale: 0, apart: 0 }
    let family = 0
    for (let seed = 1; seed <= 1500; seed++) {
      const { s, seen: path } = play(seed)
      path.forEach(x => seen.add(x))
      if (s.apart) ends.apart++
      else {
        ends[s.home!.kind]++
        fit(s)
        expect(s.married).toBe(true)
        expect(s.loanAmount + s.paid).toBeCloseTo(s.home!.price, 0)
      }
      if (s.familyLoan > 0) family++
      expect(checklist(s).length).toBeGreaterThan(5)
    }
    expect(Object.keys(SCENES).filter(x => !seen.has(x))).toEqual([])
    expect(Math.min(...Object.values(ends))).toBeGreaterThan(0)
    console.log(ends, { family })
  })
  it('ignores a choice that is switched off', () => {
    const s = { ...newGame({ names: ['', ''], looks: [look, look], start: 'early', priority: 'price', parentsTown: 'yishun', seed: 3 }), scene: 'launch', cpf: 0, hfe: { month: 0, income: 6000, youngest: 25 }, month: 1 } as State
    const i = SCENES.launch.choices(s).findIndex(c => c.label.startsWith('Toa Payoh'))
    expect(SCENES.launch.choices(s)[i].off).toBeTruthy()
    expect(choose(s, i).state).toBe(s)
    expect(s.names).toEqual(['Alex', 'Sam'])
  })
  it('blocks a couple who go over the income ceiling, then lets them buy resale', () => {
    let s: State = { ...newGame({ names: ['A', 'B'], looks: [look, look], start: 'high', priority: 'speed', parentsTown: 'bedok', seed: 5 }), scene: 'letter' }
    s = choose(s, 1).state
    s = choose(s, 0).state
    expect(s.scene).toBe('over')
    s = choose(s, 0).state
    expect(SCENES.resale.choices(s).some(c => !c.off && /room,/.test(c.label))).toBe(true)
  })
  it('links every term to an official page', () => {
    for (const [, , url] of Object.values(TERMS)) expect(url).toMatch(/^https:\/\/www\.(mynicehome|hdb)\.gov\.sg\//)
  })
})
