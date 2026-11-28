import { useEffect, useRef, useState } from 'react'
import PhaseIcon from './PhaseIcon'
import { moonPhase } from '../lib/moonPhase'

// Two navbars. From 768px up: the mission strip, a thin readout across the top (tonight's phase, numbered links,
// local time), with the corner logo sitting just under it. Below 768px: "Menu" opens a full-screen moonrise menu.
// The logo itself is the hero's lettering after it docks (Hero.jsx); on the other pages Nav draws a still copy.
// Sizes match Hero.jsx's dock(): margin clamp(16px, 3vw, 40px), MOON 100px wide on phones and 136px from 640px up.
export const STRIP_H = 34 // px; Hero.jsx docks the logo this much lower from 768px up
export const STRIP_MIN = 768

const LINKS = [
  { href: '#work', label: 'Work', id: 'work' },
  { href: '#/studio', label: 'Studio', id: 'studio' },
  { href: '#/contact', label: 'Get a quote', id: 'contact' },
]

// the corner logo: the brand wordmark (brand/logo/moon-studios-logo.svg), MOON 100px wide on phones and 136px from
// 640px up, sitting under the mission strip from 768px. Hero.jsx cross-fades to this same image once its lettering docks.
export const CORNER = 'right-[clamp(16px,3vw,40px)] top-[clamp(16px,3vw,40px)] w-[100px] sm:w-[136px] md:top-[calc(clamp(16px,3vw,40px)+34px)]'

function Logo() {
  return (
    <a href="#top" aria-label="Moon Studios, home" className={`pointer-events-auto absolute block ${CORNER}`}>
      <img src="/brand-logo.svg" alt="" className="block w-full" />
    </a>
  )
}

// ticks on its own so the rest of the nav doesn't re-render every second
function Clock() {
  const fmt = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  const [now, setNow] = useState(fmt)
  useEffect(() => { const id = setInterval(() => setNow(fmt()), 1000); return () => clearInterval(id) }, [])
  return <time className="tabular-nums">{now} local</time>
}

function Strip({ current }) {
  const tonight = moonPhase()
  return (
    <div className="pointer-events-auto absolute inset-x-0 top-0 hidden h-[34px] items-center justify-between border-b border-mare/45 bg-night px-[clamp(16px,3vw,40px)] font-display text-[0.7rem] uppercase tracking-[0.2em] text-moondust/55 md:flex">
      <p className="flex items-center gap-2.5">
        <PhaseIcon lit={tonight.illumination} waxing={tonight.age < 0.5} size={16} />
        {tonight.name} · {Math.round(tonight.illumination * 100)}% lit
      </p>
      <ul className="flex gap-7">
        {LINKS.map((l, i) => (
          <li key={l.id}>
            <a
              href={l.href}
              aria-current={current === l.id ? 'page' : undefined}
              className={`transition-colors duration-300 hover:text-moondust ${current === l.id ? 'text-moondust' : 'text-moondust/75'}`}
            >
              <span className="mr-1.5 text-regolith">{String(i + 1).padStart(2, '0')}</span>{l.label}
            </a>
          </li>
        ))}
      </ul>
      <Clock />
    </div>
  )
}

// phones: the native <dialog> gives focus trapping, Esc and an inert page for free; the class drives the moonrise
function MoonMenu({ current }) {
  const dialog = useRef(null)
  const [open, setOpen] = useState(false)
  const show = () => { dialog.current.showModal(); requestAnimationFrame(() => setOpen(true)) }
  const hide = () => {
    setOpen(false)
    const slow = !matchMedia('(prefers-reduced-motion: reduce)').matches
    setTimeout(() => dialog.current?.close(), slow ? 450 : 0)
  }
  // a link closes it at once, so the page scroll it triggers isn't blocked by the scroll lock
  const go = () => { setOpen(false); dialog.current.close() }

  return (
    <>
      <button
        type="button"
        onClick={show}
        aria-haspopup="dialog"
        className="pointer-events-auto absolute left-[clamp(16px,3vw,40px)] top-[clamp(16px,3vw,40px)] flex h-[26px] items-center gap-2.5 font-display text-[0.84rem] text-moondust/75 sm:h-[35px] md:hidden"
      >
        <span aria-hidden="true" className="relative block h-px w-6 bg-current after:absolute after:left-0 after:top-[6px] after:h-px after:w-4 after:bg-current" />
        Menu
      </button>

      <dialog
        ref={dialog}
        aria-label="Menu"
        onCancel={(e) => { e.preventDefault(); hide() }} // Esc: play the close instead of vanishing
        className={`moon-menu ${open ? 'is-open' : ''}`}
      >
        <div aria-hidden="true" className="moon-menu-veil" />
        <img src="/moon/menu-moon.webp" alt="" className="moon-menu-moon" />
        <button
          type="button"
          onClick={hide}
          className="absolute left-[clamp(16px,3vw,40px)] top-[clamp(16px,3vw,40px)] z-10 flex h-[26px] items-center gap-2.5 font-display text-[0.84rem] text-moondust/75 sm:h-[35px]"
        >
          <span aria-hidden="true" className="block h-px w-6 rotate-45 bg-current" />
          Close
        </button>
        <nav aria-label="Main" className="relative z-10 flex flex-col gap-1 px-[clamp(16px,3vw,40px)] pt-28">
          {/* phones get Home too: the small corner logo is an easy target to miss */}
          {[{ href: '#top', label: 'Home', id: 'home' }, ...LINKS].map((l) => (
            <a key={l.id} href={l.href} onClick={go} aria-current={(current || 'home') === l.id ? 'page' : undefined} className="moon-menu-link">
              {l.label}
            </a>
          ))}
        </nav>
      </dialog>
    </>
  )
}

// `show` fades it in slowly (home page: once the logo has docked). `current` is the page being shown on the other pages.
export default function Nav({ show, current }) {
  return (
    <header
      inert={show ? undefined : ''} // while hidden it can't be clicked or tabbed into
      className={`pointer-events-none fixed inset-x-0 top-0 z-[13] transition-opacity duration-[2200ms] ease-out ${show ? 'opacity-100' : 'opacity-0'}`}
    >
      {/* a fall of night behind the bar, so headings scrolling up pass under it instead of through the links */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[5.5rem] bg-gradient-to-b from-night from-35% via-night/85 via-60% to-transparent sm:h-[8.5rem] md:h-[10rem]" />

      <nav aria-label="Main" className="hidden md:block"><Strip current={current} /></nav>
      <MoonMenu current={current} />

      {/* phones keep the one action beside the logo: logo width plus a gap in from the right margin */}
      <div className="absolute right-[calc(clamp(16px,3vw,40px)+100px+14px)] top-[clamp(16px,3vw,40px)] flex h-[26px] items-center font-display text-[0.84rem] sm:right-[calc(clamp(16px,3vw,40px)+136px+2.25rem)] sm:h-[35px] md:hidden">
        <a
          href="#/contact"
          aria-current={current === 'contact' ? 'page' : undefined}
          className={`pointer-events-auto rounded-full border px-3 py-[5px] leading-none transition-colors duration-300 sm:px-5 sm:py-[9px] ${current === 'contact' ? 'border-regolith bg-regolith text-night' : 'border-regolith/45 text-moondust hover:border-regolith hover:bg-regolith hover:text-night'}`}
        >
          Get a <span className="hidden min-[400px]:inline">free </span>quote
        </a>
      </div>

      {current && <Logo />}
    </header>
  )
}
