import * as THREE from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const images = new THREE.TextureLoader()
const url = (f: string) => `${import.meta.env.BASE_URL}3d/${f}`
const once = <T>(make: (f: string) => Promise<T>) => { const m = new Map<string, Promise<T>>(); return (f: string) => { let p = m.get(f); if (!p) { p = make(f); p.catch(() => m.delete(f)); m.set(f, p) } return p } }

export const model = once(async f => {
  const r = await fetch(url(`${f}.glb`)).catch(() => null)
  if (r?.ok) return (await gltf.parseAsync(await r.arrayBuffer(), '')).scene
  // Some hosts, such as the Claude preview, do not serve .glb. `npm run build:preview` makes these copies for them.
  const { glb } = await (await fetch(url(`${f}.json`))).json() as { glb: string }
  return (await gltf.parseAsync(Uint8Array.from(atob(glb), c => c.charCodeAt(0)).buffer, '')).scene
})
/** How sharp slanted surfaces stay. The stage lowers it on weak devices. */
export const quality = { max: 4 }
const texture = (srgb: boolean) => once(async f => {
  const t = await images.loadAsync(url(`${f}.webp`))
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = quality.max
  return t
})
export const color = texture(true)
export const data = texture(false)

/** The named meshes of a model, with plain numbers and their placement already applied. */
export const parts = (root: THREE.Object3D) => {
  const out = new Map<string, THREE.Mesh>(); root.updateMatrixWorld(true)
  root.traverse(o => {
    const m = o as THREE.Mesh; if (!m.isMesh) return
    const g = m.geometry.clone()
    for (const k of Object.keys(g.attributes)) {
      const a = g.attributes[k]; if (a.array instanceof Float32Array && !(a as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute) continue
      const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j)
      g.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize))
    }
    g.applyMatrix4(m.matrixWorld); const n = new THREE.Mesh(g, m.material); n.name = m.name; out.set(m.name, n)
  })
  return out
}
/** A surface with colour and relief that repeats every `size` metres. */
export const surface = async (name: string, repeat = 1, o: THREE.MeshStandardMaterialParameters = {}, bump = 1) => {
  const [a, b] = await Promise.all([color(name), data(`${name}_n`).catch(() => null)]), own = (t: THREE.Texture) => { const c = t.clone(); c.repeat.setScalar(repeat); return c }
  return new THREE.MeshStandardMaterial({ map: own(a), normalMap: b && bump ? own(b) : null, normalScale: new THREE.Vector2(bump, bump), roughness: 0.9, ...o })
}
