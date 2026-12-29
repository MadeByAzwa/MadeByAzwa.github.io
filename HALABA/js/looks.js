// The wardrobe: capes, headwear and blades. How you look, never how strong you are
import * as THREE from 'three';
import { TAU } from './util.js';
import { G } from './game.js';
import { ARMOR, STYLES, WEAPONS } from './data.js';
import { humanoid, weapon } from './chars.js';
export const LOOKS = {
  cape: ['Capes', {
    none: { name: 'No cape', cost: 0 }, crimson: { name: 'Crimson cape', cost: 6000, a: '#8e1626', b: '#f0b542' }, sea: { name: 'Sea cape', cost: 6000, a: '#0f6d75', b: '#efe0bd' }, night: { name: 'Night cape', cost: 14000, a: '#17131f', b: '#8f8bd0' }, falcon: { name: 'Falcon feathers', cost: 30000, a: '#6b4a2b', b: '#f3e3c0', feathers: 1 },
    scarf: { name: 'Reema’s scarf', a: '#e58aa6', b: '#fff1c9', thin: 1, need: s => (s.city?.reema || 0) >= 5, how: 'Cure Reema' }, shroud: { name: 'Mourning cloak', a: '#0f0c14', b: '#6d6480', need: s => !!s.tomb?.shroud, how: 'Sold above the Crypt' }, gold: { name: 'Cloak of the sun', a: '#e0a02c', b: '#fff2c4', need: s => !!s.endings?.d2, how: 'Win a run on Hard' }
  }],
  head: ['Headwear', {
    none: { name: 'Your own turban', cost: 0 }, white: { name: 'White turban', cost: 4000, a: '#f6f0e2', b: '#c9a24a' }, black: { name: 'Black turban', cost: 4000, a: '#1d1a22', b: '#d9a441' }, emerald: { name: 'Emerald turban', cost: 9000, a: '#1f6b46', b: '#f0d27a' }, helm: { name: 'Bronze war helm', cost: 24000, helm: 1, b: '#b9772f' }, wings: { name: 'Winged helm', cost: 48000, helm: 1, wings: 1, b: '#d9dfe4' },
    mask: { name: 'Burial mask', a: '#e6dfc8', b: '#8a7a4a', mask: 1, need: s => !!s.tomb?.mask, how: 'Sold above the Crypt' }, crown: { name: 'The Sultan’s crown', crown: 1, b: '#ffc848', need: s => !!s.endings?.sultan, how: 'Beat the Sultan' }
  }],
  blade: ['Blades', {
    none: { name: 'Plain steel', cost: 0 }, moon: { name: 'Moonlight', cost: 8000, c: '#9fc4ff' }, ember: { name: 'Ember', cost: 12000, c: '#ff7a2a' }, jade: { name: 'Jade', cost: 12000, c: '#4fe0a0' }, rose: { name: 'Desert rose', cost: 20000, c: '#ff7fae' }, violet: { name: 'Last light', cost: 20000, c: '#a77bff' }, sun: { name: 'Noon', cost: 60000, c: '#ffd257' },
    master: { name: 'Every colour of dawn', c: '#ffb38a', shift: 1, need: s => !!s.feats?.xmoves100, how: 'Find all 100 moves' }
  }]
};
export const of = (slot, id) => Object.hasOwn(LOOKS[slot][1], id) && id !== 'none' ? LOOKS[slot][1][id] : null;
export const mine = (s, slot, id) => { const d = LOOKS[slot][1][id]; return !!d && (d.need ? d.need(s) : !d.cost || !!s.own['k_' + id]); };
export const worn = s => { const k = s.looks || {}; return ['cape', 'head', 'blade'].map(q => mine(s, q, k[q]) ? k[q] : 'none'); };
const cloak = (w0, w1, h) => { const g = new THREE.PlaneGeometry(1, h, 8, 10).translate(0, -h / 2, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = -p.getY(i) / h; p.setXYZ(i, x * (w0 + (w1 - w0) * y), p.getY(i), -Math.cos(x * 2.4) * .1 - y * y * .12 + Math.sin(x * 15) * .02 * (.3 + y)); } g.computeVertexNormals(); return g; };
// k: [cape, headwear, blade]
export function dress(r, k) {
  const C = of('cape', k?.[0]), H = of('head', k?.[1]), B = of('blade', k?.[2]);
  if (C) { const m = r.mat(C.a, { side: 2, roughness: .9 }), t = r.mat(C.b, { side: 2, metalness: .3, roughness: .5 }), g = new THREE.Group(); g.position.set(0, .56, -.17); r.j.torso.add(g); r.cape = g; const w = C.thin ? .13 : .26; if (C.thin) for (const s of [-1, 1]) { const q = r.put(g, cloak(.12, .15, .8), m, s * .09, 0, 0, 0, 0, s * .08); const e = r.put(g, new THREE.BoxGeometry(.13, .05, .015), t, s * .15, -.8, -.25); q.castShadow = e.castShadow = true; } else { r.put(g, cloak(.5, .92, 1.18), m); for (const s of [-1, 1]) r.put(g, new THREE.SphereGeometry(.055, 12, 8), t, s * w, .01, .05); const hem = r.put(g, cloak(.9, .94, .07), t, 0, -1.13, -.125); hem.scale.z = 1.02; if (C.feathers) for (let y = 0; y < 5; y++) for (let x = -2; x <= 2; x++) { const f = r.put(g, new THREE.ConeGeometry(.07, .3, 4), (x + y) % 2 ? m : t, x * (.1 + y * .022) + (y % 2 ? .05 : 0), -.18 - y * .2, -.14 - y * y * .008, Math.PI - .12); f.scale.z = .25; } } r.put(g, new THREE.TorusGeometry(.19, .04, 8, 18), m, 0, .02, .16, 1.57); }
  if (H) { const M = r.mat(H.b, { metalness: .8, roughness: .28 }); if (H.helm) { r.put('head', new THREE.SphereGeometry(.235, 18, 10, 0, TAU, 0, 1.72), M, 0, .15, -.01); r.put('head', new THREE.TorusGeometry(.232, .024, 8, 22), M, 0, .125, -.01, 1.57); r.put('head', new THREE.ConeGeometry(.04, .2, 8), M, 0, .47, -.01); r.put('head', new THREE.BoxGeometry(.035, .17, .025), M, 0, .1, .222); if (H.wings) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const f = r.put('head', new THREE.ConeGeometry(.045, .34 - i * .05, 4), M, s * (.25 + i * .035), .3 - i * .055, -.05 - i * .045, -.35, 0, -s * (.35 + i * .2)); f.scale.x = .35; } }
    else if (H.mask) { const P = r.mat(H.a, { roughness: .5 }), K = r.mat('#17120c'), T = r.mat('#2a2430', { roughness: .9 }); r.put('head', new THREE.SphereGeometry(.2, 16, 12, 0, TAU, 0, 1.9), T, 0, .15, -.045); r.put('head', new THREE.SphereGeometry(.185, 16, 12, 0, TAU, 0, 2.2), P, 0, .05, .035); for (const s of [-1, 1]) { r.put('head', new THREE.SphereGeometry(.036, 8, 6), K, s * .068, .07, .2); r.put('head', new THREE.BoxGeometry(.012, .12, .01), M, s * .068, -.03, .205); } r.put('head', new THREE.BoxGeometry(.09, .012, .01), K, 0, -.06, .208); }
    else if (H.crown) { r.put('head', new THREE.CylinderGeometry(.215, .2, .1, 24, 1, true), r.mat(H.b, { metalness: .8, roughness: .28, side: 2 }), 0, .33, -.01); const J = r.mat('#a3212e', { roughness: .15 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; r.put('head', new THREE.ConeGeometry(.04, .14, 5), M, Math.sin(a) * .21, .44, Math.cos(a) * .21 - .01); r.put('head', new THREE.SphereGeometry(.02, 8, 6), J, Math.sin(a) * .218, .33, Math.cos(a) * .218 - .01); } }
    else { const T = r.mat(H.a, { roughness: .9 }); r.put('head', new THREE.TorusGeometry(.15, .085, 10, 22), T, 0, .225, -.01, 1.45); r.put('head', new THREE.SphereGeometry(.165, 14, 10), T, 0, .275, -.02); r.put('head', new THREE.TorusGeometry(.155, .03, 8, 22), T, 0, .3, -.012, 1.2); r.put('head', new THREE.SphereGeometry(.045, 10, 8), M, 0, .26, .2); } }
  if (B) tint(r, B);
}
function tint(r, B) { const m = r.steel; if (!m?.emissive) return; m.userData.e = new THREE.Color(B.c); m.userData.i = .5; m.userData.tint = new THREE.Color(B.c); m.color.copy(m.userData.tint); m.emissive.copy(m.userData.e); m.emissiveIntensity = .5; if (B.shift) m.userData.shift = 1; }
export function hold(fp, k) { const B = of('blade', k?.[2]); if (B && fp) tint(fp, B); }
const HUE = new THREE.Color(); export function shimmer(r, t) { const m = r?.steel; if (m?.userData.shift) { HUE.setHSL(t * .12 % 1, .85, .6); m.userData.e.copy(HUE); m.userData.tint.copy(HUE); m.color.copy(HUE); } }
export function sway(r, dt, speed, vy) { const c = r.cape; if (!c) return; r.capeT = (r.capeT || 0) + dt * (2 + Math.min(12, speed) * .8); const k = Math.min(1.25, .06 + speed * .075 - Math.min(0, vy) * .05); c.rotation.x += (k + Math.sin(r.capeT) * (.02 + speed * .006) - c.rotation.x) * Math.min(1, dt * 7); }

// ------------------------------------------------------------ Trying things on
let V = null;
function look(R, s, k) {
  V ||= { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(30, 300 / 380, .1, 20), rt: new THREE.WebGLRenderTarget(300, 380, { samples: 4 }), px: new Uint8Array(300 * 380 * 4), a: .5 }; if (!V.lit) { V.lit = 1; V.scene.add(new THREE.HemisphereLight('#fff0d0', '#6b4423', 2.6)); const d = new THREE.DirectionalLight('#ffe2ae', 3.4); d.position.set(2, 3, 3); V.scene.add(d); const b = new THREE.DirectionalLight('#8fd0ff', 1.6); b.position.set(-3, 2, -3); V.scene.add(b); }
  V.R = R; V.scene.environment = G.world.scene.environment; if (V.rig) V.rig.dispose(); const a = ARMOR[s.armor] || ARMOR.cloth; V.rig = humanoid({ turban: true, cloth: a.col[0], cloth2: STYLES[s.style]?.col || a.col[1], metal: a.col[2], beard: true }); weapon(V.rig, WEAPONS[s.weapon] ? s.weapon : 'scimitar'); dress(V.rig, k); V.rig.pose({ torso: [.03], armL: [-.2, 0, .3], foreL: [-.5], armR: [-.5, 0, -.35], foreR: [-1], legL: [-.08, 0, .1], legR: [.08, 0, -.1] }, 1, 1e4); V.scene.add(V.rig.root);
}
const LUT = new Uint8ClampedArray(256).map((_, i) => { const x = i / 255; return 255 * (x < .0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - .055); });
function paint(cv, dt) {
  const { R, rt, px, cam } = V; V.a += dt * .7; V.rig.root.rotation.y = V.a; shimmer(V.rig, performance.now() / 1000); V.rig.glow('', 0); cam.position.set(0, 1.25, 4.3); cam.lookAt(0, 1.02, 0); const o = R.getRenderTarget(), t = R.toneMapping, sc = R.getScissorTest(); R.setScissorTest(false); R.setRenderTarget(rt); const old = R.getClearColor(new THREE.Color()), oa = R.getClearAlpha(); R.setClearColor(0, 0); R.autoClear = true; R.render(V.scene, cam); R.readRenderTargetPixels(rt, 0, 0, 300, 380, px); R.setRenderTarget(o); R.setClearColor(old, oa); R.setScissorTest(sc); R.toneMapping = t;
  const g = cv.getContext('2d'), I = g.createImageData(300, 380), d = I.data; for (let y = 0; y < 380; y++) for (let x = 0; x < 300; x++) { const i = ((379 - y) * 300 + x) * 4, j = (y * 300 + x) * 4; d[j] = LUT[px[i]]; d[j + 1] = LUT[px[i + 1]]; d[j + 2] = LUT[px[i + 2]]; d[j + 3] = px[i + 3]; } g.putImageData(I, 0, 0);
}
let timer = 0;
export function shop(L, { R, save, el, done, persist, sound }) {
  clearInterval(timer); save.looks ||= {}; const top = el('div', 'wear'), cv = document.createElement('canvas'), list = el('div', 'wl'); cv.width = 300; cv.height = 380; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Your fighter'); top.append(cv, list); L.append(top); const k = worn(save); look(R, save, k); try { paint(cv, 0); } catch (e) { cv.remove(); }
  ['cape', 'head', 'blade'].forEach((slot, n) => {
    const [title, D] = LOOKS[slot]; list.append(el('h3', 'gh', title)); for (const id of Object.keys(D)) {
      const d = D[id], own = mine(save, slot, id), on = k[n] === id, r = el('div', 'good' + (on ? ' on' : '')), x = el('div'), sw = el('i', 'sw'); sw.style.background = d.c || (d.a ? `linear-gradient(135deg,${d.a} 55%,${d.b} 55%)` : d.b || '#d8c7a0'); const nm = el('b', '', d.name); x.append(nm); if (d.need && !own) x.append(el('span', '', d.how)); const b = el('button', '', on ? 'Wearing' : own ? 'Wear' : d.need ? 'Locked' : 'Buy for ' + d.cost.toLocaleString('en')); if (!own && !d.need) b.append(el('i', 'coin')); b.disabled = on || (!own && (d.need || save.points < d.cost));
      const tryOn = () => { const q = [...k]; q[n] = id; look(R, save, q); try { paint(cv, 0); } catch (e) { } }; r.onmouseenter = tryOn; b.onfocus = tryOn;
      b.onclick = () => { if (!own) { save.points -= d.cost; save.own['k_' + id] = 1; } save.looks[slot] = id; sound(); persist(); done(); }; r.append(sw, x, b); list.append(r); } });
  timer = setInterval(() => { if (!cv.isConnected || !cv.closest('.panel.on')) { if (!cv.isConnected) clearInterval(timer); return; } if (!window.__manual) try { paint(cv, .08); } catch (e) { clearInterval(timer); } }, 80);
}
