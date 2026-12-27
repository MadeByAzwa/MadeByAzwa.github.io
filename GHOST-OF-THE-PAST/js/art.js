/* Hand-drawn look: every shape is a wobbly outline over a watercolour wash.
   All rooms are drawn on a 1600 x 900 sheet. */
const Art = (() => {
  let g, seed = 1;
  const INK = '#221f2d';
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const J = a => (R() - .5) * 2 * a;
  const hex = c => { c = c.slice(1); return [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)); };
  const mix = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const dark = (c, t) => mix(c, '#1a1830', t), light = (c, t) => mix(c, '#fff4e0', t);
  const rgba = (c, a) => `rgba(${hex(c).join()},${a})`;

  function on(ctx, s = 7) { g = ctx; seed = s; g.lineCap = g.lineJoin = 'round'; }

  // a wobbly path through straight corners
  function corners(p, closed, amp) {
    const path = new Path2D(), n = closed ? p.length : p.length - 1;
    const c = p.map(q => [q[0] + J(amp * .6), q[1] + J(amp * .6)]);
    path.moveTo(...c[0]);
    for (let i = 0; i < n; i++) {
      const a = c[i], b = c[(i + 1) % c.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(2, Math.round(d / 70)), m = [];
      for (let j = 1; j < k; j++) m.push([a[0] + (b[0] - a[0]) * j / k + J(amp), a[1] + (b[1] - a[1]) * j / k + J(amp)]);
      m.forEach((q, j) => { const e = m[j + 1] ? [(q[0] + m[j + 1][0]) / 2, (q[1] + m[j + 1][1]) / 2] : b; path.quadraticCurveTo(...q, ...e); });
    }
    if (closed) path.closePath();
    return path;
  }
  // a smooth path through soft points
  function soft(p, closed, amp) {
    const path = new Path2D(), c = p.map(q => [q[0] + J(amp), q[1] + J(amp)]), n = c.length;
    const at = i => closed ? c[(i + n) % n] : c[Math.max(0, Math.min(n - 1, i))];
    path.moveTo(...c[0]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2);
      path.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]);
    }
    if (closed) path.closePath();
    return path;
  }
  function wash(path, box, col, o) {
    const [x, y, w, h] = box, big = Math.max(w, h);
    g.save(); g.clip(path);
    g.fillStyle = col; g.fillRect(x - 20, y - 20, w + 40, h + 40);
    if (big > 26) {
      for (let i = 0; i < 7; i++) {
        const cx = x + R() * w, cy = y + R() * h, r = big * (.2 + R() * .4), t = i % 2 ? light(col, .5) : dark(col, .5);
        const q = g.createRadialGradient(cx, cy, r * .3, cx, cy, r);
        q.addColorStop(0, rgba(t, .16)); q.addColorStop(.85, rgba(t, .09)); q.addColorStop(1, rgba(t, 0));
        g.fillStyle = q; g.fillRect(x, y, w, h);
      }
      if (o.hatch !== 0) {
        g.strokeStyle = rgba(dark(col, .7), o.hatch || .1); g.lineWidth = 1.3; g.beginPath();
        for (let k = -h; k < w; k += 9 + R() * 7) { const a = R() * .3, b = .6 + R() * .4; g.moveTo(x + k + h * a + J(3), y + h * a); g.lineTo(x + k + h * b + J(3), y + h * b); }
        g.stroke();
      }
    }
    g.strokeStyle = rgba(dark(col, .6), .28); g.lineWidth = Math.min(16, big * .12, Math.min(w, h) * .4); g.stroke(path);
    g.restore();
  }
  function ink(path, w = 2.6, col = INK) {
    g.strokeStyle = col; g.lineWidth = w; g.globalAlpha = .88; g.stroke(path);
    g.save(); g.translate(J(1.6), J(1.6)); g.globalAlpha = .28; g.lineWidth = w * .7; g.stroke(path); g.restore();
    g.globalAlpha = 1;
  }
  const bounds = p => { const X = p.map(q => q[0]), Y = p.map(q => q[1]), x = Math.min(...X), y = Math.min(...Y); return [x, y, Math.max(...X) - x, Math.max(...Y) - y]; };
  const put = (path, p, col, o) => { if (col) wash(path, bounds(p), col, o); if (o.w !== 0) ink(path, o.w, o.ink); return path; };
  const poly = (p, col, o = {}) => put(corners(p, true, o.amp ?? 1.8), p, col, o);
  const blob = (p, col, o = {}) => put(soft(p, true, o.amp ?? 1.2), p, col, o);
  const box = (x, y, w, h, col, o) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], col, o);
  const oval = (x, y, rx, ry, col, o = {}) => { const p = [], n = 12; for (let i = 0; i < n; i++) p.push([x + Math.cos(i / n * 6.283) * rx, y + Math.sin(i / n * 6.283) * ry]); return blob(p, col, { amp: Math.min(1.4, rx * .04), ...o }); };
  const line = (p, w = 2.4, col = INK) => ink(corners(p, false, 1.5), w, col);
  const curve = (p, w = 2.4, col = INK) => ink(soft(p, false, .8), w, col);
  function glow(x, y, r, col, a = 1, mode = 'source-over') {
    g.save(); g.globalCompositeOperation = mode;
    const q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, rgba(col, a)); q.addColorStop(.45, rgba(col, a * .42)); q.addColorStop(1, rgba(col, 0));
    g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
  }
  function text(s, x, y, size, col = INK, rot = 0, align = 'center') {
    g.save(); g.translate(x, y); g.rotate(rot); g.font = `${size}px "Nanum Pen Script", "Segoe Print", cursive`; g.textAlign = align; g.fillStyle = col; g.fillText(s, 0, 0); g.restore();
  }
  const at = (x, y, k, fn, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); fn(); g.restore(); };
  // whole-room light: an ambient tint with lamps cut into it, laid over the drawing
  function lightRoom(ambient, lamps) {
    const c = document.createElement('canvas'); c.width = 400; c.height = 225;
    const main = g; g = c.getContext('2d'); g.scale(.25, .25);
    g.fillStyle = ambient; g.fillRect(0, 0, 1600, 900);
    lamps.forEach(l => glow(l[0], l[1], l[2], l[3], l[4], 'lighter'));
    g = main; g.save(); g.globalCompositeOperation = 'multiply'; g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, 1600, 900); g.restore();
  }
  let paperC;
  function paper(a = .5) {
    if (!paperC) {
      paperC = document.createElement('canvas'); paperC.width = paperC.height = 320;
      const p = paperC.getContext('2d'), d = p.createImageData(320, 320);
      for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (Math.random() - .5) * 90; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 60; }
      p.putImageData(d, 0, 0);
    }
    g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = a; g.fillStyle = g.createPattern(paperC, 'repeat'); g.fillRect(0, 0, 1600, 900); g.restore();
  }
  return { on, R, J, INK, mix, dark, light, rgba, poly, blob, box, oval, line, curve, glow, text, at, lightRoom, paper, clip(p) { const q = new Path2D(); p.forEach((v, i) => i ? q.lineTo(...v) : q.moveTo(...v)); g.save(); g.clip(q); }, unclip() { g.restore(); }, get g() { return g; } };
})();
