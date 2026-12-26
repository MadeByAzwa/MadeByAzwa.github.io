// The cast: loading, dressing and animating
import * as THREE from 'three';
import { GLTFLoader } from './GLTFLoader.js';
import { clone } from './SkeletonUtils.js';
import { helmet, sword, shield, trident, M } from './gear.js';
const Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
export const G = {}, CL = {};
const CLIP = { idle: 'Idle', walk: 'Walk', run: 'Run', back: 'Walk backwards', left: 'Strafe left', right: 'Strafe right', roll: 'Forward roll', dodgeL: 'Side dodge left', dodgeR: 'Side dodge right', kick: 'Front kick', guard: 'Sword idle (guard)', slash: 'Sword slash', block: 'Sword block', combo: 'Sword combo (three cuts)', thrust: 'Sword thrust', hitF: 'Hit from front', hitB: 'Hit from back', hitL: 'Hit from left', hitR: 'Hit from right', down: 'Knockdown', dieF: 'Death (fall forward)', dieB: 'Death (fall backward)', up: 'Get up (from back)', fall: 'Fall', air: 'Jump (in air)', land: 'Jump land', stumble: 'Stumble and recover', cheer: 'Cheer', throwR: 'Side throw (right hand)', throw2: 'Two-hand throw forward', point: 'Point', look: 'Look around', talk: 'Talk with gestures', use: 'Use / press', drive: 'Drive boat (helm)', round: 'Roundhouse kick' };
const LOOPS = new Set(['idle', 'walk', 'run', 'back', 'left', 'right', 'guard', 'air', 'cheer', 'look', 'talk', 'drive']);
export async function loadCast(onStep) {
  const L = new GLTFLoader(), names = ['hero', 'brute', 'lean', 'recruit', 'cassian', 'tullia']; let n = 0;
  await Promise.all(names.map(async k => {
    const b = atob((await import('../models/' + k + '.js')).default), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); const g = await L.parseAsync(u.buffer, ''); G[k] = g.scene; g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const m = o.material; if (m) { m.envMapIntensity = .55; if (/Leather armor|Pauldron|Buckle|Arm guards|Belt/.test(m.name) && k === 'cassian') { m.map = null; m.color.set('#d9a13c'); m.metalness = 1; m.metalnessMap = m.roughnessMap = null; m.roughness = .32; m.envMapIntensity = 1; } if (k === 'tullia' && /Wrapper|tunic/i.test(m.name)) { m.map = null; m.color.set(/tunic/i.test(m.name) ? '#8a7350' : '#5b3c26'); } if (/^Belt|Buckle/.test(m.name) && k !== 'tullia' && k !== 'cassian') { m.map = null; m.color.set(/Buckle/.test(m.name) ? '#d9a13c' : '#8a5a2c'); m.metalness = .85; m.metalnessMap = m.roughnessMap = null; m.roughness = .42; m.envMapIntensity = .9; } if (/Skin/.test(m.name)) m.roughness = Math.max(.55, m.roughness); } } });
    if (k === 'hero') for (const s in CLIP) { CL[s] = g.animations.find(a => a.name === CLIP[s]); if (!CL[s]) console.warn('no clip', s); }
    onStep?.(++n / names.length);
  }));
}
const DRESS = {
  hero: { body: 'hero', helm: 'hero', wep: 'sword', sh: 'hero' }, bare: { body: 'hero' }, brute: { body: 'brute', helm: 'brute', wep: 'sword', sh: 'brute' }, recruit: { body: 'recruit', helm: 'recruit', wep: 'sword', sh: 'round' },
  retiarius: { body: 'lean', wep: 'trident' }, secutor: { body: 'lean', helm: 'secutor', wep: 'sword', sh: 'blue' }, cassian: { body: 'cassian', wep: 'sword', sh: 'gold' }, tullia: { body: 'tullia' }, driver: { body: 'recruit', helm: 'recruit' }
};
export class Actor {
  constructor(kind) {
    const D = DRESS[kind]; this.kind = kind; this.root = new THREE.Group(); this.body = clone(G[D.body]); this.root.add(this.body); this.scale = 1;
    this.mix = new THREE.AnimationMixer(this.body); this.act = {}; this.cur = null; this.bones = {};
    this.body.traverse(o => { if (o.isBone) this.bones[o.name] = o; if (o.isMesh && D.body !== 'hero') { } });
    if (D.helm) { this.helm = helmet(D.helm); this.bones.Head.add(this.helm); this.fitHelm(D.body); this.body.traverse(o => { if (o.isMesh && /^(Hair|Beard)/.test(o.material.name)) { o.visible = false; (this.hair ||= []).push(o); } }); }
    if (D.wep) { this.wep = D.wep === 'trident' ? trident() : sword(kind === 'cassian' ? 1.3 : 1.12, kind === 'hero' || kind === 'cassian' ? M.gold : M.bronze); this.bones.RightHand.add(this.wep); this.wep.position.set(0, .085, .03); this.wep.rotation.set(Math.PI / 2, 0, 0); }
    if (D.sh) { this.sh = shield(D.sh); this.bones.LeftForeArm.add(this.sh); this.sh.position.set(.07, .17, 0); this.sh.rotation.set(0, Math.PI / 2, 0); }
    if (this.sh) { this.shOn = true; this.shK = 1; this.shRest = this.sh.quaternion.clone(); this.shPos = this.sh.position.clone(); }
    this.play('idle', 0);
  }
  fitHelm(b) { const k = { hero: 1, brute: 1.08, recruit: 1.02, lean: 1.03 }[b] || 1; this.helm.scale.setScalar(k); this.helm.position.set(0, .115 * k, .022); }
  showHelm(v) { if (this.helm) this.helm.visible = v; this.hair?.forEach(h => h.visible = !v); }
  play(id, fade = .15, speed = 1, from = 0) {
    const c = CL[id]; if (!c) return null; let a = this.act[id]; if (!a) { a = this.act[id] = this.mix.clipAction(c); if (!LOOPS.has(id)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } }
    if (this.cur === id && LOOPS.has(id)) { a.timeScale = speed; return a; }
    const p = this.act[this.cur]; a.enabled = true; a.paused = false; a.timeScale = speed;
    if (p === a) { a.reset(); a.time = from; a.timeScale = speed; a.play(); } else { a.reset(); a.time = from; a.timeScale = speed; a.setEffectiveWeight(1); a.play(); if (p) { if (fade) a.crossFadeFrom(p, fade, false); else p.stop(); } }
    this.cur = id; return a;
  }
  time() { return this.act[this.cur]?.time || 0; }
  update(dt) {
    this.mix.update(dt); if (!this.sh || !this.shOn) return;
    // keep the shield upright and between him and whoever he faces, whatever the arm is doing
    const loose = /roll|down|die|up|fall|cheer/.test(this.cur), p = this.sh.parent; this.shK += ((loose ? 0 : 1) - this.shK) * Math.min(1, dt * 10); this.body.updateWorldMatrix(true, true); p.getWorldQuaternion(Q1).invert(); this.root.getWorldQuaternion(Q2);
    Q3.setFromAxisAngle(UP, this.cur === 'block' ? .05 : .45); Q2.multiply(Q3); Q1.multiply(Q2); this.sh.quaternion.copy(this.shRest).slerp(Q1, this.shK);
    p.getWorldPosition(V1); V2.set(.0, -.02, .1).applyQuaternion(Q2); V1.addScaledVector(V2, this.shK); p.worldToLocal(V1); this.sh.position.lerpVectors(this.shPos, V1, this.shK);
  }
  tint(c, k) { this.body.traverse(o => { if (o.isMesh && !o.userData.gear) { if (!o.userData.own) { o.material = o.material.clone(); o.userData.own = 1; } o.material.emissive?.set(c); o.material.emissiveIntensity = k; } }); }
}
