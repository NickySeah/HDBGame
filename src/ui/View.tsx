import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Look } from '../engine/state'
import { stage, type Shot } from '../three/stage'

export const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
/** Cutscenes are skipped when the device cannot draw 3D, or the player asked for less motion. */
export const canPlayFilms = () => !calm() && stage() !== null

/** A living 3D picture, or the drawn one when 3D is not available. */
export const View = ({ shot, id, looks, children }: { shot: Shot; id: string; looks: [Look, Look]; children: ReactNode }) => {
  const host = useRef<HTMLDivElement>(null)
  const st = stage()
  const key = JSON.stringify(looks)
  useEffect(() => {
    if (!st || !host.current) return
    const h = host.current
    st.setLooks(looks); st.frozen = calm(); st.mount(h); st.hold(shot)
    return () => { if (st.canvas.parentElement === h) st.stop() }
  }, [id])
  useEffect(() => { st?.setLooks(looks) }, [key])
  return st ? <div className="view" ref={host} /> : children
}

/** Plays a cutscene over the whole screen, then hands back to the game. */
export const Cinema = ({ shots, looks, done }: { shots: Shot[]; looks: [Look, Look]; done: () => void }) => {
  const host = useRef<HTMLDivElement>(null), skip = useRef<HTMLButtonElement>(null)
  const [i, setI] = useState(0)
  const finish = useRef(done); finish.current = done
  useEffect(() => {
    const st = stage(), h = host.current!
    if (!st) { finish.current(); return }
    window.scrollTo(0, 0)
    st.setLooks(looks); st.frozen = false; st.mount(h); st.play(shots, setI, () => finish.current())
    skip.current?.focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') finish.current() }
    window.addEventListener('keydown', key)
    return () => { window.removeEventListener('keydown', key); if (st.canvas.parentElement === h) st.stop() }
  }, [])
  const s = shots[i]
  return (
    <main className="cinema">
      <div className="screen" ref={host} />
      <p className="caption" aria-live="polite" key={i}>{s.by && <b>{s.by}</b>}{s.line}</p>
      <button ref={skip} onClick={done}>Skip</button>
    </main>
  )
}
