import type { State } from '../engine/state'
import type { Outcome, Place } from '../story/types'
import { clamp, ease } from './kit'
import { furnish, type SetPiece } from './sets'
import type { Act, Shot } from './stage'

export type FilmName = 'opening' | 'letter' | 'missed' | 'over' | 'win' | 'lose' | 'booked' | 'build' | 'wedding' | 'keys' | 'reno' | 'finale' | 'apart'

/** Which cutscene a choice leads into, if any. */
export const filmFor = (from: string, out: Outcome, after: State): FilmName | null => {
  if (from === 'letter') return out.next === 'letterin' ? 'letter' : out.next === 'over' ? 'over' : 'missed'
  if (from === 'size' && out.next === 'won') return 'win'
  if (from === 'size' && out.next === 'lost') return 'lose'
  if (from === 'won' && out.next === 'sign') return 'booked'
  if (from === 'sign') return 'build'
  if (from === 'ev_wedding') return 'wedding'
  if (from === 'keys' || from === 'resaleloan') return 'keys'
  if (from === 'reno') return 'reno'
  if (out.next === 'ending') return after.apart ? 'apart' : 'finale'
  return null
}

const rise = (u: number, s: SetPiece) => {
  const f = s.parts.frame.children, n = u * 1.25 * f.length
  f.forEach((l, i) => { const k = clamp(n - i); l.visible = k > 0; l.position.y = (1 - ease(k)) * 2 })
  s.parts.built.position.y = -46 * (1 - clamp((u - 0.12) / 0.8)); s.parts.built.visible = u > 0.12
}
const crane = (t: number, s: SetPiece) => { s.parts.jib.rotation.y = -0.2 + Math.sin(t * 0.6) * 0.75; s.parts.hook.position.x = -20 + Math.sin(t * 0.9) * 7; s.parts.mast.visible = true }
const floorAt = (s: State) => /low/i.test(s.home?.floor ?? '') ? 0.2 : /high/i.test(s.home?.floor ?? '') ? 0.85 : 0.52
const covers = (s: SetPiece, asleep: boolean) => { s.parts.quilt.position.y = asleep ? 0.72 : 0.56; s.parts.quilt.position.z = asleep ? -0.36 : -0.45 }
const door = (s: SetPiece, k: number) => { s.parts.door.rotation.y = ease(clamp(k)) * 1.75; s.parts.light.visible = k > 0 }
const PIECES = { none: 0, basic: 3, average: 5, dream: 8 }

export const film = (name: FilmName, s: State): Shot[] => {
  const [me, you] = s.names
  const bed = { a: { at: [-1.13, 0.6, 0], pose: 'lie', mood: 'sleep' }, b: { at: [-0.37, 0.6, 0], pose: 'lie', mood: 'sleep' } } satisfies Record<string, Act>
  const unitY = 0.8 + (3.4 + Math.floor(floorAt(s) * 13) * 2.8 + 1.75) * 0.031
  switch (name) {
    case 'opening': return [
      { set: 'estate', mood: 'dawn', secs: 6, cam: [[46, 52, 92], [-4, 16, -10], [2, 34, 50], [-16, 22, -4]], line: 'Saturday, 7.40 in the morning.', tick: (_, k) => { k.parts.glow.visible = true } },
      { set: 'estate', mood: 'dawn', secs: 3, cut: true, cam: [[2, 34, 50], [-16, 22, -4], [-17, 25.5, 9], [-18.6, 24.7, -2]], tick: (_, k) => { k.parts.glow.visible = true }, line: 'One window has its light on.' },
      { set: 'bedroom', mood: 'dawn', secs: 3.6, cam: [[1.9, 2.3, 2.6], [-0.6, 0.6, -0.8], [1.2, 1.9, 1.6], [-0.7, 0.7, -1]], ...bed, line: 'Bzzt. Bzzt. Bzzt.', tick: (_, k) => covers(k, true) },
      { set: 'bedroom', mood: 'dawn', secs: 4.6, tick: (_, k) => covers(k, true), cam: [[0.7, 1.45, 2.5], [-0.65, 0.95, 0.1], [0.3, 1.4, 2.15], [-0.72, 1, 0.1]], a: { at: [-0.95, 0, 0.42], face: 0.2, pose: 'bedSit', mood: 'calm', carry: 'phone' }, b: { at: [-0.37, 0.6, 0], pose: 'lie', mood: 'sleep' }, thenA: [0.45, { mood: 'wow' }], line: '“WE GOT OUR BTO!!!”', by: 'Your friend from poly' },
      { set: 'bedroom', mood: 'dawn', secs: 5, cam: [[0.7, 1.3, 2.4], [-0.6, 0.95, 0.2], [0.3, 1.25, 2.1], [-0.6, 0.98, 0.2]], a: { at: [-1, 0, 0.42], face: 0.25, pose: 'bedSit', carry: 'phone', look: 0.45, mood: 'calm' }, b: { at: [-0.3, 0, 0.42], face: -0.25, pose: 'sit', look: -0.15, mood: 'calm' }, tick: (_, k) => covers(k, false), line: '“What even is a BTO?”', by: you },
    ]
    case 'letter': return [
      { set: 'living', mood: 'night', secs: 4, cam: [[2, 1.7, 2.5], [0, 0.9, 0], [1.2, 1.5, 2.1], [0, 0.95, 0]], a: { at: [-0.38, 0, -0.33], pose: 'type', mood: 'calm' }, b: { at: [0.38, 0, -0.33], pose: 'sit', look: -0.5, mood: 'calm' }, line: 'Income. CPF. NRIC. Submit.' },
      { set: 'living', mood: 'day', secs: 4.8, cam: [[-0.9, 1.35, 1.9], [0, 1.05, -0.2], [-0.35, 1.25, 1.6], [0, 1.08, -0.2]], a: { at: [-0.38, 0, -0.33], pose: 'type', mood: 'wow' }, b: { at: [0.38, 0, -0.33], pose: 'sit', look: -0.4, mood: 'wow' }, thenA: [0.35, { pose: 'sitCheer', mood: 'smile' }], thenB: [0.42, { pose: 'sitCheer', mood: 'smile' }], line: 'A month later: “You are eligible.”', by: 'HDB' },
    ]
    case 'missed': return [
      { set: 'gallery', mood: 'day', secs: 4, cam: [[3, 2.2, 3.2], [1.2, 1, 0], [2.2, 1.7, 1.9], [1.3, 1, 0]], tick: (_, k) => { k.parts.unit.visible = false }, line: 'Launch week. Everyone is applying.' },
      { set: 'living', mood: 'night', secs: 5, cam: [[0.9, 1.4, 2.1], [-0.1, 0.95, -0.2], [0.5, 1.2, 1.7], [-0.15, 0.95, -0.2]], a: { at: [-0.38, 0, -0.33], pose: 'type', mood: 'wow' }, b: { at: [0.38, 0, -0.33], pose: 'sit', look: -0.5, mood: 'calm' }, thenA: [0.4, { pose: 'sitSad', mood: 'sad' }], thenB: [0.55, { mood: 'sad' }], line: '“HFE letter? Which letter?”', by: me },
    ]
    case 'over': return [
      { set: 'living', mood: 'night', secs: 5, cam: [[-1.2, 1.5, 2.2], [0, 1, -0.2], [-0.6, 1.3, 1.8], [0, 0.98, -0.2]], a: { at: [-0.38, 0, -0.33], pose: 'type', mood: 'wow' }, b: { at: [0.38, 0, -0.33], pose: 'sit', look: -0.5, mood: 'wow' }, thenA: [0.45, { pose: 'sitSad', mood: 'sad' }], thenB: [0.55, { mood: 'sad', pose: 'sitSad' }], line: 'Your income is above the ceiling for a new flat.', by: 'HDB' },
      { set: 'estate', mood: 'rain', secs: 4.2, cam: [[-6, 14, 46], [-10, 14, -4], [-2, 24, 58], [-8, 20, -6]], line: 'One door closes. But these flats already exist.' },
    ]
    case 'win': return [
      { set: 'living', mood: 'dusk', secs: 4, cam: [[1.2, 1.5, 2.6], [0.4, 1.2, 0.9], [0.85, 1.4, 2.05], [0.45, 1.25, 0.9]], a: { at: [0.1, 0, 0.98], face: 0.3, pose: 'phone', carry: 'phone', mood: 'calm' }, b: { at: [0.75, 0, 0.9], face: -0.3, pose: 'stand', look: -0.5, mood: 'calm' }, thenA: [0.6, { mood: 'wow', up: 0.2 }], line: 'An email from HDB. You both stop breathing.' },
      { set: 'estate', mood: 'day', secs: 5.6, fx: 'confetti', cam: [[8.5, 1.9, 24.5], [6, 1.25, 20], [4.2, 1.5, 23.8], [6, 1.35, 20]], a: { at: [5.6, 0.05, 20], face: 0.15, pose: 'cheer', hop: 1 }, b: { at: [6.45, 0.05, 20], face: -0.15, pose: 'cheer', hop: 1 }, line: '“WE GOT A NUMBER!!!”', by: `${me} and ${you}` },
    ]
    case 'lose': return [
      { set: 'living', mood: 'rain', secs: 4.2, cam: [[1.2, 1.5, 2.6], [0.4, 1.2, 0.9], [0.8, 1.4, 2.05], [0.4, 1.2, 0.9]], a: { at: [0.1, 0, 0.98], face: 0.3, pose: 'phone', carry: 'phone', mood: 'calm' }, b: { at: [0.75, 0, 0.9], face: -0.3, pose: 'stand', look: -0.5, mood: 'calm' }, thenA: [0.55, { mood: 'sad' }], thenB: [0.65, { mood: 'sad' }], line: '“Unsuccessful.”', by: 'HDB' },
      { set: 'estate', mood: 'rain', secs: 5.4, fx: 'rain', cam: [[7.6, 1.7, 25], [6, 1.1, 20], [8.6, 2.6, 27.5], [6, 1.4, 20]], a: { at: [5.55, 0.05, 20], face: 0.2, pose: 'sad', mood: 'sad' }, b: { at: [6.4, 0.05, 20], face: -0.35, pose: 'sad', mood: 'sad' }, thenB: [0.55, { pose: 'hug', face: -1.35 }], line: s.tries > 1 ? '“Again.”' : '“It’s okay. We try again.”', by: you },
    ]
    case 'booked': return [
      { set: 'hub', mood: 'day', secs: 4, cam: [[2.2, 1.8, 3], [0, 1, 0], [1.1, 1.5, 2.2], [0, 1.05, -0.1]], a: { at: [-0.4, 0, -0.33], pose: 'sit', look: 0.3 }, b: { at: [0.4, 0, -0.33], pose: 'sit', look: -0.3 }, thenA: [0.5, { pose: 'sitCheer', mood: 'wow' }], thenB: [0.58, { pose: 'sitCheer' }], line: '“This one. We want this one.”', by: me },
      { set: 'gallery', mood: 'day', secs: 5, cam: [[2.9, 1.9, 2.5], [1.3, 1.2, -0.2], [1.75, unitY + 0.1, 0.8], [1.33, unitY, -0.2]], line: `${s.home?.floor ?? 'Your unit'}. ${s.home?.name ?? ''}, ${s.home?.town ?? ''}.`, tick: (u, k, t) => { const m = k.parts.unit; m.visible = u > 0.25; m.position.y = unitY; m.scale.setScalar(1 + Math.sin(t * 6) * 0.16) } },
    ]
    case 'build': return [
      { set: 'site', mood: 'day', secs: 4.2, cam: [[-9.5, 1.9, 10.5], [-4.6, 2.6, 0], [-10.5, 2.4, 14], [-1.5, 4.6, -5]], a: { at: [-6.1, 0.03, 4.4], face: 2.7, pose: 'point' }, b: { at: [-5.1, 0.03, 4.5], face: 3.5, pose: 'stand' }, line: '“It’s a hole.”  “It’s OUR hole.”', by: `${me} and ${you}`, tick: (_, k, t) => { rise(0.16, k); crane(t, k) } },
      { set: 'site', mood: 'day', secs: 8.5, cam: [[-22, 13, 50], [0, 15, -12], [26, 24, 74], [2, 27, -13]], line: 'And then you wait. Floor by floor.', tick: (u, k, t) => { rise(u * 0.62, k); crane(t, k) } },
    ]
    case 'wedding': return [
      { set: 'estate', mood: 'dusk', secs: 5.4, fx: 'confetti', cam: [[8.8, 2, 25.5], [6, 1.2, 20], [6.4, 1.45, 23.6], [6, 1.25, 20]], a: { at: [5.62, 0.05, 20], face: 0.6, pose: 'hold', carry: 'flowers', look: 0.4 }, b: { at: [6.42, 0.05, 20], face: -0.6, pose: 'hold', carry: 'flowers', look: -0.4 }, thenA: [0.5, { pose: 'cheer', hop: 0.8, face: 0.15, look: 0 }], thenB: [0.5, { pose: 'cheer', hop: 0.8, face: -0.15, look: 0 }], line: `${me} and ${you}, married.`, tick: (_, k) => { k.parts.arch.visible = true } },
      { set: 'kopitiam', mood: 'dusk', secs: 3.6, fx: 'confetti', cam: [[1.7, 1.6, 3.2], [0, 1, 0.3], [0.9, 1.35, 2.7], [0, 1, 0.3]], a: { at: [-0.72, 0, 0.35], face: 0.9, pose: 'sitDrink', carry: 'cup' }, b: { at: [0.72, 0, 0.35], face: -0.9, pose: 'sitDrink', carry: 'cup' }, line: 'First toast as a family: two kopis.' },
    ]
    case 'keys': return [
      ...(s.home?.kind === 'bto' ? [{ set: 'site', mood: 'dawn', secs: 4.2, cam: [[-26, 6, 36], [0, 18, -12], [-10, 10, 46], [0, 23, -13]], line: `${s.home.name} is finished.`, tick: (_: number, k: SetPiece) => { rise(1, k); k.parts.frame.children.forEach(l => { l.visible = false }); k.parts.mast.visible = false } } satisfies Shot] : []),
      { set: 'corridor', mood: 'day', secs: 4, cam: [[0.4, 1.7, 0.85], [-3.2, 1.05, 0], [2.3, 1.6, 0.95], [-1, 1.1, -0.1]], a: { at: [-3.4, 0, 0.15], face: Math.PI / 2, pose: 'hold', carry: 'key', to: [-0.35, 0, 0.1] }, b: { at: [-4.3, 0, 0.3], face: Math.PI / 2, pose: 'stand', to: [-1.15, 0, 0.3] }, line: 'You count the doors.', tick: (_, k) => door(k, 0) },
      { set: 'corridor', mood: 'day', secs: 5.2, cam: [[1.5, 1.6, 1.25], [0, 1.1, -0.6], [0.95, 1.45, 1.35], [0, 1.15, -0.7]], a: { at: [0.25, 0, -0.25], face: Math.PI - 0.1, pose: 'reach', carry: 'key', look: -0.2 }, b: { at: [-0.55, 0, 0.05], face: Math.PI - 0.5, pose: 'stand' }, thenA: [0.62, { pose: 'cheer', hop: 0.6 }], thenB: [0.68, { pose: 'cheer', hop: 0.6 }], line: 'Click.', tick: (u, k) => door(k, (u - 0.3) / 0.35) },
      { set: 'flat', mood: 'day', secs: 4.4, cam: [[0.3, 1.5, 3.4], [0, 1.2, -1], [0.9, 1.6, 2.7], [0.1, 1.15, -0.6]], a: { at: [-0.5, 0, 1.4], face: Math.PI, pose: 'stand', to: [-0.5, 0, -0.5] }, b: { at: [0.5, 0, 1.6], face: Math.PI, pose: 'stand', to: [0.5, 0, -0.2] }, thenA: [0.55, { pose: 'hips', face: 0.3 }], thenB: [0.6, { pose: 'cheer', hop: 0.7, face: -0.2 }], line: '“It’s ours. It’s actually ours.”', by: you },
    ]
    case 'reno': {
      const n = PIECES[s.reno]
      if (!n) return [{ set: 'flat', mood: 'night', secs: 5, cam: [[1.6, 1.7, 3], [0, 0.7, 0], [0.9, 1.4, 2.4], [0, 0.7, 0]], a: { at: [-0.45, 0, 0.1], face: 0.3, pose: 'floor' }, b: { at: [0.45, 0, 0.1], face: -0.3, pose: 'floor' }, line: 'No sofa. No lights. No problem.' }]
      return [{ set: 'flat', mood: 'day', secs: 3 + n * 0.75, cam: [[2.2, 2.3, 3.4], [-0.1, 1, -0.6], [-0.6, 1.9, 3.7], [0.25, 1, -0.8]], a: { at: [0.35, 0, 0.5], face: -2.6, pose: 'point', look: 0.3 }, b: { at: [1.15, 0, 0.55], face: -2.6, pose: 'hips' }, thenA: [0.82, { pose: 'cheer', hop: 0.7, face: 0, look: 0 }], thenB: [0.86, { pose: 'cheer', hop: 0.7, face: -0.2 }], line: s.reno === 'dream' ? '“The kitchen first. No, the sofa. No, everything.”' : 'Piece by piece, it starts to look like home.', by: s.reno === 'dream' ? me : undefined, furniture: 0, tick: (u, k) => furnish(k, clamp(u / 0.8) * n) }]
    }
    case 'finale': return [
      { set: 'flat', mood: 'night', secs: 5, furniture: PIECES[s.reno], cam: [[1.4, 1.5, 2.9], [0, 0.75, 0.2], [0.9, 1.2, 2.3], [0, 0.72, 0.2]], a: { at: [-0.55, 0, 0.2], face: 0.6, pose: 'floor', look: 0.3 }, b: { at: [0.55, 0, 0.2], face: -0.6, pose: 'floor', look: -0.3 }, line: '“You explain. You are the expert now.”', by: you, tick: (_, k) => { k.parts.noodles.visible = true } },
      { set: 'estate', mood: 'night', secs: 7, cam: [[-17.6, 25.2, 7], [-18.6, 24.7, -2], [16, 40, 84], [-10, 20, -10]], line: `${s.home?.town ?? 'Singapore'}. One of those windows is yours.`, tick: (u, k, t) => { k.parts.glow.visible = true; k.parts.glow.scale.setScalar(1 + clamp((u - 0.45) * 3) * (0.75 + Math.sin(t * 4) * 0.25)) } },
    ]
    case 'apart': return [
      { set: 'kopitiam', mood: 'rain', secs: 4.4, cam: [[0, 1.6, 3.6], [0, 0.95, 0.3], [0, 1.5, 3.1], [0, 0.95, 0.3]], a: { at: [-0.72, 0, 0.35], face: 0.5, pose: 'sitSad', mood: 'sad' }, b: { at: [0.72, 0, 0.35], face: -0.5, pose: 'sitSad', mood: 'sad' }, line: '“I don’t think I want this any more.”', by: you },
      { set: 'estate', mood: 'rain', secs: 5.6, fx: 'rain', cam: [[6, 2, 27], [6, 1.3, 20], [6, 5, 34], [6, 1.6, 18]], a: { at: [5.5, 0.05, 20], face: -Math.PI / 2, pose: 'sad', mood: 'sad', to: [2.2, 0.05, 20] }, b: { at: [6.5, 0.05, 20], face: Math.PI / 2, pose: 'sad', mood: 'sad', to: [9.8, 0.05, 20] }, line: 'Two people, two ways home.' },
    ]
  }
}

/** The living picture beside the choices. */
export const still = (place: Place, s: State, scene = ''): Shot => {
  const sad = scene === 'lost' || scene === 'over' || scene === 'ev_jobloss' || scene === 'strain' || scene === 'ev_parent'
  const mood = sad ? 'sad' as const : 'smile' as const, base = { secs: 1e9 }
  switch (place) {
    case 'bedroom': return { ...base, set: 'bedroom', mood: 'dawn', cam: [[0.9, 1.4, 2.7], [-0.45, 0.95, 0.1], [0.5, 1.35, 2.6], [-0.5, 0.95, 0.1]], a: { at: [-1, 0, 0.42], face: 0.25, pose: 'bedSit', carry: 'phone', mood }, b: { at: [-0.25, 0, 0.42], face: -0.2, pose: 'sit', look: -0.2, mood }, tick: (_, k) => covers(k, false) }
    case 'kopitiam': return { ...base, set: 'kopitiam', mood: sad ? 'rain' : 'day', cam: [[0.9, 1.6, 3.5], [0, 1.05, 0.2], [0.3, 1.55, 3.4], [0, 1.05, 0.2]], a: { at: [-0.72, 0, 0.35], face: 0.7, pose: sad ? 'sitSad' : 'sit', look: 0.2, mood }, b: { at: [0.72, 0, 0.35], face: -0.7, pose: sad ? 'sitSad' : 'sitDrink', carry: sad ? undefined : 'cup', look: -0.2, mood }, tick: (_, k, t) => { k.parts.fan.rotation.y = t * 3 } }
    case 'desk': return { ...base, set: 'living', mood: 'night', cam: [[0.9, 1.5, 2.5], [0, 1, -0.1], [0.4, 1.45, 2.4], [0, 1, -0.1]], a: { at: [-0.38, 0, -0.33], pose: 'type', mood }, b: scene === 'ev_jobloss' ? undefined : { at: [0.38, 0, -0.33], pose: 'sit', look: -0.5, mood } }
    case 'phone': return { ...base, set: 'living', mood: 'night', cam: [[1, 1.5, 2.9], [0.4, 1.1, 0.9], [0.6, 1.45, 2.8], [0.4, 1.1, 0.9]], a: { at: [0.05, 0, 0.98], face: 0.2, pose: 'phone', carry: 'phone', mood: 'sad' }, b: { at: [0.8, 0, 0.9], face: -0.3, pose: 'sad', mood: 'sad' } }
    case 'gallery': return { ...base, set: 'gallery', mood: 'day', cam: [[0.8, 1.8, 3.6], [0.35, 1.05, 0], [1.3, 1.75, 3.5], [0.4, 1.05, 0]], a: { at: [-1.15, 0, 0.3], face: 0.8, pose: 'hips' }, b: { at: [-0.35, 0, 0.2], face: 0.9, pose: 'point' }, tick: (_, k) => { k.parts.unit.visible = false } }
    case 'hub': return { ...base, set: 'hub', mood: 'day', cam: [[1.1, 1.6, 3], [0, 1.05, -0.1], [0.6, 1.55, 2.9], [0, 1.05, -0.1]], a: { at: [-0.4, 0, -0.33], pose: 'sit', look: 0.2 }, b: { at: [0.4, 0, -0.33], pose: 'sit', look: -0.3 } }
    case 'site': return { ...base, set: 'site', mood: scene === 'ev_delay' ? 'rain' : 'day', cam: [[-3, 1.9, 11.5], [-4, 3.4, -4], [-2, 2, 11.7], [-3.6, 3.4, -4]], a: { at: [-4.9, 0.03, 6.2], face: 2.7, pose: 'point' }, b: { at: [-3.9, 0.03, 6.3], face: 3.4, pose: 'stand' }, tick: (_, k, t) => { rise(scene === 'ev_delay' ? 0.45 : 0.18, k); crane(t, k) } }
    case 'corridor': return { ...base, set: 'corridor', mood: 'day', cam: [[1.9, 1.6, 1.3], [-0.1, 1.05, -0.4], [1.7, 1.55, 1.35], [-0.1, 1.05, -0.4]], a: { at: [-0.95, 0, 0.05], face: 0.9, pose: 'hips' }, b: { at: [-0.15, 0, -0.1], face: 0.7, pose: 'stand' }, tick: (_, k) => door(k, 1) }
    case 'empty': return { ...base, set: 'flat', mood: 'day', furniture: 0, cam: [[1.2, 1.7, 3.2], [0, 1, 0], [0.7, 1.65, 3.1], [0, 1, 0]], a: { at: [-0.5, 0, 0.1], face: 0.2, pose: 'hips', up: 0.1 }, b: { at: [0.4, 0, 0.1], face: -0.3, pose: 'point' } }
    case 'home': return { ...base, set: 'flat', mood: 'night', furniture: PIECES[s.reno], cam: [[1.1, 1.5, 3.1], [0, 0.85, 0.1], [0.6, 1.45, 3], [0, 0.85, 0.1]], a: { at: [-0.55, 0, 0.2], face: 0.5, pose: 'floor' }, b: { at: [0.55, 0, 0.2], face: -0.5, pose: 'floor' }, tick: (_, k) => { k.parts.noodles.visible = true } }
  }
}
export const coverShot: Shot = { set: 'estate', mood: 'dawn', secs: 1e9, cam: [[8.6, 1.5, 26.4], [5.5, 2.3, 18], [7.8, 1.6, 26.7], [5.5, 2.3, 18]], a: { at: [5.5, 0.05, 21.6], face: 0.3, pose: 'point' }, b: { at: [6.5, 0.05, 21.6], face: 0.1, pose: 'hips' }, tick: (_, k) => { k.parts.glow.visible = true } }
export const setupShot: Shot = { set: 'estate', mood: 'day', secs: 1e9, cam: [[6.5, 1.4, 24.9], [6, 0.86, 20], [5.6, 1.4, 24.9], [6, 0.86, 20]], fov: 26, a: { at: [5.5, 0.05, 20], face: 0.1, pose: 'stand' }, b: { at: [6.5, 0.05, 20], face: -0.1, pose: 'hips' } }
