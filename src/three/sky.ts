import * as THREE from 'three'
import type { V3 } from './kit'

export type Mood = 'dawn' | 'day' | 'dusk' | 'night' | 'rain'
export interface Air { sun: V3; light: string; power: number; top: string; low: string; glow: string; cloud: string; shade: string; cover: number; ground: string; amb: number; exposure: number; haze: [number, number]; lit: number }
export const AIR: Record<Mood, Air> = {
  dawn: { sun: [-0.62, 0.26, 0.55], light: '#ffb67a', power: 4.6, top: '#5b87c4', low: '#f3c9a0', glow: '#ffb060', cloud: '#ffd9b8', shade: '#a5a0b8', cover: 0.5, ground: '#7a6f5c', amb: 1.05, exposure: 1.12, haze: [60, 520], lit: 0.14 },
  day: { sun: [0.45, 0.72, 0.52], light: '#fff0da', power: 5.2, top: '#2f6fc4', low: '#bcd6ea', glow: '#fff3d8', cloud: '#ffffff', shade: '#a9b8c9', cover: 0.47, ground: '#8a8672', amb: 1.05, exposure: 1.02, haze: [90, 700], lit: 0 },
  dusk: { sun: [-0.7, 0.17, 0.42], light: '#ff9f62', power: 3.6, top: '#4a6aa8', low: '#e8b894', glow: '#ff9a58', cloud: '#ffc4a0', shade: '#7d7596', cover: 0.52, ground: '#6d5a50', amb: 1.1, exposure: 1.4, haze: [60, 520], lit: 0.42 },
  night: { sun: [-0.35, 0.6, 0.5], light: '#9db4ff', power: 0.55, top: '#0a1330', low: '#2b3558', glow: '#27345e', cloud: '#2f3a5c', shade: '#141c38', cover: 0.5, ground: '#1c2030', amb: 1.0, exposure: 1.45, haze: [70, 480], lit: 0.58 },
  rain: { sun: [0.2, 0.8, 0.5], light: '#cdd8e4', power: 0.7, top: '#6f7d8c', low: '#a3adb5', glow: '#aab4bc', cloud: '#9aa5ae', shade: '#66727e', cover: 0.24, ground: '#5c6060', amb: 1.15, exposure: 1.5, haze: [40, 330], lit: 0.3 },
}

/** Draws the sky once per mood into a cube, which then lights the scene too. No cost per frame. */
export class Sky {
  private done = new Map<Mood, { cube: THREE.Texture; env: THREE.Texture }>(); private scene = new THREE.Scene(); private mat: THREE.ShaderMaterial; private pm: THREE.PMREMGenerator
  constructor(private gl: THREE.WebGLRenderer) {
    this.pm = new THREE.PMREMGenerator(gl)
    const c = () => ({ value: new THREE.Color() })
    this.mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: { top: c(), low: c(), glow: c(), cloud: c(), shade: c(), ground: c(), sun: { value: new THREE.Vector3() }, cover: { value: 0 }, disc: { value: 1 } },
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 top,low,glow,cloud,shade,ground,sun;uniform float cover,disc;
        float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.;a*=.5;}return s;}
        void main(){vec3 v=normalize(d);float y=max(v.y,0.);float c=max(dot(v,normalize(sun)),0.);
          vec3 col=mix(low,top,pow(y,.5));col+=glow*(pow(c,5.)*.28*(1.-y*.6)+pow(c,60.)*.5+pow(c,900.)*3.*disc);
          vec2 p=v.xz/(y+.16)*1.25+3.;float f=fbm(p),g=fbm(p+normalize(sun).xz*.22);float m=smoothstep(cover,cover+.24,f)*smoothstep(.015,.2,y);
          vec3 cl=mix(shade,cloud,clamp(.62+(f-g)*3.2,0.,1.))+glow*pow(c,12.)*.35;col=mix(col,cl,m*.92);
          col=mix(col,mix(low,ground*(.35+.3*max(sun.y,.2)),smoothstep(-.02,-.2,v.y)),smoothstep(0.,-.015,v.y));gl_FragColor=vec4(col,1.);}`,
    })
    this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), this.mat))
  }
  get(m: Mood) {
    let r = this.done.get(m); if (r) return r
    const a = AIR[m], u = this.mat.uniforms
    for (const k of ['top', 'low', 'glow', 'cloud', 'shade', 'ground'] as const) u[k].value.set(a[k])
    u.sun.value.set(...a.sun).normalize(); u.cover.value = a.cover; u.disc.value = m === 'day' || m === 'dawn' || m === 'dusk' ? 1 : 0
    const rt = new THREE.WebGLCubeRenderTarget(640, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cam = new THREE.CubeCamera(0.1, 50, rt)
    const tm = this.gl.toneMapping; this.gl.toneMapping = THREE.NoToneMapping; cam.update(this.gl, this.scene); this.gl.toneMapping = tm
    u.disc.value = 0; r = { cube: rt.texture, env: this.pm.fromScene(this.scene, 0, 0.1, 50).texture }; this.done.set(m, r); return r
  }
  /** Light and reflections as seen from inside a room. */
  room(scene: THREE.Scene, at: THREE.Vector3) { const o = scene.position.clone(); scene.position.sub(at); scene.updateMatrixWorld(); const t = this.pm.fromScene(scene, 0, 0.05, 200).texture; scene.position.copy(o); scene.updateMatrixWorld(); return t }
}
