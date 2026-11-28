// One shared object: Hero.jsx writes it every frame, the 3D scene (or the flat poster) reads it.
// x, y, r are in CSS pixels from the viewport's top-left. sun is the light's angle around the moon:
// 0 = full, ±π/2 = half lit, π = new.
export const moon = {
  x: 0,
  y: 0,
  r: 0,
  sun: 0,
  sunTarget: 0,
  spin: 0, // turn about the moon's own axis, in radians
  shade: 0, // 0..1: dark fade around the rim, so lettering the moon overlaps fades into it
  ready: false, // true once the 3D moon is drawing, so the flat poster can fade out
  dirty: true, // reduced-motion mode only redraws when this is set
}

// Scroll progress that decides where the moon is. GSAP tweens these; Hero.jsx turns them into a position.
// rise: 0 = half below the screen, 1 = sitting in the logo's O.  spin: one full turn while it rests in the O.
export const rig = { rise: 0, spin: 0 }
