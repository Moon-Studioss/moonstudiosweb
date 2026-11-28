import { useRef } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsap'
import { moon, rig } from '../moon/state'
import MoonStage from './MoonStage'
import { CORNER, STRIP_H, STRIP_MIN } from './Nav'

const WEIGHT = 300
const FONT = `${WEIGHT} 100px "Jost Variable"`
const CAP_HEIGHT = 0.7 // Jost's capital height in em
const LETTERS = ['M', 'O', 'O', 'N']
const MOON_O = 2 // index of the O the moon replaces

// Where the ink of an "O" sits relative to its pen origin and baseline, in em, so the moon can cover it exactly.
function measureGlyph() {
  const ctx = document.createElement('canvas').getContext('2d')
  ctx.font = FONT
  const m = ctx.measureText('O')
  const w = m.actualBoundingBoxRight + m.actualBoundingBoxLeft
  const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
  return {
    cx: (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2 / 100,
    cy: -(m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 / 100,
    outer: Math.min(w, h) / 2 / 100,
  }
}

// layout position of el inside root, ignoring transforms
function offsetIn(el, root) {
  let x = 0
  let y = 0
  for (; el && el !== root; el = el.offsetParent) { x += el.offsetLeft; y += el.offsetTop }
  return { x, y }
}

const smooth = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u) }

export default function Hero({ reduced }) {
  const hero = useRef(null)
  const layer = useRef(null)
  const title = useRef(null)
  const horizon = useRef(null)
  const word = useRef(null)
  const oRef = useRef(null)
  const baseRef = useRef(null)
  const studios = useRef(null)
  const plate = useRef(null)
  const brand = useRef(null)

  useGSAP((_, contextSafe) => {
    let glyph = null
    let geo = null // untransformed layout of the logo, measured once per resize

    // scale the word so it spans the screen edge to edge, and trim its box to the capitals
    const fit = () => {
      const el = word.current
      el.style.fontSize = '100px'
      const fs = (100 * document.documentElement.clientWidth * 0.92) / el.offsetWidth // offsetWidth: ignores the docked scale
      title.current.style.fontSize = `${fs}px`
      el.style.fontSize = ''
      el.style.marginTop = '0px'
      el.style.marginTop = `${-(baseRef.current.offsetTop - fs * CAP_HEIGHT - fs * 0.04)}px`
      el.parentElement.style.height = `${fs * CAP_HEIGHT + fs * 0.056}px`
    }

    // movie-title opening: a giant moon whose centre is well below the bottom edge, so only a shallow cap shows
    // (about a third of the screen tall), with MOON set low so its feet tuck behind the rim (studios is fully behind it)
    const place = () => {
      const w = document.documentElement.clientWidth
      const h = window.innerHeight
      const fs = parseFloat(title.current.style.fontSize)
      const cap = fs * CAP_HEIGHT
      const r = w * (w < 640 ? 0.5 : 0.35)
      const shown = Math.min(h * 0.36, r, h - cap * 0.78 - h * 0.08) // height of the visible cap; less on short screens so MOON stays whole
      title.current.style.marginTop = '0px'
      const base = offsetIn(baseRef.current, title.current).y
      title.current.style.marginTop = `${Math.max(h - shown + cap * 0.22 - base, 16)}px` // baseline sits a little below the rim
      return { r, shown }
    }

    const measure = (rise) => {
      const fs = parseFloat(title.current.style.fontSize)
      const t = offsetIn(horizon.current, layer.current)
      const o = offsetIn(oRef.current, layer.current)
      const b = offsetIn(baseRef.current, layer.current)
      const st = offsetIn(studios.current, layer.current)
      geo = {
        left: t.x, top: t.y, width: horizon.current.offsetWidth,
        oX: o.x + glyph.cx * fs, oY: b.y + glyph.cy * fs, oR: glyph.outer * fs,
        wordW: word.current.offsetWidth,
        sX: st.x + studios.current.offsetWidth / 2, sY: st.y, // studios' top-centre
        rise,
        studiosFs: parseFloat(getComputedStyle(studios.current).fontSize),
      }
    }

    // the small logo in the top-right corner: MOON about 136px wide (100px on phones), studios readable underneath.
    // MOON and studios move as two pieces, but studios' numbers are worked out as if it rode along with
    // MOON's transform, then grows about its own top-centre so it stays readable at logo size.
    const dock = () => {
      if (!geo) return { x: 0, y: 0, scale: 1, sx: 0, sy: 0, sScale: 1 }
      const w = document.documentElement.clientWidth
      const small = w < 640
      const m = Math.min(40, Math.max(16, w * 0.03))
      const scale = (small ? 100 : 136) / geo.wordW
      const x = w - m - (geo.left + geo.width)
      const y = m - geo.top + (w >= STRIP_MIN ? STRIP_H : 0) // sits under the mission strip on wide screens
      const ox = geo.left + geo.width // MOON's transform origin: its top-right corner
      const oy = geo.top
      return {
        x, y, scale,
        sx: ox + x + scale * (geo.sX - ox) - geo.sX,
        sy: oy + y + scale * (geo.sY - oy) - geo.sY,
        sScale: (small ? 8 : 9.5) / geo.studiosFs,
      }
    }

    // centre below the bottom edge, so only the cap measured in place() shows
    const risePosition = () => ({ x: document.documentElement.clientWidth / 2, y: window.innerHeight + geo.rise.r - geo.rise.shown, r: geo.rise.r })

    // every frame: put the moon where the scroll says, and fade the O ring out while the moon covers it
    const sync = () => {
      if (!geo) return
      const tx = gsap.getProperty(horizon.current, 'x')
      const ty = gsap.getProperty(horizon.current, 'y')
      const s = gsap.getProperty(horizon.current, 'scaleX')
      const ox = geo.left + geo.width // transform origin: the logo's top-right corner
      const oy = geo.top
      const a = { x: ox + tx + s * (geo.oX - ox), y: oy + ty + s * (geo.oY - oy), r: geo.oR * s }
      const p = risePosition()
      const t = rig.rise
      // rises mostly upward first, then drifts sideways into the O
      const x = p.x + (a.x - p.x) * t * t
      const y = p.y + (a.y - p.y) * (1 - (1 - t) * (1 - t))
      const r = p.r + (a.r - p.r) * t
      const spin = rig.spin * Math.PI * 2
      const shade = 1 - smooth(0.55, 0.95, t) // only while the moon overlaps the lettering
      if (x !== moon.x || y !== moon.y || r !== moon.r || spin !== moon.spin || shade !== moon.shade) {
        Object.assign(moon, { x, y, r, spin, shade, dirty: true })
      }
      oRef.current.style.opacity = 1 - smooth(0.7, 1, t)
    }
    gsap.ticker.add(sync)

    const relayout = contextSafe(() => { fit(); measure(place()); ScrollTrigger.sort(); ScrollTrigger.refresh() })
    const start = contextSafe(async () => {
      await Promise.all([document.fonts.load(FONT), document.fonts.load('500 16px "Bricolage Grotesque Variable"')]) // measure with the real fonts
      glyph = measureGlyph()
      relayout()
    })
    start()
    window.addEventListener('resize', relayout)

    gsap.set(horizon.current, { transformOrigin: '100% 0%' })
    gsap.set(studios.current, { transformOrigin: '50% 0%' })

    const mm = gsap.matchMedia()
    // the callback only runs if a condition matches, so motion and reduce together cover every visitor
    mm.add({ motion: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)' }, (ctx) => {
      if (ctx.conditions.reduce) {
        // no scrubbing: the moon already sits in the O, and the logo jumps to the corner once the hero is passed
        gsap.set(rig, { rise: 1 })
        const apply = (docked) => {
          const d = dock()
          gsap.set(horizon.current, docked ? { x: d.x, y: d.y, scale: d.scale } : { x: 0, y: 0, scale: 1 })
          gsap.set(studios.current, docked ? { x: d.sx, y: d.sy, scale: d.sScale } : { x: 0, y: 0, scale: 1 })
          gsap.set(plate.current, { opacity: docked ? 1 : 0 })
          gsap.set(brand.current, { opacity: docked ? 1 : 0 })
          gsap.set(layer.current, { opacity: docked ? 0 : 1 })
        }
        ScrollTrigger.create({
          trigger: hero.current, start: 'top top', end: '40% top',
          onLeave: () => apply(true), onEnterBack: () => apply(false), onRefresh: (self) => apply(self.progress >= 1),
        })
        return
      }

      // the moon rises into the O, rests there spinning one full turn, then the whole logo glides to the top-right corner
      gsap.timeline({ scrollTrigger: { trigger: hero.current, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true } })
        .fromTo(rig, { rise: 0 }, { rise: 1, ease: 'power1.inOut', duration: 0.35 }, 0)
        .fromTo(rig, { spin: 0 }, { spin: 1, ease: 'power1.inOut', duration: 0.35 }, 0.35)
        .fromTo(horizon.current, { x: 0, y: 0, scale: 1 }, { x: () => dock().x, y: () => dock().y, scale: () => dock().scale, ease: 'power3.inOut', duration: 0.3 }, 0.7)
        .fromTo(studios.current, { x: 0, y: 0, scale: 1 }, { x: () => dock().sx, y: () => dock().sy, scale: () => dock().sScale, ease: 'power3.inOut', duration: 0.3 }, 0.7)
        .fromTo(plate.current, { opacity: 0 }, { opacity: 1, ease: 'none', duration: 0.18 }, 0.82)

      // once docked, the photo-moon lettering cross-fades into the flat brand logo the other pages use; scrolling back reverses it
      // ponytail: the 3D moon keeps rendering while hidden; pause the scene here if it ever shows up in a profile
      const swap = (on, instant) => {
        const t = { duration: instant ? 0 : 0.6, delay: instant || !on ? 0 : 0.4, ease: 'power1.inOut', overwrite: true } // the delay lets the scrub settle first
        gsap.to(brand.current, { ...t, opacity: on ? 1 : 0 })
        gsap.to(layer.current, { ...t, opacity: on ? 0 : 1 })
      }
      ScrollTrigger.create({
        trigger: hero.current, start: 'bottom bottom', end: 'max',
        onEnter: () => swap(true), onLeaveBack: () => swap(false), onRefresh: (self) => swap(self.scroll() >= self.start, true),
      })
    })

    return () => {
      gsap.ticker.remove(sync)
      window.removeEventListener('resize', relayout)
      mm.revert()
    }
  }, { scope: hero })

  return (
    // the section is only scroll distance; the logo itself is fixed so it can stay in the corner for the rest of the page
    <section ref={hero} id="top" className="hero-space relative">
      <div ref={plate} aria-hidden="true" className="logo-plate pointer-events-none fixed right-0 top-0 z-[12] opacity-0" />
      <img ref={brand} src="/brand-logo.svg" alt="" aria-hidden="true" className={`pointer-events-none fixed z-[21] opacity-0 ${CORNER}`} />
      {/* the moon layer sits in front of the lettering, like a planet in front of a film title */}
      <div ref={layer} className="pointer-events-none fixed inset-0 z-20 grid content-start justify-items-center px-[4vw]">
        <MoonStage reduced={reduced} />
        <a href="#top" aria-label="Moon Studios, back to top" className="logo-link">
          <h1 ref={title} aria-label="Moon Studios" className="hero-title">
            <div ref={horizon} className="horizon pointer-events-auto" aria-hidden="true">
              <span ref={word} className="hero-word">
                {LETTERS.map((ch, i) => (
                  <span key={i} ref={i === MOON_O ? oRef : null} className="ltr">
                    <span className="rise" style={{ '--i': i }}>{ch}</span>
                    {i === MOON_O && <i ref={baseRef} className="baseline" />}
                  </span>
                ))}
              </span>
            </div>
            <span ref={studios} className="hero-studios" aria-hidden="true">studios</span>
          </h1>
        </a>
      </div>
    </section>
  )
}
