import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { FLOORS, flatsOn, types } from './data'

export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z)
function rng(s: number) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } }

// hour, sky top, horizon, sun colour, sun strength, ambient, lamps
type Key = [number, string, string, string, number, number, number]
const keys: Key[] = [[6, '#8fa9d0', '#ffd3ae', '#ffb27a', 1.8, .8, .5], [9, '#7fb6e6', '#e6f1f6', '#fff2dc', 3.2, 1.2, 0], [13, '#6fb0e8', '#dceef8', '#ffffff', 3.6, 1.3, 0], [16.5, '#86b6dc', '#fbe3c4', '#ffdda8', 3.3, 1.1, .1], [18, '#7f86b8', '#ffb88a', '#ff9a5c', 2.4, .8, .7], [19, '#2e346e', '#c0605a', '#ff8a60', .8, .5, 1], [20, '#131a42', '#42366a', '#8f9de0', .5, .35, 1], [22, '#0a0f2a', '#1f2550', '#8f9de0', .45, .3, 1]]

export type TowerState = { floor: number | null; flat: string | null; hour: number; explore: boolean }

export function createTower(canvas: HTMLCanvasElement, onPick: (floor: number) => void) {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  gl.toneMapping = T.NeutralToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 1, 700)
  scene.environment = new T.PMREMGenerator(gl).fromScene(new RoomEnvironment(), .04).texture
  const top = new T.Color(), hor = new T.Color(), c1 = new T.Color()
  scene.fog = new T.Fog('#fff', 90, 330)
  const sky = new T.Mesh(new T.SphereGeometry(500, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: top }, b: { value: hor } }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a;uniform vec3 b;varying vec3 p;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.01,.36,p.y)),1.);\n#include <colorspace_fragment>\n}' }))
  scene.add(sky)
  const sun = new T.DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .04
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 34, bottom: -16, near: 1, far: 160 }); scene.add(sun, sun.target); sun.target.position.y = 10
  const amb = new T.HemisphereLight('#dfeeff', '#b08a6a', 1); scene.add(amb)

  const M = {
    stone: new T.MeshStandardMaterial({ color: '#efe5d8', roughness: .85, envMapIntensity: .35 }), clay: new T.MeshStandardMaterial({ color: '#b4532f', roughness: .8, envMapIntensity: .35 }),
    glass: new T.MeshStandardMaterial({ color: '#3e5566', roughness: .12, metalness: .75, envMapIntensity: .8 }), rail: new T.MeshStandardMaterial({ color: '#bcd4dc', roughness: .1, metalness: .3, transparent: true, opacity: .45 }),
    leaf: new T.MeshStandardMaterial({ color: '#4c7a45', roughness: 1, envMapIntensity: .3 }), lit: new T.MeshBasicMaterial({ color: '#ffcf87', transparent: true, opacity: 0, depthWrite: false }),
    ground: new T.MeshStandardMaterial({ color: '#c9c4a8', roughness: 1, envMapIntensity: .2 }), city: new T.MeshStandardMaterial({ color: '#e3ddd4', roughness: .95, envMapIntensity: .3 }), water: new T.MeshStandardMaterial({ color: '#2f9fb8', roughness: .08, metalness: .2 }), path: new T.MeshStandardMaterial({ color: '#ded4c2', roughness: 1, envMapIntensity: .3 }),
  }
  const put = (parent: T.Object3D, g: T.BufferGeometry[], m: T.Material, shadow = true) => { const o = new T.Mesh(mergeGeometries(g.map(x => x.index ? x.toNonIndexed() : x)), m); o.castShadow = shadow; o.receiveShadow = shadow; parent.add(o); return o }

  // One storey. Two balcony patterns alternate up the tower.
  const PX = [-5.4, -2.7, 0, 2.7, 5.4], tower = new T.Group(); tower.position.y = 2; scene.add(tower)
  const variants = [0, 1].map(v => {
    const stone = [box(11.6, .14, 9.2, 0, 0, 0)], clay: T.BufferGeometry[] = [], rail: T.BufferGeometry[] = [], leaf: T.BufferGeometry[] = []
    for (const x of PX) for (const z of [-4.3, 4.3]) clay.push(box(.42, .87, .5, x, .13, z))
    for (const z of [-1.5, 1.5]) for (const x of [-5.5, 5.5]) clay.push(box(.4, .87, .5, x, .13, z))
    ;[0, 1, 2, 3].forEach(i => { if (i % 2 !== v) return; for (const s of [-1, 1]) { const x = PX[i] + 1.35, z = s * 5.15; stone.push(box(2.7, .12, 1.3, x, .01, z)); rail.push(box(2.6, .34, .04, x, .13, z + s * .6), box(.04, .34, 1.1, x - 1.28, .13, z), box(.04, .34, 1.1, x + 1.28, .13, z)); stone.push(box(.9, .16, .22, x + .7, .13, z + s * .4)); for (let k = 0; k < 4; k++) leaf.push(new T.IcosahedronGeometry(.13 + (k % 2) * .05, 0).translate(x + .4 + k * .2, .36, z + s * .4)) } })
    for (const s of [-1, 1]) { stone.push(box(.9, .12, 2.6, s * 6.1, .01, 0)); rail.push(box(.04, .34, 2.5, s * 6.5, .13, 0)) }
    const m = (g: T.BufferGeometry[]) => mergeGeometries(g.map(x => x.index ? x.toNonIndexed() : x))
    return { stone: m(stone), clay: m(clay), rail: m(rail), leaf: m(leaf) }
  })
  const glassG = box(10.7, .87, 8.3, 0, .13, 0), hitG = box(13, 1, 11.4, 0, 0, 0), hitM = new T.MeshBasicMaterial({ visible: false }), rand = rng(77)
  const storeys = Array.from({ length: FLOORS }, (_, i) => {
    const g = new T.Group(), v = variants[i % 2]; g.position.y = i
    for (const [geo, mat] of [[v.stone, M.stone], [v.clay, M.clay], [v.rail, M.rail], [v.leaf, M.leaf], [glassG, M.glass]] as [T.BufferGeometry, T.Material][]) { const o = new T.Mesh(geo, mat); o.castShadow = mat !== M.rail; o.receiveShadow = true; g.add(o) }
    const lit: T.BufferGeometry[] = []
    PX.slice(0, 4).forEach(x => { for (const s of [-1, 1]) if (rand() < .55) lit.push(new T.PlaneGeometry(2.1, .72).rotateY(s < 0 ? Math.PI : 0).translate(x + 1.35, .57, s * 4.17)) })
    for (const s of [-1, 1]) for (const z of [-2.9, 0, 2.9]) if (rand() < .5) lit.push(new T.PlaneGeometry(2, .72).rotateY(s * Math.PI / 2).translate(s * 5.37, .57, z))
    if (lit.length) g.add(new T.Mesh(mergeGeometries(lit), M.lit))
    const hit = new T.Mesh(hitG, hitM); hit.userData.floor = i + 1; g.add(hit); tower.add(g); return { g, hit }
  })
  const roof = new T.Group(); tower.add(roof)
  put(roof, [box(11.8, .2, 9.4, 0, 0, 0), box(5, 1.5, 3.4, -1, .2, 0)], M.stone); put(roof, [box(6.4, .16, 4.6, -1, 1.7, 0), ...PX.map(x => box(.16, 1.2, .16, x, .2, 4.2)), box(11.2, .12, .5, 0, 1.4, 4.2)], M.clay)
  put(roof, Array.from({ length: 14 }, (_, i) => new T.IcosahedronGeometry(.32 + (i % 3) * .1, 1).translate(3 + (i % 4) * .7, .5, -3 + i * .45)), M.leaf)

  // Cutaway shown when a floor is opened
  const cut = new T.Group(); cut.visible = false; tower.add(cut)
  put(cut, [box(11.6, .14, 9.2, 0, 0, 0)], M.stone)
  const tileM = [0, 1, 2, 3].map(() => new T.MeshStandardMaterial({ color: '#fff', roughness: .9, envMapIntensity: .4 })), wallsG: T.BufferGeometry[] = [], S = 11 / 98, DZ = 8.8 / 84
  ;[0, 1, 2, 3].forEach(p => {
    const t = types[p % 2 ? '3' : '4'], ox = p % 2 ? -5.5 + 56 * S : -5.5, front = p > 1
    const X = (x: number) => ox + x * S, Z = (y: number) => front ? 4.4 - y * DZ : -4.4 + y * DZ
    const tile = new T.Mesh(box(t.w * S - .06, .05, t.h * DZ - .06, X(t.w / 2), .14, Z(t.h / 2)), tileM[p]); tile.receiveShadow = true; cut.add(tile)
    for (const r of t.rooms) { wallsG.push(box(r.w * S, .42, .05, X(r.x + r.w / 2), .16, Z(r.y)), box(.05, .42, r.h * DZ, X(r.x), .16, Z(r.y + r.h / 2))) }
    wallsG.push(box(t.w * S, .42, .09, X(t.w / 2), .16, Z(42)), box(.09, .42, t.h * DZ, X(t.w), .16, Z(21)))
  })
  put(cut, wallsG, M.stone)

  // Grounds and city
  const site = new T.Group(); scene.add(site)
  const ground = new T.Mesh(new T.CircleGeometry(480, 64).rotateX(-Math.PI / 2), M.ground); ground.receiveShadow = true; site.add(ground)
  put(site, [box(20, 1.7, 17, 0, 0, 0), box(34, .12, 30, 0, 0, 0)], M.path); put(site, [box(20.4, .3, 17.4, 0, 1.7, 0)], M.stone); put(site, Array.from({ length: 13 }, (_, i) => box(.3, 1.7, .3, -9.6 + i * 1.6, 0, 8.7)), M.clay)
  put(site, [box(7, .06, 2.6, 0, 1.99, 6.9)], M.water, false)
  const trees = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), M.leaf, 150); trees.castShadow = trees.receiveShadow = true
  const O = new T.Object3D(), r2 = rng(9)
  for (let i = 0; i < 150; i++) { const a = r2() * 6.283, d = i < 20 ? 0 : 19 + r2() * 26, s = .7 + r2() * .9; if (i < 20) O.position.set((i % 2 ? 1 : -1) * 8.9, 2.5, -7.6 + i * .75); else O.position.set(Math.cos(a) * d, s * .9, Math.sin(a) * d); O.scale.set(i < 20 ? .6 : s, i < 20 ? .6 : s * 1.25, i < 20 ? .6 : s); O.updateMatrix(); trees.setMatrixAt(i, O.matrix) } site.add(trees)
  const city = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), M.city, 260), cityLit = new T.InstancedMesh(new T.PlaneGeometry(.9, .5), M.lit, 900); let n = 0
  for (let i = 0; i < 260; i++) { const a = r2() * 6.283, d = 112 + r2() * 130, h = 2 + r2() * r2() * 15, w = 5 + r2() * 6; O.rotation.set(0, Math.round(r2() * 4) * .39, 0); O.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); O.scale.set(w, h, w); O.updateMatrix(); city.setMatrixAt(i, O.matrix)
    const px = O.position.clone(); for (let k = 0; k < 4 && n < 900; k++) { const toward = Math.atan2(-px.x, -px.z), snap = O.rotation.y + Math.round((toward - O.rotation.y) / (Math.PI / 2)) * Math.PI / 2, side = (r2() - .5) * (w - 1.5); const Q = new T.Object3D(); Q.position.set(px.x + Math.sin(snap) * (w / 2 + .05) + Math.cos(snap) * side, .8 + r2() * (h - 1.4), px.z + Math.cos(snap) * (w / 2 + .05) - Math.sin(snap) * side); Q.rotation.y = snap; Q.updateMatrix(); cityLit.setMatrixAt(n++, Q.matrix) } O.rotation.set(0, 0, 0) }
  cityLit.count = n; site.add(city, cityLit); city.frustumCulled = cityLit.frustumCulled = trees.frustumCulled = false

  let W = 1, H = 1, mobile = false
  const resize = () => { W = innerWidth; H = innerHeight; mobile = W < 860; gl.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 1.75)); gl.setSize(W, H, false); cam.aspect = W / H }
  resize(); addEventListener('resize', resize)

  const st: TowerState = { floor: null, flat: null, hour: 17, explore: false }
  let yaw = .62, vel = 0, drag: { x: number; y: number; moved: number } | null = null, touched = 0
  const cur = { y: 12, d: 78, ch: 8, gap: 0, ox: 0, oy: 0 }
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; canvas.setPointerCapture(e.pointerId) })
  canvas.addEventListener('pointermove', e => { if (!drag) return; const d = e.clientX - drag.x; drag.moved += Math.abs(d) + Math.abs(e.clientY - drag.y); drag.x = e.clientX; drag.y = e.clientY; vel = -d * .005; yaw += vel; touched = performance.now() })
  canvas.addEventListener('pointerup', e => {
    if (drag && drag.moved < 6) { const ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2), cam); const hit = ray.intersectObjects(storeys.map(s => s.hit))[0]; if (hit) onPick(hit.object.userData.floor) }
    drag = null
  })
  canvas.addEventListener('pointercancel', () => { drag = null })

  function light(h: number) {
    let i = 0; while (i < keys.length - 2 && h > keys[i + 1][0]) i++
    const a = keys[i], b = keys[i + 1], t = T.MathUtils.clamp((h - a[0]) / (b[0] - a[0]), 0, 1)
    top.set(a[1]).lerp(c1.set(b[1]), t); hor.set(a[2]).lerp(c1.set(b[2]), t); sun.color.set(a[3]).lerp(c1.set(b[3]), t)
    sun.intensity = mix(a[4], b[4], t); amb.intensity = mix(a[5], b[5], t); const night = mix(a[6], b[6], t); M.lit.opacity = night; scene.environmentIntensity = 1 - night * .72
    ;(scene.fog as T.Fog).color.copy(hor)
    const k = (Math.min(h, 19) - 6) / 13, el = Math.max(.22, Math.sin(k * Math.PI)), az = mix(1.5, -.9, k) + .5; sun.position.set(Math.sin(az) * 60, el * 62 + 10, Math.cos(az) * 45 + 10)
  }
  const soldC = new T.Color('#aaa59d'), freeC = new T.Color('#f3b795'), pickC = new T.Color('#c4471f')
  let last = performance.now()
  function frame(now: number) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; const k = calm ? 1 : 1 - Math.exp(-dt * 3.6)
    light(st.hour)
    if (!drag) { yaw += vel; vel *= Math.exp(-dt * 4); if (!calm && now - touched > 2500 && !(st.explore && st.floor)) yaw += dt * .045 }
    const open = st.explore && st.floor !== null, f = st.floor ?? 12
    const goal = open ? { y: f + 1.9, d: mobile ? 46 : 36, ch: f + 17, gap: 6 } : { y: mobile ? 13.5 : 13, d: mobile ? (st.explore ? 100 : 104) : 74, ch: st.explore ? 24 : 9, gap: 0 }
    for (const q of ['y', 'd', 'ch', 'gap'] as const) cur[q] = mix(cur[q], goal[q], k)
    cur.ox = mix(cur.ox, mobile ? 0 : -.2, k); cur.oy = mix(cur.oy, mobile ? (st.explore ? .24 : -.1) : 0, k)
    storeys.forEach((s, i) => { const above = i + 1 > f; s.g.position.y = i + (above ? cur.gap : 0); s.g.visible = !(open && i + 1 === f) }); roof.position.y = FLOORS + cur.gap
    cut.visible = open; cut.position.y = f - 1
    if (open) flatsOn(f).forEach((x, i) => tileM[i].color.lerp(x.id === st.flat ? pickC : x.sold ? soldC : freeC, k))
    cam.position.set(Math.sin(yaw) * cur.d, cur.ch, Math.cos(yaw) * cur.d); cam.lookAt(0, cur.y, 0)
    cam.setViewOffset(W, H, cur.ox * W, cur.oy * H, W, H); sky.position.copy(cam.position)
    gl.render(scene, cam)
  }
  return { st, frame, turn: (d: number) => { yaw += d; touched = performance.now() } }
}
