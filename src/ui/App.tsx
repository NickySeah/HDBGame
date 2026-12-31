import { useEffect, useRef, useState } from 'react'
import { CHECKED, LAUNCH_SOURCE, PROJECTS, type TownId } from '../facts'
import { money } from '../engine/money'
import { bondWord, cleanName, dateOf, newGame, STARTS, type Look, type Priority, type Start, type State } from '../engine/state'
import { CHAPTERS, choose, SCENES } from '../story'
import { checklist, fit, FIT_WORDS, summary } from '../story/ending'
import { TERMS, type TermId } from '../story/terms'
import type { Outcome, Place } from '../story/types'
import { Art, Cover, Person } from './Art'
import { HAIR, SKINS, TOPS } from './palette'
import { load, save } from './save'
import { coverShot, film, filmFor, setupShot, still } from '../three/films'
import type { Shot } from '../three/stage'
import { canPlayFilms, Cinema, GraphicsPick, View, warm } from './View'

const DEFAULT_LOOKS: [Look, Look] = [{ body: 0, skin: 1, hair: 0, top: 0 }, { body: 1, skin: 0, hair: 1, top: 1 }]

export const App = () => {
  const [game, setGame] = useState<State | null>(load)
  const [resumed, setResumed] = useState(game !== null)
  const [setup, setSetup] = useState(false)
  const [fresh, setFresh] = useState(false)
  const update = (s: State | null) => { setGame(s); save(s) }
  if (game && !resumed) return <Play fresh={fresh} game={game} update={update} quit={() => { update(null); setSetup(false) }} />
  if (setup) return <Setup start={s => { setResumed(false); setFresh(true); update(s) }} />
  return (
    <main className="cover">
      <View id="cover" shot={coverShot} looks={game?.looks ?? DEFAULT_LOOKS}><Cover looks={game?.looks ?? DEFAULT_LOOKS} /></View>
      <div className="panel">
        <h1>First keys</h1>
        <p>Your friend just got a BTO. You have no idea how any of it works. Live through it once here, before you do it for real.</p>
        {game && <button className="go" onClick={() => setResumed(false)}>Continue as {game.names[0]} and {game.names[1]}</button>}
        <button className={game ? 'plain' : 'go'} onClick={() => setSetup(true)}>{game ? 'Start a new couple' : 'Start'}</button>
        <p className="small">About 10 minutes. No sign-up. A learning game, not advice. Rules checked on {CHECKED}. Launches after February 2027 are made up from November 2026’s flats.</p>
        <GraphicsPick />
      </div>
    </main>
  )
}

const PRIORITIES: [Priority, string, string][] = [
  ['location', 'Location', 'Close to everything'], ['price', 'Price', 'Leave room to breathe'], ['speed', 'Speed', 'A home soon'], ['parents', 'Near parents', 'Dinner downstairs'],
]
const HAIR_NAMES = ['Short', 'Long', 'Wavy', 'Tied back'], BODY_NAMES = ['Man', 'Woman']

const Setup = ({ start }: { start: (s: State) => void }) => {
  const [names, setNames] = useState<[string, string]>(['', ''])
  const [looks, setLooks] = useState(DEFAULT_LOOKS)
  useEffect(warm, [])
  const [begin, setBegin] = useState<Start>('early')
  const [priority, setPriority] = useState<Priority>('location')
  const [town, setTown] = useState<TownId>('yishun')
  const look = (i: 0 | 1, part: Partial<Look>) => setLooks(l => l.map((x, j) => (j === i ? { ...x, ...part } : x)) as [Look, Look])
  return (
    <main className="setup">
      <h1>Who is buying a home?</h1>
      <View id="setup" shot={setupShot} looks={looks}>
        <div className="pair">{looks.map((l, i) => <svg key={i} viewBox="-90 -235 180 300" aria-hidden="true"><Person look={l} /></svg>)}</div>
      </View>
      <form onSubmit={e => { e.preventDefault(); start(newGame({ names, looks, start: begin, priority, parentsTown: town, seed: Math.floor(Math.random() * 2 ** 31) })) }}>
        <div className="two">
          {([0, 1] as const).map(i => (
            <fieldset key={i} className="who">
              <legend>{i ? 'Your partner' : 'You'}</legend>
              <div>
                <label htmlFor={`name${i}`}>Name</label>
                <input id={`name${i}`} value={names[i]} maxLength={14} placeholder={i ? 'Sam' : 'Alex'} autoComplete="off" onChange={e => setNames(n => (i ? [n[0], e.target.value] : [e.target.value, n[1]]))} />
                <Swatches label="Body" n={2} color={() => ''} names={BODY_NAMES} value={looks[i].body} set={body => look(i, { body: body as 0 | 1 })} />
                <Swatches label="Skin" n={4} color={k => SKINS[k]} value={looks[i].skin} set={skin => look(i, { skin })} />
                <Swatches label="Hair" n={4} color={k => HAIR[k]} names={HAIR_NAMES} value={looks[i].hair} set={hair => look(i, { hair })} />
                <Swatches label="Top" n={5} color={k => TOPS[k]} value={looks[i].top} set={top => look(i, { top })} />
              </div>
            </fieldset>
          ))}
        </div>
        <fieldset><legend>Where are you in life?</legend><div className="cards three">
          {(Object.keys(STARTS) as Start[]).map(k => <Radio key={k} name="start" on={begin === k} set={() => setBegin(k)} title={STARTS[k].title} text={`Ages ${STARTS[k].ages.join(' and ')}. Earning ${money(STARTS[k].income)} a month together. ${STARTS[k].note}`} />)}
        </div></fieldset>
        <fieldset><legend>What matters most to you?</legend><div className="cards four">
          {PRIORITIES.map(([k, t, d]) => <Radio key={k} name="priority" on={priority === k} set={() => setPriority(k)} title={t} text={d} />)}
        </div></fieldset>
        <div className="town"><label htmlFor="town">Your partner’s parents live in</label>
          <select id="town" value={town} onChange={e => setTown(e.target.value as TownId)}>{PROJECTS.map(p => <option key={p.id} value={p.id}>{p.town}</option>)}</select></div>
        <button className="go">Wake up on a Saturday</button>
      </form>
    </main>
  )
}
const Radio = ({ name, on, set, title, text }: { name: string; on: boolean; set: () => void; title: string; text: string }) => (
  <label className="card"><input type="radio" name={name} checked={on} onChange={set} /><b>{title}</b><span>{text}</span></label>
)
const Swatches = ({ label, n, color, names, value, set }: { label: string; n: number; color: (k: number) => string; names?: string[]; value: number; set: (k: number) => void }) => (
  <div className="swatches" role="group" aria-label={label}>
    <span>{label}</span>
    {Array.from({ length: n }, (_, k) => <button type="button" key={k} aria-pressed={value === k} aria-label={names?.[k] ?? `${label} ${k + 1}`} onClick={() => set(k)}>{names ? names[k] : <i style={{ background: color(k) }} />}</button>)}
  </div>
)

const Play = ({ fresh, game, update, quit }: { fresh: boolean; game: State; update: (s: State) => void; quit: () => void }) => {
  const [out, setOut] = useState<{ o: Outcome; place: Place; scene: string; chapter: number; title: string } | null>(null)
  const [reel, setReel] = useState<Shot[] | null>(() => (fresh && canPlayFilms() ? film('opening', game) : null))
  const [term, setTerm] = useState<TermId | null>(null)
  const [leaving, setLeaving] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const lock = useRef(false)
  const scene = SCENES[game.scene]
  const view = out ? `out-${game.month}-${game.scene}` : `${game.scene}-${game.month}`
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
    // A quick second tap must not land on the next screen's buttons.
    lock.current = true
    const t = setTimeout(() => { lock.current = false }, 250)
    return () => clearTimeout(t)
  }, [view, reel])

  if (reel) return <Cinema shots={reel} looks={game.looks} done={() => setReel(null)} />
  if (game.scene === 'ending' && !out) return <Ending s={game} again={quit} />
  const tap = (i: number) => {
    if (lock.current) return
    const r = choose(game, i)
    if (r.state === game) return
    setTerm(null)
    update(r.state)
    const next = filmFor(game.scene, r.outcome, r.state)
    if (next && canPlayFilms()) setReel(film(next, r.state))
    if (r.outcome.say || r.outcome.lesson || r.outcome.bill) setOut({ o: r.outcome, place: scene.place, scene: game.scene, chapter: scene.chapter, title: scene.title })
  }
  const place = out?.place ?? scene.place, chapter = out?.chapter ?? scene.chapter
  return (
    <main className="play">
      <header>
        <span className="date">{dateOf(game.month)}</span>
        <dl><div><dt>Cash</dt><dd>{money(game.cash)}</dd></div><div><dt>CPF</dt><dd>{money(game.cpf)}</dd></div><div><dt>Us</dt><dd>{bondWord(game.bond)}</dd></div></dl>
      </header>
      <div className="stage">
        <div className="picture"><View id={`${place}-${out?.scene ?? game.scene}`} shot={still(place, game, out?.scene ?? game.scene)} looks={game.looks}><Art place={place} looks={game.looks} /></View>
          <ol className="floors" aria-label={`Chapter ${chapter} of 9: ${CHAPTERS[chapter - 1]}`}>{CHAPTERS.map((c, i) => <li key={c} className={i < chapter ? 'lit' : ''} />)}</ol>
        </div>
        <section>
          <h1 ref={heading} tabIndex={-1}>{out ? out.title : scene.title}</h1>
          {out ? (
            <>
              {out.o.say && <p>{out.o.say}</p>}
              {out.o.bill && <table><tbody>{out.o.bill.map(([a, b]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td></tr>)}</tbody></table>}
              {out.o.lesson && <aside><b>What happened here</b>{out.o.lesson}</aside>}
              <button className="go" onClick={() => { if (!lock.current) setOut(null) }}>Carry on</button>
            </>
          ) : (
            <>
              {scene.lines(game).map((l, i) => <p key={i}>{l}</p>)}
              {!!scene.terms?.length && <div className="terms"><span>What is</span>{scene.terms.map(t => <button key={t} aria-expanded={term === t} onClick={() => setTerm(term === t ? null : t)}>{TERMS[t][0]}?</button>)}</div>}
              {term && <aside className="term" role="status"><b>{TERMS[term][0]}</b>{TERMS[term][1]} <a href={TERMS[term][2]} target="_blank" rel="noreferrer">Read more at HDB</a></aside>}
              <div className="choices">{scene.choices(game).map((c, i) => (
                <button key={c.label} disabled={!!c.off} onClick={() => tap(i)}><b>{c.label}</b>{(c.off || c.detail) && <span>{c.off || c.detail}</span>}</button>
              ))}</div>
            </>
          )}
        </section>
      </div>
      <footer>
        {leaving ? <><span>Leave this couple? Their story will be lost.</span><button onClick={quit}>Leave</button><button onClick={() => setLeaving(false)}>Stay</button></> : <><span>Rules checked on {CHECKED}. A learning game, not advice.</span><GraphicsPick /><button onClick={() => setLeaving(true)}>Start over</button></>}
      </footer>
    </main>
  )
}

const Ending = ({ s, again }: { s: State; again: () => void }) => {
  const list = checklist(s)
  const [copied, setCopied] = useState('')
  const f = s.apart ? null : fit(s)
  const copy = async () => {
    try { await navigator.clipboard.writeText('My HDB checklist\n\n' + list.map(t => `[ ] ${t.text}: ${t.why} ${t.link}`).join('\n')); setCopied('Copied') }
    catch { setCopied('Copying was blocked. Select the list instead.') }
  }
  const framed = window.self !== window.top
  return (
    <main className="ending">
      <div className="top">
        <View id="end" shot={still(s.apart ? 'kopitiam' : 'home', s, s.apart ? 'strain' : '')} looks={s.looks}><Art place={s.apart ? 'kopitiam' : 'home'} looks={s.looks} /></View>
        <div className="panel">
          <h1>{f ? FIT_WORDS[f.fit] : 'A different road'}</h1>
          <p>{f ? f.text : `You and ${cleanName(s.names[1], 'your partner')} gave up the flat. It cost money, and it was still the right call for some couples. HDB lets you try again after a year.`}</p>
          {!s.apart && <table><tbody>{summary(s).map(([a, b]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td></tr>)}</tbody></table>}
        </div>
      </div>
      <div className="columns">
        <section className="list">
          <h2>Your real-life checklist</h2>
          <ul>{list.map((t, i) => <li key={t.text}><input type="checkbox" id={`todo${i}`} /><label htmlFor={`todo${i}`}><b>{t.text}</b>{t.why}</label><a href={t.link} target="_blank" rel="noreferrer" aria-label={`HDB page about: ${t.text}`}>HDB page</a></li>)}</ul>
          <div className="row"><button className="go" onClick={copy}>Copy the list</button>{!framed && <button className="plain" onClick={() => window.print()}>Print</button>}<span role="status">{copied}</span></div>
        </section>
        <section>
          <h2>How you got here</h2>
          <ol className="log">{s.log.map((l, i) => <li key={i} className={l.lesson ? 'lesson' : ''}><time>{dateOf(l.month)}</time>{l.text}</li>)}</ol>
          <button className="plain" onClick={again}>Play again, choose differently</button>
        </section>
      </div>
      <footer><span>Rules checked on {CHECKED}. Your HFE letter decides your real eligibility, grants and loan. Flat prices and demand are from the November 2026 launch (<a href={LAUNCH_SOURCE.prices} target="_blank" rel="noreferrer">prices</a>, <a href={LAUNCH_SOURCE.demand} target="_blank" rel="noreferrer">demand</a>). Ballot odds and living costs are simplified for the game.</span></footer>
    </main>
  )
}
