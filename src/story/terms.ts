import { LINKS } from '../facts'

/** Short explanations, shown when a term first matters. */
export const TERMS = {
  BTO: ['Build-To-Order', 'A new flat you book before it is built. You usually wait 3 to 4 years for it.', LINKS.bto],
  HFE: ['HDB Flat Eligibility letter', 'HDB’s one letter that says whether you can buy, which grants you get and how much HDB will lend. It lasts 9 months.', LINKS.bto],
  Classes: ['Standard, Plus and Prime', 'Better locations get bigger subsidies and stricter rules. You must live in a Standard flat for 5 years before selling, and 10 years for Plus or Prime.', LINKS.after],
  Chances: ['Ballot chances', 'First-timer couples get 2. Many married couples aged 40 or below get 3. After two failed Standard tries, each new Standard try adds one, up to 5.', LINKS.priority],
  Queue: ['Queue number', 'Winning the ballot gives you a place in line, not a flat. People ahead of you choose first.', LINKS.bto],
  Option: ['Option fee', 'Paid in cash when you book. $1,000 for a 3-room, $2,000 for a 4-room or bigger. It counts towards your downpayment.', LINKS.bto],
  CPF: ['CPF Ordinary Account', 'The part of your CPF you can use for a home. It can pay the downpayment, stamp duty and monthly loan, but not renovation.', LINKS.loans],
  Downpayment: ['Downpayment', '25% of the price in total. You pay part when you sign and the rest when you collect keys.', LINKS.sign],
  Staggered: ['Staggered Downpayment Scheme', 'Lets young couples pay less when they sign. Apply for the HFE letter by the younger person’s 30th birthday.', LINKS.young],
  Duty: ['Buyer’s stamp duty', 'A tax on every home purchase. On a $400,000 flat it is $6,600.', LINKS.sign],
  Loan: ['HDB loan or bank loan', 'HDB’s rate is 2.6% and needs no cash downpayment. Banks can be cheaper, but the rate moves and 5% must be cash. You can switch from HDB to a bank, never back.', LINKS.loans],
  MOP: ['Minimum occupation period', 'How long you must live in the flat before you can sell it, rent it all out or buy private property. 5 years for Standard, 10 for Plus and Prime.', LINKS.after],
  Grant: ['CPF housing grants', 'Money from the government towards a flat, paid into CPF. The Enhanced grant shrinks as income rises and stops above $9,000 a month.', LINKS.grants],
  OTP: ['Option to Purchase', 'You pay the seller up to $1,000 to hold the flat for 21 days while you decide.', LINKS.otp],
  COV: ['Cash over valuation', 'If you agree to pay more than HDB says the flat is worth, the difference must be cash. No CPF, no loan.', LINKS.value],
  Lease: ['Remaining lease', 'Flats have a 99-year lease. If it will not last until the youngest buyer is 95, you can use less CPF and borrow less.', LINKS.resale],
  Subsidy: ['Subsidy recovery', 'When you first sell a Plus or Prime flat, you pay back a share of the price. It was 8% to 11% in the November 2026 launch.', LINKS.after],
} satisfies Record<string, [string, string, string]>
export type TermId = keyof typeof TERMS
