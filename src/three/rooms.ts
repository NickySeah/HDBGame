import * as THREE from 'three'
import { color, data, model, parts } from './assets'
import type { Mood } from './sky'

/** Baked light is stored from 0 to this, so bright patches of sun survive an ordinary picture file. */
const RANGE = 4
export interface Light { map: { value: THREE.Texture | null }; next: { value: THREE.Texture | null }; mix: { value: number }; tint: { value: THREE.Color } }
export interface Room { root: THREE.Group; groups: Map<string, THREE.Group>; light: Light; use: (tag: string, next?: string, mix?: number) => void; load: (tag: string) => Promise<unknown>; pin: (time: string) => void }

/** Walls and furniture already carry their light, so each pixel only looks it up. People still throw a live shadow on them. */
const baked = (m: THREE.MeshStandardMaterial, l: Light) => {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { lm: l.map, lm2: l.next, lmix: l.mix, ltint: l.tint })
    s.vertexShader = 'attribute vec2 uv1;varying vec2 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=uv1;')
    s.fragmentShader = 'uniform sampler2D lm,lm2;uniform float lmix;uniform vec3 ltint;varying vec2 vL;\n' + s.fragmentShader
      .replace('#include <lights_pars_begin>', '#include <lights_pars_begin>').replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 lit=mix(texture2D(lm,vL).rgb,texture2D(lm2,vL).rgb,lmix)*${RANGE.toFixed(1)}*ltint;float sh=mix(.5,1.,getShadowMask());
        float lum=clamp(dot(lit,vec3(.33))*1.4,.12,1.4);reflectedLight.directDiffuse=vec3(0.);reflectedLight.directSpecular=vec3(0.);reflectedLight.indirectSpecular*=lum*sh;reflectedLight.indirectDiffuse=diffuseColor.rgb*lit*sh;`)
  }
  m.customProgramCacheKey = () => 'baked'; return m
}
const materials = new Map<string, Promise<THREE.MeshStandardMaterial>>()
const make = async (name: string, l: Light) => {
  if (name.startsWith('img:')) {
    const [, id, alpha] = name.split(':'); const m = baked(new THREE.MeshStandardMaterial({ map: await color(`p_${id}`), roughness: 0.62 }), l)
    if (alpha === '1') { m.alphaTest = 0.4; m.side = THREE.DoubleSide } return m
  }
  const [tex, , tint, rough, glow, metal] = name.split(';'), m = baked(new THREE.MeshStandardMaterial({ color: tint, roughness: +rough, metalness: +metal * 0.6, side: THREE.DoubleSide }), l)
  if (tex !== 'flat') { m.map = await color(tex); if (tex !== 'terrazzo') { m.normalMap = await data(`${tex}_n`); m.normalScale.setScalar(tex === 'cloth' ? 0.5 : 0.8) } if (tex === 'oak') m.roughnessMap = await data('oak_r') }
  if (+glow) { m.emissive.set(tint); m.emissiveIntensity = Math.min(3, +glow) } return m
}
/** `fixed` groups, such as furniture that comes and goes, always use the light of one bake. */
export const loadRoom = async (name: string, fixed: Record<string, string> = {}): Promise<Room> => {
  const fresh = (): Light => ({ map: { value: null }, next: { value: null }, mix: { value: 0 }, tint: { value: new THREE.Color('#fff') } })
  const root = new THREE.Group(), light = fresh(), pins = new Map<string, Light>(), groups = new Map<string, THREE.Group>()
  const src = await model(name), names = new Map<string, string>(); src.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) names.set(m.name, (m.material as THREE.Material).name) })
  await Promise.all([...parts(src)].map(async ([n, m]) => {
    const g = m.name.split('__')[0]; let to = groups.get(g); if (!to) { to = new THREE.Group(); groups.set(g, to); root.add(to) }
    let l = light; const pin = fixed[g]; if (pin) { l = pins.get(pin) ?? fresh(); pins.set(pin, l) }
    const k = `${name}|${pin ?? ''}|${names.get(n)}`; let mt = materials.get(k); if (!mt) materials.set(k, (mt = make(names.get(n)!, l)))
    const o = new THREE.Mesh(m.geometry, await mt); o.receiveShadow = true; to.add(o)
  }))
  const maps = new Map<string, THREE.Texture>(), load = async (tag: string) => { if (!maps.has(tag)) { const t = await color(`${name}_${tag}`); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 1; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; maps.set(tag, t) } return maps.get(tag) }
  const pin = (time: string) => pins.forEach((l, k) => { const t = maps.get(k) ?? maps.get(time + k); if (t) l.map.value = l.next.value = t })
  return { root, groups, light, load, use: (tag, next = tag, mix = 0) => { light.map.value = maps.get(tag) ?? light.map.value; light.next.value = maps.get(next) ?? light.map.value; light.mix.value = mix; pin('') }, pin }
}
/** The estate seen through a window: a picture taken once from the real one. */
export const outside = async (w: number, h: number, mood: Mood) => {
  const t = await color(`out_${mood}`); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); return m
}
