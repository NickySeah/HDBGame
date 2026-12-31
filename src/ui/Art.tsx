import type { ReactNode } from 'react'
import type { Look } from '../engine/state'
import type { Place } from '../story/types'

export const SKINS = ['#f3cfae', '#dba97c', '#b57a4e', '#7d4f31']
export const HAIR = ['#1f1a1d', '#4a2c22', '#1f1a1d', '#6b3f2a']
export const TOPS = ['#ffc83d', '#ef5b3f', '#3f8f8a', '#ffffff', '#8f6bc9']

/** Placeholder people. Four hair shapes, four skin tones, five tops. */
export const Person = ({ look, x = 0, y = 0, k = 1 }: { look: Look; x?: number; y?: number; k?: number }) => {
  const skin = SKINS[look.skin], hair = HAIR[look.hair], top = TOPS[look.top]
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      {look.hair === 1 && <path d="M-46-150c-4-62 96-62 92 0l6 72h-104z" fill={hair} />}
      {look.hair === 3 && <circle cx="0" cy="-206" r="20" fill={hair} />}
      <path d="M-66 90c-4-92 10-146 40-154h52c30 8 44 62 40 154z" fill={top} />
      <path d="M26-64c30 8 44 62 40 154H30c6-60 6-110-4-154z" fill="#0b1c55" opacity=".13" />
      <path d="M-14-88h28v26c-6 12-22 12-28 0z" fill={skin} />
      <path d="M-14-80h28v10c-10 8-20 6-28-2z" fill="#0b1c55" opacity=".16" />
      <ellipse cx="0" cy="-132" rx="37" ry="44" fill={skin} />
      {look.hair === 0 && <path d="M-40-128c-8-66 88-66 80 0-6-22-16-30-26-32-16 10-36 8-46 4-4 6-6 16-8 28z" fill={hair} />}
      {look.hair === 1 && <path d="M-39-130c-4-60 82-60 78 0-10-24-26-30-40-32-12 14-28 16-38 32z" fill={hair} />}
      {look.hair === 2 && <path d="M-40-136c-14-20 2-34 12-36 6-16 28-18 36-8 18-4 36 14 32 44-6-12-10-18-14-20-20 2-46 0-56-2-4 6-8 12-10 22z" fill={hair} />}
      {look.hair === 3 && <path d="M-39-132c-4-62 82-62 78 0-6-20-20-32-39-32s-33 12-39 32z" fill={hair} />}
      <circle cx="-13" cy="-130" r="3.6" fill="#1f1a1d" /><circle cx="13" cy="-130" r="3.6" fill="#1f1a1d" />
      <path d="M-9-111c6 6 12 6 18 0" stroke="#1f1a1d" strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  )
}

const Block = ({ x, y, w, floors, wall, trim, lit = 0, no }: { x: number; y: number; w: number; floors: number; wall: string; trim: string; lit?: number; no?: string }) => {
  const h = floors * 34, cols = Math.floor((w - 20) / 34)
  return (
    <g transform={`translate(${x} ${y - h})`}>
      <rect width={w} height={h + 40} fill={wall} />
      <rect x={w * 0.72} width={w * 0.28} height={h + 40} fill="#0b1c55" opacity=".1" />
      <rect y="-12" width={w} height="12" fill={trim} />
      {Array.from({ length: floors }, (_, f) => (
        <g key={f} transform={`translate(0 ${f * 34})`}>
          <rect y="28" width={w} height="6" fill={trim} />
          {Array.from({ length: cols }, (_, c) => <rect key={c} x={12 + c * 34} y="8" width="22" height="16" fill={(f * 7 + c * 5) % 9 < lit ? '#ffd766' : '#33489c'} />)}
        </g>
      ))}
      {no && <rect x={w - 100} y="6" width="92" height="56" fill={wall} />}
      {no && <text x={w - 14} y="50" textAnchor="end" fontSize="46" fontWeight="800" fill={trim} fontFamily="Gabarito Variable, sans-serif">{no}</text>}
    </g>
  )
}
const Skyline = ({ lit = 0, wall = '#f6c9c0' }) => (
  <g>
    <g opacity=".45"><Block x={20} y={440} w={150} floors={9} wall="#c9d3ff" trim="#a9b8f5" /><Block x={620} y={440} w={170} floors={11} wall="#c9d3ff" trim="#a9b8f5" /></g>
    <Block x={150} y={470} w={200} floors={10} wall={wall} trim="#ef5b3f" lit={lit} no="318" />
    <Block x={400} y={480} w={240} floors={8} wall="#ffe6a8" trim="#22409a" lit={lit} no="42B" />
  </g>
)
const Sun = ({ c = '#ffe08a', x = 660, y = 110 }) => <circle cx={x} cy={y} r="54" fill={c} />
const Room = ({ wall, floor, children }: { wall: string; floor: string; children?: ReactNode }) => (
  <><rect width="800" height="600" fill={wall} /><rect y="450" width="800" height="150" fill={floor} />{children}</>
)
const Window = ({ x, y, night }: { x: number; y: number; night?: boolean }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="-10" y="-10" width="250" height="190" fill="#fff" />
    <rect width="230" height="170" fill={night ? '#1b2a6b' : '#a9d4ff'} />
    <svg width="230" height="170" viewBox="100 60 560 420" preserveAspectRatio="xMidYMax slice"><Skyline lit={night ? 5 : 0} /></svg>
    <path d="M77 0v170M153 0v170" stroke="#fff" strokeWidth="6" />
  </g>
)

const Pair = ({ looks, y = 520, gap = 170, k = 1.05, x = 400 }: { looks: [Look, Look]; y?: number; gap?: number; k?: number; x?: number }) => (
  <><Person look={looks[0]} x={x - gap / 2} y={y} k={k} /><Person look={looks[1]} x={x + gap / 2} y={y} k={k} /></>
)

const PLACES: Record<Place, (looks: [Look, Look]) => ReactNode> = {
  bedroom: l => <Room wall="#cfd9ff" floor="#b98a63"><Window x={70} y={90} /><path d="M470 120h250v120H470z" fill="#ef5b3f" opacity=".25" /><Pair looks={l} y={450} x={440} /><path d="M150 430c0-26 20-40 50-40h440c40 0 60 20 60 50v160H150z" fill="#fff" /><path d="M150 470h550v130H150z" fill="#22409a" /><path d="M150 500h550M150 545h550" stroke="#4d69c9" strokeWidth="8" /></Room>,
  kopitiam: l => <Room wall="#ffe6a8" floor="#c96b4c"><rect y="60" width="800" height="70" fill="#ef5b3f" /><text x="400" y="110" textAnchor="middle" fontSize="42" fontWeight="800" fill="#fff" fontFamily="Gabarito Variable, sans-serif">Kopi · Teh · Toast</text>{[70, 230, 530, 690].map(x => <rect key={x} x={x - 50} y="160" width="100" height="70" fill="#fff" stroke="#22409a" strokeWidth="5" />)}<Pair looks={l} gap={300} y={470} /><ellipse cx="400" cy="480" rx="220" ry="42" fill="#fff" /><ellipse cx="400" cy="488" rx="220" ry="42" fill="#d9dff5" opacity=".5" /><path d="M380 500h40v100h-40z" fill="#8c4b36" />{[310, 480].map(x => <g key={x} transform={`translate(${x} 445)`}><path d="M-18 0h36l-5 34h-26z" fill="#fff" stroke="#22409a" strokeWidth="4" /><ellipse rx="18" ry="6" fill="#4a2417" /></g>)}</Room>,
  desk: l => <Room wall="#f6c9c0" floor="#8f5a45"><Window x={500} y={80} /><rect x="70" y="110" width="150" height="110" fill="#fff" /><path d="M90 140h110M90 165h110M90 190h70" stroke="#b9c4ee" strokeWidth="8" /><Pair looks={l} y={450} x={360} /><rect x="90" y="440" width="620" height="26" fill="#fff" /><path d="M120 466h24v134h-24zM656 466h24v134h-24z" fill="#d9dff5" /><path d="M300 350h180l12 90H288z" fill="#33489c" /><path d="M280 440h220v10H280z" fill="#22409a" /><circle cx="390" cy="396" r="9" fill="#c9d3ff" /></Room>,
  gallery: l => <Room wall="#a9d4ff" floor="#d9dff5"><Skyline /><rect y="470" width="800" height="130" fill="#fff" /><path d="M60 470h680v30H60z" fill="#d9dff5" /><Pair looks={l} y={590} x={250} gap={150} k={0.95} /><path d="M520 380h220v190H520z" fill="#22409a" /><text x="630" y="440" textAnchor="middle" fontSize="34" fontWeight="800" fill="#ffc83d" fontFamily="Gabarito Variable, sans-serif">New flats</text><path d="M550 470h160M550 500h160M550 530h100" stroke="#8ea2e6" strokeWidth="10" /></Room>,
  phone: l => <Room wall="#33489c" floor="#22336f"><circle cx="400" cy="290" r="260" fill="#4d69c9" opacity=".5" /><Pair looks={l} gap={430} y={560} /><g transform="translate(400 320) rotate(-4)"><rect x="-95" y="-190" width="190" height="380" rx="26" fill="#0f1b4d" /><rect x="-82" y="-172" width="164" height="344" rx="14" fill="#fff" /><rect x="-66" y="-140" width="132" height="70" rx="8" fill="#f6c9c0" /><path d="M-52-116h100M-52-96h70M-64-40H64M-64-14H64M-64 12H20M-64 50H64M-64 76H40" stroke="#b9c4ee" strokeWidth="9" strokeLinecap="round" /></g></Room>,
  hub: l => <Room wall="#d9dff5" floor="#aebbe8"><rect y="50" width="800" height="90" fill="#22409a" /><text x="60" y="110" fontSize="44" fontWeight="800" fill="#fff" fontFamily="Gabarito Variable, sans-serif">Counter 7</text><rect x="560" y="70" width="180" height="50" fill="#0f1b4d" /><text x="650" y="106" textAnchor="middle" fontSize="34" fontWeight="700" fill="#ffc83d" fontFamily="Gabarito Variable, sans-serif">Now 0218</text><Pair looks={l} y={500} x={300} gap={180} /><rect x="60" y="470" width="680" height="130" fill="#fff" /><rect x="60" y="470" width="680" height="20" fill="#ef5b3f" /><path d="M540 330h170v110H540z" fill="#33489c" /><path d="M610 440h30v30h-30z" fill="#22409a" />{Array.from({ length: 15 }, (_, i) => <rect key={i} x={556 + (i % 5) * 29} y={346 + Math.floor(i / 5) * 29} width="22" height="22" fill={i % 3 ? '#ef5b3f' : '#c9d3ff'} />)}</Room>,
  site: l => <><rect width="800" height="600" fill="#ffd9b0" /><Sun c="#fff2c2" x={140} y={130} /><g opacity=".6"><Block x={30} y={470} w={150} floors={8} wall="#ffc6a3" trim="#f3a37e" /></g><path d="M600 60h12v420h-12zM430 90h330v12H430zM470 102v90" fill="#ef5b3f" stroke="#ef5b3f" strokeWidth="4" /><rect x="444" y="190" width="54" height="26" fill="#33489c" />{[0, 1, 2, 3, 4].map(f => <g key={f}><rect x="300" y={430 - f * 50} width="260" height="10" fill="#8ea2e6" />{[0, 1, 2, 3, 4].map(c => <rect key={c} x={304 + c * 61} y={390 - f * 50 + 10} width="8" height="40" fill="#8ea2e6" opacity={f === 4 ? 0.4 : 1} />)}</g>)}<path d="M0 470c200-24 600-24 800 0v130H0z" fill="#c98a5e" /><path d="M0 500h800v60H0z" fill="#fff" /><path d="M0 500h800v14H0z" fill="#22409a" /><text x="560" y="548" textAnchor="middle" fontSize="28" fontWeight="700" fill="#22409a" fontFamily="Gabarito Variable, sans-serif">Your future home</text><Pair looks={l} y={600} x={190} gap={150} k={0.85} /></>,
  corridor: l => <Room wall="#ffe6a8" floor="#c9b48a"><path d="M0 0h800v40H0z" fill="#22409a" /><rect x="90" y="150" width="170" height="300" fill="#ef5b3f" /><path d="M105 165h140v270H105z" fill="none" stroke="#fff" strokeWidth="5" /><path d="M128 165v270M152 165v270M176 165v270M200 165v270M222 165v270" stroke="#fff" strokeWidth="4" /><text x="175" y="132" textAnchor="middle" fontSize="34" fontWeight="800" fill="#22409a" fontFamily="Gabarito Variable, sans-serif">#09-318</text><rect x="600" y="170" width="150" height="120" fill="#a9d4ff" stroke="#fff" strokeWidth="10" /><g><path d="M640 450h80l-10-70h-60z" fill="#c96b4c" /><path d="M680 380c-40-20-50-60-30-90 10 30 24 50 30 90 0-50 16-80 44-90 4 40-14 74-44 90z" fill="#3f8f5a" /></g><Pair looks={l} y={530} x={430} /></Room>,
  empty: l => <Room wall="#fff" floor="#d9dff5"><path d="M0 0l140 90v320L0 600z" fill="#eef1fc" /><path d="M140 90h560v360H140z" fill="#f7f8fe" /><path d="M700 90l100-90v600l-100-150z" fill="#e3e8f9" /><Window x={300} y={150} /><path d="M330 450h260l110 150H240z" fill="#fff2c2" opacity=".8" /><Pair looks={l} y={560} x={330} /><g transform="translate(610 500)"><path d="M-50 0h100l-8 70h-84z" fill="#ef5b3f" /><path d="M-40 0c0-50 80-50 80 0" fill="none" stroke="#33489c" strokeWidth="5" /></g></Room>,
  home: l => <Room wall="#33489c" floor="#8f5a45"><circle cx="400" cy="150" r="210" fill="#ffc83d" opacity=".16" /><path d="M396 0h8v90h-8z" fill="#0f1b4d" /><path d="M340 130c0-60 120-60 120 0z" fill="#ffc83d" /><Window x={60} y={110} night /><rect x="560" y="150" width="150" height="110" fill="#f6c9c0" stroke="#fff" strokeWidth="8" /><path d="M590 240l40-50 30 30 20-20 20 40z" fill="#ef5b3f" /><Pair looks={l} y={540} /><path d="M330 520h140v50H330z" fill="#c96b4c" />{[365, 435].map(x => <g key={x} transform={`translate(${x} 484)`}><path d="M-20 0h40l-7 38h-26z" fill="#fff" /><path d="M-20 8h40l-2 12h-36z" fill="#ef5b3f" /><path d="M-6-10c-6-10 6-14 0-26M8-10c-6-10 6-14 0-26" stroke="#fff" strokeWidth="3" fill="none" opacity=".6" /></g>)}</Room>,
}

export const Art = ({ place, looks }: { place: Place; looks: [Look, Look] }) => (
  <svg className="art" viewBox="0 0 800 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">{PLACES[place](looks)}</svg>
)

export const Cover = ({ looks }: { looks: [Look, Look] }) => (
  <svg className="art" viewBox="0 0 800 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="dusk" x2="0" y2="1"><stop stopColor="#5470d6" /><stop offset="1" stopColor="#f7b7a5" /></linearGradient></defs>
    <rect width="800" height="600" fill="url(#dusk)" /><Sun c="#ffe6a8" x={90} y={330} /><Skyline lit={4} />
    <path d="M0 480c220-20 580-20 800 0v120H0z" fill="#22409a" /><Pair looks={looks} y={590} x={400} gap={150} k={0.95} />
  </svg>
)
