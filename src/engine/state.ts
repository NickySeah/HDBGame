import { F, type FlatClass, type Rooms, type TownId } from '../facts'
import { enhancedGrant, legalFee, loanYears, maxLoan, stampDuty, type LoanKind } from './money'

export type Start = 'early' | 'mid' | 'high'
export type Priority = 'location' | 'price' | 'speed' | 'parents'
export type Lifestyle = 'tight' | 'normal' | 'generous'
export interface Look { body: 0 | 1; skin: number; hair: number; top: number }

export interface Home {
  kind: 'bto' | 'resale'
  town: string; townId: TownId | null; name: string; cls: FlatClass
  rooms: Rooms; price: number; floor: string; wait: number; recovery: number
}

export interface State {
  v: 1
  scene: string
  names: [string, string]
  looks: [Look, Look]
  start: Start
  priority: Priority
  parentsTown: TownId
  month: number // 0 is January 2027
  ages: [number, number]
  income: number
  cash: number
  cpf: number
  lifestyle: Lifestyle
  bond: number
  married: boolean
  baby: boolean
  hfe: { month: number; income: number; youngest: number } | null
  pick: { town: TownId; rooms: Rooms } | null
  tries: number
  failedStandard: number
  secondTimerUntil: number
  queue: number // 0 is first in line, 1 is last
  home: Home | null
  staggered: boolean
  grant: number
  loan: LoanKind
  loanAmount: number
  paid: number // paid towards the price so far
  familyLoan: number
  keysMonth: number
  events: string[]
  valuation: number
  reno: 'none' | 'basic' | 'average' | 'dream'
  apart: boolean
  log: { month: number; text: string; lesson?: boolean }[]
  seed: number
}

export const STARTS: Record<Start, { title: string; ages: [number, number]; income: number; cash: number; cpf: number; note: string }> = {
  early: { title: 'Just started working', ages: [25, 26], income: 6000, cash: 12000, cpf: 18000, note: 'A big grant, but cash is tight.' },
  mid: { title: 'Settling in', ages: [29, 30], income: 9500, cash: 40000, cpf: 60000, note: 'Earning a bit too much for the Enhanced grant.' },
  high: { title: 'Doing well', ages: [33, 34], income: 15500, cash: 80000, cpf: 120000, note: 'One pay rise away from the income ceiling.' },
}

export const cleanName = (s: string, fallback: string) => s.trim().replace(/\s+/g, ' ').slice(0, 14) || fallback

export const newGame = (o: { names: [string, string]; looks: [Look, Look]; start: Start; priority: Priority; parentsTown: TownId; seed: number }): State => {
  const s = STARTS[o.start]
  return {
    v: 1, scene: 'groupchat', ...o,
    names: [cleanName(o.names[0], 'Alex'), cleanName(o.names[1], 'Sam')],
    month: 0, ages: [...s.ages], income: s.income, cash: s.cash, cpf: s.cpf, lifestyle: 'normal', bond: 60,
    married: false, baby: false, hfe: null, pick: null, tries: 0, failedStandard: 0, secondTimerUntil: -1, queue: 0,
    home: null, staggered: false, grant: 0, loan: 'hdb', loanAmount: 0, paid: 0, familyLoan: 0, keysMonth: 0,
    events: [], valuation: 0, reno: 'none', apart: false, log: [],
  }
}

/** Seeded, so a saved game keeps its luck. */
export const roll = (s: State) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const eachPay = (s: State) => s.income / 2
export const agesAt = (s: State, month: number): [number, number] => {
  const y = Math.floor(month / 12)
  return [s.ages[0] + y, s.ages[1] + y]
}

/** What one month adds, before any choices. */
export const monthly = (s: State, month = s.month) => {
  const wage = Math.min(eachPay(s), F.cpfWageCap.value)
  const oa = agesAt(s, month).reduce((sum, a) => sum + wage * (a > 35 ? F.oaRate.value.above35 : F.oaRate.value.upTo35), 0)
  const takeHome = s.income - 2 * wage * F.employeeCpf.value
  return { cpf: oa, cash: takeHome * F.savingsRate.value[s.lifestyle], takeHome }
}

export const advance = (s: State, months: number) => {
  for (let i = 0; i < months; i++) {
    const m = monthly(s)
    s.cpf += m.cpf + (s.cpf * F.oaInterest.value) / 12
    s.cash += m.cash
    s.month++
  }
}

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const dateOf = (month: number) => `${MONTHS[month % 12]} ${2027 + Math.floor(month / 12)}`

/** Launches fall in February, June and October in the game. */
export const nextLaunch = (month: number) => {
  let m = month
  while (![1, 5, 9].includes(m % 12)) m++
  return m
}

export const hfeValid = (s: State, month = s.month) => !!s.hfe && month - s.hfe.month <= F.hfeValidMonths.value
export const applyHfe = (s: State) => {
  advance(s, F.hfeMonths.value)
  s.hfe = { month: s.month, income: s.income, youngest: Math.min(...agesAt(s, s.month)) }
}
export const overCeiling = (s: State) => !!s.hfe && s.hfe.income > F.incomeCeiling.value
export const isSecondTimer = (s: State) => s.month < s.secondTimerUntil

export const bondWord = (b: number) => (b >= 70 ? 'strong' : b >= 40 ? 'steady' : 'strained')
export const addBond = (s: State, n: number) => { s.bond = Math.max(0, Math.min(100, s.bond + n)) }

/** Pays from CPF first, then cash. `cashOnly` is the part CPF may not cover. Family covers any gap. */
export const pay = (s: State, amount: number, cashOnly = 0) => {
  const fromCpf = Math.min(s.cpf, amount - cashOnly)
  s.cpf -= fromCpf
  const cash = amount - fromCpf
  const short = Math.max(0, cash - s.cash)
  s.cash = Math.max(0, s.cash - cash)
  s.familyLoan += short
  return { cpf: fromCpf, cash: cash - short, short }
}

const CUSHION = 15000

/** What must be found besides the loan, and what the couple should have by then. */
export const affordability = (s: State, o: { price: number; months: number; grant: number; loan?: LoanKind; cashGap?: number }) => {
  const income = s.hfe?.income ?? s.income
  const kind = o.loan ?? (income > F.incomeCeiling.value ? 'bank' : 'hdb')
  const ages = agesAt(s, s.month)
  const loan = maxLoan(kind, o.price, income, ages)
  const need = o.price - loan + stampDuty(o.price) + legalFee(o.price) + 1000
  const m = monthly({ ...s, lifestyle: 'normal' })
  const cash = s.cash + m.cash * o.months
  const have = s.cpf + m.cpf * o.months + o.grant + cash
  const cashNeed = (kind === 'bank' ? o.price * F.bankCashMin.value : 0) + (o.cashGap ?? 0)
  // Keep a cushion, so one bad event does not break the plan.
  const ok = have >= need + CUSHION + (o.cashGap ?? 0) && cash >= cashNeed
  return { loan, need, have, years: loanYears(ages), verdict: !ok ? 'out' : have < need + 50000 ? 'tight' : 'ok' } as const
}

export const btoGrant = (s: State) => enhancedGrant(s.hfe?.income ?? s.income)
