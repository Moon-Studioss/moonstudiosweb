// A flat moon phase. lit: 0 (new) to 1 (full). waxing: lit side on the right, as seen from the northern hemisphere.
export default function PhaseIcon({ lit, waxing = true, size = 56, label }) {
  const r = 24
  const rx = Math.abs(2 * lit - 1) * r // width of the terminator ellipse: 0 at half, r at new or full
  const d = `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${rx} ${r} 0 0 ${lit > 0.5 ? 1 : 0} 0 ${-r}Z`
  return (
    <svg viewBox="-28 -28 56 56" width={size} height={size} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <circle r={r} fill="#0f1424" stroke="#6b5f45" strokeWidth="1" />
      {lit > 0.01 && <path d={d} fill="#c9b98f" transform={waxing ? undefined : 'scale(-1 1)'} />}
    </svg>
  )
}
