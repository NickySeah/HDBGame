import * as THREE from 'three'
import { color, data, model, parts } from './assets'
import { rng, type V3 } from './kit'

/** One bay is 3.3 m wide, one floor is 2.8 m, and the void deck is 3.6 m high. */
export const BAY = 3.3, FLOOR = 2.8, VOID = 3.6, DEPTH = 9.9
export interface Spec { x: number; z: number; ry?: number; y?: number; scale?: number; floors: number; bays: number; accent: string; second?: string; no?: string; front: 'corridor' | 'windows'; seed: number; far?: boolean }

const uNight = { value: 0 }
/** The baked block texture, with paint that can be tinted and windows that can be lit. */
const skin = (map: THREE.Texture, mask: THREE.Texture) => {
  const uniforms = { uMask: { value: mask }, uNight }, m = new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 0, side: THREE.DoubleSide })
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = 'attribute vec3 aTint;attribute float aLit;varying vec3 vTint;varying float vLit;varying float vIn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint=aTint;vLit=aLit;vIn=position.z;')
    s.fragmentShader = 'uniform sampler2D uMask;uniform float uNight;varying vec3 vTint;varying float vLit;varying float vIn;\n' + s.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\nvec4 k=texture2D(uMask,vMapUv);vec3 raw=diffuseColor.rgb;diffuseColor.rgb*=mix(vec3(1.),vTint,k.r)*mix(1.,.45,smoothstep(-.4,-2.6,vIn));')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(max(k.b,.35),.07,step(.8,k.g));')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=0.;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor=mix(material.specularColor,vec3(.22),step(.8,k.g));')
      .replace('#include <emissivemap_fragment>', `float on=step(.001,vLit);vec3 warm=mix(vec3(1.,.62,.28),vec3(.86,.93,1.),step(.72,fract(vLit*7.31)));
        totalEmissiveRadiance+=uNight*(on*smoothstep(.3,.6,k.g)*warm*(.35+raw*1.9)*(.6+vLit*.8)+smoothstep(-.12,-.5,vIn)*(1.-step(.3,k.g))*raw*vec3(1.,.9,.72)*.55);`)
  }
  return m
}
const KINDS = ['c0', 'c1', 'c2', 'c3', 'w0', 'w1', 'w2', 'w3']
/** Photographs each bay from the front, so that distant blocks can be flat pictures of the real thing. */
const flatten = (gl: THREE.WebGLRenderer, geo: Map<string, THREE.BufferGeometry>, map: THREE.Texture) => {
  const rt = new THREE.WebGLRenderTarget(2048, 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 }), s = new THREE.Scene(), cam = new THREE.OrthographicCamera(-BAY / 2, BAY * 7.5, FLOOR, 0, -5, 5)
  const m = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, toneMapped: false }); KINDS.forEach((k, i) => { const o = new THREE.Mesh(geo.get(k)!, m); o.position.x = i * BAY; s.add(o) })
  const was = gl.getRenderTarget(); gl.setRenderTarget(rt); gl.clear(); gl.render(s, cam); gl.setRenderTarget(was); return rt.texture
}
let ready: Promise<{ geo: Map<string, THREE.BufferGeometry>; mat: THREE.Material; far: THREE.Material }> | undefined
const kit = (gl: THREE.WebGLRenderer) => (ready ??= Promise.all([model('hdb'), color('hdb'), data('hdb_mask')]).then(([m, map, mask]) => {
  const geo = new Map([...parts(m)].map(([k, v]) => [k, v.geometry]))
  KINDS.forEach((k, i) => { const g = new THREE.PlaneGeometry(BAY, FLOOR).translate(0, FLOOR / 2, 0), u = g.attributes.uv; for (let j = 0; j < 4; j++) u.setX(j, (i + 0.01 + u.getX(j) * 0.98) / 8); geo.set(`far-${k}`, g) })
  return { geo, mat: skin(map, mask), far: skin(flatten(gl, geo, map), flatten(gl, geo, mask)) }
}))

export interface Estate { root: THREE.Group; lit: (on: number) => void; wide: (on: boolean) => void; window: (block: number, up: number) => V3 }
/** Builds many blocks as a handful of instanced meshes, so an estate costs about a dozen draw calls. */
export const estate = async (gl: THREE.WebGLRenderer, specs: Spec[]): Promise<Estate> => {
  const { geo, mat, far } = await kit(gl), root = new THREE.Group()
  const list = new Map<string, { m: THREE.Matrix4; tint: THREE.Color; lamp: number }[]>()
  const white = new THREE.Color('#ffffff'), frames: THREE.Matrix4[] = []
  const solid = new THREE.MeshStandardMaterial({ map: await color('cement'), color: '#cfcac0', roughness: 0.95 }), box = new THREE.BoxGeometry(1, 1, 1), boxes: THREE.Matrix4[] = [], deco: { m: THREE.Matrix4; no: string; c: string; w: number }[] = []
  for (const s of specs) {
    const r = rng(s.seed * 77 + 5), W = s.bays * BAY, at = new THREE.Matrix4().makeRotationY(s.ry ?? 0).scale(new THREE.Vector3().setScalar(s.scale ?? 1)).setPosition(s.x, s.y ?? 0, s.z); frames.push(at)
    const accent = new THREE.Color(s.accent), second = new THREE.Color(s.second ?? s.accent)
    const put = (name: string, x: number, y: number, z: number, ry = 0, tint = white, lamp = 0, sy = 1, sx = 1) => {
      const m = new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(sx, sy, 1)).setPosition(x, y, z).premultiply(at)
      const k = s.far && /^[cw]\d/.test(name) ? `far-${name}` : name; let a = list.get(k); if (!a) list.set(k, (a = [])); a.push({ m, tint, lamp })
    }
    const slab = (w: number, h: number, d: number, x: number, y: number, z: number) => boxes.push(new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y, z).premultiply(at))
    const core = Math.floor(s.bays * 0.3), H = VOID + s.floors * FLOOR
    for (let b = 0; b < s.bays; b++) {
      const x = -W / 2 + BAY / 2 + b * BAY
      for (const [side, ry] of [[1, 0], [-1, Math.PI]] as const) {
        const kind = (side > 0) === (s.front === 'corridor') ? 'c' : 'w'
        // Nobody ever sees the back, so it stays a plain wall.
        if (side < 0) { put('end', x, 0, -DEPTH / 2, ry, white, 0, H / FLOOR); continue }
        put('void', x, 0, (side * DEPTH) / 2, ry); put('roof', x, H, (side * DEPTH) / 2, ry, accent)
        // Slab blocks have their lifts and stairs in a tower on the corridor side.
        const tower = kind === 'c' && b === core && s.bays > 6
        for (let f = 0; f < s.floors; f++) {
          const y = VOID + f * FLOOR
          if (tower) continue
          const v = kind === 'c' ? [1, 3, 0, 1, 2, 3, 1, 0][Math.floor(r() * 8)] : [0, 2, 1, 0, 3, 0, 2, 1][Math.floor(r() * 8)]
          put(kind + (kind === 'w' && (b === 0 || b === s.bays - 1) ? 3 : v), x, y, (side * DEPTH) / 2, ry, kind === 'c' ? ((f + 1) % 5 ? accent : second) : (b % 4 === 1 ? second : accent), r())
        }
        if (tower) {
          const out = 1.7, z = (side * DEPTH) / 2
          for (let f = -1; f <= s.floors; f++) {
            const y = f < 0 ? 0 : VOID + f * FLOOR, sy = f < 0 ? VOID / FLOOR : 1
            put('endp', x, y, z + side * out, ry, second, 0, sy)
            for (const q of [-1, 1]) put('endp', x + q * BAY * 0.5, y, z + side * (out - 1.65), ry + (q * side * Math.PI) / 2, accent, 0, sy)
          }
          slab(BAY + 0.3, 0.3, 4, x, H + FLOOR + 0.15, z + side * (out - 1.9))
        }
      }
    }
    for (const q of [-1, 1]) for (let i = -1; i <= 1; i++) {
      put('end', (q * W) / 2, 0, i * BAY, (q * Math.PI) / 2, white, 0, VOID / FLOOR)
      for (let f = 0; f < s.floors; f++) put(i ? 'end' : 'endp', (q * W) / 2, VOID + f * FLOOR, i * BAY, (q * Math.PI) / 2, i ? white : accent)
      put('roof', (q * W) / 2, H, i * BAY, (q * Math.PI) / 2, accent)
    }
    slab(W - 0.3, s.floors * FLOOR, DEPTH - 3.4, 0, VOID + (s.floors * FLOOR) / 2, -1.2); slab(W - 0.1, 0.2, DEPTH - 0.1, 0, H + 0.1, 0); slab(BAY * 2, 2.6, 4.5, W * 0.18, H + 1.3, -0.6); slab(BAY * 2.2, 0.2, 5, W * 0.18, H + 2.7, -0.6); slab(2.2, 1.5, 2.2, -W * 0.3, H + 0.75, -1)
    if (s.no) for (const q of [-1, 1]) deco.push({ m: new THREE.Matrix4().makeRotationY((q * Math.PI) / 2).setPosition((q * (W / 2 + 0.05)), H - 5.2, 0).premultiply(at), no: s.no, c: s.accent, w: 6.4 })
  }
  const all: THREE.InstancedMesh[] = [], lamps: { a: THREE.InstancedBufferAttribute; l: number[] }[] = []
  for (const [k, items] of list) {
    const g = geo.get(k)!.clone(), n = items.length, tint = new Float32Array(n * 3), lit = new THREE.InstancedBufferAttribute(new Float32Array(n), 1), o = new THREE.InstancedMesh(g, k.startsWith('far') ? far : mat, n)
    items.forEach((i, j) => { o.setMatrixAt(j, i.m); i.tint.toArray(tint, j * 3) })
    g.setAttribute('aTint', new THREE.InstancedBufferAttribute(tint, 3)); g.setAttribute('aLit', lit)
    o.receiveShadow = true; o.castShadow = !k.startsWith('far'); o.frustumCulled = false; root.add(o); if (o.castShadow) all.push(o); lamps.push({ a: lit, l: items.map(i => i.lamp) })
  }
  const roofs = new THREE.InstancedMesh(box, solid, boxes.length); boxes.forEach((m, i) => roofs.setMatrixAt(i, m)); roofs.castShadow = roofs.receiveShadow = true; roofs.frustumCulled = false; root.add(roofs)
  for (const d of deco) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const c = cv.getContext('2d')!
    c.fillStyle = '#26211d'; c.font = '700 128px "Arial Narrow", Arial, Helvetica, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(d.no, 128, 86, 240)
    c.globalCompositeOperation = 'destination-out'; const r = rng(d.no.length * 91 + 3); for (let i = 0; i < 260; i++) { c.globalAlpha = r() * 0.25; c.fillRect(r() * 256, r() * 160, 1 + r() * 2, 4 + r() * 26) }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
    const o = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.w * 0.625), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 })); o.applyMatrix4(d.m); o.receiveShadow = true; root.add(o)
  }
  return {
    root,
    lit: on => { uNight.value = on > 0 ? Math.min(1.4, 0.35 + on * 1.6) : 0; lamps.forEach(({ a, l }) => { l.forEach((v, i) => { a.setX(i, v < on ? 0.02 + v / on * 0.98 : 0) }); a.needsUpdate = true }) },
    wide: on => { all.forEach(o => { o.castShadow = on }) },
    window: (i, up) => { const s = specs[i], f = Math.min(s.floors - 1, Math.floor(up * s.floors)); const v = new THREE.Vector3(-s.bays * BAY / 2 + BAY / 2 + Math.floor(s.bays * 0.6) * BAY - 0.4, VOID + f * FLOOR + 1.52, DEPTH / 2 + 0.02).applyMatrix4(frames[i]); return [v.x, v.y, v.z] },
  }
}
