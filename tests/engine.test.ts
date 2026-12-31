import { describe, expect, it } from 'vitest'
import { ballotChances, ballotOdds } from '../src/engine/ballot'
import { enhancedGrant, instalment, legalFee, maxLoan, stampDuty } from '../src/engine/money'
import { advance, hfeValid, applyHfe, newGame, nextLaunch, pay, type State } from '../src/engine/state'

const look = { body: 0 as const, skin: 0, hair: 0, top: 0 }
const game = (over: Partial<State> = {}): State => ({
  ...newGame({ names: ['A', 'B'], looks: [look, look], start: 'early', priority: 'price', parentsTown: 'yishun', seed: 1 }), ...over,
})

describe('money', () => {
  it('matches the published examples', () => {
    expect(stampDuty(400000)).toBe(6600)
    expect(stampDuty(345000)).toBe(5100)
    expect(stampDuty(1500000)).toBe(44600)
    expect(legalFee(345000)).toBe(239.8)
    expect(Math.round(instalment(300000, 0.026, 25))).toBe(1361)
  })
  it('uses the grant bands', () => {
    expect(enhancedGrant(6000)).toBe(50000)
    expect(enhancedGrant(6001)).toBe(40000)
    expect(enhancedGrant(9000)).toBe(5000)
    expect(enhancedGrant(9500)).toBe(0)
  })
  it('caps a loan by price and by income', () => {
    expect(maxLoan('hdb', 400000, 9500, [29, 30])).toBe(300000)
    expect(maxLoan('hdb', 600000, 6000, [25, 26])).toBeLessThan(380000)
  })
})

describe('ballot', () => {
  it('matches the design table', () => {
    const pct = (r: number, c: number) => Math.round(ballotOdds(r, c) * 100)
    expect([pct(7, 2), pct(7, 3), pct(7, 5)]).toEqual([14, 21, 32])
    expect([pct(2.7, 2), pct(2.7, 3), pct(2.7, 5)]).toEqual([37, 50, 69])
    expect(pct(0.7, 2)).toBe(95)
  })
  it('counts chances', () => {
    expect(ballotChances({ married: false, failedStandard: 1, cls: 'Standard' })).toBe(2)
    expect(ballotChances({ married: false, failedStandard: 2, cls: 'Standard' })).toBe(3)
    expect(ballotChances({ married: false, failedStandard: 2, cls: 'Prime' })).toBe(2)
    expect(ballotChances({ married: true, failedStandard: 9, cls: 'Standard' })).toBe(5)
  })
})

describe('time and payments', () => {
  it('adds CPF each month, and less above 35', () => {
    const a = game({ cpf: 0 }); advance(a, 1)
    expect(a.cpf).toBeCloseTo(1380)
    const b = game({ cpf: 0, ages: [36, 36] }); advance(b, 1)
    expect(b.cpf).toBeCloseTo(1260)
  })
  it('stops CPF at the wage cap', () => {
    const a = game({ cpf: 0, income: 20000 }); advance(a, 1)
    expect(a.cpf).toBeCloseTo(16000 * 0.23)
  })
  it('uses CPF first, keeps the cash part in cash, and records family help', () => {
    const s = game({ cpf: 100000, cash: 5000 })
    expect(pay(s, 20000, 4000)).toEqual({ cpf: 16000, cash: 4000, short: 0 })
    expect(pay(s, 90000, 6000)).toEqual({ cpf: 84000, cash: 1000, short: 5000 })
    expect([s.cpf, s.cash, s.familyLoan]).toEqual([0, 0, 5000])
  })
  it('tracks the letter and the launches', () => {
    const s = game(); applyHfe(s)
    expect(hfeValid(s, s.month + 9)).toBe(true)
    expect(hfeValid(s, s.month + 10)).toBe(false)
    expect([nextLaunch(1), nextLaunch(2), nextLaunch(10)]).toEqual([1, 5, 13])
  })
})
