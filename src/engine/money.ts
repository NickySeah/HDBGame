import { F, type Rooms } from '../facts'

export type LoanKind = 'hdb' | 'bank'

const banded = (amount: number, bands: [number, number][]) => {
  let left = amount, sum = 0
  for (const [size, rate] of bands) {
    const part = Math.min(left, size)
    sum += part * rate
    left -= part
    if (left <= 0) break
  }
  return sum
}

export const stampDuty = (price: number) => Math.floor(banded(price, F.stampDutyBands.value))

/** HDB's fee for acting on the purchase: rounded up to a dollar, then GST. */
export const legalFee = (price: number) =>
  Math.round(Math.ceil(banded(price, F.legalFeeBands.value) / 1000) * (1 + F.gst.value) * 100) / 100

export const instalment = (loan: number, rate: number, years: number) => {
  const r = rate / 12
  return loan === 0 ? 0 : (loan * r) / (1 - (1 + r) ** (-years * 12))
}

/** HDB's cap: 25 years, or 65 minus the average age. The game uses it for bank loans too. */
export const loanYears = (ages: [number, number]) =>
  Math.min(F.loanYears.value, Math.floor(65 - (ages[0] + ages[1]) / 2))

/** The most a household may borrow: 75% of the price, or what 30% of income can repay. */
export const maxLoan = (kind: LoanKind, price: number, income: number, ages: [number, number]) => {
  const rate = kind === 'hdb' ? F.hdbTestRate.value : F.bankTestRate.value
  const byIncome = (income * F.msr.value) / instalment(1, rate, loanYears(ages))
  return Math.floor(Math.min(price * F.ltv.value, byIncome))
}

export const loanRate = (kind: LoanKind) => (kind === 'hdb' ? F.hdbRate.value : F.bankRate.value)

export const enhancedGrant = (income: number) => F.ehg.value.find(([cap]) => income <= cap)?.[1] ?? 0

export const resaleGrants = (income: number, rooms: Rooms, nearParents: boolean) => {
  const family = income <= F.incomeCeiling.value ? F.familyGrant.value[rooms] : 0
  return { family, enhanced: family ? enhancedGrant(income) : 0, proximity: nearParents ? F.proximityGrant.value : 0 }
}

export const money = (n: number) => (n < 0 ? '-' : '') + '$' + Math.round(Math.abs(n)).toLocaleString('en-SG')
