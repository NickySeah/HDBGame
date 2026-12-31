import * as THREE from 'three'
import type { Look } from '../engine/state'
import { HAIR, SKINS, TOPS } from '../ui/palette'
import { ball, box, cyl, group, mat, mesh } from './kit'

/** Arms are [forward, outward, elbow]. Legs are [hip, knee]. Forward and bent are negative for arms and hips. */
interface Pose { l: [number, number, number]; r: [number, number, number]; ll: [number, number]; rl: [number, number]; body?: number; head?: number; y?: number; tilt?: number }
const legs: Pick<Pose, 'll' | 'rl'> = { ll: [0, 0], rl: [0, 0] }
const seat: Pick<Pose, 'll' | 'rl' | 'y'> = { ll: [-1.5, 1.45], rl: [-1.5, 1.45], y: -0.17 }
export const POSES = {
  stand: { l: [0.05, 0.13, -0.2], r: [0.05, 0.13, -0.2], ...legs },
  phone: { l: [0.05, 0.13, -0.2], r: [-0.75, -0.12, -1.55], ...legs, head: 0.32, body: 0.04 },
  cheer: { l: [-2.75, 0.35, -0.25], r: [-2.75, 0.35, -0.25], ...legs, head: -0.18 },
  sad: { l: [-0.05, 0.05, -0.08], r: [-0.05, 0.05, -0.08], ...legs, body: 0.12, head: 0.28 },
  hug: { l: [-1.15, -0.1, -0.75], r: [-1.15, -0.1, -0.75], ...legs, head: 0.12, body: 0.06 },
  reach: { l: [0.05, 0.13, -0.2], r: [-1.35, 0, -0.15], ...legs, body: 0.05 },
  hold: { l: [0.05, 0.13, -0.2], r: [-1.25, -0.1, -0.85], ...legs },
  point: { l: [0.05, 0.13, -0.2], r: [-1.75, 0.25, -0.05], ...legs, head: -0.15 },
  hips: { l: [0.35, 0.75, -1.5], r: [0.35, 0.75, -1.5], ...legs, head: -0.08 },
  sit: { l: [-0.55, 0.06, -0.55], r: [-0.55, 0.06, -0.55], ...seat },
  sitPhone: { l: [-0.5, 0.05, -0.5], r: [-0.75, -0.12, -1.5], ...seat, head: 0.32 },
  sitDrink: { l: [-0.75, 0, -0.75], r: [-0.95, -0.1, -1.15], ...seat },
  type: { l: [-0.8, -0.06, -0.75], r: [-0.8, -0.06, -0.75], ...seat, head: 0.18, body: 0.06 },
  sitSad: { l: [-0.75, -0.05, -0.6], r: [-0.75, -0.05, -0.6], ...seat, head: 0.27, body: 0.14 },
  sitCheer: { l: [-2.7, 0.35, -0.2], r: [-2.7, 0.35, -0.2], ...seat, head: -0.15 },
  floor: { l: [-0.6, 0.05, -0.95], r: [-0.85, -0.05, -1.35], ll: [-1.45, 1.9], rl: [-1.45, 1.9], y: -0.5 },
  bedSit: { l: [-0.35, 0.1, -0.5], r: [-0.8, -0.1, -1.5], ll: [-1.5, 0.05], rl: [-1.5, 0.05], y: -0.02, head: 0.25 },
  lie: { l: [0.02, 0.1, -0.1], r: [0.02, 0.1, -0.1], ...legs, tilt: -Math.PI / 2 },
} satisfies Record<string, Pose>
export type PoseName = keyof typeof POSES
export type Prop = 'phone' | 'key' | 'cup' | 'flowers'
export type Face = 'smile' | 'sad' | 'wow' | 'sleep' | 'calm'

export class Person {
  root = new THREE.Group()
  private tiltG = new THREE.Group(); private hips = new THREE.Group(); private torso = new THREE.Group(); head = new THREE.Group()
  private arms: THREE.Group[] = []; private elbows: THREE.Group[] = []; private thighs: THREE.Group[] = []; private knees: THREE.Group[] = []
  private eyes: THREE.Object3D[] = []; private brows: THREE.Object3D[] = []; private mouths = {} as Record<Face, THREE.Object3D>
  hand = new THREE.Group()
  private phone: THREE.Object3D; private key: THREE.Object3D; private cup: THREE.Object3D; private flowers: THREE.Object3D
  pose: PoseName = 'stand'; face: Face = 'calm'; walking = false; hop = 0; lookY = 0; lookX = 0
  private t = Math.random() * 9; private now = { y: 0, body: 0, head: 0, tilt: 0 }

  constructor(look: Look) {
    const skin = mat(SKINS[look.skin]), hair = mat(HAIR[look.hair]), top = mat(TOPS[look.top]), pants = mat(look.top === 0 ? '#33489c' : '#2b3566'), dark = mat('#221c22')
    const { tiltG, hips, torso, head } = this
    this.root.add(tiltG); tiltG.add(hips); hips.position.y = 0.66; hips.add(torso)
    // Body: a soft bell shape
    const pts = [[0, -0.09], [0.15, -0.08], [0.185, 0], [0.18, 0.12], [0.195, 0.28], [0.19, 0.37], [0.13, 0.43], [0.06, 0.45], [0, 0.45]].map(p => new THREE.Vector2(p[0], p[1]))
    const bodyMesh = mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(24), 28), top); bodyMesh.scale.z = 0.8; torso.add(bodyMesh)
    const hip = ball(0.17, pants, [0, -0.04, 0], [1.03, 0.72, 0.86]); hips.add(hip)
    torso.add(cyl(0.062, 0.07, 0.14, skin, [0, 0.47, 0]))
    // Head
    head.position.y = 0.5; torso.add(head)
    head.add(ball(0.235, skin, [0, 0.22, 0], [0.95, 1.03, 0.92]))
    for (const x of [-1, 1]) {
      head.add(ball(0.045, skin, [x * 0.222, 0.2, 0], [0.55, 1, 0.8]))
      const eye = group([x * 0.083, 0.225, 0.2], ball(0.026, dark, [0, 0, 0], [1, 1.25, 0.5]), ball(0.008, mat('#fff'), [0.008, 0.012, 0.012])); this.eyes.push(eye)
      const brow = box(0.062, 0.013, 0.012, hair, [x * 0.085, 0.295, 0.198], 0.005); this.brows.push(brow)
      const blush = ball(0.032, mat('#ef8f7a'), [x * 0.135, 0.15, 0.171], [1, 0.6, 0.25]); blush.castShadow = false
      head.add(eye, brow, blush)
    }
    head.add(ball(0.02, skin, [0, 0.18, 0.222]))
    const arc = (r: number, len: number, flip: boolean) => mesh(new THREE.TorusGeometry(r, 0.0085, 8, 20, len), dark, [0, 0, 0], [0, 0, flip ? (Math.PI - len) / 2 : Math.PI + (Math.PI - len) / 2])
    this.mouths = { smile: group([0, 0.142, 0.202], arc(0.05, 2.3, false)), sad: group([0, 0.082, 0.203], arc(0.042, 2, true)), wow: group([0, 0.108, 0.203], ball(0.036, mat('#7a2a2a'), [0, 0, 0], [1, 1.15, 0.3])), sleep: group([0, 0.115, 0.206], ball(0.013, dark, [0, 0, 0], [1.2, 0.8, 0.4])), calm: group([0, 0.155, 0.202], arc(0.06, 1.2, false)) }
    head.add(...Object.values(this.mouths))
    this.makeHair(look.hair, hair)
    // Limbs
    const limb = (r: number, len: number, m: THREE.Material) => mesh(new THREE.CapsuleGeometry(r, len, 6, 14), m, [0, -len / 2, 0])
    for (const x of [1, -1]) {
      const arm = group([x * 0.185, 0.37, 0], ball(0.066, top), limb(0.056, 0.2, top)), elbow = group([0, -0.21, 0], limb(0.044, 0.17, skin), ball(0.054, skin, [0, -0.21, 0]))
      arm.add(elbow); torso.add(arm); this.arms.push(arm); this.elbows.push(elbow)
      if (x === -1) { this.hand.position.set(0, -0.23, 0.03); elbow.add(this.hand) }
      const thigh = group([x * 0.085, -0.03, 0], limb(0.078, 0.26, pants)), knee = group([0, -0.28, 0], limb(0.066, 0.24, pants), box(0.12, 0.08, 0.21, mat('#fff'), [0, -0.3, 0.035], 0.035))
      thigh.add(knee); hips.add(thigh); this.thighs.push(thigh); this.knees.push(knee)
    }
    this.phone = group([0, -0.03, 0.03], box(0.085, 0.17, 0.014, '#15204a', [0, 0, 0], 0.012), box(0.073, 0.15, 0.004, mat('#cfe0ff', 1.4), [0, 0, -0.009], 0.002))
    this.key = group([0, -0.06, 0.03], mesh(new THREE.TorusGeometry(0.035, 0.009, 8, 20), mat('#ffc83d', 0.4)), box(0.018, 0.12, 0.01, mat('#ffc83d', 0.4), [0, -0.09, 0], 0.004), box(0.045, 0.016, 0.01, mat('#ffc83d', 0.4), [0.018, -0.13, 0], 0.004))
    this.cup = group([0, -0.02, 0.07], cyl(0.05, 0.038, 0.09, '#fff'), cyl(0.045, 0.045, 0.005, '#5a2c18', [0, 0.044, 0]))
    this.cup.rotation.x = 1.9
    this.flowers = group([0, 0, 0.06], cyl(0.02, 0.012, 0.16, '#3f8f5a', [0, -0.02, 0]))
    for (let i = 0; i < 9; i++) this.flowers.add(ball(0.038, ['#f6a9bb', '#fff', '#ffc83d'][i % 3], [Math.cos(i * 2.4) * 0.018 * Math.sqrt(i) * 1.2, 0.08 + (i % 3) * 0.015, Math.sin(i * 2.4) * 0.018 * Math.sqrt(i) * 1.2]))
    this.flowers.rotation.x = 1.9
    this.hand.add(this.phone, this.key, this.cup, this.flowers); this.carry(null)
    this.snap()
  }
  private makeHair(style: number, m: THREE.Material) {
    const cap = (cut: number, s = 1) => { const o = mesh(new THREE.SphereGeometry(0.25 * s, 28, 20, 0, Math.PI * 2, 0, cut), m, [0, 0.235, -0.012], [-0.42, 0, 0]); o.scale.set(0.98, 1.04, 0.98); return o }
    const h = this.head
    if (style === 0) { h.add(cap(1.5)); for (let i = 0; i < 6; i++) h.add(ball(0.07, m, [-0.13 + i * 0.052, 0.415 - Math.abs(i - 2) * 0.012, 0.115], [1, 0.62, 0.9])) }
    if (style === 1) { h.add(cap(1.62, 1.02), box(0.45, 0.46, 0.17, m, [0, 0.06, -0.14], 0.08), ball(0.13, m, [-0.1, 0.385, 0.12], [1.2, 0.5, 0.7]), ball(0.13, m, [0.12, 0.38, 0.11], [1, 0.5, 0.7])); for (const x of [-1, 1]) h.add(box(0.07, 0.36, 0.13, m, [x * 0.215, 0.12, -0.03], 0.034)) }
    if (style === 2) { h.add(cap(1.5)); const r = 0.225; for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 1 - i / 26 * 0.95, q = Math.sqrt(1 - y * y); const z = Math.sin(a) * q * r; if (y < 0.62 && z > 0.04) continue; h.add(ball(0.075, m, [Math.cos(a) * q * r, 0.25 + y * r, z - 0.015])) } }
    if (style === 3) { h.add(cap(1.56), ball(0.105, m, [0, 0.52, -0.07]), ball(0.12, m, [-0.08, 0.4, 0.1], [1.2, 0.45, 0.8]), ball(0.12, m, [0.1, 0.395, 0.1], [1.1, 0.45, 0.8])) }
  }
  carry(what: Prop | null) { this.phone.visible = what === 'phone'; this.key.visible = what === 'key'; this.cup.visible = what === 'cup'; this.flowers.visible = what === 'flowers' }
  /** Jump straight into the pose, for the first frame of a shot. */
  snap() { this.update(100) }
  update(dt: number) {
    this.t += Math.min(dt, 0.1)
    const p: Pose = POSES[this.pose], t = this.t, k = 1 - Math.exp(-dt * 8)
    const to = (o: THREE.Euler, a: 'x' | 'y' | 'z', v: number) => { o[a] += (v - o[a]) * k }
    const w = this.walking ? Math.sin(t * 8.5) : 0, breathe = Math.sin(t * 2.1) * 0.012
    const arm = [p.l, p.r]
    for (const i of [0, 1]) {
      const s = i ? -1 : 1, a = arm[i], swing = this.walking && (a[0] > -0.4) ? -s * w * 0.55 : 0
      const wave = this.hop ? Math.sin(t * 11 + i) * 0.14 : 0
      to(this.arms[i].rotation, 'x', a[0] + swing); to(this.arms[i].rotation, 'z', s * (a[1] + breathe + wave)); to(this.elbows[i].rotation, 'x', a[2])
      const l = i ? p.rl : p.ll
      to(this.thighs[i].rotation, 'x', l[0] + s * w * 0.6); to(this.knees[i].rotation, 'x', l[1] + (this.walking ? Math.max(0, -s * Math.cos(t * 8.5)) * 0.7 : 0))
    }
    const n = this.now
    n.y += ((p.y ?? 0) - n.y) * k; n.tilt += ((p.tilt ?? 0) - n.tilt) * k; n.body += ((p.body ?? 0) - n.body) * k; n.head += ((p.head ?? 0) - n.head) * k
    this.tiltG.position.y = n.y + (this.walking ? Math.abs(w) * 0.025 : 0) + (this.hop ? Math.abs(Math.sin(t * 6.5)) * 0.17 * this.hop : 0)
    this.tiltG.rotation.x = n.tilt
    this.torso.rotation.x = n.body; this.torso.scale.y = 1 + breathe * 0.5
    to(this.head.rotation, 'y', this.lookY); this.head.rotation.x = n.head + this.lookX + breathe; this.head.rotation.z = Math.sin(t * 0.8) * 0.025
    const shut = this.face === 'sleep' || t % 3.7 < 0.11
    this.eyes.forEach(e => { e.scale.y = shut ? 0.12 : this.face === 'wow' ? 1.25 : 1 })
    this.brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * (this.face === 'sad' ? -0.38 : 0.08); b.position.y = this.face === 'wow' ? 0.325 : 0.298 })
    for (const [f, m] of Object.entries(this.mouths)) m.visible = f === this.face
  }
}
