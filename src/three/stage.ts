import * as THREE from 'three'
import type { Look } from '../engine/state'
import { clamp, ease, lerp, rng, type V3 } from './kit'
import { Person, type Face, type PoseName, type Prop } from './person'
import { getSet, type SetName, type SetPiece } from './sets'
import { AIR, Sky, type Mood } from './sky'
import { quality as anisotropy } from './assets'

export interface Act { at: V3; face?: number; pose: PoseName; mood?: Face; carry?: Prop; to?: V3; hop?: number; look?: number; up?: number }
export interface Shot {
  /** Wedding clothes: a pale top for both. */
  dressed?: boolean
  set: SetName; mood: Mood; secs: number
  /** Camera position and target, at the start and at the end. */
  cam: [V3, V3, V3, V3]
  fov?: number
  a?: Act; b?: Act
  /** A change of pose part-way through, as [when from 0 to 1, new act]. */
  thenA?: [number, Partial<Act>]; thenB?: [number, Partial<Act>]
  line?: string; by?: string
  fx?: 'rain' | 'confetti'
  furniture?: number
  tick?: (u: number, s: SetPiece, t: number) => void
  cut?: boolean // no fade into this shot
}

/** The light on the people in a room: colour, strength, direction, and how bright the whole picture is. */
const KEY: Record<string, [string, number, V3, number]> = {
  bedroom: ['#ffdcbc', 1.7, [1.5, 1.7, 0.9], 1.12], 'living day': ['#fff2e2', 1.7, [1.6, 2, 0.9], 1.0], 'living night': ['#ffe2c0', 1.4, [0.3, 3, 0.9], 1.45], 'living dusk': ['#ffd0a8', 1.5, [1.7, 1.6, 0.9], 1.3], 'living rain': ['#d9e2ee', 1.1, [1.5, 2, 1], 1.35],
  'kopitiam day': ['#fdf6ec', 1.5, [0.7, 2.4, 2.2], 1.15], 'kopitiam dusk': ['#ffd8b8', 1.3, [0.8, 2, 2.2], 1.45], 'kopitiam rain': ['#d6e0ec', 1, [0.5, 2.4, 2], 1.5], hub: ['#fff6ea', 1.2, [0.6, 3, 1.6], 0.86], gallery: ['#fff4e4', 1.2, [0.9, 3, 1.4], 0.82],
  corridor: ['#fff0dc', 2.6, [1.1, 1.5, 1.8], 1.0], 'flat day': ['#fff3e2', 1.9, [0.9, 2.2, 1.2], 0.72], 'flat night': ['#ffe2c0', 1.4, [0.3, 3, 0.8], 1.65],
}
const TIER = { high: { ratio: 2, shadow: 2048, aniso: 8 }, mid: { ratio: 1.4, shadow: 1024, aniso: 4 }, low: { ratio: 0.85, shadow: 1024, aniso: 2 } }
export type Quality = keyof typeof TIER
const SAVED = 'firstkeys.graphics'
export const quality = {
  /** What the player picked, or 'auto'. */
  get pick(): Quality | 'auto' { try { const v = localStorage.getItem(SAVED); if (v === 'high' || v === 'mid' || v === 'low') return v } catch { /* storage may be off */ } return 'auto' },
  set pick(v: Quality | 'auto') { try { if (v === 'auto') localStorage.removeItem(SAVED); else localStorage.setItem(SAVED, v) } catch { /* fine */ } one?.tier(v === 'auto' ? guess() : v) },
}
const guess = (): Quality => { const n = navigator as { deviceMemory?: number; hardwareConcurrency?: number }; return (n.deviceMemory ?? 8) <= 3 ? 'low' : matchMedia('(pointer: coarse)').matches || (n.hardwareConcurrency ?? 8) <= 4 ? 'mid' : 'high' }

export class Stage {
  canvas = document.createElement('canvas')
  private gl: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(40, 1, 0.05, 900)
  private sun = new THREE.DirectionalLight(); private sky: Sky; private people: [Person, Person] | null = null; private looksKey = ''; private cast: Promise<unknown> = Promise.resolve()
  private set: SetPiece | null = null; private rain: THREE.InstancedMesh; private conf: THREE.InstancedMesh; private confAt: { x: number; z: number; s: number; r: number }[] = []
  private sets = new Map<SetName, SetPiece>(); private envs = new Map<string, THREE.Texture>(); private q: Quality = 'high'; private off = new THREE.Vector3()
  private shots: Shot[] = []; private i = 0; private t = 0; private all = 0; private mode: 'off' | 'play' | 'hold' = 'off'; private turn = 0; private ready = false; private seen = true
  private onShot?: (i: number) => void; private onEnd?: () => void
  private last = 0; private raf = 0; private frames = 0; private lag = 0; private beat = 0; private size = new ResizeObserver(() => this.resize()); private eye = new IntersectionObserver(e => { this.seen = e[e.length - 1].isIntersecting })
  /** One frame only, for people who asked for less motion. */
  frozen = false

  constructor() {
    this.gl = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' })
    this.gl.toneMapping = THREE.ACESFilmicToneMapping
    this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFShadowMap; this.gl.shadowMap.autoUpdate = false
    this.sun.castShadow = true; this.sky = new Sky(this.gl)
    this.rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.006, 0.42, 0.006), new THREE.MeshBasicMaterial({ color: '#dfe8f2', transparent: true, opacity: 0.34 }), 500)
    this.conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.03, 0.045), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5 }), 170)
    const r = rng(9), c = new THREE.Color(), col = ['#d9a441', '#b8432f', '#4f6fa8', '#f3efe6', '#3f7f74', '#d98f98']
    for (let i = 0; i < 500; i++) this.confAt.push({ x: r() - 0.5, z: r() - 0.5, s: r(), r: r() * 6 })
    for (let i = 0; i < 170; i++) this.conf.setColorAt(i, c.set(col[i % 6]))
    this.rain.frustumCulled = this.conf.frustumCulled = false
    this.scene.add(this.sun, this.sun.target, this.rain, this.conf)
    this.canvas.className = 'view3d'; this.canvas.setAttribute('aria-hidden', 'true')
    this.tier(quality.pick === 'auto' ? guess() : quality.pick as Quality)
  }
  tier(q: Quality) {
    this.q = q; const t = TIER[q]; anisotropy.max = t.aniso; this.sun.shadow.mapSize.set(t.shadow, t.shadow); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; this.gl.shadowMap.needsUpdate = true; this.resize()
  }
  setLooks(looks: [Look, Look]) {
    const k = JSON.stringify(looks); if (k === this.looksKey) return
    this.looksKey = k
    const next = this.cast = Promise.all([Person.make(looks[0]), Person.make(looks[1])]).then(p => {
      if (this.looksKey !== k) { p.forEach(x => x.dispose()); return }
      this.people?.forEach(x => { this.scene.remove(x.root); x.dispose() }); this.people = p; p.forEach(x => this.scene.add(x.root))
      if (this.mode === 'hold' && this.ready) { this.enter(0); this.draw(0) }
    }); next.catch(() => { this.looksKey = '' })
  }
  mount(host: HTMLElement) { host.prepend(this.canvas); this.size.disconnect(); this.size.observe(host); this.eye.disconnect(); this.eye.observe(host); this.seen = true; this.resize() }
  private resize() {
    const h = this.canvas.parentElement; if (!h?.clientWidth) return
    this.gl.setPixelRatio(Math.min(devicePixelRatio, TIER[this.q].ratio)); this.gl.setSize(h.clientWidth, h.clientHeight, false)
    this.cam.aspect = h.clientWidth / h.clientHeight
    if (this.mode !== 'off' && this.ready) this.draw(0)
  }
  /** `onShot` is called once the first shot is on screen. `fail` is called when the 3D files cannot be fetched. */
  play(shots: Shot[], onShot: (i: number) => void, onEnd: () => void, fail: () => void) { void this.begin(shots, 'play', fail); this.onShot = onShot; this.onEnd = onEnd }
  hold(shot: Shot, fail: () => void) { this.onShot = this.onEnd = undefined; void this.begin([shot], 'hold', fail) }
  stop() { this.mode = 'off'; this.turn++; cancelAnimationFrame(this.raf); this.raf = 0 }
  /** Fetches what these shots need. */
  async prepare(shots: Pick<Shot, 'set' | 'mood'>[]) {
    for (const s of shots) { const p = await getSet(this.gl, s.set); this.sets.set(s.set, p); await p.load?.(s.mood) }
  }
  private async begin(shots: Shot[], mode: 'play' | 'hold', fail: () => void) {
    const turn = ++this.turn; this.shots = shots; this.mode = mode; this.ready = false; this.canvas.style.opacity = '0'; cancelAnimationFrame(this.raf); this.raf = 0
    try { await Promise.all([this.cast, this.prepare(shots)]); if (turn === this.turn) await this.cast } catch { if (turn === this.turn) { this.mode = 'off'; fail() } return }
    if (turn !== this.turn || !this.people) return
    try { this.enter(0) } catch { this.mode = 'off'; fail(); return }
    this.ready = true; this.onShot?.(0); this.last = performance.now(); this.frames = this.lag = 0
    this.draw(0); if (this.frozen) this.canvas.style.opacity = '1'; else this.raf = requestAnimationFrame(this.loop)
  }

  private act(p: Person, a?: Partial<Act>, first = false) {
    p.root.visible = first ? !!a : p.root.visible; if (!a) return
    if (a.pose) p.pose = a.pose; if (a.mood || first) p.face = a.mood ?? 'smile'
    if ('carry' in a || first) p.carry(a.carry ?? null)
    if ('hop' in a || first) p.hop = a.hop ?? 0; if ('look' in a || first) p.lookY = a.look ?? 0; if ('up' in a || first) p.lookX = -(a.up ?? 0)
    if (a.at) p.root.position.set(...a.at); if (a.face !== undefined || first) p.root.rotation.y = a.face ?? 0
  }
  private enter(i: number) {
    this.i = i; this.t = 0
    const s = this.shots[i], next = this.sets.get(s.set)!, air = AIR[s.mood], [a, b] = this.people!, sun = this.sun, sh = sun.shadow, sc = sh.camera
    if (this.set !== next) { if (this.set) this.scene.remove(this.set.root); this.scene.add(next.root); this.set = next }
    if (s.set === 'estate') { next.parts.arch.visible = false; next.parts.glow.visible = false; next.parts.glow.scale.setScalar(1) }
    next.mood?.(s.mood); next.lit?.(air.lit); if (s.set === 'flat') { next.furnish!(s.furniture ?? 0); next.parts.noodles.visible = false }
    this.rain.visible = s.fx === 'rain'; this.conf.visible = s.fx === 'confetti'
    a.dress(s.dressed ? '#f3efe8' : null); b.dress(s.dressed ? '#f7f1ea' : null)
    this.act(a, s.a, true); this.act(b, s.b, true); a.walking = !!s.a?.to; b.walking = !!s.b?.to; a.snap(); b.snap(); s.tick?.(0, next, 0)
    if (next.indoor) {
      const [c, p, at, ex] = KEY[`${s.set} ${s.mood}`] ?? KEY[s.set] ?? KEY[`${s.set} day`]; sun.color.set(c); sun.intensity = p; this.off.set(...at); this.gl.toneMappingExposure = ex
      const k = s.set + s.mood; let e = this.envs.get(k)
      if (!e) { const hide = [a.root, b.root, this.rain, this.conf], was = hide.map(o => o.visible); hide.forEach(o => { o.visible = false }); this.scene.background = new THREE.Color('#8d8a84'); this.scene.environment = null; this.scene.fog = null; const tm = this.gl.toneMapping; this.gl.toneMapping = THREE.NoToneMapping; e = this.sky.room(this.scene, new THREE.Vector3(0, 1.25, 0.6)); this.gl.toneMapping = tm; hide.forEach((o, j) => { o.visible = was[j] }); this.envs.set(k, e) }
      this.scene.environment = e; this.scene.environmentIntensity = 1; this.scene.background = null; this.gl.setClearColor('#8d8a84'); this.scene.fog = null
    } else {
      const k = this.sky.get(s.mood); this.scene.background = k.cube; this.scene.environment = k.env; this.scene.environmentIntensity = air.amb; this.gl.toneMappingExposure = air.exposure
      sun.color.set(air.light); sun.intensity = air.power; this.off.set(...air.sun).normalize().multiplyScalar(200); this.scene.fog = new THREE.Fog(air.low, ...air.haze)
    }
    // Shadows are drawn once for wide views, and only around the people when they are in the picture.
    const close = !!(s.a || s.b), far = next.indoor ? 1.9 : close ? 19 : 95; next.wide?.(!close)
    sc.left = sc.bottom = -far; sc.right = sc.top = far; sc.near = next.indoor ? 0.1 : 1; sc.far = next.indoor ? 9 : 420; sc.updateProjectionMatrix()
    sh.normalBias = next.indoor ? 0.012 : close ? 0.03 : 0.12; sh.bias = next.indoor ? -0.0009 : -0.0004; sh.radius = next.indoor ? 3 : 1.4
    this.aim(); this.gl.shadowMap.needsUpdate = true
  }
  /** Points the light at the people, or at the middle of the estate. */
  private aim() {
    const s = this.shots[this.i], P = this.people!, on = P.filter(p => p.root.visible), t = this.sun.target.position
    if (on.length) { t.set(0, 0, 0); on.forEach(p => t.add(p.root.position)); t.divideScalar(on.length); t.y = 0.85 } else t.set(...(s.set === 'site' ? [0, 12, -14] : [2, 10, 4]) as V3)
    this.sun.position.copy(t).add(this.off); this.sun.target.updateMatrixWorld()
  }
  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop)
    const raw = (now - this.last) / 1000
    // A still picture needs only half the frames, and none while it is off screen.
    if (this.mode === 'hold' && (raw < 0.03 || !this.seen)) { if (!this.seen) this.last = now; return }
    this.last = now
    if (raw < 0.5 && ++this.frames > 12 && this.mode === 'play') {
      this.lag += raw
      if (this.frames % 40 === 0) { const f = this.lag / 40; this.lag = 0; if (f > 0.03 && quality.pick === 'auto' && this.q !== 'low') { this.tier(this.q === 'high' ? 'mid' : 'low'); this.frames = 0 } }
    }
    this.draw(Math.min(raw, 0.1))
  }
  /** For checking a film frame by frame. */
  seek(i: number, u: number) { cancelAnimationFrame(this.raf); this.raf = 0; this.enter(i); const n = 24; for (let k = 0; k < n; k++) this.step((this.shots[i].secs * u) / n); this.gl.shadowMap.needsUpdate = true; this.gl.info.reset(); this.gl.render(this.scene, this.cam); return { ...this.gl.info.render, ...this.gl.info.memory } }
  private draw(dt: number) {
    if (this.mode === 'off' || !this.set || !this.ready) return
    this.step(dt); this.gl.render(this.scene, this.cam)
    const s = this.shots[this.i]
    if (this.mode !== 'play') { this.canvas.style.opacity = '1'; return }
    const inn = s.cut ? 1 : clamp(this.t / 0.35), out = this.shots[this.i + 1]?.cut ? 1 : clamp((s.secs - this.t) / 0.35)
    this.canvas.style.opacity = String(Math.min(inn, out))
    if (this.t >= s.secs) {
      if (this.i + 1 < this.shots.length) { this.enter(this.i + 1); this.onShot?.(this.i) }
      else { const end = this.onEnd; this.onEnd = undefined; this.mode = 'hold'; end?.() }
    }
  }
  private step(dt: number) {
    const s = this.shots[this.i], set = this.set!; this.t += dt; this.all += dt
    const u = clamp(this.t / s.secs), e = this.mode === 'hold' ? 0.5 + Math.sin(this.all * 0.25) * 0.5 : ease(u)
    const [p0, l0, p1, l1] = s.cam, at = (a: V3, b: V3): V3 => [lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2], b[2], e)]
    const pos = at(p0, p1), look = at(l0, l1)
    // Keep the same width of picture in view on tall screens, by widening and stepping back.
    const base = s.fov ?? 38, wide = Math.tan((base * Math.PI) / 360) * 1.5, asp = this.cam.aspect
    let f = (Math.atan(asp < 1.5 ? wide / asp : wide / 1.5) * 360) / Math.PI
    if (f > 62) { const want = Math.tan((f * Math.PI) / 360), have = Math.tan((62 * Math.PI) / 360), k = Math.min(1.45, want / have); f = 62; for (const j of [0, 1, 2]) pos[j] = look[j] + (pos[j] - look[j]) * k }
    this.cam.fov = f; this.cam.position.set(...pos); this.cam.lookAt(...look); this.cam.updateProjectionMatrix()
    const P = this.people!
    ;([[P[0], s.a, s.thenA], [P[1], s.b, s.thenB]] as const).forEach(([p, a, then]) => {
      if (!a) return
      if (then && u >= then[0]) { this.act(p, then[1]); if (then[1].pose) p.walking = false }
      if (a.to && !(then?.[1].at && u >= then[0])) { const end = then?.[1].pose ? then[0] : 1, k = clamp(u / end); p.root.position.set(lerp(a.at[0], a.to[0], k), lerp(a.at[1], a.to[1], k), lerp(a.at[2], a.to[2], k)); if (k >= 1) p.walking = false }
      p.update(dt)
    })
    s.tick?.(u, set, this.all)
    if (s.a || s.b) { this.aim(); if (this.q === 'high' || set.indoor || ++this.beat % 2) this.gl.shadowMap.needsUpdate = true }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1)
    if (this.rain.visible) { for (let i = 0; i < 500; i++) { const c = this.confAt[i]; m.makeTranslation(look[0] + c.x * 9, ((c.s * 9 - this.all * 9) % 9 + 9) % 9 - 1 + look[1] - 2, look[2] + c.z * 9 + 0.5); this.rain.setMatrixAt(i, m) } this.rain.instanceMatrix.needsUpdate = true }
    if (this.conf.visible) { for (let i = 0; i < 170; i++) { const c = this.confAt[i], y = 3.1 - ((c.s * 3.4 + this.t * (0.75 + c.s * 0.35)) % 3.4); q.setFromEuler(eu.set(this.all * 3 + c.r, c.r * 2, this.all * 2 + c.r)); m.compose(v.set(look[0] + c.x * 3.6 + Math.sin(this.all * 2 + c.r) * 0.1, y, look[2] + c.z * 2.6 + 0.3), q, one); this.conf.setMatrixAt(i, m) } this.conf.instanceMatrix.needsUpdate = true }
  }
}

let one: Stage | null | undefined
/** The single 3D view, or null when the device cannot draw 3D. */
export const stage = () => {
  if (one === undefined) { try { one = new Stage() } catch { one = null } if (import.meta.env.DEV) (window as unknown as { stage3d: unknown }).stage3d = one }
  return one
}
