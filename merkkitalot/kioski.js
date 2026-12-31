// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Grillikioski Tuomiokirkkosillan ja Vanhan Suurtorin kulmassa (Uudenmaankatu 2a).
// Paikka ja pohja: Turun kaupunkitietomalli, kohde 133621176, CC BY 4.0. Muoto ja värit on katsottu käyttäjän katukuvista (heinäkuu 2026);
// kuvia ei ole pelissä, kylttien tekstit ja kuviot on piirretty itse ilman yrityksen nimeä.
import * as THREE from 'three';
import { Kasa, PINTA } from '../aineet.js';
import { valaise } from '../valot.js';

export const id = '133621176', keski = [571.4, 160.6];
const A = [568.24, 159.19], C = .812, S = -.583;   // kadunpuolen vasen kulma ja seinän suunta
const L = 3.62, SYV = 5.7, LOVI = 1.68, ULOKE = .78, RAYSTAS = 2.57;
const KELTA = '#d8c47e', RUSKEA = '#5f3a30', SOKKELI = '#7a4437', KATTO = '#6e9381', KERMA = '#ebe6d4', TUMMA = '#262b2d', HARMAA = '#4a5052', MINTTU = '#7dbfa9';

function kyltti(w, h, piirra) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; piirra(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const kirjain = (x, koko) => { x.font = `700 ${koko}px "Trebuchet MS", system-ui, sans-serif`; x.textBaseline = 'middle'; };

// Tiskin yläpuoli: otsikot, ruokalista, luukku ja ruokakuvat (oma piirros)
const etulista = () => kyltti(1024, 300, (x, w, h) => {
  x.fillStyle = '#2b2422'; x.fillRect(0, 0, w, h); x.fillStyle = '#efe9da'; kirjain(x, 34); x.textAlign = 'center';
  for (const [t, u] of [['BURGER', 150], ['GRILLI', 520], ['KEBAB', 880]]) x.fillText(t, u, 28);
  const ruutu = (a, b) => { x.fillStyle = '#e8e5da'; x.fillRect(a, 54, b - a, 240); x.fillStyle = '#24282a'; x.fillRect(a + 10, 64, b - a - 20, 220); };
  ruutu(16, 410); ruutu(404, 616); ruutu(610, 1008);
  x.fillStyle = '#cfcabb'; for (let s = 0; s < 3; s++) for (let r = 0; r < 12; r++) { const l = 60 + (r * 37 + s * 23) % 34; x.fillRect(38 + s * 122, 78 + r * 14, l, 5); x.fillRect(136 + s * 122, 78 + r * 14, 14, 5); }
  const g = x.createLinearGradient(0, 64, 0, 284); g.addColorStop(0, '#e8c98c'); g.addColorStop(.55, '#8a6a45'); g.addColorStop(1, '#3a2c22'); x.fillStyle = g; x.fillRect(420, 70, 180, 208);
  x.fillStyle = '#d8d9d6'; x.fillRect(440, 190, 140, 40); x.fillStyle = '#54585a'; x.fillRect(450, 200, 120, 22); x.fillRect(420, 120, 180, 8);
  const annos = (u, v, r, pohja, ...palat) => { x.fillStyle = '#e9e6df'; x.beginPath(); x.ellipse(u, v, r * 1.25, r * .82, 0, 0, 7); x.fill(); x.fillStyle = pohja; x.beginPath(); x.ellipse(u, v - 3, r, r * .6, 0, 0, 7); x.fill(); palat.forEach((p, i) => { x.fillStyle = p; for (let k = 0; k < 5; k++) { const a = k * 1.26 + i * .6; x.beginPath(); x.ellipse(u + Math.cos(a) * r * .55, v - 4 + Math.sin(a) * r * .32, r * .24, r * .15, a, 0, 7); x.fill(); } }); };
  annos(690, 128, 46, '#c8862f', '#7b3d1f', '#dba648'); annos(815, 112, 46, '#e3c56a', '#7f9b3f', '#b5472c'); annos(930, 128, 40, '#a65a2a', '#d9b25c', '#6f8f3b'); annos(690, 228, 40, '#d7a24a', '#8b4a25'); annos(815, 226, 44, '#a4552b', '#e0c27a', '#c2452f'); annos(930, 230, 40, '#c99544', '#7a3a20', '#89a24a');
});
const alakyltti = () => kyltti(1024, 190, (x, w, h) => { x.fillStyle = TUMMA; x.fillRect(0, 0, w, h); x.fillStyle = '#e9e6dc'; kirjain(x, 92); x.textAlign = 'center'; x.fillText('GRILLI', w / 2, 78); kirjain(x, 26); x.fillText('burgerit · lihapiirakat · juomat', w / 2, 152); });
const juliste = () => kyltti(256, 512, (x, w, h) => { x.fillStyle = TUMMA; x.fillRect(0, 0, w, h); x.fillStyle = '#efe9da'; kirjain(x, 74); x.textAlign = 'center'; x.fillText('Grilli', w / 2, 80); for (const [v, c, r] of [[300, '#c98b3c', 74], [330, '#6f8f3b', 78], [348, '#7a3a20', 76], [372, '#d9a552', 74]]) { x.fillStyle = c; x.beginPath(); x.ellipse(w / 2, v, r, 34, 0, 0, 7); x.fill(); } });

export function rakenna(ryhma, aineet, korkeus) {
  const k = new Kasa(), maa = Math.max(...[[0, 0], [L, 0], [0, SYV], [L, SYV]].map(([u, v]) => korkeus(A[0] + u * C - v * S, A[1] + u * S + v * C))) + .02;
  // paikallinen kanta: u seinää pitkin oikealle, v sisään päin (kadulta poispäin), h maasta
  const P = (u, v, h) => [A[0] + u * C - v * S, maa + h, -(A[1] + u * S + v * C)];
  const U = q => [C * q, 0, -S * q], Y = q => [0, q, 0], W = q => [S * q, 0, C * q];   // W osoittaa kadulle
  const laatikko = (u0, u1, v0, v1, h0, h1, vari, laji = 0) => k.laatikko(P((u0 + u1) / 2, (v0 + v1) / 2, (h0 + h1) / 2), U((u1 - u0) / 2), Y((h1 - h0) / 2), W((v1 - v0) / 2), vari, laji);
  // seinät: sokkeli, pystylaudat ja ruskeat kulmatolpat; pohjassa kadunpuolella kapeampi osa
  const pohja = [[0, 0], [L, 0], [L, SYV], [-ULOKE, SYV], [-ULOKE, LOVI], [0, LOVI]];
  pohja.forEach(([u, v], i) => {
    const [a, b] = pohja[(i + 1) % 6], l = Math.hypot(a - u, b - v);
    for (const [h0, h1, vari, laji] of [[-.6, .34, SOKKELI, PINTA.lauta], [.34, RAYSTAS, KELTA, PINTA.lauta]])
      k.nelio(P(u, v, h0), P(a, b, h0), P(a, b, h1), P(u, v, h1), vari, laji, [[h0, 0], [h0, l], [h1, l], [h1, 0]]);
    laatikko(u - .06, u + .06, v - .06, v + .06, 0, RAYSTAS, RUSKEA, PINTA.puu);
  });
  laatikko(0, L, -.02, .02, 2.22, RAYSTAS, RUSKEA, PINTA.puu);
  laatikko(-.02, L + .02, -.24, 0, 1.04, 1.1, KERMA);                         // tiski
  k.nelio(P(.05, -.5, 2.16), P(L - .05, -.5, 2.16), P(L - .05, -.02, 2.3), P(.05, -.02, 2.3), RUSKEA); k.nelio(P(L - .05, -.5, 2.155), P(.05, -.5, 2.155), P(.05, -.02, 2.295), P(L - .05, -.02, 2.295), '#8b8172');   // lippa
  laatikko(.05, L - .05, -.52, -.49, 2.13, 2.19, KERMA);
  // terassin puolen ikkuna ja ovi, takaseinän ovi, sivun ilmoitustaulu
  for (const [v0, v1, h0, h1, vari] of [[2.1, 3.5, 1.1, 2.1, '#30373a'], [3.9, 4.8, .1, 2.1, '#8d7a50']]) { laatikko(-ULOKE - .05, -ULOKE, v0 - .07, v1 + .07, h0 - .07, h1 + .07, KERMA); laatikko(-ULOKE - .07, -ULOKE, v0, v1, h0, h1, vari); }
  laatikko(1.2, 2.1, SYV, SYV + .05, .1, 2.1, '#8d7a50', PINTA.lauta); laatikko(L, L + .06, .7, 1.5, 1, 2.1, '#8c9192');
  // peltikatto: loiva aumakatto pitkällä räystäällä, saumat, räystäskouru, piippu ja hormit
  const reuna = [-ULOKE - 1.4, L + 1.2, -1.15, SYV + 1.1], ku = (reuna[0] + reuna[1]) / 2, kv = (reuna[2] + reuna[3]) / 2;
  const kehat = [[1, 0], [.42, .56], [.1, .78]].map(([m, h]) => { const lu = (reuna[1] - reuna[0]) / 2 * m, lv = (reuna[3] - reuna[2]) / 2 * m; return [[ku - lu, kv - lv], [ku + lu, kv - lv], [ku + lu, kv + lv], [ku - lu, kv + lv]].map(([u, v]) => [u, v, RAYSTAS + .08 + h]); });
  const vali = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
    const [a, b, c, d] = [kehat[r][i], kehat[r][(i + 1) % 4], kehat[r + 1][(i + 1) % 4], kehat[r + 1][i]]; k.nelio(P(...a), P(...b), P(...c), P(...d), KATTO);
    const n = 11; for (let s = 0; s <= n; s++) { const p = vali(a, b, s / n), q = vali(d, c, s / n); k.putki(P(p[0], p[1], p[2] + .012), P(q[0], q[1], q[2] + .012), .016, .016, '#84a694', 0, 4); }
  }
  k.nelio(...kehat[2].map(q => P(...q)), KATTO);
  k.nelio(...[...kehat[0]].reverse().map(([u, v]) => P(u, v, RAYSTAS)), '#d9d2bb', PINTA.lauta);
  for (let i = 0; i < 4; i++) { const a = kehat[0][i], b = kehat[0][(i + 1) % 4]; k.nelio(P(a[0], a[1], RAYSTAS), P(b[0], b[1], RAYSTAS), P(...b), P(...a), KERMA); k.putki(P(a[0], a[1], RAYSTAS + .05), P(b[0], b[1], RAYSTAS + .05), .055, .055, KERMA, 0, 7); }
  laatikko(ku - .72, ku - .12, kv - .3, kv + .3, 3.2, 3.68, '#6a8a7b', PINTA.pelti); laatikko(ku - .82, ku - .02, kv - .4, kv + .4, 3.68, 3.74, KATTO);
  k.putki(P(ku + .25, kv, 3.2), P(ku + .25, kv, 4.1), .2, .2, '#8fa39a', PINTA.pelti, 14, true); k.putki(P(ku + 1, kv + .5, 3.1), P(ku + 1, kv + .5, 3.62), .07, .07, '#8fa39a', 0, 8, true); k.putki(P(ku + 1, kv + .5, 3.62), P(ku + 1, kv + .5, 3.68), .13, .1, KATTO, 0, 10, true);
  // terassikatos: tumma viisto kangas ja ohuet tolpat
  const T = [-2.2, -5.2, .3, 4.3], kangas = [[T[1], T[2], 2.12], [T[0], T[2], 2.52], [T[0], T[3], 2.52], [T[1], T[3], 2.12]];
  k.nelio(...kangas.map(q => P(...q)), HARMAA); k.nelio(...[...kangas].reverse().map(([u, v, h]) => P(u, v, h - .03)), '#5a6163');
  k.nelio(P(T[1], T[2], 1.98), P(T[0], T[2], 2.38), P(T[0], T[2], 2.52), P(T[1], T[2], 2.12), HARMAA); k.nelio(P(T[1], T[3], 1.98), P(T[1], T[2], 1.98), P(T[1], T[2], 2.12), P(T[1], T[3], 2.12), HARMAA);
  for (const [u, v, h, vari] of [[T[0], T[2], 2.5, KERMA], [T[0], T[3], 2.5, KERMA], [-3.9, T[2], 2.28, HARMAA], [T[1] + .05, T[2] + .05, 2.1, HARMAA], [T[1] + .05, T[3] - .05, 2.1, HARMAA]]) k.putki(P(u, v, -.3), P(u, v, h), .035, .035, vari, 0, 8);
  // pöydät ja tuolit
  const poyta = (u, v, vari) => { laatikko(u - .38, u + .38, v - .38, v + .38, .7, .73, '#dfe2de'); for (const [a, b] of [[-.3, -.3], [.3, -.3], [.3, .3], [-.3, .3]]) k.putki(P(u + a, v + b, 0), P(u + a, v + b, .7), .015, .015, '#9aa19d', 0, 5); for (const m of [-1, 1]) {
    laatikko(u + m * .72 - .2, u + m * .72 + .2, v - .2, v + .2, .43, .46, vari); laatikko(u + m * .93 - .015, u + m * .93 + .015, v - .2, v + .2, .5, .86, vari);
    for (const [a, b] of [[-.18, -.18], [.18, -.18], [.18, .18], [-.18, .18]]) k.putki(P(u + m * .72 + a, v + b, 0), P(u + m * .72 + a, v + b, .43), .013, .013, vari, 0, 4); } };
  poyta(-3.7, 1.2, MINTTU); poyta(-3.8, 2.9, MINTTU); poyta(3.2, -1.15, '#2e3335');
  // roskikset, kivikaide, ruukku ja opastolppa
  for (const u of [-1.55, -.85]) { laatikko(u - .27, u + .27, -.75, -.2, .1, 1, '#4c7353'); laatikko(u - .3, u + .3, -.8, -.16, 1, 1.07, '#587f5e'); for (const m of [-.2, .2]) k.putki(P(u + m - .03, -.25, .1), P(u + m + .03, -.25, .1), .1, .1, '#1f2324', 0, 10, true); }
  laatikko(5, 5.45, -.4, 2.6, -.2, .62, '#9b978d', PINTA.betoni);
  k.putki(P(-5.9, 1.6, 0), P(-5.9, 1.6, .75), .32, .48, '#8f8d86', PINTA.betoni, 14, true); for (const [a, b, h, r] of [[0, 0, .95, .42], [-.25, .12, .85, .3], [.24, -.1, .88, .3]]) k.putki(P(-5.9 + a, 1.6 + b, h - r * .7), P(-5.9 + a, 1.6 + b, h + r * .6), r, r * .45, '#4e7038', PINTA.nurmi, 9, true);
  laatikko(-6.7, -6.15, -1.1, -.95, -.2, .14, '#a5a29a', PINTA.betoni); laatikko(-6.7, -6.15, -1.1, -.95, .14, 2.05, '#1f3550'); laatikko(-6.7, -6.15, -1.1, -.95, 2.05, 2.25, '#e2b52f');
  laatikko(-6.62, -6.23, -1.11, -.94, 1.05, 1.6, '#6fae9c'); laatikko(-6.62, -6.23, -1.11, -.94, .55, .95, '#3d6d94');
  const m = k.verkko(aineet.rakenne, P(0, 0, 0)); m.name = 'Grillikioski'; ryhma.add(m);
  // kyltit: iltaisin tiskin valot palavat
  const levy = (kuva, w, h, paikka, sivulle, oma) => { const a = valaise(new THREE.MeshStandardMaterial({ map: kuva, roughness: .6 }), { oma: `diffuseColor.rgb * ${oma}` }); a.userData.oma = [kuva]; const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), a); q.position.fromArray(paikka); q.rotation.y = Math.atan2(S, C) + (sivulle ? -Math.PI / 2 : 0); q.receiveShadow = true; ryhma.add(q); };
  levy(etulista(), 3.3, .97, P(L / 2, -.035, 1.62), false, '.95'); levy(alakyltti(), 3.44, .64, P(L / 2, -.03, .66), false, '.3'); levy(juliste(), .85, 1.7, P(-.03, .84, 1.35), true, '.35');
}
