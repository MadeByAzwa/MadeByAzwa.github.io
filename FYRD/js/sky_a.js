// sky_a: one far thing in the sky. Two halves, three stages each, drawn behind everything else
import { THREE } from './core.js';
const D = 380, H = 30, W = 8.4, Z = 7, GAP = 1.3, LOW = 2.2, GLOW = 4, CUT = 1, STEP = Math.PI / 12, NIGHT = 20, DAY = 6.5;
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- shape ---------- */
// one half of the crystal: five flat sides that meet at a point above and below, thin at the gap
function half(side, stage) { // side -1 or 1; stage 0 whole, 1 half formed, 2 cracked and broken
  let seed = side > 0 ? 71 : 23; const R = () => hash(seed++ * 1.37), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  const mid = [[0, -.14 * Z], [0, .14 * Z], [.36 * W, .72 * Z], [W, 0], [.36 * W, -.72 * Z]].map(([x, z]) => [side * (GAP + x), 0, z]), top = [side * GAP, H, 0], low = [side * GAP, -H, 0], whole = []; for (let i = 0; i < 5; i++) for (const t of [top, low]) whole.push([mid[i], mid[(i + 1) % 5], t]);
  const heart = B => { const c = [0, 0, 0]; let n = 0; for (const f of B) for (const p of f) { n++; for (let k = 0; k < 3; k++) c[k] += p[k]; } return c.map(v => v / n); };
  const cut = (B, n, o) => { const keep = [], rim = []; for (const f of B) { const g = []; for (let i = 0; i < f.length; i++) { const p = f[i], q = f[(i + 1) % f.length], dp = dot(n, sub(p, o)), dq = dot(n, sub(q, o)); if (dp >= 0) g.push(p); if (dp * dq < 0) { const t = dp / (dp - dq), m = p.map((v, k) => v + (q[k] - v) * t); g.push(m); rim.push(m); } } if (g.length > 2) keep.push(g); } if (rim.length > 2) { const c = heart([rim]), u = unit(sub(rim[0], c)), w = cross(n, u); keep.push(rim.sort((a, b) => Math.atan2(dot(sub(a, c), w), dot(sub(a, c), u)) - Math.atan2(dot(sub(b, c), w), dot(sub(b, c), u)))); } return keep; };
  let bits = [whole]; if (stage) for (let i = 0; i < 9; i++) { const y = -21 + i * 5.2 + (R() - .5) * 3, k = 1 - Math.abs(y) / H, o = [side * (GAP + W * k * (.2 + R() * .5)), y, 0], n = unit([(R() - .5) * 1.5, i % 3 === 1 ? .35 : 1, (R() - .5) * .8]), next = []; for (const B of bits) { const c = heart(B); if (Math.abs(c[1] - y) > 13) { next.push(B); continue; } for (const m of [n, n.map(v => -v)]) { const g = cut(B, m, o); if (g.length > 3) next.push(g); } } bits = next; }
  const P = [], N = [], I = []; for (const B of bits) { const c = heart(B), r = R(), r2 = R(), r3 = R(), up = c[1]; let k = 1, move = [0, 0, 0], lean = 0;
    if (stage === 1) { if (up > 15 || up > 2 && r < .5 || r < .1) continue; k = .97; } if (stage === 2) { if (r < .16) continue; k = .84 + r2 * .06; const far = r > .74 ? 2.2 : .5; move = [side * r3 * far, (r2 - .6) * far * 1.3, 0]; lean = (r3 - .5) * (r > .74 ? .7 : .14); }
    const co = Math.cos(lean), si = Math.sin(lean), at = p => { const d = sub(p, c).map(v => v * k); return [c[0] + d[0] * co - d[1] * si + move[0], c[1] + d[0] * si + d[1] * co + move[1], c[2] + d[2] + move[2]]; }, C = at(c);
    for (const f of B) { const q = f.map(at); let n = [0, 0, 0]; for (let i = 0; i < q.length; i++) { const e = cross(sub(q[i], C), sub(q[(i + 1) % q.length], C)), v = cross(sub(q[(i + 1) % q.length], q[0]), sub(q[(i + 2) % q.length], q[0])); if (i < q.length - 2) n = n.map((t, j) => t + v[j]); } n = unit(n); const flip = dot(n, sub(heart([q]), C)) < 0; if (flip) n = n.map(v => -v); const b = P.length / 3; for (const p of q) { P.push(...p); N.push(...n); } for (let i = 1; i < q.length - 1; i++) flip ? I.push(b, b + i + 1, b + i) : I.push(b, b + i, b + i + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
const VERT = 'varying vec3 p,n,m,e,g;void main(){p=position;g=transpose(mat3(modelMatrix))*((modelMatrix*vec4(position,1.)).xyz-cameraPosition);e=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;m=normal;n=normalize(mat3(modelMatrix)*normal);vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;float k=clamp((modelViewMatrix[3].z-q.z)/(44.*length(modelMatrix[0].xyz))+.5,0.,1.);gl_Position.z=gl_Position.w*(1.-1.3e-5+1.25e-5*k);}';
const FRAG = `varying vec3 p,n,m,e,g;uniform vec3 top,low,glow,dir,sun,to;uniform float haze,veil,lit,fade,dead;
float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}float cn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 l=normalize(vec3(dir.x,dir.y*.55,dir.z)),v=normalize(e);float y=max(v.y,0.);vec2 q=v.xz/(y+.18)*2.;float cl=cn(q)*.5+cn(q*2.3)*.3+cn(q*5.)*.2,cv=smoothstep(.35,.75,cl)*smoothstep(.02,.22,y);
vec3 s=mix(low,top,smoothstep(0.,.5,y));s=mix(s,s*.5,cv)+glow*pow(max(dot(v,normalize(vec3(dir.x,dir.y*.25,dir.z))),0.),5.)*(1.-cl*.7)*1.6;
vec3 nn=normalize(n);float cutf=.72+.62*dot(nn,normalize(vec3(.75,.42,.3)));vec3 c=vec3(.03,.032,.042)*cutf; // every face a little lighter or darker than the next
vec3 su=mix(sun,vec3(dot(sun,vec3(.33))),.55);c=c*(.2+s*1.3)+c*su*max(dot(nn,l),0.)*2.6+(vec3(.044,.052,.078)+s*.03)*(.12+1.05*cutf);
float d=1.-clamp((abs(p.x)-1.3)/8.4+abs(p.y)/30.,0.,1.),hz=min(.95,haze+cv*veil);c=mix(c,s,hz)*(.86+.17*cutf);
c+=(vec3(.007,.0092,.0135)+s*.03)*(1.-smoothstep(.0,.07,d))*(1.-hz*.4); // a very faint light on the edge
vec3 look=normalize(g);float amb=0.;for(int k=0;k<3;k++){ // the city is inside: three streets of windows, each deeper than the last
float z=1.2+float(k)*2.1;vec3 q=p+look*z;vec2 a=q.xy/vec2(1.15,1.5)+float(k)*vec2(.37,.61),i=floor(a),f=abs(fract(a)-.5),fw=fwidth(a)*.6+.02;
float inn=1.-clamp((abs(q.x)-1.3)/8.4+abs(q.y)/30.,0.,1.),w=(1.-smoothstep(.27-fw.x,.27+fw.x,f.x))*(1.-smoothstep(.29-fw.y,.29+fw.y,f.y))*step(.52,h(i+float(k)*17.))*step(.03,inn);
amb+=w*step(inn*.8+h(i+3.)*.2,lit)*(1.-float(k)*.24);}
float body=smoothstep(d*.8-.12,d*.8+.12,lit)*.17;c=mix(c,vec3(1.,.27+.1*(1.-fade),.012)*1.08*(.8+.35*cutf),min(1.,amb*.95+body)*fade*(1.-dead)*(1.-hz*.22));
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

/* ---------- where it is, and when ---------- */
export function skyA(scene, skyU) {
  let set = null; const root = new THREE.Group(), to = new THREE.Vector3(0, .3, 1), share = { top: skyU.top, low: skyU.low, glow: skyU.glow, dir: skyU.dir, sun: { value: new THREE.Color() }, to: { value: to }, haze: { value: .3 }, veil: { value: .1 } }, v = new THREE.Vector3(), q = new THREE.Vector3();
  const part = () => { const m = new THREE.Mesh(set[0][0], new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: VERT, fragmentShader: FRAG, fog: false, uniforms: { ...share, lit: { value: 0 }, fade: { value: 0 }, dead: { value: 0 } } })); m.frustumCulled = false; root.add(m); return m; }; let L, R; root.visible = false; root.scale.setScalar(.7); scene.add(root);
  const st = { slot: null, spot: null, glow: -1, cut: -1, due: [], day: null, hour: 0, near: false, off: 0 };
  const there = d => hash(d * 3.7 + 5) > .32, place = s => { // everything about one day or night comes from its number, so a save needs nothing new
    if (!there(Math.floor(s / 2))) return { on: false }; let a = 0, n = 0; for (let i = 2; i <= s; i++) if (there(Math.floor(i / 2))) { n++; a += 1.15 + hash(i * 1.9 + 2) * 3.9; } return { on: true, dir: new THREE.Vector3(Math.sin(a) * Math.cos(.3 + hash(s * 2.3) * .13), Math.sin(.3 + hash(s * 2.3) * .13), Math.cos(a) * Math.cos(.3 + hash(s * 2.3) * .13)), turn: (n - 2) * STEP }; };
  const seen = (cam, d) => { v.copy(d).transformDirection(cam.matrixWorldInverse); const t = Math.tan(cam.fov * Math.PI / 360); return v.z < 0 && Math.abs(v.x / v.z) < t * cam.aspect + .16 && Math.abs(v.y / v.z) < t + .16; };
  const show = (l, r) => { L.geometry = set[0][l]; R.geometry = set[1][r]; L.material.uniforms.dead.value = l === 2 ? 1 : 0; R.material.uniforms.dead.value = r === 2 ? 1 : 0; };
  const move = s => { st.slot = s; st.spot = place(s); st.glow = -1; st.cut = -1; if (!st.spot.on) return; const d = st.spot.dir; to.copy(d); root.rotation.y = Math.atan2(-d.x, -d.z) + st.spot.turn; };
  const slotOf = S => (S.day + st.off) * 2 + (S.hour >= NIGHT || S.hour < DAY ? 1 : 0), clock = h => h < DAY ? h + 24 : h;
  function plan(S, now) { st.day = S.day + st.off; const n = Math.random() < .5 ? 1 : 2; st.due = Array.from({ length: n }, () => now + .2 + Math.random() * Math.max(.2, 29.6 - now)); }
  return {
    st, root, slotOf, place,
    startGlow() { if (root.visible && st.cut < 0 && st.glow < 0) st.glow = 0; }, startCut() { if (root.visible && st.cut < 0 && st.glow < 0) { st.cut = 0; st.way = Math.floor(Math.random() * 3); } }, move,
    // S: day and hour. ok: the player is just walking. carving: how far the mound with the carving is. clear: nothing stands between
    tick(dt, S, cam, sun, dens, ok, carving, clear) {
      if (!S) { root.visible = false; st.slot = null; return; }
      if (!set) { set = [-1, 1].map(s => [0, 1, 2].map(k => half(s, k))); L = part(); R = part(); L.position.y = -LOW / 2; R.position.y = LOW / 2; }
      const s = slotOf(S), h = clock(S.hour); if (st.day !== S.day + st.off) plan(S, st.slot === null ? h : DAY); else if (h - st.hour > 1) st.due = st.due.map(t => t < h ? h + .1 + Math.random() * 3 : t); st.hour = h; // slept through it: later, then
      if (st.slot === null) move(s); else if (st.slot !== s) { const n = place(s); cam.updateMatrixWorld(); if (!(st.spot.on && seen(cam, st.spot.dir)) && !(n.on && seen(cam, n.dir))) move(s); } // never moves while you look
      root.visible = st.spot.on; if (!root.visible) return; root.position.copy(cam.position).addScaledVector(to, D);
      share.sun.value.copy(sun.color).multiplyScalar(sun.intensity / 3.3); const day = clamp((skyU.low.value.g - .06) / .22, 0, 1); share.veil.value = .06 + day * .24; share.haze.value = clamp(.29 + day * .23 + clamp((2.2 - sun.intensity) / .8, 0, 1) * .14 + Math.max(0, dens - .0075) * 14, 0, .93);
      const close = carving < 26; if (close && !st.near && ok && st.cut < 0 && st.glow < 0 && seen(cam, to)) { st.wait = (st.wait || 0) - dt; if (st.wait <= 0) { st.wait = .6; if (!clear || clear(cam.position, to)) { st.near = true; st.glow = 0; } } } else if (carving > 60) st.near = false;
      const i = st.due.findIndex(t => t <= h); if (i >= 0 && ok && st.glow < 0 && st.cut < 0) { st.due.splice(i, 1); this.startCut(); }
      if (!ok) { if (st.glow >= 0) st.near = false; st.glow = st.cut = -1; }
      let lit = 0, fade = 0; if (st.glow >= 0) { st.glow += dt; if (st.glow >= GLOW) st.glow = -1; else { const g = st.glow; lit = g / 1.9; fade = Math.min(1, g / .3, (GLOW - g) / 1) * (.86 + .14 * Math.sin(g * 4.2)); } }
      const k = Math.cos(st.spot.turn), left = Math.abs(k) > .2 ? k > 0 : Math.sin(st.spot.turn) < 0; for (const [m, on] of [[L, left], [R, !left]]) { m.material.uniforms.lit.value = on ? lit : 0; m.material.uniforms.fade.value = on ? fade : 0; } // only the half on your left
      if (st.cut >= 0) { st.cut += dt; if (st.cut >= CUT) st.cut = -1; } if (st.cut < 0) show(0, 0); else { const b = st.cut < CUT / 2 ? 1 : 2; show(st.way === 2 ? 3 - b : b, st.way === 1 ? 3 - b : b); }
    } };
}
