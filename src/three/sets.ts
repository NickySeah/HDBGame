import * as THREE from 'three'
import { ball, box, cyl, group, mat, mesh, rng, sign, text, type V3 } from './kit'

export type SetName = 'estate' | 'bedroom' | 'kopitiam' | 'living' | 'hub' | 'gallery' | 'site' | 'corridor' | 'flat'
export interface SetPiece { root: THREE.Group; parts: Record<string, THREE.Object3D>; indoor: boolean; lit?: (on: number) => void }

const WALLS = ['#f6c9c0', '#ffe6a8', '#cfdaff', '#ffd9b0'], TRIMS = ['#ef5b3f', '#22409a', '#6f86dd', '#e58a4b']

/** An HDB slab block, 3 m a bay and 2.8 m a floor. */
export const block = (o: { floors: number; bays: number; style: number; no?: string; seed: number }) => {
  const { floors, bays } = o, W = bays * 3, F = 2.8, H = floors * F, D = 9, g = new THREE.Group()
  const wall = WALLS[o.style], trim = TRIMS[o.style], r = rng(o.seed)
  g.add(box(W, H, D, wall, [0, 3.4 + H / 2, 0], 0), box(W * 0.94, 3.4, D * 0.7, '#8f9cc9', [0, 1.7, -0.6], 0), box(W + 0.5, 0.9, D + 0.6, trim, [0, 3.4 + H + 0.45, 0], 0), box(4, 2.6, 4, wall, [W * 0.2, 3.4 + H + 2, 0], 0))
  for (let i = 0; i <= bays; i++) g.add(box(0.5, 3.4, 0.5, '#fff', [-W / 2 + i * 3, 1.7, D / 2 - 0.3], 0))
  const n = floors * bays, day = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.4 }), win = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.7, 1.35), day, n)
  const night = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.7, 1.35), new THREE.MeshBasicMaterial({ color: '#fff' }), n)
  const parapet = new THREE.InstancedMesh(new THREE.BoxGeometry(W + 0.1, 0.95, 0.25), mat(trim), floors)
  const m = new THREE.Matrix4(), c = new THREE.Color(), lamps: number[] = []
  for (let f = 0; f < floors; f++) {
    parapet.setMatrixAt(f, m.makeTranslation(0, 3.4 + f * F + 0.45, D / 2 + 0.55))
    for (let b = 0; b < bays; b++) {
      const i = f * bays + b
      m.makeTranslation(-W / 2 + 1.5 + b * 3, 3.4 + f * F + 1.75, D / 2 + 0.03); win.setMatrixAt(i, m); night.setMatrixAt(i, m); lamps.push(r())
      win.setColorAt(i, c.set(r() > 0.5 ? '#51669f' : '#6479b5'))
    }
    g.add(box(W + 0.1, 0.16, 1, '#fff', [0, 3.4 + f * F, D / 2 + 0.3], 0))
  }
  parapet.castShadow = parapet.receiveShadow = true
  g.add(win, night, parapet)
  if (o.no) for (const s of [1, -1]) g.add(sign(6, 4, text(o.no, null, trim, 0.8), [s * (W / 2 + 0.03), 3.4 + H - 4.5, 0], [0, (s * Math.PI) / 2, 0]))
  if (o.no) g.add(sign(5, 3.4, text(o.no, wall, trim, 0.8), [-W / 2 + 3.2, 3.4 + H - 2.6, D / 2 + 0.72]))
  const lit = (on: number) => {
    lamps.forEach((l, i) => night.setColorAt(i, c.set(l < on ? (l * 97 % 1 > 0.3 ? '#ffd27a' : '#ffe9b8') : '#2a3a78')))
    night.visible = on > 0; win.visible = on <= 0
    if (night.instanceColor) night.instanceColor.needsUpdate = true
  }
  lit(0)
  /** Where a window is, for zooming in: 0 to 1 up the block. */
  const spot = (up: number): V3 => { const f = Math.min(floors - 1, Math.floor(up * floors)); return [-W / 2 + 1.5 + Math.floor(bays * 0.6) * 3, 3.4 + f * F + 1.75, D / 2 + 0.1] }
  return { g, lit, spot, H: H + 3.4 }
}

const tree = (at: V3, s = 1, seed = 1) => {
  const r = rng(seed * 991), g = group(at, cyl(0.22, 0.34, 3, '#8a5a40', [0, 1.5, 0]))
  for (let i = 0; i < 5; i++) g.add(ball(1.35 + r() * 0.5, i % 2 ? '#4d9a5d' : '#5fae66', [(r() - 0.5) * 2.4, 3.6 + r() * 1.5, (r() - 0.5) * 2.4], [1, 0.82, 1]))
  g.scale.setScalar(s); return g
}
const plant = (at: V3, s = 1) => {
  const g = group(at, cyl(0.15, 0.11, 0.24, '#c96b4c', [0, 0.12, 0]))
  for (let i = 0; i < 9; i++) { const l = ball(0.17, i % 2 ? '#3f8f5a' : '#5fae66', [0, 0, 0], [0.32, 1, 0.13]); const a = i * 0.7; l.position.set(Math.cos(a) * 0.12, 0.38 + (i % 3) * 0.06, Math.sin(a) * 0.12); l.rotation.set(Math.sin(a) * 0.65, -a, -Math.cos(a) * 0.65); g.add(l) }
  g.scale.setScalar(s); return g
}
const chair = (at: V3, ry = 0, color = '#ef5b3f') => {
  const g = group(at, cyl(0.19, 0.2, 0.05, color, [0, 0.43, 0]))
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(cyl(0.017, 0.022, 0.42, '#fff', [x * 0.12, 0.21, z * 0.12], [z * 0.12, 0, -x * 0.12]))
  g.rotation.y = ry; return g
}

/** A room open towards the camera, with a real little town outside the window. */
const room = (o: { w: number; d: number; h?: number; wall: string; side?: string; floor: string; tile?: boolean; window?: [number, number, number, number]; planks?: boolean }) => {
  const h = o.h ?? 2.8, g = new THREE.Group(), T = 0.12, side = o.side ?? o.wall
  g.add(box(o.w, 0.1, o.d, o.floor, [0, -0.05, 0], 0))
  if (o.tile) { for (let i = 1; i < o.w / 0.6; i++) g.add(box(0.012, 0.004, o.d, '#c3ccec', [-o.w / 2 + i * 0.6, 0.002, 0], 0)); for (let i = 1; i < o.d / 0.6; i++) g.add(box(o.w, 0.004, 0.012, '#c3ccec', [0, 0.002, -o.d / 2 + i * 0.6], 0)) }
  if (o.planks) for (let i = 1; i < o.d / 0.24; i++) g.add(box(o.w, 0.004, 0.01, '#94694a', [0, 0.002, -o.d / 2 + i * 0.24], 0))
  g.add(box(T, h, o.d, side, [-o.w / 2 - T / 2, h / 2, 0], 0), box(T, h, o.d, side, [o.w / 2 + T / 2, h / 2, 0], 0))
  const z = -o.d / 2 - T / 2, parts: Record<string, THREE.Object3D> = {}
  if (o.window) {
    const [x, y, w, wh] = o.window, l = -o.w / 2, r = o.w / 2
    g.add(box(x - w / 2 - l, h, T, o.wall, [(l + x - w / 2) / 2, h / 2, z], 0), box(r - x - w / 2, h, T, o.wall, [(r + x + w / 2) / 2, h / 2, z], 0), box(w, y - wh / 2, T, o.wall, [x, (y - wh / 2) / 2, z], 0), box(w, h - y - wh / 2, T, o.wall, [x, (h + y + wh / 2) / 2, z], 0))
    for (const s of [-1, 1]) g.add(box(0.07, wh + 0.14, 0.18, '#fff', [x + s * w / 2, y, z], 0.01), box(w + 0.14, 0.07, 0.18, '#fff', [x, y + s * wh / 2, z], 0.01))
    g.add(box(0.045, wh, 0.06, '#fff', [x, y, z], 0))
    const out = group([x, -24, -75]); parts.outside = out
    const a = block({ floors: 12, bays: 8, style: 0, no: '318', seed: 5 }), b = block({ floors: 9, bays: 9, style: 1, no: '42B', seed: 9 }), c = block({ floors: 14, bays: 6, style: 2, seed: 12 })
    a.g.position.set(-16, 0, 0); b.g.position.set(14, 0, -8); c.g.position.set(42, 0, -26); out.add(a.g, b.g, c.g); g.add(out)
    ;(g as unknown as { lit: (n: number) => void }).lit = n => { a.lit(n); b.lit(n); c.lit(n) }
  } else g.add(box(o.w, h, T, o.wall, [0, h / 2, z], 0))
  // Seen from below only, and lets the sun through so rooms stay bright.
  const ceiling = mesh(new THREE.PlaneGeometry(o.w, o.d + 3), '#f2f4fc', [0, h, 1.5], [Math.PI / 2, 0, 0]); ceiling.castShadow = ceiling.receiveShadow = false; g.add(ceiling)
  g.add(box(o.w, 0.09, 0.03, '#fff', [0, 0.045, -o.d / 2 + 0.015], 0), box(0.03, 0.09, o.d, '#fff', [-o.w / 2 + 0.015, 0.045, 0], 0), box(0.03, 0.09, o.d, '#fff', [o.w / 2 - 0.015, 0.045, 0], 0))
  return { g, parts, lit: (g as unknown as { lit?: (n: number) => void }).lit }
}
const picture = (at: V3, w: number, h: number, a: string, b: string, rot: V3 = [0, 0, 0]) => { const g = group(at, box(w + 0.08, h + 0.08, 0.04, '#fff'), box(w, h, 0.045, a, [0, 0, 0.004], 0), ball(h * 0.24, b, [w * 0.12, 0, 0.026], [1, 1, 0.06])); g.rotation.set(...rot); return g }
const pendant = (at: V3) => group(at, cyl(0.008, 0.008, 0.6, '#33489c', [0, 0.45, 0]), cyl(0.07, 0.24, 0.18, '#ffc83d', [0, 0.1, 0]), ball(0.075, mat('#fff3cf', 1.5), [0, 0.02, 0]))
const sofa = (at: V3, c = '#3f8f8a') => group(at, box(1.7, 0.3, 0.75, c, [0, 0.25, 0], 0.09), box(1.7, 0.5, 0.2, c, [0, 0.55, -0.3], 0.09), box(0.2, 0.42, 0.75, c, [-0.8, 0.4, 0], 0.08), box(0.2, 0.42, 0.75, c, [0.8, 0.4, 0], 0.08), box(0.4, 0.34, 0.13, '#ffc83d', [-0.45, 0.56, -0.12], 0.06, [-0.25, 0.1, 0.1]), box(0.4, 0.34, 0.13, '#f6c9c0', [0.4, 0.56, -0.12], 0.06, [-0.25, -0.1, 0]))
const laptop = (at: V3, ry = 0) => { const g = group(at, box(0.36, 0.018, 0.25, '#c9d3f3', [0, 0.01, 0], 0.008)); const lid = group([0, 0.018, 0.125], box(0.36, 0.24, 0.014, '#33489c', [0, 0.12, 0], 0.006), box(0.33, 0.21, 0.004, mat('#dfe9ff', 0.8), [0, 0.12, -0.009], 0)); lid.rotation.x = 0.3; g.add(lid); g.rotation.y = ry; return g }

const builders: Record<SetName, () => SetPiece> = {
  estate: () => {
    const root = new THREE.Group()
    root.add(mesh(new THREE.CircleGeometry(420, 48), '#8fc58a', [0, -0.05, 0], [-Math.PI / 2, 0, 0]), box(260, 0.06, 11, '#69749c', [0, 0, 34], 0), box(9, 0.07, 80, '#e7dccb', [6, 0, -8], 0), box(150, 0.07, 5, '#e7dccb', [0, 0.01, 22], 0))
    for (let i = -9; i < 10; i++) root.add(box(5, 0.02, 0.35, '#fff', [i * 12, 0.05, 34], 0))
    const spec: [number, number, number, number, number, number, string?][] = [[-22, -6, 12, 9, 0, 0.12, '318'], [26, -10, 10, 11, 1, -0.1, '42B'], [2, -52, 16, 9, 2, 0, '105'], [-62, -34, 14, 8, 3, 0.35], [66, -42, 13, 9, 0, -0.3], [-40, -88, 18, 9, 1, 0.1], [44, -96, 20, 8, 2, -0.1], [-100, -80, 15, 10, 2, 0.3], [104, -84, 16, 10, 3, -0.35]]
    const blocks = spec.map(([x, z, f, b, style, ry, no], i) => { const k = block({ floors: f, bays: b, style, no, seed: 31 + i * 7 }); k.g.position.set(x, 0, z); k.g.rotation.y = ry; root.add(k.g); return k })
    const r = rng(77)
    for (let i = 0; i < 26; i++) { const x = -78 + r() * 156, z = 12 + r() * 14; if (Math.abs(x - 6) > 7 && Math.abs(z - 22) > 4) root.add(tree([x, 0, z], 0.9 + r() * 0.7, i + 1)) }
    for (let i = 0; i < 12; i++) root.add(tree([-70 + i * 13, 0, 44 + r() * 6], 1.1 + r() * 0.5, i + 40))
    for (const [x, c, d] of [[-30, '#ef5b3f', 31], [12, '#ffc83d', 36.5], [38, '#fff', 31]] as const) root.add(group([x, 0, d], box(4.2, 1, 1.8, c, [0, 0.75, 0], 0.3), box(2.3, 0.8, 1.6, '#33489c', [-0.1, 1.5, 0], 0.3), ...[-1.3, 1.3].map(w => cyl(0.36, 0.36, 1.9, '#221c22', [w, 0.36, 0], [Math.PI / 2, 0, 0]))))
    const glow = mesh(new THREE.PlaneGeometry(1.9, 1.5), new THREE.MeshBasicMaterial({ color: '#ffdf8a' })); glow.castShadow = false
    const s = blocks[0].spot(0.62); glow.position.set(s[0], s[1], s[2] + 0.02); blocks[0].g.add(glow)
    const arch = group([6, 0, 19.2], cyl(0.06, 0.06, 2.3, '#fff', [-1.15, 1.15, 0]), cyl(0.06, 0.06, 2.3, '#fff', [1.15, 1.15, 0]))
    for (let i = 0; i <= 26; i++) { const a = (i / 26) * Math.PI; arch.add(ball(0.13 + (i % 3) * 0.03, ['#f6a9bb', '#fff', '#ef5b3f', '#5fae66'][i % 4], [Math.cos(a) * 1.15, 2.2 + Math.sin(a) * 0.5, (i % 2) * 0.08])) }
    root.add(arch)
    return { root, parts: { glow, arch, home: blocks[0].g }, indoor: false, lit: n => blocks.forEach(b => b.lit(n)) }
  },
  bedroom: () => {
    const k = room({ w: 4.6, d: 4, wall: '#cfd9ff', side: '#c3cffb', floor: '#b98a63', planks: true, window: [1.05, 1.6, 1.5, 1.25] })
    k.g.add(box(1.75, 0.3, 2.15, '#8f5a45', [-0.75, 0.2, -0.85], 0.05), box(1.68, 0.22, 2.08, '#fff', [-0.75, 0.42, -0.85], 0.09), box(1.85, 0.95, 0.1, '#8f5a45', [-0.75, 0.6, -1.93], 0.05), box(0.68, 0.14, 0.4, '#f6c9c0', [-1.13, 0.58, -1.6], 0.07), box(0.68, 0.14, 0.4, '#f6c9c0', [-0.37, 0.58, -1.6], 0.07))
    const quilt = group([-0.75, 0.56, -0.45], box(1.76, 0.2, 1.36, '#22409a', [0, 0, 0], 0.09), box(1.77, 0.21, 0.2, '#fff', [0, 0.005, -0.62], 0.09)); for (const z of [-0.2, 0.15, 0.5]) quilt.add(box(1.775, 0.205, 0.05, '#4d69c9', [0, 0.003, z], 0.02))
    k.g.add(quilt, box(0.42, 0.42, 0.4, '#8f5a45', [0.45, 0.21, -1.7], 0.03), cyl(0.05, 0.07, 0.14, '#fff', [0.45, 0.49, -1.7]), cyl(0.09, 0.15, 0.17, mat('#ffe2a0', 0.5), [0.45, 0.64, -1.7]), mesh(new THREE.CircleGeometry(0.85, 40), '#f6c9c0', [0.9, 0.006, 0.4], [-Math.PI / 2, 0, 0]), picture([-0.75, 1.75, -1.97], 0.9, 0.55, '#ffe6a8', '#ef5b3f'), box(0.6, 2, 1.2, '#fff', [1.98, 1, -0.4], 0.03), box(0.02, 0.4, 0.03, '#33489c', [1.67, 1, -0.45], 0), plant([1.75, 0, 0.9], 1.4))
    return { root: k.g, parts: { ...k.parts, quilt }, indoor: true, lit: k.lit }
  },
  kopitiam: () => {
    const k = room({ w: 7, d: 5, h: 3.2, wall: '#ffe6a8', side: '#ffdf97', floor: '#dfe5f7', tile: true })
    k.g.add(box(4.4, 1, 0.7, '#fff', [0, 0.5, -1.95], 0.03), box(4.5, 0.06, 0.8, '#8f9cc9', [0, 1.02, -1.95], 0.02), box(5, 0.62, 0.16, '#ef5b3f', [0, 2.6, -2.35], 0.04), sign(4.6, 0.56, text('Kopi · Teh · Toast', '#ef5b3f', '#fff', 0.7), [0, 2.6, -2.26], [0, 0, 0], 0.25))
    ;[['Kopi  1.40', -1.7], ['Teh  1.40', -0.57], ['Milo  1.80', 0.57], ['Toast  2.40', 1.7]].forEach(([t, x]) => k.g.add(sign(0.95, 0.5, text(t as string, '#fff', '#22409a', 0.42), [x as number, 1.92, -2.48], [0, 0, 0], 0.2)))
    for (let i = 0; i < 7; i++) k.g.add(cyl(0.05, 0.04, 0.1, i % 2 ? '#fff' : '#f6c9c0', [-1.5 + i * 0.16, 1.1, -1.85])); k.g.add(cyl(0.13, 0.15, 0.32, '#aab4d6', [1.2, 1.21, -1.95]), cyl(0.13, 0.15, 0.4, '#aab4d6', [1.6, 1.25, -1.95]))
    const table = (at: V3) => group(at, cyl(0.5, 0.5, 0.05, '#fff', [0, 0.7, 0]), cyl(0.05, 0.05, 0.68, '#33489c', [0, 0.34, 0]), cyl(0.26, 0.3, 0.05, '#33489c', [0, 0.025, 0]))
    k.g.add(table([0, 0, 0.35]), chair([-0.72, 0, 0.35]), chair([0.72, 0, 0.35]), table([-2.35, 0, -0.75]), chair([-2.95, 0, -0.75], 0, '#ffc83d'), chair([-1.75, 0, -0.75], 0, '#ffc83d'), table([2.45, 0, -0.75]), chair([1.85, 0, -0.75], 0, '#ffc83d'), chair([3.05, 0, -0.75], 0, '#ffc83d'))
    for (const x of [-0.22, 0.22]) k.g.add(group([x, 0.77, 0.4], cyl(0.055, 0.042, 0.09, '#fff'), cyl(0.048, 0.048, 0.006, '#5a2c18', [0, 0.042, 0]), cyl(0.085, 0.07, 0.012, '#fff', [0, -0.045, 0])))
    k.g.add(cyl(0.13, 0.13, 0.015, '#f6c9c0', [0, 0.735, 0.2]), box(0.15, 0.035, 0.09, '#c98a4b', [0, 0.76, 0.2], 0.015))
    const fan = group([0, 2.95, 0.3], cyl(0.09, 0.09, 0.12, '#fff')); for (let i = 0; i < 3; i++) { const b = group([0, 0, 0], box(0.75, 0.015, 0.14, '#fff', [0.45, 0, 0], 0.005)); b.rotation.y = (i * Math.PI * 2) / 3; fan.add(b) }
    k.g.add(fan)
    return { root: k.g, parts: { fan }, indoor: true }
  },
  living: () => {
    const k = room({ w: 5.6, d: 4.2, wall: '#f6c9c0', side: '#f3beb3', floor: '#c49a74', planks: true, window: [1.2, 1.6, 1.8, 1.2] })
    k.g.add(box(1.7, 0.06, 0.8, '#fff', [0, 0.73, 0.25], 0.025)); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.g.add(cyl(0.025, 0.02, 0.7, '#8f5a45', [x * 0.76, 0.36, 0.25 + z * 0.32]))
    k.g.add(chair([-0.38, 0, -0.35], 0, '#3f8f8a'), chair([0.38, 0, -0.35], 0, '#3f8f8a'), laptop([0, 0.76, 0.18]), cyl(0.04, 0.034, 0.09, '#ef5b3f', [0.55, 0.805, 0.3]), box(0.22, 0.012, 0.3, '#fff', [-0.6, 0.768, 0.28], 0, [0, 0.3, 0]), pendant([0, 2.1, 0.1]), sofa([-1.75, 0, -1.55]), box(0.9, 1.9, 0.3, '#fff', [2.3, 0.95, -1.85], 0.02), picture([-1.75, 1.75, -2.07], 1, 0.6, '#cfdaff', '#ffc83d'), picture([-0.55, 1.85, -2.07], 0.4, 0.5, '#ffe6a8', '#3f8f8a'), plant([-0.55, 0, -1.75], 1.5))
    ;['#ef5b3f', '#22409a', '#ffc83d', '#3f8f8a', '#8f6bc9'].forEach((c, i) => k.g.add(box(0.07, 0.28, 0.2, c, [2 + i * 0.09, 1.6, -1.69], 0.005), box(0.07, 0.24, 0.2, c, [2.25 + i * 0.08, 1.05, -1.69], 0.005)))
    return { root: k.g, parts: k.parts, indoor: true, lit: k.lit }
  },
  hub: () => {
    const k = room({ w: 7.4, d: 5, h: 3.2, wall: '#e2e8fb', side: '#d5ddf7', floor: '#f0f3fc', tile: true })
    k.g.add(box(7.4, 0.6, 0.1, '#22409a', [0, 2.7, -2.4], 0), sign(2.2, 0.5, text('Flat booking', null, '#fff', 0.72), [-2.2, 2.7, -2.34]), box(1.6, 0.42, 0.1, '#0f1b4d', [2.4, 2.7, -2.32], 0.03), sign(1.5, 0.36, text('Now 0218', '#0f1b4d', '#ffc83d', 0.75), [2.4, 2.7, -2.26], [0, 0, 0], 0.8))
    k.g.add(box(2.7, 0.72, 0.7, '#fff', [0, 0.36, 0.45], 0.03), box(2.8, 0.05, 0.85, '#ef5b3f', [0, 0.745, 0.45], 0.02), chair([-0.4, 0, -0.35], 0, '#33489c'), chair([0.4, 0, -0.35], 0, '#33489c'))
    const units = sign(0.72, 0.44, (c, W, H) => { c.fillStyle = '#f7f9ff'; c.fillRect(0, 0, W, H); for (let y = 0; y < 6; y++) for (let x = 0; x < 10; x++) { c.fillStyle = (x * 7 + y * 5) % 6 < 4 ? '#ef5b3f' : '#7f98ee'; c.fillRect(14 + x * 49, 12 + y * 49, 41, 41) } }, [0, 0, 0.022], [0, 0, 0], 0.7)
    const screen = group([-1.75, 1.75, -2.3], box(1.5, 0.94, 0.05, '#0f1b4d', [0, 0, 0], 0.02)); units.scale.setScalar(1.95); units.position.z = 0.04; screen.add(units); k.g.add(screen)
    const paper = group([0.25, 0.78, 0.35], box(0.24, 0.012, 0.33, '#fff', [0, 0, 0], 0), box(0.16, 0.002, 0.012, '#8f9cc9', [0, 0.008, -0.09], 0), box(0.16, 0.002, 0.012, '#8f9cc9', [0, 0.008, -0.05], 0), box(0.1, 0.002, 0.012, '#22409a', [0.02, 0.008, 0.1], 0))
    k.g.add(paper, plant([-3.2, 0, -2], 1.7), plant([3.2, 0, -2], 1.7)); for (let i = 0; i < 3; i++) k.g.add(chair([1.6 + i * 0.55, 0, -1.9], 0, '#ffc83d'))
    k.g.add(sign(1, 1.3, (c, W, H) => { c.fillStyle = '#ffc83d'; c.fillRect(0, 0, W, H); c.fillStyle = '#22409a'; c.font = '800 88px "Gabarito Variable", sans-serif'; c.fillText('A home', 60, 150); c.fillText('of our', 60, 245); c.fillText('own', 60, 340) }, [0.35, 1.7, -2.42]))
    return { root: k.g, parts: { paper }, indoor: true }
  },
  gallery: () => {
    const k = room({ w: 7.4, d: 5, h: 3.2, wall: '#a9c8ff', side: '#9dbcf7', floor: '#eef1fc', tile: true })
    k.g.add(sign(3.4, 0.6, text('New launch', null, '#fff', 0.8), [0, 2.6, -2.42]), box(2.5, 0.75, 1.3, '#fff', [1.35, 0.375, 0], 0.04), box(2.4, 0.05, 1.2, '#8fc58a', [1.35, 0.78, 0], 0.01))
    ;([[0.55, -0.2, 9, 0], [1.3, -0.3, 13, 1], [2.1, -0.15, 10, 2]] as const).forEach(([x, z, f, s]) => { const b = block({ floors: f, bays: 6, style: s, seed: f }); b.g.scale.setScalar(0.031); b.g.position.set(x, 0.8, z); k.g.add(b.g) })
    for (let i = 0; i < 9; i++) { const t = tree([0.35 + i * 0.25, 0.8, 0.35 + (i % 2) * 0.12], 0.036, i + 3); k.g.add(t) }
    const plan = (x: number, c: string, t: string) => k.g.add(box(1, 1.35, 0.05, '#fff', [x, 1.45, -2.4], 0.02), sign(0.86, 0.24, text(t, c, '#fff', 0.7), [x, 1.93, -2.365]), box(0.7, 0.05, 0.02, '#33489c', [x, 1.7, -2.37], 0), box(0.7, 0.05, 0.02, '#33489c', [x, 1.05, -2.37], 0), box(0.05, 0.7, 0.02, '#33489c', [x - 0.33, 1.38, -2.37], 0), box(0.05, 0.7, 0.02, '#33489c', [x + 0.33, 1.38, -2.37], 0), box(0.4, 0.04, 0.02, '#33489c', [x - 0.13, 1.38, -2.37], 0))
    plan(-2.5, '#3f8f8a', '3-room'); plan(-1.25, '#ef5b3f', '4-room'); plan(0, '#8f6bc9', '5-room'); k.g.add(plant([-3.3, 0, -1.9], 1.7))
    const unit = mesh(new THREE.PlaneGeometry(0.075, 0.055), new THREE.MeshBasicMaterial({ color: '#ffd84a' }), [1.35, 1.2, -0.135]); unit.castShadow = false; k.g.add(unit)
    return { root: k.g, parts: { unit }, indoor: true }
  },
  site: () => {
    const root = new THREE.Group(), floors = 12, W = 24
    root.add(mesh(new THREE.CircleGeometry(300, 40), '#d9a273', [0, -0.05, 0], [-Math.PI / 2, 0, 0]))
    const built = block({ floors, bays: 8, style: 0, no: '7A', seed: 4 }); built.g.position.set(0, 0, -14)
    const frame = group([0, 0, -14])
    for (let f = 0; f <= floors; f++) {
      const lv = new THREE.Group(); lv.add(box(W, 0.35, 9, '#aab4d6', [0, f ? 3.4 + (f - 1) * 2.8 + 2.8 : 3.4, 0], 0))
      const pil = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 1, 0.5), mat('#8f9cc9'), 18), m = new THREE.Matrix4(), h = f ? 2.8 : 3.4, y = f ? 3.4 + (f - 1) * 2.8 + 1.4 : 1.7
      for (let i = 0; i < 18; i++) pil.setMatrixAt(i, m.makeScale(1, h, 1).setPosition(-W / 2 + 0.3 + (i % 9) * 2.92, y, i < 9 ? 4 : -4))
      pil.castShadow = true; lv.add(pil); frame.add(lv)
    }
    const mast = group([19, 0, -16], box(1.4, 58, 1.4, '#ffc83d', [0, 29, 0], 0)); for (let i = 0; i < 19; i++) mast.add(box(1.5, 0.2, 1.5, '#e0a51f', [0, 3 * i + 2, 0], 0))
    const jib = group([0, 56, 0], box(38, 1, 1, '#ffc83d', [-13, 0, 0], 0), box(5, 2.2, 1.8, '#8f9cc9', [9, -0.4, 0], 0.1), box(2, 2.2, 2, '#fff', [0, -1.8, 1.2], 0.1)), hook = group([-20, 0, 0], box(0.12, 14, 0.12, '#33489c', [0, -7, 0], 0), box(5, 0.5, 2, '#aab4d6', [0, -14.2, 0], 0)); jib.add(hook); mast.add(jib)
    root.add(built.g, frame, mast)
    for (let i = -7; i < 8; i++) root.add(box(5.9, 2.4, 0.15, i % 2 ? '#fff' : '#22409a', [i * 6, 1.2, 0], 0))
    root.add(sign(11, 2, text('Your future home', '#fff', '#22409a', 0.6), [-9, 1.25, 0.1]))
    for (let i = 0; i < 4; i++) root.add(ball(2 + i * 0.4, '#c98a5e', [-26 + i * 14, 0, -4 - i], [1.6, 0.5, 1]))
    root.add(box(90, 0.05, 7, '#e7dccb', [0, 0, 5], 0)); for (const [x, z, s] of [[-24, 9, 1.2], [17, 3.2, 0.9], [30, 8, 1.3], [-34, 4, 1]] as const) root.add(tree([x, 0, z], s, x + 50))
    const back = [block({ floors: 14, bays: 8, style: 2, seed: 8 }), block({ floors: 11, bays: 9, style: 3, seed: 3 })]; back[0].g.position.set(-46, 0, -60); back[1].g.position.set(48, 0, -66); root.add(back[0].g, back[1].g)
    return { root, parts: { built: built.g, frame, jib, hook, mast }, indoor: false, lit: n => { built.lit(n); back.forEach(b => b.lit(n)) } }
  },
  corridor: () => {
    const root = new THREE.Group(), L = 13
    root.add(box(L, 0.1, 2.4, '#d9cba8', [0, -0.05, 0.2], 0), box(L, 0.1, 3.4, '#fff', [0, 2.75, 0], 0), box(L, 0.95, 0.14, '#ef5b3f', [0, 0.47, 1.45], 0), box(L, 0.08, 0.24, '#fff', [0, 0.97, 1.45], 0.02))
    const wallX = (a: number, b: number, y0 = 0, y1 = 2.7) => root.add(box(b - a, y1 - y0, 0.14, '#ffe6a8', [(a + b) / 2, (y0 + y1) / 2, -1.05], 0))
    wallX(-L / 2, -0.5); wallX(0.5, L / 2); wallX(-0.5, 0.5, 2.15)
    const door = group([-0.46, 0, -1.02], box(0.92, 2.12, 0.06, '#22409a', [0.46, 1.07, 0], 0.015), box(0.6, 0.6, 0.02, '#33489c', [0.46, 1.5, 0.035], 0.01), box(0.6, 0.7, 0.02, '#33489c', [0.46, 0.6, 0.035], 0.01), ball(0.035, '#ffc83d', [0.82, 1.02, 0.06]))
    root.add(box(0.07, 2.2, 0.2, '#fff', [-0.52, 1.1, -1.03], 0), box(0.07, 2.2, 0.2, '#fff', [0.52, 1.1, -1.03], 0), box(1.1, 0.07, 0.2, '#fff', [0, 2.17, -1.03], 0), door)
    root.add(sign(0.5, 0.2, text('#09-318', '#fff', '#22409a', 0.7), [0.85, 1.75, -0.97]), box(0.8, 0.02, 0.45, '#8f5a45', [0, 0.01, -0.7], 0.005))
    // Behind the door
    const light = mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ color: '#fff3d0' }), [0, 1.3, -2.6]); light.castShadow = false
    root.add(light, box(3, 0.1, 2, '#e9d5b5', [0, -0.05, -2], 0))
    for (const x of [-3.6, 3.6]) { root.add(box(0.92, 2.12, 0.08, '#ef8f5e', [x, 1.06, -0.98], 0.01)); for (let i = 0; i < 6; i++) root.add(box(0.025, 2.05, 0.025, '#fff', [x - 0.38 + i * 0.152, 1.04, -0.9], 0)); for (const y of [0.4, 1.1, 1.8]) root.add(box(0.86, 0.03, 0.025, '#fff', [x, y, -0.9], 0)) }
    for (const x of [-2.1, 2.1]) root.add(box(1.1, 0.9, 0.04, '#a9d4ff', [x, 1.55, -0.97], 0), box(1.2, 0.06, 0.08, '#fff', [x, 1.08, -0.95], 0), box(1.2, 0.06, 0.08, '#fff', [x, 2.02, -0.95], 0), box(0.04, 0.9, 0.06, '#fff', [x, 1.55, -0.95], 0))
    root.add(plant([-1.2, 0, -0.75], 1.3), plant([1.35, 0, -0.75], 1.7), plant([2.7, 0, -0.75], 1.2), group([-2.6, 0, -0.65], box(0.7, 0.3, 0.25, '#8f5a45', [0, 0.2, 0], 0.01), box(0.12, 0.08, 0.24, '#fff', [-0.2, 0.39, 0], 0.03), box(0.12, 0.08, 0.24, '#ef5b3f', [0, 0.39, 0], 0.03)))
    const out = group([0, -26, 90]), a = block({ floors: 13, bays: 9, style: 2, seed: 6 }); a.g.rotation.y = Math.PI; out.add(a.g); root.add(out)
    return { root, parts: { door, light }, indoor: true, lit: a.lit }
  },
  flat: () => {
    const k = room({ w: 5.8, d: 4.6, h: 3.3, wall: '#fbfcff', side: '#eef1fc', floor: '#d8bd98', planks: true, window: [0.3, 1.55, 2.3, 1.35] })
    const items: THREE.Object3D[] = [
      sofa([-1.75, 0, -1.3]), mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.015, 44), '#f6c9c0', [-0.55, 0.008, -0.2]), pendant([0.3, 2.1, 0.1]),
      group([1.75, 0, -1.85], box(1.9, 0.86, 0.6, '#3f8f8a', [0, 0.43, 0], 0.02), box(1.94, 0.05, 0.64, '#fff', [0, 0.885, 0], 0.01), box(1.9, 0.55, 0.32, '#3f8f8a', [0, 1.95, -0.12], 0.02), cyl(0.1, 0.1, 0.14, '#ef5b3f', [0.4, 0.98, 0]), cyl(0.09, 0.07, 0.12, '#ffc83d', [-0.4, 0.97, 0])),
      picture([-1.75, 1.75, -2.27], 1.05, 0.62, '#ffe6a8', '#ef5b3f'), plant([-2.6, 0, 0.1], 1.9), plant([-0.65, 0, -2], 1.6),
      group([2.45, 0, 0.1], box(0.4, 1.5, 0.9, '#fff', [0, 0.75, 0], 0.02), box(0.1, 0.3, 0.5, '#ef5b3f', [-0.14, 1.65, 0], 0.02)),
    ]
    items.forEach(i => { i.userData.y = i.position.y; k.g.add(i) })
    const boxes = group([1.9, 0, 0.7], box(0.55, 0.4, 0.45, '#cf9d68', [0, 0.2, 0], 0.01), box(0.45, 0.34, 0.4, '#c18e5a', [0.05, 0.57, 0], 0.01, [0, 0.3, 0]), box(0.56, 0.02, 0.08, '#f1dcbc', [0, 0.402, 0], 0))
    const noodles = group([0, 0, 0.55], box(0.75, 0.2, 0.5, '#cf9d68', [0, 0.1, 0], 0.01)); for (const x of [-0.18, 0.18]) noodles.add(cyl(0.065, 0.05, 0.13, '#fff', [x, 0.265, 0]), cyl(0.066, 0.06, 0.05, '#ef5b3f', [x, 0.29, 0]))
    noodles.visible = false; k.g.add(boxes, noodles)
    const furniture = new THREE.Group(); furniture.userData.items = items
    return { root: k.g, parts: { ...k.parts, furniture, boxes, noodles }, indoor: true, lit: k.lit }
  },
}
const built = new Map<SetName, SetPiece>()
export const getSet = (n: SetName) => { let s = built.get(n); if (!s) built.set(n, (s = builders[n]())); return s }

/** Shows `n` pieces of furniture, the last one still dropping in. */
export const furnish = (s: SetPiece, n: number) => {
  const items = s.parts.furniture.userData.items as THREE.Object3D[]
  items.forEach((o, i) => { const u = Math.max(0, Math.min(1, n - i)), b = u < 1 ? 1 - Math.cos(u * Math.PI * 2.5) * Math.exp(-u * 4) : 1; o.visible = u > 0; o.scale.setScalar(Math.max(0.001, b)); o.position.y = o.userData.y + (1 - u) * 0.5 })
  s.parts.boxes.visible = n < items.length
}
