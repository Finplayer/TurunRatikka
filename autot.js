// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Muun liikenteen autot: neljä laskettua korimallia ja yksi valmiiksi mallinnettu sedan, kaikki ilman merkkejä. Lasketun korin pinta tulee muutamasta tasaisesta käyrästä, ja ikkunat, valot ja saumat ovat kuviona pinnalla.
import * as THREE from 'three';
import { valaise } from './valot.js';

// Mitat metreinä: x = eteenpäin auton keskeltä, z = korkeus maasta. Käyrät ovat kolmen pisteen kautta kulkevia paraabeleja.
export const TYYPIT = [
  { nimi: 'viistopera', L: 4.28, W: .9, H: 1.48, r: .316, xe: 1.27, xt: -1.36, zs: .2, zw: .6, vyo: [[1.9, .86], [0, .955], [-2, 1.03]], kallistus: .36,
    pelti: [[1.95, .825], [1.45, .94], [.95, 1.0]], lasi: [[1.04, 1.0], [.62, 1.25], [.2, 1.435]], katto: [[.2, 1.448], [-.55, 1.48], [-1.7, 1.385]], pera: [[-1.66, 1.42], [-1.9, 1.08], [-2.1, .74]],
    ikkuna: -1.58, pilarit: [-.3, -1.17], ovet: [.93, -.3, -1.12], kahvat: [-.06, -.98], keula: [.34, .24, .55], takap: [.2, .26, .4], lamppu: [.63, .77, .42], taka: [.84, 1.0, .5], takalasi: [1.04, 1.35], kattolasi: 0 },
  { nimi: 'farmari', L: 4.68, W: .915, H: 1.475, r: .326, xe: 1.46, xt: -1.23, zs: .2, zw: .6, vyo: [[2.1, .84], [.1, .95], [-2.2, 1.01]], kallistus: .36,
    pelti: [[2.12, .815], [1.62, .93], [1.1, .99]], lasi: [[1.2, .98], [.76, 1.24], [.33, 1.425]], katto: [[.33, 1.44], [-.5, 1.475], [-2, 1.39]], pera: [[-1.98, 1.4], [-2.16, 1.08], [-2.31, .74]],
    ikkuna: -2.02, pilarit: [-.16, -1.1], ovet: [1.1, -.16, -1.03], kahvat: [.08, -.86], keula: [.34, .24, .55], takap: [.18, .24, .4], lamppu: [.63, .76, .42], taka: [.82, .97, .42], takalasi: [1.02, 1.34], kaiteet: 1 },
  { nimi: 'maasturi', L: 4.49, W: .925, H: 1.66, r: .352, xe: 1.36, xt: -1.33, zs: .26, zw: .72, vyo: [[2, .99], [0, 1.075], [-2.1, 1.15]], kallistus: .34,
    pelti: [[2.02, .97], [1.5, 1.085], [1, 1.14]], lasi: [[1.1, 1.13], [.7, 1.395], [.3, 1.605]], katto: [[.3, 1.625], [-.45, 1.66], [-1.8, 1.565]], pera: [[-1.76, 1.6], [-2, 1.2], [-2.18, .82]],
    ikkuna: -1.72, pilarit: [-.24, -1.12], ovet: [1, -.24, -1.08], kahvat: [0, -.94], keula: [.3, .24, .5], takap: [.18, .26, .4], lamppu: [.79, .925, .44], taka: [.92, 1.08, .46], takalasi: [1.17, 1.52], muovi: 1, kaiteet: 1 },
  { nimi: 'paku', L: 4.96, W: .965, H: 1.97, r: .34, xe: 1.57, xt: -1.43, zs: .24, zw: .74, vyo: [[2.2, 1.0], [.6, 1.1], [-2.4, 1.14]], kallistus: .17,
    pelti: [[2.3, .93], [2, 1.05], [1.7, 1.11]], lasi: [[1.8, 1.1], [1.32, 1.53], [.9, 1.86]], katto: [[.9, 1.925], [-.4, 1.97], [-2.4, 1.93]],
    ikkuna: .34, pilarit: [], ovet: [1.5, .34, -.78], kahvat: [.5, .2], keula: [.3, .24, .5], takap: [.1, .12, .3], lamppu: [.74, .95, .52], taka: [.86, 1.3, .77], takalasi: [1.24, 1.78], umpi: 1 },
  { nimi: 'sedan', L: 4.44, W: .88, r: .31, xe: 1.262, xt: -1.33, malli: 'autot/sedan.bin.gz' },   // mallinnettu Blenderissä, ladataan tiedostosta
  // kaupunkibussit (oma merkitön malli, vehicles/neutraali_bussi): akselit = pyörien paikat, xt = taka-akseliston keskikohta
  { nimi: 'bussi12', L: 12.2, W: 1.275, r: .48, xe: 3.38, xt: -2.57, akselit: [3.38, -2.57], malli: 'autot/bussi12.bin.gz' },
  { nimi: 'bussi15', L: 14.6, W: 1.275, r: .48, xe: 4.55, xt: -3.125, akselit: [4.55, -2.45, -3.8], malli: 'autot/bussi15.bin.gz' },
];
const LASKETUT = TYYPIT.filter(q => !q.malli), KUVA = [1024, 512], KERROKSIA = LASKETUT.length * 2;
export const SEDAN = TYYPIT.findIndex(q => q.nimi === 'sedan'), BUSSIT = TYYPIT.flatMap((q, i) => q.akselit ? [i] : []);
const { min, max, abs, sqrt, hypot } = Math;
const paraabeli = ([[a, A], [b, B], [c, C]]) => x => A * (x - b) * (x - c) / ((a - b) * (a - c)) + B * (x - a) * (x - c) / ((b - a) * (b - c)) + C * (x - a) * (x - b) / ((c - a) * (c - b));
const pmin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k / 4; }, pmax = (a, b, k) => -pmin(-a, -b, k);
const paa = (e, syv, n) => e >= syv ? 1 : (1 - (1 - max(e, 0) / syv) ** n) ** (1 / n);   // pyöristys korin päätä kohti; e = matka päästä

function muoto(q, harva = false) { // harva = kevyempi verkko pysäköidyille autoille
  const pelti = paraabeli(q.pelti), lasi = paraabeli(q.lasi), katto = paraabeli(q.katto), pera = q.pera && paraabeli(q.pera), vyo = paraabeli(q.vyo), E = q.L / 2, zk = .55 * (q.pelti[0][1] + q.zs);
  // kärki kummassakin päässä: korkeus ja leveys kutistuvat eri matkalla
  const ylin = x => pmax(x > q.lasi[0][0] - .6 ? pelti(x) : 0, pmin(pmin(lasi(x), katto(x), .1), pera && x < q.katto[2][0] + .6 ? pera(x) : 9, .09), .05);
  function kohta(x) {
    const [a, b, c] = x > 0 ? q.keula : q.takap, e = E - abs(x), sz = paa(e, b, 2.6), sy = paa(e, c, 2.5) * (1 - a * .22 * max(0, 1 - e / 1.1) ** 2);
    const T = zk + (ylin(x) - zk) * sz, zs = zk - (zk - q.zs) * sz, W = max(q.W * sy, 1e-4), zw = zk + (q.zw - zk) * sz;
    const c0 = min(.05, .3 * max(T - zw, .01)) * min(1, W / q.W + .15), B = pmin(zk + (vyo(x) - zk) * sz, T - c0 - .035 * sz, .05), Wb = W * .952, Wq = Wb - q.kallistus * (T - B) * min(1, W / q.W);
    return { T, B, W, Wb, Wq, zs, zw, c0 };
  }
  // puolikas poikkileikkaus keskeltä ylhäältä alas: katto, pyöristys, ikkuna, kylki
  const [NY, NK, NI, NA, NB] = harva ? [2, 4, 1, 5, 1] : [7, 6, 5, 11, 3];
  function leikkaus(x) {
    const { T, B, W, Wb, Wq, zs, c0 } = kohta(x), p = [], zq = T - c0, sivu = hypot(Wb - Wq, zq - B), rt = min(.15, .45 * Wq), rs = min(.13, .8 * sivu);
    const ya = Wq - rt, za = T - c0 * (ya / Wq) ** 2, kt = 2 * c0 * ya / Wq ** 2, sx = (Wb - Wq) / sivu, sz = (B - zq) / sivu;
    for (let i = 0; i <= NY; i++) { const y = ya * i / NY; p.push([y, T - c0 * (y / Wq) ** 2]); }
    // kulma: katon tangentin ja ikkunalinjan leikkauspiste
    const tt = (zq + kt * (Wq - ya) - za) / (-sz - kt * sx || 1), qx = Wq - sx * -tt, qz = zq + sz * tt, bx = qx + sx * rs, bz = qz + sz * rs;
    for (let i = 1; i <= NK; i++) { const u = i / NK, v = 1 - u; p.push([v * v * ya + 2 * u * v * qx + u * u * bx, v * v * za + 2 * u * v * qz + u * u * bz]); }
    for (let i = 1; i <= NI; i++) { const u = i / NI; p.push([bx + (Wb - bx) * u + .012 * Math.sin(Math.PI * u) * min(1, sivu * 2), bz + (B - bz) * u]); }
    const h = B - zs, A = [Wb, B], C = [W * 1.008, B - .34 * h], D = [W * 1.02, zs + .3 * h], F = [W * .93, zs];
    for (let i = 1; i <= NA; i++) { const u = i / NA, v = 1 - u; p.push([0, 1].map(k => v ** 3 * A[k] + 3 * v * v * u * C[k] + 3 * v * u * u * D[k] + u ** 3 * F[k])); }
    for (let i = 1; i <= NB; i++) p.push([F[0] * (1 - i / NB), zs - .012 * Math.sin(Math.PI / 2 * i / NB) * min(1, 2 * W)]);   // pohja
    return p;
  }
  return { kohta, leikkaus, E, harva, kaari: x => { const p = leikkaus(x); return { yla: p[NY + NK], kulma: p[NY + NK / 2] }; } };
}

// Kuviot kahteen kerrokseen. A: r = lasi, g = musta, b = vaalea; B: r = etulamppu, g = takalamppu, b = sauma
function piirra(q, m) {
  const teko = () => { const c = document.createElement('canvas'); c.width = KUVA[0]; c.height = KUVA[1]; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, ...KUVA); x.globalCompositeOperation = 'lighter'; x.lineJoin = x.lineCap = 'round'; return x; };
  const A = teko(), B = teko(), S = min((KUVA[0] - 24) / (q.L + 2 * q.W + .08), (KUVA[1] - 20) / (2 * q.H + .08)), E = m.E, x1 = 6 + q.L * S + 10, y1 = 6 + q.H * S + 8;
  const paikat = { // näkymä -> kuvan piste
    sivu: (x, z) => [6 + (x + E) * S, 6 + (q.H - z) * S], etu: (y, z) => [x1 + (y + q.W) * S, 6 + (q.H - z) * S],
    taka: (y, z) => [x1 + (y + q.W) * S, y1 + (q.H - z) * S], paalta: (x, y) => [6 + (x + E) * S, y1 + y * S],
  };
  const LASI = [A, '#f00'], MUSTA = [A, '#0f0'], VAALEA = [A, '#00f'], ETU = [B, '#f00'], TAKA = [B, '#0f0'], SAUMA = [B, '#00f'], POIS = '#000';
  const polku = (k, n, l, pyor = 0) => { // monikulmio pyöristetyin kulmin
    const p = l.map(a => paikat[n](...a)), L = p.length; k.beginPath();
    if (!pyor) { p.forEach((a, i) => k[i ? 'lineTo' : 'moveTo'](...a)); k.closePath(); return; }
    k.moveTo((p[0][0] + p[L - 1][0]) / 2, (p[0][1] + p[L - 1][1]) / 2); for (let i = 0; i < L; i++) k.arcTo(...p[i], ...p[(i + 1) % L], pyor * S); k.closePath();
  };
  const tayta = ([k, v], n, l, r) => { polku(k, n, l, r); k.fillStyle = v; k.fill(); };
  const pyyhi = (k, n, l, r) => { k.globalCompositeOperation = 'source-over'; polku(k, n, l, r); k.fillStyle = POIS; k.fill(); k.globalCompositeOperation = 'lighter'; };
  const viiva = ([k, v], n, l, w) => { k.beginPath(); l.forEach((a, i) => k[i ? 'lineTo' : 'moveTo'](...paikat[n](...a))); k.strokeStyle = v; k.lineWidth = w * S; k.stroke(); };
  const nelio = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]], peili = l => l.map(([y, z]) => [-y, z]), sarja = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => f(a + (b - a) * i / n));
  const vyo = x => m.kohta(x).B, rae = x => m.kaari(x).yla[1];

  // kylki
  const eturaja = q.lasi[0][0] - .07, lasialue = (re, v, k) => [...sarja(re, eturaja, 26, x => [x, vyo(x) + v]), ...sarja(eturaja, re + k, 26, x => [x, max(rae(x) + .012 - v * .9, vyo(x) + v)])];
  tayta(MUSTA, 'sivu', lasialue(q.ikkuna - .03, -.004, q.umpi ? 0 : .12)); tayta(LASI, 'sivu', lasialue(q.ikkuna + .015, .022, q.umpi ? 0 : .11));
  for (const p of q.pilarit) { pyyhi(A, 'sivu', nelio(p - .035, vyo(p) + .02, p + .035, q.H)); tayta(MUSTA, 'sivu', nelio(p - .036, vyo(p) + .015, p + .036, rae(p) + .012)); }
  { const x = eturaja - .36; viiva(MUSTA, 'sivu', [[x, vyo(x)], [x, rae(x)]], .035); }
  if (q.umpi) pyyhi(A, 'sivu', nelio(-E, 0, q.ikkuna - .035, q.H));
  const sauma = l => viiva(SAUMA, 'sivu', l, .008), [o1, o2, o3] = q.ovet, ala = q.zs + .13, R = q.r + .075;
  const kaari = (xa, a, b) => sarja(a, b, 14, u => [xa + Math.cos(u) * (R + .05), q.r + Math.sin(u) * (R + .05)]);
  sauma([[o1 - .02, vyo(o1)], [o1, .8], [o1 - .02, ala + .06], [o1 - .08, ala]]); sauma([[o1 - .08, ala], [q.umpi ? o3 : o2, ala]]); sauma([[o2, vyo(o2)], [o2, ala]]);
  if (q.umpi) { sauma([[o2 + .02, 1.84], [o3, 1.84], [o3, ala]]); sauma([[o3, 1.02], [-E + .12, 1.02]]); sauma([[o2, 1.84], [o2, 1]]); }
  else { const k = kaari(q.xt, 1.05, .06).filter(([x, z]) => z > ala); sauma([[o3 + .02, vyo(o3)], [o3 + .04, .92], ...k.slice(3)]); sauma([[o2, ala], [k.at(-1)[0], ala]]); }
  sauma([[o1 + .03, vyo(o1 + .3)], [q.pelti[0][0] + .02, vyo(q.pelti[0][0]) - .005]]);   // konepellin reuna
  sauma([[q.xe + R + .02, .5], [q.xe + R + .1, q.lamppu[0] + .01]]); sauma([[q.xt - R - .02, .52], [q.xt - R - .12, q.taka[0] - .01], [-E, q.taka[0] - .01]]);   // puskurit
  for (const x of q.kahvat) { const z = vyo(x) - .075; tayta([B, '#009'], 'sivu', nelio(x - .1, z - .03, x + .1, z), .014); pyyhi(B, 'sivu', nelio(x - .085, z - .008, x + .085, z + .006), .005); }
  viiva([B, '#006'], 'sivu', [[q.xe - .2, q.zs + .22], [q.xt + .5, q.zs + .25]], .012);
  tayta(MUSTA, 'sivu', nelio(-E, 0, E, q.zs + (q.muovi ? .11 : .045)));
  if (q.muovi) for (const x of [q.xe, q.xt]) viiva(MUSTA, 'sivu', sarja(-.3, Math.PI + .3, 30, u => [x + Math.cos(u) * (R + .03), q.r + Math.sin(u) * (R + .03)]), .07);
  const [l0, l1, ly] = q.lamppu, [t0, t1, ty] = q.taka;
  tayta(MUSTA, 'sivu', [[E, l0 - .005], [E - .36, l0 + .03], [E - .52, l1 + .035], [E, l1 + .01]], .02); tayta(ETU, 'sivu', [[E, l0 + .01], [E - .35, l0 + .045], [E - .48, l1 + .022], [E, l1]], .015);
  tayta(TAKA, 'sivu', q.umpi ? nelio(-E, t0, -E + .09, t1) : [[-E, t0], [-E + .26, t0 + .02], [-E + .34, t1 + .01], [-E, t1]], .02);

  // keula
  const w = q.W;
  for (const f of [l => l, peili]) {
    tayta(MUSTA, 'etu', f([[ly - .02, l0 + .01], [w, l0 - .005], [w, l1 + .012], [ly - .02, l1 - .012]]), .015);
    tayta(ETU, 'etu', f([[ly, l0 + .025], [w, l0 + .012], [w, l1], [ly, l1 - .025]]), .012);
    tayta(MUSTA, 'etu', f(nelio(w * .6, q.zs + .1, w * .86, q.zs + .22)), .03); tayta([B, '#700'], 'etu', f(nelio(w * .66, q.zs + .135, w * .78, q.zs + .185)), .02);
  }
  tayta(MUSTA, 'etu', [[-ly + .01, l0 + .02], [ly - .01, l0 + .02], [ly - .01, l1 - .02], [-ly + .01, l1 - .02]], .015);   // säleikkö valojen välissä
  for (const k of [.33, .66]) viiva([A, '#005'], 'etu', [[-ly + .03, l0 + .02 + (l1 - l0 - .04) * k], [ly - .03, l0 + .02 + (l1 - l0 - .04) * k]], .009);
  tayta(MUSTA, 'etu', [[-w * .5, q.zs + .07], [w * .5, q.zs + .07], [w * .56, q.zs + .22], [-w * .56, q.zs + .22]], .03); tayta(MUSTA, 'etu', nelio(-w, 0, w, q.zs + .05));
  const kilpi = (n, z, teksti) => {
    for (const k of [A, B]) pyyhi(k, n, nelio(-.262, z - .061, .262, z + .061)); tayta(MUSTA, n, nelio(-.26, z - .059, .26, z + .059), .01); pyyhi(A, n, nelio(-.252, z - .051, .252, z + .051), .008); tayta(VAALEA, n, nelio(-.252, z - .051, .252, z + .051), .008);
    const [x, y] = paikat[n](0, z - .003); A.globalCompositeOperation = 'source-over'; A.fillStyle = '#0f0'; A.font = `600 ${.088 * S}px Archivo, Arial, sans-serif`; A.textAlign = 'center'; A.textBaseline = 'middle'; A.save(); A.translate(x, y); if (n === 'etu') A.scale(-1, 1); A.fillText(teksti, 0, 0); A.restore(); A.globalCompositeOperation = 'lighter';
  };
  const tunnus = `TRM-00${TYYPIT.indexOf(q) + 1}`; kilpi('etu', q.zs + .29, tunnus);

  // perä
  const reuna = z => { let a = -E, b = -E + 1.2; for (let i = 0; i < 24; i++) { const c = (a + b) / 2; if (m.kohta(c).T < z) a = c; else b = c; } return m.kohta(b); };
  const [g0, g1] = q.takalasi, lev = z => { const k = q.umpi ? m.kohta(-E + .5) : reuna(z); return k.Wb - q.kallistus * max(0, z - k.B); }, lasiP = (d) => [[-(lev(g0) - .1 + d), g0 - d], [lev(g0) - .1 + d, g0 - d], [lev(g1) - .13 + d, g1 + d], [-(lev(g1) - .13 + d), g1 + d]];
  tayta(MUSTA, 'taka', lasiP(.03), .05); tayta(LASI, 'taka', lasiP(0), .04);
  for (const f of [l => l, peili]) {
    tayta(TAKA, 'taka', f(q.umpi ? nelio(ty, t0, w, t1) : [[ty, t0 + .015], [w, t0], [w, t1], [ty, t1 - .02]]), .02); viiva([A, '#006'], 'taka', f([[ty + .03, (t0 + t1) / 2], [w - .1, (t0 + t1) / 2]]), .03);
    viiva(SAUMA, 'taka', f([[w - .16, t1 + .05], [w - .17, t0], [w - .24, q.zs + .3], [0, q.zs + .3]]), .008); tayta(TAKA, 'taka', f(nelio(w * .62, q.zs + .12, w * .8, q.zs + .155)), .01);
  }
  if (q.umpi) viiva(SAUMA, 'taka', [[0, q.zs + .3], [0, q.H]], .01);
  tayta(MUSTA, 'taka', nelio(-w, 0, w, q.zs + .06)); kilpi('taka', q.umpi ? 1.02 : (t0 + t1) / 2 - .09, tunnus); viiva(MUSTA, 'taka', [[0, g0 - .01], [.3, g0 + .035]], .018);

  // päältä: tuulilasi ja pyyhkimet
  const a0 = q.lasi[0][0] - .05, a1 = q.lasi[2][0] + .07, kulma = x => m.kaari(x).kulma[0];
  const tuulilasi = d => [[a0 + d, -.03], [a0 + d, 0], ...sarja(0, 1, 10, u => [a0 + d - .1 * u * u, (kulma(a0 - .1) - .035 + d) * u]), ...sarja(a0 - .1, a1 - d, 16, x => [x, kulma(x) - .035 + d]), [a1 - d, 0], [a1 - d, -.03]];
  tayta(MUSTA, 'paalta', tuulilasi(.03)); tayta(LASI, 'paalta', tuulilasi(-.015)); viiva(MUSTA, 'paalta', [[a0 - .03, .1], [a0 - .09, .62]], .022);
  viiva(SAUMA, 'paalta', [[a0 + .05, kulma(a0 + .05) - .03], [q.pelti[0][0] - .05, m.kohta(q.pelti[0][0]).Wq - .06], [q.pelti[0][0] - .04, .4], [q.pelti[0][0] - .03, -.03]], .008);
  // tasaiset paikat irto-osille: musta ja maali
  A.fillStyle = '#0f0'; A.fillRect(KUVA[0] - 12, KUVA[1] - 14, 12, 14);
  const uv = ([x, y]) => [x / KUVA[0], y / KUVA[1]];
  return { kuvat: [A, B].map(k => k.getImageData(0, 0, ...KUVA).data), paikat: Object.fromEntries(Object.entries(paikat).map(([n, f]) => [n, (...a) => uv(f(...a))])), musta: uv([KUVA[0] - 6, KUVA[1] - 6]), maali: uv([KUVA[0] - 6, KUVA[1] - 30]) };
}

// Korin verkko: poikkileikkaukset peräkkäin, päissä tiheämmin. Three.js: x eteen, y ylös, z oikealle
function korigeometria(q, m, kuvio) {
  const E = m.E, asemat = [], N1 = m.harva ? 5 : 11, [ek, tk] = [q.keula[2], q.takap[2]];
  for (let i = 0; i <= N1; i++) asemat.push(-E + tk * (1 - Math.cos(Math.PI / 2 * i / N1)) + 1e-8);
  const vali = E * 2 - ek - tk, N2 = Math.round(vali / (m.harva ? .2 : .085)); for (let i = 1; i < N2; i++) asemat.push(-E + tk + vali * i / N2);
  for (let i = N1; i >= 0; i--) asemat.push(E - ek * (1 - Math.cos(Math.PI / 2 * i / N1)) - 1e-8);
  const puoli = asemat.map(x => m.leikkaus(x)), K = puoli[0].length, M = 2 * K - 1, R = asemat.length;
  const P = (i, j) => { i = max(0, min(R - 1, i)); const k = j - (K - 1), a = puoli[i][abs(k)]; return [asemat[i], a[1], k < 0 ? -a[0] : a[0]]; };   // j: vasen alareuna ... keski ... oikea alareuna
  const n = [], p = []; for (let i = 0; i < R; i++) for (let j = 0; j < M; j++) {
    const a = P(i + 1, j), b = P(i - 1, j), c = P(i, min(M - 1, j + 1)), d = P(i, max(0, j - 1)), u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    const w = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]], l = hypot(...w) || 1; p.push(P(i, j)); n.push(i < 2 ? [-1, 0, 0] : i > R - 3 ? [1, 0, 0] : w.map(x => x / l));
  }
  const g = { p: [], n: [], uv: [], s: [], i: [] }, tehty = new Map();
  const lisaa = (a, b, uv, s) => { g.p.push(...a); g.n.push(...b); g.uv.push(...uv); g.s.push(s); return g.s.length - 1; };
  const nurkka = (k, nak) => { const a = `${k}|${nak}`; if (tehty.has(a)) return tehty.get(a); const [x, y, z] = p[k], f = kuvio.paikat, uv = nak === 'pohja' ? kuvio.musta : nak === 'sivu' ? f.sivu(x, y) : nak === 'etu' ? f.etu(z, y) : nak === 'taka' ? f.taka(z, y) : f.paalta(x, abs(z)), o = lisaa(p[k], n[k], uv, nak === 'sivu' ? 1 : 0); tehty.set(a, o); return o; };
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < M - 1; j++) {
    const k = [i * M + j, (i + 1) * M + j, (i + 1) * M + j + 1, i * M + j + 1], c = [0, 1, 2].map(a => k.reduce((s, b) => s + n[b][a], 0) / 4), l = hypot(...c);
    const nak = abs(asemat[i]) > E - .03 ? (asemat[i] > 0 ? 'etu' : 'taka') : c[1] / l < -.72 ? 'pohja' : abs(c[2]) / l > .66 ? 'sivu' : c[0] / l > .34 && asemat[i] > q.lasi[0][0] + .35 ? 'etu' : c[0] / l < -.4 ? 'taka' : 'paalta', o = k.map(a => nurkka(a, nak)); g.i.push(o[0], o[1], o[2], o[0], o[2], o[3]);
  }
  // musta pohja ja pyöräkotelot korin sisällä
  const nelio = (l, no, uv) => { const o = l.map(a => lisaa(a, no, uv, 0)); g.i.push(o[0], o[1], o[2], o[0], o[2], o[3]); }, b = kuvio.musta;
  const laatikko = (x0, y0, z0, xx, yy, zz, uv) => { const q8 = (i, j, k) => [i ? xx : x0, j ? yy : y0, k ? zz : z0];
    nelio([q8(0, 0, 1), q8(1, 0, 1), q8(1, 1, 1), q8(0, 1, 1)], [0, 0, 1], uv); nelio([q8(1, 0, 0), q8(0, 0, 0), q8(0, 1, 0), q8(1, 1, 0)], [0, 0, -1], uv); nelio([q8(1, 0, 1), q8(1, 0, 0), q8(1, 1, 0), q8(1, 1, 1)], [1, 0, 0], uv);
    nelio([q8(0, 0, 0), q8(0, 0, 1), q8(0, 1, 1), q8(0, 1, 0)], [-1, 0, 0], uv); nelio([q8(0, 1, 1), q8(1, 1, 1), q8(1, 1, 0), q8(0, 1, 0)], [0, 1, 0], uv); nelio([q8(0, 0, 0), q8(1, 0, 0), q8(1, 0, 1), q8(0, 0, 1)], [0, -1, 0], uv); };
  const wi = q.W - .27; laatikko(-E + .22, q.zs - .02, -wi, E - .47, q.zs + .5, wi, b);
  // peilit: pyöristetty kuori ja varsi
  for (const s of [-1, 1]) {
    const x = q.lasi[0][0] - .27, y = m.kohta(x).B + .085, z = s * (q.W + .07), U = m.harva ? 6 : 10, V = m.harva ? 4 : 6, o = g.s.length, sup = (c, e) => Math.sign(c) * abs(c) ** e;
    for (let i = 0; i <= V; i++) for (let j = 0; j <= U; j++) { const a = Math.PI * i / V, c = 2 * Math.PI * j / U, d = [sup(Math.sin(a) * Math.cos(c), .8), sup(Math.cos(a), .7), sup(Math.sin(a) * Math.sin(c), .7)], l = hypot(...d); lisaa([x + d[0] * .065, y + d[1] * .07 * (q.umpi ? 1.5 : 1), z + d[2] * .1], d.map(e => e / l), d[0] < -.75 ? b : kuvio.maali, 0); }
    for (let i = 0; i < V; i++) for (let j = 0; j < U; j++) { const a = o + i * (U + 1) + j, c = a + U + 1; g.i.push(a, a + 1, c, a + 1, c + 1, c); }
    laatikko(x - .03, y - .075, min(s * (q.W - .1), z), x + .03, y - .045, max(s * (q.W - .1), z), b);
    if (q.kaiteet && !m.harva) { const [x0, x1] = [q.katto[2][0] + .25, q.katto[0][0] - .25], N = 9, kohdat = Array.from({ length: N + 1 }, (_, i) => { const u = x0 + (x1 - x0) * i / N, c = m.kaari(u).kulma; return [u, c[1] + (i && i < N ? .035 : -.005), s * (c[0] - .01)]; });
      for (let i = 0; i < N; i++) { const a = kohdat[i], c = kohdat[i + 1], w = .014; nelio([[a[0], a[1], a[2] + w], [c[0], c[1], c[2] + w], [c[0], c[1], c[2] - w], [a[0], a[1], a[2] - w]], [0, 1, 0], b); for (const r of [-1, 1]) { const l = [[a[0], a[1] - .02, a[2] + r * w], [c[0], c[1] - .02, c[2] + r * w], [c[0], c[1], c[2] + r * w], [a[0], a[1], a[2] + r * w]]; nelio(r > 0 ? l : l.reverse(), [0, 0, r], b); } } }
  }
  // kiertosuunta normaalien mukaan, jotta jokainen pinta näkyy ulospäin
  for (let t = 0; t < g.i.length; t += 3) {
    const [a, b, c] = g.i.slice(t, t + 3).map(k => k * 3), e = [0, 1, 2].map(k => g.p[b + k] - g.p[a + k]), f = [0, 1, 2].map(k => g.p[c + k] - g.p[a + k]), w = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    if ([0, 1, 2].reduce((s, k) => s + w[k] * (g.n[a + k] + g.n[b + k] + g.n[c + k]), 0) < 0) [g.i[t + 1], g.i[t + 2]] = [g.i[t + 2], g.i[t + 1]];
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); G.setAttribute('kuvio', new THREE.Float32BufferAttribute(g.uv, 2)); G.setAttribute('kylki', new THREE.Float32BufferAttribute(g.s, 1)); G.setIndex(g.i);
  return G;
}

function koriaine(q, atlas, kerros) {
  const m = new THREE.MeshStandardMaterial({ roughness: .3, metalness: 0, envMapIntensity: 1 }), R = (q.r + .075).toFixed(3);
  m.onBeforeCompile = s => {
    s.uniforms.uAtlas = { value: atlas }; s.uniforms.uKerros = { value: kerros }; s.uniforms.uPyorat = { value: new THREE.Vector4(q.xe, q.xt, q.r, q.r + .075) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 kuvio; attribute float kylki, jarru; varying vec2 vKuvio; varying vec3 vMalli; varying float vKylki, vJarru;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vKuvio = kuvio; vMalli = position; vKylki = kylki; vJarru = jarru;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform highp sampler2DArray uAtlas; uniform float uKerros; uniform vec4 uPyorat; varying vec2 vKuvio; varying vec3 vMalli; varying float vKylki, vJarru;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 pk = vec2(min(abs(vMalli.x - uPyorat.x), abs(vMalli.x - uPyorat.y)), vMalli.y - uPyorat.z); float pe = length(pk);
        if (vKylki > .5 && pe < uPyorat.w) discard;   // pyöränaukko
        vec3 kA = texture(uAtlas, vec3(vKuvio, uKerros)).rgb, kB = texture(uAtlas, vec3(vKuvio, uKerros + 1.)).rgb;
        vec3 mv = mix(diffuseColor.rgb, vec3(.017), kA.g); mv = mix(mv, vec3(.6), kA.b); mv *= 1. - .82 * kB.b; mv = mix(mv, vec3(.5, .52, .54), kB.r); mv = mix(mv, vec3(.3, .008, .006), kB.g);
        mv *= 1. - .35 * vKylki * smoothstep(uPyorat.w + .03, uPyorat.w, pe);
        diffuseColor.rgb = mix(mv, vec3(.012, .016, .018), kA.r); float kiilto = max(kA.r, max(kB.r, kB.g));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(.3, .7, max(kA.g, kA.b)), .06, kiilto);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += kB.r * vec3(1., .97, .9) * (.12 + 2.8 * uYo * step(-.5, vJarru)) + kB.g * vec3(1., .03, .015) * (.06 + .55 * uYo * step(-.5, vJarru) + 1.5 * max(vJarru, 0.));   // pysäköidyllä autolla jarru on -1 ja valot pois`);
  };
  m.customProgramCacheKey = () => 'auto' + R.length;
  return valaise(m);
}

let pyorakuva = null;
function pyora(harva = false) { // säde 1, leveys .62 säteestä; rengas, vanne ja viisi kaksoispuolaa
  const t = pyorakuva ??= (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), K = 128;
  x.fillStyle = '#0c0d0e'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#16181a'; x.beginPath(); x.arc(K, K, K * .7, 0, 7); x.fill(); x.fillStyle = '#4a4d50'; x.beginPath(); x.arc(K, K, K * .4, 0, 7); x.fill();
  x.strokeStyle = '#b9bdc0'; x.lineCap = 'round'; for (let i = 0; i < 5; i++) for (const d of [-.13, .13]) { const a = i * Math.PI * .4; x.lineWidth = 11; x.beginPath(); x.moveTo(K + Math.cos(a + d * 1.6) * K * .14, K + Math.sin(a + d * 1.6) * K * .14); x.lineTo(K + Math.cos(a + d) * K * .66, K + Math.sin(a + d) * K * .66); x.stroke(); }
  x.lineWidth = 8; x.beginPath(); x.arc(K, K, K * .685, 0, 7); x.stroke(); x.fillStyle = '#9da1a4'; x.beginPath(); x.arc(K, K, K * .17, 0, 7); x.fill(); x.fillStyle = '#33363a'; x.beginPath(); x.arc(K, K, K * .08, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  })();
  const prof = harva ? [[.16, 0], [.72, .29], [.95, .31], [1, .2], [1, -.2], [.95, -.31], [.16, 0]] : [[.16, 0], [.66, .2], [.72, .31], [.9, .33], [.97, .28], [1, .2], [1, -.2], [.97, -.28], [.9, -.33], [.72, -.31], [.66, -.2], [.16, 0]], U = harva ? 12 : 26, p = [], uv = [], i = [];
  // vanteen pohja on renkaan sisällä: levy .2 säteen syvyydellä ulkopinnasta
  const ket = [[0, .2], ...prof.slice(1, -1), [0, -.2]];
  ket.forEach(([r, z]) => { for (let k = 0; k <= U; k++) { const a = k / U * 2 * Math.PI; p.push(Math.cos(a) * r, Math.sin(a) * r, z); const q = min(r, .995) * .5; uv.push(.5 + Math.cos(a) * q, .5 + Math.sin(a) * q); } });
  for (let a = 0; a < ket.length - 1; a++) for (let k = 0; k < U; k++) { const o = a * (U + 1) + k, b = o + U + 1; i.push(o, b, o + 1, o + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(i); g.computeVertexNormals();
  return [g, valaise(new THREE.MeshStandardMaterial({ map: t, roughness: .55, envMapIntensity: .7 }))];
}

const KAANTO = new THREE.Matrix4().makeRotationY(Math.PI);
const sade = (piirto, w = 64, h = 64) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), k = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = (j * w + i) * 4, a = piirto((i + .5) / w, (j + .5) / h); k.data[o] = k.data[o + 1] = k.data[o + 2] = 255; k.data[o + 3] = 255 * max(0, min(1, a)); } x.putImageData(k, 0, 0); return new THREE.CanvasTexture(c); };

// Valmis malli tiedostosta: kori, ajovalojen lasi ja pyörä. Kärjessä on aineen numero ja varjostus, aineiden arvot ovat taulukossa
const ladatut = new Map();
const lataa = i => ladatut.get(i) ?? ladatut.set(i, (async () => {
  const v = await fetch(new URL(TYYPIT[i].malli, import.meta.url)); if (!v.ok) throw new Error(`${TYYPIT[i].nimi} ${v.status}`);
  let b = await v.arrayBuffer(); const a = new Uint8Array(b, 0, 2); if (a[0] === 0x1f && a[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const L = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, L))), osat = {}; let o = 4 + L;
  const pala = (T, n) => { const t = new T(b, o, n); o += Math.ceil(t.byteLength / 4) * 4; return t; };
  for (const [nimi, [n, k]] of Object.entries(h.osat)) {
    const g = new THREE.BufferGeometry(), p = Float32Array.from(pala(Int16Array, n * 3), x => x / h.yks); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(pala(Int8Array, n * 3), x => x / 126), 3)); g.setAttribute('aine', new THREE.BufferAttribute(Float32Array.from(pala(Uint8Array, n * 2), (x, i) => i % 2 ? x / 255 : x), 2)); g.setIndex(new THREE.BufferAttribute(pala(Uint16Array, k).slice(), 1)); osat[nimi] = g;
  }
  return { osat, aineet: h.aineet, kyltit: h.kyltit };
})()).get(i);
export const lataaSedan = () => lataa(SEDAN), lataaBussit = () => Promise.all(BUSSIT.map(lataa));
function sedanaine(aineet) {
  const m = new THREE.MeshStandardMaterial({ roughness: .5, metalness: 1, envMapIntensity: 1 }), n = aineet.length;
  const vari = aineet.map(a => new THREE.Vector4(a[0], a[1], a[2], a[3])), muu = aineet.map(a => new THREE.Vector2(a[4], a[5]));
  m.onBeforeCompile = s => {
    s.uniforms.uVari = { value: vari }; s.uniforms.uMuu = { value: muu };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 aine; attribute float jarru; uniform vec4 uVari[${n}]; uniform vec2 uMuu[${n}]; flat varying vec4 vVari; flat varying vec2 vMuu; varying float vAo, vJarru;`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n int ai = int(aine.x + .5); vVari = uVari[ai]; vMuu = uMuu[ai]; vAo = aine.y; vJarru = jarru;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nflat varying vec4 vVari; flat varying vec2 vMuu; varying float vAo, vJarru;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vVari.rgb * mix(.35, 1., vAo);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vVari.a;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMuu.x;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (vMuu.y > .5) totalEmissiveRadiance += vMuu.y < 1.5 ? vec3(1., .97, .9) * (.1 + 5. * uYo) : vec3(1., .03, .015) * ((vMuu.y < 2.5 ? .05 + .6 * uYo : 0.) + 1.5 * vJarru);
        if (vMuu.y > 3.5) totalEmissiveRadiance = vMuu.y < 4.5 ? vec3(1., .95, .84) * (.1 + 1.5 * uYo) : diffuseColor.rgb * vec3(1., .93, .8) * .62 * uYo;   // bussin sisävalot ja niiden valaisemat pinnat`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= vAo; reflectedLight.indirectSpecular *= mix(.25, 1., vAo);');
  };
  m.customProgramCacheKey = () => 'sedan' + n; return valaise(m);
}

// Bussien linjakyltit: valopisteinä piirretty numero ja määräpää, 128 x 16 pistettä
function kylttikuva(kyltit) {
  const n = max(1, kyltit.length), d = document.createElement('canvas'); d.width = 128; d.height = 16 * n; const x = d.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.textBaseline = 'middle';
  kyltit.forEach(([nro, paikka], i) => { x.font = '700 15px Archivo, Arial, sans-serif'; x.textAlign = 'center'; x.fillText(nro, 15, 16 * i + 8.5, 29); x.font = '600 13px Archivo, Arial, sans-serif'; x.textAlign = 'left'; x.fillText(paikka, 35, 16 * i + 8.5, 91); });
  const a = x.getImageData(0, 0, 128, 16 * n).data, c = document.createElement('canvas'); c.width = 512; c.height = 64 * n; const k = c.getContext('2d'); k.fillStyle = '#050607'; k.fillRect(0, 0, 512, 64 * n);
  for (let j = 0; j < 16 * n; j++) for (let i = 0; i < 128; i++) { const v = a[(j * 128 + i) * 4 + 3] / 255; if (v > .35) { k.fillStyle = `rgba(255,${205 + 20 * v | 0},130,${.7 + .3 * v})`; k.fillRect(i * 4 + .4, j * 4 + .4, 3.2, 3.2); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshBasicMaterial({ map: t, color: '#ffffff', toneMapped: false, fog: true });
}
function kylttigeometria(l, n) { // jokainen kyltti omana neliönään; rivi = mones teksti
  const p = [], uv = [], i = []; l.forEach(({ osa, p: q }, k) => { p.push(...q); const u = osa === 'numero' ? .235 : 1; uv.push(0, 0, u, 0, u, 1, 0, 1); i.push(4 * k, 4 * k + 1, 4 * k + 2, 4 * k, 4 * k + 2, 4 * k + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(i); const r = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); r.setUsage(THREE.DynamicDrawUsage); g.setAttribute('rivi', r); return g;
}

// Kuviot lasketaan kerran; samat kuvat ovat liikkuvilla ja pysäköidyillä autoilla
let kuviot = null;
const teeKuviot = () => kuviot ??= (() => {
  const data = new Uint8Array(KUVA[0] * KUVA[1] * 4 * KERROKSIA), atlas = new THREE.DataArrayTexture(data, ...KUVA, KERROKSIA), lista = LASKETUT.map((q, i) => { const m = muoto(q), k = piirra(q, m); k.kuvat.forEach((d, j) => data.set(d, KUVA[0] * KUVA[1] * 4 * (2 * i + j))); delete k.kuvat; return { m, kuvio: k }; });
  atlas.magFilter = THREE.LinearFilter; atlas.minFilter = THREE.LinearMipmapLinearFilter; atlas.generateMipmaps = true; atlas.anisotropy = 8; atlas.needsUpdate = true;
  return { atlas, lista };
})();

// Pysäköidyt autot: paikallaan olevat, kevyemmät korit. lista: { tyyppi 0-3, vari, paikka: [x, y, z], kulma }
export function teePysakoidut(lista) {
  const { atlas, lista: K } = teeKuviot(), ryhma = new THREE.Group(), O = new THREE.Object3D(), P = new THREE.Object3D(), C = new THREE.Color(), pyorat = new THREE.InstancedMesh(...pyora(true), lista.length * 4); let w = 0; O.add(P);
  LASKETUT.forEach((q, i) => {
    const autot = lista.filter(a => a.tyyppi === i); if (!autot.length) return;
    const g = korigeometria(q, muoto(q, true), K[i].kuvio); g.setAttribute('jarru', new THREE.InstancedBufferAttribute(new Float32Array(autot.length).fill(-1), 1));
    const k = new THREE.InstancedMesh(g, koriaine(q, atlas, 2 * i), autot.length);
    autot.forEach((a, j) => {
      O.position.fromArray(a.paikka); O.rotation.set(0, a.kulma, 0); O.updateMatrix(); k.setMatrixAt(j, O.matrix); k.setColorAt(j, C.set(a.vari));
      for (const x of [q.xe, q.xt]) for (const s of [-1, 1]) { P.position.set(x, q.r, s * (q.W - .125)); P.rotation.set(0, 0, j * 1.7 + x); P.scale.set(q.r, q.r, q.r * 1.05); P.updateMatrix(); pyorat.setMatrixAt(w++, P.matrix.clone().premultiply(O.matrix)); }
    });
    ryhma.add(k);
  });
  ryhma.add(pyorat); for (const k of ryhma.children) { k.castShadow = k !== pyorat; k.receiveShadow = true; k.computeBoundingSphere(); }
  return ryhma;
}

// Autot yhtenä joukkona: enintään N autoa. Jokainen tyyppi on yksi piirtokutsu, lisäksi pyörät, varjo ja ajovalojen keila
export function teeAutot(N, kyltit = []) {
  const ryhma = new THREE.Group(), { atlas, lista: kuviot } = teeKuviot(), korit = [];
  LASKETUT.forEach((q, i) => {
    const { m, kuvio } = kuviot[i], g = korigeometria(q, m, kuvio), jarru = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); jarru.setUsage(THREE.DynamicDrawUsage); g.setAttribute('jarru', jarru);
    const k = new THREE.InstancedMesh(g, koriaine(q, atlas, 2 * i), N); k.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3).fill(1), 3); korit.push(k);
  });
  const pyorat = new THREE.InstancedMesh(...pyora(), N * 4), taso = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const varjo = new THREE.InstancedMesh(taso, new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, map: sade((u, v) => { const a = abs(u - .5) * 2, b = abs(v - .5) * 2, f = x => 1 - max(0, min(1, (x - .6) / .4)); return (f(a) * f(b)) ** 1.5; }) }), N);
  const keila = new THREE.InstancedMesh(taso, new THREE.MeshBasicMaterial({ color: '#ffe9c4', transparent: true, opacity: .34, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, map: sade((u, v) => { const l = .16 + .34 * u, b = abs(v - .5) / l; return max(0, 1 - b * b) * min(1, u * 9) * (1 - u) ** 1.6; }) }), N);
  for (const k of [...korit, pyorat]) { k.castShadow = k.receiveShadow = true; }
  for (const k of [...korit, pyorat, varjo, keila]) { k.frustumCulled = false; k.count = 0; k.instanceMatrix.setUsage(THREE.DynamicDrawUsage); ryhma.add(k); }
  // sedan tulee mukaan, kun tiedosto on ladattu
  let muut = null; const jarrut = new THREE.InstancedBufferAttribute(new Float32Array(N), 1), lisaa = (...a) => { const k = new THREE.InstancedMesh(...a); k.frustumCulled = false; k.count = 0; k.instanceMatrix.setUsage(THREE.DynamicDrawUsage); ryhma.add(k); return k; };
  lataaSedan().then(({ osat, aineet }) => {
    const aine = sedanaine(aineet); jarrut.setUsage(THREE.DynamicDrawUsage); for (const g of [osat.kori, osat.pyora]) g.setAttribute('jarru', jarrut);
    muut = { kori: lisaa(osat.kori, aine, N), pyora: lisaa(osat.pyora, aine, N * 4), lasi: lisaa(osat.lasi, valaise(new THREE.MeshStandardMaterial({ color: '#dfe7ea', roughness: .05, transparent: true, opacity: .22, depthWrite: false })), N) };
    for (const k of [muut.kori, muut.pyora]) k.castShadow = k.receiveShadow = true;
  }).catch(() => {});
  // bussit samoin: kori, lasit, pyörät ja kyltti
  const bussit = new Map(), NB = 24;
  lataaBussit().then(l => {
    const kuva = kylttikuva(kyltit), rivit = max(1, kyltit.length); kuva.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float rivi;').replace('#include <uv_vertex>', `#include <uv_vertex>\n vMapUv.y = 1. - (rivi + 1. - uv.y) / ${rivit.toFixed(1)};`); };
    const lasi = (c, o) => valaise(new THREE.MeshStandardMaterial({ color: c, roughness: .05, transparent: true, opacity: o, depthWrite: false }));
    l.forEach(({ osat, aineet, kyltit: paikat }, i) => {
      const aine = sedanaine(aineet), q = TYYPIT[BUSSIT[i]], jarru = new THREE.InstancedBufferAttribute(new Float32Array(NB), 1), e = new THREE.InstancedBufferAttribute(new Float32Array(NB * 4), 1); jarru.setUsage(THREE.DynamicDrawUsage); osat.kori.setAttribute('jarru', jarru); for (const g of [osat.pyora_e, osat.pyora_t]) g.setAttribute('jarru', e);
      const b = { q, jarru, n: 0, e: 0, t: 0, kori: lisaa(osat.kori, aine, NB), pyora_e: lisaa(osat.pyora_e, aine, NB * 2), pyora_t: lisaa(osat.pyora_t, aine, NB * 4), kyltti: lisaa(kylttigeometria(paikat, NB), kuva, NB), lasi: lisaa(osat.lasi, lasi('#151b1e', .52), NB), tuulilasi: lisaa(osat.tuulilasi, lasi('#1d2528', .26), NB) };
      for (const k of [b.kori, b.pyora_e, b.pyora_t]) k.castShadow = k.receiveShadow = true; bussit.set(BUSSIT[i], b);
    });
  }).catch(() => {});
  const Yl = new THREE.Vector3(0, 1, 0), R = new THREE.Quaternion();
  const M = new THREE.Matrix4(), A = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), I = new THREE.Quaternion(), K = new THREE.Vector3(1, 1, 1), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), C = new THREE.Color(), C3 = new THREE.Vector3();
  return {
    ryhma, korit, pyorat, keila, bussit, get sedan() { return muut; },
    // autot: { tyyppi, vari, etu: [x, y, z], taka: [x, y, z] (akselien kohdat maassa), kierto (pyörien kulma), jarru }
    piirra(autot, yo) {
      const n = TYYPIT.map(() => 0); let w = 0, v = 0, e = 0; for (const b of bussit.values()) b.n = b.e = b.t = 0;
      for (const a of autot) {
        const q = TYYPIT[a.tyyppi], B = bussit.get(a.tyyppi), k = korit[a.tyyppi], i = n[a.tyyppi]++, vali = q.xe - q.xt, u = -q.xt / vali;
        X.fromArray(a.etu).sub(V.fromArray(a.taka)).normalize(); Z.crossVectors(X, Y.set(0, 1, 0)).normalize(); Y.crossVectors(Z, X); V.lerp(K.fromArray(a.etu), u); K.set(1, 1, 1); M.makeBasis(X, Y, Z).setPosition(V);
        if (B) { if (B.n >= NB) continue; const j = B.n++; for (const o of [B.kori, B.lasi, B.tuulilasi, B.kyltti]) o.setMatrixAt(j, M); B.jarru.array[j] = a.jarru ? 1 : 0; B.kyltti.geometry.attributes.rivi.array[j] = a.kyltti ?? 0; }
        else
        if (k) { k.setMatrixAt(i, M); k.setColorAt(i, C.set(a.vari)); k.geometry.attributes.jarru.array[i] = a.jarru ? 1 : 0; } else if (muut) { muut.kori.setMatrixAt(i, M); muut.lasi.setMatrixAt(i, M); jarrut.array[i] = a.jarru ? 1 : 0; } else continue;
        if (B) { // etupyörät kääntyvät kaistan suuntaan
          const c = a.eteen ? V.fromArray(a.eteen).sub(K.fromArray(a.etu)) : V.copy(X), ohjaus = Math.atan2(-c.dot(Z), c.dot(X)); K.set(1, 1, 1);
          q.akselit.forEach((x, j) => { for (const s of [-1, 1]) { Q.setFromAxisAngle(C3.set(0, 0, 1), -a.kierto / q.r); if (!j) Q.premultiply(R.setFromAxisAngle(Yl, ohjaus)); A.compose(V.set(x, q.r, s * 1.10), Q, K); if (s < 0) A.multiply(KAANTO); A.premultiply(M); if (j) B.pyora_t.setMatrixAt(B.t++, A); else B.pyora_e.setMatrixAt(B.e++, A); } });
        } else for (const x of [q.xe, q.xt]) for (const s of [-1, 1]) {
          A.compose(V.set(x, q.r, s * (q.W - .125)), Q.setFromAxisAngle(K.set(0, 0, 1), -a.kierto / q.r), k ? K.set(q.r, q.r, q.r * 1.05) : K.set(1, 1, 1)); if (k) pyorat.setMatrixAt(w++, A.premultiply(M)); else muut.pyora.setMatrixAt(e++, (s < 0 ? A.multiply(KAANTO) : A).premultiply(M));   // vasemmalla sama pyörä käännettynä
        }
        K.set(q.L * 1.12, 1, q.W * 2.5); varjo.setMatrixAt(v, A.compose(V.set(0, .025, 0), I, K).premultiply(M)); K.set(13, 1, 8); keila.setMatrixAt(v++, A.compose(V.set(q.L / 2 + 6.6, .04, 0), I, K).premultiply(M));
      }
      korit.forEach((k, i) => { k.count = n[i]; k.visible = n[i] > 0; k.instanceMatrix.needsUpdate = k.instanceColor.needsUpdate = k.geometry.attributes.jarru.needsUpdate = true; });
      for (const b of bussit.values()) { b.kori.count = b.lasi.count = b.tuulilasi.count = b.kyltti.count = b.n; b.pyora_e.count = b.e; b.pyora_t.count = b.t; b.jarru.needsUpdate = b.kyltti.geometry.attributes.rivi.needsUpdate = true; for (const k of [b.kori, b.lasi, b.tuulilasi, b.kyltti, b.pyora_e, b.pyora_t]) { k.visible = k.count > 0; k.instanceMatrix.needsUpdate = true; } }
      if (muut) { muut.kori.count = muut.lasi.count = n[SEDAN]; muut.pyora.count = e; jarrut.needsUpdate = true; for (const k of Object.values(muut)) { k.visible = k.count > 0; k.instanceMatrix.needsUpdate = true; } }
      pyorat.count = w; varjo.count = v; keila.count = v; keila.visible = yo > .3; for (const k of [pyorat, varjo, keila]) k.instanceMatrix.needsUpdate = true;
    },
  };
}
