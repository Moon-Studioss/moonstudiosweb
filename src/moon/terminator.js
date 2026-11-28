import * as THREE from 'three'

// The Services close-up: the moon's surface where day meets night. No render loop: it draws only when the
// light moves (setSun), the size changes, or the textures arrive. Same map files as the hero, so they come from cache.
const TINT = 0xf2dcae // the hero moon's warm tint (scene.js)

const VERT = `varying vec2 vUv; varying vec3 vN, vT, vB, vW;
  void main() {
    vUv = uv;
    vec3 t = normalize(cross(vec3(0., 1., 0.), normal)); // east, the direction the map's u runs
    mat3 M = mat3(modelMatrix);
    vN = M * normal; vT = M * t; vB = M * cross(normal, t);
    vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`

// Lommel–Seeliger shading, the way the real moon scatters light: the day side stays flat and bright and drops off
// sharply at the terminator. The height map tilts the normals, so crater rims along the line catch the last sun.
const FRAG = `uniform sampler2D map, hmap; uniform vec3 sun, tint; uniform vec2 texel;
  varying vec2 vUv; varying vec3 vN, vT, vB, vW;
  void main() {
    vec3 n = normalize(vN);
    float du = texture2D(hmap, vUv + vec2(texel.x, 0.)).r - texture2D(hmap, vUv - vec2(texel.x, 0.)).r;
    float dv = texture2D(hmap, vUv + vec2(0., texel.y)).r - texture2D(hmap, vUv - vec2(0., texel.y)).r;
    vec3 nb = normalize(n - 1.4 * (du * normalize(vT) + dv * normalize(vB)));
    float mu0 = max(dot(nb, sun), 0.), mu = max(dot(n, normalize(cameraPosition - vW)), 0.);
    float lit = 2. * mu0 / (mu0 + mu + 1e-3) * smoothstep(-0.01, 0.16, dot(nb, sun));
    vec3 albedo = texture2D(map, vUv).rgb * tint;
    gl_FragColor = vec4(albedo * (lit * 1.9 + vec3(.56, .64, .78) * 0.05), 1.); // the 0.05 is earthshine on the night side
    #include <colorspace_fragment>
  }`

// Returns null without WebGL; the page then keeps its text light so it stays readable on the plain night sky.
export function startTerminator(canvas, { onReady } = {}) {
  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  } catch {
    return null
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.5 : 2))
  renderer.setClearColor(0x000000, 0)

  const scene = new THREE.Scene()
  const cam = new THREE.PerspectiveCamera(9, 1, 0.1, 20) // narrow lens from far away: almost no perspective, like a telescope
  cam.position.z = 5.2
  const uniforms = {
    map: { value: null },
    hmap: { value: null },
    sun: { value: new THREE.Vector3(1, 0, 0) },
    tint: { value: new THREE.Color(TINT) },
    texel: { value: new THREE.Vector2(1 / 1024, 1 / 512) }, // moon_height.jpg is 1024×512
  }
  const geo = new THREE.SphereGeometry(1, 192, 96)
  const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG })
  const moon = new THREE.Mesh(geo, mat)
  // tip the equator toward us so the poles (where the map pinches) stay out of view, and turn a little west, toward Copernicus
  moon.rotation.set(-0.8, -Math.PI / 2 - 0.2, 0)
  scene.add(moon)

  let ready = false
  const draw = () => { if (ready) renderer.render(scene, cam) }

  // Framing: the moon is wider than the screen and its rim arcs across the top. The centre is placed so the rim crosses
  // the right-hand text column (60% of the way out) about a third of the way down, whatever the screen's shape.
  const resize = () => {
    const W = canvas.clientWidth || 1
    const H = canvas.clientHeight || 1
    renderer.setSize(W, H, false)
    const halfW = 0.727 // in moon radii
    const halfH = (halfW * H) / W
    cam.aspect = W / H
    cam.fov = (2 * Math.atan(halfH / cam.position.z) * 180) / Math.PI
    cam.updateProjectionMatrix()
    moon.position.y = halfH * 0.28 - Math.sqrt(1 - (0.6 * halfW) ** 2)
    draw()
  }
  resize()
  window.addEventListener('resize', resize)

  let disposed = false
  const loader = new THREE.TextureLoader()
  const load = (url, srgb) => loader.loadAsync(url).then((t) => {
    if (srgb) t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = renderer.capabilities.getMaxAnisotropy()
    return t
  })
  Promise.all([load(window.innerWidth >= 900 ? '/moon/moon_color_4k.jpg' : '/moon/moon_color_2k.jpg', true), load('/moon/moon_height.jpg', false)])
    .then(([map, hmap]) => {
      if (disposed) return [map, hmap].forEach((t) => t.dispose())
      uniforms.map.value = map
      uniforms.hmap.value = hmap
      ready = true
      draw()
      onReady?.()
    })
    .catch(() => {}) // no textures: the canvas stays empty and the text stays light

  return {
    // angle of the sun around the moon: 0 = full, π/2 = the terminator straight down the middle, π = new
    setSun(a) {
      uniforms.sun.value.set(Math.sin(a), 0.06, Math.cos(a)).normalize()
      draw()
    },
    dispose() {
      disposed = true
      window.removeEventListener('resize', resize)
      uniforms.map.value?.dispose()
      uniforms.hmap.value?.dispose()
      geo.dispose()
      mat.dispose()
      renderer.dispose()
    },
  }
}
