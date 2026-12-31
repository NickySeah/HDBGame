import { F, mopYears, project, PROJECTS, type Offer, type Project, type Rooms } from '../facts'
import { ballotChances, ballotOdds } from '../engine/ballot'
import { instalment, legalFee, loanRate, loanYears, maxLoan, money, stampDuty, type LoanKind } from '../engine/money'
import {
  addBond, advance, affordability, agesAt, applyHfe, btoGrant, dateOf, hfeValid, isSecondTimer, monthly, nextLaunch, overCeiling, pay, roll,
  type Lifestyle, type State,
} from '../engine/state'
import { startWaiting } from './events'
import type { Choice, Outcome, Scene } from './types'

export const note = (s: State, text: string, lesson = false) => { s.log.push({ month: s.month, text, lesson }) }
const has = (s: State, flag: string) => s.events.includes(flag)
const pct = (n: number) => `${Math.round(n * 100)}%`
export const helped = (short: number) => (short > 0 ? ` You were ${money(short)} short, so family lent you the rest.` : '')

const odds = (s: State, p: Project, o: Offer) =>
  isSecondTimer(s) ? ballotOdds(o.second) : ballotOdds(o.first, ballotChances({ married: s.married, failedStandard: s.failedStandard, cls: p.cls }))

/** Moves to the next launch and renews the letter if it has run out. */
const toLaunch = (s: State): string => {
  advance(s, nextLaunch(s.month) - s.month)
  if (hfeValid(s)) return ''
  s.hfe = { month: s.month, income: s.income, youngest: Math.min(...agesAt(s, s.month)) }
  return ' Your HFE letter had passed 9 months, so you applied for a new one in time.'
}

const mid = (o: Offer) => (o.min + o.max) / 2
const fits = (s: State, p: Project, price: number) => affordability(s, { price, months: p.wait + 4, grant: btoGrant(s) }).verdict
const offersOf = (p: Project) => Object.entries(p.offers).map(([r, o]) => [Number(r) as Rooms, o] as const)

const units = (s: State) => {
  const p = project(s.pick!.town), o = p.offers[s.pick!.rooms]!
  const at = (f: number) => Math.round((o.min + (o.max - o.min) * f) / 1000) * 1000
  const all = [
    { floor: 'High floor, open view', price: at(0.85), from: 0.35 },
    { floor: 'Middle floor', price: at(0.5), from: 0.75 },
    { floor: 'Low floor, facing the car park', price: at(0.12), from: 1.01 },
  ]
  return all.filter(u => s.queue < u.from)
}
const fewLeft = (s: State) => s.queue > 0.9

const lifestyles: [Lifestyle, string, string][] = [
  ['tight', 'Save hard', 'Few dinners out and no big trips.'],
  ['normal', 'Save steadily', 'Some fun, some saving.'],
  ['generous', 'Enjoy life now', 'Travel and eat well. Save a little.'],
]
export const lifestyleChoices = (s: State, next: (s: State) => Outcome): Choice[] =>
  lifestyles.map(([id, label, text]) => ({
    label, detail: `${text} About ${money(monthly({ ...s, lifestyle: id }).cash)} cash a month.`,
    run: d => { d.lifestyle = id; addBond(d, id === 'tight' ? -4 : id === 'generous' ? 5 : 2); return next(d) },
  }))

const signChoice = (kind: LoanKind): Choice['run'] => s => {
  const h = s.home!
  s.loan = kind
  s.grant = btoGrant(s)
  s.cpf += s.grant
  const share = F.downAtSigning.value[kind][s.staggered ? 'staggered' : 'normal']
  const down = h.price * share - s.paid
  const cashMin = kind === 'bank' ? Math.max(0, h.price * F.bankCashMin.value - s.paid) : 0
  const duty = stampDuty(h.price), legal = legalFee(h.price)
  const got = pay(s, down + duty + legal, cashMin)
  s.paid += down
  note(s, `Signed for the flat with ${kind === 'hdb' ? 'an HDB' : 'a bank'} loan.`)
  return {
    next: 'waiting',
    say: `It is real now.${s.staggered ? ' Because you applied for your letter before 30, you pay less today and more at key collection.' : ''}${helped(got.short)}`,
    bill: [
      ...(s.grant ? [['Grant into your CPF', '+' + money(s.grant)] as [string, string]] : []),
      [`Rest of the ${pct(share)} downpayment`, money(down)], ['Buyer’s stamp duty', money(duty)], ['Legal fee', money(legal)],
      ['Paid from CPF', money(got.cpf)], ['Paid in cash', money(got.cash)],
    ],
  }
}

/** The loan and payments on key day. With an HDB loan, CPF above $20,000 each must be used first. */
export const keyDay = (s: State) => {
  const h = s.home!
  const left = h.price - s.paid
  let loan = Math.min(left, maxLoan(s.loan, h.price, s.hfe!.income, agesAt(s, s.month)))
  if (s.loan === 'hdb') loan = Math.min(loan, Math.max(0, left - Math.max(0, s.cpf - 2 * F.cpfKeepEach.value)))
  const fees = Math.min(F.mortgageDuty.value.cap, loan * F.mortgageDuty.value.rate) + F.surveyFee.value[h.rooms] + F.registrationFees.value
  return { loan, balance: left - loan, fees }
}
export const perMonth = (s: State) => instalment(s.loanAmount, loanRate(s.loan), loanYears(agesAt(s, s.keysMonth)))

const renoCost = (s: State) => {
  const avg = (s.home!.kind === 'bto' ? F.renoBto : F.renoResale).value[s.home!.rooms]
  return { basic: F.renoBasic.value, average: avg, dream: Math.round((avg * 1.4) / 1000) * 1000 }
}

export const mainScenes: Record<string, Scene> = {
  groupchat: {
    chapter: 1, title: 'The group chat', place: 'bedroom', terms: ['BTO'],
    lines: s => [
      `Saturday morning. Your phone will not stop buzzing. “WE GOT OUR BTO!!!” writes your friend from poly.`,
      `Forty-two replies. Everyone seems to know what a queue number is. You heart the message and quietly search “bto how”.`,
      `${s.names[1]} is awake too, reading the same chat.`,
    ],
    choices: s => [
      { label: `“Should we talk about this?”`, detail: 'Bring it up over breakfast.', run: d => { addBond(d, 8); note(d, `Talked about buying a home with ${d.names[1]}.`); return { next: 'talk' } } },
      { label: 'Leave it for another day', detail: 'There is no rush. Probably.', run: d => {
        advance(d, 4); addBond(d, -2); note(d, 'Put off talking about a home for four months.', true)
        return { next: 'talk', say: `Four months go by. Then ${s.names[1]} asks, “So are we ever going to talk about a house?”`, lesson: 'There are only about three launches a year, and a BTO takes years to build. A quiet few months can cost you a whole launch.' }
      } },
    ],
  },
  talk: {
    chapter: 1, title: 'Kopi and big questions', place: 'kopitiam', terms: ['CPF'],
    lines: s => [
      `Two kopis, one kaya toast. You open your bank apps side by side for the first time.`,
      `Together you have ${money(s.cash)} in cash and ${money(s.cpf)} in CPF. “CPF is for the flat,” says ${s.names[1]}. “But renovation is cash. My sister found out the hard way.”`,
      `How do you want to live while you save?`,
    ],
    choices: s => lifestyleChoices(s, () => ({ next: 'letter' })),
  },
  letter: {
    chapter: 2, title: 'The letter', place: 'desk', terms: ['HFE', 'Grant'],
    lines: s => has(s, 'putoff')
      ? [`The launch came and went. Without a letter you could only look at the pictures.`, `The HFE form is still open in your browser.`]
      : [`You find the first step: an HFE letter from HDB. No letter, no application.`,
        `The form wants your income, your CPF and your details. It takes about a month to come back.`,
        `${dateOf(nextLaunch(s.month + 1))} is the next launch you could make.`],
    choices: s => [
      { label: 'Apply tonight', detail: 'Get it done, then watch a show.', run: d => {
        applyHfe(d)
        if (overCeiling(d)) { note(d, 'Income went over the $16,000 ceiling before the letter was done.', true); return { next: 'over' } }
        note(d, 'Got the HFE letter.')
        return { next: 'letterin' }
      } },
      ...(has(s, 'putoff') ? [] : [{ label: 'Do it closer to the launch', detail: 'It is only a form.', run: (d: State): Outcome => {
        d.events.push('putoff')
        advance(d, nextLaunch(d.month + 1) - d.month)
        if (d.start === 'high') d.income = 16300
        note(d, 'Left the HFE letter too late and missed a launch.', true)
        return { next: 'letter', say: `The launch opens and you go to apply. The page asks for an HFE letter. The queue for one is weeks long, and applications close in a week.${d.start === 'high' ? ' Also, you both got a raise. Together you now earn $16,300.' : ''}`, lesson: 'Get the letter before the launch opens. It takes about a month, longer when everyone is applying, and it lasts 9 months.' }
      } }]),
    ],
  },
  over: {
    chapter: 2, title: 'Over the line', place: 'desk', terms: ['HFE', 'Loan'],
    lines: s => [
      `HDB writes back. Your household income is ${money(s.hfe!.income)} a month. The ceiling for a new flat is ${money(F.incomeCeiling.value)}.`,
      `So no BTO, no HDB loan and no income-based grants. “Because of one raise?” says ${s.names[1]}.`,
      `One door is still open. Most resale flats have no income ceiling, and a bank can lend to you.`,
    ],
    choices: () => [{ label: 'Go and view resale flats', run: () => ({ next: 'resale' }) }],
  },
  letterin: {
    chapter: 2, title: 'It arrived', place: 'desk', terms: ['HFE', 'Grant', 'Loan'],
    lines: s => {
      const g = btoGrant(s)
      return [
        `The HFE letter is here. You can buy a new flat.`,
        g ? `At ${money(s.hfe!.income)} a month, your Enhanced CPF Housing Grant is ${money(g)}. It goes into CPF, not your pocket.` : `At ${money(s.hfe!.income)} a month, you earn too much for the Enhanced grant, which stops above $9,000.`,
        `HDB could lend you up to ${money(maxLoan('hdb', 1e7, s.hfe!.income, agesAt(s, s.month)))}, or 75% of the price if that is lower.`,
      ]
    },
    choices: s => [
      { label: 'Get ready for the next launch', detail: `${dateOf(nextLaunch(s.month))}. A new flat, years from now.`, run: d => { toLaunch(d); return { next: 'launch' } } },
      { label: 'Look at resale flats instead', detail: 'Ready in months, but costs more.', run: () => ({ next: 'resale' }) },
    ],
  },
  launch: {
    chapter: 3, title: 'Launch week', place: 'gallery', terms: ['Classes', 'Chances', 'Subsidy'],
    lines: s => [
      `Applications are open for one week. It is not first come, first served, so take your time.`,
      `You may pick one town only. ${s.names[1]}’s parents live in ${project(s.parentsTown).town}.`,
      isSecondTimer(s) ? 'HDB is treating you as second-timers for now, so your odds are much lower.' : `You have ${ballotChances({ married: s.married, failedStandard: s.failedStandard, cls: 'Standard' })} ballot chances for a Standard flat.`,
    ],
    choices: s => [
      ...PROJECTS.map((p): Choice => {
        const list = offersOf(p)
        const o = p.offers[4]!
        return {
          label: `${p.town} · ${p.cls}`,
          detail: `4-room from ${money(o.min)}. Ready in ${p.wait} months. About ${pct(odds(s, p, o))} chance.`,
          off: list.every(([, x]) => fits(s, p, x.min) === 'out') && 'Out of reach on your savings and income.',
          run: d => { d.pick = { town: p.id, rooms: 4 }; return { next: 'size' } },
        }
      }),
      { label: 'Skip this launch and go resale', run: () => ({ next: 'resale' }) },
    ],
  },
  size: {
    chapter: 3, title: 'How big?', place: 'gallery', terms: ['Classes', 'MOP', 'Subsidy'],
    lines: s => {
      const p = project(s.pick!.town)
      return [
        `${p.name}, ${p.town}. It is a ${p.cls} flat, so you must live there for ${mopYears(p.cls)} years before you can sell.`,
        p.recovery ? `When you do sell, ${pct(p.recovery)} of the price goes back to HDB. You can never rent out the whole flat.` : `There is no subsidy to pay back when you sell.`,
        `Which size?`,
      ]
    },
    choices: s => {
      const p = project(s.pick!.town)
      const words = { ok: 'Comfortable for you.', tight: 'A stretch for you.', out: '' }
      return [
        ...offersOf(p).map(([rooms, o]): Choice => {
          const v = fits(s, p, mid(o)) === 'out' ? fits(s, p, o.min) : fits(s, p, mid(o))
          return {
            label: `${rooms}-room`, detail: `${money(o.min)} to ${money(o.max)}. About ${pct(odds(s, p, o))} chance. ${words[v]}`,
            off: v === 'out' && 'Out of reach on your savings and income.',
            run: d => {
              const win = odds(d, p, o)
              d.pick = { town: p.id, rooms }; d.tries++
              pay(d, F.applicationFee.value, F.applicationFee.value)
              advance(d, 2)
              if (roll(d) < win) { d.queue = roll(d); note(d, `Won a queue number in ${p.town}.`); return { next: 'won' } }
              if (p.cls === 'Standard') d.failedStandard++
              note(d, `No luck in the ${p.town} ballot.`)
              return { next: 'lost' }
            },
          }
        }),
        { label: 'Look at the other towns again', run: () => ({ next: 'launch' }) },
      ]
    },
  },
  lost: {
    chapter: 4, title: 'Unsuccessful', place: 'phone', terms: ['Chances'],
    lines: s => [
      `The email comes two months later. You read it twice. “Unsuccessful.”`,
      s.tries === 1 ? `${s.names[1]} puts the phone face down. “My colleague tried six times.”` : `That makes ${s.tries} tries. Neither of you says much on the MRT.`,
      s.failedStandard >= 2 ? `One small comfort: after two failed Standard tries, each new Standard try gives you an extra chance.` : `The next launch is ${dateOf(nextLaunch(s.month))}.`,
    ],
    choices: s => [
      { label: 'Try the next launch', detail: `${dateOf(nextLaunch(s.month))}. Maybe a less popular town.`, run: d => { const t = toLaunch(d); return { next: 'launch', say: t ? t.trim() : undefined } } },
      ...(s.married ? [] : [{ label: 'Get married first, then try', detail: `A simple ceremony and lunch, about ${money(F.romLunch.value)}. Goes from 2 chances to 3.`, off: s.cash < F.romLunch.value && 'Not enough cash.', run: (d: State): Outcome => {
        pay(d, F.romLunch.value, F.romLunch.value); d.married = true; addBond(d, 8); note(d, 'Got married, which also raised the ballot chances.')
        const t = toLaunch(d)
        return { next: 'launch', say: `Two signatures, one very good fish head curry. As a married couple aged 40 or below who have never owned a home, you now get 3 ballot chances.${t}` }
      } }]),
      { label: 'Give up on BTO and go resale', detail: 'No ballot. Higher price.', run: () => ({ next: 'resale' }) },
    ],
  },
  won: {
    chapter: 5, title: 'Your turn to choose', place: 'hub', terms: ['Queue', 'Option', 'MOP'],
    lines: s => {
      const n = Math.max(1, Math.round(s.queue * 400))
      return [
        `You got a queue number: ${n}. ${s.queue < 0.35 ? 'That is early. You scream in the office pantry.' : s.queue < 0.75 ? 'Somewhere in the middle.' : 'That is late. You watch the units turn red on the app, day after day.'}`,
        `At HDB Hub, an officer turns the screen towards you. ${fewLeft(s) ? 'Only a handful of units are left.' : units(s).length === 3 ? 'Almost everything is still open.' : 'The high floors are gone.'}`,
        `Booking costs ${money(F.optionFee.value[s.pick!.rooms])} today, in cash.`,
      ]
    },
    choices: s => {
      const p = project(s.pick!.town), rooms = s.pick!.rooms, fee = F.optionFee.value[rooms]
      return [
        ...units(s).map((u): Choice => ({
          label: u.floor, detail: `${money(u.price)} before grants.`,
          off: (fits(s, p, u.price) === 'out' && 'This one is out of reach.') || (s.cash < fee && 'Not enough cash for the option fee.'),
          run: d => {
            advance(d, 1)
            d.keysMonth = d.month + p.wait
            d.home = { kind: 'bto', town: p.town, townId: p.id, name: p.name, cls: p.cls, rooms, price: u.price, floor: u.floor, wait: p.wait, recovery: p.recovery }
            d.staggered = d.hfe!.youngest < F.staggeredMaxAge.value
            pay(d, fee, fee); d.paid = fee; addBond(d, 6)
            note(d, `Booked a ${rooms}-room flat in ${p.town} for ${money(u.price)}.`)
            advance(d, 4)
            return { next: 'sign', say: `You tap the unit. It turns red, and this time it is yours. ${d.names[1]} takes a photo of the screen.` }
          },
        })),
        { label: 'Walk away', detail: 'Hope for a better number next time.', run: d => {
          const p2 = project(d.pick!.town)
          addBond(d, -6)
          if (fewLeft(d)) { note(d, 'Passed on the last few units.'); const t = toLaunch(d); return { next: 'launch', say: `You had 10 or fewer flats to choose from, so HDB does not count this against you.${t}` } }
          d.secondTimerUntil = d.month + 12; note(d, `Turned down a flat in ${p2.town} and lost first-timer status for a year.`, true)
          const t = toLaunch(d)
          return { next: 'launch', say: `You leave without a flat.${t}`, lesson: 'If you skip your turn when there are enough flats to choose from, HDB treats you as second-timers for a year. Only apply for a flat you would really take.' }
        } },
      ]
    },
  },
  sign: {
    chapter: 6, title: 'Sign here, and here', place: 'hub', terms: ['Downpayment', 'Loan', 'Duty', 'Staggered'],
    lines: s => [
      `Four months later you are back at HDB Hub with a pen. This is the Agreement for Lease. After this, backing out costs 5% of the price.`,
      `Your flat is ${money(s.home!.price)}. You have ${money(s.cash)} in cash and ${money(s.cpf)} in CPF${btoGrant(s) ? `, plus the ${money(btoGrant(s))} grant` : ''}.`,
      `First, choose how to borrow.`,
    ],
    choices: s => {
      const h = s.home!, st = s.staggered ? 'staggered' : 'normal'
      const cost = (k: LoanKind) => h.price * F.downAtSigning.value[k][st]
      const bankCash = Math.max(0, h.price * F.bankCashMin.value - s.paid)
      return [
        { label: 'HDB loan', detail: `2.6% interest. Pay ${money(cost('hdb'))} now, all from CPF if you have it.`, run: signChoice('hdb') },
        { label: 'Bank loan', detail: `About 1.8% now, but it can rise. Pay ${money(cost('bank'))} now, with at least ${money(h.price * F.bankCashMin.value)} in cash.`,
          off: (s.cash < bankCash && 'Not enough cash for the bank’s 5%.') || (affordability(s, { price: h.price, months: s.keysMonth - s.month, grant: btoGrant(s), loan: 'bank' }).verdict === 'out' && 'The bank would not lend you enough.'),
          run: signChoice('bank') },
      ]
    },
  },
  waiting: {
    chapter: 7, title: 'The long wait', place: 'site', terms: ['CPF'],
    lines: s => [
      `Your home is a hole in the ground with a crane next to it. Keys are due around ${dateOf(s.keysMonth)}.`,
      `You will need the rest of the downpayment then, and cash for renovation. A typical ${s.home!.rooms}-room BTO renovation costs about ${money(F.renoBto.value[s.home!.rooms])}.`,
      `How will you live until then?`,
    ],
    choices: s => lifestyleChoices(s, startWaiting),
  },
  keys: {
    chapter: 8, title: 'Key day', place: 'hub', terms: ['Downpayment', 'Loan', 'CPF'],
    lines: s => {
      const k = keyDay(s)
      return [
        `The message comes on a Tuesday: your keys are ready. You both take leave.`,
        `Today you pay everything the loan does not cover: ${money(k.balance + k.fees)}. You have ${money(s.cpf)} in CPF and ${money(s.cash)} in cash.`,
        s.loan === 'hdb' ? `With an HDB loan, you may keep up to $20,000 each in CPF. The rest goes into the flat first.` : `Your lawyer at the bank has the papers ready.`,
      ]
    },
    choices: () => [{ label: 'Collect the keys', run: s => {
      const k = keyDay(s)
      s.loanAmount = k.loan
      const got = pay(s, k.balance + k.fees)
      s.paid = s.home!.price - k.loan; addBond(s, 8)
      note(s, `Collected the keys to ${s.home!.name}.`)
      return { next: 'reno', say: `Four keys on a plain ring. They weigh nothing and everything.${helped(got.short)}`,
        bill: [['Rest of the price', money(k.balance + k.loan)], [s.loan === 'hdb' ? 'HDB loan' : 'Bank loan', money(k.loan)], ['Fees and loan stamp duty', money(k.fees)], ['Paid from CPF', money(got.cpf)], ['Paid in cash', money(got.cash)], ['Your loan each month', `about ${money(perMonth(s))}`]] }
    } }],
  },
  reno: {
    chapter: 8, title: 'Bare floors', place: 'empty', terms: ['CPF'],
    lines: s => [
      s.home!.kind === 'bto' ? `Your voice echoes. You check every wall and window for defects first, because HDB fixes those.` : `The last owner left a calendar from 2019 and very green tiles.`,
      `Then the quotes come in. Renovation cannot come from CPF. You have ${money(s.cash)} in cash.`,
    ],
    choices: s => {
      const c = renoCost(s)
      const go = (kind: State['reno'], cost: number, say: string, months: number, bond: number): Choice['run'] => d => {
        d.reno = kind; pay(d, cost, cost); advance(d, months); addBond(d, bond)
        note(d, kind === 'none' ? 'Moved in first and left renovation for later.' : `Spent ${money(cost)} on renovation.`)
        return { next: 'home', say }
      }
      const off = (n: number) => s.cash < n && 'Not enough cash.'
      return [
        { label: 'Move in now, renovate later', detail: 'A mattress, a fan and a rice cooker.', run: go('none', 0, 'You sleep on a mattress on the floor and laugh about it.', 0, 2) },
        { label: 'Just the essentials', detail: `About ${money(c.basic)}. Kitchen, lights, water heater.`, off: off(c.basic), run: go('basic', c.basic, 'Simple, clean and paid for.', 2, 4) },
        { label: 'A typical renovation', detail: `About ${money(c.average)}.`, off: off(c.average), run: go('average', c.average, 'Three months of dust and WhatsApp messages from the contractor. Worth it.', 3, 4) },
        { label: 'The dream version', detail: `About ${money(c.dream)}. Kitchen island included.`, off: off(c.dream), run: go('dream', c.dream, `It looks like the photos. Your savings are down to ${money(s.cash - c.dream)}.`, 4, 3) },
      ]
    },
  },
  home: {
    chapter: 9, title: 'First night', place: 'home', terms: ['MOP'],
    lines: s => [
      `${dateOf(s.month)}. ${s.home!.rooms}-room, ${s.home!.town}. You eat cup noodles on the floor because the dining table is late.`,
      `Down the corridor somebody is frying garlic. Your phone buzzes. A friend is asking in the group chat: “guys, BTO how ah?”`,
      `${s.names[1]} looks at you. “You explain. You are the expert now.”`,
    ],
    choices: () => [{ label: 'See how it all turned out', run: () => ({ next: 'ending' }) }],
  },
}
