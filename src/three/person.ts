import * as THREE from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { Look } from '../engine/state'
import { SKIN_TINTS, TOPS } from '../ui/palette'
import { color, data, model } from './assets'

type D = [number, number, number]
/** Where the upper arm, forearm, thigh and shin of the LEFT side point, as [out, up, forward]. The right side mirrors them unless given. */
interface Pose { arm: [D, D]; armR?: [D, D]; leg?: [D, D]; legR?: [D, D]; lean?: number; head?: number; hips?: number; curl?: number; lie?: boolean; palm?: number }
const REST: [D, D] = [[0.16, -1, 0], [0.08, -1, 0.16]], LEGS: [D, D] = [[0.09, -1, 0.02], [0.02, -1, -0.03]]
const SEAT: { leg: [D, D]; hips: number } = { leg: [[0.13, -0.1, 1], [0.02, -1, 0.04]], hips: 0.53 }
const LAP: [D, D] = [[0.2, -1, 0.3], [-0.22, -0.2, 1]]
export const POSES = {
  stand: { arm: REST },
  phone: { arm: REST, armR: [[0.12, -1, 0.22], [-0.42, 0.55, 0.75]], head: 0.3 },
  cheer: { arm: [[0.55, 1, 0.12], [0.12, 1, 0.1]], head: -0.16, curl: 1.1 },
  sad: { arm: [[0.1, -1, 0.04], [0, -1, 0.12]], lean: 0.12, head: 0.38 },
  hug: { arm: [[0.25, -0.5, 1], [-0.55, 0.12, 1]], head: 0.1, lean: 0.06 },
  reach: { arm: REST, armR: [[0.02, -0.45, 1], [-0.05, 0.02, 1]], lean: 0.05, head: 0.15 },
  hold: { arm: REST, armR: [[0.1, -1, 0.2], [-0.2, 0.35, 1]] },
  point: { arm: REST, armR: [[0.25, 0.16, 1], [0.12, 0.2, 1]], head: -0.08 },
  hips: { arm: [[0.98, -1, -0.34], [-0.6, -0.82, 0.38]], curl: 0.9 },
  sit: { arm: LAP, ...SEAT },
  sitPhone: { arm: LAP, armR: [[0.12, -1, 0.3], [-0.45, 0.4, 0.9]], ...SEAT, head: 0.3 },
  sitDrink: { arm: LAP, armR: [[0.22, -0.7, 0.6], [-0.35, 0.62, 0.62]], ...SEAT },
  type: { arm: [[0.14, -1, 0.42], [-0.2, 0.0, 1]], ...SEAT, head: 0.16, lean: 0.08 },
  sitSad: { arm: LAP, ...SEAT, head: 0.42, lean: 0.16 },
  sitCheer: { arm: [[0.55, 1, 0.12], [0.12, 1, 0.1]], ...SEAT, head: -0.14, curl: 1.1 },
  floor: { arm: [[0.22, -1, 0.35], [-0.35, 0, 1]], armR: [[0.16, -1, 0.35], [-0.35, 0.3, 1]], leg: [[0.85, 0.1, 0.9], [-1, -0.16, 0.15]], hips: 0.13 },
  bedSit: { arm: LAP, armR: [[0.12, -1, 0.3], [-0.45, 0.4, 0.9]], ...SEAT, hips: 0.56, head: 0.28 },
  lie: { arm: [[0.22, -1, -0.05], [0.04, -1, -0.02]], lie: true, head: 0.12 },
} satisfies Record<string, Pose>
export type PoseName = keyof typeof POSES
export type Prop = 'phone' | 'key' | 'cup' | 'flowers'
export type Face = 'smile' | 'sad' | 'wow' | 'sleep' | 'calm'

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), q = new THREE.Quaternion()
const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o)
interface Limb { bone: THREE.Bone; rest: THREE.Quaternion; dir: THREE.Vector3; now: THREE.Vector3 }

/** What people are made of. Loaded once, then shared. */
const parts = async (b: 'm' | 'f', hair: number) => {
  const [body, skin, top, jeans, cloth, shoes, eyes, brow, lash, teeth, hairMap] = await Promise.all([model(b), color(`${b}_skin`), color(`${b}_top`), color(`${b}_jeans`), data(`${b}_cloth_n`), color('shoes'), color('eyes'), color(`${b}_brow`), color(`${b}_lash`), color('teeth'), hair === 2 ? null : color(`hair${hair}`)])
  return { body, skin, top, jeans, cloth, shoes, eyes, brow, lash, teeth, hairMap }
}

export class Person {
  root = new THREE.Group()
  hand = new THREE.Group()
  private top: THREE.MeshStandardMaterial; private own: string
  pose: PoseName = 'stand'; face: Face = 'calm'; walking = false; hop = 0; lookY = 0; lookX = 0
  private rig = new THREE.Group(); private bones: Record<string, THREE.Bone> = {}; private rest: Record<string, THREE.Quaternion> = {}
  private limbs: Record<string, Limb> = {}; private morphs: THREE.Mesh[] = []; private legs: THREE.Mesh[] = []; private faces: Record<string, number> = { smile: 0, sad: 0, wow: 0, blink: 0 }
  private hipY = 0.9; private t = Math.random() * 9; private now = { hips: 0.9, lean: 0, head: 0, lie: 0, curl: 0.3, y: 0, x: 0 }
  private props: Record<Prop, THREE.Object3D>; private fingers: { b: THREE.Bone; q: THREE.Quaternion; axis: THREE.Vector3; k: number }[] = []

  static async make(look: Look) { return new Person(look, await parts(look.body ? 'f' : 'm', look.hair)) }

  private constructor(look: Look, p: Awaited<ReturnType<typeof parts>>) {
    const body = clone(p.body); this.rig.add(body); this.root.add(this.rig)
    const size = look.body ? 1.05 : 1.03; body.scale.multiplyScalar(size)
    const tone = new THREE.Color(SKIN_TINTS[look.skin]), hairMat = std({ map: p.hairMap, color: p.hairMap ? '#fff' : '#17120f', roughness: 0.5, side: THREE.DoubleSide, alphaTest: p.hairMap ? 0.42 : 0, envMapIntensity: 0.7 })
    const soft = (map: THREE.Texture) => std({ map, transparent: true, depthWrite: false, roughness: 0.9, side: THREE.DoubleSide, alphaTest: 0.02 })
    const mats: Record<string, THREE.Material> = {
      skin: std({ map: p.skin, color: tone, roughness: 0.55, envMapIntensity: 0.8 }), shoes: std({ map: p.shoes, roughness: 0.6 }), eyes: std({ map: p.eyes, roughness: 0.08, transparent: true, alphaTest: 0.01 }),
      brows: soft(p.brow), lashes: soft(p.lash), teeth: std({ map: p.teeth, color: '#b9aca6', roughness: 0.35, alphaTest: 0.1 }),
    }
    const top = std({ map: p.top, normalMap: p.cloth, color: TOPS[look.top], roughness: 0.92 }), jeans = std({ map: p.jeans, normalMap: p.cloth, roughness: 0.88 })
    this.top = top; this.own = TOPS[look.top]
    const gone: THREE.Object3D[] = []
    body.traverse(o => {
      if ((o as THREE.Bone).isBone) this.bones[o.name] = o as THREE.Bone
      const m = o as THREE.SkinnedMesh; if (!m.isMesh) return
      const name = [m.name, m.parent?.name ?? ''].map(n => n.replace(/_\d+$/, '')).find(n => /^(hair\d|skin|clothes|shoes|eyes|brows|lashes|teeth)$/.test(n)) ?? ''
      if (/^hair/.test(name)) { if (name !== `hair${look.hair}`) { gone.push(m); return } m.material = hairMat }
      else if (name === 'clothes') m.material = /_2$/.test(m.name) ? jeans : top
      else m.material = mats[name]
      m.frustumCulled = false; m.castShadow = /hair|skin|clothes|shoes/.test(name); m.receiveShadow = /skin|clothes/.test(name)
      if (m.material === jeans || name === 'shoes') this.legs.push(m)
      if (m.morphTargetInfluences) this.morphs.push(m)
    })
    gone.forEach(o => o.removeFromParent())
    this.root.updateMatrixWorld(true)
    for (const [n, b] of Object.entries(this.bones)) this.rest[n] = b.getWorldQuaternion(new THREE.Quaternion())
    const at = (n: string) => this.bones[n].getWorldPosition(new THREE.Vector3())
    for (const s of ['L', 'R']) for (const [a, b, c] of [[`upperarm01${s}`, `lowerarm01${s}`, 'arm'], [`lowerarm01${s}`, `wrist${s}`, 'fore'], [`upperleg01${s}`, `lowerleg01${s}`, 'thigh'], [`lowerleg01${s}`, `foot${s}`, 'shin']]) this.limbs[c + s] = { bone: this.bones[a], rest: this.rest[a], dir: at(b).sub(at(a)).normalize(), now: new THREE.Vector3(0, -1, 0) }
    this.hipY = at('upperleg01L').y
    for (const s of ['L', 'R']) for (let f = 1; f <= 5; f++) for (let j = 1; j <= 3; j++) {
      const b = this.bones[`finger${f}-${j}${s}`]; if (!b) continue
      // Fingers curl about the line across the palm.
      const across = at(`finger2-1${s}`).sub(at(`finger5-1${s}`)).normalize().multiplyScalar(s === 'L' ? 1 : -1)
      this.fingers.push({ b, q: b.quaternion.clone(), axis: across.applyQuaternion(this.rest[b.name].clone().invert()), k: f === 1 ? 0.25 : 1 })
    }
    const wrist = this.bones.wristR, mid = at('finger3-1R'); wrist.add(this.hand); this.hand.position.copy(wrist.worldToLocal(mid.clone())); this.hand.quaternion.copy(this.rest.wristR).invert(); this.hand.scale.setScalar(1 / size)
    this.props = makeProps(); this.hand.add(...Object.values(this.props)); this.carry(null); this.snap()
  }
  /** Changes the colour of the top for a while. */
  dress(c: string | null) { this.top.color.set(c ?? this.own) }
  carry(what: Prop | null) { for (const [k, o] of Object.entries(this.props)) o.visible = k === what }
  snap() { this.update(100) }
  /** Turns a bone by `turn`, measured in the body's own axes from how it stands at rest. */
  private set(name: string, turn: THREE.Quaternion) {
    const b = this.bones[name]; if (!b) return
    b.parent!.getWorldQuaternion(q).invert(); q.multiply(this.base).multiply(turn).multiply(this.rest[name]); b.quaternion.copy(q); b.updateMatrixWorld(true)
  }
  private base = new THREE.Quaternion()
  update(dt: number) {
    this.t += Math.min(dt, 0.1)
    const p: Pose = POSES[this.pose], t = this.t, k = 1 - Math.exp(-dt * 7), n = this.now
    const w = this.walking ? Math.sin(t * 6.4) : 0, w2 = this.walking ? Math.cos(t * 6.4) : 0, breathe = Math.sin(t * 1.9) * 0.012
    const go = (a: number, b: number) => a + (b - a) * k
    n.hips = go(n.hips, p.hips ?? this.hipY); n.lean = go(n.lean, p.lean ?? 0); n.head = go(n.head, (p.head ?? 0) + this.lookX); n.lie = go(n.lie, p.lie ? 1 : 0); n.curl = go(n.curl, p.curl ?? 0.32); n.y = go(n.y, this.lookY)
    const jump = this.hop ? Math.abs(Math.sin(t * 5.6)) * 0.16 * this.hop : 0
    for (const m of this.legs) m.visible = n.lie < 0.5 // under the covers, where they would only poke through
    this.rig.rotation.x = -n.lie * Math.PI / 2; this.rig.position.set(0, n.hips - this.hipY + jump - (this.walking ? Math.abs(w2) * 0.018 : 0), 0)
    this.root.updateMatrixWorld(true); this.rig.getWorldQuaternion(this.base)
    const sway = Math.sin(t * 0.7) * 0.012, lean = new THREE.Quaternion().setFromAxisAngle(X, n.lean * 0.5 + breathe * 0.4), part = new THREE.Quaternion().setFromAxisAngle(Y, -w * 0.07 + n.y * 0.12)
    this.set('spine05', lean.clone().multiply(part)); lean.multiply(lean); this.set('spine03', lean.clone().multiply(part))
    const chest = lean.clone().multiply(part); this.set('spine01', chest)
    const face = new THREE.Quaternion().setFromAxisAngle(Y, n.y).multiply(new THREE.Quaternion().setFromAxisAngle(X, n.lean + n.head + breathe)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), sway * 1.6))
    this.set('neck01', chest.clone().slerp(face, 0.45)); this.set('head', face)
    for (const s of ['L', 'R'] as const) {
      const side = s === 'L' ? 1 : -1, arm = (s === 'R' && p.armR) || p.arm, leg = (s === 'R' && p.legR) || p.leg || LEGS, loose = arm === REST
      const aim = (key: string, d: D, body: THREE.Quaternion, swing = 0) => {
        const l = this.limbs[key + s]; v.set(d[0] * side, d[1], d[2]).normalize(); if (swing) v.applyAxisAngle(X, swing)
        l.now.lerp(v, k).normalize()
        const turn = body.clone().multiply(new THREE.Quaternion().setFromUnitVectors(l.dir, l.now)); this.set(l.bone.name, turn)
      }
      const cheer = this.hop ? Math.sin(t * 9 + side) * 0.12 : 0
      aim('arm', arm[0], chest, (loose ? side * w * 0.42 : 0) + cheer + breathe); aim('fore', arm[1], chest, loose ? side * w * 0.5 - Math.abs(w) * 0.12 : cheer)
      const flat = new THREE.Quaternion()
      aim('thigh', leg[0], flat, -side * w * 0.46 - (this.hop ? jump * 0.8 : 0)); aim('shin', leg[1], flat, -side * w * 0.42 + (this.walking ? Math.max(0, -side * w2) * 0.85 : 0) + (this.hop ? jump * 1.6 : 0))
      if (!p.leg) this.set(`foot${s}`, new THREE.Quaternion().setFromAxisAngle(X, this.walking ? -side * w * 0.3 + Math.max(0, -side * w2) * 0.4 : this.hop ? jump * 2.4 : 0))
      else this.set(`foot${s}`, this.pose === 'floor' ? new THREE.Quaternion().setFromAxisAngle(X, 0.9) : flat)
    }
    for (const f of this.fingers) f.b.quaternion.copy(f.q).multiply(q.setFromAxisAngle(f.axis, n.curl * f.k))
    const blink = t % 4.1 < 0.13 ? 1 : 0, want: Record<string, number> = { smile: this.face === 'smile' ? 1.15 : this.face === 'wow' ? 0.35 : this.face === 'calm' ? 0.18 : 0, sad: this.face === 'sad' ? 0.9 : 0, wow: this.face === 'wow' ? 0.8 : /heer/.test(this.pose) ? 0.55 : 0, blink: this.face === 'sleep' ? 1 : blink }
    for (const f in want) this.faces[f] += (want[f] - this.faces[f]) * (f === 'blink' ? 1 : 1 - Math.exp(-dt * 6))
    for (const m of this.morphs) for (const f in want) { const i = m.morphTargetDictionary?.[f]; if (i !== undefined) m.morphTargetInfluences![i] = this.faces[f] }
    // Hold things level with the world rather than with the wrist.
    if (this.hand.children.some(o => o.visible)) { this.hand.parent!.getWorldQuaternion(q).invert(); this.root.getWorldQuaternion(this.hand.quaternion).premultiply(q) }
  }
  dispose() { this.root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) (m.material as THREE.Material).dispose() }) }
}

const makeProps = (): Record<Prop, THREE.Object3D> => {
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; return o }
  const dark = std({ color: '#101114', roughness: 0.25, metalness: 0.4 }), metal = std({ color: '#d9b45a', roughness: 0.25, metalness: 1 }), china = std({ color: '#f3efe6', roughness: 0.25 })
  const phone = new THREE.Group(); phone.add(mesh(new THREE.BoxGeometry(0.072, 0.15, 0.008), dark), mesh(new THREE.PlaneGeometry(0.066, 0.142), new THREE.MeshBasicMaterial({ color: '#dfe9ff', side: THREE.DoubleSide }), 0, 0, -0.0045)); phone.rotation.x = 0.65; phone.position.set(0.01, 0.05, -0.012)
  const key = new THREE.Group(); key.add(mesh(new THREE.TorusGeometry(0.016, 0.0035, 8, 20), metal, 0, 0.02, 0), mesh(new THREE.BoxGeometry(0.007, 0.045, 0.0025), metal, 0, -0.018, 0), mesh(new THREE.BoxGeometry(0.014, 0.005, 0.0025), metal, 0.007, -0.034, 0), mesh(new THREE.BoxGeometry(0.012, 0.005, 0.0025), metal, 0.006, -0.026, 0)); key.position.set(0, 0.03, 0.055); key.rotation.x = -1.2; key.scale.setScalar(1.35)
  const cup = new THREE.Group(); cup.add(mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.065, 24), china), mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.002, 24), std({ color: '#3d1c0c', roughness: 0.2 }), 0, 0.031, 0), mesh(new THREE.TorusGeometry(0.018, 0.005, 8, 16), china, -0.046, 0, 0)); cup.position.set(0.03, 0.03, 0.03)
  const flowers = new THREE.Group(); const leaf = std({ color: '#3d6b3a', roughness: 0.8 }); flowers.add(mesh(new THREE.CylinderGeometry(0.022, 0.012, 0.16, 10), leaf, 0, -0.02, 0))
  const petal = new THREE.IcosahedronGeometry(0.03, 2); { const a = petal.attributes.position; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); v.multiplyScalar(1 + 0.16 * Math.sin(v.x * 260) * Math.sin(v.y * 240 + v.z * 250)); a.setXYZ(i, v.x, v.y, v.z) } petal.computeVertexNormals() }
  const tints = ['#f3d9d6', '#fbf6ee', '#e3a7a4'].map(c => std({ color: c, roughness: 0.85 })); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.02 * Math.sqrt(i); flowers.add(mesh(petal, tints[i % 3], Math.cos(a) * r, 0.09 - r * 0.35, Math.sin(a) * r)) }
  flowers.position.set(0, 0.06, 0.035); flowers.rotation.x = 0.25
  return { phone, key, cup, flowers }
}
