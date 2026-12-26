// People: 15 physics points pulled toward an animated pose by "muscles".
// Take the muscles away and the same body becomes a ragdoll.
import { THREE, V, clamp, lerp, rand, floorY, merge, box, cyl, ball } from './core.js';

import { BODY, HEAD, HANDS, FEET, BACK } from './looks.js';

/* ---------- cloth, skin and mail that soak up blood ---------- */
const NOISE = `
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
export const bloodOn = { value: 1 };
export function bodyMat(kind = 0) { // 0 cloth, 1 skin, 2 mail, 3 metal
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: [.95, .72, .5, .38][kind], metalness: [0, 0, .65, .85][kind], side: kind ? THREE.FrontSide : THREE.DoubleSide });
  m.userData.w = { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) };
  m.userData.k = { value: kind };
  m.onBeforeCompile = s => {
    s.uniforms.uW = m.userData.w; s.uniforms.uK = m.userData.k; s.uniforms.uB = bloodOn;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoc=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLoc;uniform vec4 uW[4];uniform float uK;uniform float uB;float gBlood=0.;' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float dn=n3(vLoc*9.)*.6+n3(vLoc*31.)*.4;
      diffuseColor.rgb*=.62+.6*dn;
      if(uK<.5){vec2 w=sin(vec2(vLoc.x+vLoc.z,vLoc.y)*420.);diffuseColor.rgb*=.93+.07*w.x*w.y;}
      if(uK>1.5&&uK<2.5){float r=length(vec2(vLoc.x-vLoc.z,vLoc.y));vec2 g=vec2((atan(vLoc.x,vLoc.z)*.17)*70.,vLoc.y*70.);g.x+=.5*mod(floor(g.y),2.);vec2 q=fract(g)-.5;float ring=smoothstep(.2,.1,abs(length(q)-.36));diffuseColor.rgb*=.3+1.0*ring;}
      for(int i=0;i<4;i++){if(uW[i].w>0.){vec3 d=vLoc-uW[i].xyz;d.y*=.72;float l=length(d)+(n3(vLoc*26.)-.5)*.09*min(1.,uW[i].w*7.);gBlood=max(gBlood,smoothstep(uW[i].w,uW[i].w*.62,l));}}
      gBlood*=uB;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.0025,.003)*(.75+.5*dn),gBlood*.94);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.24,gBlood);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,0.,gBlood);');
  };
  m.customProgramCacheKey = () => 'body';
  return m;
}

/* ---------- body parts ---------- */
const lathe = (pts, sz = 1, n = 14) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(.0005, p[0]), p[1])), n).scale(1, 1, sz);
const limb = (r0, r1, len, mid = 0) => lathe([[0, -r0 * .9], [r0 * .75, -r0 * .6], [r0, 0], [(r0 + r1) / 2 + mid, len * .45], [r1, len], [r1 * .75, len + r1 * .55], [0, len + r1 * .8]], 1, 10);
function tufts(n, r, y0, y1, len, col, front = false, seed = 1) { // fur and straw-like hair
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = i * 2.399 + seed, y = lerp(y0, y1, (i * .618) % 1), g = new THREE.ConeGeometry(.026, len, 4);
    g.rotateX(Math.PI - .5).translate(0, -len * .3, r).rotateY(a).scale(1, 1, .8).translate(0, y, 0);
    out.push([g, col[i % col.length]]);
  }
  return out;
}

const IDX = { head: 0, neck: 1, pel: 2, shL: 3, shR: 4, elL: 5, elR: 6, haL: 7, haR: 8, hiL: 9, hiR: 10, knL: 11, knR: 12, ftL: 13, ftR: 14 };
const REST = [[0, 1.63, .03], [0, 1.46, 0], [0, .95, 0], [.2, 1.4, 0], [-.2, 1.4, 0], [.26, 1.13, 0], [-.26, 1.13, 0], [.28, .87, .04], [-.28, .87, .04], [.1, .92, 0], [-.1, .92, 0], [.11, .49, .02], [-.11, .49, .02], [.11, .07, 0], [-.11, .07, 0]];
const LINKS = [[0, 1], [0, 3], [0, 4], [1, 3], [1, 4], [3, 4], [1, 2], [3, 2], [4, 2], [2, 9], [2, 10], [9, 10], [3, 9], [4, 10], [3, 10], [4, 9], [3, 5], [5, 7], [4, 6], [6, 8], [9, 11], [11, 13], [10, 12], [12, 14]];
const APART = [[0, 2, .52], [3, 7, .22], [4, 8, .22], [9, 13, .4], [10, 14, .4], [11, 12, .13], [13, 14, .13], [5, 1, .22], [6, 1, .22], [11, 1, .5], [12, 1, .5]];
export const PARTS = [
  { n: 'head', a: 1, b: 0, r: .125, m: 2.4 }, { n: 'torso', a: 2, b: 1, r: .19, m: 1.15 },
  { n: 'arm', a: 3, b: 5, r: .075, m: .6 }, { n: 'arm', a: 4, b: 6, r: .075, m: .6 }, { n: 'arm', a: 5, b: 7, r: .06, m: .5 }, { n: 'arm', a: 6, b: 8, r: .06, m: .5 },
  { n: 'leg', a: 9, b: 11, r: .095, m: .75 }, { n: 'leg', a: 10, b: 12, r: .095, m: .75 }, { n: 'leg', a: 11, b: 13, r: .07, m: .5 }, { n: 'leg', a: 12, b: 14, r: .07, m: .5 }];

const _x = V(), _y = V(), _z = V(), _m = new THREE.Matrix4(), _t = V(), _u = V();
function orient(q, yDir, hint) { // rotation with +Y along yDir and +Z as near to hint as possible
  _y.copy(yDir).normalize(); _x.crossVectors(_y, hint);
  if (_x.lengthSq() < 1e-4) _x.crossVectors(_y, _u.set(.01, 1, .02));
  _x.normalize(); _z.crossVectors(_x, _y);
  q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}
function ik(a, c, l1, l2, pole, out) { // elbow or knee position
  _t.subVectors(c, a); let d = _t.length(); const max = (l1 + l2) * .995;
  if (d > max) { c.copy(a).addScaledVector(_t, max / d); d = max; _t.subVectors(c, a); }
  d = Math.max(d, .05); _t.normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  _u.copy(pole).addScaledVector(_t, -pole.dot(_t));
  if (_u.lengthSq() < 1e-5) _u.set(0, -1, 0); _u.normalize();
  out.copy(a).addScaledVector(_t, x).addScaledVector(_u, h);
}

/* ---------- weapons, built along +Y from the grip ---------- */
const flat = (pts, th) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); return new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelThickness: th * .5, bevelSize: th * .7, bevelSegments: 1, steps: 1 }).translate(0, 0, -th / 2).rotateY(-Math.PI / 2); }; // +x of the shape becomes +z, the cutting edge
const steel = '#b9bec4';
export const WEAPONS = {
  seax: () => ({ len: .98, geo: merge([[flat([[-.028, .1], [.034, .1], [.036, .66], [.02, .9], [-.004, .98], [-.03, .74]], .007), steel], [box(.004, .5, .008, .006, .38, -.012), '#7d838a'], [cyl(.017, .02, .2, 0, 0, 0), '#3b2416'], [box(.034, .022, .085, 0, .1, 0), '#a3843f'], [ball(.027, 1, .8, 1.1, 0, -.11, 0, 8, 6), '#a3843f']]) }),
  sword: () => ({ len: .95, geo: merge([[flat([[-.028, .1], [.028, .1], [.02, .86], [0, .95], [-.02, .86]], .006), steel], [cyl(.016, .018, .18, 0, 0, 0), '#2b1a12'], [box(.03, .025, .13, 0, .095, 0), '#6b6a62'], [ball(.032, .8, .8, 1.3, 0, -.1, 0, 8, 6), '#6b6a62']]) }),
  axe: () => ({ len: .85, geo: merge([[cyl(.018, .015, 1, 0, .35, 0), '#4a3220'], [flat([[-.03, .7], [.05, .72], [.17, .64], [.19, .74], [.16, .86], [.05, .79], [-.03, .8]], .012), steel]]) }),
  bigaxe: () => ({ len: 1.25, geo: merge([[cyl(.022, .018, 1.6, 0, .5, 0), '#3a2618'], [flat([[-.03, 1.06], [.07, 1.08], [.2, .95], [.27, 1.13], [.22, 1.32], [.07, 1.18], [-.03, 1.2]], .014), '#a7acb2']]) }),
  dirk: () => ({ len: .62, geo: merge([[flat([[-.018, .08], [.026, .08], [.024, .42], [-.004, .62], [-.018, .5]], .006), steel], [cyl(.016, .018, .15, 0, 0, 0), '#2b1a12'], [box(.026, .02, .07, 0, .08, 0), '#6b6a62']]) }),
  spear: () => ({ len: 1.55, geo: merge([[cyl(.016, .014, 2.2, 0, .3, 0), '#5a3d25'], [flat([[-.012, 1.36], [.012, 1.36], [.036, 1.48], [0, 1.7], [-.036, 1.48]], .008), steel]]) }),
};
function shieldGeo(c1, c2) {
  const l = [[new THREE.CylinderGeometry(.42, .42, .022, 28).rotateX(Math.PI / 2), c1]];
  for (let i = 0; i < 4; i++) l.push([new THREE.CylinderGeometry(.421, .421, .006, 6, 1, false, i * Math.PI / 2, Math.PI / 4).rotateX(Math.PI / 2).translate(0, 0, .012), c2]);
  l.push([new THREE.TorusGeometry(.42, .013, 6, 28), '#5b4a36'], [new THREE.SphereGeometry(.085, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(0, 0, .015), '#8b8f94']);
  return merge(l);
}

/* ---------- a person ---------- */
export class Human {
  constructor(scene, o) {
    Object.assign(this, { S: 1, yaw: 0, x: 0, z: 0, hp: 100, skin: '#c69676', hair: '#6b4526', tunic: '#6f5a3c', legs: '#4a4034', wraps: '#8a7d66', mail: false, helm: null, beard: true, hood: null, fur: null, bare: false, long: false, shield: null, weapon: null }, o);
    const kt = this.kit = this.kit || null; if (kt && BODY[kt.body]) { const q = BODY[kt.body]; this.mail = q.mail || false; if (q.tunic) this.tunic = q.tunic; this.fur = null; } if (kt && kt.head) this.helm = typeof HEAD[kt.head] === 'string' ? HEAD[kt.head] : null;
    this.maxHp = this.hp; this.P = []; this.Pv = []; this.T = []; this.Vv = [];
    this.F = V(0, 0, 1); this.L = V(1, 0, 0); this.mv = V(); this.kick = V(); this.ph = rand(0, 6); this.spd = 0;
    this.m = 1; this.crouch = 0; this.crouchT = 0; this.lean = 0; this.cower = 0; this.dead = false; this.deadT = 0; this.asleep = false; this.lift = 0; this.stains = [];
    const S = this.S;
    for (const r of REST) { const v = V(r[0] * S, r[1] * S, r[2] * S); this.P.push(v); this.Pv.push(v.clone()); this.T.push(v.clone()); this.Vv.push(V()); }
    this.rest = LINKS.map(([a, b]) => [a, b, this.P[a].distanceTo(this.P[b])]);
    this.g = new THREE.Group(); scene.add(this.g); this.meshes = [];
    this.build();
    this.armed = !!this.weapon; if (this.weapon) this.setWeapon(this.weapon);
    if (this.shield) this.setShield(this.shield);
    this.place(this.x, this.z, this.yaw);
  }
  part(geo, kind, a, b, mode = 'limb') {
    const m = new THREE.Mesh(geo, bodyMat(kind)); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    m.userData = { a, b, mode }; this.g.add(m); this.meshes.push(m); return m;
  }
  build() {
    const S = this.S, sk = this.skin, k = this.bare ? 1 : this.mail ? 2 : 0, col = this.bare ? sk : this.mail ? '#878d93' : this.tunic, sleeve = this.mail ? '#878d93' : col;
    const sc = g => (S === 1 ? g : g.scale(S, S, S));
    // torso
    const tor = [[lathe([[0, -.12], [.15, -.1], [.158, 0], [.15, .1], [.168, .24], [.182, .36], [.165, .45], [.1, .5], [.058, .53], [.055, .6], [0, .6]], .7, 18), col],
      [new THREE.TorusGeometry(.158, .017, 6, 20).rotateX(Math.PI / 2).scale(1, 1.5, .73).translate(0, .02, 0), '#3a2414'], [box(.045, .05, .02, 0, .02, .122), '#8f7a42']];
    if (!this.bare) tor.push([new THREE.TorusGeometry(.075, .02, 6, 14).rotateX(Math.PI / 2).translate(0, .515, 0), this.mail ? '#6c7177' : this.legs]);
    else tor.push([ball(.07, 1.1, .8, .5, .07, .35, .105), sk], [ball(.07, 1.1, .8, .5, -.07, .35, .105), sk]);
    this.torso = this.part(sc(merge(tor)), k, 2, 1, 'torso');
    if (this.fur) this.part(sc(merge([...tufts(90, .15, .34, .56, .17, this.fur), ...tufts(40, .2, .3, .48, .16, this.fur, false, 2)])), 0, 2, 1, 'torso');
    // skirt of the tunic
    if (!this.bare) {
      const L = this.long ? .82 : .44, g = new THREE.CylinderGeometry(.158, this.long ? .33 : .27, L, 26, 5, true).translate(0, -L / 2 + .04, 0), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), d = clamp(-p.getY(i) / L, 0, 1), w = 1 + Math.sin(a * 9) * .07 * d; p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w * .8); }
      g.computeVertexNormals(); this.part(sc(merge([[g, this.mail ? '#7e848a' : col]])), k, 2, 1, 'torso');
      if (this.mail) { const u = g.clone().scale(.97, 1.12, .97); this.part(sc(merge([[u, this.tunic]])), 0, 2, 1, 'torso'); }
    } else this.part(sc(merge([[new THREE.CylinderGeometry(.16, .23, .3, 18, 2, true).scale(1, 1, .82).translate(0, -.12, 0), '#33261c'], ...tufts(40, .16, -.02, .06, .2, this.fur || ['#4b4038'])])), 0, 2, 1, 'torso');
    // head
    const H = [[ball(.1, .92, 1.2, 1.05), sk], [ball(.07, .95, .8, .9, 0, -.075, .03), sk], [new THREE.ConeGeometry(.02, .05, 5).rotateX(-.35).translate(0, -.008, .112), sk], [ball(.02, .5, 1, .8, .092, -.01, 0, 6, 5), sk], [ball(.02, .5, 1, .8, -.092, -.01, 0, 6, 5), sk], [cyl(.05, .052, .12, 0, -.14, -.012, 10), sk],
      [ball(.0115, 1.3, .8, .6, .036, .012, .1, 6, 5), '#e8e0d4'], [ball(.0115, 1.3, .8, .6, -.036, .012, .1, 6, 5), '#e8e0d4'], [ball(.007, 1, 1, .7, .036, .012, .106, 6, 5), '#1d1712'], [ball(.007, 1, 1, .7, -.036, .012, .106, 6, 5), '#1d1712'],
      [box(.036, .008, .012, .036, .033, .102, 0, 0, -.12), this.hair], [box(.036, .008, .012, -.036, .033, .102, 0, 0, .12), this.hair], [box(.042, .007, .01, 0, -.062, .098), '#7d4438']];
    H.push([new THREE.SphereGeometry(.112, 14, 9, 0, Math.PI * 2, 0, Math.PI * .56).rotateX(-.55).scale(.96, 1.16, 1.02).translate(0, .012, -.012), this.hair]);
    H.push([ball(.095, 1, this.long ? 1.5 : 1.1, .6, 0, this.long ? -.09 : -.045, -.06), this.hair]);
    for (let i = 0; i < 72; i++) { const a = Math.PI + (i * 2.399 % 4.3 - 2.15), y = lerp(.12, -.03, (i * .618) % 1), l = this.long ? .24 : .12; H.push([new THREE.ConeGeometry(.018, l, 4).rotateX(Math.PI - .28).translate(0, -l * .3, Math.sqrt(Math.max(.002, .0135 - y * y * .55))).rotateY(a).translate(0, y, -.008), i % 3 ? this.hair : new THREE.Color(this.hair).multiplyScalar(.72)]); }
    for (const e of [-1, 1]) H.push([ball(.0145, 1.35, .62, .7, e * .036, .0215, .0985, 8, 6), new THREE.Color(sk).multiplyScalar(.8)]);
    if (this.beard) H.push([ball(.06, 1.1, 1.25, .75, 0, -.105, .06), this.hair], [box(.075, .016, .02, 0, -.045, .1), this.hair], ...[-1, 0, 1].map(i => [new THREE.ConeGeometry(.026, .1, 5).rotateX(Math.PI + .1).translate(i * .032, -.17, .068), this.hair]));
    this.part(sc(merge(H)), 1, 1, 0, 'head');
    if (this.hood) this.part(sc(merge([[new THREE.SphereGeometry(.14, 16, 12, .75 + Math.PI / 2, Math.PI * 2 - 1.5).scale(.95, 1.15, 1).translate(0, 0, -.015), this.hood], [new THREE.CylinderGeometry(.1, .24, .17, 16, 1, true).translate(0, -.2, -.01), this.hood]])), 0, 1, 0, 'head');
    if (this.helm) this.setHelm(this.helm);
    // arms and legs; the hand and foot belong to the lower part
    for (const [a, b, c] of [[3, 5, 7], [4, 6, 8]]) {
      this.part(sc(merge([[limb(.074, .054, .27), sleeve]])), k, a, b);
      const bareArm = this.bare || this.mail === 'short';
      this.part(sc(merge([[limb(.053, .036, .245), bareArm ? sk : this.mail ? this.tunic : col], [ball(.043, .8, 1.25, 1, 0, .275, .005, 10, 8), sk], [cyl(.041, .039, .05, 0, .21, 0, 10), '#4d331f'], ...[-.024, -.008, .008, .024].map(z => [box(.028, .05, .014, .006, .315, z), sk])])), bareArm ? 1 : 0, b, c);
    }
    for (const [a, b, c] of [[9, 11, 13], [10, 12, 14]]) {
      this.part(sc(merge([[limb(.093, .062, .43), this.legs]])), 0, a, b);
      const W = [[limb(.06, .042, .4, .012), this.wraps], [ball(.055, .85, .75, 2.1, 0, .435, .062, 12, 8), '#33241a'], [cyl(.05, .053, .07, 0, .39, 0, 10), '#33241a']];
      for (let i = 0; i < 6; i++) W.push([new THREE.TorusGeometry(.062 - i * .0028, .0065, 4, 12).rotateX(Math.PI / 2 + (i % 2 ? .25 : -.25)).translate(0, .05 + i * .058, 0), '#5e543f']);
      this.part(sc(merge(W)), 0, b, c);
    }
    if (this.kit) this.dress(sc);
  }
  dress(sc) { // whatever you found, on top of the clothes underneath
    const k = this.kit, on = (L, a, b, mode) => { for (const [kind, l] of L) this.part(sc(merge(l)), kind, a, b, mode); }; if (k.body && BODY[k.body] && BODY[k.body].extra) on(BODY[k.body].extra(), 2, 1, 'torso'); if (typeof HEAD[k.head] === 'function') on(HEAD[k.head](), 1, 0, 'head'); if (BACK[k.back]) on(BACK[k.back](), 2, 1, 'torso');
    if (HANDS[k.hands]) for (const [a, b] of [[5, 7], [6, 8]]) on(HANDS[k.hands](), a, b); if (FEET[k.feet]) for (const [a, b] of [[11, 13], [12, 14]]) on(FEET[k.feet](), a, b);
  }
  setHelm(type) {
    const dark = '#7c8288', l = [[new THREE.SphereGeometry(.128, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(.95, type === 'round' ? 1.12 : 1.45, 1.05).translate(0, .025, 0), '#969ca2'], [new THREE.TorusGeometry(.124, .011, 6, 22).rotateX(Math.PI / 2).scale(.97, 1.6, 1.06).translate(0, .03, 0), dark], [box(.022, .105, .012, 0, -.01, .133), dark], [box(.018, .15, .012, 0, .13, .09, -.75), dark]];
    if (type === 'round') l.push([new THREE.TorusGeometry(.031, .008, 5, 12).translate(.037, .01, .118), dark], [new THREE.TorusGeometry(.031, .008, 5, 12).translate(-.037, .01, .118), dark]);
    const g = merge(l); if (this.S !== 1) g.scale(this.S, this.S, this.S);
    return this.hmesh = this.part(g, 3, 1, 0, 'head');
  }
  setWeapon(type) {
    if (this.wmesh) this.g.remove(this.wmesh);
    const w = WEAPONS[type](); this.wtype = type; this.wlen = w.len; this.armed = true; this.free = false;
    this.wmesh = new THREE.Mesh(w.geo, bodyMat(3)); this.wmesh.castShadow = true; this.wmesh.frustumCulled = false; this.g.add(this.wmesh);
    this.hilt = this.P[8].clone(); this.tip = this.hilt.clone().add(V(0, w.len, 0)); this.vh = V(); this.vt = V(); this.th = this.hilt.clone(); this.tt = this.tip.clone(); this.edge = V(0, 0, 1);
  }
  sheathe(on) { if (!this.wmesh) return; this.sheathed = on; this.armed = !on; if (!on) { this.hilt.copy(this.P[8]); this.tip.copy(this.hilt).addScaledVector(this.F, .5).add(_t.set(0, .6, 0)); this.vh.set(0, 0, 0); this.vt.set(0, 0, 0); } }
  setShield([a, b]) {
    if (this.smesh) this.g.remove(this.smesh); this.sdrop = false;
    this.smesh = new THREE.Mesh(shieldGeo(a, b), bodyMat(0)); this.smesh.castShadow = true; this.smesh.frustumCulled = false; this.g.add(this.smesh); this.shieldHp = 4; this.sn = V(0, 0, 1); this.sc = V();
  }
  place(x, z, yaw) {
    this.x = x; this.z = z; this.yaw = yaw; this.pose(0);
    for (let i = 0; i < 15; i++) { this.P[i].copy(this.T[i]); this.Pv[i].copy(this.T[i]); this.Vv[i].set(0, 0, 0); }
    if (this.armed) { this.hilt.copy(this.P[8]); this.tip.copy(this.hilt).addScaledVector(this.F, .4).add(_t.set(0, this.wlen * .7, 0)); this.th.copy(this.hilt); this.tt.copy(this.tip); }
    this.draw();
  }
  set(i, l, u, f, y) { this.T[i].set(this.x + this.L.x * l + this.F.x * f, y + u, this.z + this.L.z * l + this.F.z * f); }
  at(out, l, u, f) { const S = this.S; return out.set(this.x + (this.L.x * l + this.F.x * f) * S, this.gy + u * S, this.z + (this.L.z * l + this.F.z * f) * S); }

  // Works out where each point of the body wants to be
  pose(dt) {
    const S = this.S, T = this.T; this.F.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); this.L.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const y = this.gy = floorY(this.x, this.z) + this.lift, sp = this.spd = this.ride ? 0 : Math.hypot(this.mv.x, this.mv.z);
    const run = clamp((sp - 2.2) / 2.6, 0, 1), go = clamp(sp / 1.2, 0, 1); this.ph += dt * (3 + sp * 1.95) * (sp > .1 ? 1 : 0);
    this.crouch = lerp(this.crouch, this.crouchT, 1 - Math.exp(-dt * 8));
    const c = this.crouch, cow = this.cower, t = performance.now() / 1000, hurt = clamp(1 - this.hp / this.maxHp, 0, 1) * (this.limp || 0);
    const bob = Math.abs(Math.sin(this.ph)) * .035 * go, br = Math.sin(t * 1.7 + this.ph) * .006, py = (.93 - c * .32 - cow * .5 - bob - hurt * .04) * S;
    const tilt = this.lean + run * .16 + c * .3 + cow * .35 + hurt * .13, sw = Math.sin(this.ph) * .05 * go + Math.sin(this.ph) * hurt * .06, st = Math.sin(tilt), ct = Math.cos(tilt);
    const twist = this.twist || 0;
    this.set(2, sw * .4, py, -c * .1 * S - cow * .15, y);
    const up = h => py + h * ct * S, fw = h => h * st * S - c * .1 * S - cow * .15;
    this.set(1, sw, up(.51) + br, fw(.51), y); this.set(0, sw * 1.1, up(.68) + br - cow * .1, fw(.68) + (.03 + cow * .12) * S, y);
    this.set(3, .2 * S + sw, up(.45) + br, fw(.45) - twist * .16, y); this.set(4, -.2 * S + sw, up(.45) + br, fw(.45) + twist * .16, y);
    this.set(9, .1 * S, py - .03 * S, -c * .1 * S - cow * .15, y); this.set(10, -.1 * S, py - .03 * S, -c * .1 * S - cow * .15, y);
    // legs
    const mx = sp > .1 ? this.mv.x / sp : 0, mz = sp > .1 ? this.mv.z / sp : 0, stride = lerp(.26, .46, run) * go * S;
    for (const [s, hi, kn, ft] of [[1, 9, 11, 13], [-1, 10, 12, 14]]) {
      const a = this.ph + (s > 0 ? 0 : Math.PI), lim = s < 0 ? 1 - hurt * .55 : 1, k = Math.sin(a) * stride * lim, li = Math.max(0, Math.cos(a)) * lerp(.09, .22, run) * go * lim;
      this.set(ft, s * (.115 + (go < .5 ? .05 : 0)) * S, 0, (go < .5 ? (s > 0 ? .12 : -.1) : 0) + cow * .1, y); T[ft].x += mx * k; T[ft].z += mz * k;
      T[ft].y = floorY(T[ft].x, T[ft].z) + this.lift + (.07 + li) * S; if (this.ride) this.at(T[ft], s * .4, .2, .16);
      if (s < 0 && this.bootT > 0) { this.bootT -= dt; const q = Math.sin(clamp(1 - this.bootT / .4, 0, 1) * Math.PI); T[ft].lerp(this.at(_u, -.04, 1.02, .95), q); }
      ik(T[hi], T[ft], .435 * S, .43 * S, this.F, T[kn]);
    }
    // arms: swing, or hold the weapon or shield
    const down = _z.set(0, -1, 0).addScaledVector(this.F, -.55).clone(), aL = -Math.sin(this.ph) * go * lerp(.16, .3, run);
    if (cow > .3) { this.set(7, .07, py + .62, .2, y); this.set(8, -.07, py + .62, .2, y); }
    else {
      if (this.smesh && this.shieldHp > 0) { if (this.isP) { const r = this.shUp || 0; this.at(T[7], lerp(.3, .27, r), lerp(.98, 1.13, r) - c * .3, lerp(.18, .5, r)); } else this.at(T[7], .16, 1.13 - c * .2, .4); }
      else if (this.wtype === 'bigaxe' && this.armed && !this.free) T[7].copy(this.hilt).lerp(this.tip, .38);
      else this.set(7, .3 * S, up(-.03) + run * .16, fw(.0) + aL + .08 + run * .1, y);
      if (this.armed && !this.free) T[8].copy(this.hilt); else if (this.reach > 0) { this.reach -= dt; this.at(T[8], .1, .95 - c * .3, .24); } else this.set(8, -.3 * S, up(-.03) + run * .16, fw(.0) - aL + .08 + run * .1, y);
    }
    ik(T[3], T[7], .28 * S, .27 * S, down.clone().addScaledVector(this.L, .5), T[5]); ik(T[4], T[8], .28 * S, .27 * S, down.addScaledVector(this.L, -.7), T[6]);
  }
  hitImpulse(a, b, t, dir, f) { this.Vv[a].addScaledVector(dir, f * (1 - t)); this.Vv[b].addScaledVector(dir, f * t); this.Vv[1].addScaledVector(dir, f * .3); }

  physics(dt, moved) {
    if (this.asleep) return;
    const P = this.P, Q = this.Pv, W = this.Vv, k = 420 * this.m * this.m, c = 24 * (.25 + .75 * this.m), gr = 15 * (1 - this.m);
    for (let i = 0; i < 15; i++) {
      const p = P[i], v = W[i], t = this.T[i];
      if (moved && !this.dead) { p.x += moved.x; p.z += moved.z; p.y += moved.y; }
      Q[i].copy(p);
      const d = Math.exp(-(this.dead ? .6 : c) * dt);
      if (!this.dead) { v.x += (t.x - p.x) * k * dt; v.y += (t.y - p.y) * k * dt; v.z += (t.z - p.z) * k * dt; }
      v.multiplyScalar(d); v.y -= (this.dead ? 13 : gr) * dt;
      const sp = v.length(); if (sp > 16) v.multiplyScalar(16 / sp);
      p.addScaledVector(v, dt);
    }
    for (let it = 0; it < (this.dead ? 5 : 2); it++) {
      for (const [a, b, r] of this.rest) { _t.subVectors(P[b], P[a]); const d = _t.length() || 1e-4, e = (d - r) / d * .5; P[a].addScaledVector(_t, e); P[b].addScaledVector(_t, -e); }
      if (this.dead) for (const [a, b, r0] of APART) { const r = r0 * this.S; _t.subVectors(P[b], P[a]); const d = _t.length() || 1e-4; if (d < r) { const e = (d - r) / d * .5; P[a].addScaledVector(_t, e); P[b].addScaledVector(_t, -e); } }
    }
    for (let i = 0; i < 15; i++) {
      const p = P[i], g = floorY(p.x, p.z) + this.lift + (i > 10 ? .055 : i < 3 ? .12 : .07) * this.S;
      if (p.y < g) { p.y = g; if (this.dead) { p.x = lerp(p.x, Q[i].x, .45); p.z = lerp(p.z, Q[i].z, .45); } }
      W[i].subVectors(p, Q[i]).divideScalar(dt);
    }
    if (this.dead) { this.deadT += dt; if (this.deadT > 7 && !this.held) this.asleep = true; }
  }
  // The weapon is a spring with weight: it chases its target instead of snapping to it
  weaponPhysics(dt, kH, kT, damp, moved) {
    if (!this.armed) return;
    const h = this.hilt, t = this.tip;
    if (this.free) {
      if (this.freeT > 5) return; this.freeT = (this.freeT || 0) + dt;
      for (const [p, v] of [[h, this.vh], [t, this.vt]]) { v.y -= 13 * dt; p.addScaledVector(v, dt); const g = floorY(p.x, p.z) + .03; if (p.y < g) { p.y = g; v.multiplyScalar(.7); v.y = Math.abs(v.y) * .15; } }
    } else {
      if (moved) { h.add(moved); t.add(moved); }
      this.vh.addScaledVector(_t.subVectors(this.th, h), kH * dt).multiplyScalar(Math.exp(-2 * damp * Math.sqrt(kH) * dt));
      this.vt.addScaledVector(_t.subVectors(this.tt, t), kT * dt).multiplyScalar(Math.exp(-2 * damp * Math.sqrt(kT) * dt));
      h.addScaledVector(this.vh, dt); t.addScaledVector(this.vt, dt);
      const s = this.P[4], r = .53 * this.S; _t.subVectors(h, s); const d = _t.length(); if (d > r) h.copy(s).addScaledVector(_t, r / d);
    }
    _t.subVectors(t, h); const d = _t.length() || 1e-4; t.copy(h).addScaledVector(_t, this.wlen / d);
    if (!this.free) { const g = floorY(t.x, t.z) + .03; if (t.y < g) { t.y = g; if (this.vt.y < 0) this.vt.y = 0; } this.P[8].lerp(h, .8); }
  }
  // Blood soaks in where the blade landed
  stain(world, a, b, size) {
    let best = null, bd = 1e9;
    for (const m of this.meshes) { const u = m.userData; if (!((u.a === a && u.b === b) || (u.a === b && u.b === a))) continue; best = best || []; best.push(m); }
    if (!best) return;
    for (const m of best) {
      m.updateMatrixWorld(); const l = m.worldToLocal(world.clone()), w = m.material.userData.w.value; let i = w.findIndex(v => v.w <= 0); if (i < 0) i = Math.floor(Math.random() * 4);
      w[i].set(l.x, l.y, l.z, .02); this.stains.push({ v: w[i], to: size });
    }
  }
  splash(n = 1) { // someone else's blood on you
    for (let i = 0; i < n; i++) { const m = this.meshes[Math.floor(Math.random() * this.meshes.length)], g = m.geometry.attributes.position, j = Math.floor(Math.random() * g.count), w = m.material.userData.w.value, e = w.findIndex(v => v.w <= 0); if (e < 0) continue; w[e].set(g.getX(j), g.getY(j), g.getZ(j), rand(.025, .06)); }
  }
  bloodyBlade(s) { const w = this.wmesh.material.userData.w.value; let i = w.findIndex(v => v.w <= 0); if (i < 0) i = Math.floor(rand(0, 4)); w[i].set(0, s * this.wlen, .01, rand(.09, .2)); }
  die() { this.dead = true; this.m = 0; this.hp = 0; if (this.armed) { this.free = true; this.freeT = 0; } }
  draw(dt = 0) {
    for (let i = this.stains.length; i--;) { const s = this.stains[i]; s.v.w = Math.min(s.to, s.v.w + dt * (s.to - s.v.w + .02) * .8); if (s.v.w >= s.to - .002) this.stains.splice(i, 1); }
    if (this.asleep && this.drawnAsleep) return; this.drawnAsleep = this.asleep;
    const P = this.P, by = _d.subVectors(P[1], P[2]), side = _e.subVectors(P[3], P[4]), fz = this.bz; fz.crossVectors(side, by).normalize();
    for (const m of this.meshes) {
      const u = m.userData;
      if (u.mode === 'torso') { m.position.copy(P[2]); orient(m.quaternion, by, fz); }
      else if (u.mode === 'head') { m.position.copy(P[0]); orient(m.quaternion, _f.subVectors(P[0], P[1]).addScaledVector(by, .4), this.look || fz); }
      else { m.position.copy(P[u.a]); orient(m.quaternion, _f.subVectors(P[u.b], P[u.a]), u.a > 10 ? (this.dead ? fz : this.F) : fz); }
    }
    if (this.armed) { this.wmesh.position.copy(this.hilt); orient(this.wmesh.quaternion, _f.subVectors(this.tip, this.hilt), this.edge); }
    else if (this.sheathed) { this.wmesh.position.copy(P[9]).addScaledVector(this.L, .1 * this.S).addScaledVector(this.F, .06); this.wmesh.position.y += .06; orient(this.wmesh.quaternion, _f.set(0, -.86, 0).addScaledVector(this.F, -.5), this.F); }
    if (this.smesh) {
      if (this.shieldHp > 0 && !this.dead) { this.sn.copy(this.F).multiplyScalar(1).addScaledVector(this.L, .25).normalize(); this.sc.copy(P[7]).addScaledVector(this.sn, .06); this.smesh.position.copy(this.sc); orient(this.smesh.quaternion, _f.set(0, 1, 0), this.sn); }
      else if (!this.sdrop) { this.sdrop = true; const p = this.smesh.position; p.y = floorY(p.x, p.z) + .05; this.smesh.rotation.set(-Math.PI / 2 + .06, 0, rand(0, 6)); }
    }
  }
  remove() { this.g.parent && this.g.parent.remove(this.g); this.g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); }
}
const _d = V(), _e = V(), _f = V();
Object.defineProperty(Human.prototype, 'bz', { get() { return this._bz || (this._bz = V(0, 0, 1)); } });
export { orient, IDX };
