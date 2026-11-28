import * as THREE from 'three'

const TINT = 0xf2dcae // warms NASA's grey-brown map toward the golden moon in the reference photo
const REGOLITH = new THREE.Color('#c9b98f')

const GLOW_FRAG = `
  uniform float uStrength; uniform vec3 uColor; varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;           // 0 at centre, 1 at plane edge; the moon's rim sits at 0.5
    float a = pow(smoothstep(1.0, 0.5, d), 3.4) * uStrength;
    gl_FragColor = vec4(uColor, a);
  }`
// a dark halo just outside the rim: whatever the moon overlaps fades into it instead of meeting a hard edge
const SHADE_FRAG = `
  uniform float uStrength; uniform vec3 uColor; varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;           // plane is 2.8 radii wide, so the rim sits at d = 0.714
    float a = pow(1.0 - smoothstep(0.714, 1.0, d), 1.5) * uStrength;
    gl_FragColor = vec4(uColor, a);
  }`
const GLOW_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`

export function startScene(canvas, moon, { reduced = false } = {}) {
  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  } catch {
    return () => {} // no WebGL: the flat poster stays in place
  }
  const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.5 : 2)
  renderer.setPixelRatio(dpr)
  renderer.setClearColor(0x000000, 0)

  const scene = new THREE.Scene()
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -2000, 2000) // deep enough for a sphere hundreds of pixels wide

  // glow behind the moon
  const glowMat = new THREE.ShaderMaterial({
    vertexShader: GLOW_VERT,
    fragmentShader: GLOW_FRAG,
    transparent: true,
    depthWrite: false,
    uniforms: { uStrength: { value: 0.3 }, uColor: { value: REGOLITH } },
  })
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMat)
  glow.position.z = -2
  scene.add(glow)

  const shadeMat = new THREE.ShaderMaterial({
    vertexShader: GLOW_VERT,
    fragmentShader: SHADE_FRAG,
    transparent: true,
    depthWrite: false,
    // the page's night colour as-is (linear tag stops three converting it, so it matches the sky exactly)
    uniforms: { uStrength: { value: 0 }, uColor: { value: new THREE.Color().setRGB(7 / 255, 9 / 255, 18 / 255, THREE.LinearSRGBColorSpace) } },
  })
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadeMat)
  shade.position.z = -3 // drawn before the glow, so the warm glow still shows on top
  scene.add(shade)

  // the moon
  const moonMat = new THREE.MeshStandardMaterial({ color: TINT, roughness: 1, metalness: 0, bumpScale: 1.6 })
  const pivot = new THREE.Group()
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), moonMat)
  sphere.rotation.y = -Math.PI / 2 // puts longitude 0 (the near side) facing the viewer
  pivot.add(sphere)
  pivot.visible = false
  scene.add(pivot)

  const sunLight = new THREE.DirectionalLight(0xfff1d6, 5.2)
  const earthshine = new THREE.AmbientLight(0x8fa3c7, 0.34)
  scene.add(sunLight, earthshine)

  // textures: the small map first so the moon appears fast, then the sharp one on large screens
  const loader = new THREE.TextureLoader()
  let disposed = false
  const load = (url, srgb = true) =>
    new Promise((resolve, reject) =>
      loader.load(url, (t) => {
        if (srgb) t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = renderer.capabilities.getMaxAnisotropy()
        resolve(t)
      }, undefined, reject),
    )
  load('/moon/moon_height.jpg', false).then((t) => { if (!disposed) { moonMat.bumpMap = t; moonMat.needsUpdate = true; moon.dirty = true } }).catch(() => {})
  load('/moon/moon_color_2k.jpg').then((t) => {
    if (disposed) return
    moonMat.map = t
    moonMat.needsUpdate = true
    pivot.visible = true
    moon.ready = true
    moon.dirty = true // reduced-motion mode only redraws on demand
    if (window.innerWidth >= 900) {
      load('/moon/moon_color_4k.jpg').then((hi) => {
        if (disposed) return
        moonMat.map.dispose()
        moonMat.map = hi
        moonMat.needsUpdate = true
        moon.dirty = true
      }).catch(() => {})
    }
  }).catch(() => {})

  // size
  let W = 1
  let H = 1
  const resize = () => {
    W = canvas.clientWidth // the canvas, not the window: a visible scrollbar makes them differ
    H = canvas.clientHeight
    renderer.setSize(W, H, false)
    Object.assign(cam, { left: -W / 2, right: W / 2, top: H / 2, bottom: -H / 2 })
    cam.updateProjectionMatrix()
    moon.dirty = true
  }
  resize()
  window.addEventListener('resize', resize)

  // cursor tilt (libration): the moon turns a few degrees toward the pointer
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
  const onPointer = (e) => {
    pointer.tx = (e.clientX / W) * 2 - 1
    pointer.ty = (e.clientY / H) * 2 - 1
    moon.dirty = true
  }
  if (!reduced) window.addEventListener('pointermove', onPointer, { passive: true })

  let last = performance.now()
  let raf = 0
  let drift = 0 // slow turn about its own axis, always on (one turn a minute)
  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const dt = Math.min((now - last) / 1000, 0.1)
    last = now
    if (reduced && !moon.dirty) return
    moon.dirty = false

    moon.sun = reduced ? moon.sunTarget : moon.sun + (moon.sunTarget - moon.sun) * (1 - Math.exp(-dt * 5))
    pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 4))
    pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 4))

    const r = Math.max(moon.r, 0.001)
    pivot.position.set(moon.x - W / 2, H / 2 - moon.y, 0)
    pivot.scale.setScalar(r)
    pivot.rotation.set(pointer.y * 0.09, pointer.x * 0.12, 0)
    if (!reduced) drift += dt * ((Math.PI * 2) / 60)
    sphere.rotation.y = -Math.PI / 2 + moon.spin + drift

    sunLight.position.set(Math.sin(moon.sun), 0.16, Math.cos(moon.sun)).multiplyScalar(10)

    glow.position.x = pivot.position.x
    glow.position.y = pivot.position.y
    glow.scale.setScalar(r * 4)
    glowMat.uniforms.uStrength.value = moon.r > 0.5 ? 0.03 + 0.2 * ((1 + Math.cos(moon.sun)) / 2) : 0
    shade.position.x = pivot.position.x
    shade.position.y = pivot.position.y
    shade.scale.setScalar(r * 2.8)
    shadeMat.uniforms.uStrength.value = moon.shade * 0.92

    renderer.render(scene, cam)
  }
  raf = requestAnimationFrame(frame)

  return () => {
    disposed = true
    cancelAnimationFrame(raf)
    window.removeEventListener('resize', resize)
    window.removeEventListener('pointermove', onPointer)
    renderer.dispose()
  }
}
