import { F, mopYears } from '../facts'
import { money } from '../engine/money'
import { addBond, advance, dateOf, pay, roll, type State } from '../engine/state'
import { note } from './main'
import type { Choice, Outcome, Scene } from './types'

const POOL = ['payrise', 'jobloss', 'baby', 'parent', 'delay', 'advice']

export const startWaiting = (s: State): Outcome => {
  const pool = [...POOL]
  const picked = s.married ? [] : ['wedding']
  while (picked.length < 3) picked.push(...pool.splice(Math.floor(roll(s) * pool.length), 1))
  s.events = picked
  return nextEvent(s)
}

/** Skips ahead to the next event, or to key day when none are left. */
const nextEvent = (s: State, out: Omit<Outcome, 'next'> = {}): Outcome => {
  if (s.bond < 35) return { ...out, next: 'strain' }
  const left = s.keysMonth - s.month
  const e = s.events.shift()
  if (!e) { advance(s, Math.max(0, left)); return { ...out, next: 'keys' } }
  advance(s, Math.max(0, Math.floor(left / (s.events.length + 2))))
  return { ...out, next: 'ev_' + e }
}

const act = (label: string, detail: string, f: (s: State) => Omit<Outcome, 'next'> | void, off?: string | false): Choice => ({
  label, detail, off, run: s => { const out = f(s) ?? {}; return nextEvent(s, out) },
})
const spend = (s: State, n: number) => pay(s, n, n)
const ev = (title: string, place: Scene['place'], lines: Scene['lines'], choices: Scene['choices'], terms?: Scene['terms']): Scene => ({ chapter: 7, title, place, lines, choices, terms })

export const eventScenes: Record<string, Scene> = {
  ev_wedding: ev('The wedding', 'kopitiam', s => [
    `You applied as an engaged couple, so you must be married within 3 months of getting your keys.`,
    `${s.names[1]}’s mother has opened a spreadsheet. It has a tab called “tables”.`,
    `You have ${money(s.cash)} in cash, and renovation is still to come.`,
  ], s => [
    act('Sign the papers and have lunch', `About ${money(F.romLunch.value)}.`, d => { d.married = true; spend(d, F.romLunch.value); note(d, 'Had a tiny wedding.'); return { say: `Twelve people, one long table. ${d.names[1]}’s mother forgives you by dessert.` } }),
    act('A small party', `About ${money(F.weddingSmall.value)}.`, d => { d.married = true; spend(d, F.weddingSmall.value); addBond(d, 5); note(d, 'Had a small wedding.') }, s.cash < F.weddingSmall.value && 'Not enough cash.'),
    act('The full banquet', `About ${money(F.weddingBig.value)} after red packets.`, d => { d.married = true; spend(d, F.weddingBig.value); addBond(d, 8); note(d, 'Had the full banquet.'); return { say: `A wonderful night. You have ${money(d.cash)} left for the flat.` } }, s.cash < F.weddingBig.value && 'Not enough cash.'),
  ]),
  ev_payrise: ev('A pay rise', 'desk', s => [
    `Good news at work. Together you will now earn ${money(s.income * 1.1)} a month.`,
    `Your loan and grant were worked out from the income in your HFE letter.`,
    `${s.names[1]} is already looking at flights to Hokkaido.`,
  ], () => [
    act('Save the extra', 'Pretend it never happened.', s => { s.income *= 1.1; s.lifestyle = 'tight'; note(s, 'Saved a pay rise.'); return { say: 'Future you is very grateful.' } }),
    act('Enjoy it a little', 'Hokkaido, but in economy.', s => { s.income *= 1.1; s.lifestyle = 'normal'; spend(s, Math.min(s.cash, 4000)); addBond(s, 8); note(s, 'Took a trip after a pay rise.') }),
    act('Live bigger', 'You earned it.', s => { s.income *= 1.1; s.lifestyle = 'generous'; addBond(s, 10); note(s, 'Spent a pay rise on living bigger.', true); return { lesson: 'Living bigger is fine, but renovation has to come from cash. Check what you will have left by key day.' } }),
  ]),
  ev_jobloss: ev('The meeting invite', 'desk', s => [
    `“Quick chat, 15 mins,” says the invite from HR. It is not a quick chat. Your job is gone.`,
    `The flat is signed for. Backing out now would cost 5% of the price, or ${money(s.home!.price * F.breakAfterSigning.value)}.`,
    `${s.names[1]} is still at work and does not know yet.`,
  ], s => {
    const cost = Math.min(s.cash, 2500 * 3)
    const jobless = (d: State) => { const cpf = d.cpf; advance(d, 3); d.cpf = cpf + (d.cpf - cpf) / 2; spend(d, Math.min(d.cash, cost)) }
    return [
      act(`Tell ${s.names[1]} tonight`, 'Make a plan together.', d => { jobless(d); d.lifestyle = 'tight'; addBond(d, 10); note(d, 'Lost a job and got through it together.'); return { say: 'You cut back for three months until a new job comes along. It is hard, but it is the two of you against it.' } }),
      act('Keep it quiet for now', 'You will find something soon.', d => { jobless(d); addBond(d, -28); note(d, 'Hid a job loss.', true); return { say: `Three months later ${d.names[1]} finds out from the CPF app.`, lesson: 'Losing a job after you have booked can change what you can borrow. Tell your partner, and tell HDB or the bank early.' } }),
    ]
  }),
  ev_baby: ev('Two lines', 'bedroom', s => [
    `${s.names[1]} walks out of the toilet holding a small white stick. Two lines.`,
    `You both sit on the edge of the bed for a long time. Then you both start talking at once.`,
  ], () => [
    act('Keep it simple', 'Hand-me-downs and lots of help from family.', s => { s.baby = true; spend(s, Math.min(s.cash, 4000)); addBond(s, 6); note(s, 'Had a baby.'); return { say: 'From February 2027, first-timer families with children get an extra ballot chance for each citizen child. You already have your flat, but your friends may want to know.' } }),
    act('Get the best of everything', 'The pram costs more than your first laptop.', s => { s.baby = true; spend(s, Math.min(s.cash, 12000)); addBond(s, 4); note(s, 'Had a baby and bought everything.') }),
  ], ['Chances']),
  ev_parent: ev('A call at midnight', 'phone', s => [
    `${s.names[1]}’s father is in hospital. He will be fine, but there will be bills and months of check-ups.`,
    `The family is splitting the cost.`,
  ], s => [
    act('Pay your share', `About ${money(Math.min(s.cash, 6000))}.`, d => { spend(d, Math.min(d.cash, 6000)); addBond(d, 12); note(d, `Helped with ${d.names[1]}’s father’s bills.`) }),
    act('Say money is tight', 'It is true. It does not feel good.', d => { addBond(d, -15); note(d, 'Could not help with a family bill.') }),
  ]),
  ev_delay: ev('A letter about your block', 'site', s => [
    `HDB writes. The site hit a problem, and your flat will be ready 5 months late.`,
    `Your lease on the rented room ends soon. ${s.names[1]} counts the months on one hand, then starts again.`,
  ], s => [
    act('Move in with parents', 'Free, with opinions.', d => { d.keysMonth += 5; addBond(d, -8); note(d, 'Waited out a delay with parents.') }),
    act('Rent an interim flat from HDB', `About ${money(F.interimRent.value)} a month. For couples earning ${money(F.interimIncomeCeiling.value)} or less.`, d => { d.keysMonth += 5; spend(d, Math.min(d.cash, F.interimRent.value * 5)); addBond(d, 4); note(d, 'Rented an interim flat during a delay.') }, (s.income > F.interimIncomeCeiling.value && 'You earn too much for this scheme.') || (s.cash < F.interimRent.value * 5 && 'Not enough cash.')),
    act('Rent from the open market', 'About $2,500 a month.', d => { d.keysMonth += 5; spend(d, 12500); addBond(d, 6); note(d, 'Rented privately during a delay.') }, s.cash < 12500 && 'Not enough cash.'),
  ]),
  ev_advice: ev('Uncle has a plan', 'kopitiam', s => [
    `Your uncle leans in over his teh. “When you get the keys, don’t stay there. Rent out the whole flat, stay with your mother, free money!”`,
    `Your flat is ${s.home!.cls}. What do you tell him?`,
  ], s => {
    const plus = s.home!.cls !== 'Standard'
    const right = plus ? 'Never, for a flat like ours' : `Only after we have lived there ${mopYears('Standard')} years`
    const wrong = plus ? 'Only after we have lived there 10 years' : 'Sounds good, thanks Uncle'
    const why = plus ? 'Plus and Prime owners can rent out rooms, but never the whole flat.' : 'You must live in a Standard flat for 5 years first, and you need HDB’s approval.'
    return [
      act(`“${right}.”`, '', d => { addBond(d, 4); note(d, 'Turned down some bad advice.'); return { say: `Uncle looks impressed. ${why}` } }),
      act(`“${wrong}.”`, '', d => { note(d, 'Nearly followed some bad advice.', true); return { say: `${d.names[1]} checks the HDB site on the way home, just in time.`, lesson: why } }),
    ]
  }, ['MOP', 'Classes']),
  strain: ev('A quiet dinner', 'kopitiam', s => [
    `You have not really talked in weeks. The flat comes up, and then everything else comes up.`,
    `“Do you even want this?” asks ${s.names[1]}.`,
    `Walking away now means losing the option fee and 5% of the price: ${money(F.optionFee.value[s.home!.rooms] + s.home!.price * F.breakAfterSigning.value)}.`,
  ], () => [
    { label: 'Talk it through, properly', detail: 'Put the phones away.', run: s => { addBond(s, 30); note(s, 'Had the hard conversation and stayed together.'); return nextEvent(s, { say: 'It takes all night and two more after that. You come out of it closer.' }) } },
    { label: 'Part ways', detail: 'Give up the flat.', run: s => {
      const fee = F.optionFee.value[s.home!.rooms], five = s.home!.price * F.breakAfterSigning.value
      s.apart = true; note(s, 'Parted ways and gave up the flat.')
      return { next: 'ending', say: `You cancel the flat in ${dateOf(s.month)}. Neither of you can apply for another new flat for a year.`, bill: [['Option fee, lost', money(fee)], ['5% of the price, lost', money(five)]] }
    } },
  ]),
}
