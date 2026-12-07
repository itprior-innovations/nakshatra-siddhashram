import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
document.body.prepend(renderer.domElement)
const scene = new THREE.Scene()
const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 3000)
const sky = { top: new THREE.Color(), bot: new THREE.Color() }
scene.background = new THREE.Color('#050818')
scene.fog = new THREE.Fog('#0a1030', 80, 900)

// sky dome with a vertical gradient that follows scroll (night stars -> dawn -> day)
const domeMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color('#050818') }, bot: { value: new THREE.Color('#1b2a6b') } },
  vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform vec3 top;uniform vec3 bot;varying vec3 v;void main(){float h=smoothstep(-0.1,0.9,v.y);gl_FragColor=vec4(mix(bot,top,h),1.);}',
})
scene.add(new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), domeMat))

// stars
{
  const n = 1400, p = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, b = Math.acos(Math.random() * 0.95 + 0.05), r = 1400; p[i * 3] = r * Math.sin(b) * Math.cos(a); p[i * 3 + 1] = r * Math.cos(b); p[i * 3 + 2] = r * Math.sin(b) * Math.sin(a) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3))
  var stars = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, transparent: true, fog: false }))
  scene.add(stars)
}

// clouds: soft procedural sprites in layers from y=900 down to y=120
function cloudTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 4, 64, 64, 62)
  g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.5, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)')
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c)
}
const ct = cloudTex(), clouds = []
for (let i = 0; i < 150; i++) {
  const m = new THREE.SpriteMaterial({ map: ct, transparent: true, opacity: .3 + Math.random() * .3, depthWrite: false, fog: false })
  const s = new THREE.Sprite(m); const sc = 120 + Math.random() * 220
  s.scale.set(sc * 1.6, sc, 1)
  s.position.set((Math.random() - .5) * 1600, 120 + Math.random() * 800, -Math.random() * 1400 + 200)
  clouds.push(s); scene.add(s)
}


// ---- heaven layer (scenes a-d): visuals only, inspired by Bhagavata Purana 3.15 (gold, vaidurya and emerald palaces, lotuses), Vishnu Purana Bk II (Meru, groves), Agni Purana (Nandana)
const heaven = new THREE.Group(); scene.add(heaven)
const glow = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, fog: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
const palMat = new THREE.MeshStandardMaterial({ color: '#f3e3b8', emissive: '#b8873a', emissiveIntensity: .22, roughness: .5, metalness: .25 })
const emMat = new THREE.MeshStandardMaterial({ color: '#7fd6b5', emissive: '#2a9d7b', emissiveIntensity: .2, roughness: .3, metalness: .2 })
const goldM = new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ffb347', emissiveIntensity: .45, roughness: .3, metalness: .7 })
function palace(x, y, z, sc) {
  const g = new THREE.Group()
  const tier = (w, h, yy, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(w * .8, w, h, 8), m); o.position.y = yy + h / 2; g.add(o) }
  tier(60, 14, 0, palMat); tier(46, 22, 14, palMat); tier(30, 26, 36, emMat); tier(18, 30, 62, palMat)
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, t = new THREE.Mesh(new THREE.CylinderGeometry(3, 4, 46, 6), palMat); t.position.set(Math.cos(a) * 50, 23, Math.sin(a) * 50); g.add(t); const c = new THREE.Mesh(new THREE.ConeGeometry(4.5, 12, 6), goldM); c.position.set(Math.cos(a) * 50, 52, Math.sin(a) * 50); g.add(c) }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(14, 20, 12, 0, 6.283, 0, 1.7), goldM); dome.position.y = 92; g.add(dome)
  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.4, 26, 8), goldM); spire.position.y = 118; g.add(spire)
  g.position.set(x, y, z); g.scale.setScalar(sc); heaven.add(g); return g
}
const palaces = [palace(-260, 640, -420, 1.6), palace(300, 560, -520, 2.1), palace(40, 700, -900, 3), palace(-520, 520, -760, 1.8), palace(520, 640, -880, 2.4)]
// floating lotus terraces
const lotusTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.translate(64, 64); for (let i = 0; i < 12; i++) { x.rotate(6.283 / 12); const g = x.createLinearGradient(0, 0, 0, -58); g.addColorStop(0, '#ffe9b8'); g.addColorStop(1, '#ff9fb8'); x.fillStyle = g; x.beginPath(); x.ellipse(0, -30, 10, 28, 0, 0, 6.283); x.fill() } return new THREE.CanvasTexture(c) })()
const lotuses = []
for (let i = 0; i < 46; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ map: lotusTex, transparent: true, fog: false, depthWrite: false, side: THREE.DoubleSide })); const sc = 14 + Math.random() * 26; m.scale.setScalar(sc); m.rotation.x = -Math.PI / 2 + (Math.random() - .5) * .3; m.position.set((Math.random() - .5) * 900, 380 + Math.random() * 330, -Math.random() * 700 + 150); m.userData = { sp: .2 + Math.random() * .4, ph: Math.random() * 6 }; lotuses.push(m); heaven.add(m) }
// god-rays: additive cones from upper right, gradient alpha
const rayMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  uniforms: { t: { value: 0 }, k: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform float t;uniform float k;varying vec2 u;void main(){float e=smoothstep(0.,.25,u.x)*smoothstep(1.,.75,u.x);float f=pow(1.-u.y,1.6)*(.8+.2*sin(u.x*9.+t*.4));gl_FragColor=vec4(vec3(1.,.8,.5)*e*f*.16*k,1.);}' })
const rays = []
for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(60 + Math.random() * 90, 900), rayMat); m.position.set(-300 + i * 90 + Math.random() * 40, 560, -300 - Math.random() * 400); m.rotation.z = -.3 + Math.random() * .04; rays.push(m); heaven.add(m) }
// sun disc + bloom halo
const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(60, 40), glow('#fff3cf')); sunDisc.position.set(320, 820, -1200); heaven.add(sunDisc)
const halo = new THREE.Mesh(new THREE.CircleGeometry(260, 40), new THREE.MeshBasicMaterial({ map: cloudTex(), color: '#ffcf80', transparent: true, opacity: .8, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.set(320, 820, -1210); heaven.add(halo)
// drifting petals
const pn = 260, pp = new Float32Array(pn * 3); for (let i = 0; i < pn; i++) { pp[i * 3] = (Math.random() - .5) * 600; pp[i * 3 + 1] = 100 + Math.random() * 800; pp[i * 3 + 2] = (Math.random() - .5) * 500 }
const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3))
const petals = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#ffc4d6', size: 4, sizeAttenuation: true, transparent: true, opacity: .8, fog: false, depthWrite: false })); heaven.add(petals)
// sea mist at the coast
const mist = []; for (let i = 0; i < 30; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, transparent: true, opacity: .22, depthWrite: false, color: '#ffe8d0' })); s.scale.set(300, 60, 1); s.position.set((Math.random() - .5) * 700, 10 + Math.random() * 25, 20 + Math.random() * 400); mist.push(s); scene.add(s) }

// film grade: vignette, warm-cool split tone, grain, soft bloom-ish lift
const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, cam))
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, amt: { value: 0 } },
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform sampler2D tDiffuse;uniform float t;uniform float amt;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453);}void main(){vec3 c=texture2D(tDiffuse,u).rgb;float l=dot(c,vec3(.299,.587,.114));c=mix(c,c*vec3(1.06,1.0,.92),smoothstep(.4,1.,l));c=mix(c,c*vec3(.92,.98,1.08),1.-smoothstep(0.,.5,l));c=(c-.5)*1.08+.5;c+=(h(u*1000.)-.5)*.035;float v=smoothstep(.95,.35,distance(u,vec2(.5)));c*=mix(.62,1.,v);gl_FragColor=vec4(c,1.);}' })
composer.addPass(grade)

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

// camera path (scroll 0..1): high above the clouds, down through them, over the sea, to the temple steps
const path = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 900, 300), new THREE.Vector3(30, 600, 220), new THREE.Vector3(-40, 320, 160),
  new THREE.Vector3(20, 140, 260), new THREE.Vector3(0, 40, 160), new THREE.Vector3(0, 14, 60), new THREE.Vector3(0, 9, 12),
])
const look = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 800, 0), new THREE.Vector3(0, 500, -50), new THREE.Vector3(0, 250, -60),
  new THREE.Vector3(0, 60, -50), new THREE.Vector3(0, 20, -40), new THREE.Vector3(0, 14, -40), new THREE.Vector3(0, 14, -40),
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
const clock = new THREE.Clock()
function frame() {
  const dt = clock.getDelta(); cur += (target - cur) * Math.min(1, dt * 4)
  const e = cur * cur * (3 - 2 * cur) * 0.35 + cur * 0.65
  cam.position.copy(path.getPoint(e)); cam.lookAt(look.getPoint(e))
  skyAt(cur); domeMat.uniforms.top.value.copy(tmpA); domeMat.uniforms.bot.value.copy(tmpB)
  scene.fog.color.copy(tmpB); scene.fog.near = 60 + cur * 200
  stars.material.opacity = Math.max(0, .5 - cur * 1.5); stars.visible = stars.material.opacity > .02
  sun.intensity = .6 + cur * 1.8; amb.intensity = .9 + cur * 1.3
  seaMat.uniforms.t.value += dt
  clouds.forEach((c, i) => { c.position.x += dt * (4 + (i % 5)); if (c.position.x > 900) c.position.x = -900; c.material.opacity = c.material.opacity })
  const idx = cur < .2 ? 0 : cur < .5 ? 1 : cur < .8 ? 2 : 3
  secs.forEach((s, i) => s.classList.toggle('on', i === idx)); dot.style.top = `calc(${cur * 100}% - 4px)`
  const hv = Math.max(0, 1 - Math.max(0, cur - .3) / .25); heaven.visible = hv > .01
  rayMat.uniforms.t.value += dt; rayMat.uniforms.k.value = hv; grade.uniforms.t.value = (grade.uniforms.t.value + dt * 7) % 100
  lotuses.forEach(l => { l.position.y += Math.sin(clock.elapsedTime * l.userData.sp + l.userData.ph) * .05; l.rotation.z += dt * .03 })
  petals.position.y -= dt * 6; if (petals.position.y < -300) petals.position.y = 0
  mist.forEach((m, i) => { m.position.x += dt * (1 + i % 3); if (m.position.x > 400) m.position.x = -400; m.material.opacity = .22 * Math.min(1, Math.max(0, (cur - .45) * 4)) * (cur > .95 ? .4 : 1) })
  composer.render(); requestAnimationFrame(frame)
}
frame()
