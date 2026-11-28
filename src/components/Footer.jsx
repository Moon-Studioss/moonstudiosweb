import PhaseIcon from './PhaseIcon'
import { moonPhase } from '../lib/moonPhase'

export default function Footer() {
  const tonight = moonPhase()
  const text = `Tonight’s moon: ${tonight.name}, ${Math.round(tonight.illumination * 100)}% lit`

  return (
    <footer className="relative z-10 border-t border-mare/40 px-5 py-10 md:px-[8vw]">
      <div className="flex flex-wrap items-center justify-between gap-6 font-display text-sm text-moondust/70">
        <p>© {new Date().getFullYear()} Moon Studios</p>
        <p className="flex items-center gap-3">
          <PhaseIcon lit={tonight.illumination} waxing={tonight.age < 0.5} size={30} />
          <span>{text}</span>
        </p>
      </div>
    </footer>
  )
}
