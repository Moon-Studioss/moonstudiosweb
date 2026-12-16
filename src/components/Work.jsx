import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsap'
import { projects } from '../content'

const HOVER_MS = 800 // how long the pointer rests on a frame before it lifts
const SLIDE_PACE = 1.5 // page scrolled per pixel the projects slide sideways: higher is slower
const DESKTOP = 1440 // every site is drawn as on a 1440 x 810 desktop screen, then scaled to its frame (--s)

// the frame's title bar: three dots, then for a live site its address and a Preview button that opens it in a new tab
function TitleBar({ p, live }) {
  return (
    <div className="flex items-center gap-2 border-b border-mare/40 px-4 py-2">
      <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full bg-mare/70" />
      <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full bg-mare/70" />
      <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full bg-mare/70" />
      {live && <span aria-hidden="true" className="ml-3 truncate font-display text-xs text-moondust/50">{new URL(p.href).host}</span>}
      {live && (
        <a
          href={p.href}
          target="_blank"
          rel="noreferrer"
          aria-label={`Preview ${p.name} (opens in a new tab)`}
          className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full border border-regolith/45 px-3 py-1 font-display text-xs text-moondust transition-colors duration-300 hover:border-regolith hover:bg-regolith hover:text-night"
        >
          Preview
          <svg aria-hidden="true" viewBox="0 0 12 12" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M3.5 8.5l5-5M4.5 3.5h4v4" /></svg>
        </a>
      )}
    </div>
  )
}

// The site itself, loaded live: whatever is online today is what shows. A still one only shows its landing view;
// the lifted one can be scrolled and clicked. White behind it, as in a browser, for sites that set no background.
function LiveSite({ p, still }) {
  const quiet = still ? { loading: 'lazy', tabIndex: -1, 'aria-hidden': true, inert: '' } : {}
  return (
    <>
      <span aria-hidden="true" className="absolute inset-0 grid animate-pulse place-items-center font-display text-xs text-moondust/40">Loading the live site…</span>
      <iframe
        {...quiet}
        src={p.href}
        title={`${p.name}, live`}
        className={`absolute left-0 top-0 origin-top-left bg-white opacity-0 transition-opacity duration-500 ${still ? 'pointer-events-none' : ''}`}
        style={{ width: DESKTOP, height: (DESKTOP * 9) / 16, transform: 'scale(var(--s))' }}
        onLoad={(e) => { e.currentTarget.style.opacity = 1; e.currentTarget.previousSibling.hidden = true }}
      />
    </>
  )
}

export default function Work() {
  const root = useRef(null)
  const track = useRef(null)
  // A frame the mouse rests on lifts off the page and comes to the middle of the screen, everything behind it blurs,
  // and the site in it can be scrolled and clicked. Moving off it, clicking the blur or pressing Esc puts it back.
  const [peek, setPeek] = useState(null) // the lifted project, where it sits, and the move from its frame (dx, dy, k)
  const timer = useRef()
  const lifted = useRef(null)
  const entered = useRef(false)

  // scale each still site to its frame's width (frames resize with the screen)
  useEffect(() => {
    const ro = new ResizeObserver((entries) => entries.forEach((e) => e.target.style.setProperty('--s', e.contentRect.width / DESKTOP)))
    root.current.querySelectorAll('.shot').forEach((el) => ro.observe(el))
    return () => ro.disconnect()
  }, [])

  const lift = (p, frame) => {
    const from = frame.getBoundingClientRect()
    const bar = from.height - ((from.width - 2) * 9) / 16 // the title bar and borders, which keep their height
    const width = Math.min(DESKTOP, innerWidth * 0.9, ((innerHeight * 0.9 - bar) * 16) / 9)
    const left = (innerWidth - width) / 2
    const top = (innerHeight - ((width - 2) * 9) / 16 - bar) / 2
    entered.current = false
    setPeek({ p, left, top, width, dx: from.left - left, dy: from.top - top, k: from.width / width })
  }

  // the wait restarts on every wheel turn, so a frame scrolling past under a still pointer doesn't lift
  const rest = (p) => (e) => {
    clearTimeout(timer.current)
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const frame = e.currentTarget
    timer.current = setTimeout(() => frame.matches(':hover') && lift(p, frame), HOVER_MS)
  }
  const away = () => clearTimeout(timer.current)

  // putting it back plays the lift backwards, then removes it
  const drop = () => {
    const el = lifted.current
    if (!el || el.dataset.out) return
    el.dataset.out = 'true'
    const anims = [...el.children].flatMap((c) => c.getAnimations()) // the blur's and the window's own, not the site loader's
    anims.forEach((a) => { a.playbackRate = -1.6; a.play() })
    Promise.allSettled(anims.map((a) => a.finished)).then(() => setPeek(null))
  }

  useEffect(() => {
    if (!peek) return
    const onKey = (e) => e.key === 'Escape' && drop()
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [peek])

  // wide screens with two or more projects: pin the section and slide the projects sideways as you scroll down.
  // Phones, reduced motion, or a single project get a plain vertical list.
  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
      const panels = gsap.utils.toArray('.work-panel')
      if (panels.length < 2) return
      root.current.classList.add('work--h')
      const distance = () => track.current.scrollWidth - document.documentElement.clientWidth
      const slide = gsap.to(track.current, {
        x: () => -distance(), ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: () => `+=${distance() * SLIDE_PACE}`, pin: true, scrub: 0.5, invalidateOnRefresh: true },
      })
      // the name drifts against the slide, so it reads as a layer further back. It ends flush with the frame's left edge,
      // never past it: the panel crops the name, and a drift past the edge cut off its first letter
      panels.forEach((p) => {
        gsap.fromTo(p.querySelector('.project-name'), { xPercent: 10 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: slide, start: 'left right', end: 'right left', scrub: true } })
      })
      // the pin adds scroll distance to everything below it, so recalculate in page order: if this section
      // is (re)built after the ones below it (hot reload, resize), their triggers would otherwise fire too early
      ScrollTrigger.sort()
      ScrollTrigger.refresh()
      return () => root.current?.classList.remove('work--h')
    })
    return () => mm.revert()
  }, { scope: root })

  return (
    <section id="work" ref={root} className="work-section relative z-10">
      <h2 className="statement px-5 text-[clamp(2.4rem,5.5vw,5rem)] md:px-[8vw]">Recent work</h2>
      <div ref={track} className="work-track mt-[10vh] md:mt-[20vh] flex flex-col gap-[14vh] px-5 md:gap-[8vw] md:px-[8vw]">
        {projects.map((p) => {
          const live = p.href !== '#'
          const hover = live ? { onMouseEnter: rest(p), onWheel: rest(p), onMouseLeave: away } : {}
          return (
            <article key={p.name} className="work-panel relative shrink-0 md:max-w-[1100px]">
              {/* the project's name, rising from behind its frame; cropped to the panel so long names don't run into the next one */}
              <div className="pointer-events-none absolute inset-x-0 -top-[clamp(2.6rem,5.4vw,5.6rem)] overflow-hidden">
                <h3 className="project-name text-[clamp(2.2rem,11vw,3.2rem)] md:text-[clamp(3.2rem,7.5vw,8rem)]">{p.name}</h3>
              </div>
              <div className="relative overflow-hidden rounded-xl border border-mare/50 bg-[#0e1220]" {...hover}>
                <TitleBar p={p} live={live} />
                <div className="shot relative aspect-video overflow-hidden">
                  {live && <LiveSite p={p} still />}
                  {/* a tap on the frame opens the site too (a touch and mouse shortcut; keyboards and screen readers use Preview) */}
                  {live && <a href={p.href} target="_blank" rel="noreferrer" tabIndex={-1} aria-hidden="true" className="absolute inset-0" />}
                </div>
              </div>
            </article>
          )
        })}
      </div>
      {peek && createPortal(
        // data-lenis-prevent: the wheel here scrolls the site, not the page (index.css holds the page still while .peek exists)
        <div ref={lifted} className="peek" data-lenis-prevent>
          <div className="peek-veil" onClick={drop} />
          {/* no rounded clip around the site: Chrome drops clicks and scrolls to a framed site whose corners are clipped round */}
          <div
            className="peek-window rounded-t-xl border border-mare/50 bg-[#0e1220]"
            style={{ left: peek.left, top: peek.top, width: peek.width, '--dx': `${peek.dx}px`, '--dy': `${peek.dy}px`, '--k': peek.k }}
            onMouseEnter={() => { entered.current = true }}
            onMouseLeave={() => entered.current && drop()} // it can land away from the pointer, so only leaving it after being on it counts
          >
            <TitleBar p={peek.p} live />
            <div className="relative aspect-video overflow-hidden" style={{ '--s': (peek.width - 2) / DESKTOP }}>
              <LiveSite p={peek.p} />
            </div>
          </div>
        </div>,
        document.body,
      )}
    </section>
  )
}
