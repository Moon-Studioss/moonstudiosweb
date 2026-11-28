import { useEffect, useRef } from 'react'
import { moon } from '../moon/state'

// Fixed full-screen moon layer. Hero.jsx renders it inside the logo's stacking layer: above the page content
// (so the logo's moon is never covered) and in front of the lettering. Shows a flat poster of the moon straight away,
// then hands over to the 3D scene once three.js and the textures have loaded.
export default function MoonStage({ reduced }) {
  const canvasRef = useRef(null)
  const posterRef = useRef(null)

  useEffect(() => {
    let off = false
    let stop
    let raf = 0
    const track = () => {
      const p = posterRef.current
      if (p) {
        p.style.width = p.style.height = `${moon.r * 2}px`
        p.style.transform = `translate3d(${moon.x - moon.r}px, ${moon.y - moon.r}px, 0)`
        p.style.opacity = moon.ready ? 0 : moon.r > 0.5 ? 1 : 0
      }
      if (!moon.ready) raf = requestAnimationFrame(track)
    }
    track()
    import('../moon/scene.js').then(({ startScene }) => {
      if (!off) stop = startScene(canvasRef.current, moon, { reduced })
    })
    return () => {
      off = true
      cancelAnimationFrame(raf)
      stop?.()
    }
  }, [reduced])

  return (
    <div aria-hidden="true" className="stage-in pointer-events-none fixed inset-0 z-[4]">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <img
        ref={posterRef}
        src="/moon/moon_poster.png"
        alt=""
        className="absolute left-0 top-0 max-w-none opacity-0 transition-opacity duration-700"
      />
    </div>
  )
}
