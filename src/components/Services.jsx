import { useEffect, useRef } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsap'
import { services } from '../content'

const STATEMENT = 'We build websites for businesses that want to be found.'

// sun angle across the stage: mostly day, then the terminator down the middle, then mostly night
const DEG = Math.PI / 180
const SUN = { day: 52 * DEG, mid: 90 * DEG, night: 128 * DEG }
const SIDES = {
  day: { label: 'Day side', kicker: 'text-regolith md:group-data-[lit]:font-semibold md:group-data-[lit]:text-[#1a140a]', ink: 'text-moondust md:group-data-[lit]:text-[#0d0b07]', dash: 'text-regolith md:group-data-[lit]:text-[#0d0b07]/50', place: 'md:left-[62%] md:w-[min(27rem,31vw)]' },
  night: { label: 'Night side', kicker: 'text-earthshine', ink: 'text-moondust', dash: 'text-regolith', place: 'md:left-[8vw] md:w-[min(28rem,34vw)]' },
}

export default function Services() {
  const root = useRef(null)
  const stage = useRef(null)
  const canvas = useRef(null)
  // the light, shared by the scroll timeline and the 3D scene (which may load after the timeline is set up)
  const light = useRef({ sun: SUN.day, set: null })

  useEffect(() => {
    let off = false
    let scene
    import('../moon/terminator.js').then(({ startTerminator }) => {
      if (off) return
      scene = startTerminator(canvas.current, { onReady: () => stage.current?.setAttribute('data-lit', '') })
      if (!scene) return
      light.current.set = scene.setSun
      scene.setSun(light.current.sun)
    })
    return () => {
      off = true
      light.current.set = null
      scene?.dispose()
    }
  }, [])

  useGSAP(() => {
    const L = light.current
    const shine = () => L.set?.(L.sun)
    const span = { trigger: '.term-space', start: 'top top', end: 'bottom bottom' } // while the stage is stuck to the screen
    const mm = gsap.matchMedia()

    mm.add({ wide: '(min-width: 768px)', motion: '(prefers-reduced-motion: no-preference)' }, (ctx) => {
      const { wide, motion } = ctx.conditions
      if (motion) {
        // moonlight passing over the sentence: each word brightens in turn as you scroll
        gsap.fromTo('.lit-word', { opacity: 0.16 }, {
          opacity: 1, stagger: 0.12, ease: 'none',
          scrollTrigger: { trigger: '.statement', start: 'top 85%', end: 'bottom 45%', scrub: true },
        })
        // night creeps across the surface. Wide screens hold both services around the middle (one on each side);
        // phones show one at a time in the same spot below the moon.
        const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { ...span, scrub: 0.8 } })
        tl.fromTo(L, { sun: SUN.day }, { sun: SUN.night, duration: 1, onUpdate: shine }, 0)
        tl.fromTo('.term-night', { opacity: 0 }, { opacity: 1, duration: 0.12 }, wide ? 0.4 : 0.55)
        tl.fromTo('.term-day', { opacity: 1 }, { opacity: 0, duration: 0.12 }, wide ? 0.62 : 0.43)
        return
      }
      // reduced motion, wide: one still frame, the line down the middle and both services showing
      if (wide) {
        L.sun = SUN.mid
        shine()
        return
      }
      // reduced motion, phone: day until halfway, then night. A switch, never a sweep.
      gsap.set('.term-night', { opacity: 0 })
      ScrollTrigger.create({
        ...span,
        onUpdate: (self) => {
          const night = self.progress >= 0.5
          L.sun = night ? SUN.night : SUN.day
          shine()
          gsap.set('.term-day', { opacity: night ? 0 : 1 })
          gsap.set('.term-night', { opacity: night ? 1 : 0 })
        },
      })
    })
    return () => mm.revert()
  }, { scope: root })

  return (
    <section id="services" ref={root} className="relative z-10 pb-[6vh]">
      <h2 className="statement max-w-[14ch] px-5 pt-[10vh] text-[clamp(2.8rem,7.6vw,7.5rem)] md:px-[8vw]">
        {STATEMENT.split(' ').map((w, i) => <span key={i} className="lit-word">{w} </span>)}
      </h2>

      {/* the stage stays on screen for an extra screen and a half of scrolling while the light moves */}
      <div className="term-space relative mt-[6vh] h-[250vh]">
        <div ref={stage} className="group sticky top-0 h-[100svh] overflow-hidden">
          <canvas
            ref={canvas}
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[54%] w-full [mask-image:linear-gradient(to_bottom,#000_70%,transparent)] md:h-full md:[mask-image:none]"
          />

          {services.map((s, i) => {
            const side = SIDES[s.side]
            return (
              <div
                key={s.title}
                className={`term-${s.side} absolute inset-x-5 top-[57%] md:inset-x-auto md:top-[49%] ${side.place} ${side.ink} transition-colors duration-700`}
              >
                <p className={`font-display text-xs font-medium uppercase tracking-[0.34em] transition-colors duration-700 ${side.kicker}`}>
                  {String(i + 1).padStart(2, '0')} — {side.label}
                </p>
                <h3 className="mt-3 font-brand text-[clamp(2.4rem,4.4vw,4.4rem)] font-semibold leading-[0.95] tracking-[-0.025em]">{s.title}</h3>
                <p className="mt-4 max-w-[24ch] text-[clamp(1.1rem,1.5vw,1.4rem)] italic leading-snug">{s.text}</p>
                <ul className="mt-4 space-y-1 text-[1.02rem] md:font-medium">
                  {s.points.map((p) => (
                    <li key={p}><span aria-hidden="true" className={side.dash}>— </span>{p}</li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
