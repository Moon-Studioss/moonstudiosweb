import { useEffect, useRef } from 'react'

// Twinkling stars behind the page. Nearer (bigger) stars drift faster as you scroll.
export default function Stars({ reduced }) {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    let W = 0
    let H = 0
    let stars = []
    let raf = 0

    const draw = (now) => {
      ctx.clearRect(0, 0, W, H)
      ctx.fillStyle = '#e0e3ed'
      for (const s of stars) {
        const y = H * (1 - ((s.y + (window.scrollY * s.z * 0.22) / H) % 1))
        const twinkle = reduced ? 1 : 0.7 + 0.3 * Math.sin((now / 1000) * (0.5 + s.p) + s.p * 40)
        ctx.globalAlpha = twinkle * (0.3 + 0.7 * s.z)
        ctx.beginPath()
        ctx.arc(s.x * W, y, 0.5 + 0.9 * s.z, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    const loop = (now) => { draw(now); raf = requestAnimationFrame(loop) }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      W = canvas.clientWidth
      H = canvas.clientHeight
      canvas.width = W * dpr
      canvas.height = H * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = Math.round(Math.min(340, Math.max(140, (W * H) / 6000)))
      stars = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), z: Math.random(), p: Math.random() }))
      draw(performance.now())
    }
    resize()
    window.addEventListener('resize', resize)
    // reduced motion: no twinkle, redraw only when scrolling moves them
    const onScroll = () => draw(performance.now())
    if (reduced) window.addEventListener('scroll', onScroll, { passive: true })
    else raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('scroll', onScroll)
    }
  }, [reduced])

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 h-full w-full" />
}
