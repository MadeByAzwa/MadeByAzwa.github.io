// Button names for whoever is holding a controller. Every hint is written for the keyboard; this swaps the names as the text reaches the page
import { MOVES, LESSON } from './data.js';
const PS = { Space: '✕', Q: '□', E: '△', Shift: 'R1', C: '○', X: 'L1', V: 'Share', H: 'L2 + △', F: 'D-pad up', R: 'R3', M: 'R2', S2: 'L3' }, XB = { Space: 'A', Q: 'X', E: 'Y', Shift: 'RB', C: 'B', X: 'LB', V: 'View', H: 'LT + Y', F: 'D-pad up', R: 'RS', M: 'RT', S2: 'LS' };
let B = null; const cache = new Map(), own = new Set([...Object.values(MOVES), ...LESSON.map(l => l[1])]);
export const on = () => !!B;
export const kind = id => /xbox|xinput|045e|microsoft/i.test(id || '') ? 'xb' : 'ps';
export function use(k) { const n = k === 'xb' ? XB : k ? PS : null; if (n === B) return false; B = n; cache.clear(); return true; }
const EN = [[/New here\? Press B for the guide/, 'New here? The guide is in the pause menu'], [/Hold W to run, Shift to gallop/, 'Push the left stick forward to run, hold M to gallop'], [/Hold Shift to gallop/, 'Hold M to gallop'], [/X or middle click/g, 'X'], [/[Dd]ouble-tap A or D/g, m => (m[0] === 'D' ? 'P' : 'p') + 'ress the D-pad left or right'], [/A or D with Q/g, 'Q with the left stick to one side'], [/Tap W twice and hold it/g, 'Push the left stick forward and press S2'], [/keep holding W/g, 'keep pushing the left stick forward'], [/hold W\b/g, 'push the left stick forward'], [/Hold S and/g, 'Pull the left stick back and'], [/then right click/g, 'then press E'], [/^Right click/g, 'Press E'], [/right click/g, 'E'], [/middle click/g, 'X']];
const AR = [[/اضغط B[^.،]*/, 'الدليل في قائمة الإيقاف'], [/ثبّت W للجري وShift للانطلاق وSpace للقفز/, 'ادفع العصا اليسرى للأمام للجري، وثبّت M للانطلاق، واضغط Space للقفز'], [/ثبّت Shift|استمر بالضغط على Shift/, 'ثبّت M'], [/X أو زر الفأرة الأوسط/g, 'X'], [/اضغط A أو D مرتين/g, 'اضغط زر الاتجاه يمينًا أو يسارًا'], [/A أو D مع Q/g, 'Q مع إمالة العصا اليسرى إلى الجانب'], [/اضغط W مرتين وثبّتها/g, 'ادفع العصا اليسرى للأمام واضغط S2'], [/أبقِ W مضغوطة/g, 'استمر بدفع العصا اليسرى للأمام'], [/ثبّت W/g, 'ادفع العصا اليسرى للأمام'], [/ثبّت S/g, 'اسحب العصا اليسرى للخلف'], [/اضغط زر الفأرة الأيمن/g, 'اضغط E'], [/زر الفأرة الأيمن/g, 'E'], [/زر الفأرة الأوسط/g, 'X']];
// src: the English line, out: the line as it will be shown (Arabic or the same English)
export function swap(src, out) {
  if (!B) return out; const key = src + '\n' + out; let r = cache.get(key); if (r !== undefined) return r; r = out; const t = src.trim(), how = t.replace(/^They know that one\. Try this: /, '');
  if (own.has(how) || /(^|·\s+)E: /.test(t) || /(: [FVH]|: press R|press E|press E\.)$/.test(t) || /\bpress [A-Z] in the middle|\bmoves on V\b|\band press E\b|\b(Dig|flip|potion|fight) with [EQH]\b|^Hold W to run|Hold Shift to gallop|^New here\? Press B/.test(t)) {
    const ar = /[\u0600-\u06ff]/.test(out); for (const [a, b] of ar ? AR : EN) r = r.replace(a, b); r = r.replace(/(?<![A-Za-z0-9-])(Space|Shift|S2|[QECXVHFRM])(?![A-Za-z0-9’'-])/g, k => ar && k === 'F' ? 'السهم الأعلى' : B[k]);
  }
  if (cache.size > 2000) cache.clear(); cache.set(key, r); return r;
}
