/**
 * Every figure the game uses. Change a rule here and nowhere else.
 * `checked` is the date the figure was last read at its source.
 * ESTIMATE marks amounts made up for the game, not official ones.
 */
export const CHECKED = '31 December 2026'
export const ESTIMATE = 'Game estimate'

const HDB = {
  bto: 'https://www.mynicehome.gov.sg/get-started/hdb-bto-sbf-buying-guide/',
  grants: 'https://www.mynicehome.gov.sg/get-started/hdb-grants-guide/',
  loans: 'https://www.mynicehome.gov.sg/get-started/hdb-loans-guide/',
  priority: 'https://www.mynicehome.gov.sg/get-started/hdb-priority-schemes-guide/',
  young: 'https://www.mynicehome.gov.sg/get-started/hdb-buying-guide-young-couples/',
  after: 'https://www.hdb.gov.sg/residential/buying-a-flat/conditions-after-buying?anchor=mop',
  sign: 'https://www.hdb.gov.sg/residential/buying-a-flat/buying-procedure-for-new-flats/sign-agreement-for-lease',
  keys: 'https://www.hdb.gov.sg/cs/infoweb/residential/buying-a-flat/buying-procedure-for-new-flats/key-collection?anchor=hps',
  resale: 'https://www.hdb.gov.sg/cs/infoweb/residential/buying-a-flat/buying-procedure-for-resale-flats/overview',
  otp: 'https://www.hdb.gov.sg/cs/infoweb/residential/buying-a-flat/buying-procedure-for-resale-flats/plan-source-and-contract/option-to-purchase',
  value: 'https://www.hdb.gov.sg/cs/infoweb/residential/buying-a-flat/buying-procedure-for-resale-flats/plan-source-and-contract/request-for-value',
  guide: 'https://www.mynicehome.gov.sg/get-started/hdb-buying-guide/',
}
export const LINKS = HDB

const fact = <T>(value: T, source: string, checked = CHECKED) => ({ value, source, checked })

export const F = {
  incomeCeiling: fact(16000, HDB.loans),
  hfeMonths: fact(1, HDB.bto),
  hfeValidMonths: fact(9, HDB.bto),
  applicationFee: fact(10, HDB.bto),
  optionFee: fact({ 3: 1000, 4: 2000, 5: 2000 }, HDB.bto),

  // Loans
  hdbRate: fact(0.026, HDB.loans),
  hdbTestRate: fact(0.03, 'https://www.hdb.gov.sg/cs/infoweb/residential/buying-a-flat/understanding-your-eligibility-and-housing-loan-options/housing-loan-options/housing-loan-from-hdb'),
  bankRate: fact(0.018, 'https://nexusmortgage.sg/blog/hdb-vs-bank-loan/'),
  bankTestRate: fact(0.04, 'https://nexusmortgage.sg/blog/hdb-vs-bank-loan/'),
  ltv: fact(0.75, HDB.loans),
  msr: fact(0.3, HDB.loans),
  loanYears: fact(25, HDB.loans),
  cpfKeepEach: fact(20000, HDB.loans),

  // Paid when signing, as a share of the price. The rest of the 25% is paid at key collection.
  downAtSigning: fact({ hdb: { normal: 0.1, staggered: 0.05 }, bank: { normal: 0.2, staggered: 0.1 } }, HDB.sign),
  bankCashMin: fact(0.05, HDB.sign),
  staggeredMaxAge: fact(30, HDB.young),

  stampDutyBands: fact([[180000, 0.01], [180000, 0.02], [640000, 0.03], [500000, 0.04], [1500000, 0.05], [Infinity, 0.06]] as [number, number][], 'https://www.iras.gov.sg/quick-links/tax-rates/stamp-duty'),
  legalFeeBands: fact([[30000, 0.9], [30000, 0.72], [Infinity, 0.6]] as [number, number][], HDB.sign),
  gst: fact(0.09, HDB.sign),
  mortgageDuty: fact({ rate: 0.004, cap: 500 }, HDB.keys),
  surveyFee: fact({ 3: 231.6, 4: 299.75, 5: 354.25 }, HDB.keys),
  registrationFees: fact(76.6, HDB.keys),
  breakAfterSigning: fact(0.05, HDB.keys),

  // Grants for first-timer families. [income up to, amount]
  ehg: fact([[1500, 120000], [2000, 110000], [2500, 105000], [3000, 95000], [3500, 90000], [4000, 80000], [4500, 70000], [5000, 65000], [5500, 55000], [6000, 50000], [6500, 40000], [7000, 30000], [7500, 25000], [8000, 20000], [8500, 10000], [9000, 5000]] as [number, number][], 'https://littlebigreddot.com/cpf-housing-grants-families-hdb-resale-2026/'),
  familyGrant: fact({ 3: 80000, 4: 80000, 5: 50000 }, HDB.grants),
  proximityGrant: fact(20000, HDB.grants),

  // CPF
  oaRate: fact({ upTo35: 0.23, above35: 0.21 }, 'https://www.stashaway.sg/r/cpf-contribution-rates-singapore'),
  cpfWageCap: fact(8000, 'https://www.stashaway.sg/r/cpf-contribution-rates-singapore'),
  employeeCpf: fact(0.2, 'https://www.stashaway.sg/r/cpf-contribution-rates-singapore'),
  oaInterest: fact(0.025, HDB.loans),

  // Resale
  resaleMedian: fact({ 3: 435000, 4: 628000, 5: 740000 }, 'https://thepropertyplaybook.sg/insights/hdb-resale-price-index-q3-2026/'),
  otpFee: fact(1000, HDB.otp),
  otpTotalMax: fact(5000, HDB.otp),
  valueFee: fact(120, HDB.value),
  resaleAppFee: fact(80, 'https://www.hdb.gov.sg/cs/infoweb/residential/buying-a-flat/buying-procedure-for-resale-flats/resale-application/application'),

  renoBto: fact({ 3: 46600, 4: 55000, 5: 68500 }, 'https://qanvast.com/sg/articles/what-are-the-expected-renovation-costs-for-hdb-flats-in-2026-3568'),
  renoResale: fact({ 3: 61600, 4: 75800, 5: 89800 }, 'https://qanvast.com/sg/articles/what-are-the-expected-renovation-costs-for-hdb-flats-in-2026-3568'),

  interimRent: fact(700, 'https://www.propwiz.sg/singapore-property-research/parenthood-provisional-housing-scheme'),
  interimIncomeCeiling: fact(8000, 'https://www.propwiz.sg/singapore-property-research/parenthood-provisional-housing-scheme'),

  // Made up for the game
  savingsRate: fact({ tight: 0.35, normal: 0.22, generous: 0.1 }, ESTIMATE),
  renoBasic: fact(20000, ESTIMATE),
  romLunch: fact(800, ESTIMATE),
  weddingSmall: fact(8000, ESTIMATE),
  weddingBig: fact(25000, ESTIMATE),
}

export type Rooms = 3 | 4 | 5
export type FlatClass = 'Standard' | 'Plus' | 'Prime'
export type TownId = 'sembawang' | 'yishun' | 'tengah' | 'geylang' | 'bedok' | 'toapayoh'

/** Demand is applicants per flat: [first-timer families, second-timer families]. */
export interface Offer { min: number; max: number; first: number; second: number }
export interface Project {
  id: TownId; town: string; name: string; cls: FlatClass
  wait: number; recovery: number
  /** How central the town is, 0 to 1. A judgement made for the game's scoring. */
  central: number
  offers: Partial<Record<Rooms, Offer>>
}

/** The November 2026 launch, reused as the template for every launch in the game. */
export const LAUNCH_SOURCE = {
  prices: 'https://vionapropnex.sg/news/november-2026-bto-launch/',
  demand: 'https://www.propwiz.sg/singapore-property-research/bto-application-rates-and-results',
}
export const PROJECTS: Project[] = [
  { id: 'sembawang', town: 'Sembawang', name: 'Sembawang Anchor', cls: 'Standard', wait: 34, recovery: 0, central: 0.15,
    offers: { 3: { min: 274000, max: 348000, first: 1.1, second: 5.7 }, 4: { min: 312000, max: 428000, first: 0.7, second: 4.1 }, 5: { min: 479000, max: 614000, first: 0.4, second: 2.9 } } },
  { id: 'yishun', town: 'Yishun', name: 'Chencharu Acres', cls: 'Standard', wait: 41, recovery: 0, central: 0.3,
    offers: { 3: { min: 297000, max: 355000, first: 2.4, second: 26.3 }, 4: { min: 353000, max: 428000, first: 2.7, second: 18.9 }, 5: { min: 484000, max: 604000, first: 2.9, second: 20.2 } } },
  { id: 'tengah', town: 'Tengah', name: 'Plantation Dew', cls: 'Standard', wait: 38, recovery: 0, central: 0.25,
    offers: { 3: { min: 266000, max: 317000, first: 2.6, second: 18.2 }, 4: { min: 339000, max: 445000, first: 5.5, second: 24.4 }, 5: { min: 494000, max: 626000, first: 4.0, second: 22.5 } } },
  { id: 'geylang', town: 'Geylang', name: 'Merpati Meadow', cls: 'Plus', wait: 39, recovery: 0.08, central: 0.85,
    offers: { 4: { min: 545000, max: 726000, first: 2.4, second: 13.0 } } },
  { id: 'bedok', town: 'Bedok', name: 'Bayshore Oasis', cls: 'Plus', wait: 38, recovery: 0.09, central: 0.7,
    offers: { 4: { min: 559000, max: 786000, first: 3.2, second: 18.1 } } },
  { id: 'toapayoh', town: 'Toa Payoh', name: 'Toa Payoh Hillside', cls: 'Prime', wait: 45, recovery: 0.11, central: 1,
    offers: { 4: { min: 558000, max: 796000, first: 7.0, second: 45.4 } } },
]
export const project = (id: TownId) => PROJECTS.find(p => p.id === id)!
export const mopYears = (c: FlatClass) => (c === 'Standard' ? 5 : 10)
