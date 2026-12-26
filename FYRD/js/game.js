// Fyrd (first person): the opening, from waking up to the escape
import { YEAR, THREE, V, clamp, lerp, smooth, rand, angDiff, floorY, groundY, merge, box, collide, blocked, colliders, TR, segSeg, segOut, laneX, SHORE, DOCK_X, WATER_Y } from './core.js';
import { Human, PARTS, bloodOn } from './people.js';
import { Blood, Fires, Sound, O } from './fx.js';
import { LEVELS, LAND, SKY } from './levels.js';
import { campaign } from './campaign.js';
import { Hud } from './hud.js';
import { skyA } from './sky_a.js';

const $ = i => document.getElementById(i), test = location.hash === '#test';
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.22; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#5a483e'); scene.fog = new THREE.FogExp2('#5c4a40', .017);
const cam = new THREE.PerspectiveCamera(74, 1, .035, 400);
const hemi = new THREE.HemisphereLight('#a9aec4', '#5a4334', 2.5), sun = new THREE.DirectionalLight('#ffbd8a', 3.2); scene.add(hemi, sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 90 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, glow: { value: V() }, dir: { value: V() } }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 top,low,glow,dir;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float y=max(d.y,0.);vec2 q=d.xz/(y+.18)*2.;float c=n(q)*.5+n(q*2.3)*.3+n(q*5.)*.2;vec3 l=normalize(vec3(dir.x,dir.y*.25,dir.z));float g=pow(max(dot(normalize(d),l),0.),5.);vec3 s=mix(low,top,smoothstep(0.,.5,y));s=mix(s,s*.5,smoothstep(.35,.75,c)*smoothstep(.02,.22,y));s+=glow*g*(1.-c*.7)*1.6;gl_FragColor=vec4(s,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); sky.renderOrder = -1; scene.add(sky);
const sky_a = skyA(scene, sky.material.uniforms); const skyRay = new THREE.Raycaster(), skyFar = V(), skyBack = V(), skyClear = (from, to) => { skyRay.set(skyFar.copy(from).addScaledVector(to, 370), skyBack.copy(to).negate()); skyRay.near = 0; skyRay.far = 369.5; return !skyRay.intersectObjects(LS.children.filter(m => !(W.plants && W.plants.includes(m)))).length; };
// rain that follows the view
const rg = new THREE.BufferGeometry(), rp = new Float32Array(1500 * 6); for (let i = 0; i < 1500; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); rp.set([x, y, z, x, y + 10, z], i * 6); } rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
const rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: V() }, w: { value: 0 } }, vertexShader: 'uniform float t;uniform vec3 c;uniform float w;void main(){float e=step(5.,position.y);vec3 b=vec3(16.,9.,16.),p=vec3(position.x,position.y-e*10.,position.z)*b;p.y-=t*mix(13.,1.5,w)*(.8+position.x*.4);p.x+=t*.7+w*sin(t*.8+position.z*40.)*.5;p.z+=w*cos(t*.6+position.x*50.)*.4;p=mod(p-c,b)-b*.5+c;p.y+=e*mix(.34,.035,w);p.x-=e*mix(.03,.02,w);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float w;void main(){gl_FragColor=mix(vec4(.72,.78,.84,.2),vec4(.97,.98,1.,.85),w);}' })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);

const blood = new Blood(scene), snd = new Sound(); let W = null, fires = null, LS = null, sunDir = V(30, 22, 26);
let gfx = 'high'; function quality(q) { if (q === gfx) return; gfx = q; const lo = G0.lo = q === 'low'; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lo ? .85 : 1.5)); sun.shadow.mapSize.setScalar(lo ? 1024 : 2048); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } renderer.shadowMap.type = lo ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; scene.traverse(m => { if (m.material && m.material.needsUpdate !== undefined) m.material.needsUpdate = true; }); }
let slowT = 0, seenT = 0; function watchSpeed(real) { if (O.gfx !== 'auto') return quality(O.gfx); if (gfx === 'low' || document.hidden) return; seenT += real; if (real > .027) slowT += real; if (seenT > 6) { if (slowT > 3.6) quality('low'); seenT = slowT = 0; } }
const cA = new THREE.Color(), cB = new THREE.Color(), skyU = sky.material.uniforms;
function setSky(p, q = p, t = 0) { const mixC = (c, x, y) => c.copy(cA.set(x)).lerp(cB.set(y), t); mixC(scene.fog.color, p.fog, q.fog); scene.background.copy(scene.fog.color); scene.fog.density = lerp(p.dens, q.dens, t); mixC(sun.color, p.sun, q.sun); sun.intensity = lerp(p.si, q.si, t); sunDir.set(lerp(p.dir[0], q.dir[0], t), lerp(p.dir[1], q.dir[1], t), lerp(p.dir[2], q.dir[2], t)); hemi.intensity = lerp(p.hemi, q.hemi, t); mixC(skyU.top.value, p.top, q.top); mixC(skyU.low.value, p.low, q.low); skyU.glow.value.set(lerp(p.glow[0], q.glow[0], t), lerp(p.glow[1], q.glow[1], t), lerp(p.glow[2], q.glow[2], t)); skyU.dir.value.copy(sunDir); }
function nearPlants(x, z) { // small plants far away cost a lot and are barely seen, so keep only the near ones
  if (!W.plants || !W.big) return; if (W.px != null && Math.hypot(x - W.px, z - W.pz) < 7) return; W.px = x; W.pz = z; const R2 = (gfx === 'low' ? 38 : 64) ** 2;
  for (const m of W.plants) { const a = m.userData.all || (m.userData.all = m.instanceMatrix.array.slice(0, m.count * 16)), o = m.instanceMatrix.array; let n = 0; for (let i = 0; i < a.length; i += 16) { const dx = a[i + 12] - x, dz = a[i + 14] - z; if (dx * dx + dz * dz < R2) { for (let k = 0; k < 16; k++) o[n + k] = a[i + k]; n += 16; } } m.count = n / 16; m.instanceMatrix.needsUpdate = true; }
}
function setLevel(id, land = 'coast', light = 'ash', seed = 5, o) {
  if (LS) { scene.remove(LS); LS.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); if (m.isPointLight) m.dispose(); }); }
  if (id === 'village') YEAR.s = 0; if (id === 'home') YEAR.s = 2; rain.material.uniforms.w.value = 0;
  colliders.length = 0; LS = new THREE.Group(); scene.add(LS); W = LEVELS[id](LS, LAND[land], seed, o); W.id = id; fires = new Fires(LS, W.fires); W.light = light; setSky(SKY[light]); const k = SKY[light]; fires.ash.visible = !!k.ash; rain.visible = !!k.rain; blood.clear();
}
setLevel('village');
const G0 = { lo: false }; const H = new Hud($('hud')); function size() { H.size(); const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, G0.lo ? .85 : 1.5)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } addEventListener('resize', size); size();

/* ---------- state ---------- */
const G = { mode: 'title', t: 0, name: 'Wulf', stage: 0, door: 0, armed: false, saved: new Set(), left: [], kills: 0, slow: 0, shake: 0, unarmed: false, took: -1, wake: 0, cut: 0, hurtT: 9, skill: 0, deaths: 0, step: 0, horn: false };
let pl, thegn = null, foes = [], allies = [], folk = [], corpses = [], shots = [], ctl = null;
const cur = { x: 0, y: -.1, sx: 0, rx: 0, ry: 0 }, keys = {}, camPos = V(), camLook = V(); let thrust = 0, thrustT = 9, mouseDown = false, stuck = null, fov = 74;

const DANES = ['#4f2c2a', '#2f3b46', '#5a4a30', '#35402f', '#433444'], SH = [['#7a2420', '#c7b48c'], ['#2e3f4e', '#b9a26c'], ['#a8925e', '#2b2422']];
const WAVES = [
  { at: 13, list: [{ p: [1.5, 17], w: 'axe', hp: 70, loot: 1, slow: 1 }] },
  { at: 30, list: [{ p: [-1.2, 36], w: 'axe', hp: 85 }, { p: [1.8, 38], w: 'sword', hp: 85, helm: 'nasal' }] },
  { at: 52, list: [{ p: [-4, 58], w: 'spear', hp: 85, helm: 'nasal' }, { p: [3.5, 63], w: 'axe', hp: 95, sh: 1 }, { p: [-1, 66], w: 'sword', hp: 85 }] },
  { at: 76, list: [{ p: [-2, 82], w: 'sword', hp: 110, mail: 1, helm: 'round', sh: 1 }, { p: [2, 86], w: 'axe', hp: 95, helm: 'nasal' }, { p: [-3, 89], w: 'spear', hp: 90 }] },
  { at: 100, list: [{ p: [0, 107.5], w: 'bigaxe', hp: 330, boss: 1 }] }];
const FOLK = [
  { n: 'Hild', w: 'the smith\'s daughter', p: [4.3, 38], stage: 2, o: { beard: false, long: true, tunic: '#59402f', hair: '#8a5a30', hood: null } },
  { n: 'Beorn', w: 'the old miller', p: [-4, 67], stage: 3, o: { tunic: '#5d5a4c', hair: '#a7a29a', hood: '#4a4338' } },
  { n: 'Wynn', w: 'the weaver', p: [4.2, 85], stage: 4, o: { beard: false, long: true, tunic: '#4a4d3a', hair: '#2e2018', hood: '#7a6f5c' } }];

function mkPlayer(x, z, yaw) { pl = new Human(scene, { x, z, yaw, tunic: '#7a6847', legs: '#4b4336', hair: '#5e4128', hp: 100 }); pl.limp = 1; pl.isP = true; pl.side = 'sax'; headless(pl); }
function headless(h) { for (const m of h.meshes) if (m.userData.mode === 'head') { m.material.colorWrite = false; m.material.depthWrite = false; } }
function wear() { // the thegn's helmet, mail and sword
  const o = pl; const n = new Human(scene, { x: o.x, z: o.z, yaw: o.yaw, tunic: '#7a6847', legs: '#4b4336', hair: '#5e4128', hp: 100, mail: 'short', helm: 'nasal', weapon: 'sword' });
  n.hp = o.hp; n.limp = 1; n.isP = true; n.side = 'sax'; headless(n); n.reach = 0; n.ph = o.ph; o.remove(); pl = n; G.armed = true; giveGear();
}
function spawnWave(i) {
  const w = WAVES[i]; for (const e of w.list) {
    const [x0, z] = e.p, x = e.boss ? DOCK_X : laneX(z) + x0, tn = DANES[Math.floor(rand(0, DANES.length))];
    const h = new Human(scene, e.boss ? { x, z, yaw: Math.PI, S: 1.22, bare: true, fur: ['#3d342d', '#57493c', '#2c2521'], hair: '#8d4a22', skin: '#c08a6c', legs: '#33291f', wraps: '#574a3a', hp: e.hp, weapon: 'bigaxe' }
      : { x, z, yaw: e.loot ? .3 : Math.PI + rand(-.6, .6), S: rand(.98, 1.06), tunic: tn, legs: '#3a322a', hair: ['#a3763f', '#5e3b20', '#8d4a22', '#33251a'][Math.floor(rand(0, 4))], hp: e.hp, weapon: e.w, helm: e.helm || null, mail: e.mail ? 'short' : false, shield: e.sh ? SH[Math.floor(rand(0, 3))] : null });
    Object.assign(h, { wave: i, ai: 'idle', aT: rand(0, .6), e, atk: null, atkT: 0, boss: !!e.boss, cd: 0, home: [x, z], side: 'dane', side2: Math.random() < .5 ? 1 : -1, warm: rand(.2, .9) }); if (e.loot) h.crouchT = 1; foes.push(h);
  }
}
function spawnFolk() { for (const f of FOLK) { if (G.saved.has(f.n)) { const h = new Human(scene, { x: pl.x + rand(-1, 1), z: pl.z - 1.5, yaw: pl.yaw, ...f.o }); h.f = f; h.follow = true; folk.push(h); } else { const x = laneX(f.p[1]) + f.p[0], h = new Human(scene, { x, z: f.p[1], yaw: Math.atan2(laneX(f.p[1]) - x, .3), ...f.o }); h.f = f; h.cower = 1; h.crouchT = 1; folk.push(h); } } }
const CP = [[0, -1.1, 0], [0, 5.2, 0], [0, 30, 0], [0, 50, 0], [0, 74, 0], [0, 98, 0]];
function clearAll() { for (const h of [...foes, ...allies, ...folk, ...corpses, thegn, pl]) h && h.remove(); foes = []; allies = []; folk = []; corpses = []; thegn = null; pl = null; for (const x of shots) x.m.parent && x.m.parent.remove(x.m); shots = []; blood.clear(); stuck = null; lodge = null; bits.length = 0; Object.assign(G, { grip: null, standoff: 0, slick: 0, slip: 0, stumble: 0, tackle: 0, tripT: 0, gripT: 0 }); thrust = 0; mouseDown = false; hush(); tip(''); H.shut(); H.talk = null; UI.boss = null; }
function load(stage) { ctl = null; if (W.id !== 'village') setLevel('village'); // stage 0 = the hut, 1 = the doorstep, 2..5 = after each fight
  clearAll(); G.stage = stage; G.feud = false; G.drums = false;
  G.saved = new Set([...G.saved].filter(n => FOLK.find(f => f.n === n).stage < stage + 1 && G.cpSaved && G.cpSaved.has(n)));
  const [x, z, y] = CP[stage]; mkPlayer(stage < 2 ? x : laneX(z), z, y);
  G.door = stage ? 1 : 0; W.doorBox.on = !stage; setDoor();
  thegn = new Human(scene, { x: .15, z: 3.35, yaw: 2.6, tunic: '#3f4f63', legs: '#3b3a3a', hair: '#80592f', mail: 'short', helm: G.armed ? null : 'nasal', weapon: G.armed ? null : 'sword' });
  thegn.die(); thegn.Vv.forEach((v, i) => v.set(-1.4 + i * .05, 0, i < 5 ? .5 : 0)); for (let i = 0; i < 260; i++) { thegn.physics(1 / 90); thegn.weaponPhysics(1 / 90); } thegn.stain(thegn.P[1].clone().lerp(thegn.P[2], .45).add(V(0, .12, 0)), 2, 1, .2); thegn.stain(thegn.P[9].clone().add(V(0, .08, 0)), 9, 11, .14); thegn.stains.forEach(s => s.v.w = s.to); if (thegn.armed) { thegn.hilt.set(-.62, .05, 3.75); thegn.tip.set(-.95, .04, 4.63); thegn.freeT = 9; } thegn.asleep = true; thegn.draw(); blood.decal(thegn.P[2].x, thegn.P[2].z, 1.7); blood.decal(thegn.P[1].x + .3, thegn.P[1].z, 1.1);
  if (G.armed) wear(); G.wake = stage ? 99 : 0; for (let i = Math.max(0, stage - 1); i < WAVES.length; i++) spawnWave(i); spawnFolk();
  cur.x = 0; cur.y = -.1; cur.sx = 0; camPos.set(pl.x, 1.7, pl.z); pl.hp = 100; G.breath = 100; G.winded = false; G.hurtT = 9; obj();
}
const setDoor = () => { W.door.rotation.y = Math.PI + G.door * 1.32; };

/* ---------- words on screen ---------- */
const UI = { obj: '', task: null, count: '', marks: [], compass: null, tipAt: null, dead: null, end: null };
let sayT = 0; const queue = [];
function say(t, d = 3.4) { queue.push([t, d]); } function hush() { queue.length = 0; sayT = 0; H.hush(); }
function words(dt) { sayT -= dt; if (sayT <= 0 && queue.length && !G.talk) { const [t, d] = queue.shift(); H.say(t, d + .4); sayT = d + .5; } }
let lastTip = '', wantTip = '', tipPos = null; const tip = (t, at) => { wantTip = t; tipPos = at || null; };
function got(t, icon) { H.got(t, icon); }
function obj() { const s = G.stage; UI.task = G.wake < 7 ? null : { title: 'Kent', text: s === 0 ? 'Open the door' : !G.armed && s < 2 ? 'Take the sword, or slip away unarmed' : s < 5 ? 'Get to the water. Find anyone still alive' : 'Get past him and reach the ship' }; }
function hud() {
  const h = clamp(1 - pl.hp / 100, 0, 1); $('vig').style.opacity = clamp(h * 1.05 + Math.max(0, .5 - G.hurtT) * .9, 0, 1).toFixed(2); $('c').style.filter = h > .45 ? `saturate(${(1 - (h - .45) * 1.1).toFixed(2)})` : '';
  const b = foes.find(f => f.boss && !f.dead && f.ai !== 'idle'); UI.boss = b && G.mode === 'play' ? { n: b.title || 'The Wolfskin', v: b.hp / b.maxHp } : null;
}

/* ---------- input ---------- */
const locked = () => document.pointerLockElement === $('c');
addEventListener("keydown", e => { if ((e.target.tagName || "") === 'INPUT') { if (e.key === 'Enter' && G.mode === 'title') begin(); return; } if (G.mode === 'play' && !G.paused && !e.repeat && H.keydown(e.code)) { e.preventDefault(); return; } keys[e.code] = true; if (/Space|Arrow|Tab/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (e.code === 'KeyE' || (G.talk && /Space|Enter/.test(e.code))) pressE(); if (G.mode === 'play' && !G.paused && !G.talk) { if (e.code === 'Space') dodge(); if (e.code === 'KeyQ' && !C.place) boot(); } if (e.code === 'KeyF' && G.mode === 'play' && !G.paused) swap(); if (e.code === 'KeyL' && G.mode === 'play' && !G.paused && G.onLeave) G.onLeave(); if (e.code === 'KeyH' && G.mode === 'play' && G.bandage) G.bandage(); if (e.code === 'KeyP' && G.mode === 'play' && !G.panel) pause(!G.paused); if (G.mode === 'dead' && G.deadT > 1.6) retry(); if (G.mode === 'end' && UI.end && UI.end.a > 1.4 && /KeyE|Enter|Space/.test(e.code)) UI.end.fn(); if (e.code === 'Tab' && G.mode === 'play' && !G.paused && !G.talk && !ctl) return C.book('guide'); if (G.mode === 'play' && !G.paused && !G.talk && ctl) { if (e.code === 'KeyI' && pl.wmesh) { if (pl.sheathed) sheathe(false); G.inspect = !G.inspect; if (G.onInspect) G.onInspect(G.inspect); } if (e.code === 'Tab' && G.onBook) return G.onBook(); if (G.onKey) G.onKey(e.code); if (e.code === 'KeyM' && G.onMap) G.onMap(); if (e.code === 'KeyJ' && G.onJournal) G.onJournal(); } });
addEventListener('keyup', e => { keys[e.code] = false; });
// The sword moves freely inside a zone; pushing past its edge turns the view, and only while the mouse moves
const ZX = .5, ZY = .85;
addEventListener('mousemove', e => {
  if (H.menu || (H.talk && H.talk.opts)) return locked() ? H.move(e.movementX, e.movementY) : H.move(e.clientX, e.clientY, true);
  if (locked()) {
    const k = 1 / (innerHeight * .5), dx = clamp(e.movementX, -250, 250) * k * .85, dy = clamp(e.movementY, -250, 250) * k * .85, x = cur.x + dx; cur.x = clamp(x, -ZX, ZX); cur.y = clamp(cur.y - dy, -ZY, ZY);
    wrench += Math.abs(dx) + Math.abs(dy); if (G.slip > 0) G.slip -= (Math.abs(dx) + Math.abs(dy)) * .11;
    G.turn = (G.turn || 0) + (dx * .11 + (x - cur.x) * .55) * O.look;
  } else { const x = (e.clientX - innerWidth / 2) / (innerHeight * .5); if (G.mode === 'play') G.turn = (G.turn || 0) + clamp(x - cur.x, -.3, .3) * .55 * O.look; cur.x = x; cur.y = 1 - e.clientY / innerHeight * 2; }
});
addEventListener('mousedown', e => { if (G.mode === 'dead' && G.deadT > 1.6) return retry(); if (G.mode === 'end' && UI.end && UI.end.a > 1.4) return UI.end.fn(); if (G.mode !== 'play' || G.paused || e.target.closest('button,input,select')) return; if (!locked()) lock(); if (H.menu || (H.talk && H.talk.opts)) return H.click(); if (G.talk) { G.use = true; return; } if (e.button === 2) { shieldKey = true; return; } if (e.button === 0) { if (pl.sheathed) return sheathe(false); G.inspect = false; if (G.grip) { G.grip.m += .2; snd.flesh(.2); return; } mouseDown = true; thrustT = 0; if (pl.armed) snd.swish(5); } });
let shieldKey = false; addEventListener('mouseup', e => { if (e.button === 2) shieldKey = false; else mouseDown = false; }); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouseDown = false; shieldKey = false; });
function lock() { try { const p = $('c').requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* the plain cursor works too */ } }
let hadLock = false; document.addEventListener('pointerlockchange', () => { if (!locked() && hadLock && G.mode === 'play') pause(true); hadLock = locked(); });
function pause(p) { G.paused = p; $('pause').classList.toggle('on', p); if (p) { mouseDown = false; hadLock = false; if (locked()) document.exitPointerLock(); } else lock(); }
$('resume').onclick = () => pause(false);
// settings, kept between visits
try { Object.assign(O, JSON.parse(localStorage.getItem('fyrd-settings') || '{}')); } catch (e) { /* defaults */ }
function applySettings() { bloodOn.value = O.blood; blood.dec.visible = blood.drops.visible = !!O.blood; if (O.gfx !== 'auto') quality(O.gfx); else seenT = slowT = 0; try { localStorage.setItem('fyrd-settings', JSON.stringify(O)); } catch (e) { /* fine */ } }
for (const k of ['look', 'music', 'sound']) { $('o-' + k).value = O[k]; $('o-' + k).oninput = e => { O[k] = +e.target.value; applySettings(); }; }
for (const k of ['blood', 'diff', 'gfx']) { $('o-' + k).value = O[k]; $('o-' + k).onchange = e => { O[k] = k === 'gfx' ? e.target.value : +e.target.value; applySettings(); }; }
$('opt1').onclick = $('opt2').onclick = () => $('opts').classList.add('on'); $('oclose').onclick = () => $('opts').classList.remove('on'); applySettings();

/* ---------- your hands: sheathing, searching the dead, swapping weapons ---------- */
const HAND = { sword: { n: 'sword', d: 1, k: 1, s: 1 }, axe: { n: 'axe', d: 1.35, k: .68, s: .35 }, spear: { n: 'spear', d: .62, k: .85, s: 1.25 }, dirk: { n: 'dirk', d: .72, k: 1.7, s: 1.05 }, bigaxe: { n: 'great axe', d: 1.75, k: .48, s: .2 } };
function sheathe(on) { if (!pl || pl.dead || !pl.wmesh || stuck || G.talk || G.took >= 0) return; if (!!pl.sheathed === on) return; pl.reach = .4; mouseDown = false; snd.sheath(!on); pl.sheathe(on); }
function pressE() { G.inspect = false; if (G.mode !== 'play' || G.paused || H.menu) return; if (G.talk || lastTip.startsWith('[E]')) { if (body && lastTip.startsWith('[E] Search')) return search(); G.use = true; return; } if (pl.wmesh) sheathe(!pl.sheathed); }
let body = null; const searching = () => G.search > 0;
function rollLoot(h) { if (h.side === 'sax' || h.noLoot) return null; const rich = h.boss ? 30 : h.mail ? 6 : 0; return { silver: Math.floor(rand(1, 6)) + rich, linen: Math.random() < (h.boss ? 1 : .16) ? 1 : 0, ring: Math.random() < .07 ? 1 : 0, w: h.wtype, sh: h.smesh && h.shieldHp > 0 ? h.shield : null, shHp: h.shieldHp }; }
function findBody() { body = null; if (!pl || pl.dead || pl.ride || G.mode !== 'play' || G.talk || searching()) return ''; let bd = 1.7; for (const h of corpses) { if (!h.loot) continue; const e = Math.hypot(h.P[2].x - pl.x, h.P[2].z - pl.z); if (e < bd) { bd = e; body = h; } } if (!body) return ''; const L = body.loot, more = L.done && !L.w && !L.sh; if (more) return ''; const sw = L.w && L.w !== pl.wtype && pl.wmesh ? `[F] Take his ${HAND[L.w].n}` : L.sh && !(pl.smesh && pl.shieldHp > 3) ? '[F] Take his shield' : ''; return L.done ? sw : '[E] Search the body' + (sw ? '  |  ' + sw : ''); }
function search() { G.search = .95; G.body = body; snd.step(3); }
function searchTick(dt) { if (!searching()) return; if (G.hurtT < .2) { G.search = 0; return; } G.search -= dt; if (G.search <= 0) { const L = G.body.loot; if (!L || L.done) return; L.done = true; const sv = Math.round(L.silver * (1 + (ctl && G.fx ? G.fx.purse : 0) / 100)); G.purse = (G.purse || 0) + sv; if (G.body.who) got(`${G.body.who}. He carried ${G.body.had}.`, 'people'); got(`+${sv} silver`); if (L.ring) { G.purse += 15; got('An arm ring, worth 15 silver'); } if (L.linen) { G.linen = (G.linen || 0) + 1; got('+1 bandage'); } snd.coin(); if (ctl && G.onLoot) G.onLoot(G.body); } }
function swap() { if (!body || searching() || stuck || pl.dead) return; const L = body.loot; if (L.w && L.w !== pl.wtype && pl.wmesh) { const mine = pl.wtype, nw = L.w; if (body.wmesh) { body.g.remove(body.wmesh); body.armed = false; body.wmesh = null; } L.w = mine; pl.sheathed = false; pl.setWeapon(nw); G.weapon = nw; if (G.onSwap) G.onSwap('arm'); got(`You take his ${HAND[nw].n}`); snd.clang(); if (nw === 'bigaxe' && pl.smesh) dropShield(); } else if (L.sh && !(pl.smesh && pl.shieldHp > 3)) { if (pl.wtype === 'bigaxe') return got('The great axe needs both hands'); pl.shield = L.sh; pl.setShield(L.sh); pl.shieldHp = 5; G.shield = L.sh; if (G.onSwap) G.onSwap('shield'); L.sh = null; if (body.smesh) { body.g.remove(body.smesh); body.smesh = null; } got('You take his shield. Hold right click to raise it'); snd.wood(); } }
function dropShield() { if (pl.smesh) pl.g.remove(pl.smesh); pl.smesh = null; pl.shieldHp = 0; G.shield = null; }
function giveGear() { if (G.weapon && G.weapon !== 'sword' && pl.wmesh) pl.setWeapon(G.weapon); if (G.shield && G.weapon !== 'bigaxe') { pl.shield = G.shield; pl.setShield(G.shield); pl.shieldHp = 5 + (ctl && G.fx ? G.fx.guard : 0); } }
function bandage() { if ((G.linen || 0) > 0 && pl.hp < 95 && !pl.dead) { G.linen--; pl.hp = Math.min(100, pl.hp + 45); snd.pull(); got('You bind the wound'); } }

/* ---------- the ugly part: falling over, blades stuck in wood, hands on throats ---------- */
let lodge = null, wrench = 0; const bits = [];
function knock(h, t) { if (h.dead || h === pl || h.ride || h.mercy) return; if (h.boss) { h.m = Math.min(h.m, .5); h.ai = 'stagger'; h.aT = .7; h.atk = null; return; } h.downT = Math.max(h.downT || 0, t); h.atk = null; h.thrown = false; h.ai = 'stagger'; h.aT = t; h.open = t + .4; h.Vv[0].addScaledVector(h.F, -1.5); if (Math.hypot(h.x - pl.x, h.z - pl.z) < 12) { snd.thud(); G.shake = Math.max(G.shake, .15); } }
function lieDown(h, dt) { h.downT -= dt; h.m = h.downT > .4 ? .03 : .25; h.crouchT = 1; h.cower = .55; h.ai = 'stagger'; h.aT = .3; h.atk = null; h.mv.multiplyScalar(.7); const k = Math.min(1, dt * 4); h.x = lerp(h.x, h.P[2].x, k); h.z = lerp(h.z, h.P[2].z, k); pose6(h, [-.4, .3, .3, -.5, .1, .8]); if (h.downT <= 0) { h.crouchT = 0; h.m = .45; } }
const helmGeo = new THREE.SphereGeometry(.13, 12, 7, 0, 6.3, 0, 1.6).scale(.95, 1.35, 1.05), helmMat = new THREE.MeshStandardMaterial({ color: '#969ca2', roughness: .5, metalness: .6, side: THREE.DoubleSide });
function loseHelm(h, dir) { if (!h.hmesh || !h.hmesh.visible) return; h.hmesh.visible = false; h.helm = null; const m = new THREE.Mesh(helmGeo, helmMat); m.castShadow = true; m.position.copy(h.P[0]); LS.add(m); bits.push({ m, v: dir.clone().multiplyScalar(2.6).add(V(0, 2.8, 0)), s: rand(5, 11), t: 0, on: 1 }); snd.clang(); if (bits.length > 10) { const b = bits.shift(); b.m.parent && b.m.parent.remove(b.m); } }
function flyBits(dt) { for (const b of bits) { if (!b.on) continue; b.t += dt; b.v.y -= 10 * dt; b.m.position.addScaledVector(b.v, dt); b.m.rotation.x += b.s * dt; b.m.rotation.z += b.s * .6 * dt; const g = floorY(b.m.position.x, b.m.position.z) + .05; if (b.m.position.y < g) { b.m.position.y = g; b.v.y *= -.35; b.v.x *= .6; b.v.z *= .6; b.s *= .5; if (b.t > 2 || Math.abs(b.v.y) < .4) b.on = 0; } } }
function freeLodge(rip) { if (!lodge) return; const h = lodge.h; lodge = null; h.cd = .4; snd.pull(); G.shake = .35; if (rip && !h.dead) { h.shieldHp = 0; h.ai = 'stagger'; h.aT = .9; h.open = 1; snd.wood(); } else { h.ai = 'stagger'; h.aT = .4; } }
function lodgeTick(dt) { // your blade is in his shield: wrench it out, or kick
  if (!lodge) return; const { h } = lodge; if (h.dead || !h.smesh || h.shieldHp <= 0 || pl.dead) { lodge = null; return; } lodge.t += dt; const e = a.copy(h.sc).sub(b.copy(pl.hilt).lerp(pl.tip, lodge.s)), l = e.length(); pl.tip.addScaledVector(e, .5); pl.vt.multiplyScalar(.5); h.ai = 'stagger'; h.aT = Math.max(h.aT, .25); h.atk = null; if (l > .15) { d.subVectors(pl.hilt, h.sc).setY(0).normalize(); h.kick.addScaledVector(d, dt * 9); pl.kick.addScaledVector(d, -dt * 4); }
  if (wrench > 1.5) freeLodge(Math.random() < .5); else if (lodge.t > 2.3 || l > 1.1) freeLodge(false);
}
function gripTick(dt) { // somebody has his hands on you
  const g = G.grip; if (!g) return; const h = g.h; if (h.dead || h.downT > 0 || h.mercy || pl.dead || G.talk || !foes.includes(h)) { G.grip = null; return; } g.t += dt; g.m = Math.max(0, g.m - dt * .16); h.ai = 'grip'; h.atk = null; const w = Math.atan2(h.x - pl.x, h.z - pl.z); pl.yaw += clamp(angDiff(w, pl.yaw), -5 * dt, 5 * dt); const sw = Math.sin(g.t * 5.2) * 1.5; pl.kick.addScaledVector(pl.L, sw * dt * 3); h.x = lerp(h.x, pl.x + pl.F.x * .72, dt * 9); h.z = lerp(h.z, pl.z + pl.F.z * .72, dt * 9); G.shake = Math.max(G.shake, .28); pl.m = Math.min(pl.m, .7); g.s = (g.s || 0) - dt; if (g.s < 0) { g.s = .5; snd.breath(.8); snd.step(4); }
  if (g.m >= 1) { G.grip = null; G.gripT = G.t + 9; h.kick.addScaledVector(pl.F, 5); knock(h, 1.7); snd.flesh(.4); G.throws = (G.throws || 0) + 1; } else if (g.t > 3) { G.grip = null; G.gripT = G.t + 14; h.ai = 'chase'; h.aT = .6; d.copy(pl.F).negate(); G.stumble = .8; hurtPlayer(15, pl.P[0].clone(), d.clone(), PARTS.find(q => q.n === 'head')); pl.kick.addScaledVector(d, 4); }
}
function tripTick(dt) { // the dead are in the way
  if (G.stumble > 0) G.stumble -= dt; if (G.slip > 0) G.slip -= dt * .3; if (!pl || pl.dead || pl.ride) return; G.tackle = Math.max(0, (G.tackle || 0) - dt); if (G.tackle > 0) for (const h of [...foes]) { const dx = h.x - pl.x, dz = h.z - pl.z, l = Math.hypot(dx, dz) || 1; if (l > 1.15 || (dx * pl.F.x + dz * pl.F.z) / l < .4) continue; G.tackle = 0; d.set(dx / l, 0, dz / l); h.kick.addScaledVector(d, h.boss ? 2 : 5); knock(h, 1.9); spill(h, .8, .6); G.stumble = .5; G.shake = .5; snd.flesh(.5); break; }
  if (G.slick && pl.spd > 4.2 && !(G.tripT > G.t) && Math.random() < dt * .22) { G.tripT = G.t + 4; G.stumble = .75; pl.kick.addScaledVector(pl.F, 3); G.shake = .4; snd.thud(); }
  if (pl.spd > 3.8 && !(G.tripT > G.t)) for (const c of corpses) if (c.deadT > .5 && Math.abs(c.P[2].x - pl.x) < .4 && Math.abs(c.P[2].z - pl.z) < .4) { G.tripT = G.t + 5; if (Math.random() < (G.wet ? .75 : .45)) { G.stumble = .75; pl.kick.addScaledVector(pl.F, 2); pl.mv.multiplyScalar(.2); pl.m = Math.min(pl.m, .6); G.shake = .5; snd.thud(); } break; }
}
function spill(h, p, t) { for (const o of [...foes]) if (o !== h && !(o.downT > 0) && Math.hypot(o.x - h.x, o.z - h.z) < 1.3) { o.kick.addScaledVector(d, 2.6); if (Math.random() < p) knock(o, t); else { o.ai = 'stagger'; o.aT = .5; o.atk = null; } } }

/* ---------- footwork: a quick step, and a boot in the chest ---------- */
// Breath: every swing, stab, kick and sidestep near an enemy costs some. Rest the blade and it comes back
let swingT = 9; const fresh = () => clamp((G.breath ?? 100) / 32, 0, 1) * (G.winded ? .6 : 1), arm = () => lerp(.38, 1, fresh());
const spend = n => { swingT = 0; if (G.god || !n) return; G.breath = Math.max(0, (G.breath ?? 100) - n * [.75, 1, 1.15][O.diff] * (ctl ? G.ease || 1 : .8)); if (G.breath <= 0 && !G.winded) { G.winded = true; snd.breath(1); if (!G.toldBreath) { G.toldBreath = 1; say('Your arms are lead. Let the blade rest.', 3); } } };
function breathTick(dt, run) { swingT += dt; const hot = foes.some(f => f.ai !== 'idle' && Math.abs(f.x - pl.x) + Math.abs(f.z - pl.z) < 8); if (hot && pl.armed && !pl.sheathed && !G.inspect && !stuck) { const sp = a.copy(pl.vt).sub(pl.mv).length(); if (sp > 3) spend(sp * 4.7 * dt * lerp(1.15, .85, clamp(G.skill, 0, 1)) * (pl.wtype === 'bigaxe' ? 1.5 : pl.wtype === 'axe' ? 1.25 : pl.wtype === 'dirk' ? .6 : 1)); if (mouseDown && thrustT === 0) spend(13); }
  if (swingT > .4) G.breath = Math.min(100, (G.breath ?? 100) + dt * (hot ? 30 : 60) * (1 + (G.fx ? G.fx.breath : 0) / 100) * (run && !pl.ride ? .45 : 1) * (pl.shUp > .5 ? .6 : 1)); if (G.winded && G.breath > 38) G.winded = false; if (G.breath < 38) { G.pant = (G.pant || 0) - dt; if (G.pant < 0) { G.pant = G.winded ? .85 : 1.25; snd.breath(G.winded ? 1 : .55); } } }
let dodgeT = 0, bootT = 0; const busyLegs = () => !pl || pl.dead || G.talk || pl.ride || searching() || G.took >= 0 || (!ctl && G.wake < 6.2);
function dodge() { if (busyLegs() || dodgeT > 0 || (G.winded && !(G.fx && G.fx.grey))) return; spend(G.fx && G.fx.grey ? 0 : 12); dodgeT = .8; let f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0); if (!f && !s) f = -1; if (G.grip) { G.grip.m += .2; return; } if (f > 0 && !s && (keys.ShiftLeft || keys.ShiftRight) && ctl) { G.tackle = .4; spend(18); } const l = Math.hypot(f, s); pl.kick.addScaledVector(pl.F, f / l * 7.4).addScaledVector(pl.L, -s / l * 7.4); snd.step(6); snd.swish(2.6); }
function boot() { if (G.grip) { G.grip.m += .3; snd.flesh(.25); G.shake = .4; return; } if (busyLegs() || bootT > 0 || G.winded) return; spend(15); bootT = 1; pl.bootT = .4; pl.booted = 0; snd.swish(3); }
function bootTick(dt) { dodgeT -= dt; bootT -= dt; if (!(pl.bootT > 0) || pl.booted || pl.bootT > .24) return; pl.booted = 1; let hit = 0; for (const h of [...foes]) { const dx = h.x - pl.x, dz = h.z - pl.z, l = Math.hypot(dx, dz) || 1; if (l > 1.95 || (dx * pl.F.x + dz * pl.F.z) / l < .55) continue; hit = 1; d.set(dx / l, 0, dz / l); h.kick.addScaledVector(d, (h.boss ? 2.4 : 6.2) * (1 + (G.fx ? G.fx.kick : 0) / 160)); h.hitImpulse(2, 1, .4, d, h.boss ? 2 : 5); const was = h.ai === 'stagger'; h.ai = 'stagger'; h.aT = h.boss ? .5 : 1.25; h.atk = null; h.open = 1.5; h.m = Math.min(h.m, h.boss ? .7 : .42); if (lodge && lodge.h === h) freeLodge(true); if (ctl && !h.boss && (was || Math.random() < .38)) knock(h, 1.5); if (h.hp > 8) h.hp -= 6; spill(h, ctl ? .45 : 0, .8); } if (hit) { snd.thud(); snd.flesh(.3); G.shake = .3; G.booted = (G.booted || 0) + 1; } }

/* ---------- hurting people ---------- */
const o1 = segOut(), a = V(), b = V(), c = V(), d = V(), n = V(), mv = V();
function wound(h, part, pt, dir, dmg, size, f, mine = true) {
  if (h.dead) { h.stain(pt, part.a, part.b, size * .7); blood.spray(pt, dir, 8, 1.6); h.hitImpulse(part.a, part.b, .5, dir, f * .6); h.asleep = false; h.deadT = Math.min(h.deadT, 4); return; }
  if (h.downT > 0) dmg *= 1.3; h.hp -= dmg; h.stain(pt, part.a, part.b, size); blood.spray(pt, dir, Math.round(14 + dmg * .5), 2.2 + dmg * .035); if (part.n === 'head' || part.n === 'torso') blood.spray(pt, a.copy(dir).negate(), 9, 1.4);
  h.hitImpulse(part.a, part.b, .5, dir, f * (h.boss ? .4 : 1)); h.m = Math.min(h.m, h.boss ? .72 : clamp(.62 - dmg / 160, .16, .6)); h.bleed = 2.5;
  if (!h.boss || dmg > 60) { h.ai = 'stagger'; h.aT = clamp(dmg / 70, .35, 1); h.atk = null; }
  if (h.yields && h.hp <= h.maxHp * h.yields) { h.hp = Math.max(1, h.maxHp * h.yields); const f = h.onYield; h.yields = 0; if (f) f(h); return; }
  if (ctl && G.onBreak && h.hp > 0 && !h.boss && !h.yields && h.side !== 'sax' && !h.mercy && !h.asked && h.hp < h.maxHp * .4) { h.asked = 1; if (G.onBreak(h, mine)) return; }
  if (ctl && part.n === 'head' && h.hp > 0 && h.helm) { const r = Math.random(); if (r < .4) loseHelm(h, dir); else if (r < .8) { h.blind = 2.6; h.ai = 'stagger'; h.aT = .5; } }
  if (h.hp <= 0) kill(h, dir, mine);
}
function kill(h, dir, mine = true) { if (h.side === 'sax' && G.onFall && G.onFall(h)) return; h.loot = rollLoot(h); h.die(); h.Vv.forEach((v, i) => v.addScaledVector(dir, i < 9 ? 1.6 : .3)); corpses.push(h); foes = foes.filter(x => x !== h); allies = allies.filter(x => x !== h); folk = folk.filter(x => x !== h); if (mine) { G.kills++; G.total = (G.total || 0) + 1; if (!ctl) G.skill = clamp(G.kills / 8, 0, 1); G.slow = h.boss ? 1.1 : .22; G.quiet = 2.2; if (G.fx && G.fx.wolf) { G.breath = 100; G.winded = false; } } if (G.onKill) G.onKill(h, mine); h.pool = 1; if (h.boss && !ctl) { say('He falls. Behind him, the ship.', 3); snd.thud(); } }
function hurtPlayer(dmg, pt, dir, part) {
  if (G.mode !== 'play' || G.god) return; dmg *= [.6, 1, 1.35][O.diff]; G.search = 0; if (ctl && G.fx) dmg *= 1 - G.fx.ward / 100; else if (pl.mail) dmg *= .68 * (1 - .1 * (G.mailUp || 0)); pl.hp -= dmg; G.hurtT = 0; G.shake = Math.min(1, G.shake + .6); pl.stain(pt, part.a, part.b, .06 + dmg * .002); blood.spray(pt, dir, 16, 2.4); pl.hitImpulse(part.a, part.b, .5, dir, 5); pl.m = Math.min(pl.m, .42); pl.kick.addScaledVector(dir, 2.4); snd.flesh(.9); stuck = null; if (ctl && part.n === 'head' && (pl.helm || (pl.kit && pl.kit.head)) && !(G.slip > 0) && Math.random() < .5) { G.slip = 1; snd.clang(); }
  if (G.onLowHp && pl.hp < 25) { pl.hp = 25; const f = G.onLowHp; G.onLowHp = null; f(); return; }
  if (pl.hp <= 0 && ctl && G.onLuck && G.onLuck()) { pl.hp = 30; G.slow = .5; return; }
  if (pl.hp <= 0) { pl.die(); pl.Vv.forEach(v => v.addScaledVector(dir, 1.5)); G.mode = 'dead'; G.deadT = 0; G.deaths++; hush(); tip(''); UI.dead = { a: ctl ? `${G.name} falls` : `${G.name} died in Kent`, b: ctl ? G.deadLine || 'Someone drags you out of the mud.' : 'Nobody wrote it down.' }; }
}
function retry() { UI.dead = null; if (ctl) return G.onDeath && G.onDeath(); G.mode = 'play'; load(Math.max(G.stage, G.armed ? 1 : 0)); if (G.stage === 1 && G.armed) { pl.place(0, 5.4, 0); } }

function bladeContacts(dt) { if (G.inspect) return; // your blade against everyone
  if (!pl.armed || pl.dead) return; const v = c.subVectors(pl.vt, d.set(0, 0, 0)), tipV = v.length(), stab = thrustT < .42 && thrust > .3;
  for (const h of [...foes, ...corpses, ...(ctl ? folk.filter(f => f.mercy) : [])]) {
    if (h === pl || (stuck && stuck.h === h) || Math.abs(h.x - pl.x) + Math.abs(h.z - pl.z) > 6) continue; h.cd -= dt;
    if (lodge && lodge.h === h) continue; if (!h.dead && h.smesh && h.shieldHp > 0 && !(h.open > 0)) { // shield in the way?
      const t = pl.tip.clone().sub(h.sc), dn = t.dot(h.sn), hn = pl.hilt.clone().sub(h.sc).dot(h.sn), ct = hn > 0 && dn < .05 ? pl.hilt.clone().lerp(pl.tip, clamp(hn / Math.max(.01, hn - dn), 0, 1)).sub(h.sc) : null; if (ct && dn > -.75 && ct.length() < .41) { if (h.cd <= 0 && tipV > 3) { h.cd = .3; snd.wood(); h.shieldHp -= (tipV > 8 || stab ? 1.4 : 1) * (pl.wtype === 'axe' || pl.wtype === 'bigaxe' ? 1.9 : 1); h.hitImpulse(5, 7, .8, n.copy(h.sn).negate(), 3); pl.vt.multiplyScalar(-.35); pl.vh.multiplyScalar(.3); G.shake = .25; thrustT = 1; if (h.shieldHp <= 0) { h.ai = 'stagger'; h.aT = .9; h.m = .5; snd.wood(); if (!ctl) say('His shield breaks.', 1.4); } else if (ctl && !lodge && Math.random() < (stab ? .5 : tipV > 8 ? .3 : 0)) { lodge = { h, t: 0, s: clamp(hn / Math.max(.01, hn - dn), .35, 1) }; wrench = 0; snd.thud(); return; } } else pl.tip.addScaledVector(h.sn, Math.min(.09, .05 - dn)); continue; }
    }
    let best = null, bd = 1; for (const q of PARTS) { const r = q.r * h.S, dd = segSeg(a.copy(pl.hilt).lerp(pl.tip, .16), pl.tip, h.P[q.a], h.P[q.b], o1); if (dd < r * r) { const k = Math.sqrt(dd) / r - q.m * .25; if (k < bd) { bd = k; best = { q, s: o1.s, t: o1.t, a: o1.a.clone(), b: o1.b.clone() }; } } }
    if (!best) { h.touch = false; continue; } const { q } = best, pv = n.copy(pl.vh).lerp(pl.vt, best.s), sp = pv.length(), dir = pv.clone().normalize();
    b.subVectors(pl.tip, pl.hilt).normalize();
    if (stab && best.s > .55 && !h.dead && sp > 1.5 && (h.cd <= 0) && dir.dot(b) > .35) { // the point goes in
      const mail = h.mail && q.n === 'torso', dmg = (q.n === 'head' ? 150 : q.n === 'torso' ? (mail ? 62 : 96) : 48) * (.85 + G.skill * .25) * (1 + .12 * (G.bladeUp || 0) + (ctl && G.fx ? G.fx.cut : 0) / 100) * HAND[pl.wtype].s * (1 - (G.rust || 0) / 100) * lerp(.4, 1, fresh()); h.cd = .5; if (!h.dead) G.breath = Math.min(100, G.breath + 4); snd.flesh(1.1); G.slow = .12; G.shake = .3; pl.bloodyBlade(.7); pl.bloodyBlade(.95); pl.splash(2);
      wound(h, q, best.b, b.clone(), dmg, .13, 3.2); stuck = { h, q, t: clamp(best.t, .1, .9), time: 0, dir: b.clone() }; h.held = true; blood.spray(best.b.clone().addScaledVector(b, .2), b.clone(), 14, 2.8, .3); return;
    }
    if (sp > 3.6 && h.cd <= 0 && !(thrustT < .25)) {
      const mail = h.mail && q.n === 'torso' ? .55 : h.helm && q.n === 'head' ? .6 : 1; let dmg = clamp((sp - 2.4) * 8.2, 8, 74) * q.m * mail * (1 + .12 * (G.bladeUp || 0) + (ctl && G.fx ? G.fx.cut : 0) / 100) * HAND[pl.wtype].d * (1 - (G.rust || 0) / 100) * lerp(.4, 1, fresh()); if (!h.dead) G.breath = Math.min(100, G.breath + 2.5); h.cd = h.dead ? .5 : .26; snd.flesh(clamp(sp / 9, .5, 1.1)); if (mail < 1) snd.clang(); G.slow = .07; G.shake = clamp(sp * .03, .1, .35);
      if (G.heat >= 1) dmg *= 1.15; wound(h, q, best.b, dir, dmg, clamp(.05 + dmg * .0013, .06, .15), sp * .45); pl.bloodyBlade(best.s); if (sp > 6) pl.splash(1); pl.vt.multiplyScalar(.45); pl.vh.multiplyScalar(.6); h.touch = true;
    } else if (h.cd <= 0 && !h.touch && !h.dead) { n.subVectors(best.a, best.b); const l = n.length() || 1; n.divideScalar(l); const p = q.r * h.S - l; pl.tip.addScaledVector(n, p * .7); pl.vt.addScaledVector(n, 1.2); }
  }
}
function heldOnBlade(dt) { // the blade is stuck in someone until you pull it out
  if (!stuck) return; const { h, q } = stuck; stuck.time += dt; const p = a.copy(pl.hilt).lerp(pl.tip, .7), at = b.copy(h.P[q.a]).lerp(h.P[q.b], stuck.t), e = p.clone().sub(at), l = e.length(); if (l > .3) e.multiplyScalar(.3 / l);
  const k = h.dead ? .3 : .16; h.P[q.a].addScaledVector(e, k * (1 - stuck.t) * 1.5); h.P[q.b].addScaledVector(e, k * stuck.t * 1.5); pl.tip.addScaledVector(e, -.22); pl.vt.multiplyScalar(.9); h.m = Math.min(h.m, .35); if (!h.dead) { h.ai = 'stagger'; h.aT = .5; }
  if (Math.random() < dt * 26) blood.spray(at, V(0, -.6, 0), 1, 1.2, .3);
  if ((!mouseDown && stuck.time > .22) || l > .9 || stuck.time > 2.4) { snd.pull(); blood.spray(at, stuck.dir.clone().negate(), 26, 2.6, .35); h.held = false; h.cd = .35; if (!h.dead) { h.hp -= 12; if (h.hp <= 0) kill(h, stuck.dir); } h.hitImpulse(q.a, q.b, .5, stuck.dir, -1.6); stuck = null; pl.vt.addScaledVector(pl.F, -4); pl.vh.addScaledVector(pl.F, -3); }
}

/* ---------- the Danes ---------- */
const SW = { // left, up, forward: hilt position then blade direction, for wind-up, middle and end
  over: [[-.22, 1.72, -.05, 0, .55, -.83], [-.12, 1.6, .45, .05, .75, .66], [-.02, 1.0, .6, .1, -.5, .86]],
  side: [[-.52, 1.4, -.1, -.75, .3, -.55], [-.2, 1.25, .55, -.25, .05, .97], [.38, 1.1, .4, .9, -.15, .3]],
  back: [[.38, 1.35, .1, .7, .45, -.5], [.05, 1.25, .58, .25, .05, .97], [-.5, 1.1, .3, -.9, -.15, .4]],
  stab: [[-.28, 1.15, -.28, .1, .03, 1], [-.2, 1.2, .2, .07, .03, 1], [-.08, 1.25, .66, .04, .02, 1]], guard: [-.24, 1.08, .32, .12, .85, .5] };
function pose6(h, p) { h.at(h.th, p[0], p[1], p[2]); d.set(h.L.x * p[3] + h.F.x * p[5], p[4], h.L.z * p[3] + h.F.z * p[5]).normalize(); h.tt.copy(h.th).addScaledVector(d, h.wlen); }
const mix6 = (p, q, t) => p.map((v, i) => lerp(v, q[i], t));
const hostile = (a, b) => a.side !== b.side && !a.dead && !b.dead && (a.side === 'sax' || b.side === 'sax' || !!G.feud);
function choose(h) { if (h.free1 && G.standoff > 0) return pl; // who to fight: the nearest enemy that isn't already crowded
  let best = null, bs = 1e9; const try1 = (t, bias) => { if (!hostile(h, t)) return; let n = 0; for (const o of foes) if (o !== h && o.tgt === t) n++; for (const o of allies) if (o !== h && o.tgt === t) n++; const e = Math.hypot(t.x - h.x, t.z - h.z) + n * 1.7 + bias; if (e < bs) { bs = e; best = t; } };
  if (h.side !== 'sax' && !pl.dead) try1(pl, allies.length ? 2.4 : 0); for (const t of foes) if (t !== h) try1(t, 0); if (h.side !== 'sax') for (const t of allies) try1(t, 0); return best;
}
function throwSpear(h, t) { const m = new THREE.Mesh(javGeo, javMat); m.castShadow = true; LS.add(m); const p = h.tip.clone(), to = t.P[1].clone().lerp(t.P[2], .35), dd = p.distanceTo(to), T = dd / 14; shots.push({ m, p, v: to.sub(p).divideScalar(T).add(V(0, 2.5 * T, 0)), side: h.side, h, life: 12, on: true }); snd.swish(7); }
const javGeo = new THREE.CylinderGeometry(.012, .012, 1.3, 5), javMat = new THREE.MeshStandardMaterial({ color: '#6a4a2e', roughness: .9 }), yUp = V(0, 1, 0);
function flyShots(dt) {
  for (let i = shots.length; i--;) { const s = shots[i]; s.life -= dt; if (s.life < 0) { LS.remove(s.m); shots.splice(i, 1); continue; } if (!s.on) continue;
    for (let k = 0; k < 3 && s.on; k++) { const e = dt / 3; s.v.y -= 5 * e; s.p.addScaledVector(s.v, e); const dir = d.copy(s.v).normalize(), tail = a.copy(s.p).addScaledVector(dir, -.5);
      if (s.side !== 'sax' && pl.armed && !pl.dead && segSeg(tail, s.p, b.copy(pl.hilt).lerp(pl.tip, .1), pl.tip, o1) < .02) { snd.clang(); sparks(o1.a); s.v.multiplyScalar(-.2); s.v.y = 1.5; s.side = 'none'; G.shake = .2; }
      const L = s.side === 'none' ? [] : s.side === 'sax' ? foes : [...(pl.dead ? [] : [pl]), ...allies, ...(G.feud ? foes.filter(f => f.side !== s.side) : [])];
      for (const t of L) { if (Math.abs(t.x - s.p.x) + Math.abs(t.z - s.p.z) > 1.6) continue; if (t.smesh && t.shieldHp > 0 && s.p.distanceTo(t.sc) < .45) { snd.wood(); t.shieldHp -= 1; s.on = false; s.life = 0; break; } const q = PARTS.find(q => segSeg(tail, s.p, t.P[q.a], t.P[q.b], o1) < (q.r + .02) ** 2); if (q) { if (t === pl) hurtPlayer(26 * (q.n === 'head' ? 1.3 : q.n === 'torso' ? 1 : .7), o1.b.clone(), dir.clone(), q); else { wound(t, q, o1.b.clone(), dir.clone(), 38 * q.m, .1, 3, false); snd.flesh(.4); } s.on = false; s.life = 0; break; } }
      const g = floorY(s.p.x, s.p.z); if (s.on && s.p.y < g + .02) { s.on = false; s.p.y = g + .02; } if (s.on && blocked(s.p.x, s.p.y, s.p.z, 0)) s.on = false;
      s.m.position.copy(s.p).addScaledVector(dir, -.62); s.m.quaternion.setFromUnitVectors(yUp, dir); } }
}
function brain(h, dt) {
  if (ctl) { h.pickT = (h.pickT || 0) - dt; if (h.pickT < 0 || !h.tgt || h.tgt.dead) { h.pickT = rand(.4, .8); h.tgt = choose(h); } } else h.tgt = pl;
  h.aT -= dt * (1 + .7 * (G.heat || 0)); h.m = Math.min(1, h.m + dt * (h.boss ? 1.6 : .85)); mv.set(0, 0, 0); let T = h.tgt; h.open = Math.max(0, (h.open || 0) - dt); if (h.blind > 0) h.blind -= dt; if (h.downT > 0) return lieDown(h, dt); if (h.cower > 0 && ctl) h.cower = Math.max(0, h.cower - dt * 1.6); if (h.ai === 'grip') { if (!G.grip || G.grip.h !== h) { h.ai = 'chase'; h.aT = .5; } h.mv.set(0, 0, 0); h.yaw += clamp(angDiff(Math.atan2(pl.x - h.x, pl.z - h.z), h.yaw), -8 * dt, 8 * dt); h.lean = .25; pose6(h, [-.2, 1.42, .5, .5, .1, .6]); return; }
  if (ctl && h.spd > 2.3 && !(h.tripT > G.t) && h.ai !== 'idle') for (const c of corpses) if (c.deadT > .5 && Math.abs(c.P[2].x - h.x) < .42 && Math.abs(c.P[2].z - h.z) < .42) { h.tripT = G.t + 7; if (Math.random() < (G.wet ? .5 : .28)) knock(h, 1); break; }
  if (G.slick && h.spd > 3 && Math.random() < dt * .1) knock(h, .8);
  if (G.standoff > 0 && ctl && !h.free1 && h.side !== 'spar' && h.ai !== 'idle' && h.ai !== 'stagger') { const q = T || pl, k = Math.max(0, Math.sin(G.t * 5 + (h.side === 'sax' ? 0 : 3) + h.ph * .12)); h.atk = null; h.ai = 'chase'; h.mv.multiplyScalar(.7); h.yaw += clamp(angDiff(h.side === 'sax' ? (h.line1 || 0) : Math.atan2(q.x - h.x, q.z - h.z), h.yaw), -3 * dt, 3 * dt); h.lean = .06 + k * .05; pose6(h, mix6(SW.guard, SW.over[0], k * .8)); return; }
  const wall = h.side === 'sax' && h.post && G.order === 'wall';
  if (wall && h.ai !== 'stagger' && (!T || Math.hypot(T.x - h.x, T.z - h.z) > 2.2)) { // hold the line
    const ex = h.post[0] - h.x, ez = h.post[1] - h.z, l = Math.hypot(ex, ez); if (l > .22) mv.set(ex / l, 0, ez / l).multiplyScalar(clamp(l * 3, .5, 5)); const w = T && Math.hypot(T.x - h.x, T.z - h.z) < 12 && Math.cos(angDiff(Math.atan2(T.x - h.x, T.z - h.z), G.wallYaw)) > .3 ? Math.atan2(T.x - h.x, T.z - h.z) : G.wallYaw; h.yaw += clamp(angDiff(l > 2 ? Math.atan2(ex, ez) : w, h.yaw), -6 * dt, 6 * dt); h.ai = 'chase'; h.atk = null; h.crouchT = l < .5 ? .25 : 0; h.lean = lerp(h.lean, .08, dt * 5); pose6(h, SW.guard); h.mv.lerp(mv, 1 - Math.exp(-dt * 8)); return; }
  if (h.side === 'sax' && !wall) h.crouchT = 0; if (h.side === 'sax' && G.order === 'follow' && !h.hold && T && Math.hypot(T.x - pl.x, T.z - pl.z) > 8) T = null; if (h.bleed > 0) { h.bleed -= dt; if (Math.random() < dt * 9) blood.spray(h.P[2], V(0, -1, 0), 1, .5, .4); }
  if (!T) { // nobody to fight: allies keep near you, the rest stand
    if (h.ai !== 'stagger' || h.aT <= 0) { h.ai = h.ai === 'idle' ? 'idle' : 'chase'; h.atk = null; pose6(h, SW.guard); if (h.side === 'sax' && !h.hold) { const tx = pl.x - pl.F.x * 1.6 + pl.L.x * h.slot, tz = pl.z - pl.F.z * 1.6 + pl.L.z * h.slot, ex = tx - h.x, ez = tz - h.z, l = Math.hypot(ex, ez); if (l > 1.2) { mv.set(ex / l, 0, ez / l).multiplyScalar(clamp(l, .8, 4.6)); h.yaw += clamp(angDiff(Math.atan2(ex, ez), h.yaw), -5 * dt, 5 * dt); } else h.yaw += clamp(angDiff(pl.yaw, h.yaw), -2 * dt, 2 * dt); } } h.mv.lerp(mv, 1 - Math.exp(-dt * 7)); return; }
  const wp = W.way && W.way(h, T), dx = T.x - h.x, dz = T.z - h.z, ds = Math.hypot(dx, dz) || .01, want = Math.atan2(dx, dz) + (h.blind > 0 ? Math.sin(G.t * 3 + h.ph) * 1.1 : 0); let turn = 5; const e = h.e || {};
  const reach = (h.boss ? 2.05 : h.wtype === 'spear' ? 2.3 : 1.62) - (e.quick ? .12 : 0), spd = (h.boss ? (h.hp < h.maxHp * .5 ? 4.1 : 3.1) : (e.slow && G.armed ? 2 : e.quick ? 3.7 : 2.75) * (1 + .2 * (G.heat || 0))) * (T.spd > 4 || T.ride ? 1.55 : 1) * (h.side === 'sax' && G.charge > 0 ? 1.45 : 1);
  if (h.ai === 'idle') {
    if (e.loot) h.twist = Math.sin(G.t * 3) * .5; const see = e.see || (T === pl && pl.crouchT ? 4.6 : pl.armed ? 11 : 8.5), front = Math.cos(angDiff(want, h.yaw));
    if (G.mode === 'play' && (ds < see * (T === pl && ctl && G.fx ? 1 - G.fx.quiet / 100 : 1) * (front > 0 ? 1 : .5) || foes.some(f => f !== h && f.wave === h.wave && f.ai !== 'idle'))) { h.ai = 'chase'; h.crouchT = 0; h.twist = 0; h.aT = h.warm; if (h.boss) { snd.horn(); say(h.bossLine || 'A giant with a wolf\'s skin on his back. He is smiling.', 3.4); } } pose6(h, e.loot ? [-.3, .8, .2, -.2, -.6, .7] : SW.guard); if (e.walk) { const w = e.walk[e.wi || 0], ex = w[0] - h.x, ez = w[1] - h.z, l = Math.hypot(ex, ez) || 1; e.wt = (e.wt || 0) + dt; if (l < 2.5 || e.wt > 40) { e.wi = ((e.wi || 0) + 1) % e.walk.length; e.wt = 0; } h.mv.lerp(mv.set(ex / l, 0, ez / l).multiplyScalar(1.35), .1); h.yaw += clamp(angDiff(Math.atan2(ex, ez), h.yaw), -2 * dt, 2 * dt); } else h.mv.multiplyScalar(.8); return;
  }
  if (h.march && h.ai === 'chase' && ds > 2.3 && !wp) { if (ds > 26 || T.spd > 5) h.march = 1; h.open = 0; const c = Math.cos(h.yaw); mv.set(dx / ds, 0, dz / ds).multiplyScalar(1.45); for (const f of foes) if (f !== h && f.march) { const ex = h.x - f.x, ez = h.z - f.z, q = Math.hypot(ex, ez); if (q < .85 && q > .01) { mv.x += ex / q; mv.z += ez / q; } } h.crouchT = .3; h.lean = .1; h.yaw += clamp(angDiff(want, h.yaw), -3 * dt, 3 * dt); pose6(h, SW.guard); h.mv.lerp(mv, 1 - Math.exp(-dt * 7)); return; }
  if (h.ai === 'stagger') { if (h.aT <= 0) { h.ai = 'chase'; h.aT = rand(.1, .5); } h.lean = lerp(h.lean, -.2, dt * 6); pose6(h, [-.4, .95, .2, -.4, .3, .8]); if (h.caught > 0) { h.caught -= dt; if (pl.smesh && pl.shieldHp > 0 && T === pl && ds < 2.6) { h.tt.copy(pl.sc); h.th.copy(pl.sc).addScaledVector(h.F, -h.wlen); h.th.y += .1; pl.kick.addScaledVector(h.F, Math.sin(G.t * 11) * dt * 14); } } }
  else if (h.ai === 'rush') { turn = 7; h.lean = lerp(h.lean, .4, dt * 8); mv.copy(h.F).multiplyScalar(5.2); pose6(h, [-.35, 1.2, .3, -.3, .5, .7]); if (h.aT <= 0 || T !== pl) { h.ai = 'chase'; h.aT = .5; } else if (ds < .95 && !G.grip && !pl.ride) { G.grip = { h, t: 0, m: 0 }; h.ai = 'grip'; stuck = null; mouseDown = false; snd.flesh(.3); snd.thud(); } }
  else if (h.ai === 'attack') {
    const A = SW[h.atk], w = h.wind, s = h.swing; h.atkT += dt; turn = h.atkT < w * .8 ? 4 : .6; h.lean = lerp(h.lean, .12, dt * 8);
    if (h.atkT < w) pose6(h, mix6(SW.guard, A[0], smooth(h.atkT / w / .75)));
    else if (h.atkT < w + s) { const t = (h.atkT - w) / s; pose6(h, t < .5 ? mix6(A[0], A[1], t * 2) : mix6(A[1], A[2], t * 2 - 1)); if (!h.thrown) mv.copy(h.F).multiplyScalar(ds > reach * .62 ? (h.boss ? 4 : 2.6) : 0); if (!h.sw) { h.sw = 1; if (h.thrown) { h.done = true; throwSpear(h, T); } else if (T === pl || ds < 9) snd.swish(h.boss ? 3 : T === pl ? 6 : 2); } }
    else if (h.atkT < w + s + .42) pose6(h, A[2]); else { h.ai = 'chase'; h.combo = (h.combo || 0) + 1; h.aT = h.boss ? (h.combo % 3 ? .12 : 1.3) : e.quick ? rand(.9, 1.7) : rand(.5, 1.4); h.back = e.quick ? .8 : 0; h.atk = null; h.thrown = false; }
  } else {
    h.lean = lerp(h.lean, .05, dt * 5); pose6(h, SW.guard); const heat = G.heat || 0, cap = heat >= 1 && allies.length ? 3 : 2; let busy = 0; for (const f of foes) if (f.ai === 'attack' && f.tgt === T && !f.thrown) busy++; h.back = Math.max(0, (h.back || 0) - dt); const go = (x, z, v) => { const ex = x - h.x, ez = z - h.z, l = Math.hypot(ex, ez) || 1; mv.set(ex / l, 0, ez / l).multiplyScalar(v); };
    if (G.mode !== 'play') { if (ds < 3) turn = 1; }
    else if (e.jav > 0 && ds > 4.5 && ds < 15 && h.aT <= 0 && !wp) { h.ai = 'attack'; h.thrown = true; e.jav--; h.atkT = 0; h.sw = 0; h.done = false; h.atk = 'over'; h.wind = 1; h.swing = .24; }
    else if (h.back > 0) mv.set(-dx / ds, 0, -dz / ds).multiplyScalar(3.4).add(d.set(-dz / ds, 0, dx / ds).multiplyScalar(1.4 * h.side2));
    else if (wp) go(wp.x, wp.z, spd);
    else if (ds > reach) { const slot = busy >= cap && ds < 3.4; if (!slot) go(T.x, T.z, spd * (ds > 5 ? 1.15 : .8)); else mv.set(-dz / ds, 0, dx / ds).multiplyScalar(h.side2); }
    else if (ctl && T === pl && h.aT <= 0 && !h.boss && h.side !== 'spar' && h.wtype !== 'spear' && !G.grip && !(G.gripT > G.t) && Math.random() < .16) { h.ai = 'rush'; h.aT = .9; G.gripT = G.t + 6; }
    else if (h.aT <= 0 && busy < cap) { h.ai = 'attack'; h.atkT = 0; h.sw = 0; h.done = false; h.thrown = false; h.atk = h.wtype === 'spear' ? 'stab' : ['over', 'side', 'back'][Math.floor(rand(0, 2.99))]; h.wind = h.boss ? .66 : e.slow ? .95 : e.quick ? rand(.46, .58) : rand(.62, .8) - heat * .12; h.swing = h.boss ? .27 : .26; }
    else if (ds < reach * .6) mv.set(-dx / ds, 0, -dz / ds).multiplyScalar(1.3); else mv.set(-dz / ds, 0, dx / ds).multiplyScalar(.55 * h.side2);
    for (const l of [foes, allies]) for (const f of l) if (f !== h) { const ex = h.x - f.x, ez = h.z - f.z, q = Math.hypot(ex, ez); if (q < 1.3 && q > .01) { mv.x += ex / q * 1.6; mv.z += ez / q * 1.6; } }
  }
  if (wall && h.ai === 'chase') { mv.set(h.post[0] - h.x, 0, h.post[1] - h.z).multiplyScalar(3); if (mv.length() > 3) mv.setLength(3); }
  // walked into something: step around it
  if (mv.lengthSq() > 1.5 && h.ai === 'chase') { const mvd = Math.hypot(h.x - (h.lx ?? h.x + 9), h.z - (h.lz ?? 0)); h.jam = mvd < mv.length() * dt * .35 ? (h.jam || 0) + dt : Math.max(0, (h.jam || 0) - dt * 2); if (h.jam > .3) { h.jam = 0; h.goR = rand(.6, 1.3); if (Math.random() < .4) h.side2 *= -1; } } h.lx = h.x; h.lz = h.z;
  if (h.goR > 0 && h.ai === 'chase') { h.goR -= dt; const l = mv.length() || 2.5; mv.set(mv.x * .25 - dz / ds * h.side2 * l, 0, mv.z * .25 + dx / ds * h.side2 * l); }
  h.yaw += clamp(angDiff(want, h.yaw), -turn * dt, turn * dt); h.mv.lerp(mv, 1 - Math.exp(-dt * 9));
}
function shieldUp(h) { return pl.smesh && pl.shieldHp > 0 && (pl.shUp || 0) > .55 && Math.cos(angDiff(Math.atan2(h.x - pl.x, h.z - pl.z), pl.yaw)) > .25; }
function foeBlade(h) { // a weapon against your blade, then a body
  if (h.ai !== 'attack' || h.done || h.thrown || h.atkT < h.wind || h.atkT > h.wind + h.swing + .06) return; const from = a.copy(h.hilt).lerp(h.tip, .35), T = h.tgt; if (!T || T.dead) return;
  if (h.side !== 'sax' && pl.armed && !stuck && segSeg(from, h.tip, b.copy(pl.hilt).lerp(pl.tip, .1), pl.tip, o1) < (h.boss ? .02 : .034)) { h.done = true; snd.clang(); sparks(o1.a); pl.vt.addScaledVector(h.vt, .35); G.shake = .3; h.ai = 'stagger'; h.aT = h.boss ? .45 : .85; h.m = .7; h.vt.multiplyScalar(-.3); if (h.boss) pl.kick.addScaledVector(h.F, 3); G.parry = (G.parry || 0) + 1; G.breath = Math.min(100, (G.breath ?? 100) + 14); return; }
  const base = h.boss ? 40 : h.wtype === 'axe' ? 29 : h.wtype === 'dirk' ? 17 : 24;
  for (const q of PARTS) if (segSeg(from, h.tip, T.P[q.a], T.P[q.b], o1) < (q.r + .035) ** 2) { h.done = true; const k = base * (q.n === 'head' ? 1.25 : q.n === 'torso' ? 1 : .7), dir = h.vt.clone().normalize();
    if (T === pl && shieldUp(h)) { pl.shieldHp -= h.boss ? 2 : 1; snd.wood(); G.shake = .4; pl.hitImpulse(5, 7, .8, dir, 3); pl.kick.addScaledVector(h.F, h.boss ? 3.4 : 1.4); h.ai = 'stagger'; h.aT = h.boss ? .3 : .6; if (ctl && !h.boss && pl.shieldHp > 0 && h.wtype !== 'spear' && Math.random() < .4) { h.caught = h.aT = 1.6; h.open = 1.7; snd.thud(); } if (pl.shieldHp <= 0) { G.shield = null; got('Your shield breaks'); snd.wood(); } } else if (T === pl) { h.bloodyBlade(.9); hurtPlayer(k, o1.b.clone(), dir, q); } else { const near = Math.hypot(T.x - pl.x, T.z - pl.z) < 9, facing = Math.cos(angDiff(Math.atan2(h.x - T.x, h.z - T.z), T.yaw)) > .2; const held = T.post && G.order === 'wall'; T.by = h; if (facing && T.shieldHp > 0 && Math.random() < (held ? .84 : .55)) { T.shieldHp -= held ? .14 : .5; if (held) { h.ai = 'stagger'; h.aT = .45; } if (near) snd.wood(); T.hitImpulse(5, 7, .8, dir, 2); } else if (facing && Math.random() < .22) { if (near) snd.clang(); sparks(o1.a); h.ai = 'stagger'; h.aT = .5; } else { h.bloodyBlade(.9); if (near) snd.flesh(.35); wound(T, q, o1.b.clone(), dir, k * (ctl ? .62 : 1) * (T.mail ? .8 : 1.1) * (h.man ? .62 + .12 * Math.min(3, (h.man.b || 0) / 2) : 1) * (h.man && G.fx && G.fx.king ? 1.25 : 1), .1, 3, false); } } return; }
}
const spk = Array.from({ length: 26 }, () => ({ v: V(), l: 0 })), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(26 * 3).fill(-99), 3)); const spt = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), r = x.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(.3, 'rgba(255,214,140,.9)'); r.addColorStop(1, 'rgba(255,120,30,0)'); x.fillStyle = r; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })(), spa = new THREE.PointsMaterial({ color: '#ffd9a0', map: spt, size: .03, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }); spa.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <logdepthbuf_vertex>', 'gl_PointSize = min(gl_PointSize, scale * .022);\n#include <logdepthbuf_vertex>'); }; // round embers, never big in your face
const spm = new THREE.Points(sg, spa); spm.frustumCulled = false; scene.add(spm);
function sparks(p) { const q = sg.attributes.position; spk.forEach((s, i) => { s.l = rand(.12, .4); s.v.set(rand(-3, 3), rand(0, 4), rand(-3, 3)); q.setXYZ(i, p.x, p.y, p.z); }); }

/* ---------- movement ---------- */
const ray = new THREE.Raycaster(), nd = new THREE.Vector2();
function move(h, dt) {
  const ox = h.x, oz = h.z, oy = h.gy; h.x += (h.mv.x + h.kick.x) * dt; h.z += (h.mv.z + h.kick.z) * dt; h.kick.multiplyScalar(Math.exp(-dt * 6)); collide(h, h.ride ? .62 : .3 * h.S);
  if (W.clampPos) W.clampPos(h); else { const onDock = Math.abs(h.x - DOCK_X) < 1.6; if (h.z > 110.5 && onDock && h.z > SHORE - 1) h.x = clamp(h.x, DOCK_X - 1.25, DOCK_X + 1.25); else if (h.z > SHORE - .5) h.z = SHORE - .5; h.z = clamp(h.z, -5.5, 126); h.x = clamp(h.x, -22, 22); } h.pose(dt); return V(h.x - ox, h.gy - oy, h.z - oz);
}
function control(dt) {
  const busy = G.took >= 0 || G.wake < 6.2 || G.talk || searching(); searchTick(dt); pl.shUp = lerp(pl.shUp || 0, shieldKey && pl.smesh && pl.shieldHp > 0 && !busy ? 1 : 0, 1 - Math.exp(-dt * 11)); const w = innerWidth / innerHeight; let tr = (keys.ArrowRight ? 1.9 : 0) - (keys.ArrowLeft ? 1.9 : 0); if (!locked() && !test && Math.abs(cur.x) > w * .88) tr += Math.sign(cur.x) * 1.4 * O.look; // no mouse lock: the screen's edge turns you
  if (!busy) pl.yaw -= tr * dt + (G.turn || 0); G.turn = 0;
  let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0); if (busy) f = s = 0; const l = Math.hypot(f, s) || 1, run = (keys.ShiftLeft || keys.ShiftRight) && f > 0; pl.crouchT = keys.KeyC || keys.ControlLeft || searching() ? 1 : 0; if (searching() && G.body) { const q = G.body.P[2]; pl.yaw += clamp(angDiff(Math.atan2(q.x - pl.x, q.z - pl.z), pl.yaw), -4 * dt, 4 * dt); }
  bootTick(dt); breathTick(dt, run); if (pl.ride) pl.ride.steer(busy ? 0 : f, busy ? 0 : run, dt); else {
  const sp = (pl.crouchT ? 1.5 : run ? (pl.armed ? 4.9 : 5.7) : 2.9 - (pl.shUp || 0) * .8) * (f < 0 ? .7 : 1) * lerp(.72, 1, clamp(pl.hp / 60, 0, 1)) * (stuck ? .5 : 1) * (1 + (ctl && G.fx ? G.fx.run : 0) / 100); mv.copy(pl.F).multiplyScalar(f / l * sp).addScaledVector(pl.L, -s / l * sp); pl.mv.lerp(mv, 1 - Math.exp(-dt * (f || s ? 14 : 30))); if (!f && !s && pl.mv.length() < .15) pl.mv.set(0, 0, 0); }
  pl.m = Math.min(1, pl.m + dt * 1.25); G.hurtT += dt; if (G.hurtT > 5 && pl.hp < 55 + (ctl && G.fx ? G.fx.heal : 0)) pl.hp = Math.min(100, pl.hp + dt * 5); if (ctl && G.fx && G.fx.rome && pl.smesh) pl.shieldHp = Math.max(pl.shieldHp, 5); if (pl.hp < 40) { G.hb = (G.hb || 0) - dt; if (G.hb < 0) { G.hb = .95; snd.heart(); if (pl.spd > .3) blood.decal(pl.x, pl.z, rand(.08, .2)); } }
  // the sword goes where your cursor is
  thrustT += dt; thrust = lerp(thrust, mouseDown && !G.talk && thrustT < 2.5 ? 1 : 0, 1 - Math.exp(-dt * (mouseDown ? 26 : 9))); if (!pl.armed) { pl.twist = 0; return; }
  nd.set(cur.x / w, cur.y); ray.setFromCamera(nd, cam); const o = ray.ray.origin, r = ray.ray.direction, sh = a.set(pl.x + pl.F.x * .05 - pl.L.x * .1, pl.gy + (1.36 - pl.crouch * .3), pl.z + pl.F.z * .05 - pl.L.z * .1), pd = lerp(1.25, 1.95, thrust) + (pl.ride ? .4 : 0); const den = r.dot(pl.F), k = den > .05 ? (sh.clone().addScaledVector(pl.F, pd).sub(o).dot(pl.F)) / den : 3; const p = b.copy(o).addScaledVector(r, k);
  if (thrust > .2) { let bt = null, bs = .42; for (const h of foes) for (const q of PARTS.slice(0, 2)) { const m = h.P[q.a].clone().lerp(h.P[q.b], .6), v = m.clone().sub(o), al = v.dot(r), off = v.addScaledVector(r, -al).length(); if (off < bs && m.distanceTo(sh) < 2.5) { bs = off; bt = m; } } if (bt) p.lerp(bt.addScaledVector(pl.F, .25), .85); }
  if (G.inspect) { pl.th.copy(cam.position).addScaledVector(pl.F, .5).addScaledVector(pl.L, -.3).add(n.set(0, -.15, 0)); pl.tt.copy(pl.th).addScaledVector(pl.L, .97).add(n.set(0, .1, 0)); pl.edge.set(0, 1, 0); pl.twist = 0; pl.hold = 1; return; }
  const v = c.subVectors(p, sh), len = v.length(), mx = lerp(1.42, 2, thrust) + (pl.ride ? .45 : 0); if (len > mx) v.multiplyScalar(mx / len); if (v.dot(pl.F) < .25) v.addScaledVector(pl.F, .25 - v.dot(pl.F)); const lx = v.dot(pl.L); pl.twist = clamp(-lx * .5 + thrust * .7, -1, 1);
  pl.th.copy(sh).addScaledVector(v, lerp(.36, .38, thrust)).addScaledVector(pl.L, -.07 * (1 - thrust)).addScaledVector(pl.F, .07); pl.th.y -= .07 * (1 - thrust); d.copy(sh).add(v).sub(pl.th).normalize(); pl.tt.copy(pl.th).addScaledVector(d, pl.wlen);
  n.copy(pl.vt).addScaledVector(d, -pl.vt.dot(d)); if (n.length() > 2.5) pl.edge.lerp(n.normalize(), .35); else pl.edge.lerp(n.set(0, -1, 0).addScaledVector(pl.F, .4), .06); if (pl.vt.length() > 7.5 && G.t - (G.sw || 0) > .28) { G.sw = G.t; snd.swish(pl.vt.length()); }
}
function follow(h, i, dt) {
  if (!h.follow) { if (!h.told && Math.hypot(h.x - pl.x, h.z - pl.z) < 9 && !foes.some(f => f.wave < h.f.stage && f.ai !== 'idle')) { h.told = true; say(h.f.n === 'Hild' ? 'Someone is still alive.' : h.f.n === 'Beorn' ? 'An old man, hiding by the cart.' : 'Someone by the graves. Breathing.', 2.4); } h.pose(dt); return V(); }
  h.cower = Math.max(0, h.cower - dt * 1.6); h.crouchT = foes.some(f => f.ai !== 'idle') ? .8 : .1; const tx = pl.x - pl.F.x * (1.5 + i * .9) + pl.L.x * (i % 2 ? .7 : -.7), tz = pl.z - pl.F.z * (1.5 + i * .9) + pl.L.z * (i % 2 ? .7 : -.7), dx = tx - h.x, dz = tz - h.z, l = Math.hypot(dx, dz), hot = foes.some(f => f.ai !== 'idle' && Math.hypot(f.x - pl.x, f.z - pl.z) < 7); mv.set(0, 0, 0); if (l > (hot ? 5 : .7)) mv.set(dx / l, 0, dz / l).multiplyScalar(clamp(l * 1.5, .8, 5)); h.mv.lerp(mv, 1 - Math.exp(-dt * 6)); if (h.mv.length() > .3) h.yaw += clamp(angDiff(Math.atan2(h.mv.x, h.mv.z), h.yaw), -6 * dt, 6 * dt); if (l > 16) { h.place(pl.x - pl.F.x * 5, pl.z - pl.F.z * 5, pl.yaw); return V(); } return move(h, dt);
}

/* ---------- the story ---------- */
function story(dt) {
  G.wake += dt; const use = G.use; G.use = false; let t = '';
  if (G.wake < 6.2) { pl.cower = clamp(1.25 - (G.wake - 3) * .5, 0, 1); pl.crouchT = pl.cower; return tip(''); } pl.cower = 0;
  if (G.stage === 0) { if (!G.o0) { G.o0 = 1; obj(); say('Ash on your tongue. No bells. No birds.', 3.4); }
    const nr = pl.z > .9 && Math.abs(pl.x) < 1.3; if (G.door === 0 && nr) { t = '[E] Open the door'; if (use) { G.door = .001; snd.wood(); } } else if (G.door === 0 && G.wake < 16) t = 'W A S D to walk. The mouse turns you'; if (G.door > 0 && G.door < 1) { G.door = Math.min(1, G.door + dt * (G.door < .5 ? 1.1 : .45)); setDoor(); if (G.door > .4) W.doorBox.on = false; if (G.door >= 1) { snd.thud(); G.stage = 1; hush(); say('The door stops against a body.', 2.8); say('A thegn. His hand is still on his sword.', 3.2); obj(); } } }
  if (G.took >= 0) { G.took += dt; pl.crouchT = 1; pl.cower = 0; if (G.took > 1.3 && !G.armed) { wear(); pl.crouchT = 1; pl.crouch = 1; thegn.remove(); const s = thegn; thegn = new Human(scene, { x: .15, z: 3.35, yaw: 2.6, tunic: '#3f4f63', legs: '#3b3a3a', hair: '#80592f' }); s.P.forEach((p, i) => thegn.P[i].copy(p)); thegn.die(); thegn.asleep = true; thegn.draw(); snd.pull(); snd.clang(); } if (G.took > 2.3) { G.took = -1; say('You have never killed anything bigger than a pig.', 3.4); say('If you want to live, you must kill.', 3); obj(); G.cpSaved = new Set(G.saved); C.saveVillage(); } return tip(''); }
  if (G.stage >= 1 && !G.armed && Math.hypot(pl.x - thegn.P[2].x, pl.z - thegn.P[2].z) < 1.9) { t = '[E] Take his sword and his armour'; if (use) { G.took = 0; hush(); } } else if (G.stage === 1 && !G.armed && pl.z > 7.5 && !G.un) { G.un = 1; say('You leave the blade with the dead man.', 3); say('Hold C to stay low. Shift to run.', 3.4); }
  if (G.armed && G.stage === 1 && !t && pl.z > 5 && G.kills < 1) t = foes.some(f => f.wave === 0 && Math.hypot(f.x - pl.x, f.z - pl.z) < 7) ? 'Swing the mouse fast to cut. Click to stab, let go to pull it out' : 'The sword follows your mouse. Slow is weak. Fast cuts';
  if (G.armed && G.stage === 2 && G.wake < 9999 && foes.some(f => f.ai === 'attack') && !(G.parry > 0)) t = 'Put your blade in the way of his to block';
  if (G.armed && G.stage === 3 && !(G.booted > 0) && foes.some(f => f.ai !== 'idle' && Math.hypot(f.x - pl.x, f.z - pl.z) < 4.5)) t = '[Q] Kick him back  |  [Space] Step aside';
  // checkpoints: a fight is over when its wave is dead, or you have slipped past it
  const cp = CP[G.stage + 1]; if (G.stage >= 1 && G.stage < 5 && cp && pl.z > cp[1] - (G.stage === 1 ? 9 : 0) - 0 && !foes.some(f => f.wave === G.stage - 1 && f.ai !== 'idle' && (G.armed || Math.hypot(f.x - pl.x, f.z - pl.z) < 7))) { G.stage++; G.cpSaved = new Set(G.saved); C.saveVillage(); if (G.armed && pl.hp < 80) pl.hp = Math.min(100, pl.hp + 25); obj(); const m = { 3: 'The square. You bought bread here yesterday.', 4: 'They have set fire to the church.', 5: 'You can smell the sea.' }[G.stage]; if (m) say(m, 3); }
  for (const h of folk) if (!h.follow && Math.hypot(h.x - pl.x, h.z - pl.z) < 2.3) { if (foes.some(f => f.ai !== 'idle' && Math.hypot(f.x - pl.x, f.z - pl.z) < 12)) t = t || 'Not while the Danes are here'; else { t = `[E] Take ${h.f.n} with you`; if (use) { h.follow = true; G.saved.add(h.f.n); pl.hp = Math.min(100, pl.hp + 30); say({ Hild: 'Hild, the smith\'s daughter. She binds your wounds.', Beorn: 'Beorn, the old miller. He knows where the boats are.', Wynn: 'Wynn, the weaver. She does not let go of your sleeve.' }[h.f.n], 3.4); } } }
  if (G.stage >= 1 && pl.z > 116.5) { const b = foes.find(f => f.boss); if (b && Math.hypot(b.x - pl.x, b.z - pl.z) < 5) t = t || ''; else { t = '[E] Push the ship off'; if (use) return sail(); } } tip(t);
}
function sail() {
  G.mode = 'cut'; G.cut = 0; tip(''); hush(); UI.task = null; stuck = null; mouseDown = false; G.left = FOLK.filter(f => !G.saved.has(f.n)); snd.horn(); foes.forEach(f => f.remove()); foes = [];
  for (let i = 0; i < 9; i++) { const h = new Human(scene, { x: DOCK_X + rand(-6, 6), z: 96 - rand(0, 7), yaw: 0, S: rand(.97, 1.08), tunic: DANES[i % 5], hair: '#6b4526', weapon: ['axe', 'spear', 'sword'][i % 3], helm: i % 2 ? 'round' : null, shield: i % 3 ? SH[i % 3] : null }); Object.assign(h, { ai: 'late', tx: i < 3 ? DOCK_X + (i - 1) * .9 : DOCK_X + (i - 5) * 2.1, tz: i < 3 ? 124 - i * 1.6 : 115.5, e: {}, wave: 9 }); foes.push(h); }
  crew = [pl, ...folk.filter(f => f.follow)]; say(crew.length > 1 ? 'You push off with whoever is left.' : 'You push off alone.', 3.2); say(`They reach the dock as the water opens between you.`, 3.6); say('Behind you, Kent burns.', 3.4);
}
let crew = [];
function cutscene(dt) {
  G.cut += dt; const t = G.cut, B = W.boat, go = smooth(t / 5) * t * .75; B.position.z = 121 + go; B.position.x = DOCK_X + 3 + smooth(t / 8) * 2.4; B.rotation.y = Math.sin(t * .3) * .04 + .1 * smooth(t / 6);
  crew.forEach((h, i) => { h.mv.set(0, 0, 0); h.yaw = Math.PI + [0, .5, -.4, .3][i]; h.cower = i ? .7 : 0; h.crouchT = i ? .6 : .15; const ox = h.x, oz = h.z, oy = h.gy; h.x = B.position.x + [.5, -.4, .1, -.45][i]; h.z = B.position.z + [2.7, -1.5, .1, 1.1][i]; h.lift = B.position.y - .1 - floorY(h.x, h.z); h.pose(dt); if (h.armed) { h.at(h.th, -.3, .95, .1); h.tt.copy(h.th).add(V(0, -.9, .15)); } h.mvd = i > 3 ? V() : V(h.x - ox, h.gy - oy, h.z - oz); if (t < .05) h.mvd.set(0, 0, 0), h.P.forEach((p, k) => p.copy(h.T[k])), h.armed && (h.hilt.copy(h.th), h.tip.copy(h.tt)); });
  for (const h of foes) { const dx = h.tx - h.x, dz = h.tz - h.z, l = Math.hypot(dx, dz); mv.set(0, 0, 0); if (l > .3) mv.set(dx / l, 0, dz / l).multiplyScalar(Math.min(4.4, l * 3)); h.mv.lerp(mv, .15); h.yaw += clamp(angDiff(l > .5 ? Math.atan2(dx, dz) : 0, h.yaw), -5 * dt, 5 * dt); h.mvd = move(h, dt); pose6(h, l < .5 && Math.sin(t * 5 + h.ph) > 0 ? [-.25, 1.7, .1, 0, 1, .1] : SW.guard); }
  if (t > 11.5 && G.mode === 'cut') { G.mode = 'end'; const s = [...G.saved]; UI.end = { t: `${G.name} of Kent`, p: [(s.length ? `You brought ${s.join(' and ').replace(/ and (?=.* and )/g, ', ')} out alive.` : 'You brought no one out alive.') + (G.left.length ? ` ${G.left.map(f => f.n).join(' and ')} never left Kent.` : ' Nobody was left behind.'), G.armed ? `${G.kills} ${G.kills === 1 ? 'Dane' : 'Danes'} did not go home.` : 'You never drew a blade.', 'The ship turns west, for Lunden.'], go: 'On to Lunden', fn: () => { UI.end = null; C.start([...G.saved]); } }; }
}

/* ---------- camera ---------- */
function camera(dt) {
  if (!pl || G.mode === 'title' || G.mode === 'intro') { const t = G.t * .05; cam.position.set(laneX(50) + Math.sin(t) * 2 - 1, 4.2, 40 + Math.cos(t) * 2); cam.lookAt(6, 4.4, 80); return; }
  if (pl.dead) { // you fall, and the view falls with you
    const h = pl.P[0]; a.copy(h); a.y = Math.max(a.y + .04, floorY(a.x, a.z) + .16); camPos.lerp(a, 1 - Math.exp(-dt * 14)); cam.position.copy(camPos); G.roll = lerp(G.roll || 0, 1.15, 1 - Math.exp(-dt * 2.4)); camLook.lerp(b.set(h.x + pl.F.x * 3, floorY(h.x, h.z) + .5, h.z + pl.F.z * 3), 1 - Math.exp(-dt * 4)); cam.lookAt(camLook); cam.rotateZ(G.roll); return;
  }
  G.roll = 0; const F = d.set(Math.sin(pl.yaw), 0, Math.cos(pl.yaw)), t = pl.T[0], h = pl.P[0], cut = G.mode !== 'play', py = clamp(cur.y, -1, 1); G.pitch = lerp(G.pitch || 0, searching() ? -.8 : G.talk ? .02 : cut ? .02 : !ctl && G.stage === 1 && !G.armed && Math.hypot(pl.x - thegn.P[2].x, pl.z - thegn.P[2].z) < 2.1 ? -.86 + py * .3 : py > 0 ? py * .32 : py * .5, 1 - Math.exp(-dt * 16));
  a.copy(t).lerp(h, .3).addScaledVector(F, .1 + pl.crouch * .05); a.y += .045 - (G.stumble > 0 ? Math.sin(clamp(G.stumble / .75, 0, 1) * Math.PI) * .6 : 0); if ((G.stage === 0 && !ctl) || cut) a.y = Math.max(a.y, pl.gy + .5);
  if (cut) { b.copy(a).addScaledVector(F, 6); b.x = lerp(b.x, 1.5, smooth(G.cut / 6)); b.y += .05 + smooth(G.cut / 9) * .25; if (G.cut < .1) { camPos.copy(a); camLook.copy(b); } camPos.lerp(a, 1 - Math.exp(-dt * 20)); camLook.lerp(b, 1 - Math.exp(-dt * 5)); cam.position.copy(camPos); cam.lookAt(camLook); cam.rotateZ(Math.sin(G.t * .9) * .014); return; }
  b.copy(a).addScaledVector(F, Math.cos(G.pitch) * 4); b.y += Math.sin(G.pitch) * 4;
  const wk = G.stage === 0 && !ctl ? 1 - smooth((G.wake - 3.2) / 2.8) : 0; if (wk > 0) { a.lerp(c.set(-1.75, .48, -1.5), wk); b.lerp(c.set(-1.2, 2.4, 1.4), wk); }
  camPos.lerp(a, dt > .04 ? 1 : 1 - Math.exp(-dt * 60)); if (camPos.distanceTo(a) > .6) camPos.copy(a); cam.position.copy(camPos); G.shake = Math.max(0, G.shake - dt * 2.6); const s = G.shake * G.shake * .03; cam.position.x += rand(-s, s); cam.position.y += rand(-s, s); cam.lookAt(b.sub(a).add(cam.position)); cam.rotateZ(wk * .5 + Math.sin(pl.ph) * .008 * clamp(pl.spd / 3, 0, 1) + (pl.m < .9 ? (1 - pl.m) * .16 : 0) + (G.stumble > 0 ? Math.sin(clamp(G.stumble / .75, 0, 1) * Math.PI) * .22 : 0) + (G.grip ? Math.sin(G.grip.t * 5.2) * .07 : 0));
  fov = lerp(fov, 74 + (pl.ride ? clamp(pl.ride.v - 5, 0, 5) * 1.8 : pl.spd > 4 ? 5 : 0) - thrust * 3, Math.min(1, dt * 6)); if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); }
}

/* ---------- main loop ---------- */
function tick(real) {
  real = Math.min(real, .05); G.t += real; let dt = real; if (G.slow > 0) { G.slow -= real; dt *= .3; } const live = G.mode === 'play' || G.mode === 'dead' || G.mode === 'cut' || G.mode === 'end';
  if (live && !G.paused && !H.menu) {
    const all = [pl, ...foes, ...allies, ...folk], mvs = new Map();
    if (G.mode === 'cut' || G.mode === 'end') { cutscene(dt); for (const h of all) mvs.set(h, h.mvd || V()); }
    else {
      if (G.mode === 'play') { if (ctl) ctl(dt); else story(dt); if (G.mode === 'play') { control(dt); flyShots(dt); gripTick(dt); tripTick(dt); } } if (G.mode === 'dead') { G.deadT += real; pl.mv.set(0, 0, 0); UI.dead.t = G.deadT; }
      if (!pl.dead && G.mode === 'play') mvs.set(pl, move(pl, dt)); for (const h of [...foes, ...allies]) { const near = ctl ? !W.big || h.ev || Math.hypot(h.x - pl.x, h.z - pl.z) < 58 : Math.abs(h.z - pl.z) < 34; h.far = !near; h.g.visible = near; if (near) { brain(h, dt); mvs.set(h, move(h, dt)); } } let i = 0; if (ctl) { for (const h of folk) { const near = Math.hypot(h.x - pl.x, h.z - pl.z) < 46; h.far = !near; h.g.visible = near; if (near) mvs.set(h, h.act ? h.act(h, dt) || V() : (h.pose(dt), V())); } } else for (const h of folk) { const near = Math.abs(h.z - pl.z) < 40; h.far = !near; h.g.visible = near; if (near) mvs.set(h, follow(h, h.follow ? i++ : 0, dt)); }
    }
    const N = all.length > 11 ? 3 : 4, sd = dt / N; for (let k = 0; k < N; k++) for (const h of [...all, ...corpses]) { if (h.far || (h === pl && G.mode === 'play' && !mvs.has(pl) && !pl.dead)) continue; const m = mvs.get(h), q = m && !h.dead ? n.copy(m).multiplyScalar(1 / N).clone() : null; h.physics(sd, q); if (h === pl) h.weaponPhysics(sd, 300, (G.inspect ? 160 : lerp(105, 250, G.skill) * arm()) * HAND[pl.wtype || 'sword'].k * (1 + thrust * 1.4), .5, q); else h.weaponPhysics(sd, 520, 460, .62, q); if (h === pl && G.mode === 'play') { heldOnBlade(sd); lodgeTick(sd); bladeContacts(sd); } else if (G.mode === 'play' && !h.dead && h.atk) foeBlade(h); }
    for (const h of corpses) if (h.pool && h.deadT > .9) { h.pool = 0; blood.decal(h.P[2].x, h.P[2].z, .35, h.boss ? 2.5 : rand(1.2, 1.8)); }
    if (corpses.length > 16) { const i = corpses.findIndex(h => h.asleep && h !== (stuck && stuck.h)); if (i >= 0) corpses.splice(i, 1)[0].remove(); }
    for (const h of [...all, ...corpses, thegn]) if (h && h.g.visible) h.draw(dt); if (pl.spd > .5 && Math.floor(pl.ph / Math.PI) !== G.step) { G.step = Math.floor(pl.ph / Math.PI); if (G.mode === 'play') snd.step(pl.spd); }
    flyBits(dt); blood.update(dt); const q = sg.attributes.position; spk.forEach((s, i) => { if (s.l <= 0) return; s.l -= dt; s.v.y -= 9 * dt; q.setXYZ(i, q.getX(i) + s.v.x * dt, s.l > 0 ? q.getY(i) + s.v.y * dt : -99, q.getZ(i) + s.v.z * dt); }); q.needsUpdate = true; words(real); hud();
    const e = G.stage || ctl ? 1 : clamp((G.wake - .8) / 3.4, 0, 1); $('lids').style.setProperty('--o', smooth(e) * (e < .55 ? .8 + .2 * Math.cos(e * 24) : 1)); $('lids').style.display = e >= 1 ? 'none' : 'block';
  }
  if (G.mode === 'play' && !G.paused) { if (G.grip) { wantTip = '[Q] Throw him off'; tipPos = null; } else if (lodge && !(G.toldLodge > 3)) { wantTip = 'Stuck in his shield. Wrench the mouse, or [Q] kick'; tipPos = null; if (lodge.t > .5 && !lodge.c) { lodge.c = 1; G.toldLodge = (G.toldLodge || 0) + 1; } } else if (G.slip > .35 && !(G.toldSlip > G.t)) { wantTip = 'Your helmet is over your eyes. Shake your head'; tipPos = null; } const lt = findBody(); if (wantTip.startsWith('[E]') || G.grip || lodge || G.talk || searching()) lastTip = searching() ? '' : wantTip; else if (lt) { lastTip = lt; tipPos = { x: body.P[2].x, y: body.P[2].y + .45, z: body.P[2].z }; } else lastTip = wantTip; G.play = (G.play || 0) + real; } else lastTip = ''; watchSpeed(real);
  camera(real); const f = pl && G.mode !== 'title' && G.mode !== 'intro' ? pl : { x: cam.position.x + 3, z: cam.position.z + 14 }; sun.target.position.set(f.x, 0, f.z + 3); sun.position.set(f.x + sunDir.x, sunDir.y, f.z + 3 + sunDir.z); if (rain.visible) { rain.material.uniforms.t.value = G.t; rain.material.uniforms.c.value.copy(cam.position); } if (W.boat) { W.boat.position.y = (ctl ? -.38 : WATER_Y + .42) + Math.sin(G.t * 1.2) * .04; W.boat.rotation.z = Math.sin(G.t * .9) * .025; } W.wt.value = G.t; sky.position.copy(cam.position);
  nearPlants(cam.position.x, cam.position.z); fires.update(G.t, cam.position, f); snd.update(real, { fire: clamp(1.2 - Math.sqrt(Math.min(1e5, ...W.fires.map(s => (s.x - f.x) ** 2 + (s.z - f.z) ** 2))) / 14, .08, 1), sea: ctl ? (W.id === 'beach' ? smooth(f.z / 40) : W.id === 'lunden' ? smooth((14 - f.z) / 22) : 0) : smooth((f.z - 85) / 30), fight: G.mode === 'play' && (G.drums || foes.some(h => h.boss && h.ai !== 'idle')), inside: G.stage === 0 && !ctl, roar: ctl && G.mode === 'play' && !G.paused && G.drums ? 1 : 0, rain: rain.visible && rain.material.uniforms.w.value < .5, mood: mood(), quiet: G.quiet = Math.max(0, (G.quiet || 0) - real) });
  if (!G.paused && !H.menu) { const S = ctl && G.mode !== 'title' && G.mode !== 'intro' && W.id !== 'barrow' ? C.S : null, m = S && C.here === 'cornwall' && W.id === 'land' ? C.at('graves') : null; sky_a.tick(real, S, cam, sun, scene.fog.density, G.mode === 'play' && !G.talk && !H.talk && !G.grip && !G.drums && !C.ev && !(H.fade > .05) && !foes.some(f => f.ai !== 'idle'), m ? Math.hypot(m.x - pl.x, m.z - pl.z) : 1e9, skyClear); }
  renderer.render(scene, cam);
  const play = G.mode === 'play' || G.mode === 'dead'; H.draw({ on: play && !!pl && !G.paused, cam, slip: G.mode === 'play' && !G.talk ? G.slip || 0 : 0, hp: pl ? clamp(pl.hp / 100, 0, 1) : 0, breath: (G.breath ?? 100) / 100, winded: G.winded, linen: G.linen, silver: G.purse, items: UI.items, shield: pl && pl.smesh ? Math.max(0, Math.ceil(pl.shieldHp)) : 0, task: G.mode === 'dead' ? null : UI.task, count: UI.count, marks: UI.marks, compass: UI.compass, orders: G.mode === 'play' ? UI.orders : null, boss: UI.boss, tip: H.menu || G.mode === 'dead' ? '' : lastTip, tipAt: tipPos, dot: pl && pl.armed && !G.talk ? [cur.x, cur.y] : null, dead: G.mode === 'dead' ? UI.dead : null, end: G.mode === 'end' ? UI.end : null }, real);
}
function mood() { if (G.mode === 'intro') return 'none'; if (G.mode === 'title') return 'title'; if (G.mode === 'end' || G.mode === 'cut') return ctl ? 'home' : 'after'; if (G.mode === 'dead') return 'dead'; if (G.mood) return G.mood; const act = foes.filter(h => h.ai !== 'idle'); if (act.some(h => h.boss)) G.fightT = 5, G.hot = 'boss'; else if (act.length) { G.fightT = 4; G.hot = G.drums ? 'battle' : 'tense'; } else G.fightT = Math.max(0, (G.fightT || 0) - .016); if (G.drums) return G.hot === 'boss' && G.fightT > 0 ? 'boss' : 'battle'; return G.fightT > 0 ? G.hot : G.calm || 'quiet'; }
let last = 0; function loop(t) { requestAnimationFrame(loop); const dt = (t - last) / 1000; last = t; if (dt > 0) tick(dt); }

/* ---------- title and start ---------- */
const NAMES = ['Wulf', 'Eadric', 'Osric', 'Godwin', 'Leofric', 'Aelfgar', 'Cynric', 'Hereward', 'Edith', 'Mildred', 'Aethel', 'Oswin', 'Eadgyth', 'Cuthbert', 'Wilfred'];
$('dice').onclick = () => { let m; do m = NAMES[Math.floor(Math.random() * NAMES.length)]; while (m === $('nm').value); $('nm').value = m; };
function begin(at) { if (G.mode !== 'title') return; at = at && at.stage ? at : null; G.name = $('nm').value.trim().slice(0, 18) || 'Wulf'; $('nm').blur(); $('title').classList.remove('on'); Object.assign(G, { mode: 'play', armed: false, saved: new Set(), cpSaved: new Set(), kills: 0, skill: 0, parry: 0, deaths: 0, o0: 0, un: 0, took: -1, paused: false, talk: null, panel: false, heat: 0, bladeUp: 0, mailUp: 0, bandage, purse: 0, linen: 0, weapon: null, shield: null, total: 0, play: 0, mood: null, calm: null, onLeave: null, search: 0, onKill: null, cpSaved: new Set() }); UI.compass = null; UI.marks = []; UI.count = ''; UI.dead = UI.end = null; G.onMap = G.onJournal = G.onKey = G.onBook = G.onLowHp = null; UI.items = null; document.body.classList.add('playing'); hush(); if (at) { Object.assign(G, { name: at.name, armed: at.armed, saved: new Set(at.saved), cpSaved: new Set(at.saved), purse: at.purse, linen: at.linen, weapon: at.weapon, shield: at.shield, total: at.total, play: at.play, o0: 1, un: 1 }); load(at.stage); } else load(0); lock(); }
$('go').onclick = () => begin();
function toTitle() { ctl = null; Object.assign(G, { mood: null, calm: null, onLeave: null, onMap: null, onJournal: null, onBook: null, talk: null, paused: false }); clearAll(); Object.assign(UI, { task: null, count: '', marks: [], compass: null, dead: null, end: null }); $('pause').classList.remove('on'); hadLock = false; if (locked()) document.exitPointerLock(); setLevel('village'); document.body.classList.remove('playing'); G.mode = 'title'; C.title(); $('title').classList.add('on'); }
$('quit').onclick = toTitle; $('savenow').onclick = () => { $('savenow').textContent = C.saveNow(); setTimeout(() => { $('savenow').textContent = 'Save'; }, 2200); };
const touch = matchMedia('(hover:none) and (pointer:coarse)').matches; if (touch) $('touch').style.display = 'block';
G.mode = 'intro'; const title = () => { G.mode = 'title'; $('title').classList.add('on'); if (!touch) $('nm').focus(); };
// what the campaign needs from the engine
const chestGeo = merge([[box(.86, .42, .5, 0, .21, 0), '#5a3f28'], [new THREE.CylinderGeometry(.25, .25, .86, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(0, .42, 0), '#6b4c30'], ...[-.32, .32].map(x => [box(.07, .46, .54, x, .23, 0), '#8f7a42']), [box(.12, .14, .04, 0, .4, .27), '#c9a54a']]), chestMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 });
const E = { rain(on, snow) { rain.visible = !!on; rain.material.uniforms.w.value = snow ? 1 : 0; }, chest() { return new THREE.Mesh(chestGeo, chestMat); }, G, $, H, UI, cur, keys, scene, snd, setSky, get stuck() { return stuck; }, say, hush, tip, V, setLevel, clearAll, lock, toTitle, got, giveGear, bandage, sheathe, begin, HAND, O, headless, move, pose6, SW, hostile, hud, blood, floorY,
  get W() { return W; }, get pl() { return pl; }, set pl(v) { pl = v; }, get foes() { return foes; }, get allies() { return allies; }, get folk() { return folk; }, get corpses() { return corpses; }, setCtl(f) { ctl = f; }, kill(h) { kill(h, V(0, -.2, 0), false); }, killMine(h, d) { kill(h, d, true); }, knock, get lo() { return G0.lo; }, renderer, hurt(n, d) { hurtPlayer(n, pl.P[2].clone(), d, PARTS.find(q => q.n === 'torso')); }, pt: V, sparks, resetView() { dodgeT = bootT = 0; G.breath = 100; G.winded = false; G.pitch = 0; camPos.set(pl.x, 1.7, pl.z); cur.x = 0; cur.y = -.1; shieldKey = false; G.search = 0; G.turn = 0; G.hurtT = 9; G.shake = 0; mouseDown = false; } };
const C = campaign(E); C.title();
window.__g = { C, E,  G, tick, cur, keys, begin, load, scene, cam, renderer, get pl() { return pl; }, get foes() { return foes; }, get folk() { return folk; }, get corpses() { return corpses; }, down(v) { mouseDown = v; if (v) thrustT = 0; }, title, sail, bloodOn, H, UI, pressE, get tip() { return lastTip; } };
if (test) title(); else { window.playIntro(c => snd.start(c), title); requestAnimationFrame(loop); }
