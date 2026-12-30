// every spoken line with the voice that says it -> data/lines.json
import fs from 'node:fs'; const load = f => import('data:text/javascript;base64,' + fs.readFileSync(f).toString('base64')); const { MISSIONS, TALK, FARE } = await load('src/story.js'), { SAY, RADIO, CALL } = await load('src/say.js');
export const key = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
const V = { L: 'Mỹ Duyên', T: 'Kim Thanh', H: 'Adam', B: 'Thái Sơn', S: 'Đức Trí', K: 'Minh Triết', K1: 'Minh Triết' }, O = [], add = (t, who, v) => O.push({ id: key(t) + who, t, v });
for (const m of MISSIONS) for (const L of [m.ask, m.end, ...m.steps.filter(s => s.say).map(s => s.say)]) for (const [w, t] of L) add(t, '', V[w]); for (const k in TALK) for (const t of TALK[k]) add(t, '', V[k]);
const both = (L, a = 'Adam', b = 'Thục Đoan') => L.forEach((t, i) => { add(t, 'm', i & 1 ? 'Minh Triết' : a); add(t, 'f', i & 1 ? 'Thùy Dung' : b); });
for (const k of ['bump', 'hit', 'hurt', 'after', 'panic', 'dodge', 'steal', 'hi', 'sit']) both(SAY[k]); for (const t of SAY.foe) add(t, 'm', 'Minh Triết'); for (const t of SAY.cop) add(t, 'm', 'Đức Trí'); for (const t of SAY.vendor) { add(t, 'f', 'Kim Thanh'); add(t, 'm', 'Thái Sơn'); } SAY.rumor.forEach((t, i) => { add(t, 'm', 'Thái Sơn'); add(t, 'f', 'Kim Thanh'); }); for (const k in FARE) both(FARE[k]);
{ const D = { 'doc-song': 'Minh Triết', bolero: 'Đức Trí', 'ben-chieu': 'Mỹ Duyên', 'cho-dem': 'Kim Thanh', khuya: 'Thục Đoan' }; for (const r of RADIO) for (const t of r.l || []) add(t, '', D[r.t]); for (const k in CALL) for (const t of CALL[k]) add(t, '', V[k]); }
fs.writeFileSync('data/lines.json', JSON.stringify(O)); console.log(O.length, 'lines', O.reduce((a, b) => a + b.t.length, 0), 'chars');
