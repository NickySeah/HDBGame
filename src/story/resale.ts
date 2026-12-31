import { F, project, type Rooms } from '../facts'
import { legalFee, maxLoan, money, resaleGrants, stampDuty, type LoanKind } from '../engine/money'
import { addBond, advance, affordability, agesAt, hfeValid, overCeiling, pay, roll, type Home, type State } from '../engine/state'
import { helped, note, perMonth } from './main'
import type { Choice, Scene } from './types'

const listings = (s: State): (Home & { pitch: string })[] => {
  const base = (rooms: Rooms) => ({ kind: 'resale' as const, cls: 'Standard' as const, rooms, price: F.resaleMedian.value[rooms], wait: 0, recovery: 0 })
  const p = project(s.parentsTown)
  return [
    { ...base(3), town: p.town, townId: p.id, name: `a 3-room flat in ${p.town}`, floor: '9th floor', pitch: `Ten minutes’ walk from ${s.names[1]}’s parents.` },
    { ...base(4), town: 'Woodlands', townId: null, name: 'a 4-room flat in Woodlands', floor: '11th floor', pitch: 'Bright, windy, near the MRT.' },
    { ...base(5), town: 'Sengkang', townId: null, name: 'a 5-room flat in Sengkang', floor: '14th floor', pitch: 'Space for everyone, and the LRT below.' },
  ]
}
const grantsFor = (s: State, h: Home) => resaleGrants(s.hfe!.income, h.rooms, h.townId === s.parentsTown)
const total = (g: ReturnType<typeof grantsFor>) => g.family + g.enhanced + g.proximity
const can = (s: State, h: Home, loan?: LoanKind) => affordability(s, { price: h.price, months: 4, grant: total(grantsFor(s, h)), loan }).verdict

const finish = (kind: LoanKind): Choice['run'] => s => {
  const h = s.home!, g = grantsFor(s, h)
  if (!hfeValid(s, s.month)) s.hfe = { ...s.hfe!, month: s.month }
  advance(s, 3)
  s.loan = kind; s.grant = total(g); s.cpf += s.grant
  const loan = Math.min(h.price - s.paid, maxLoan(kind, Math.min(h.price, s.valuation), s.hfe!.income, agesAt(s, s.month)))
  const keep = kind === 'hdb' ? Math.max(0, s.cpf - 2 * F.cpfKeepEach.value) : 0
  const duty = stampDuty(h.price), fees = legalFee(h.price) + F.resaleAppFee.value
  s.loanAmount = Math.max(0, Math.min(loan, h.price - s.paid - Math.max(0, keep - duty - fees)))
  const due = h.price - s.paid - s.loanAmount
  const gap = Math.max(0, h.price - s.valuation)
  const cashOnly = Math.min(due, gap + (kind === 'bank' ? Math.max(0, s.valuation * F.bankCashMin.value - s.paid) : 0))
  const got = pay(s, due + duty + fees, cashOnly)
  s.paid = h.price - s.loanAmount; s.keysMonth = s.month; addBond(s, 6)
  const wed = !s.married
  if (wed) { s.married = true; pay(s, Math.min(s.cash, F.romLunch.value), Math.min(s.cash, F.romLunch.value)) }
  note(s, `Bought ${h.name} for ${money(h.price)}.`)
  const rows: [string, string][] = []
  if (g.family) rows.push(['CPF Housing Grant', '+' + money(g.family)])
  if (g.enhanced) rows.push(['Enhanced grant', '+' + money(g.enhanced)])
  if (g.proximity) rows.push(['Proximity grant, for living near parents', '+' + money(g.proximity)])
  return {
    next: 'reno',
    say: `Three months of paperwork, one appointment, and the keys are in your hand.${wed ? ' You bought as an engaged couple, so you sign the marriage papers that same month.' : ''}${helped(got.short)}`,
    bill: [...rows, ['Rest of the price', money(due + s.loanAmount)], [kind === 'hdb' ? 'HDB loan' : 'Bank loan', money(s.loanAmount)], ['Stamp duty and fees', money(duty + fees)], ['Paid from CPF', money(got.cpf)], ['Paid in cash', money(got.cash)], ['Your loan each month', `about ${money(perMonth(s))}`]],
  }
}

export const resaleScenes: Record<string, Scene> = {
  resale: {
    chapter: 5, title: 'Shoes off, viewing time', place: 'corridor', terms: ['Lease', 'Grant'],
    lines: s => [
      `No ballot and no crane. These flats exist, and somebody is frying fish in one of them.`,
      overCeiling(s) ? `You are over the income ceiling, so the income-based grants are gone. You still get a grant for living near parents.` : `Resale costs more, but the grants are bigger too. Living within 4 km of parents adds ${money(F.proximityGrant.value)}.`,
      `The agent has lined up a few. Prices are the national middle for each size.`,
    ],
    choices: s => [
      ...listings(s).map(({ pitch, ...h }): Choice => ({
        label: `${h.rooms}-room, ${h.town}`,
        detail: `${money(h.price)}. ${pitch}${total(grantsFor(s, h)) ? ` Grants of ${money(total(grantsFor(s, h)))}.` : ''}`,
        off: can(s, h) === 'out' && 'Out of reach for now.',
        run: d => { d.home = { ...h }; d.paid = 0; return { next: 'offer' } },
      })),
      ...(s.events.includes('oldflat') ? [] : [{ label: 'Ask about the very cheap one', detail: 'A 3-room for $320,000. There must be a catch.', run: (d: State) => { d.events.push('oldflat'); return { next: 'resale', say: `The agent coughs. “It has 45 years of lease left.” Add 45 to your age. It will not reach 95, so you could use less CPF and borrow less. You would also be selling a flat with even less lease one day.` } } }]),
      ...(listings(s).every(h => can(s, h) === 'out') ? [{ label: 'Save for six more months', run: (d: State) => { advance(d, 6); return { next: 'resale' } } }] : []),
      ...(overCeiling(s) ? [] : [{ label: 'Go back to waiting for a BTO', run: () => ({ next: 'lost2' }) }]),
    ],
  },
  offer: {
    chapter: 5, title: 'Name your price', place: 'corridor', terms: ['OTP'],
    lines: s => [
      `You like it. ${s.names[1]} has already decided where the sofa goes.`,
      `The seller wants ${money(s.home!.price)}. You do not know yet what HDB will say it is worth.`,
    ],
    choices: s => [
      { label: 'Pay the asking price', detail: `Pay ${money(F.otpFee.value)} for the Option to Purchase, plus ${money(F.valueFee.value)} for HDB’s valuation.`, off: s.cash < 1200 && 'Not enough cash.', run: d => option(d, 0) },
      { label: 'Ask for 3% less', detail: 'They may say yes. They may sell to someone else.', off: s.cash < 1200 && 'Not enough cash.', run: d => {
        if (roll(d) < 0.6) return { ...option(d, 0.03), say: `A long silence on the phone. Then: “Okay lah.” You saved ${money(s.home!.price * 0.03)}.` }
        advance(d, 2); d.home = null; note(d, 'Lost a resale flat to another buyer.')
        return { next: 'resale', say: 'They sold it to a couple who viewed after you. Two more months of weekends go by.' }
      } },
      { label: 'Keep looking', run: d => { d.home = null; advance(d, 1); return { next: 'resale' } } },
    ],
  },
  valuation: {
    chapter: 6, title: 'What it is worth', place: 'desk', terms: ['COV', 'OTP'],
    lines: s => {
      const gap = s.home!.price - s.valuation
      return [
        `HDB’s valuation comes back: ${money(s.valuation)}.`,
        gap > 0 ? `You agreed on ${money(s.home!.price)}. The ${money(gap)} difference is cash over valuation. CPF and loans cannot touch it.` : `That matches your price, so there is no extra cash to find.`,
        `You have ${money(s.cash)} in cash, and 21 days to decide.`,
      ]
    },
    choices: s => {
      const gap = Math.max(0, s.home!.price - s.valuation), rest = F.otpTotalMax.value - F.otpFee.value
      return [
        { label: 'Go ahead', detail: `Pay ${money(rest)} more now. ${gap ? `Keep ${money(gap)} cash ready for the gap.` : ''}`, off: s.cash < gap + rest && `You need ${money(gap + rest)} in cash.`, run: d => { pay(d, rest, rest); d.paid = F.otpTotalMax.value; return { next: 'resaleloan' } } },
        { label: 'Let it go', detail: `You lose the ${money(F.otpFee.value)} option fee.`, run: d => {
          d.home = null; d.paid = 0; advance(d, 1); note(d, `Walked away from a flat and lost the ${money(F.otpFee.value)} option fee.`, true)
          return { next: 'resale', say: 'It hurts, but less than a debt you cannot carry.', lesson: 'You only learn the valuation after paying for the option. Before you offer, look up recent sales in the same block and keep spare cash.' }
        } },
      ]
    },
  },
  resaleloan: {
    chapter: 6, title: 'Who lends you the money?', place: 'hub', terms: ['Loan', 'Duty', 'Downpayment'],
    lines: s => [
      `You own the option. Now for the big part: ${money(s.home!.price)}.`,
      `Either way you can borrow at most 75% of the price or the valuation, whichever is lower.`,
      overCeiling(s) ? `HDB’s loan has a ${money(F.incomeCeiling.value)} income ceiling, so the bank it is.` : `HDB is steady. The bank is cheaper today and wants 5% in cash.`,
    ],
    choices: s => [
      { label: 'HDB loan', detail: '2.6% interest. No cash needed for the downpayment.', off: overCeiling(s) && 'Your income is over the ceiling.', run: finish('hdb') },
      { label: 'Bank loan', detail: 'About 1.8% now, but it can rise.', off: !overCeiling(s) && ((s.cash < s.valuation * F.bankCashMin.value + s.home!.price - s.valuation && 'Not enough cash for the bank’s 5%.') || (can(s, s.home!, 'bank') === 'out' && 'The bank would not lend you enough.')), run: finish('bank') },
    ],
  },
}

function option(s: State, off: number) {
  const h = s.home!
  h.price = Math.round((h.price * (1 - off)) / 1000) * 1000
  const upfront = F.otpFee.value + F.valueFee.value
  pay(s, upfront, upfront); s.paid = F.otpFee.value
  s.valuation = Math.min(h.price, Math.round((h.price * (1.005 - roll(s) * 0.04)) / 1000) * 1000)
  addBond(s, 3)
  return { next: 'valuation' }
}
