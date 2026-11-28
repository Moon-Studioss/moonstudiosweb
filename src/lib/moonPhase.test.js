import test from 'node:test'
import assert from 'node:assert/strict'
import { moonPhase } from './moonPhase.js'

test('full moon 2025-10-07 is nearly fully lit', () => {
  const p = moonPhase(new Date(Date.UTC(2025, 9, 7, 3, 47)))
  assert.ok(p.illumination > 0.97, `illumination ${p.illumination}`)
  assert.equal(p.name, 'full moon')
})

test('new moon 2025-09-21 is nearly dark', () => {
  const p = moonPhase(new Date(Date.UTC(2025, 8, 21, 19, 54)))
  assert.ok(p.illumination < 0.03, `illumination ${p.illumination}`)
  assert.equal(p.name, 'new moon')
})

test('first quarter is about half lit and waxing', () => {
  const p = moonPhase(new Date(Date.UTC(2025, 8, 29, 6, 0)))
  assert.ok(Math.abs(p.illumination - 0.5) < 0.1)
  assert.equal(p.name, 'first quarter')
})
