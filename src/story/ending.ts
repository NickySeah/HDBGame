import { F, LINKS, mopYears, project } from '../facts'
import { money } from '../engine/money'
import { bondWord, dateOf, type State } from '../engine/state'

export type Fit = 'close' | 'partly' | 'far'
export const fit = (s: State): { fit: Fit; text: string } => {
  const h = s.home!
  const pick = (a: boolean, b: boolean): Fit => (a ? 'close' : b ? 'partly' : 'far')
  if (s.priority === 'location') {
    const c = h.townId ? project(h.townId).central : 0.3
    return { fit: pick(c >= 0.7, c >= 0.25), text: `You wanted a good location, and you live in ${h.town}.` }
  }
  if (s.priority === 'price') return { fit: pick(h.price <= 400000, h.price <= 560000), text: `You wanted a fair price, and you paid ${money(h.price)} before grants.` }
  if (s.priority === 'speed') return { fit: pick(s.keysMonth <= 18, s.keysMonth <= 46), text: `You wanted a home soon, and you got the keys in ${dateOf(s.keysMonth)}.` }
  return { fit: pick(h.townId === s.parentsTown, false), text: h.townId === s.parentsTown ? `You wanted to be near parents, and they are close by in ${h.town}.` : `You wanted to be near parents. They live in ${project(s.parentsTown).town}, and you live in ${h.town}.` }
}
export const FIT_WORDS: Record<Fit, string> = { close: 'Just what you hoped for', partly: 'Some of what you hoped for', far: 'Not the plan, but home' }

export interface Todo { text: string; why: string; link: string }
/** The real-life checklist, shaped by what happened in this playthrough. */
export const checklist = (s: State): Todo[] => {
  const h = s.home
  const out: Todo[] = [
    { text: 'Talk about it together', why: 'Agree on a town, a budget and a date before you look at any flat.', link: LINKS.guide },
    { text: 'Apply for your HFE letter', why: 'Do it at least two months before the launch you want. It lasts 9 months.', link: LINKS.bto },
    { text: 'Check your income against the limits', why: `${money(F.incomeCeiling.value)} a month for a new flat, and $9,000 for the Enhanced grant.`, link: LINKS.grants },
    { text: 'Split your savings into CPF and cash', why: 'CPF can pay for most of the flat. The option fee and renovation need cash.', link: LINKS.loans },
  ]
  if (s.start !== 'high') out.push({ text: 'Under 30? Get the letter before your birthday', why: 'It lets you pay a smaller downpayment when you sign.', link: LINKS.young })
  if (s.tries > 1 || (s.tries === 1 && h?.kind === 'resale')) out.push({ text: 'Agree on a plan B', why: 'You saw how a ballot can go. Decide now how many tries you will give it.', link: LINKS.priority })
  if (h?.kind === 'resale') {
    out.push({ text: 'Keep spare cash for a valuation gap', why: 'If the price is above HDB’s valuation, the difference must be cash.', link: LINKS.value })
    out.push({ text: 'Check the lease before you fall in love', why: 'It should last until the youngest of you is 95, or your CPF and loan are cut.', link: LINKS.resale })
  } else out.push({ text: 'Only apply for a flat you would take', why: 'Turning one down can cost first-timer status for a year.', link: LINKS.bto })
  out.push({ text: 'Compare the HDB loan with bank loans', why: 'You can move from HDB to a bank later, but never back.', link: LINKS.loans })
  if (h) out.push({ text: `Plan to stay at least ${mopYears(h.cls)} years`, why: `That is the rule for ${h.cls === 'Standard' ? 'Standard and older' : h.cls} flats before you can sell.`, link: LINKS.after })
  return out
}

export const summary = (s: State): [string, string][] => {
  const h = s.home!
  return [
    ['Home', `${h.rooms}-room, ${h.town}`], ['Price before grants', money(h.price)], ['Grants', money(s.grant)], ['Keys', dateOf(s.keysMonth)],
    ['Loan', money(s.loanAmount)], ['Cash left', money(s.cash)], ...(s.familyLoan ? [['Owed to family', money(s.familyLoan)] as [string, string]] : []), ['The two of you', bondWord(s.bond)],
  ]
}
