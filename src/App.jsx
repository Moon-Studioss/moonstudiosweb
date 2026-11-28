import { useEffect, useState } from 'react'
import Lenis from 'lenis'
import { gsap, ScrollTrigger, useGSAP } from './lib/gsap'
import { moon } from './moon/state'
import Stars from './components/Stars'
import Hero from './components/Hero'
import Services from './components/Services'
import Work from './components/Work'
import Process from './components/Process'
import Studio from './components/Studio'
import Contact from './components/Contact'
import Nav from './components/Nav'
import Footer from './components/Footer'

// two small pages besides home, no router: #/studio and #/contact. Any other hash is the home page.
const PAGES = { studio: Studio, contact: Contact }
const pageFromHash = () => { const p = location.hash.slice(2); return location.hash.startsWith('#/') && PAGES[p] ? p : 'home' }

const reducedQuery = '(prefers-reduced-motion: reduce)'

// How the wheel feels. wheel: 1 is the browser default, lower is slower. lerp: lower is smoother and floatier.
const SCROLL = { wheel: 0.35, lerp: 0.07 }

export default function App() {
  const [reduced] = useState(() => window.matchMedia(reducedQuery).matches)
  const [page, setPage] = useState(pageFromHash)
  const [navShown, setNavShown] = useState(false)

  useEffect(() => {
    // a page change starts at the top; a section link (#work from the Studio page) lands on that section once home has rendered
    const onHash = () => {
      setPage(pageFromHash())
      const section = !location.hash.startsWith('#/') && location.hash.length > 1 && location.hash
      requestAnimationFrame(() => { const el = section && document.querySelector(section); el ? el.scrollIntoView() : window.scrollTo(0, 0) })
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // slower, eased mouse-wheel scrolling. Every animation here is tied to scroll distance, so this slows them all down.
  // Touch screens keep their native scrolling, and visitors who ask for reduced motion get the browser's own.
  useEffect(() => {
    if (reduced) return
    const lenis = new Lenis({ wheelMultiplier: SCROLL.wheel, lerp: SCROLL.lerp })
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (time) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    // in-page links glide; #/contact is a page change and is left to the browser
    const glide = (e) => {
      const a = e.target.closest('a[href^="#"]')
      const target = a && a.hash.length > 1 && !a.hash.startsWith('#/') && document.querySelector(a.hash)
      if (!target) return
      e.preventDefault()
      lenis.scrollTo(a.hash === '#top' ? 0 : target, { duration: 2 })
    }
    document.addEventListener('click', glide)
    return () => {
      document.removeEventListener('click', glide)
      gsap.ticker.remove(tick)
      lenis.destroy()
    }
  }, [reduced])

  // one lunar cycle across the page: full at the top, new in the middle, full again at the end
  useGSAP(() => {
    if (page !== 'home') return
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.to(moon, {
        sunTarget: -Math.PI * 2,
        ease: 'none',
        scrollTrigger: { trigger: document.getElementById('services'), start: 'top 90%', endTrigger: document.querySelector('footer'), end: 'top bottom', scrub: true },
      })
    })
    return () => mm.revert()
  }, [page])

  // the nav fades in once the logo has docked in the corner
  useGSAP(() => {
    if (page !== 'home') return
    setNavShown(false)
    ScrollTrigger.create({ trigger: document.getElementById('top'), start: 'bottom bottom', onEnter: () => setNavShown(true), onLeaveBack: () => setNavShown(false), onRefresh: (self) => setNavShown(self.progress >= 1) })
  }, [page])

  const Page = PAGES[page]
  if (Page) {
    return (
      <>
        <Stars reduced={reduced} />
        <Nav show current={page} />
        <main><Page /></main>
        <Footer />
      </>
    )
  }

  return (
    <>
      <Stars reduced={reduced} />
      <Nav show={navShown} />
      <main>
        <Hero reduced={reduced} />
        <Services />
        <Work />
        <Process />
      </main>
      <Footer />
    </>
  )
}
