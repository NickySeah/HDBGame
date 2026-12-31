import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export type V3 = [number, number, number]
const mats = new Map<string, THREE.MeshStandardMaterial>()
/** One shared material per colour. `glow` makes it shine at night. */
export const mat = (color: string, glow = 0) => {
  const k = color + glow
  let m = mats.get(k)
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0 })
    if (glow) { m.emissive.set(color); m.emissiveIntensity = glow }
    mats.set(k, m)
  }
  return m
}
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material | string, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]) => {
  const o = new THREE.Mesh(g, typeof m === 'string' ? mat(m) : m)
  o.position.set(...at); o.rotation.set(...rot)
  o.castShadow = o.receiveShadow = true
  return o
}
/** A box with softened edges, placed by its centre. */
export const box = (w: number, h: number, d: number, m: THREE.Material | string, at: V3 = [0, 0, 0], r = 0.03, rot: V3 = [0, 0, 0]) =>
  mesh(r ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d), m, at, rot)
export const cyl = (rt: number, rb: number, h: number, m: THREE.Material | string, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]) =>
  mesh(new THREE.CylinderGeometry(rt, rb, h, 28), m, at, rot)
export const ball = (r: number, m: THREE.Material | string, at: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) => {
  const o = mesh(new THREE.SphereGeometry(r, 28, 20), m, at); o.scale.set(...s); return o
}
export const group = (at: V3, ...kids: THREE.Object3D[]) => { const g = new THREE.Group(); g.position.set(...at); if (kids.length) g.add(...kids); return g }

/** A flat sign drawn on a canvas. */
export const sign = (w: number, h: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void, at: V3, rot: V3 = [0, 0, 0], glow = 0) => {
  const W = 512, H = Math.round((512 * h) / w), cv = document.createElement('canvas')
  cv.width = W; cv.height = H
  draw(cv.getContext('2d')!, W, H)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, transparent: true })
  if (glow) { m.emissiveMap = t; m.emissive.set('#fff'); m.emissiveIntensity = glow }
  const o = mesh(new THREE.PlaneGeometry(w, h), m, at, rot); o.castShadow = false
  return o
}
export const text = (s: string, bg: string | null, fg: string, size = 0.62) => (c: CanvasRenderingContext2D, W: number, H: number) => {
  if (bg) { c.fillStyle = bg; c.fillRect(0, 0, W, H) }
  c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'
  let px = H * size
  do { c.font = `800 ${px}px "Gabarito Variable", system-ui, sans-serif`; px *= 0.94 } while (c.measureText(s).width > W * 0.92 && px > 8)
  c.fillText(s, W / 2, H * 0.53)
}
export const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n))
export const ease = (u: number) => { const t = clamp(u); return t * t * (3 - 2 * t) }
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u
/** 0 before a, 1 after b, eased between. */
export const span = (u: number, a: number, b: number) => ease((u - a) / (b - a))
export const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
