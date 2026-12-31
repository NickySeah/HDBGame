import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { color, model, parts, surface } from './assets'
import { estate, type Spec } from './hdb'
import { group, mesh, rng, sign, text, type V3 } from './kit'
import type { SetPiece } from './sets'

type Item = [number, number, number?, number?, number?] // x, z, size, turn, y
const flat = (w: number, d: number, m: THREE.Material, x: number, y: number, z: number, tile: number) => {
  const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); const u = g.attributes.uv, p = g.attributes.position
  for (let i = 0; i < u.count; i++) u.setXY(i, (p.getX(i) + x) / tile, (p.getZ(i) + z) / tile)
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = true; return o
}
const bar = (w: number, h: number, d: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)); return g }
const solid = (gs: THREE.BufferGeometry[], m: THREE.Material) => { const o = new THREE.Mesh(mergeGeometries(gs), m); o.castShadow = o.receiveShadow = true; return o }
const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o)

const instanced = (src: THREE.Mesh, m: THREE.Material | THREE.Material[], items: Item[], tint?: string[]) => {
  const o = new THREE.InstancedMesh(src.geometry, m, items.length), t = new THREE.Matrix4(), c = new THREE.Color()
  items.forEach(([x, z, s = 1, r = 0, y = 0], i) => { o.setMatrixAt(i, t.makeRotationY(r).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z)); if (tint) o.setColorAt(i, c.set(tint[i % tint.length])) })
  o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o
}
export const nature = async () => {
  const [m, bark, leaf] = await Promise.all([model('nature'), color('bark'), color('leaf')]), all = [...parts(m).entries()]
  const wood = std({ map: bark, roughness: 1, color: '#b9ad9c' })
  const leaves = std({ map: leaf, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.95, alphaToCoverage: true, vertexColors: true, color: '#aebf7e' })
  // Light passes through leaves, so the shaded side stays green instead of going black.
  leaves.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS>0\nreflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*.05*vColor.r;\n#endif') }
  const pick = (k: string) => all.filter(([n]) => n === k || n.startsWith(`${k}_`)).map(([, v]) => v)
  const plant = (k: string, items: Item[]) => { const g = new THREE.Group(); for (const p of pick(k)) g.add(instanced(p, (p.material as THREE.Material).name === 'wood' ? wood : leaves, items)); return g }
  const CAR: Record<string, THREE.Material> = { paint: std({ color: '#fff', roughness: 0.28, metalness: 0.15 }), cglass: std({ color: '#10151a', roughness: 0.05, metalness: 0.2 }), lamp: std({ color: '#f4f6f8', roughness: 0.15 }), tail: std({ color: '#8f1414', roughness: 0.25 }), tyre: std({ color: '#17171a', roughness: 0.9 }), rim: std({ color: '#a9adb2', roughness: 0.3, metalness: 0.8 }), plate: std({ color: '#e9e6da' }) }
  const cars = (items: Item[], tint: string[]) => { const g = new THREE.Group(); for (const p of pick('car')) { const n = (p.material as THREE.Material).name; g.add(instanced(p, CAR[n], items, n === 'paint' ? tint : undefined)) } return g }
  return { plant, cars }
}
const turf = async () => {
  const g = await color('grass'), t = g.clone(); t.repeat.set(1, 1)
  const m = std({ map: t, roughness: 1, color: '#d9d2a6' })
  // Slow patches of tone, so the lawn never shows a repeating tile.
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}`)
    .replace('#include <map_fragment>', `vec3 a=texture2D(map,vMapUv).rgb,far=texture2D(map,vMapUv,6.).rgb;float dd=smoothstep(.1,.6,fwidth(vMapUv.x)*24.);a=mix(a,far,dd*.6);
    float l=nn(vMapUv*.55)*.5+nn(vMapUv*.13+9.)*.6+nn(vMapUv*1.9)*.25;diffuseColor.rgb*=a*(.72+.62*l)*mix(vec3(1.),vec3(1.35,1.12,.8),smoothstep(.75,1.15,nn(vMapUv*.21+4.)+nn(vMapUv*.8)*.4))*2.1;`) }
  return m
}
const lawn = (r: number, m: THREE.Material) => { const g = new THREE.CircleGeometry(r, 48); g.rotateX(-Math.PI / 2); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 2.2, p.getZ(i) / 2.2); const o = new THREE.Mesh(g, m); o.position.y = -0.05; o.receiveShadow = true; return o }

export const buildEstate = async (gl: THREE.WebGLRenderer): Promise<SetPiece> => {
  const specs: Spec[] = [
    { x: -22, z: -8, floors: 12, bays: 9, accent: '#c98a63', second: '#8a4f3a', ry: 0.1, no: '318', front: 'windows', seed: 1 },
    { x: 27, z: -12, floors: 10, bays: 11, accent: '#7fa3b8', second: '#3f6480', ry: -0.1, no: '319', front: 'corridor', seed: 2 },
    { x: 2, z: -54, floors: 16, bays: 9, accent: '#b9c4a0', second: '#6f8a62', no: '320', front: 'windows', seed: 3 },
    { x: -66, z: -36, floors: 14, bays: 8, accent: '#d9b36c', second: '#a8703c', ry: 0.35, no: '316', front: 'corridor', seed: 4 },
    { x: 72, z: -44, floors: 13, bays: 9, accent: '#c98a63', second: '#8a4f3a', ry: -0.3, no: '321', front: 'windows', seed: 5, far: true },
    { x: -40, z: -92, floors: 18, bays: 9, accent: '#8fa9bd', second: '#50718c', ry: 0.1, front: 'corridor', seed: 6, far: true },
    { x: 46, z: -100, floors: 20, bays: 8, accent: '#d0a08a', second: '#9c5b4a', ry: -0.1, front: 'windows', seed: 7, far: true },
    { x: -108, z: -84, floors: 15, bays: 10, accent: '#a9b98f', second: '#66805a', ry: 0.3, front: 'windows', seed: 8, far: true },
    { x: 112, z: -88, floors: 16, bays: 10, accent: '#c9b48a', second: '#8f7345', ry: -0.35, front: 'corridor', seed: 9, far: true },
  ]
  const more = rng(31), tones = [['#c98a63', '#8a4f3a'], ['#8fa9bd', '#50718c'], ['#b9c4a0', '#6f8a62'], ['#d9b36c', '#a8703c'], ['#d0a08a', '#9c5b4a']]
  for (let i = 0; i < 15; i++) { const a = -2.75 + (i / 14) * 2.36, R = 185 + more() * 120, c = tones[i % 5]; specs.push({ x: Math.cos(a) * R, z: Math.sin(a) * R - 10, ry: (more() - 0.5) * 0.7, floors: 12 + Math.floor(more() * 12), bays: 8 + Math.floor(more() * 5), accent: c[0], second: c[1], front: more() < 0.4 ? 'corridor' : 'windows', seed: 20 + i, far: true }) }
  const [e, n, grass, tar, pave, cement] = await Promise.all([estate(gl, specs), nature(), turf(), surface('asphalt', 1, { roughness: 0.95 }), surface('paving', 1, { roughness: 0.9, color: '#e6dfd2' }), surface('cement', 1, { roughness: 0.95 }, 0.4)])
  const root = new THREE.Group(), white = std({ color: '#d9d7cf', roughness: 0.85 }), steel = std({ color: '#7d8488', roughness: 0.45, metalness: 0.6 }), yellow = std({ color: '#d8b13c', roughness: 0.85 })
  root.add(e.root, lawn(420, grass), flat(280, 11, tar, 0, 0.0, 36, 3), flat(6, 34, pave, 6, 0.012, 3, 2.4), flat(170, 5, pave, 0, 0.02, 22, 2.4), flat(9, 7, pave, 6, 0.03, 20, 2.4))
  // Car park between the path and the road
  root.add(flat(52, 6.4, tar, -30, 0.005, 28, 3), flat(52, 6.4, tar, 42, 0.005, 28, 3))
  const lines: THREE.BufferGeometry[] = []; for (const cx of [-30, 42]) for (let i = 0; i <= 20; i++) lines.push(bar(0.1, 0.004, 4.6, cx - 25 + i * 2.5, 0.012, 27.4))
  for (let i = -24; i < 24; i++) lines.push(bar(2.4, 0.004, 0.13, i * 5.6, 0.008, 36)); root.add(solid(lines, white))
  const kerbs = [bar(280, 0.14, 0.18, 0, 0.05, 30.45), bar(280, 0.14, 0.18, 0, 0.05, 41.6), bar(170, 0.09, 0.12, 0, 0.03, 19.45), bar(170, 0.09, 0.12, 0, 0.03, 24.55)]; root.add(solid(kerbs, cement))
  // Covered walkway from block to block
  const posts: THREE.BufferGeometry[] = [], top: THREE.BufferGeometry[] = [bar(64, 0.16, 2.6, 2, 2.72, 13), bar(64, 0.24, 0.08, 2, 2.68, 14.32), bar(64, 0.24, 0.08, 2, 2.68, 11.68)]
  for (let x = -30; x <= 34; x += 4) for (const z of [12, 14]) posts.push(bar(0.14, 2.7, 0.14, x, 1.35, z)); root.add(solid(posts, white), solid(top, cement), flat(64, 2.4, pave, 2, 0.03, 13, 2.4))
  const r = rng(77), rain: Item[] = [], tall: Item[] = [], hedge: Item[] = []
  for (let i = 0; i < 40; i++) { const x = -84 + r() * 168, z = 8.5 + r() * 9; if (Math.abs(x - 6) > 9 && Math.abs(z - 13) > 2.4 && z > 6 && !rain.some(t => Math.hypot(t[0] - x, t[1] - z) < 8.5)) rain.push([x, z, 0.72 + r() * 0.35, r() * 6.3]) }
  for (let i = 0; i < 15; i++) rain.push([-98 + i * 14 + r() * 3, 45.5 + r() * 2, 0.95 + r() * 0.3, r() * 6.3])
  for (let i = 0; i < 130; i++) { const x = -170 + r() * 340, z = -28 - r() * r() * 190; if (specs.every(s => Math.hypot(s.x - x, s.z - z) > 21)) (r() < 0.6 ? rain : tall).push([x, z, 0.9 + r() * 0.5, r() * 6.3]) }
  for (const x of [-2.2, 14.6, -47, 60]) tall.push([x, 7.5 + r() * 2, 0.8 + r() * 0.2, r() * 6])
  for (let i = 0; i < 62; i++) { const x = -78 + i * 2.5; if (Math.abs(x - 6) > 5.5) { hedge.push([x, 18.9, 1, r() * 0.2]); if (i % 5 !== 2) hedge.push([x, 25, 0.9, 3.1 + r() * 0.2]) } }
  const paint = ['#e9e9e6', '#1d2024', '#8d9196', '#7a1c1f', '#26374f', '#c7c4ba', '#4d5358'], parked: Item[] = []
  for (const cx of [-30, 42]) for (let i = 0; i < 20; i++) if (r() < 0.62) parked.push([cx - 23.75 + i * 2.5, 27.5, 1, (r() < 0.5 ? 1 : -1) * Math.PI / 2 + (r() - 0.5) * 0.04])
  parked.push([-24, 33.3, 1, 0], [16, 38.7, 1, Math.PI], [-52, 38.7, 1, Math.PI], [64, 33.4, 1, 0])
  // Only what stands near the meeting point needs a shadow while people are in the picture.
  const near = (t: Item) => Math.hypot(t[0] - 6, t[1] - 18) < 34, away = [n.plant('rain', rain.filter(t => !near(t))), n.plant('tall', tall.filter(t => !near(t))), n.plant('hedge', hedge.filter(t => !near(t))), n.cars(parked, paint)]
  root.add(n.plant('rain', rain.filter(near)), n.plant('tall', tall.filter(near)), n.plant('hedge', hedge.filter(near)), ...away)
  // Street lamps and benches
  const pole: THREE.BufferGeometry[] = [], bulbs: THREE.BufferGeometry[] = []
  for (let i = -4; i <= 4; i++) { const x = i * 22 + 11; pole.push(new THREE.CylinderGeometry(0.05, 0.09, 7, 8).translate(x, 3.5, 30), bar(0.06, 0.06, 1.8, x, 7, 30.8)); bulbs.push(bar(0.22, 0.08, 0.6, x, 6.95, 31.6)) }
  for (const x of [-0.5, 12.5]) { pole.push(new THREE.CylinderGeometry(0.04, 0.06, 3.2, 8).translate(x, 1.6, 18.6)); bulbs.push(new THREE.SphereGeometry(0.16, 12, 8).translate(x, 3.3, 18.6)) }
  const lamp = std({ color: '#efe9da', emissive: '#ffd79a', emissiveIntensity: 0 }); root.add(solid(pole, steel), solid(bulbs, lamp))
  const seat: THREE.BufferGeometry[] = []; for (const x of [0.6, 11.4]) { for (let i = 0; i < 4; i++) seat.push(bar(1.7, 0.035, 0.095, x, 0.45, 18.2 + i * 0.115)); for (const q of [-0.7, 0.7]) seat.push(bar(0.08, 0.43, 0.38, x + q, 0.22, 18.37)) }
  root.add(solid(seat, std({ map: await color('oak'), roughness: 0.75, color: '#c9a585' })), solid([bar(1.2, 0.7, 0.5, 13.3, 0.35, 24.2)], yellow))
  const glow = mesh(new THREE.PlaneGeometry(1.66, 1.32), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc36b').multiplyScalar(2.2), transparent: true, opacity: 0.92 })); glow.castShadow = false
  const w = e.window(0, 0.62); glow.position.set(...w); glow.rotation.y = specs[0].ry!; root.add(glow)
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: spot(), color: '#ffb35a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 })); halo.scale.setScalar(4.2); halo.position.set(0, 0, 0.35); glow.add(halo)
  const arch = await flowers(); arch.position.set(6, 0.03, 19.1); root.add(arch)
  return { root, parts: { glow, arch }, indoor: false, wide: k => { e.wide(k); away.forEach(g => g.children.forEach(o => { o.castShadow = k })) }, lit: k => { e.lit(k); lamp.emissiveIntensity = k > 0.25 ? 5 : 0 } }
}
const spot = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.8)'); g.addColorStop(0.25, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) }
/** A wedding arch: leaves with small roses. */
const flowers = async () => {
  const n = await nature(), g = new THREE.Group(), r = rng(8), leaf: Item[] = [], m = new THREE.Matrix4(), q = new THREE.Quaternion()
  const curve = (k: number): V3 => { const s = k * 6.6; return s < 2.1 ? [-1.25, s, 0] : s > 4.5 ? [1.25, 6.6 - s, 0] : [Math.cos(Math.PI * (1 - (s - 2.1) / 2.4)) * 1.25, 2.1 + Math.sin(Math.PI * (s - 2.1) / 2.4) * 0.75, 0] }
  const src = n.plant('hedge', [[0, 0]]), one = (src.children[0] as THREE.InstancedMesh), ins = new THREE.InstancedMesh(one.geometry, one.material as THREE.Material, 34)
  for (let i = 0; i < 34; i++) { const p = curve(i / 33); ins.setMatrixAt(i, m.compose(new THREE.Vector3(p[0], p[1] - 0.12, p[2]), q.setFromEuler(new THREE.Euler(r() * 6, r() * 6, 0)), new THREE.Vector3(0.17, 0.42, 0.42))) }
  // Roses: a few cupped shells inside each other
  const petals: THREE.BufferGeometry[] = []; for (let k = 0; k < 4; k++) { const s = new THREE.SphereGeometry(1 - k * 0.2, 9, 5, 0, 5.2, 0.35 + k * 0.1, 1.3); s.rotateY(k * 1.7); s.translate(0, k * 0.12, 0); petals.push(s) }
  const rose = mergeGeometries(petals), roses = new THREE.InstancedMesh(rose, std({ color: '#fff', roughness: 0.75, side: THREE.DoubleSide }), 90), c = new THREE.Color()
  for (let i = 0; i < 90; i++) { const p = curve(r()), a = r() * 6.3, d = 0.12 + r() * 0.07; const s = 0.045 + r() * 0.045; roses.setMatrixAt(i, m.compose(new THREE.Vector3(p[0] + Math.cos(a) * d * 0.7, p[1] + Math.sin(a) * d * 0.7, 0.06 + r() * 0.14), q.setFromEuler(new THREE.Euler(1.1 + r() * 0.6, (r() - 0.5), r() * 6)), new THREE.Vector3(s, s, s))); roses.setColorAt(i, c.set(['#f6ece6', '#e9b9b4', '#d98c8f', '#fbf6ef'][i % 4])) }
  for (const o of [ins, roses]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; g.add(o) } void leaf; return g
}

export const buildSite = async (gl: THREE.WebGLRenderer): Promise<SetPiece> => {
  const W = 8 * 3.3, floors = 12
  const [b, back, n, soil, cement, pave, grass] = await Promise.all([
    estate(gl, [{ x: 0, z: 0, floors, bays: 8, accent: '#c98a63', second: '#8a4f3a', no: '7A', front: 'windows', seed: 14 }]),
    estate(gl, [{ x: -50, z: -62, floors: 14, bays: 9, accent: '#8fa9bd', second: '#50718c', front: 'corridor', seed: 15, far: true }, { x: 52, z: -70, floors: 11, bays: 10, accent: '#b9c4a0', second: '#6f8a62', front: 'windows', seed: 16, far: true }, { x: 4, z: -104, floors: 17, bays: 9, accent: '#d9b36c', second: '#a8703c', front: 'windows', seed: 17, far: true }]),
    nature(), surface('soil', 1, { roughness: 1 }), surface('cement', 0.4, { roughness: 0.95 }, 0.5), surface('paving', 1, { color: '#e6dfd2' }), turf()])
  const root = new THREE.Group(), built = group([0, 0, -14], b.root), frame = group([0, 0, -14])
  const yard = flat(120, 60, soil, 0, 0, -20, 17); root.add(lawn(400, grass), yard, back.root, built, frame, flat(120, 7, pave, 0, 0.02, 6, 2.4))
  const net = std({ color: '#3f8f6a', roughness: 0.9, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }), pipe = std({ color: '#9a9ea1', roughness: 0.4, metalness: 0.7 }), rebar = std({ color: '#6b4631', roughness: 0.9 })
  const boxUV = (g: THREE.BufferGeometry) => { const p = g.attributes.position, nn = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = Math.abs(nn.getX(i)) > 0.5, y = Math.abs(nn.getY(i)) > 0.5; u.setXY(i, x ? p.getZ(i) : p.getX(i), y ? p.getZ(i) : p.getY(i)) } return g }
  for (let f = 0; f <= floors; f++) {
    const lv = new THREE.Group(), h = f ? 2.8 : 3.6, y = f ? 3.6 + (f - 1) * 2.8 : 0, g: THREE.BufferGeometry[] = [bar(W, 0.24, 10, 0, y + h - 0.12, 0)]
    for (let i = 0; i <= 8; i++) for (const z of [-4.4, 0, 4.4]) g.push(bar(0.4, h, 0.5, -W / 2 + 0.3 + (i * (W - 0.6)) / 8, y + h / 2, z))
    g.push(bar(5, h, 0.2, 1, y + h / 2, -1), bar(0.2, h, 4, -6, y + h / 2, 0), bar(W, 0.45, 0.25, 0, y + h - 0.4, 4.6))
    lv.add(solid(g.map(boxUV), cement))
    const tubes: THREE.BufferGeometry[] = []; for (let i = 0; i <= 10; i++) for (const z of [5.5, 6.4]) tubes.push(bar(0.05, h, 0.05, -W / 2 - 0.4 + (i * (W + 0.8)) / 10, y + h / 2, z)); for (const z of [5.5, 6.4]) tubes.push(bar(W + 0.8, 0.05, 0.05, 0, y + h * 0.5, z), bar(W + 0.8, 0.05, 0.05, 0, y + h - 0.05, z)); tubes.push(bar(W + 0.8, 0.05, 0.9, 0, y + h - 0.12, 5.95)); lv.add(solid(tubes, pipe))
    const mesh1 = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.9, h), net); mesh1.position.set(0, y + h / 2, 6.46); lv.add(mesh1)
    const bars: THREE.BufferGeometry[] = []; for (let i = 0; i <= 8; i++) for (const z of [-4.4, 4.4]) for (const [a, c] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) bars.push(bar(0.03, 0.9, 0.03, -W / 2 + 0.3 + (i * (W - 0.6)) / 8 + a * 0.13, y + h + 0.45, z + c * 0.17)); const top = solid(bars, rebar); top.name = 'rebar'; lv.add(top)
    frame.add(lv)
  }
  // Tower crane with real lattice work
  const paint = std({ color: '#d9a32a', roughness: 0.55 }), lattice = (L: number, s: number, step: number) => { const g: THREE.BufferGeometry[] = []; for (const a of [-1, 1]) for (const c of [-1, 1]) g.push(bar(0.14, L, 0.14, (a * s) / 2, L / 2, (c * s) / 2)); for (let y = 0; y < L; y += step) { const d = Math.hypot(s, step), t = Math.atan2(s, step), k = (y / step) % 2 ? 1 : -1; for (const q of [-1, 1]) g.push(bar(0.07, d, 0.07, 0, y + step / 2, (q * s) / 2, 0, 0, k * t), bar(0.07, d, 0.07, (q * s) / 2, y + step / 2, 0, k * t, 0, 0), bar(s, 0.07, 0.07, 0, y, (q * s) / 2)) } return solid(g, paint) }
  const mast = group([21, 0, -17], lattice(56, 1.5, 1.6)), arm = lattice(36, 1.1, 1.3); arm.rotation.z = Math.PI / 2; const tail = lattice(9, 1.1, 1.3); tail.rotation.z = -Math.PI / 2; const head = lattice(6, 1, 1.2)
  const jib = group([0, 56, 0], arm, tail, head, solid([bar(3, 2, 1.8, 7.5, -0.6, 0)], cement), solid([bar(1.6, 2, 1.5, 0.2, -1.2, 1.3)], std({ color: '#e9e6de', roughness: 0.5 })), solid([bar(30.6, 0.05, 0.05, -15, 3.2, 0, 0, 0, Math.atan2(5.6, 30)), bar(8.8, 0.05, 0.05, 4, 3.2, 0, 0, 0, -Math.atan2(5.6, 7.6))], pipe))
  const hook = group([-20, 0, 0], solid([bar(0.05, 14, 0.05, -0.3, -7, 0), bar(0.05, 14, 0.05, 0.3, -7, 0)], pipe), solid([bar(5, 0.24, 2.4, 0, -14.2, 0)], cement)); jib.add(hook); mast.add(jib); root.add(mast)
  // Hoarding along the pavement
  const sheet = document.createElement('canvas'); sheet.width = 128; sheet.height = 8; const sx = sheet.getContext('2d')!; for (let i = 0; i < 128; i++) { const v = 200 + Math.sin((i / 128) * Math.PI * 16) * 38; sx.fillStyle = `rgb(${v},${v},${v})`; sx.fillRect(i, 0, 1, 8) }
  const rib = new THREE.CanvasTexture(sheet); rib.wrapS = THREE.RepeatWrapping; rib.repeat.x = 34; rib.colorSpace = THREE.SRGBColorSpace; rib.anisotropy = 4
  const fence = new THREE.Mesh(new THREE.BoxGeometry(108, 2.4, 0.08), std({ map: rib, color: '#dfe3e0', roughness: 0.55, metalness: 0.15 })); fence.position.set(0, 1.25, 0); fence.castShadow = fence.receiveShadow = true
  const band = new THREE.Mesh(new THREE.BoxGeometry(108, 0.35, 0.1), std({ map: rib, color: '#2d6b57', roughness: 0.55 })); band.position.set(0, 0.35, 0.003); root.add(fence, band, sign(7.4, 1.35, text('Your future home', '#f3efe6', '#24453a', 0.55), [-9, 1.55, 0.07]))
  for (let i = 0; i < 5; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(2.4 + i * 0.4, 20, 10, 0, 6.3, 0, 1.55), soil); const p = h.geometry.attributes.position, r = rng(i + 3); for (let k = 0; k < p.count; k++) p.setXYZ(k, p.getX(k) * (0.93 + r() * 0.14), p.getY(k) * (0.9 + r() * 0.2), p.getZ(k)); h.geometry.computeVertexNormals(); h.position.set(-34 + i * 16, 0, -4.5 - (i % 2) * 2); h.scale.set(1.5, 0.6, 1); h.castShadow = h.receiveShadow = true; root.add(h) }
  const r = rng(5), trees: Item[] = [[-24, 10.5, 0.8], [17, 10.2, 0.7, 2], [33, 10, 0.85, 1], [-40, 10, 0.8, 4]]; for (let i = 0; i < 34; i++) { const x = -110 + r() * 220, z = -52 - r() * 60; if (Math.abs(x) > 12 || z < -118) if ([[-50, -62], [52, -70], [4, -104]].every(([a, c]) => Math.hypot(a - x, c - z) > 21)) trees.push([x, z, 0.9 + r() * 0.4, r() * 6]) }
  const hedge: Item[] = []; for (let i = 0; i < 44; i++) hedge.push([-54 + i * 2.5, 10.2, 1, r() * 0.2]); root.add(n.plant('rain', trees), n.plant('hedge', hedge))
  return { root, parts: { built, frame, jib, hook, mast }, indoor: false, wide: k => { b.wide(k); back.wide(k) }, lit: k => { b.lit(k); back.lit(k) } }
}
