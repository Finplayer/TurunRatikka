// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Kettu, rusakko, rotta, lokki ja naakka koodilla: pehmeästi yhdistetyt muodot (etäisyysfunktio) verkotetaan sileaksi pinnaksi. Mitat metrejä.
// +X eteenpäin, +Y ylös, maa y = 0. Osat ovat omien niveltensä ympärillä, jotta jalat, pää ja häntä voivat liikkua.
import * as THREE from 'three';

const rajaa = (v, a, b) => Math.max(a, Math.min(b, v)), vali = (a, b, t) => a + (b - a) * t;
const silea = (a, b, v) => { const t = rajaa((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hajo = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
// kartiokapseli a -> b, säteet ra -> rb, l = litistys sivusuunnassa (1 = pyöreä)
const kaps = (ax, ay, az, ra, bx, by, bz, rb, l = 1) => {
  const dx = bx - ax, dy = by - ay, dz = (bz - az) / l, L = dx * dx + dy * dy + dz * dz;
  return (x, y, z) => { const px = x - ax, py = y - ay, pz = (z - az) / l, t = rajaa((px * dx + py * dy + pz * dz) / L, 0, 1); return (Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - vali(ra, rb, t)) * (l < 1 ? l + (1 - l) * .35 : 1); };
};
const pari = (ax, ay, az, ra, bx, by, bz, rb, l) => [kaps(ax, ay, az, ra, bx, by, bz, rb, l), kaps(ax, ay, -az, ra, bx, by, -bz, rb, l)];
const yhd = (k, ...osat) => (x, y, z) => { let d = 1e3; for (const f of osat) { const e = f(x, y, z), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * .25; } return d; };

const kokoa = (P, N, C, F) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(F); return g; };
// silea verkko etäisyysfunktiosta (surface nets): yksi kärki jokaiseen pinnan leikkaamaan ruutuun
function verkota(f, [x0, y0, z0], [x1, y1, z1], h, vari) {
  const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1, D = new Float32Array(nx * ny * nz), I = new Int32Array(nx * ny * nz).fill(-1), sx = ny * nz, sy = nz;
  for (let i = 0, n = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) D[n++] = f(x0 + i * h, y0 + j * h, z0 + k * h);
  const P = [], N = [], C = [], F = [], c = new THREE.Color(), kul = [0, 1, sy, sy + 1, sx, sx + 1, sx + sy, sx + sy + 1], sar = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let i = 0; i < nx - 1; i++) for (let j = 0; j < ny - 1; j++) for (let k = 0; k < nz - 1; k++) {
    const n = i * sx + j * sy + k; let m = 0, a = 0, b = 0, g = 0;
    for (const [u, v] of sar) { const p = D[n + kul[u]], q = D[n + kul[v]]; if (p < 0 === q < 0) continue; const t = p / (p - q); a += vali(u >> 2, v >> 2, t); b += vali(u >> 1 & 1, v >> 1 & 1, t); g += vali(u & 1, v & 1, t); m++; }
    if (!m) continue;
    const x = x0 + (i + a / m) * h, y = y0 + (j + b / m) * h, z = z0 + (k + g / m) * h, e = h * .5;
    const ux = f(x + e, y, z) - f(x - e, y, z), uy = f(x, y + e, z) - f(x, y - e, z), uz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(ux, uy, uz) || 1;
    I[n] = P.length / 3; P.push(x, y, z); N.push(ux / l, uy / l, uz / l); vari(c, x, y, z, uy / l); c.multiplyScalar(.86 + .28 * hajo(i, j, k)); C.push(c.r, c.g, c.b);
  }
  const nelio = (a, b, c, d, k) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; k ? F.push(a, b, c, a, c, d) : F.push(a, c, b, a, d, c); };
  for (let i = 1; i < nx - 1; i++) for (let j = 1; j < ny - 1; j++) for (let k = 1; k < nz - 1; k++) {
    const n = i * sx + j * sy + k, s = D[n] < 0;
    if (s !== D[n + sx] < 0) nelio(I[n - sy - 1], I[n - 1], I[n], I[n - sy], s);
    if (s !== D[n + sy] < 0) nelio(I[n - sx - 1], I[n - sx], I[n], I[n - 1], s);
    if (s !== D[n + 1] < 0) nelio(I[n - sx - sy], I[n - sy], I[n], I[n - sx], s);
  }
  return kokoa(P, N, C, F);
}
function yhteen(...gt) {
  const P = [], N = [], C = [], F = [];
  for (const g of gt) { const o = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); C.push(...g.attributes.color.array); for (const i of g.index.array) F.push(i + o); }
  return kokoa(P, N, C, F);
}
function varita(g, v) {
  const p = g.attributes.position, C = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { typeof v === 'string' ? c.set(v) : v(c, p.getX(i), p.getY(i), p.getZ(i)); C.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
const pallo = (r, x, y, z, v) => varita(new THREE.SphereGeometry(r, 9, 7).translate(x, y, z), v);
// korva: litteä suippo tai pyöreä lehti, kallistus taakse (t) ja sivulle (s)
function korva(m, x, y, z, k, w, t, s, v, suippo = false) { const g = new THREE.SphereGeometry(1, 10, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = p.getY(i); p.setX(i, p.getX(i) * w * .42); p.setZ(i, suippo ? p.getZ(i) / Math.max(.05, Math.sqrt(1 - q * q)) * w * ((1 - q) / 2) ** .8 : p.getZ(i) * w * (1 - .55 * Math.max(0, q))); p.setY(i, (q + 1) * k / 2); } g.computeVertexNormals(); varita(g, (c, a, b, d) => v(c, b / k, a, Math.abs(d) / w)); return g.rotateZ(t).rotateX(m * s).translate(x, y, m * z); }
const V = Object.fromEntries(Object.entries({ kettu: '#8f4a22', kettu2: '#b0683a', valko: '#e6ddd0', musta: '#1b1512', rusakko: '#66502f', rusakko2: '#9a825c', vatsa: '#d3c6ae', rotta: '#655646', rotta2: '#97897a', iho: '#b58878', lokkiH: '#8f989f', lokkiV: '#e9e9e6', nokka: '#d9ab35', piste: '#b03a22', naakka: '#17181c', naakka2: '#2b2e37', niska: '#6d7075' }).map(([k, v]) => [k, new THREE.Color(v)]));
const siirra = (g, n) => g.translate(-n[0], -n[1], -(n[2] ?? 0));

function kettu() {
  const n = { paa: [.25, .42], hanta: [-.3, .36], etu: [.14, .29, .052], etuPolvi: [.13, .16], taka: [-.25, .31, .05], takaPolvi: [-.3, .145] };
  const turkki = (c, x, y, z, ny) => { c.copy(V.kettu).lerp(V.kettu2, silea(.28, .42, y)); c.lerp(V.valko, silea(-.35, -.85, ny) * .8); if (x > .16) c.lerp(V.valko, silea(.38, .3, y) * silea(.16, .22, x)); };
  const naama = (c, x, y, z, ny) => { c.copy(V.kettu2); c.lerp(V.valko, Math.max(silea(.455, .44, y), silea(.02, .034, Math.abs(z)) * silea(.475, .45, y) * silea(.27, .3, x))); if (y > .46 && x > .36 && Math.abs(z) > .012 && Math.abs(z) < .022) c.lerp(V.musta, .35); };
  const sukka = y0 => (c, x, y) => { c.copy(V.kettu2).lerp(V.musta, silea(y0 + .05, y0 - .04, y) * .95); };
  const runko = yhd(.06, kaps(-.24, .345, 0, .078, .02, .335, 0, .08, .82), kaps(0, .335, 0, .08, .16, .34, 0, .09, .78), ...pari(-.24, .34, .035, .07, -.24, .25, .048, .045), ...pari(.14, .34, .04, .062, .14, .25, .05, .036), kaps(.16, .355, 0, .078, .28, .45, 0, .052, .85));
  const paa = yhd(.035, kaps(.28, .475, 0, .052, .345, .475, 0, .045, .96), kaps(.345, .466, 0, .034, .45, .446, 0, .0155, .9), ...pari(.31, .455, .03, .026, .345, .452, .018, .018));
  const hanta = yhd(.05, kaps(-.29, .36, 0, .02, -.4, .315, 0, .042), kaps(-.4, .315, 0, .042, -.56, .265, 0, .056), kaps(-.56, .265, 0, .056, -.7, .25, 0, .016));
  const korvanvari = (c, h, a, r) => c.copy(a > 0 ? V.vatsa : V.kettu).lerp(V.musta, a > 0 ? Math.max(silea(.5, .75, h), silea(.45, .7, r)) * .9 : silea(.25, .5, h));
  return {
    n, askel: .92, kork: .46,
    runko: verkota(runko, [-.4, .17, -.14], [.36, .53, .14], .016, turkki),
    paa: siirra(yhteen(verkota(paa, [.2, .39, -.08], [.49, .55, .08], .0095, naama), korva(1, .283, .505, .031, .088, .031, .02, .3, korvanvari, true), korva(-1, .283, .505, .031, .088, .031, .02, .3, korvanvari, true), pallo(.0095, .463, .449, 0, '#0d0a09'), ...[1, -1].map(m => pallo(.0095, .366, .487, m * .0315, '#140b04'))), n.paa),
    hanta: siirra(verkota(hanta, [-.76, .16, -.09], [-.25, .4, .09], .016, (c, x, y) => c.copy(V.kettu).lerp(V.musta, silea(-.42, -.56, x) * .3).lerp(V.valko, silea(-.6, -.635, x))), n.hanta),
    etuYla: siirra(verkota(yhd(.03, kaps(.14, .3, 0, .042, .13, .16, 0, .02)), [.08, .12, -.06], [.2, .36, .06], .0095, sukka(.2)), n.etu.slice(0, 2)),
    etuAla: siirra(verkota(yhd(.02, kaps(.13, .16, 0, .0195, .135, .03, 0, .015), kaps(.135, .018, 0, .018, .165, .014, 0, .014)), [.09, -.015, -.04], [.2, .2, .04], .0075, sukka(.2)), n.etuPolvi),
    takaYla: siirra(verkota(yhd(.03, kaps(-.25, .31, 0, .06, -.205, .235, 0, .038), kaps(-.205, .235, 0, .036, -.3, .145, 0, .018)), [-.35, .1, -.08], [-.14, .4, .08], .0105, sukka(.15)), n.taka.slice(0, 2)),
    takaAla: siirra(verkota(yhd(.02, kaps(-.3, .145, 0, .0185, -.275, .03, 0, .015), kaps(-.275, .018, 0, .018, -.243, .014, 0, .014)), [-.34, -.015, -.04], [-.2, .19, .04], .0075, sukka(.15)), n.takaPolvi),
  };
}

function rusakko() {
  const n = { paa: [.19, .27], hanta: [-.25, .23], etu: [.13, .2, .038], etuPolvi: [.12, .11], taka: [-.17, .2, .06], takaPolvi: [-.24, .09] };
  const turkki = (c, x, y, z, ny) => { c.copy(V.rusakko).lerp(V.rusakko2, silea(.24, .17, y) * .7 + .35 * hajo(Math.round(x * 40), Math.round(y * 40), Math.round(z * 40))); c.lerp(V.vatsa, silea(-.3, -.8, ny) * .9); };
  const runko = yhd(.06, kaps(-.17, .215, 0, .088, .05, .22, 0, .074, .84), kaps(.03, .215, 0, .074, .14, .215, 0, .062, .8), ...pari(-.17, .2, .04, .078, -.13, .14, .058, .045), ...pari(.12, .21, .03, .046, .13, .16, .038, .026), kaps(.13, .235, 0, .054, .21, .295, 0, .04, .85));
  const paa = yhd(.03, kaps(.205, .315, 0, .043, .26, .31, 0, .037, .84), kaps(.26, .305, 0, .034, .305, .29, 0, .024, .84));
  const korvanvari = (c, h, a) => c.copy(a > 0 ? V.rusakko2 : V.rusakko).lerp(V.musta, silea(.8, .87, h));
  return {
    n, askel: 1.1, kork: .36,
    runko: verkota(runko, [-.32, .06, -.15], [.27, .37, .15], .014, turkki),
    paa: siirra(yhteen(verkota(paa, [.13, .24, -.06], [.35, .38, .06], .008, (c, x, y, z, ny) => { c.copy(V.rusakko2).lerp(V.rusakko, silea(.3, .34, y)); c.lerp(V.vatsa, silea(.285, .27, y) * .8); }), korva(1, .195, .335, .019, .14, .028, .42, .14, korvanvari), korva(-1, .195, .335, .019, .14, .028, .42, .14, korvanvari), pallo(.006, .329, .295, 0, '#33241c'), ...[1, -1].map(m => pallo(.0095, .262, .322, m * .0285, '#150c06'))), n.paa),
    hanta: siirra(yhteen(verkota(kaps(-.25, .23, 0, .024, -.29, .26, 0, .02), [-.33, .19, -.04], [-.21, .3, .04], .01, (c, x, y, z, ny) => c.copy(ny > .3 ? V.musta : V.valko))), n.hanta),
    etuYla: siirra(verkota(kaps(.13, .2, 0, .028, .12, .11, 0, .014), [.08, .08, -.04], [.18, .25, .04], .0085, turkki), n.etu.slice(0, 2)),
    etuAla: siirra(verkota(yhd(.015, kaps(.12, .11, 0, .0135, .125, .02, 0, .011), kaps(.125, .013, 0, .013, .15, .011, 0, .01)), [.09, -.01, -.03], [.18, .14, .03], .0065, (c, x, y) => c.copy(V.rusakko2).lerp(V.rusakko, .3)), n.etuPolvi),
    takaYla: siirra(verkota(yhd(.03, kaps(-.17, .2, 0, .06, -.1, .13, 0, .042), kaps(-.1, .13, 0, .038, -.24, .09, 0, .019)), [-.29, .05, -.08], [-.04, .28, .08], .0105, turkki), n.taka.slice(0, 2)),
    takaAla: siirra(verkota(yhd(.02, kaps(-.24, .09, 0, .018, -.215, .025, 0, .015), kaps(-.215, .016, 0, .016, -.1, .013, 0, .013)), [-.28, -.01, -.04], [-.07, .12, .04], .0075, (c, x, y) => c.copy(V.rusakko2).lerp(V.vatsa, silea(.05, .01, y) * .5)), n.takaPolvi),
  };
}

function rotta() { // 24 cm + häntä
  const n = { paa: [.075, .055], hanta: [-.115, .042], etu: [.05, .04, .022], etuPolvi: [.052, .018], taka: [-.075, .045, .026], takaPolvi: [-.08, .018] };
  const turkki = (c, x, y, z, ny) => { c.copy(V.rotta).lerp(V.rotta2, silea(.05, .025, y) * .8 + silea(-.2, -.8, ny) * .2); };
  const runko = yhd(.03, kaps(-.075, .052, 0, .037, .01, .056, 0, .034, .92), kaps(.01, .054, 0, .033, .085, .053, 0, .022, .9), ...pari(-.075, .045, .018, .026, -.07, .03, .024, .014));
  const paa = yhd(.014, kaps(.08, .054, 0, .0215, .105, .052, 0, .0175, .88), kaps(.105, .051, 0, .0165, .142, .043, 0, .0065, .88));
  const iho = c => c.copy(V.iho), hanta = varita(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.105, .042, 0], [-.15, .022, .006], [-.2, .011, -.006], [-.255, .009, -.02], [-.31, .008, -.008]].map(p => new THREE.Vector3(...p))), 18, .0042, 6), (c, x) => c.copy(V.iho).multiplyScalar(.75 + .1 * Math.sin(x * 900)));
  { const p = hanta.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 - .6 * silea(-.15, -.31, p.getX(i)); p.setY(i, .003 + (p.getY(i) - .003) * k); } }
  const jalka = (x0, y0, r0, x1, y1, r1) => (a, b) => verkota(kaps(x0, y0, 0, r0, x1, y1, 0, r1), a, b, .0032, (c, x, y) => c.copy(V.rotta).lerp(V.iho, silea(.02, .01, y)));
  return {
    n, askel: .17, kork: .09,
    runko: verkota(runko, [-.13, .005, -.055], [.125, .1, .055], .006, turkki),
    paa: siirra(yhteen(verkota(paa, [.045, .02, -.03], [.16, .09, .03], .0036, turkki), ...[1, -1].map(m => korva(m, .083, .068, .0135, .02, .0105, .25, .5, iho)), pallo(.0032, .149, .043, 0, '#c08a7c'), ...[1, -1].map(m => pallo(.0036, .115, .0585, m * .0115, '#060404'))), n.paa),
    hanta: siirra(hanta, n.hanta),
    etuYla: siirra(jalka(.05, .042, .0095, .052, .018, .0055)([.03, .005, -.02], [.075, .065, .02]), n.etu.slice(0, 2)),
    etuAla: siirra(jalka(.052, .018, .0055, .064, .005, .0045)([.04, -.004, -.012], [.078, .03, .012]), n.etuPolvi),
    takaYla: siirra(jalka(-.075, .045, .019, -.08, .018, .008)([-.105, .003, -.026], [-.045, .072, .026]), n.taka.slice(0, 2)),
    takaAla: siirra(jalka(-.08, .012, .0062, -.05, .005, .0045)([-.095, -.004, -.012], [-.035, .028, .012]), n.takaPolvi),
  };
}

// ---------- linnut: runko, siiven sisä- ja ulko-osa (z ulospäin oikealle) ja jalka; siivet näkyvät vain lentäessä ja levitettyinä ----------
function siipi(asemat, vari) { // asemat: [z, etureuna x, takareuna x]
  const P = [], C = [], F = [], c = new THREE.Color(), n = 5;
  asemat.forEach(([z, a, b], i) => { for (let k = 0; k <= n; k++) { const t = k / n, x = vali(a, b, t); P.push(x, .16 * (a - b) * Math.sin(Math.PI * Math.sqrt(t)), z); vari(c, i / (asemat.length - 1), t); C.push(c.r, c.g, c.b); if (i && k) { const q = i * (n + 1) + k; F.push(q, q - 1, q - n - 1, q - 1, q - n - 2, q - n - 1); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(F); g.computeVertexNormals(); return g;
}
function lokki() { // harmaalokki, pituus noin 60 cm
  const runko = yhd(.05, kaps(-.13, .235, 0, .062, .06, .25, 0, .085, .86), kaps(.06, .26, 0, .078, .135, .34, 0, .048), kaps(.135, .34, 0, .046, .17, .395, 0, .044, .92), kaps(-.14, .24, 0, .05, -.27, .235, 0, .022, .8));
  const siivet = yhd(.03, ...pari(.05, .275, .052, .045, -.16, .262, .05, .03, .5), ...pari(-.16, .262, .046, .026, -.34, .255, .014, .008, .6));
  const h = V.lokkiH, w = V.lokkiV;
  const vari = (c, x, y, z, ny) => { c.copy(w); if (siivet(x, y, z) < .012 && y > .235) c.copy(h).lerp(V.musta, silea(-.2, -.23, x)); };
  return {
    kork: .44, hartia: [.055, .285, .05], ranne: [.0, .275], jalkaPaikka: [.0, .175, .034], nopeus: 8, taajuus: 2.9, kavely: .42,
    runko: yhteen(verkota((x, y, z) => Math.min(runko(x, y, z), siivet(x, y, z)), [-.37, .14, -.13], [.24, .46, .13], .0125, vari),
      verkota(kaps(.2, .392, 0, .013, .262, .384, 0, .008, .7), [.18, .365, -.02], [.28, .415, .02], .006, (c, x, y) => c.copy(V.nokka).lerp(V.piste, x > .24 && y < .384 ? .8 : 0)), ...[1, -1].map(m => pallo(.0075, .19, .407, m * .036, '#15110a'))),
    sisa: siipi([[0, .07, -.115], [.1, .085, -.105], [.2, .095, -.085], [.29, .09, -.075]], (c, u, t) => c.copy(h).lerp(w, silea(.72, .9, t))),
    ulko: siipi([[0, .09, -.075], [.12, .06, -.085], [.24, .0, -.09], [.33, -.06, -.1], [.38, -.115, -.125]], (c, u, t) => c.copy(h).lerp(w, silea(.72, .9, t) * .8).lerp(V.musta, silea(.62, .74, u))),
    jalka: yhteen(verkota(kaps(0, 0, 0, .0085, 0, -.165, 0, .0065), [-.02, -.185, -.02], [.02, .02, .02], .0055, c => c.copy(V.iho)), verkota(kaps(-.005, -.17, 0, .006, .052, -.171, 0, .013), [-.02, -.19, -.02], [.075, -.15, .02], .006, c => c.copy(V.iho))),
  };
}
function naakka() { // pituus noin 33 cm
  const runko = yhd(.03, kaps(-.07, .15, 0, .04, .035, .162, 0, .05, .88), kaps(.035, .168, 0, .046, .085, .212, 0, .034), kaps(.085, .215, 0, .034, .1, .232, 0, .0325, .94), kaps(-.08, .152, 0, .032, -.18, .14, 0, .014, .8));
  const siivet = yhd(.02, ...pari(.03, .18, .03, .027, -.1, .165, .028, .017, .5), ...pari(-.1, .165, .026, .015, -.19, .15, .01, .006, .6));
  const kiilto = (c, k) => c.copy(V.naakka).lerp(V.naakka2, k);
  return {
    kork: .27, hartia: [.03, .185, .028], ranne: [0, .142], jalkaPaikka: [-.005, .115, .02], nopeus: 9, taajuus: 5.2, kavely: .5,
    runko: yhteen(verkota((x, y, z) => Math.min(runko(x, y, z), siivet(x, y, z)), [-.21, .09, -.08], [.15, .28, .08], .0082, (c, x, y, z, ny) => { kiilto(c, silea(.2, .9, ny) * .7); c.lerp(V.niska, silea(.085, .06, x) * silea(.045, .06, x) * silea(.19, .205, y) + silea(.098, .082, x) * silea(.2, .215, y) * .85); }),
      verkota(kaps(.125, .23, 0, .0105, .162, .222, 0, .004, .8), [.11, .205, -.016], [.175, .245, .016], .0042, c => c.copy(V.musta)), ...[1, -1].map(m => pallo(.0055, .114, .24, m * .0275, '#d9dcd6'))),
    sisa: siipi([[0, .035, -.075], [.05, .045, -.075], [.1, .05, -.07], [.147, .045, -.065]], (c, u, t) => kiilto(c, .4 * (1 - t))),
    ulko: siipi([[0, .045, -.065], [.06, .035, -.07], [.12, .012, -.07], [.17, -.02, -.068], [.195, -.045, -.062]], (c, u, t) => kiilto(c, .3 * (1 - t))),
    jalka: yhteen(verkota(kaps(0, 0, 0, .0065, 0, -.108, 0, .0042), [-.014, -.122, -.014], [.014, .014, .014], .0038, c => c.copy(V.musta)), verkota(kaps(-.012, -.111, 0, .0035, .03, -.111, 0, .0045), [-.022, -.122, -.012], [.042, -.1, .012], .0036, c => c.copy(V.musta))),
  };
}

// pehmeä varjo jalkojen alla: auringon varjokartta on näin pienelle liian karkea
const varjotaso = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
let varjo = null;
export function maavarjo(pituus, leveys, y = .015) {
  if (!varjo) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(.45, 'rgba(0,0,0,.36)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    varjo = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
  }
  const m = new THREE.Mesh(varjotaso, varjo); m.scale.set(pituus, 1, leveys); m.position.y = y; m.renderOrder = 1; return m;
}

// linnun vartalo alemmas ja jalat lyhyemmiksi: d metriä
const matalaksi = (f, d) => () => { const M = f(), k = (M.jalkaPaikka[1] - d) / M.jalkaPaikka[1]; M.runko.translate(0, -d, 0); M.jalka.scale(1, k, 1); M.hartia[1] -= d; M.jalkaPaikka[1] -= d; M.kork -= d; return M; };
const TEE = { kettu, rusakko, rotta, lokki: matalaksi(lokki, .065), naakka: matalaksi(naakka, .035) }, valmiit = {};
export const elainmalli = laji => valmiit[laji] ??= TEE[laji]();
