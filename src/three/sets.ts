import * as THREE from 'three'
import { estate, type Spec } from './hdb'
import { clamp, mesh, sign, text, type V3 } from './kit'
import { buildEstate, buildSite, nature } from './outdoor'
import { loadRoom, outside, type Room } from './rooms'
import type { Mood } from './sky'

export type SetName = 'estate' | 'bedroom' | 'kopitiam' | 'living' | 'hub' | 'gallery' | 'site' | 'corridor' | 'flat'
export interface SetPiece {
  root: THREE.Group; parts: Record<string, THREE.Object3D>; indoor: boolean
  lit?: (on: number) => void; wide?: (on: boolean) => void
  /** Fetches the light for a time of day, then switches to it. Rooms only. */
  load?: (m: Mood) => Promise<unknown>; mood?: (m: Mood) => void
  room?: Room; furniture?: THREE.Group[]; asleep?: (on: boolean) => void; open?: (k: number) => void; furnish?: (n: number) => void
}
/** Turns a group about a point of its own instead of the middle of the room. */
const pivot = (g: THREE.Group, at: V3) => { const p = new THREE.Group(); g.parent!.add(p); p.position.set(...at); g.position.set(-at[0], -at[1], -at[2]); p.add(g); return p }
const base = (g: THREE.Object3D): V3 => { const b = new THREE.Box3().setFromObject(g); return [(b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2] }
const lightable = (o: THREE.Mesh, k = 1) => { const m = o.material as THREE.MeshStandardMaterial; o.material = new THREE.MeshBasicMaterial({ map: m.map, transparent: m.transparent, color: new THREE.Color(k, k, k) }); return o }
/** A picture with its own light, such as a screen, a sign or a print on a well lit wall. */
const print = (w: number, h: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void, at: V3, k = 1, rot: V3 = [0, 0, 0]) => { const m = lightable(sign(w, h, draw, at, rot), k), mat = m.material as THREE.Material; mat.polygonOffset = true; mat.polygonOffsetFactor = -1; mat.polygonOffsetUnits = -8; return m }

const indoor = async (name: string, tags: Partial<Record<Mood, string>>, view?: { at: V3; w: number; h: number; ry?: number }, fixed?: Record<string, string>) => {
  const room = await loadRoom(name, fixed), pick = (m: Mood) => tags[m] ?? Object.values(tags)[0], pics = new Map<Mood, THREE.Mesh>(); let pic: THREE.Mesh | undefined
  const s: SetPiece = {
    root: room.root, parts: {}, indoor: true, room,
    load: async m => { await room.load(pick(m)); if (view && !pics.has(m)) { const o = await outside(view.w, view.h, m); o.position.set(...view.at); o.rotation.y = view.ry ?? 0; pics.set(m, o) } },
    mood: m => { room.use(pick(m)); if (pic) room.root.remove(pic); pic = pics.get(m); if (pic) room.root.add(pic) },
  }
  return s
}
const abstract = (a: string, b: string, c: string) => (x: CanvasRenderingContext2D, W: number, H: number) => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, W, H); x.fillStyle = c; for (let i = 0; i < 4; i++) { x.globalAlpha = 0.35 + i * 0.13; x.beginPath(); x.moveTo(0, H * (0.5 + i * 0.12)); x.bezierCurveTo(W * 0.3, H * (0.3 + i * 0.16), W * 0.6, H * (0.75 + i * 0.05), W, H * (0.45 + i * 0.14)); x.lineTo(W, H); x.lineTo(0, H); x.fill() } x.globalAlpha = 1 }
const food = (name: string, price: string, tone: string) => (x: CanvasRenderingContext2D, W: number, H: number) => {
  x.fillStyle = '#fbf3df'; x.fillRect(0, 0, W, H); const g = x.createRadialGradient(W / 2, H * 0.36, 10, W / 2, H * 0.36, H * 0.3); g.addColorStop(0, tone); g.addColorStop(0.75, tone); g.addColorStop(0.78, '#fff'); g.addColorStop(1, '#e8e0d0'); x.fillStyle = g; x.beginPath(); x.arc(W / 2, H * 0.36, H * 0.28, 0, 7); x.fill()
  x.fillStyle = '#7a1f16'; x.textAlign = 'center'; x.font = `700 ${H * 0.13}px Arial, sans-serif`; x.fillText(name, W / 2, H * 0.8); x.font = `${H * 0.11}px Arial, sans-serif`; x.fillText(price, W / 2, H * 0.93)
}
const plan = (title: string, rooms: number) => (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = '#f7f5ef'; c.fillRect(0, 0, W, H); c.fillStyle = '#2b3a44'; c.font = `700 ${W * 0.095}px Arial, sans-serif`; c.fillText(title, W * 0.09, H * 0.12); c.font = `${W * 0.045}px Arial, sans-serif`; c.fillStyle = '#74808a'; c.fillText(`${[0, 0, 0, 65, 90, 110][rooms]} sqm, about`, W * 0.09, H * 0.17)
  const X = W * 0.1, Y = H * 0.25, w = W * 0.8, h = H * 0.6; c.strokeStyle = '#26323a'; c.lineWidth = 9; c.strokeRect(X, Y, w, h); c.lineWidth = 6; const n = rooms - 1
  for (let i = 0; i < n; i++) { const a = X + (w / n) * i; c.fillStyle = ['#e9d9c3', '#d9e2da', '#dfe0ea', '#eadfd8'][i]; c.fillRect(a + 5, Y + 5, w / n - 10, h * 0.4); c.beginPath(); c.moveTo(a, Y); c.lineTo(a, Y + h * 0.42); c.lineTo(a + (w / n) * 0.65, Y + h * 0.42); c.stroke(); c.fillStyle = '#fff'; c.fillRect(a + w / n / 2 - 24, Y + 26, 48, 62) }
  c.fillStyle = '#d6e3e8'; c.fillRect(X + 5, Y + h * 0.72, w * 0.32, h * 0.28 - 5); c.strokeRect(X, Y + h * 0.7, w * 0.33, h * 0.3); c.fillStyle = '#c2cdc0'; c.fillRect(X + w * 0.66, Y + h * 0.75, w * 0.34 - 5, h * 0.25 - 5); c.strokeRect(X + w * 0.66, Y + h * 0.74, w * 0.34, h * 0.26)
}

const LEVELS = [0, 3, 5, 8]
const builders: Record<SetName, (gl: THREE.WebGLRenderer) => Promise<SetPiece>> = {
  estate: buildEstate, site: buildSite,
  bedroom: async () => {
    const s = await indoor('bedroom', { dawn: 'dawn_awake' }, { at: [1.6, 1.6, -7], w: 14, h: 8 }), r = s.room!; await r.load('dawn_sleep')
    s.root.add(print(0.62, 0.36, abstract('#d9c4a4', '#8fa39a', '#46616b'), [-0.75, 1.65, -1.945], 0.42))
    s.asleep = on => { r.groups.get('sleep')!.visible = on; r.groups.get('awake')!.visible = !on; r.use(on ? 'dawn_sleep' : 'dawn_awake') }; return s
  },
  living: async () => {
    const s = await indoor('living', { day: 'day', dawn: 'day', night: 'night', dusk: 'dusk', rain: 'rain' }, { at: [1.8, 1.6, -7.5], w: 15, h: 8.5 }); s.parts.fan = pivot(s.room!.groups.get('fan')!, [0, 2.13, 0.25])
    s.root.add(print(0.72, 0.42, abstract('#e3cfae', '#a4654a', '#3e5a5e'), [-1.72, 1.64, -2.045], 0.4)); return s
  },
  kopitiam: async () => {
    const s = await indoor('kopitiam', { day: 'day', dusk: 'dusk', rain: 'rain' }); s.parts.fan = pivot(s.room!.groups.get('fan')!, [0, 2.72, 0.3])
    s.root.add(print(4.4, 0.5, text('KOPI  ·  TEH  ·  TOAST', null, '#fff3d6', 0.62), [0, 2.66, -2.224], 1.5))
    ;([['Kopi', '$1.40', '#4a2614'], ['Teh', '$1.40', '#c58a52'], ['Milo', '$1.80', '#6b4028'], ['Kaya toast', '$2.40', '#b9772f'], ['Eggs', '$1.80', '#f0c24a']] as const).forEach(([n, p, c], i) => s.root.add(print(0.4, 0.38, food(n, p, c), [-1.85 + i * 0.92, 2.05, -2.428], 1.25))); return s
  },
  hub: async () => {
    const s = await indoor('hub', { day: 'day' })
    s.root.add(print(2.4, 0.4, text('Flat Booking', null, '#f4f1ea', 0.75), [-2.1, 2.68, -2.42], 0.9), print(1.3, 0.34, text('Now serving 0218', '#14181c', '#ffb648', 0.55), [2.3, 2.68, -2.42], 1.2))
    s.root.add(print(1.54, 0.87, (c, W, H) => { c.fillStyle = '#eef2f4'; c.fillRect(0, 0, W, H); c.fillStyle = '#24343f'; c.font = '700 26px Arial, sans-serif'; c.fillText('Units left today', 22, 38); for (let y = 0; y < 6; y++) for (let x = 0; x < 12; x++) { const t = (x * 7 + y * 5) % 6 < 4; c.fillStyle = t ? '#c5ccd0' : '#4b9a6a'; c.fillRect(22 + x * 39.5, 56 + y * 37, 34, 31); if (!t) { c.fillStyle = '#fff'; c.fillRect(30 + x * 39.5, 69 + y * 37, 18, 4) } } }, [-1.75, 1.62, -2.372], 1.0))
    s.root.add(print(0.84, 1.17, (c, W, H) => { abstract('#dbe7ec', '#e6c39c', '#6f8f86')(c, W, H); c.fillStyle = '#25343c'; c.font = '700 74px Arial, sans-serif'; c.fillText('A home', 40, 120); c.fillText('of our own', 40, 205) }, [0.45, 1.5, -2.38], 0.75)); return s
  },
  gallery: async gl => {
    const s = await indoor('gallery', { day: 'day' })
    const mini = await estate(gl, [{ x: 0.62, z: -0.28, floors: 10, bays: 8, accent: '#c98a63', second: '#8a4f3a', front: 'windows', seed: 41 }, { x: 1.35, z: -0.34, floors: 14, bays: 7, accent: '#7fa3b8', second: '#3f6480', front: 'windows', seed: 42 }, { x: 2.1, z: -0.24, floors: 11, bays: 8, accent: '#b9c4a0', second: '#6f8a62', front: 'corridor', seed: 43 }].map(b => ({ ...b, front: b.front as Spec['front'], y: 0.776, scale: 0.0235 }))); mini.lit(0); s.root.add(mini.root)
    const n = await nature(), t: [number, number, number, number, number][] = []; for (let i = 0; i < 26; i++) t.push([0.2 + (i % 13) * 0.19 + (i % 3) * 0.02, i < 13 ? 0.2 + (i % 2) * 0.07 : 0.54 + (i % 2) * 0.04, 0.0125 + (i % 4) * 0.0025, i, 0.777]); s.root.add(n.plant('rain', t), n.cars([[0.7, 0.4, 0.024, 0, 0.779], [1.5, 0.44, 0.024, 3.14, 0.779], [2.2, 0.4, 0.024, 0, 0.779]], ['#e9e9e6', '#7a1c1f', '#26374f']))
    s.root.add(print(3.2, 0.44, text('New launch showroom', null, '#f3efe6', 0.68), [1.9, 2.45, -2.43], 0.95)); [[-2.55, '3-room', 3], [-1.25, '4-room', 4], [0.05, '5-room', 5]].forEach(([x, l, k]) => s.root.add(print(1, 1.42, plan(l as string, k as number), [x as number, 1.5, -2.412], 0.85)))
    s.root.add(print(1.8, 1.0, (c, W, H) => { abstract('#8fb7d6', '#dfe9ee', '#6d8f62')(c, W, H); for (let i = 0; i < 5; i++) { c.fillStyle = ['#e9ded0', '#dfe5e8', '#e6d3c3'][i % 3]; c.fillRect(40 + i * 92, 80 + (i % 2) * 30, 64, 200); c.fillStyle = '#6c7f8c'; for (let y = 0; y < 11; y++) for (let x = 0; x < 4; x++) c.fillRect(46 + i * 92 + x * 14, 90 + (i % 2) * 30 + y * 15, 9, 8) } }, [2.2, 1.5, -2.43], 1.05))
    const unit = mesh(new THREE.PlaneGeometry(0.05, 0.036), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc24a').multiplyScalar(2.5) }), [1.36, 1.2, -0.21]); unit.castShadow = false; s.root.add(unit); s.parts.unit = unit; return s
  },
  corridor: async () => {
    const s = await indoor('corridor', { day: 'shut' }, { at: [0, 3.5, 22], w: 60, h: 34, ry: Math.PI }, { door: 'shut' }), r = s.room!; await r.load('day'); s.parts.door = pivot(r.groups.get('door')!, [-0.46, 0, -1.12])
    s.root.add(print(0.22, 0.1, text('09-318', null, '#1d2429', 0.8), [0.72, 1.72, -1.032], 0.75))
    const end = await outside(44, 25, 'day'); end.position.set(-24, 2, 6); end.rotation.y = Math.PI / 2; s.root.add(end)
    s.open = k => { s.parts.door.rotation.y = k * 1.7; r.use('shut', 'day', Math.min(1, k * 1.6)) }; return s
  },
  flat: async () => {
    const fixed: Record<string, string> = { boxes: '0' }; for (let i = 0; i < 8; i++) fixed[`i${i}`] = '8'
    const s = await indoor('flat', { day: 'day0', dawn: 'day0', night: 'night0' }, { at: [0.6, 1.6, -7.5], w: 15, h: 8.5 }, fixed), r = s.room!, was = s.load!, set = s.mood!; let time = 'day'
    s.load = async m => { const t = m === 'night' ? 'night' : 'day'; await Promise.all([was(m), ...LEVELS.map(l => r.load(t + l))]) }
    s.mood = m => { time = m === 'night' ? 'night' : 'day'; set(m) }
    const items = Array.from({ length: 8 }, (_, i) => { const g = r.groups.get(`i${i}`)!; return pivot(g, base(g)) }), y = items.map(i => i.position.y); s.parts.boxes = r.groups.get('boxes')!; s.parts.noodles = r.groups.get('noodles')!
    const art = print(0.84, 0.5, abstract('#efe2c8', '#c98f6b', '#5b7a72'), [0, 0, 0], 0.62); art.position.set(-1.7, 1.65, -2.243); r.groups.get('i4')!.add(art)
    s.furnish = n => {
      items.forEach((o, i) => { const u = clamp(n - i), b = u < 1 ? 1 - Math.cos(u * Math.PI * 2) * Math.exp(-u * 5) : 1; o.visible = u > 0; o.scale.setScalar(Math.max(0.001, b)); o.position.y = y[i] + (1 - u) * 0.35 })
      s.parts.boxes.visible = n < 8; const h = LEVELS.findIndex(l => l >= n), hi = Math.max(1, h), a = LEVELS[hi - 1], c = LEVELS[hi]; r.use(time + a, time + c, clamp((n - a) / (c - a))); r.pin(time)
    }
    return s
  },
}
const made = new Map<SetName, Promise<SetPiece>>()
export const getSet = (gl: THREE.WebGLRenderer, n: SetName) => { let s = made.get(n); if (!s) { s = builders[n](gl); s.catch(() => made.delete(n)); made.set(n, s) } return s }
