import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Look } from '../engine/state'
import { quality, stage, type Quality, type Shot } from '../three/stage'

export const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
/** Cutscenes are skipped when the device cannot draw 3D, or the player asked for less motion. */
export const canPlayFilms = () => !calm() && stage() !== null

/** A living 3D picture, or the drawn one when 3D is not available. */
export const View = ({ shot, id, looks, children }: { shot: Shot; id: string; looks: [Look, Look]; children: ReactNode }) => {
  const host = useRef<HTMLDivElement>(null)
  const st = stage()
  const key = JSON.stringify(looks)
  const [bad, setBad] = useState(false)
  useEffect(() => {
    if (!st || !host.current) return
    const h = host.current
    st.setLooks(looks); st.frozen = calm(); st.mount(h); st.hold(shot, () => setBad(true))
    return () => { if (st.canvas.parentElement === h) st.stop() }
  }, [id, bad])
  useEffect(() => { st?.setLooks(looks) }, [key])
  return st && !bad ? <div className="view" ref={host}><span className="wait">Loading the scene…</span></div> : children
}

/** Plays a cutscene over the whole screen, then hands back to the game. */
export const Cinema = ({ shots, looks, done }: { shots: Shot[]; looks: [Look, Look]; done: () => void }) => {
  const host = useRef<HTMLDivElement>(null), skip = useRef<HTMLButtonElement>(null)
  const [i, setI] = useState(-1)
  const finish = useRef(done); finish.current = done
  useEffect(() => {
    const st = stage(), h = host.current!
    if (!st) { finish.current(); return }
    window.scrollTo(0, 0)
    st.setLooks(looks); st.frozen = false; st.mount(h); st.play(shots, setI, () => finish.current(), () => finish.current())
    skip.current?.focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') finish.current() }
    window.addEventListener('keydown', key)
    return () => { window.removeEventListener('keydown', key); if (st.canvas.parentElement === h) st.stop() }
  }, [])
  const s = shots[i] ?? { line: 'Loading the scene…' }
  return (
    <main className="cinema">
      <div className="screen" ref={host} />
      <p className="caption" aria-live="polite" key={i}>{'by' in s && s.by && <b>{s.by}</b>}{s.line}</p>
      <button ref={skip} onClick={done}>Skip</button>
    </main>
  )
}

/** Fetches the bedroom while the player is still choosing names, so the opening starts at once. */
export const warm = () => { if (canPlayFilms()) stage()!.prepare([{ set: 'bedroom', mood: 'dawn' }]).catch(() => { /* tried again when it is needed */ }) }

/** Lets people on old devices trade looks for speed. Auto lowers the quality by itself when frames get slow. */
export const GraphicsPick = () => {
  const [v, setV] = useState(quality.pick)
  if (!stage()) return null
  return (
    <label className="graphics">Graphics <select value={v} onChange={e => { const q = e.target.value as Quality | 'auto'; quality.pick = q; setV(q) }}>
      <option value="auto">Automatic</option><option value="high">Best looking</option><option value="mid">Balanced</option><option value="low">Fastest</option>
    </select></label>
  )
}
