// sky_a: something very far away, in two halves
import * as THREE from 'three';
import { TAU, rng, clamp, lerp } from './util.js';
const FAR = 250, TALL = 5, W = .275, GAP = .018, DEEP = .11, DROP = .045, TURN = Math.PI / 12, SX = .011, SY = .026;
const own = new THREE.Scene(), eye = new THREE.OrthographicCamera(-.6, .6, 1.2, -1.2, 1, 20); let city = null, rt = null, whole = 0, mesh = null, U = null, world = null, near = false, glow = -1, skip = -1, lag = 0, plan = null, id = null, k = Math.floor(Date.now() / 3e5) % 9600, veil = 1, quiet = 0, seen = false; export let shift = 0;
export const now = { k: 0, yaw: 0, turn: 0, far: new THREE.Vector3(0, .5, 1).normalize(), dir: new THREE.Vector3(0, .5, 1).normalize(), here: false, face: 1 };

// ------------------------------------------------------------ the shape: a dark crystal in two halves, in three states, in one mesh
// Every piece is a solid with flat faces. chop() cuts one along a plane and closes the cut
const mid = l => { const c = [0, 0, 0]; for (const v of l) for (let q = 0; q < 3; q++) c[q] += v[q] / l.length; return c; };
function chop(faces, n, d) {
  const out = [], rim = [], at = v => v[0] * n[0] + v[1] * n[1] + v[2] * n[2] - d;
  for (const f of faces) { const l = []; f.p.forEach((a, i) => { const b = f.p[(i + 1) % f.p.length], x = at(a), y = at(b); if (x <= 0) l.push(a); if ((x < 0 && y > 0) || (x > 0 && y < 0)) { const t = x / (x - y), c = a.map((v, q) => v + (b[q] - v) * t); l.push(c); rim.push(c); } }); if (l.length > 2) out.push({ p: l, k: f.k }); }
  if (rim.length > 2) { const c = mid(rim), u = Math.abs(n[1]) > .7 ? [1, 0, 0] : [0, 1, 0], e = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], g = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]], a = v => Math.atan2((v[0] - c[0]) * g[0] + (v[1] - c[1]) * g[1] + (v[2] - c[2]) * g[2], (v[0] - c[0]) * e[0] + (v[1] - c[1]) * e[1] + (v[2] - c[2]) * e[2]); out.push({ p: rim.sort((p, q) => a(p) - a(q)), k: .8 }); }
  return out;
}
function build() {
  const P = [], N = [], S = [], a = new THREE.Vector3(), b = new THREE.Vector3(); let st = 0, side = 1;
  const solid = (faces, move = v => v) => { const all = mid(faces.flatMap(f => f.p.map(move))); for (const f of faces) { const l = f.p.map(move), c = mid(l); for (let i = 1; i < l.length - 1; i++) { let [p, q, r] = [l[0], l[i], l[i + 1]]; a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]); a.cross(b); const w = a.length(); if (w < 1e-8) continue; a.divideScalar(w); if (a.x * (c[0] - all[0]) + a.y * (c[1] - all[1]) + a.z * (c[2] - all[2]) < 0) { a.negate(); [q, r] = [r, q]; } for (const v of side < 0 ? [p, r, q] : [p, q, r]) { P.push(v[0] * side, v[1] - (side > 0 ? DROP : 0), v[2]); N.push(a.x * side, a.y, a.z); S.push(st, side, f.k); } } } };
  const T = [GAP, 1, 0], B = [GAP, -1, 0], O = [W, 0, 0], X = GAP + DEEP * .23, D = [X, 0, DEEP], E = [X, 0, -DEEP], half = [[T, O, D, 1], [T, E, O, 1], [B, D, O, 1], [B, O, E, 1], [T, D, E, .4], [B, E, D, .4]].map(f => ({ p: f.slice(0, 3), k: f[3] }));
  // cut a half into pieces, a little differently on each side
  const pieces = (r, ys, lean) => { let rest = half; const L = []; for (const y of ys) { const n = [(r() - .5) * lean, 1, (r() - .5) * lean], w = Math.hypot(...n); n.forEach((v, q) => n[q] = v / w); const d = y * n[1] + W * .4 * n[0]; L.push(chop(rest, n, d)); rest = chop(rest, n.map(v => -v), -d); } L.push(rest); return L; };
  const split = (f, r, x) => { const n = [1, (r() - .5) * 1.3, (r() - .5) * .8], w = Math.hypot(...n), c = mid(f.flatMap(q => q.p)); n.forEach((v, q) => n[q] = v / w); const d = c[0] * n[0] * x + c[1] * n[1] + c[2] * n[2]; return [chop(f, n, d), chop(f, n.map(v => -v), -d)]; };
  for (side of [-1, 1]) {
    const r = rng(side < 0 ? 417 : 873); st = 0; solid(half);
    // half-formed: whole at the bottom, then pieces with others still missing between them
    st = 1; pieces(r, [-.12, .1, .3, .5, .7], .9).forEach((f, i) => { if (!i) return solid(f); const [p, q] = split(f, r, 1); if (side < 0 ? i !== 2 && i !== 4 : i !== 3) solid(p); if (side < 0 ? i === 2 || i === 5 : i === 1 || i === 4) solid(q); });
    // cracked and broken: every piece there is has slipped, and the ends are gone
    st = 2; pieces(r, [-.84, -.55, -.27, .02, .3, .58, .82], 1.1).forEach((f, i) => { if (!i || i === 7) return; split(f, r, 1).forEach((h, m) => { if (m && (i === (side < 0 ? 5 : 2))) return; const c = mid(h.flatMap(q => q.p)), t = (r() - .5) * .34, co = Math.cos(t), si = Math.sin(t), dx = (m ? .035 : .006) + r() * .02, dy = c[1] * .05 + (r() - .5) * .025; solid(h, v => { const x = v[0] - c[0], y = v[1] - c[1]; return [c[0] + x * co - y * si + dx, c[1] + x * si + y * co + dy, v[2] * .97]; }); }); });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('st', new THREE.Float32BufferAttribute(S, 3));
  U = { rot: { value: new THREE.Matrix3() }, L: { value: new THREE.Vector3(0, 1, 0) }, lc: { value: new THREE.Color() }, stage: { value: new THREE.Vector2(0, 0) }, amt: { value: 0 }, eye: { value: new THREE.Vector3() }, go: { value: 0 }, night: { value: 0 }, dust: { value: 0 }, el: { value: .5 }, a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() } };
  const m = new THREE.ShaderMaterial({ uniforms: U, fog: false, vertexShader: `attribute vec3 st;uniform mat3 rot;uniform vec2 stage;varying vec3 p,n;varying float sd,tn;
void main(){p=position;n=normal;sd=st.y;tn=st.z;float w=st.y<0.?stage.x:stage.y;gl_Position=abs(st.x-w)<.5?projectionMatrix*viewMatrix*vec4(rot*position,1.):vec4(2.,2.,2.,1.);}`,
    fragmentShader: `uniform mat3 rot;uniform vec3 L,lc,a,b,c,eye;uniform float amt,go,night,dust,el;varying vec3 p,n;varying float sd,tn;
float h(vec2 v){return fract(sin(dot(v,vec2(41.3,289.1)))*43758.5453);}
void main(){
float hy=el+p.y*${(TALL / FAR).toFixed(3)};vec3 s=mix(c,b,smoothstep(-.05,.22,hy));s=mix(s,a,smoothstep(.18,.75,hy));vec3 far=mix(s,mix(c,b,.45),.3*(1.-night));
vec3 wn=rot*n;float d=max(0.,dot(wn,L));vec3 k=vec3(.02,.024,.038)*mix(1.,.6,night)*(.75+.25*wn.y)+lc*d;k*=tn;k=mix(k,far,mix(.19,.24,night));
if(amt>0.&&sd<0.){ // the city stands inside the left half: look through the face at towers further in
vec3 v=normalize(eye),li=vec3(0.);float seen=1.;
for(int i=0;i<5;i++){float f=.02+float(i)*.045;vec3 q=p+v*f;float in_=1.-(abs(q.x)/${W}+abs(q.y)+abs(q.z)/${DEEP}*.6);if(in_<.0||q.x>-.02)continue;
float w=.036+.006*float(i);float t=q.x+q.z*.35+float(i)*.017;float id=floor(t/w),fx=fract(t/w);float up=h(vec2(id,float(i)+3.));
float tower=step(.1,fx)*step(fx,.92)*step(abs(q.y),(1.-abs(q.x)/${W})*(.55+.45*up)*.93);
vec2 g=vec2(fx*2.,q.y/.05+up*7.);vec2 c2=floor(g),o=abs(fract(g)-.5);float r=h(c2+vec2(id*7.,float(i)*13.));
float win=(1.-smoothstep(.2,.32,o.x))*(1.-smoothstep(.24,.36,o.y))*step(.24,r);
float on=smoothstep(0.,.09,go*1.12-(clamp(in_*1.5,0.,1.)*.62+h(c2*1.7+id)*.36));
li+=seen*tower*win*on*vec3(1.3,.35,.004)*(.65+.6*h(c2+id*3.))*exp(-float(i)*.28);seen*=1.-tower*.5;}
float core=clamp(1.-(abs(p.x+.12)/.17+abs(p.y)*.95),0.,1.);
k=k*(1.-.35*amt)+amt*(li+vec3(.3,.09,.001)*(.35+.9*core)*smoothstep(.0,1.,go));}
k=mix(k,s,dust);gl_FragColor=vec4(k,1.);}` });
  city = new THREE.Mesh(g, m); city.frustumCulled = false; own.add(city);
  // the picture is drawn much larger than it is shown, then smoothed down, so its edges are soft
  rt = new THREE.WebGLRenderTarget(192, 384, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.4), new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture }, at: { value: now.dir } }, transparent: true, fog: false, vertexShader: `uniform vec3 at;varying vec2 v;void main(){v=uv;vec3 x=normalize(cross(at,vec3(0.,1.,0.))),y=cross(x,at);gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(at*${FAR.toFixed(1)}+(x*position.x+y*position.y)*${TALL.toFixed(1)}),1.);}`,
    fragmentShader: `uniform sampler2D t;varying vec2 v;void main(){vec4 q=texture2D(t,v);if(q.a<.03)discard;gl_FragColor=vec4(q.rgb/q.a,q.a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); mesh.name = 'sky_a'; mesh.frustumCulled = false; mesh.renderOrder = -1; mesh.matrixAutoUpdate = false;
  const o = [0, 1, 2].map(q => { const l = []; for (let i = 0; i < S.length / 9; i++) if (S[i * 9] === q) l.push(i); return l; }), all = o.flat(); whole = o[0].length * 3; for (const q in g.attributes) { const s = g.attributes[q].array, d = new Float32Array(s.length); all.forEach((v, i) => d.set(s.subarray(v * 9, v * 9 + 9), i * 9)); s.set(d); }
}

// ------------------------------------------------------------ where it is this time
const dice = (n, q) => { const r = rng((n * 7919 + q * 104729 + 13) >>> 0); r(); r(); return r(); }, gone = n => dice(n, 1) < .26;
// Every time: the other side of the sky, another height, another 15 degrees
function spot(n, night, must) {
  const far = (n * .618034) % 1, m = (night ? 78 + far * 62 : 34 + far * 66) * Math.PI / 180, az = n % 2 ? m : -m, el = .5 + ((n * .381966 + .3) % 1) * .3, c = Math.cos(el), turn = [0, 1, 2, 1, 0, -1, -2, -1][n % 8] * TURN;
  return { k: n, here: must || !gone(n) || (gone(n - 1) && !(n % 3)), dir: new THREE.Vector3(Math.sin(az) * c, Math.sin(el), Math.cos(az) * c), yaw: az + Math.PI + turn, face: Math.cos(turn) }; // face: how far the +x half is to the viewer's right
}
function put(s) { now.far.copy(s.dir); face(); now.k = s.k; now.here = s.here; now.yaw = s.yaw; now.face = s.face; face(); glow = skip = -1; U.amt.value = U.go.value = 0; }
const about = (v, o, h) => { const c = Math.cos(h), q = Math.sin(h); return o.set(v.x * c - v.z * q, v.y, v.x * q + v.z * c); }, T4 = new THREE.Matrix4(), D2 = new THREE.Vector3(); function face() { about(now.far, now.dir, now.turn); if (U) U.rot.value.setFromMatrix4(T4.makeRotationY(now.yaw - now.turn)); }
const tmp = new THREE.Matrix3(), tint = new THREE.Color(), F = new THREE.Vector3(), M3 = new THREE.Vector3(), inview = (cam, d, q) => { cam.getWorldDirection(F); return F.dot(d) > q; };
const rim = c => Math.cos(Math.atan(Math.tan((c.fov || 62) * Math.PI / 360) * Math.hypot(1, c.aspect || 1.8))) - .07; // just past the corners of the screen
const clearTo = cam => { const o = cam.position, d = now.dir; for (let i = 1; i < 30; i++) if (world.inside(o.x + d.x * i * 2, o.y + d.y * i * 2, o.z + d.z * i * 2)) return false; return true; };
// Is any writing on the screen over it? v: the camera's part of the screen, t: boxes, all from 0 to 1
function covered(cam, v, t) { M3.copy(now.dir).transformDirection(cam.matrixWorldInverse); if (M3.z > -.05) return false; const e = cam.projectionMatrix.elements, x = (M3.x * e[0] / -M3.z * .5 + .5) * v[2] + v[0], y = (.5 - M3.y * e[5] / -M3.z * .5) * v[3] + v[1], w = SX * e[0] * .5 * v[2] + .012, h = SY * e[5] * .5 * v[3] + .015; return t.some(b => b[0] < x + w && b[2] > x - w && b[1] < y + h && b[3] > y - h); }
const clock = () => Date.now() / 6e5 - .235 + shift, part = () => { const t = clock(); return t - Math.floor(t); };

// calm: walking about outside, with nothing going on. carving: where it is, if there is one down here
export function update(dt, Wd, cams, o) {
  if (o.carving && !near) for (const p of o.players) if (Math.hypot(p.pos.x - o.carving.x, p.pos.z - o.carving.z) < 5.5) near = true;
  if (!Wd || Wd.rooms || !Wd.skyU || Wd.kind === 'cine') { if (Wd !== world) { world = Wd; mesh?.removeFromParent(); } return; }
  if (!mesh) { build(); if (o.save.sky > 0) k = o.save.sky % 1e6 | 0; } const fresh = Wd !== world; if (fresh) { world = Wd; Wd.scene.add(mesh); veil = 1; quiet = 0; }
  now.turn = o.turn || 0; face();
  // a new day, a new night or a new run, and only while nobody is looking
  const c = o.cycle ? Math.floor(clock()) * 2 + (part() < .53 ? 0 : 1) : 0, want = c + '/' + o.run; if (want !== id && !(o.hold && id !== null)) { const s = spot(k + 1, Wd.night > .5, near && o.calm0); if (fresh || id === null || o.force || veil >= 1 || (!(now.here && cams.some(q => inview(q, now.dir, rim(q)))) && !(s.here && cams.some(q => inview(q, about(s.dir, D2, now.turn), rim(q)))))) { k++; id = want; o.save.sky = k; put(s); } }
  if (near && !now.here && o.calm0 && (veil >= 1 || !cams.some(q => inview(q, now.dir, rim(q))))) now.here = true; // it is always there for somebody who has found the carving
  const S = Wd.skyU, L = Wd.sun; U.a.value.copy(S.a.value); U.b.value.copy(S.b.value); U.c.value.copy(S.c.value); U.night.value = Wd.night || 0;
  // its own light: a warm sun by day, a dim blue moon from the other side at night
  F.copy(L.position).sub(L.target.position); const nk = clamp((U.night.value - .3) * 2.5, 0, 1), sx = F.x * -now.dir.z + F.z * now.dir.x > 0 ? 1 : -1, sd = nk > .5 ? -sx : sx; U.el.value = now.dir.y; U.L.value.set(-now.dir.z * sd, 0, now.dir.x * sd).normalize().multiplyScalar(.85).addScaledVector(now.dir, -.45); U.L.value.y += .4; U.L.value.normalize(); U.lc.value.setRGB(lerp(.05, .03, nk), lerp(.045, .036, nk), lerp(.046, .054, nk));
  // never behind writing: it waits for a title to go, and slips into the haze if words cross it later
  quiet = o.title ? 0 : quiet + dt; const over = now.here && o.text.length && cams.some((q, i) => covered(q, o.views[i], o.text)); if (veil >= 1 && quiet < .8) { /* not yet */ } else if (over) veil = Math.min(1, veil + dt / .3); else if (quiet >= .8) veil = cams.some(q => inview(q, now.dir, rim(q))) ? Math.max(0, veil - dt / 2.5) : 0;
  mesh.visible = now.here && veil < 1; U.dust.value = Math.max(clamp((Wd.stormK || 0) * 1.6, 0, 1), veil); const calm = o.calm && now.here && veil <= 0 && quiet > .8 && !(Wd.stormK > .15);
  // the glow
  if (glow < 0 && skip < 0 && calm && (near || o.glow) && (o.glow || cams.some(q => inview(q, now.dir, .86) && clearTo(q)))) { glow = 0; near = false; }
  if (glow >= 0) { glow += dt; if (!calm && glow < 3) near = true; if (!calm || glow >= 4) glow = -1; else if (plan) plan.at.length = 0; } // quiet for the rest of that day
  U.go.value = glow < 0 ? 0 : Math.min(1, glow / 1.9); const ez = q => q * q * (3 - 2 * q); U.amt.value = glow < 0 ? 0 : ez(clamp(glow / .35, 0, 1)) * ez(clamp((4 - glow) / 1.2, 0, 1)) * (.86 + .14 * Math.cos((glow - 1.9) * TAU / .95)); // window by window, a gentle throb, and quiet again
  // the skip: once or twice a day
  const D = Math.floor(clock()), t = part(); if (!plan || plan.d !== D) { const q = dice(D, 5) < .5 ? 1 : 2; plan = { d: D, at: Array.from({ length: q }, (_, i) => (i + dice(D, 6 + i)) / q) }; plan.at = plan.at.filter(q => q > t - .25); }
  if (glow < 0 && skip < 0 && calm && !near && (o.skip || (o.cycle && plan.at.length && t >= plan.at[0]))) { if (!o.skip) plan.at.shift(); skip = 0; lag = dice(D, 9 + plan.at.length) < .4 ? 0 : .2; }
  if (skip >= 0) { skip += dt; if (!calm || skip > 1.05 + lag) skip = -1; }
  const st = t => skip < 0 || t < 0 || t >= 1.05 ? 0 : t < .52 ? 1 : 2; U.stage.value.set(st(skip), st(skip - lag)); city.geometry.setDrawRange(0, skip < 0 ? whole : Infinity); if (mesh.visible) picture(o.R);
}
function picture(R) {
  eye.position.copy(now.dir).multiplyScalar(-10); eye.lookAt(0, 0, 0); U.eye.value.copy(now.dir).applyMatrix3(tmp.copy(U.rot.value).transpose()); const o = R.getRenderTarget(), sc = R.getScissorTest(), al = R.getClearAlpha(), ac = R.autoClear, sh = R.shadowMap.autoUpdate; R.getClearColor(tint);
  R.setScissorTest(false); R.setRenderTarget(rt); R.setClearColor(0, 0); R.autoClear = true; R.shadowMap.autoUpdate = false; R.render(own, eye); R.setRenderTarget(o); R.setClearColor(tint, al); R.setScissorTest(sc); R.autoClear = ac; R.shadowMap.autoUpdate = sh;
}
export const later = q => { shift += q; };
export const peek = () => ({ ...now, dir: now.dir.toArray(), glow, skip, near, whole: whole / 3, amt: U?.amt.value, veil, plan, tris: mesh ? city.geometry.attributes.position.count / 3 : 0, stage: U?.stage.value.toArray() });
