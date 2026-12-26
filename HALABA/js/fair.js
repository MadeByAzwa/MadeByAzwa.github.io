// Fair play in online rooms. Only the host's game looks, and it only ever warns the host: a person decides who has to leave.
// How HIGH anyone goes is never looked at. Throwing your blade up and flying after it, again and again, is allowed on purpose.
export const LIMIT = { speed: 70, strikes: 4, hits: 150, burst: 400 };
const M = new Map(), of = id => { let q = M.get(id); if (!q) M.set(id, q = { x: 0, z: 0, d: 0, t: 0, s: 0, h: LIMIT.burst, lost: 0, told: false, seen: false }); return q; };
export const reset = () => M.clear(), forget = id => M.delete(id);
// Ground covered, second by second. One jump is a respawn or a slow line, four fast seconds in a row are not
export function move(id, x, z, dt) {
  const q = of(id); if (!Number.isFinite(x) || !Number.isFinite(z)) return false; if (q.seen) q.d += Math.hypot(x - q.x, z - q.z); q.x = x; q.z = z; q.seen = true; q.t += dt; q.h = Math.min(LIMIT.burst, q.h + LIMIT.hits * dt); if (q.t < 1) return tell(q);
  q.s = q.d / q.t > LIMIT.speed ? q.s + 1 : 0; q.d = q.t = 0; return tell(q);
}
// More hits than any weapon can make are thrown away
export function hit(id) { const q = of(id); if (q.h < 1) { q.lost++; return false; } q.h--; return true; }
const tell = q => { if (q.told || (q.s < LIMIT.strikes && q.lost < 300)) return false; q.told = true; return true; };
