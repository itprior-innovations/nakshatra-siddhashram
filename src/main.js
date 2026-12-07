import * as THREE from 'three'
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

// light
const sun = new THREE.DirectionalLight('#fff1d0', 0.1); sun.position.set(-200, 160, 120); scene.add(sun)
const amb = new THREE.HemisphereLight('#9ab4ff', '#6b5a3a', 0.35); scene.add(amb)

// ground: sand + sea (z>0 is sea side)
const sand = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: '#e8d4a0', roughness: 1 }))
sand.rotation.x = -Math.PI / 2; sand.position.y = 0; scene.add(sand)
const seaMat = new THREE.ShaderMaterial({
  uniforms: { t: { value: 0 } }, transparent: true,
  vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader: 'uniform float t;varying vec3 w;void main(){float a=sin(w.x*.08+t)*sin(w.z*.1+t*1.3)+.5*sin(w.x*.3+w.z*.25+t*2.);vec3 c=mix(vec3(.05,.3,.45),vec3(.2,.6,.7),smoothstep(-.8,1.,a));c+=vec3(.8)*pow(max(a-.7,0.),2.)*.5;gl_FragColor=vec4(c,.95);}',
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
  [0.0, '#02030c', '#0d1646'], [0.25, '#0b1a5a', '#4a5fb0'], [0.5, '#4f86d8', '#f2b886'], [0.75, '#6fb4ee', '#fbe3b8'], [1.0, '#79c0f4', '#fff0cf'],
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
function resize() { renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix() }
addEventListener('resize', resize); resize()
const q = new URLSearchParams(location.search); if (q.has('p')) { target = cur = +q.get('p') }
const clock = new THREE.Clock()
function frame() {
  const dt = clock.getDelta(); cur += (target - cur) * Math.min(1, dt * 4)
  const e = cur * cur * (3 - 2 * cur) * 0.35 + cur * 0.65
  cam.position.copy(path.getPoint(e)); cam.lookAt(look.getPoint(e))
  skyAt(cur); domeMat.uniforms.top.value.copy(tmpA); domeMat.uniforms.bot.value.copy(tmpB)
  scene.fog.color.copy(tmpB); scene.fog.near = 60 + cur * 200
  stars.material.opacity = Math.max(0, 1 - cur * 2.2); stars.visible = stars.material.opacity > .02
  sun.intensity = .1 + cur * 1.5; amb.intensity = .5 + cur * 1.1
  seaMat.uniforms.t.value += dt
  clouds.forEach((c, i) => { c.position.x += dt * (4 + (i % 5)); if (c.position.x > 900) c.position.x = -900; c.material.opacity = c.material.opacity })
  const idx = cur < .2 ? 0 : cur < .5 ? 1 : cur < .8 ? 2 : 3
  secs.forEach((s, i) => s.classList.toggle('on', i === idx)); dot.style.top = `calc(${cur * 100}% - 4px)`
  renderer.render(scene, cam); requestAnimationFrame(frame)
}
frame()
