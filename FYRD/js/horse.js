// A horse: built from simple shapes, walks, trots and gallops, carries you and comes when you whistle
import { THREE, clamp, lerp, angDiff, groundY, floorY, collide, merge, box, cyl, ball } from './core.js';
export const COATS = { bay: { n: 'the bay mare', c: '#5e3820', m: '#17110d' }, grey: { n: 'the grey', c: '#85817a', m: '#4a4846' }, dun: { n: 'the dun with the bad temper', c: '#947148', m: '#2c2018' } };
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 });
const mesh = (g, l) => { const m = new THREE.Mesh(merge(l), mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
const bone = (r0, r1, len) => new THREE.CylinderGeometry(r0, r1, len, 9).translate(0, -len / 2, 0);
export class Horse {
  constructor(scene, coat = 'bay', x = 0, z = 0, yaw = 0) {
    const K = COATS[coat] || COATS.bay, c = K.c, m = K.m, dk = '#' + new THREE.Color(c).multiplyScalar(.72).getHexString(); Object.assign(this, { x, z, yaw, coat, v: 0, ph: 0, t: Math.random() * 9, rider: null, come: false });
    const g = this.g = new THREE.Group(); scene.add(g); this.body = new THREE.Group(); g.add(this.body);
    mesh(this.body, [[ball(.31, 1, 1.05, 2, 0, 1.24, 0, 18, 13), c], [ball(.3, .95, 1.12, 1, 0, 1.26, .46, 14, 11), c], [ball(.325, .98, 1.06, 1.05, 0, 1.3, -.5, 14, 11), c], [ball(.2, .9, 1.2, .9, 0, 1.44, .56, 12, 9), c],
      [box(.5, .06, .62, 0, 1.565, .02), '#6b2a22'], [box(.66, .3, .5, 0, 1.42, .02), '#7c3329'], [box(.4, .09, .48, 0, 1.61, 0), '#4a2f1c'], [box(.36, .12, .07, 0, 1.68, .24), '#5a3a22'], [box(.38, .16, .07, 0, 1.69, -.25), '#5a3a22'], ...[-1, 1].flatMap(s => [[box(.03, .5, .05, s * .345, 1.16, .1), '#3a2414'], [new THREE.TorusGeometry(.075, .013, 5, 12).rotateY(Math.PI / 2).translate(s * .35, .86, .1), '#8a8f94']])]);
    this.neck = new THREE.Group(); this.neck.position.set(0, 1.42, .6); this.body.add(this.neck); const nl = [[new THREE.CylinderGeometry(.115, .215, .82, 12).scale(.78, 1, 1.12).translate(0, .36, 0), c]];
    nl.push([box(.05, .8, .09, 0, .4, -.17), m]); for (let i = 0; i < 44; i++) { const t = (i >> 1) / 21, sd = i % 2 ? 1 : -1; nl.push([new THREE.ConeGeometry(.05, .34, 5).scale(.55, 1, 1).rotateX(Math.PI + .12).rotateZ(sd * .3).translate(sd * .062, t * .8 - .06, -.175 + t * .075 + (i % 3) * .012), i % 5 ? m : dk]); } mesh(this.neck, nl);
    this.head = new THREE.Group(); this.head.position.set(0, .77, .03); this.neck.add(this.head);
    mesh(this.head, [[ball(.13, .85, 1.02, 1.25, 0, 0, .04, 12, 9), c], [new THREE.CylinderGeometry(.068, .115, .42, 10).scale(.88, 1, 1.05).rotateX(Math.PI / 2).translate(0, -.045, .29), c], [ball(.074, .92, .9, 1, 0, -.055, .5, 10, 8), dk], ...[-1, 1].flatMap(s => [[new THREE.ConeGeometry(.036, .16, 6).rotateZ(-s * .16).translate(s * .062, .165, -.03), c], [ball(.02, .7, 1, 1, s * .098, .03, .13, 7, 6), '#120c08'], [ball(.013, 1, 1, 1, s * .04, -.04, .565, 5, 4), '#1a1210'], [box(.012, .014, .34, s * .092, -.045, .3), '#3a2414']]), [new THREE.TorusGeometry(.082, .009, 5, 14).translate(0, -.055, .4), '#3a2414'], ...[0, 1, 2, 3, 4].map(i => [new THREE.ConeGeometry(.026, .2, 4).rotateX(Math.PI - .7).translate((i - 2) * .02, .06, .09), m])]);
    this.tail = new THREE.Group(); this.tail.position.set(0, 1.46, -.82); this.body.add(this.tail); mesh(this.tail, Array.from({ length: 9 }, (_, i) => [new THREE.ConeGeometry(.045, .86 + (i % 3) * .1, 5).rotateX(Math.PI).translate((i % 3 - 1) * .03, -.42, (Math.floor(i / 3) - 1) * .035), i % 2 ? m : dk]));
    this.legs = [[.15, .46, 1, 0], [-.15, .46, 1, 1], [.155, -.52, 0, 2], [-.155, -.52, 0, 3]].map(([lx, lz, front]) => { const up = new THREE.Group(); up.position.set(lx, 1.12, lz); this.body.add(up); mesh(up, [[ball(.13, .82, 1.5, front ? 1 : 1.25, 0, -.06, 0, 10, 8), c], [bone(.088, .056, .56), c]]); const lo = new THREE.Group(); lo.position.y = -.55; up.add(lo); mesh(lo, [[ball(.058, 1, 1, 1, 0, 0, 0, 8, 6), c], [bone(.047, .036, .42), m === '#4a4846' ? dk : m], [cyl(.05, .062, .1, 0, -.49, .012, 9), '#1c1613']]); return { up, lo, front }; });
    this.place(x, z, yaw);
  }
  get F() { return [Math.sin(this.yaw), Math.cos(this.yaw)]; }
  place(x, z, yaw) { this.x = x; this.z = z; this.yaw = yaw; this.v = 0; this.draw(0); }
  mount(p) { this.rider = p; p.ride = this; this.come = false; p.crouchT = 0; p.lift = .66; p.mv.set(0, 0, 0); p.place(this.x, this.z, this.yaw); this.v = 0; }
  dismount() { const p = this.rider; if (!p) return; const lx = Math.cos(this.yaw), lz = -Math.sin(this.yaw); p.ride = null; p.lift = 0; p.x += lx * .95; p.z += lz * .95; p.kick.set(0, 0, 0); p.mv.set(0, 0, 0); this.rider = null; }
  steer(f, run, dt) { // called while you hold the reins; the horse goes where you look
    const p = this.rider, to = f > 0 ? (run ? 10.8 : 5.6) * lerp(.8, 1, clamp(p.hp / 50, 0, 1)) : f < 0 ? (this.v > 1 ? 0 : -1.3) : 0; this.v += clamp(to - this.v, -(f < 0 ? 12 : 5) * dt, (run ? 5.4 : 4) * dt); if (Math.abs(this.v) < .05 && !f) this.v = 0;
    this.yaw += clamp(angDiff(p.yaw, this.yaw), -3.4 * dt, 3.4 * dt); const [x, z] = this.F; p.mv.set(x * this.v, 0, z * this.v);
  }
  update(dt, pl, hush) {
    const p = this.rider; if (p) { const d = Math.hypot(p.x - (this.px ?? p.x), p.z - (this.pz ?? p.z)) / Math.max(dt, .001); if (this.v > 2 && d < this.v * .35 && dt > .001) this.v *= Math.exp(-dt * 9); this.px = p.x; this.pz = p.z; this.x = p.x - this.F[0] * .08; this.z = p.z - this.F[1] * .08; this.ph += dt * (this.v > 6.4 ? 11.5 + (this.v - 6.4) * .7 : Math.abs(this.v) * 1.55 + (Math.abs(this.v) > .2 ? 2 : 0)); const gal = clamp((this.v - 6) / 2.5, 0, 1), go = clamp(Math.abs(this.v) / 2, 0, 1); p.lift = .66 + (Math.sin(this.ph * (gal ? 1 : 2)) * lerp(.028, .085, gal)) * go; }
    else if (this.come && pl) { const dx = pl.x - this.x, dz = pl.z - this.z, l = Math.hypot(dx, dz); if (l < 3.2) { this.come = false; } this.v += clamp((l > 3.2 ? clamp(l, 2, 9.5) : 0) - this.v, -14 * dt, 7 * dt); this.yaw += clamp(angDiff(Math.atan2(dx, dz), this.yaw), -4 * dt, 4 * dt); }
    else this.v = Math.max(0, this.v - 9 * dt);
    if (!p && this.v > .02) { const [x, z] = this.F, o = { x: this.x + x * this.v * dt, z: this.z + z * this.v * dt }; collide(o, .5); this.x = o.x; this.z = o.z; this.ph += dt * (this.v > 6.4 ? 11.5 : this.v * 1.55 + 2); }
    this.draw(dt);
  }
  draw(dt) {
    this.t += dt; const g = this.g, [fx, fz] = this.F, y = floorY(this.x, this.z), a = groundY(this.x + fx * .7, this.z + fz * .7), b = groundY(this.x - fx * .7, this.z - fz * .7), v = Math.abs(this.v), gal = clamp((v - 6) / 2.5, 0, 1), go = clamp(v / 2, 0, 1), ph = this.ph, t = this.t; g.position.set(this.x, y, this.z); g.rotation.set(0, this.yaw, 0); this.pit = lerp(this.pit || 0, Math.atan2(b - a, 1.4), dt ? 1 - Math.exp(-dt * 8) : 1);
    this.body.position.y = -.03 + Math.sin(ph * (gal ? 1 : 2)) * lerp(.028, .085, gal) * go; this.body.rotation.x = this.pit + Math.sin(ph + .9) * .075 * gal; const graze = !this.rider && !this.come && Math.sin(t * .13) > .15 ? 1 : 0; this.gz = lerp(this.gz || 0, graze, dt ? 1 - Math.exp(-dt * 1.6) : 1);
    this.neck.rotation.x = lerp(.62, 2.12, this.gz) + gal * .22 + Math.sin(ph * (gal ? 1 : 2) + 1) * .07 * go + Math.sin(t * .7) * .025; this.head.rotation.x = lerp(.12, -.75, this.gz) - gal * .12 - Math.sin(ph + 1) * .05 * go; this.tail.rotation.x = .18 + gal * .75 + Math.sin(ph) * .1 * go; this.tail.rotation.z = Math.sin(t * 1.9) * .13 * (1 - gal);
    const trot = [0, Math.PI, Math.PI, 0], gait = [.5, 0, Math.PI + .6, Math.PI]; this.legs.forEach((l, i) => { const p = ph + lerp(trot[i], gait[i], gal), s = Math.sin(p), k = lerp(.34, .72, gal) * go; l.up.rotation.x = -s * k + (l.front ? 0 : .06); l.lo.rotation.x = (l.front ? 1 : 1) * Math.max(0, Math.cos(p)) * lerp(.7, 1.35, gal) * go * (l.front ? 1 : .8); });
  }
  remove() { this.g.parent && this.g.parent.remove(this.g); this.g.traverse(m => { if (m.isMesh) m.geometry.dispose(); }); if (this.rider) { this.rider.ride = null; this.rider = null; } }
}
