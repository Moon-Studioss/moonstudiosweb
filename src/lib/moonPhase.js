const SYNODIC_DAYS = 29.530588853
const NEW_MOON_REF = Date.UTC(2000, 0, 6, 18, 14) // a known new moon
const DAY_MS = 86_400_000

const NAMES = [
  'new moon', 'waxing crescent', 'first quarter', 'waxing gibbous',
  'full moon', 'waning gibbous', 'last quarter', 'waning crescent',
]

// ponytail: mean synodic month, off by up to ~half a day from the real phase; swap in an ephemeris lib if exact timing matters
export function moonPhase(date = new Date()) {
  const age = (((date - NEW_MOON_REF) / DAY_MS / SYNODIC_DAYS) % 1 + 1) % 1 // 0 new, .5 full
  const illumination = (1 - Math.cos(2 * Math.PI * age)) / 2
  return { age, illumination, name: NAMES[Math.round(age * 8) % 8] }
}
