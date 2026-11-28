import { useRef } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsap'
import { projects } from '../content'

// The screenshot scrolls like a person flicking down the page: a fast scroll that coasts to a stop, a short look,
// another flick... then one quick swipe back to the top, and again. Lengths and pauses vary so it doesn't feel mechanical.
const FLICKS = [1, 0.7, 1.15, 0.8, 1.05, 0.9, 1.2, 0.75] // how far each flick goes, in frame heights
const LOOKS = [0.55, 0.85, 0.5, 0.75, 0.65] // pauses between flicks, in seconds
const FLICK_TIME = 0.45
const FLICK_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)' // a quick start that coasts to a stop, like a trackpad fling

function flickScroll(img) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const travel = (img.naturalHeight / img.naturalWidth) * (16 / 9) - 1 // page below the first view, in frame heights (the frame is 16:9)
  if (travel <= 0) return
  // positions are shares of the full travel (100cqh is the frame's height), so a resized frame needs no recalculation
  const frames = []
  let t = 0
  let p = 0
  const key = (share, easing = 'linear') => frames.push({ t, transform: `translateY(calc((100cqh - 100%) * ${share.toFixed(4)}))`, easing })
  key(0)
  t += 1.2 // a moment on the first view
  for (let i = 0; p < travel; i++) {
    key(p / travel, FLICK_EASE)
    t += FLICK_TIME
    p = Math.min(travel, p + FLICKS[i % FLICKS.length])
    key(p / travel)
    t += p < travel ? LOOKS[i % LOOKS.length] : 1.6 // a longer rest at the footer
  }
  key(1, 'cubic-bezier(0.65, 0, 0.35, 1)')
  t += 1.1 // the swipe back to the top
  key(0)
  img.animate(frames.map(({ t: at, ...k }) => ({ ...k, offset: at / t })), { duration: t * 1000, iterations: Infinity })
}

// hovering a project holds its screenshot still, so it can be looked at
const hold = (e, still) => e.currentTarget.querySelector('.page-scroll')?.getAnimations().forEach((a) => (still ? a.pause() : a.play()))

export default function Work() {
  const root = useRef(null)
  const track = useRef(null)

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
        scrollTrigger: { trigger: root.current, start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 0.5, invalidateOnRefresh: true },
      })
      // the name drifts against the slide, so it reads as a layer further back
      panels.forEach((p) => {
        gsap.fromTo(p.querySelector('.project-name'), { xPercent: 10 }, { xPercent: -10, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: slide, start: 'left right', end: 'right left', scrub: true } })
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
          // with a live site, the screenshot opens it too (a mouse shortcut; keyboards and screen readers use the Preview button)
          const Shot = live ? 'a' : 'div'
          const shotLink = live ? { href: p.href, target: '_blank', rel: 'noreferrer', tabIndex: -1, 'aria-hidden': true } : {}
          return (
            <article key={p.name} className="work-panel relative shrink-0 md:max-w-[1100px]" onMouseEnter={(e) => hold(e, true)} onMouseLeave={(e) => hold(e, false)}>
              {/* the project's name, rising from behind its screenshot; cropped to the panel so long names don't run into the next one */}
              <div className="pointer-events-none absolute inset-x-0 -top-[clamp(2.6rem,5.4vw,5.6rem)] overflow-hidden">
                <h3 className="project-name text-[clamp(2.2rem,11vw,3.2rem)] md:text-[clamp(3.2rem,7.5vw,8rem)]">{p.name}</h3>
              </div>
              <div className="relative overflow-hidden rounded-xl border border-mare/50 bg-[#0e1220]">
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
                {/* a full-page screenshot that scrolls itself inside the frame (flickScroll above) */}
                <Shot {...shotLink} className="relative block aspect-video overflow-hidden [container-type:size]">
                  <img
                    src={p.image}
                    alt={`${p.name} website`}
                    loading="lazy"
                    className="page-scroll block w-full"
                    onLoad={(e) => flickScroll(e.currentTarget)}
                    onError={(e) => { e.currentTarget.style.display = 'none' }}
                  />
                </Shot>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
