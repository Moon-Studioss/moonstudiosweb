import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/gsap'
import { steps } from '../content'

export default function Process() {
  const root = useRef(null)

  // the orbit line draws itself and each moon brightens as the line reaches it
  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add({
      pinned: '(min-width: 1024px) and (min-height: 720px) and (prefers-reduced-motion: no-preference)',
      flowing: '(max-width: 1023px), (max-height: 719px)',
    }, (ctx) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      // big screens: hold the section still while the moons light up one by one over about one and a half screens of scrolling;
      // small ones can't hold it (it is taller than the screen), so the same sequence plays over a longer stretch of the page
      const trigger = ctx.conditions.pinned
        ? { trigger: root.current, start: 'top top', end: '+=150%', pin: true, scrub: 0.8 }
        : { trigger: '.orbit', start: 'top 85%', end: 'top -10%', scrub: 0.8 }
      const tl = gsap.timeline({ scrollTrigger: trigger })
      tl.fromTo('.orbit-line', { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: 1 }, 0)
      gsap.utils.toArray('.step-moon').forEach((m, i) => {
        tl.fromTo(m, { opacity: 0.25, scale: 0.86 }, { opacity: 1, scale: 1, ease: 'power2.out', duration: 0.2 }, i * 0.27)
      })
    })
    return () => mm.revert()
  }, { scope: root })

  return (
    <>
      <section id="process" ref={root} className="relative z-10 px-5 pt-[14vh] md:px-[8vw]">
        <h2 className="statement max-w-[16ch] text-[clamp(2.4rem,5.5vw,5rem)]">From first call to launch, in four steps.</h2>
        <ol className="orbit relative mt-20 grid max-w-6xl gap-14 sm:grid-cols-2 lg:grid-cols-4">
          <span aria-hidden="true" className="orbit-line absolute left-0 top-[44px] hidden h-px w-[calc(75%+42px)] origin-left bg-regolith shadow-[0_0_6px_1px_rgb(201_185_143/0.8),0_0_18px_3px_rgb(201_185_143/0.35)] lg:block" />
          {steps.map((s) => (
            <li key={s.title} className="relative">
              {/* rendered from NASA's moon map: new, waxing crescent, first quarter, full */}
              <img src={`/moon/phase-${s.moon}.png`} alt="" width="88" height="88" loading="lazy" className="step-moon h-[88px] w-[88px]" />
              <h3 className="mt-6 font-brand text-3xl font-semibold tracking-[-0.02em]">{s.title}</h3>
              <p className="mt-2 max-w-[26ch] text-[1.1rem] leading-relaxed text-moondust/80">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>
      {/* the moon's surface rising again at the end of the section, an echo of the opening */}
      <img
        src="/moon/horizon.jpg"
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="relative z-10 mt-[10vh] block w-full opacity-60 [mask-image:linear-gradient(to_bottom,transparent,black_45%,black_70%,transparent)]"
      />
    </>
  )
}
