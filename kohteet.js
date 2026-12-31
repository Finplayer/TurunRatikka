// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Turun tunnistettavat paikat: tuomiokirkon torni, Kauppatorin kojut, sataman laiva ja Aurajoen veneet.
// Kaupunkimalli antaa talojen muodon; nämä osat on mitattu valokuvista tai ne ovat yleisiä malleja ilman merkkejä.
import * as THREE from 'three';
import { arpa, Kasa, PINTA } from './aineet.js';
import { valaise } from './valot.js';
import { MERKKITALOT } from './merkkitalot/luettelo.js';

const K = (x, y, z) => [x, z, -y];                 // kartan itä, pohjoinen, korkeus -> pelin akselit
const TIILI = '#7a5648', MUSTA = '#1d2022', KUPARI = '#7fa593';

// ---------------------------------------------------------------- tuomiokirkko
const PM = 32;                                      // kuvapisteitä metrille tornin seinässä
function tornikuva(w, h, sivu) {                    // sivu 0 = länsi (pääovi), muut = kylki
  const c = document.createElement('canvas'); c.width = Math.round(w * PM); c.height = Math.round(h * PM);
  const g = c.getContext('2d'), r = arpa(11 + sivu), sek = (a, b) => a + (b - a) * r(), W = c.width, H = c.height;
  const X = x => W / 2 + x * PM, Y = z => H - z * PM;   // x tornin keskeltä, z maasta
  const vali = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  g.fillStyle = '#6b5a4e'; g.fillRect(0, 0, W, H);
  // tiilet; alaosassa ja kylkien keskiosassa harmaata luonnonkiveä
  const raja = sivu ? 31 : 18.4, vaihtuu = (x, z) => vali(-1.6, 1.6, z - raja + 1.6 * Math.sin(x * .9 + sivu) + sek(-1.6, 1.6));
  for (let z = 0, n = 0; z < h; z += .115, n++) for (let x = -w / 2 - (n % 2) * .15; x < w / 2; x += .3) if (vaihtuu(x, z) > .5) {
    const v = sek(.78, 1.16), s = r(); g.fillStyle = `rgb(${(122 + 14 * s) * v | 0},${(74 + 12 * s) * v | 0},${(60 + 12 * s) * v | 0})`; g.fillRect(X(x), Y(z + .115), .275 * PM, .09 * PM);
  }
  for (let i = 0; i < w * raja * 9; i++) {
    const x = sek(-w / 2, w / 2), z = sek(0, raja + 2); if (vaihtuu(x, z) > .5) continue;
    const v = sek(.62, 1.12), s = r(), kelta = sivu ? 1 : .55; g.fillStyle = `rgb(${(126 + 16 * kelta * s) * v | 0},${(114 + 10 * kelta * s) * v | 0},${(98 - 6 * kelta * s) * v | 0})`;
    g.beginPath(); g.ellipse(X(x), Y(z), sek(.12, .34) * PM, sek(.09, .2) * PM, sek(-.4, .4), 0, 6.3); g.fill();
  }
  const valkea = '#cfc8b8', pimea = '#17191b';
  const kaari = (x, z0, z1, l, vari, suippo = false) => { // holvattu aukko
    g.fillStyle = vari; g.beginPath(); g.moveTo(X(x - l / 2), Y(z0)); g.lineTo(X(x - l / 2), Y(z1 - l / 2));
    if (suippo) { g.quadraticCurveTo(X(x - l / 2), Y(z1 - l * .1), X(x), Y(z1 + l * .25)); g.quadraticCurveTo(X(x + l / 2), Y(z1 - l * .1), X(x + l / 2), Y(z1 - l / 2)); }
    else g.arc(X(x), Y(z1 - l / 2), l / 2 * PM, Math.PI, 0);
    g.lineTo(X(x + l / 2), Y(z0)); g.fill();
  };
  const nauha = (a, b, z, p, vari = valkea) => { g.fillStyle = vari; g.fillRect(X(a), Y(z + p / 2), (b - a) * PM, p * PM); };
  const piste = (x, z, s = .38) => { g.fillStyle = valkea; g.beginPath(); g.arc(X(x), Y(z), s * PM, 0, 6.3); g.fill(); };
  if (!sivu) {
    kaari(0, 0, 5, 3.9, '#a79f90', true); kaari(0, 0, 4.4, 2.5, '#7d766b', true); kaari(0, 0, 4, 1.9, '#2a1b17', true);
    for (const x of [-1.42, 1.42]) { kaari(x, 6.8, 12.2, 2.65, valkea); kaari(x + .1 * Math.sign(-x), 7.2, 11.2, 1.0, pimea); }
    for (const x of [-4.4, 0, 4.3]) { kaari(x, 20.8, 24.4, 1.15, valkea); kaari(x, 20.8, 23.6, .72, pimea); }
    kaari(-.3, 25.2, 27.4, 2.0, valkea); kaari(-.3, 25.2, 27.0, .95, pimea);
    nauha(-1.5, 1.5, 30.2, 2.5); kaari(0, 31.5, 34, 1.75, pimea);
    for (const [x, a, b, l, auki] of [[-6.2, 29, 31.2, 1.5, 0], [-4.6, 27.2, 31.4, 1.25, 1], [3.6, 28.2, 32.4, 1.25, 1], [6.1, 30.4, 32.6, 1.6, 0], [-2.4, 30.8, 31.6, .6, 0], [1.9, 30.6, 31.5, .6, 0]]) { kaari(x, a, b, l, valkea); if (auki) kaari(x, a, a + 1.9, .7, pimea); }
    for (const x of [-6.1, -2.4, 1.5]) piste(x, 33.8, .5);
    for (const x of [-4.2, 4.2]) kaari(x, 32.6, 34.6, .85, pimea);
  } else {
    for (const x of [-5.2, -2.6, 0, 2.6, 5.2]) { kaari(x, 24.2, 27, 1.3, valkea); if (Math.abs(x) < 3 && x) kaari(x, 24.3, 26.4, .75, pimea); }
    for (const x of [-4.6, 0, 4.6]) { kaari(x, 28.4, 31, 1.2, valkea); kaari(x, 28.4, 30.4, .8, pimea); }
    nauha(-w / 2 + .3, w / 2 - .3, 31.7, .4); for (const x of [-5.4, -3.2, 3.2, 5.4]) kaari(x, 32.2, 34.6, .9, x % 1 > .3 ? pimea : valkea);
  }
  nauha(-w / 2, w / 2, 35.5, .36); nauha(-2.7, 2.7, 37.7, .32); for (let i = 0; i < 6; i++) piste(-2.3 + i * .92, 36.6);
  for (const x of [-w / 2 + 1, w / 2 - 1]) { kaari(x, 36.4, 38.6, .7, valkea); kaari(x, 39, 41.2, .7, valkea); }
  // kellotaulu
  g.fillStyle = '#a8893f'; g.fillRect(X(-2.45), Y(45.6), 4.9 * PM, 4.9 * PM); g.fillStyle = '#17181a'; g.fillRect(X(-2.3), Y(45.45), 4.6 * PM, 4.6 * PM);
  g.strokeStyle = g.fillStyle = '#c6a352'; g.lineWidth = 3;
  for (const s of [2.2, 1.45]) { g.beginPath(); g.arc(X(0), Y(43.15), s * PM, 0, 6.3); g.stroke(); }
  g.save(); g.translate(X(0), Y(43.15));
  for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); const n = [2, 3, 3, 2, 2, 3, 4, 3, 2, 3, 3, 3][i]; for (let k = 0; k < n; k++) g.fillRect((k - (n - 1) / 2) * 5 - 1.5, -2.12 * PM, 3, .6 * PM); }
  g.rotate(17 / 60 * 6.283); g.fillRect(-3, -1.9 * PM, 6, 2.3 * PM); g.rotate(-17 / 60 * 6.283 + 10.28 / 12 * 6.283); g.fillRect(-4, -1.25 * PM, 8, 1.6 * PM); g.restore();
  // valkoinen räystäslista ja tiilireunus
  g.fillStyle = '#57483f'; g.fillRect(0, Y(48.6), W, 2 * PM); g.fillStyle = valkea; g.fillRect(0, Y(48.5), W, .55 * PM); g.fillRect(0, Y(47), W, .26 * PM);
  for (let x = -w / 2; x < w / 2; x += .92) { g.fillRect(X(x), Y(47.95), .5 * PM, 1.0 * PM); }
  g.fillStyle = 'rgba(40,24,18,.45)'; for (let x = -w / 2 + .3; x < w / 2; x += .75) g.fillRect(X(x), Y(50.2), .4 * PM, 1.1 * PM);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function tuomiokirkko(ryhma, aineet) {
  // tornin nurkat kaupunkimallista: luode, lounas, kaakko, koillinen
  const N = [[662.75, 234.65], [661.35, 218.7], [675.35, 217.6], [676.5, 233.65]], z0 = 13.4, z1 = 64.5, U = .1;
  const kx = N.reduce((s, q) => s + q[0], 0) / 4, ky = N.reduce((s, q) => s + q[1], 0) / 4;
  const ulos = N.map(([x, y]) => [x + Math.sign(x - kx) * U, y + Math.sign(y - ky) * U]);
  [[0, 1, 0], [1, 2, 1], [2, 3, 2], [3, 0, 3]].forEach(([a, b, sivu]) => {
    const A = ulos[a], B = ulos[b], w = Math.hypot(B[0] - A[0], B[1] - A[1]), g = new THREE.BufferGeometry(), nx = (B[1] - A[1]) / w, ny = -(B[0] - A[0]) / w;
    g.setAttribute('position', new THREE.Float32BufferAttribute([...K(...A, z0), ...K(...B, z0), ...K(...B, z1), ...K(...A, z1)], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => K(nx, ny, 0)), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const t = tornikuva(w, z1 - z0, sivu), m = new THREE.Mesh(g, valaise(new THREE.MeshStandardMaterial({ map: t, roughness: .93, envMapIntensity: .8, side: THREE.DoubleSide })));
    m.material.userData.oma = [t]; m.castShadow = m.receiveShadow = true; ryhma.add(m);
  });
  const k = new Kasa(), kulma = Math.atan2(N[2][1] - N[1][1], N[2][0] - N[1][0]), co = Math.cos(kulma), si = Math.sin(kulma);
  const P = (u, v, z) => K(kx + u * co - v * si, ky + u * si + v * co, z);
  // viistokulmainen neliö: puoli leveys ja viisteen osuus
  const keha = (s, v = .57) => [[1, -v], [1, v], [v, 1], [-v, 1], [-1, v], [-1, -v], [-v, -1], [v, -1]].map(([a, b]) => [a * s, b * s]);
  const kerros = (s0, a, s1, b, vari, laji, v0, v1) => { const p = keha(s0, v0), q = keha(s1, v1 ?? v0); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; k.nelio(P(...p[i], a), P(...p[j], a), P(...q[j], b), P(...q[i], b), vari, laji); } };
  // valkoinen lista ulkonee seinästä, tiilireunuksen kupariräystäs ja tasanne lyhdyn juuressa
  const seina = (s, z, h, vari) => { const [L, W] = [Math.hypot(N[2][0] - N[1][0], N[2][1] - N[1][1]) / 2 + s, Math.hypot(N[1][0] - N[0][0], N[1][1] - N[0][1]) / 2 + s]; k.laatikko(P(0, 0, z), P(L, 0, 0).map((q, i) => q - P(0, 0, 0)[i]), [0, h, 0], P(0, -W, 0).map((q, i) => q - P(0, 0, 0)[i]), vari); };
  seina(.42, 61.75, .22, '#cfc8b8'); seina(.3, z1 + .05, .1, '#5f7a6c');
  kerros(6.9, z1 + .1, 6.35, 65.5, KUPARI, PINTA.silea, .57); 
  kerros(6.2, 65.3, 6.2, 80.2, MUSTA, PINTA.lauta, .57); kerros(6.42, 79.3, 6.42, 80.3, '#25292b', PINTA.lauta, .57); kerros(6.4, 65.3, 6.4, 66.4, '#25292b', PINTA.lauta, .57);
  kerros(6.42, 80.3, 7.25, 80.7, '#25292b', PINTA.silea, .57); kerros(7.25, 80.7, 5.1, 84.2, KUPARI, PINTA.silea, .57); kerros(5.1, 84.2, 1.75, 100.2, KUPARI, PINTA.silea, .57); kerros(2.05, 100, 1.9, 100.5, '#3d4a44', PINTA.silea, .57); kerros(1.9, 100.5, .25, 102.2, KUPARI, PINTA.silea, .57);
  // umpikaaret ja pieni luukku joka julkisivulla
  for (const [e, l, s] of [[0, 1, 6.2], [Math.PI / 2, 1, 6.2], [Math.PI, 1, 6.2], [-Math.PI / 2, 1, 6.2], [Math.PI / 4, .62, 6.9], [Math.PI * .75, .62, 6.9], [-Math.PI / 4, .62, 6.9], [-Math.PI * .75, .62, 6.9]]) {
    const c = Math.cos(e), n = Math.sin(e), d = l === 1 ? 6.2 : 6.2 * (1 + .57) / Math.SQRT2, Q = (t, z, o) => P(c * (d + o) - n * t, n * (d + o) + c * t, z), b = 2 * l, viiva = [[-b, 67.2], [-b, 74.6]];
    for (let i = 0; i <= 5; i++) viiva.push([-b + b * Math.sin(i / 5 * 1.571), 74.6 + 2.9 * (1 - Math.cos(i / 5 * 1.571)) * .35 + 1.9 * i / 5]);
    const puoli = viiva.slice(2), koko = [...viiva, ...puoli.slice(0, -1).reverse().map(([t, z]) => [-t, z]), [b, 67.2]];
    for (let i = 1; i < koko.length; i++) k.putki(Q(...koko[i - 1], .05), Q(...koko[i], .05), .13, .13, '#33383b', 0, 4);
    for (const t of l === 1 ? [-.7, .7] : [0]) k.putki(Q(t, 67.2, .03), Q(t, 75.6, .03), .07, .07, '#2c3133', 0, 4);
    if (l === 1) { const w = (t, z, o) => { const s2 = 5.1 + (1.75 - 5.1) * (z - 84.2) / 16 + o; return P(c * s2 - n * t, n * s2 + c * t, z); }; k.nelio(w(-.62, 85.3, .5), w(.62, 85.3, .5), w(.62, 87.6, .55), w(-.62, 87.6, .55), '#101214'); k.nelio(w(-.62, 85.3, -.4), w(-.62, 85.3, .5), w(-.62, 87.6, .55), w(-.62, 87.6, -.4), KUPARI); k.nelio(w(.62, 85.3, .5), w(.62, 85.3, -.4), w(.62, 87.6, -.4), w(.62, 87.6, .55), KUPARI); k.nelio(w(-.8, 87.5, .7), w(0, 88.6, .6), w(0, 88.9, -.6), w(-.8, 87.6, -.4), KUPARI); k.nelio(w(0, 88.6, .6), w(.8, 87.5, .7), w(.8, 87.6, -.4), w(0, 88.9, -.6), KUPARI); k.nelio(w(-.62, 87.6, .55), w(.62, 87.6, .55), w(0, 88.6, .6), w(0, 88.6, .6), KUPARI); }
  }
  k.putki(P(0, 0, 101.8), P(0, 0, 108), .12, .1, '#3f5148', 0, 6);
  for (let i = 0; i < 5; i++) { const a = -1.571 + i * .628, b = a + .628, R = 1.0; k.putki(P(0, 0, 103.2 + Math.sin(a) * R), P(0, 0, 103.2 + Math.sin(b) * R), Math.max(.02, Math.cos(a) * R), Math.max(.02, Math.cos(b) * R), KUPARI, 0, 10); }
  k.putki(P(0, -1.05, 106.7), P(0, 1.05, 106.7), .11, .11, '#3f5148', 0, 6, true);
  ryhma.add(k.verkko(aineet.rakenne));
}

// ---------------------------------------------------------------- Kauppatori
function tori(ryhma, aineet, rata, korkeus) {
  const k = new Kasa(), r = arpa(77), sek = (a, b) => a + (b - a) * r(), valitse = a => a[r() * a.length | 0];
  const kulma = .62, c = Math.cos(kulma), s = Math.sin(kulma), O = [80, 144];   // rivit torin suuntaan
  const katokset = [['#e9e6dc', '#3f7f5a'], ['#e9e6dc', '#2f6f86'], ['#e8c93a', '#e8c93a'], ['#e9e6dc', '#b8503f'], ['#e9e6dc', '#e9e6dc'], ['#e08a35', '#efe9da']];
  const tuotteet = ['#c0392b', '#e39b2d', '#7ba23f', '#d9c14a', '#8e3b52', '#e06a3a', '#5a8f3c', '#f1ead2'];
  function paikka(u, v) { const x = O[0] + u * c - v * s, y = O[1] + u * s + v * c, h = korkeus(x, y); return (a, b, z) => K(x + a * c - b * s, y + a * s + b * c, h + z); }
  const osa = (P, o, x, y, z, vari, laji = 0) => { const q = P(...o), n = P(0, 0, 0), v = (a, b, e) => P(a, b, e).map((w, i) => w - n[i]); k.laatikko(q, v(x, 0, 0), v(0, 0, z), v(0, -y, 0), vari, laji); };
  function koju(u, v, l = 3) {
    const P = paikka(u, v), [a, b] = valitse(katokset), w = 1.25, h = 2.25, H = 2.95, L = l / 2;
    for (const x of [-L, L]) for (const y of [-w, w]) k.putki(P(x, y, 0), P(x, y, h), .025, .025, '#d8d8d4', 0, 5);
    for (let i = 0; i < 6; i++) { // raidallinen harjakatto
      const x0 = -L - .1 + i * (l + .2) / 6, x1 = x0 + (l + .2) / 6, vari = i % 2 ? b : a;
      for (const m of [-1, 1]) {
        const e = [P(x0, m * (w + .25), h), P(x1, m * (w + .25), h), P(x1, 0, H), P(x0, 0, H)], n = m < 0 ? e : [e[1], e[0], e[3], e[2]]; k.nelio(...n, vari); k.nelio(n[1], n[0], n[3], n[2], '#8f8c84');
        const f = [P(x0, m * (w + .25), h - .22), P(x1, m * (w + .25), h - .22), P(x1, m * (w + .25), h), P(x0, m * (w + .25), h)]; k.nelio(...(m < 0 ? f : [f[1], f[0], f[3], f[2]]), vari);
      }
    }
    for (const m of [-1, 1]) { const x = m * (L + .08), t = [P(x, -w - .25, h), P(x, w + .25, h), P(x, 0, H), P(x, 0, H)]; k.nelio(...t, a); k.nelio(t[1], t[0], t[2], t[2], a); }
    osa(P, [0, -.75, .42], L - .1, .42, .42, valitse(['#d8d2c4', '#6f8f7a', '#c9b48a', '#e9e6dc']));
    for (let x = -L + .35; x < L - .2; x += .48) osa(P, [x, -.78, .9], .2, .34, .07, valitse(tuotteet));
    if (r() < .6) osa(P, [sek(-.6, .6), .7, .4], .5, .35, .4, '#8a6b48', PINTA.puu);
  }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) if (r() > .12) { const u = -29 + i * 5.6 + (j % 2) * 1.4, v = -20 + j * 9.5; koju(u, v, sek(2.8, 4)); }
  for (const [u, v] of [[-26, 24], [-14, 26], [22, 25], [36, 6]]) { // keltaiset telttakatokset ja pöydät
    const P = paikka(u, v), L = 1.75, h = 2.2;
    for (const [a, b] of [[-L, -L], [L, -L], [L, L], [-L, L]]) k.putki(P(a, b, 0), P(a, b, h), .03, .03, '#c9c9c4', 0, 5);
    const n = [[-L, -L], [L, -L], [L, L], [-L, L]];
    for (let i = 0; i < 4; i++) { const A = n[i], B = n[(i + 1) % 4], e = [P(...A, h), P(...B, h), P(0, 0, 3.5), P(0, 0, 3.5)]; k.nelio(...e, '#e9c81e'); k.nelio(e[1], e[0], e[2], e[2], '#9a8a3a'); const f = [P(...A, h - .3), P(...B, h - .3), P(...B, h), P(...A, h)]; k.nelio(...f, '#e9c81e'); k.nelio(f[1], f[0], f[3], f[2], '#9a8a3a'); }
    for (const x of [-.8, .8]) { k.putki(P(x, 0, 0), P(x, 0, .74), .03, .03, '#444a4c', 0, 5); osa(P, [x, 0, .75], .38, .38, .015, '#d9d4c8'); for (const y of [-.62, .62]) { osa(P, [x, y, .45], .2, .2, .02, '#6b4a34', PINTA.puu); osa(P, [x, y + Math.sign(y) * .19, .68], .2, .015, .22, '#6b4a34', PINTA.puu); for (const q of [-.16, .16]) k.putki(P(x + q, y, 0), P(x + q, y, .45), .015, .015, '#444a4c', 0, 4); } }
  }
  for (const [u, v] of [[-34, -26], [34, -24], [30, 32], [-32, 32], [2, 32]]) { // penkit ja istutusastiat
    const P = paikka(u, v); osa(P, [0, 0, .25], .8, .8, .28, '#6f6a62', PINTA.graniitti); for (let i = 0; i < 9; i++) osa(P, [sek(-.6, .6), sek(-.6, .6), .62], .1, .1, .1, valitse(['#c43b5a', '#e6c12f', '#4d7f35', '#4d7f35', '#e9e4da']));
    osa(P, [2.4, 0, .44], .9, .22, .03, '#8a6b48', PINTA.puu); for (const q of [1.7, 3.1]) osa(P, [q, 0, .21], .04, .2, .21, '#3a4043');
  }
  ryhma.add(k.verkko(aineet.rakenne));
}

// ---------------------------------------------------------------- laiva ja veneet
function runko(k, P, L, B, z0, z1, vari, terava = 2.2, askelia = 26, pera = .82) { // kylki kyljen perään: keula +x
  const puoli = (t, h) => { const e = Math.max(0, (t - .62) / .38), a = Math.max(0, (.12 - t) / .12); return B / 2 * (1 - Math.pow(e, terava - .7 * h)) * (1 - (1 - pera) * a * a); };
  const rivit = [0, .35, .7, 1], piste = (t, h, m) => { const nousu = h * Math.max(0, t - .7) * 3; return P((t - .5) * L + (h - .5) * Math.max(0, t - .8) * L * .16, m * puoli(t, h) * (.86 + .14 * h), z0 + (z1 - z0) * h * (1 + .12 * nousu)); };
  for (const m of [-1, 1]) for (let i = 0; i < askelia; i++) for (let j = 0; j < 3; j++) {
    const a = piste(i / askelia, rivit[j], m), b = piste((i + 1) / askelia, rivit[j], m), c = piste((i + 1) / askelia, rivit[j + 1], m), d = piste(i / askelia, rivit[j + 1], m);
    if (m < 0) k.nelio(a, b, c, d, Array.isArray(vari) ? vari[j] : vari); else k.nelio(b, a, d, c, Array.isArray(vari) ? vari[j] : vari);
  }
  for (let j = 0; j < 3; j++) k.nelio(piste(0, rivit[j], 1), piste(0, rivit[j], -1), piste(0, rivit[j + 1], -1), piste(0, rivit[j + 1], 1), Array.isArray(vari) ? vari[j] : vari);
  for (let i = 0; i < askelia; i++) k.nelio(piste(i / askelia, 1, -1), piste((i + 1) / askelia, 1, -1), piste((i + 1) / askelia, 1, 1), piste(i / askelia, 1, 1), '#8f9a92');
}

function laiva(ryhma, aineet, vesi) {
  const k = new Kasa(), kulma = -.03, c = Math.cos(kulma), s = Math.sin(kulma), P = (a, b, z) => K(-2262 + a * c - b * s, -1943 + a * s + b * c, vesi + z), n0 = P(0, 0, 0);
  const v = (a, b, z) => P(a, b, z).map((q, i) => q - n0[i]), osa = (x0, x1, b, z0, z1, vari) => k.laatikko(P((x0 + x1) / 2, 0, (z0 + z1) / 2), v((x1 - x0) / 2, 0, 0), [0, (z1 - z0) / 2, 0], v(0, -b / 2, 0), vari);
  runko(k, P, 178, 27, -1.2, 13.5, ['#2f4c63', '#e9ebe9', '#e9ebe9']);
  const kerrokset = [[-84, 62, 26.4], [-84, 60, 26.4], [-80, 57, 26.2], [-76, 54, 26], [-70, 50, 25.6], [-40, 46, 24.6]];
  kerrokset.forEach(([a, b, l], i) => {
    const z = 13.5 + i * 2.85; osa(a, b, l, z, z + 2.85, i % 5 === 4 ? '#dfe3e2' : '#eceeec'); osa(a - .3, b + .5, l + .5, z + 2.72, z + 2.86, '#d4d9d8');
    for (const m of [-1, 1]) for (let x = a + 2; x < b - 2; x += i === 1 || i === 4 ? 3.1 : 2.3) { // ikkunat kerroksittain
      const w = i === 1 || i === 4 ? 1.25 : .55, y = m * (l / 2 + .03), q = [P(x - w, y, z + .95), P(x + w, y, z + .95), P(x + w, y, z + 1.95), P(x - w, y, z + 1.95)]; k.nelio(...(m < 0 ? q : [q[1], q[0], q[3], q[2]]), '#27333b');
    }
    for (let y = -l / 2 + 2; y < l / 2 - 1; y += 2.4) k.nelio(P(b + .04, y - .8, z + .95), P(b + .04, y + .8, z + .95), P(b + .04, y + .8, z + 2), P(b + .04, y - .8, z + 2), '#27333b');
  });
  const h = 13.5 + 6 * 2.85; osa(34, 44, 29.5, h - 2.85, h, '#eceeec'); osa(33, 44.4, 29.7, h - 1.95, h - .85, '#1c262d'); osa(-34, 32, 20, h, h + 2.4, '#e4e8e7');
  for (const y of [-4.5, 4.5]) { const o = P(-46, y, h - 2.8); k.laatikko(o.map((q, i) => q + [0, 5.5, 0][i]), v(5, 0, 0), [0, 5.6, 0], v(0, -2.6, 0), '#2f4c63'); k.laatikko(o.map((q, i) => q + [0, 8, 0][i]), v(5.05, 0, 0), [0, 1, 0], v(0, -2.65, 0), '#eceeec'); k.laatikko(o.map((q, i) => q + [0, 11.6, 0][i]), v(4.2, 0, 0), [0, .6, 0], v(0, -2.1, 0), '#22282c'); }
  k.putki(P(24, 0, h + 2), P(22, 0, h + 13), .45, .22, '#dfe3e2', 0, 6); osa(20.5, 25, 7, h + 8, h + 8.3, '#dfe3e2');
  for (const m of [-1, 1]) for (let x = -60; x < 34; x += 15) { k.laatikko(P(x, m * 13.9, 19.6), v(4, 0, 0), [0, 1.15, 0], v(0, -1.2, 0), '#d9702f'); k.laatikko(P(x, m * 13.9, 20.9), v(3.6, 0, 0), [0, .3, 0], v(0, -1.1, 0), '#eceeec'); }
  ryhma.add(k.verkko(aineet.rakenne));
}

function vene(k, x, y, kulma, vesi, r, L = 7.5) {
  const c = Math.cos(kulma), s = Math.sin(kulma), P = (a, b, z) => K(x + a * c - b * s, y + a * s + b * c, vesi + z), n0 = P(0, 0, 0), v = (a, b) => P(a, b, 0).map((q, i) => q - n0[i]);
  const vari = ['#e6e8e6', '#e6e8e6', '#dcd6c6', '#2f4a63', '#7a4a32'][r() * 5 | 0], B = L * .34;
  runko(k, P, L, B, -.25, L * .13, vari, 2, 12, .9);
  k.laatikko(P(L * .02, 0, L * .13 + L * .055), v(L * .2, 0), [0, L * .07, 0], v(0, -B * .34), '#eef0ee'); k.laatikko(P(L * .03, 0, L * .13 + L * .075), v(L * .205, 0), [0, L * .028, 0], v(0, -B * .35), '#28343c');
  if (r() < .35) { k.putki(P(L * .1, 0, .5), P(L * .1, 0, L * 1.25), .05, .035, '#e2e4e2', 0, 5); k.putki(P(L * .1, 0, L * .26), P(-L * .34, 0, L * .27), .07, .07, '#3f6a86', 0, 6); }
}

// veneet Aurajoen rantamuurien vieressä (paikat arvioita, muurin suuntaan)
export const VENEET = [[463.4, 149.2, -2.05], [447.2, 117.0, -2.05], [442.8, 108.1, -2.03], [438.3, 99.1, -2.05], [428.6, 80.5, -2.05], [412.6, 48.3, -2.05], [397.0, 16.0, -2.0], [426.4, 7.2, 1.15], [430.2, 16.5, 1.15], [437.0, 36.3, 1.12], [452.1, 66.7, 1.12], [457.7, 77.5, 1.1], [466.9, 96.3, 1.09], [478.0, 115.3, 1.09], [487.6, 135.0, 1.09]];

export function teeKohteet(d, rata, aineet) {
  const nimi = (x, y) => `${Math.floor(x / d.ruudun_koko)}_${Math.floor(y / d.ruudun_koko)}`, paikat = {
    [nimi(669, 226)]: (ryhma) => tuomiokirkko(ryhma, aineet),
    [nimi(80, 144)]: (ryhma, korkeus) => {
      tori(ryhma, aineet, rata, korkeus);
      const k = new Kasa(), r = arpa(5); for (const [x, y, a] of VENEET) vene(k, x, y, a + (r() < .5 ? Math.PI : 0), d.vesi, r, 5.5 + 3.5 * r()); ryhma.add(k.verkko(aineet.rakenne));
    },
    [nimi(-2262, -1943)]: (ryhma) => laiva(ryhma, aineet, d.vesi),
  };
  return { lisaa(ruutu, ryhma, korkeus) { paikat[ruutu]?.(ryhma, korkeus); return Promise.all(MERKKITALOT.filter(t => nimi(...t.keski) === ruutu).map(t => t.rakenna(ryhma, aineet, korkeus))); } };
}
