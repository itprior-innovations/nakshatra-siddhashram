import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
document.body.prepend(renderer.domElement)
const scene = new THREE.Scene()
const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 3000)
const sky = { top: new THREE.Color(), bot: new THREE.Color() }
scene.fog = new THREE.Fog('#e8b98a', 120, 1400)
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9; scene.environmentIntensity = .35

// photographic sky: CC0 Poly Haven HDRIs (belfast_sunset_puresky, kiara_1_dawn, qwantani_dusk_2_puresky) blended by scroll
const base = import.meta.env.BASE_URL
const skyTex = {}
const skyU = { a: { value: null }, b: { value: null }, m: { value: 0 }, ex: { value: 1 } }
const domeMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D a;uniform sampler2D b;uniform float m;uniform float ex;varying vec3 v;
  vec2 eq(vec3 d){d=normalize(d);return vec2(atan(d.z,d.x)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.14159265+.5);}
  void main(){vec3 d=v;d.y=max(d.y,-.02);vec2 u=eq(d);vec3 c=mix(texture2D(a,u).rgb,texture2D(b,u).rgb,m)*ex;
  c=c/(1.+c*.5);gl_FragColor=vec4(c,1.);}`,
})
const dome = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), domeMat); dome.renderOrder = -1; scene.add(dome)
const loader = new RGBELoader()
const names = ['belfast_sunset_puresky', 'kloofendal_48d_partly_cloudy_puresky', 'qwantani_dusk_2_puresky']
const pm = new THREE.PMREMGenerator(renderer)
names.forEach((n, i) => loader.load(`${base}hdri/${n}.hdr`, (t) => {
  t.mapping = THREE.EquirectangularReflectionMapping; t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearFilter; skyTex[n] = t
  if (i === 1) scene.environment = pm.fromEquirectangular(t).texture
  if (skyTex[names[0]] && skyTex[names[1]]) { skyU.a.value = skyTex[names[0]]; skyU.b.value = skyTex[names[1]] }
}))
const stars = { material: { opacity: 0 }, visible: false }
const clouds = []
const ct = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c) })()
// light
const sun = new THREE.DirectionalLight('#fff1d0', 0.1); sun.position.set(-200, 160, 120); scene.add(sun)
const amb = new THREE.HemisphereLight('#9ab4ff', '#6b5a3a', 0.35); scene.add(amb)

// ground: sand + sea (z>0 is sea side)
const sand = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: '#e8d4a0', roughness: 1 }))
sand.rotation.x = -Math.PI / 2; sand.position.y = 0; scene.add(sand)
const seaMat = new THREE.ShaderMaterial({
  uniforms: { t: { value: 0 } }, transparent: true,
  vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader: 'uniform float t;varying vec3 w;void main(){float a=sin(w.x*.08+t)*sin(w.z*.1+t*1.3)+.5*sin(w.x*.3+w.z*.25+t*2.);vec3 c=mix(vec3(.05,.3,.45),vec3(.2,.6,.7),smoothstep(-.8,1.,a));c+=vec3(.8)*pow(max(a-.7,0.),2.)*.5;float e=smoothstep(56.,92.,w.z);c=mix(vec3(.95,.97,.95),c,smoothstep(0.,.35,e));gl_FragColor=vec4(c,e*.97+.0);}',
})
const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 2000), seaMat)
sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.05, 1060); scene.add(sea)

// placeholder temple: stepped plinth, hall, tiered tower, kalasam (primitive geometry, not the real temple)
const temple = new THREE.Group()
const stone = new THREE.MeshStandardMaterial({ color: '#e8dcc0', roughness: .85 })
const warm = new THREE.MeshStandardMaterial({ color: '#c97a4a', roughness: .8 })
const gold = new THREE.MeshStandardMaterial({ color: '#e7b650', roughness: .35, metalness: .6 })
const box = (w, h, d, y, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.y = y + h / 2; temple.add(o); return o }
box(46, 1.2, 36, 0, stone); box(40, 1.2, 30, 1.2, stone); box(34, 1.2, 24, 2.4, stone)
box(26, 8, 18, 3.6, warm)
for (let i = 0; i < 6; i++) { const w = 16 - i * 2.2; box(w, 2.6, w * .8, 11.6 + i * 2.8, i % 2 ? stone : warm) }
const k = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 12), gold); k.position.y = 11.6 + 6 * 2.8 + 1.6; temple.add(k)
const sp = new THREE.Mesh(new THREE.ConeGeometry(.5, 3, 12), gold); sp.position.y = k.position.y + 2.3; temple.add(sp)
for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.7, .8, 8, 12), stone); c.position.set(sx * 11, 8, 10.5 - i * 0.01 + 0); c.position.x = sx * (4 + i * 2.6); c.position.z = 9.6; temple.add(c) }
temple.position.set(0, 0, -40); scene.add(temple)
// palms
for (let i = 0; i < 40; i++) {
  const g = new THREE.Group(), h = 9 + Math.random() * 5
  const t = new THREE.Mesh(new THREE.CylinderGeometry(.3, .45, h, 6), new THREE.MeshStandardMaterial({ color: '#6b4a2b' })); t.position.y = h / 2; g.add(t)
  for (let j = 0; j < 7; j++) { const l = new THREE.Mesh(new THREE.ConeGeometry(.8, 7, 4), new THREE.MeshStandardMaterial({ color: '#2f7a3a' })); l.position.y = h; l.rotation.z = 1.2; l.rotation.y = j * .9; l.position.x = Math.cos(j * .9) * 2.8; l.position.z = -Math.sin(j * .9) * 2.8; g.add(l) }
  const a = (i / 40) * 2 - 1
  g.position.set(Math.sign(a || 1) * (26 + Math.abs(a) * 140 + Math.random() * 20), 0, -60 + Math.random() * 80); scene.add(g)
}

const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, cam))
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 } },
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform sampler2D tDiffuse;uniform float t;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453);}void main(){vec3 c=texture2D(tDiffuse,u).rgb;c+=(h(u*1000.)-.5)*.02;float v=smoothstep(.95,.3,distance(u,vec2(.5)));c*=mix(.7,1.,v);gl_FragColor=vec4(c,1.);}' })
composer.addPass(grade)
// camera path (scroll 0..1): high above the clouds, down through them, over the sea, to the temple steps
const path = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 900, 300), new THREE.Vector3(30, 600, 220), new THREE.Vector3(-40, 320, 160),
  new THREE.Vector3(20, 140, 260), new THREE.Vector3(0, 40, 160), new THREE.Vector3(0, 14, 60), new THREE.Vector3(0, 9, 12),
])
const look = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 1500, -900), new THREE.Vector3(0, 1100, -1000), new THREE.Vector3(0, 560, -800),
  new THREE.Vector3(0, 90, -300), new THREE.Vector3(0, 30, -90), new THREE.Vector3(0, 16, -40), new THREE.Vector3(0, 14, -40),
])
const skyKeys = [
  [0.0, '#1a2a66', '#f2b66a'], [0.25, '#3a4f9a', '#f0a77a'], [0.5, '#5a8ad8', '#f6c1a0'], [0.75, '#6fb4ee', '#fbe3b8'], [1.0, '#79c0f4', '#fff0cf'],
].map(([p, a, b]) => [p, new THREE.Color(a), new THREE.Color(b)])
const tmpA = new THREE.Color(), tmpB = new THREE.Color()
function skyAt(p) {
  for (let i = 1; i < skyKeys.length; i++) if (p <= skyKeys[i][0]) {
    const [p0, a0, b0] = skyKeys[i - 1], [p1, a1, b1] = skyKeys[i], f = (p - p0) / (p1 - p0)
    tmpA.copy(a0).lerp(a1, f); tmpB.copy(b0).lerp(b1, f); return
  }
  tmpA.copy(skyKeys.at(-1)[1]); tmpB.copy(skyKeys.at(-1)[2])
}
const secs = [0, 1, 2, 3].map((i) => document.getElementById('s' + i)), dot = document.getElementById('dot')
let target = 0, cur = 0
function onScroll() { const m = document.documentElement.scrollHeight - innerHeight; target = m > 0 ? scrollY / m : 0 }
addEventListener('scroll', onScroll); onScroll()
function resize() { renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix() }
addEventListener('resize', resize); resize()
const q = new URLSearchParams(location.search); if (q.has('p')) { target = cur = +q.get('p') }
const plate = document.getElementById('plate'), NP = 48, pbase = import.meta.env.BASE_URL + 'plates/shrine/f'
const frames = Array.from({ length: NP }, (_, i) => { const im = new Image(); im.src = pbase + String(i + 1).padStart(3, '0') + '.webp'; return im })
let lastF = -1
const clock = new THREE.Clock()
function frame() {
  const dt = clock.getDelta(); cur += (target - cur) * Math.min(1, dt * 4)
  const e = cur * cur * (3 - 2 * cur) * 0.35 + cur * 0.65
  cam.position.copy(path.getPoint(e)); cam.lookAt(look.getPoint(e))
  dome.position.copy(cam.position); skyU.m.value = THREE.MathUtils.smoothstep(cur, .25, .75); skyU.ex.value = 1
  scene.fog.color.set('#e4b58a').lerp(new THREE.Color('#f1d3b0'), skyU.m.value); scene.fog.near = 200 + cur * 300
  sun.intensity = .6 + cur * 1.8; amb.intensity = .9 + cur * 1.3
  seaMat.uniforms.t.value += dt
  const idx = cur < .2 ? 0 : cur < .5 ? 1 : cur < .8 ? 2 : 3
  secs.forEach((s, i) => s.classList.toggle('on', i === idx)); dot.style.top = `calc(${cur * 100}% - 4px)`
   
  const ground = cur > .22; sand.visible = sea.visible = temple.visible = ground
  const pp = THREE.MathUtils.clamp((cur - .72) / .28, 0, 1)
  plate.style.opacity = String(THREE.MathUtils.smoothstep(cur, .72, .8))
  const fi = Math.min(NP - 1, Math.floor(pp * NP))
  if (fi !== lastF && frames[fi].complete) { plate.src = frames[fi].src; lastF = fi }
  composer.render(); requestAnimationFrame(frame)
}
frame()
