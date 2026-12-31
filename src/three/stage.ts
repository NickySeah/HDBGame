import * as THREE from 'three'
import type { Look } from '../engine/state'
import { clamp, ease, lerp, rng, type V3 } from './kit'
import { Person, type Face, type PoseName, type Prop } from './person'
import { furnish, getSet, type SetName, type SetPiece } from './sets'

export type Mood = 'dawn' | 'day' | 'dusk' | 'night' | 'rain'
export interface Act { at: V3; face?: number; pose: PoseName; mood?: Face; carry?: Prop; to?: V3; hop?: number; look?: number; up?: number }
export interface Shot {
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

const MOODS: Record<Mood, { top: string; low: string; sun: string; power: number; at: V3; sky: string; ground: string; hemi: number; lit: number; room: number }> = {
  dawn: { top: '#6f8fe6', low: '#ffd3b0', sun: '#ffd0a0', power: 2.5, at: [-30, 26, 34], sky: '#dfe6ff', ground: '#c9a58f', hemi: 1.6, lit: 0.12, room: 5 },
  day: { top: '#5f9cf5', low: '#d8ecff', sun: '#fff1d6', power: 2.9, at: [26, 46, 34], sky: '#e6f0ff', ground: '#c4b29c', hemi: 1.75, lit: 0, room: 5 },
  dusk: { top: '#4a5cc4', low: '#ffb59c', sun: '#ffab7a', power: 2.4, at: [-36, 18, 26], sky: '#cfd0ff', ground: '#b08a8a', hemi: 1.35, lit: 0.45, room: 7 },
  night: { top: '#101b52', low: '#3a4aa0', sun: '#a9bcff', power: 1.1, at: [-20, 40, 30], sky: '#8f9fe6', ground: '#54508a', hemi: 1.15, lit: 0.6, room: 11 },
  rain: { top: '#5a6795', low: '#a4aecb', sun: '#cfd8f0', power: 1.1, at: [10, 40, 30], sky: '#c3cdea', ground: '#7f7a88', hemi: 1.55, lit: 0.3, room: 4 },
}

export class Stage {
  canvas = document.createElement('canvas')
  private gl: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(40, 1, 0.05, 900)
  private sun = new THREE.DirectionalLight(); private hemi = new THREE.HemisphereLight(); private lamp = new THREE.PointLight('#ffe3b8', 5, 14, 1.6)
  private fill = new THREE.DirectionalLight('#ffeede', 0.7); private sky: THREE.Mesh; private people: [Person, Person] | null = null; private looksKey = ''
  private set: SetPiece | null = null; private rain: THREE.InstancedMesh; private conf: THREE.InstancedMesh; private confAt: { x: number; z: number; s: number; r: number }[] = []
  private shots: Shot[] = []; private i = 0; private t = 0; private all = 0; private mode: 'off' | 'play' | 'hold' = 'off'
  private onShot?: (i: number) => void; private onEnd?: () => void
  private last = 0; private raf = 0; private slow = 0; private frames = 0; private size = new ResizeObserver(() => this.resize())
  /** One frame only, for people who asked for less motion. */
  frozen = false

  constructor() {
    this.gl = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' })
    this.gl.toneMapping = THREE.NeutralToneMapping; this.gl.toneMappingExposure = 0.92
    this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFShadowMap
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.normalBias = 0.03; this.sun.shadow.bias = -0.0004
    this.lamp.castShadow = false
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(600, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } }, vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b;varying float h;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.02,.55,h)),1.);\n#include <colorspace_fragment>\n}' }))
    this.rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.5, 0.012), new THREE.MeshBasicMaterial({ color: '#dbe6ff', transparent: true, opacity: 0.55 }), 500)
    this.conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.055, 0.08), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 170)
    const r = rng(9), c = new THREE.Color(), col = ['#ffc83d', '#ef5b3f', '#7f98ee', '#fff', '#3f8f8a', '#f6a9bb']
    for (let i = 0; i < 500; i++) this.confAt.push({ x: r() - 0.5, z: r() - 0.5, s: r(), r: r() * 6 })
    for (let i = 0; i < 170; i++) this.conf.setColorAt(i, c.set(col[i % 6]))
    this.rain.frustumCulled = this.conf.frustumCulled = false
    this.scene.add(this.sky, this.sun, this.sun.target, this.hemi, this.lamp, this.fill, this.fill.target, this.rain, this.conf)
    this.canvas.className = 'view3d'; this.canvas.setAttribute('aria-hidden', 'true')
  }
  setLooks(looks: [Look, Look]) {
    const k = JSON.stringify(looks); if (k === this.looksKey) return
    this.people?.forEach(p => { this.scene.remove(p.root); p.root.traverse(o => (o as THREE.Mesh).geometry?.dispose()) }); this.looksKey = k
    this.people = [new Person(looks[0]), new Person(looks[1])]; this.people.forEach(p => this.scene.add(p.root))
    if (this.mode === 'hold') { this.enter(0); this.draw(0) }
  }
  mount(host: HTMLElement) { host.prepend(this.canvas); this.size.disconnect(); this.size.observe(host); this.resize() }
  private resize() {
    const h = this.canvas.parentElement; if (!h?.clientWidth) return
    this.gl.setPixelRatio(Math.min(devicePixelRatio, this.slow ? 1 : 2)); this.gl.setSize(h.clientWidth, h.clientHeight, false)
    this.cam.aspect = h.clientWidth / h.clientHeight
    if (this.mode !== 'off') this.draw(0)
  }
  play(shots: Shot[], onShot: (i: number) => void, onEnd: () => void) { this.begin(shots, 'play'); this.onShot = onShot; this.onEnd = onEnd; onShot(0) }
  hold(shot: Shot) { this.onShot = this.onEnd = undefined; this.begin([shot], 'hold') }
  stop() { this.mode = 'off'; cancelAnimationFrame(this.raf); this.raf = 0 }
  private begin(shots: Shot[], mode: 'play' | 'hold') { this.shots = shots; this.mode = mode; this.enter(0); this.last = performance.now(); if (this.frozen) { this.draw(0); return } if (!this.raf) this.raf = requestAnimationFrame(this.loop) }

  private act(p: Person, a?: Partial<Act>, first = false) {
    p.root.visible = first ? !!a : p.root.visible; if (!a) return
    if (a.pose) p.pose = a.pose; if (a.mood || first) p.face = a.mood ?? 'smile'
    if ('carry' in a || first) p.carry(a.carry ?? null)
    if ('hop' in a || first) p.hop = a.hop ?? 0; if ('look' in a || first) p.lookY = a.look ?? 0; if ('up' in a || first) p.lookX = -(a.up ?? 0)
    if (a.at) p.root.position.set(...a.at); if (a.face !== undefined || first) p.root.rotation.y = a.face ?? 0
  }
  private enter(i: number) {
    this.i = i; this.t = 0
    const s = this.shots[i], m = MOODS[s.mood], next = getSet(s.set)
    if (this.set !== next) { if (this.set) this.scene.remove(this.set.root); this.scene.add(next.root); this.set = next }
    next.lit?.(m.lit)
    if (s.set === 'estate') { next.parts.arch.visible = false; next.parts.glow.visible = false; next.parts.glow.scale.setScalar(1) }
    this.fill.intensity = next.indoor ? (s.mood === 'day' ? 0.5 : 1.15) : s.mood === 'day' ? 0.35 : 0.8
    if (s.set === 'flat') { furnish(next, s.furniture ?? 0); next.parts.noodles.visible = false }
    const u = (this.sky.material as THREE.ShaderMaterial).uniforms; u.a.value.set(m.top); u.b.value.set(m.low)
    this.sun.color.set(m.sun); this.sun.intensity = m.power * (next.indoor ? 0.75 : 1); this.hemi.color.set(m.sky); this.hemi.groundColor.set(m.ground); this.hemi.intensity = m.hemi
    const far = next.indoor ? 6 : 75, sc = this.sun.shadow.camera
    this.sun.position.set(m.at[0] * (next.indoor ? 0.13 : 2.4), m.at[1] * (next.indoor ? 0.17 : 2.4), Math.abs(m.at[2]) * (next.indoor ? 0.2 : 2.4))
    sc.left = sc.bottom = -far; sc.right = sc.top = far; sc.near = 0.5; sc.far = next.indoor ? 30 : 320; sc.updateProjectionMatrix()
    this.sun.shadow.normalBias = next.indoor ? 0.02 : 0.25
    this.lamp.intensity = next.indoor ? m.room : 0; this.lamp.position.set(0.3, 2.3, 0.9)
    this.scene.fog = next.indoor ? null : new THREE.Fog(m.low, 110, 360)
    this.rain.visible = s.fx === 'rain'; this.conf.visible = s.fx === 'confetti'
    const [a, b] = this.people!
    this.act(a, s.a, true); this.act(b, s.b, true); a.walking = !!s.a?.to; b.walking = !!s.b?.to; a.snap(); b.snap(); s.tick?.(0, next, 0)
  }
  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop)
    const raw = (now - this.last) / 1000; this.last = now
    // Weak devices drop to a smaller picture without shadows.
    if (raw < 1 && ++this.frames > 25 && !this.slow && this.frames % 40 === 0) { if (this.lag / 40 > 0.045) { this.slow = 1; this.gl.shadowMap.enabled = false; this.scene.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.needsUpdate = true }); this.resize() } this.lag = 0 }
    this.lag += raw
    this.draw(Math.min(raw, 0.1))
  }
  private lag = 0
  /** For checking a film frame by frame. */
  seek(i: number, u: number) { cancelAnimationFrame(this.raf); this.raf = 0; this.enter(i); const n = 24; for (let k = 0; k < n; k++) this.step((this.shots[i].secs * u) / n); this.gl.render(this.scene, this.cam) }
  private draw(dt: number) {
    if (this.mode === 'off' || !this.set) return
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
    this.fill.position.set(pos[0], pos[1] - 0.4, pos[2]); this.fill.target.position.set(...look)
    const P = this.people!
    ;([[P[0], s.a, s.thenA], [P[1], s.b, s.thenB]] as const).forEach(([p, a, then]) => {
      if (!a) return
      if (then && u >= then[0]) { this.act(p, then[1]); if (then[1].pose) p.walking = false }
      if (a.to && !(then?.[1].at && u >= then[0])) { const end = then?.[1].pose ? then[0] : 1, k = clamp(u / end); p.root.position.set(lerp(a.at[0], a.to[0], k), lerp(a.at[1], a.to[1], k), lerp(a.at[2], a.to[2], k)); if (k >= 1) p.walking = false }
      p.update(dt)
    })
    s.tick?.(u, set, this.all)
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
