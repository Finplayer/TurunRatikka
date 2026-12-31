// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Thairuokakioski Läntisen Pitkäkadun ja Humalistonkadun kulmassa (Rautatientorin puisto).
// Paikka, pohja ja harjan suunnat: Turun kaupunkitietomalli, kohde 344599449, CC BY 4.0. Muoto ja värit on katsottu käyttäjän katukuvista
// (heinä- ja elokuu 2026); kuvia ei ole pelissä, kyltit on piirretty itse ilman yrityksen nimeä.
import * as THREE from 'three';
import { Kasa, PINTA } from '../aineet.js';
import { valaise } from '../valot.js';

export const id = '344599449', keski = [-583.2, 337.5];
const A = [-588.9, 336.1], C = .9826, S = -.1857;    // lounaiskulma ja pitkän sivun suunta (itään)
const L = 9.67, D = 4.85, KV = D / 2, KU = 7.22;     // mitat, pitkän harjan ja poikkiharjan paikka
const RA = 2.92, HARJA = 3.82, RAYS = 2.5, PAKSU = .09, SEINA = 2.6;   // räystäs harjasta, korkeudet
const RUSKEA = '#8b7163', TUMMA = '#75604f', PUNA = '#b06c4d', KERMA = '#e6e1d6', VALKO = '#eeedea', KATTO = '#85888a', KELTA = '#d3c93f', HARMAA = '#a9adab';

function kyltti(w, h, piirra) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; piirra(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// valokyltti: keltainen osa kulhoineen ja valkoinen osa, molemmissa vain yleinen nimi
const valokyltti = () => kyltti(1024, 420, (x, w, h) => {
  x.fillStyle = '#f7f6f0'; x.fillRect(0, 0, w, h);
  x.fillStyle = KELTA; x.beginPath(); x.moveTo(0, 0); x.lineTo(450, 0); x.quadraticCurveTo(560, h / 2, 450, h); x.lineTo(0, h); x.fill();
  x.fillStyle = '#fbf9e6'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 700 150px "Trebuchet MS", system-ui, sans-serif'; x.fillText('Thai', 235, 130);
  x.beginPath(); x.arc(235, 235, 105, 0, Math.PI); x.fill(); x.fillRect(195, 330, 80, 22); x.lineWidth = 9; x.strokeStyle = '#fbf9e6'; x.beginPath(); x.moveTo(285, 232); x.lineTo(400, 175); x.moveTo(300, 236); x.lineTo(412, 196); x.stroke();
  x.fillStyle = '#3a3b30'; x.font = '700 62px "Trebuchet MS", system-ui, sans-serif';
  ['THAI', 'STREET', 'FOOD'].forEach((t, r) => [...t].forEach((k, i) => x.fillText(k, 785 + (i - (t.length - 1) / 2) * 66, 115 + r * 95)));
});
const ruokalista = () => kyltti(256, 460, (x, w, h) => {
  x.fillStyle = '#26282a'; x.fillRect(0, 0, w, h); x.fillStyle = KELTA; x.fillRect(0, 350, w, 110);
  for (let r = 0; r < 5; r++) for (let s = 0; s < 4; s++) { const u = 38 + s * 60, v = 38 + r * 64; x.fillStyle = '#d9d6cb'; x.beginPath(); x.arc(u, v, 21, 0, 7); x.fill(); x.fillStyle = ['#b5622f', '#c99a3d', '#6f8a3c', '#a23f2c'][(r * 3 + s) % 4]; x.beginPath(); x.arc(u, v, 13, 0, 7); x.fill(); }
});

export function rakenna(ryhma, aineet, korkeus) {
  const k = new Kasa(), kh = new Kasa(), kork = (u, v) => korkeus(A[0] + u * C - v * S, A[1] + u * S + v * C);
  const maa = Math.max(...[[0, 0], [L, 0], [L, D], [0, D]].map(q => kork(...q))) + .03;
  // paikallinen kanta: u itään pitkää sivua pitkin, v pohjoiseen (radalle päin), h maasta
  const P = (u, v, h) => [A[0] + u * C - v * S, maa + h, -(A[1] + u * S + v * C)];
  const U = q => [C * q, 0, -S * q], Y = q => [0, q, 0], W = q => [S * q, 0, C * q];
  const laatikko = (u0, u1, v0, v1, h0, h1, vari, laji = 0) => k.laatikko(P((u0 + u1) / 2, (v0 + v1) / 2, (h0 + h1) / 2), U((u1 - u0) / 2), Y((h1 - h0) / 2), W((v1 - v0) / 2), vari, laji);
  // palkki pisteestä toiseen: w leveys vaakaan, t korkeus
  const palkki = (p, q, w, t, vari, laji = 0) => {
    const a = P(...p), b = P(...q), e = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = e.length(); e.divideScalar(l);
    const z = new THREE.Vector3().crossVectors(e, new THREE.Vector3(0, 1, 0)).normalize(), y = new THREE.Vector3().crossVectors(z, e), m = (n, s) => [n.x * s, n.y * s, n.z * s];
    k.laatikko(a.map((n, i) => (n + b[i]) / 2), m(e, l / 2), m(y, t / 2), m(z, w / 2), vari, laji);
  };
  // monikulmio vastapäivään ulkoa; uvt metreinä
  const pinta = (pts, vari, laji, uv) => { for (let i = 1; i + 1 < pts.length; i++) k.nelio(P(...pts[0]), P(...pts[i]), P(...pts[i + 1]), P(...pts[i + 1]), vari, laji, [uv(pts[0]), uv(pts[i]), uv(pts[i + 1]), uv(pts[i + 1])]); };
  // seinä a:sta b:hen (vastapäivään); pysty = pystylaudat, muuten vaakarimat
  const seina = (a, b, h0, h1, vari, pysty) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); k.nelio(P(...a, h0), P(...b, h0), P(...b, h1), P(...a, h1), vari, PINTA.lauta, pysty ? [[h0, 0], [h0, l], [h1, l], [h1, 0]] : [[0, h0], [l, h0], [l, h1], [0, h1]]); };

  // seinät: pystylaudat alhaalla, vaakarimat ylhäällä, vaaleat kulmatolpat ja listat
  const pohja = [[0, 0], [L, 0], [L, D], [0, D]];
  pohja.forEach((a, i) => {
    const b = pohja[(i + 1) % 4]; seina(a, b, -.5, .9, RUSKEA, true); seina(a, b, .9, SEINA, TUMMA, false);
    laatikko(a[0] - .07, a[0] + .07, a[1] - .07, a[1] + .07, -.1, SEINA, KERMA);
  });
  for (const h of [.86, 2.3]) { laatikko(L, L + .05, 0, D, h, h + .07, KERMA); laatikko(0, L, D, D + .05, h, h + .07, KERMA); laatikko(0, L, -.05, 0, h, h + .07, KERMA); laatikko(-.05, 0, 0, D, h, h + .07, KERMA); }
  // päätykolmiot: itä ja länsi tummanruskeat, pohjoisen ja etelän poikkipääty punaruskea
  const ku = HARJA - PAKSU - .02, g = (ku - SEINA);
  pinta([[L, 0, SEINA], [L, D, SEINA], [L, KV, ku]], RUSKEA, PINTA.lauta, q => [q[2], q[1]]); pinta([[0, D, SEINA], [0, 0, SEINA], [0, KV, ku]], RUSKEA, PINTA.lauta, q => [q[2], q[1]]);
  pinta([[KU + 2.44, D, SEINA], [KU - 2.44, D, SEINA], [KU, D, ku]], PUNA, PINTA.lauta, q => [q[2], q[0]]); pinta([[KU - 2.44, 0, SEINA], [KU + 2.44, 0, SEINA], [KU, 0, ku]], PUNA, PINTA.lauta, q => [q[2], q[0]]);
  laatikko(L, L + .03, KV - .1, KV + 1.35, 2.72, 2.98, KERMA); laatikko(L, L + .05, KV - .04, KV + 1.29, 2.76, 2.94, '#241f1d'); for (let i = 0; i < 3; i++) laatikko(L + .05, L + .07, KV - .04, KV + 1.29, 2.78 + i * .06, 2.81 + i * .06, RUSKEA);
  laatikko(KU - .02, KU + .74, D, D + .05, 2.72, 3.32, KERMA); laatikko(KU + .04, KU + .68, D + .05, D + .07, 2.78, 3.26, '#59655c');
  k.putki(P(L, KV, 3.42), P(L + .12, KV, 3.42), .09, .09, KERMA, 0, 12, true); k.putki(P(KU, D, 3.5), P(KU, D + .12, 3.5), .09, .09, KERMA, 0, 12, true);

  // katto: pitkä harja ja poikkiharja leikkaavat jiireissä; yläpinta paanua, alapinta vaaleaa lautaa
  const V0 = KV - RA, V1 = KV + RA, U0 = -.5, E0 = KU - RA, E1 = KU + RA;
  const lappeet = [
    [[U0, KV, 1], [U0, V0, 0], [E0, V0, 0], [KU, KV, 1]], [[KU, KV, 1], [E0, V1, 0], [U0, V1, 0], [U0, KV, 1]],
    [[KU, KV, 1], [E1, V0, 0], [E1, KV, 1]], [[KU, KV, 1], [E1, KV, 1], [E1, V1, 0]],
    [[KU, KV, 1], [E0, V0, 0], [KU, V0, 1]], [[KU, KV, 1], [KU, V0, 1], [E1, V0, 0]], [[KU, KV, 1], [KU, V1, 1], [E0, V1, 0]], [[KU, KV, 1], [E1, V1, 0], [KU, V1, 1]],
  ];
  const h = (q, d) => [q[0], q[1], (q[2] ? HARJA : RAYS) - d];
  lappeet.forEach((l, i) => {
    const poikki = i > 3, uv = q => { const s = poikki ? Math.abs(q[0] - KU) : Math.abs(q[1] - KV); return [poikki ? q[1] : q[0], s * 1.09]; };
    pinta(l.map(q => h(q, 0)), KATTO, PINTA.lauta, uv); pinta([...l].reverse().map(q => h(q, PAKSU)), KERMA, PINTA.lauta, uv);
  });
  // tuulilaudat päädyissä ja räystäslaudat kouruineen
  const tuuli = (a, b, c) => { for (const q of [a, c]) palkki([...q, RAYS - .06], [...b, HARJA - .06], .05, .19, KERMA); };
  tuuli([E1, V0], [E1, KV], [E1, V1]); tuuli([U0, V0], [U0, KV], [U0, V1]); tuuli([E0, V1], [KU, V1], [E1, V1]); tuuli([E0, V0], [KU, V0], [E1, V0]);
  for (const [v, m] of [[V0, -1], [V1, 1]]) { laatikko(U0, E0, v - .02, v + .02, RAYS - .14, RAYS + .02, KERMA); k.putki(P(U0, v + m * .07, RAYS - .05), P(E0, v + m * .07, RAYS - .05), .055, .055, VALKO, 0, 8, true); }
  for (const [a, b] of [[[U0, KV], [E1, KV]], [[KU, V0], [KU, V1]]]) palkki([...a, HARJA + .01], [...b, HARJA + .01], .2, .04, '#5f6265');
  for (const [u, v] of [[E0, V0], [E1, V0], [E0, V1], [E1, V1]]) palkki([KU, KV, HARJA + .015], [u, v, RAYS + .015], .16, .02, '#63676a');
  // syöksytorvet kulmissa
  for (const [u, v, a, b] of [[L + .14, D + .14, E1 - .1, V1 - .1], [L + .14, -.14, E1 - .1, V0 + .1], [-.12, D + .12, U0 + .1, V1], [-.12, -.12, U0 + .1, V0]]) { k.putki(P(a, b, RAYS - .08), P(u, v, 2.2), .05, .05, VALKO, 0, 8); k.putki(P(u, v, 2.2), P(u, v, .12), .05, .05, VALKO, 0, 8); }
  // savupiippu peltihattuineen, ohut hormi ja antenni
  laatikko(4.75, 5.35, 2.2, 2.8, 3.3, 4.15, '#6b5348', PINTA.tiili); laatikko(4.68, 5.42, 2.13, 2.87, 4.15, 4.55, '#8b9188', PINTA.pelti); laatikko(4.62, 5.48, 2.07, 2.93, 4.55, 4.6, '#737971', PINTA.pelti);
  k.putki(P(4.2, 3.3, 3.2), P(4.2, 3.3, 3.95), .06, .06, TUMMA, 0, 8, true);
  k.putki(P(KU + .1, V1 - .25, 3.6), P(KU + .1, V1 - .25, 4.9), .018, .018, '#3a3d3e', 0, 5); k.putki(P(KU - .6, V1 - .25, 4.85), P(KU + .7, V1 - .25, 4.95), .01, .01, '#3a3d3e', 0, 4); for (let i = 0; i < 6; i++) k.putki(P(KU - .5 + i * .22, V1 - .45, 4.86 + i * .017), P(KU - .5 + i * .22, V1 - .05, 4.86 + i * .017), .007, .007, '#3a3d3e', 0, 4);

  // radan puoli: kaksi valkoista ovea auki, ilmalämpöpumppu, sähkökotelot, tynnyrit, tuoli ja pöytä
  for (const u of [2.15, 4.3]) { laatikko(u - .07, u + .97, D, D + .05, .02, 2.2, VALKO); laatikko(u, u + .9, D + .03, D + .06, .06, 2.12, '#2b2725'); laatikko(u + .9, u + .95, D + .05, D + .95, .06, 2.1, VALKO); laatikko(u + .86, u + .99, D + .82, D + .85, 1, 1.04, '#8a8d8c'); laatikko(u + .87, u + .9, D + .45, D + .62, 1.28, 1.44, '#b23b2e'); }
  laatikko(3.45, 3.85, D, D + .16, 1.15, 1.55, '#8a8c88'); k.putki(P(3.65, D + .06, 1.55), P(3.65, D + .06, 2.3), .02, .02, '#8a8c88', 0, 5); laatikko(5.75, 6.15, D, D + .2, 2.02, 2.3, '#232526'); laatikko(5.5, 5.68, D, D + .1, 2.1, 2.3, '#d9d9d4');
  laatikko(.35, 1.2, D + .05, D + .38, .55, 1.15, '#d6d7d3', PINTA.pelti); k.putki(P(.7, D + .38, .85), P(.7, D + .4, .85), .24, .24, '#55595a', 0, 18, true); k.putki(P(.7, D + .4, .85), P(.7, D + .41, .85), .07, .07, '#c9cbc7', 0, 10, true); laatikko(.45, .5, D, D + .38, .45, .55, '#777a78'); laatikko(1.05, 1.1, D, D + .38, .45, .55, '#777a78');
  for (const u of [5.45, 5.98]) { k.putki(P(u, D + .5, 0), P(u, D + .5, .82), .25, .25, '#2050b0', 0, 16, true); for (const q of [.25, .55]) k.putki(P(u, D + .5, q), P(u, D + .5, q + .04), .262, .262, '#1b459a', 0, 16); k.putki(P(u, D + .5, .82), P(u, D + .5, .86), .23, .23, '#17397f', 0, 16, true); }
  const jalat = (u, v, a, b, t, vari) => { for (const [m, n] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.putki(P(u + m * a, v + n * b, 0), P(u + m * a, v + n * b, t), .022, .022, vari, 0, 5); };
  const PUU = '#9c6a3f'; jalat(6.55, D + .62, .17, .17, .45, PUU); laatikko(6.35, 6.75, D + .42, D + .82, .44, .48, PUU, PINTA.puu); laatikko(6.35, 6.75, D + .78, D + .82, .6, .92, PUU, PINTA.puu); jalat(6.95, D + .4, .22, .22, .72, PUU); laatikko(6.68, 7.22, D + .12, D + .68, .72, .75, '#b98a57', PINTA.puu);
  // idän pääty: puulaatikko, musta roskis; pohjoisen kyltin alla nojaavat lankut
  laatikko(L + .12, L + .72, 2.1, 3.95, .04, .78, '#83605a', PINTA.lauta); laatikko(L + .1, L + .76, 2.06, 3.99, .78, .83, '#8f6a63', PINTA.lauta); laatikko(L + .1, L + .6, .3, .85, .05, 1, '#26292a'); laatikko(L + .08, L + .64, .27, .88, 1, 1.07, '#303435'); laatikko(L + .6, L + .61, .4, .75, .55, .9, '#dfe4df');
  for (let i = 0; i < 5; i++) palkki([8.3 + i * .16, D + .4, 0], [8.3 + i * .16, D + .06, .8], .09, .03, i % 2 ? KERMA : '#6d4a3f');

  // eteläpuoli: myyntiluukku, tiski, oranssi markiisi ja lavakaukalot
  laatikko(4.7, 8.6, -.06, 0, 1.02, 2.14, KERMA); laatikko(4.8, 8.5, -.075, -.05, 1.1, 2.08, '#4b443c'); laatikko(4.6, 8.7, -.42, 0, .98, 1.04, '#b9a88a', PINTA.puu); laatikko(6.6, 6.7, -.09, -.05, 1.08, 2.1, KERMA);
  const raita = 22, m0 = 4.3, m1 = 9.2; for (let i = 0; i < raita; i++) {
    const a = m0 + (m1 - m0) * i / raita, b = m0 + (m1 - m0) * (i + 1) / raita, c = i % 2 ? '#e8b25a' : '#d8822b';
    k.nelio(P(a, -1.5, 1.98), P(b, -1.5, 1.98), P(b, -.04, 2.32), P(a, -.04, 2.32), c); k.nelio(P(b, -1.5, 1.97), P(a, -1.5, 1.97), P(a, -.04, 2.31), P(b, -.04, 2.31), c);
    k.nelio(P(a, -1.5, 1.78), P(b, -1.5, 1.78), P(b, -1.5, 1.98), P(a, -1.5, 1.98), c); k.nelio(P(b, -1.495, 1.78), P(a, -1.495, 1.78), P(a, -1.495, 1.98), P(b, -1.495, 1.98), c);
  }
  for (const u of [m0 + .1, m1 - .1]) k.putki(P(u, -.04, 1.75), P(u, -1.46, 1.97), .018, .018, '#c9cbc7', 0, 5);
  const LAVA = '#7d6152', kaukalo = (u0, u1, v0, v1, t) => { for (let i = 0; i < 4; i++) { const a = .06 + i * (t - .06) / 4, b = a + (t - .06) / 4 - .03; laatikko(u0, u1, v0, v0 + .03, a, b, LAVA, PINTA.puu); laatikko(u0, u1, v1 - .03, v1, a, b, LAVA, PINTA.puu); laatikko(u0, u0 + .03, v0, v1, a, b, LAVA, PINTA.puu); laatikko(u1 - .03, u1, v0, v1, a, b, LAVA, PINTA.puu); }
    laatikko(u0 + .03, u1 - .03, v0 + .03, v1 - .03, t - .12, t - .06, '#3b2f26'); };
  const kukat = (u0, u1, v0, v1, t) => { const n = Math.round((u1 - u0) / .16); for (let i = 0; i < n; i++) { const u = u0 + .1 + (u1 - u0 - .2) * i / Math.max(1, n - 1), v = (v0 + v1) / 2 + ((i * 7) % 5 - 2) * .05, r = .1 + (i * 3 % 4) * .02; k.putki(P(u, v, t - .1), P(u, v, t + r), r, r * .35, ['#4f7a35', '#5f8b3f', '#456c30'][i % 3], PINTA.nurmi, 7, true); if (i % 2) k.putki(P(u, v, t + r), P(u, v, t + r + .04), .05, .03, i % 4 > 1 ? '#c93f5a' : '#e0819b', 0, 6, true); } };
  for (const [a, b] of [[.6, 2.2], [2.5, 4.1], [8.6, 9.9]]) { kaukalo(a, b, -1, -.45, .8); kukat(a, b, -1, -.45, .8); }

  // istumapaikat käytävän toisella puolella: pöytäryhmät, harmaat varjot
  const PENKKI = '#8d6853', ryhmapoyta = (u, v) => { for (let i = 0; i < 4; i++) laatikko(u - .85, u + .85, v - .34 + i * .175, v - .19 + i * .175, .7, .74, PENKKI, PINTA.puu);
    for (const n of [-1, 1]) { laatikko(u - .85, u + .85, v + n * .72 - .17, v + n * .72 + .17, .41, .45, PENKKI, PINTA.puu); for (let i = 0; i < 2; i++) laatikko(u - .85, u + .85, v + n * .92 - .015, v + n * .92 + .015, .55 + i * .16, .67 + i * .16, PENKKI, PINTA.puu); }
    for (const m of [-.65, .65]) { laatikko(u + m - .03, u + m + .03, v - .9, v + .9, .33, .41, PENKKI, PINTA.puu); for (const n of [-.3, .3]) laatikko(u + m - .035, u + m + .035, v + n - .035, v + n + .035, -.1, .7, PENKKI, PINTA.puu); for (const n of [-.9, .9]) laatikko(u + m - .03, u + m + .03, v + n - .03, v + n + .03, -.1, .84, PENKKI, PINTA.puu); } };
  const varjo = (u, v) => { k.putki(P(u, v, -.1), P(u, v, 2.55), .025, .025, '#8d9294', 0, 6); const n = 8, r = 1.45, q = i => [u + r * Math.cos(i / n * 6.2832), v + r * Math.sin(i / n * 6.2832), 2.12];
    for (let i = 0; i < n; i++) { pinta([[u, v, 2.6], q(i), q(i + 1)], i % 2 ? '#4d5359' : '#555c62', 0, z => [z[0], z[1]]); pinta([[u, v, 2.57], q(i + 1), q(i)], '#3f4449', 0, z => [z[0], z[1]]); } laatikko(u - .22, u + .22, v - .22, v + .22, -.05, .07, '#6b6e6c', PINTA.betoni); };
  ryhmapoyta(6.1, -4.7); ryhmapoyta(3.4, -4.7); varjo(4.75, -4.7); varjo(7.6, -4.4); kaukalo(8.1, 9.2, -5, -4.5, .5); kukat(8.1, 9.2, -5, -4.5, .5);

  // lauta-aita kulman puolella ja kaksi sähkökaappia
  const F = [[15.3, 1.52], [16.25, 2.26], [13.5, 5.8], [12.55, 5.06]], AITA = '#7b6555';
  for (let i = 0; i < 3; i++) {
    const a = F[i], b = F[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / .135), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    for (let j = 0; j < n; j++) { const t = (j + .5) * l / n, u = a[0] + e[0] * t, v = a[1] + e[1] * t, s = l / n / 2 - .008, x = P(u, v, 0);
      k.laatikko([x[0], maa + .7, x[2]], [(e[0] * C - e[1] * S) * s, 0, -(e[0] * S + e[1] * C) * s], Y(.61), [(e[1] * C + e[0] * S) * .012, 0, -(e[1] * S - e[0] * C) * .012], ['#75604f', '#6c5848', '#7d6757'][(j * 5 + i) % 3], PINTA.silea); }
    palkki([...a, 1.33], [...b, 1.33], .09, .04, AITA, PINTA.puu); for (const z of [.35, 1.05]) palkki([...a, z], [...b, z], .07, .07, AITA, PINTA.puu);
    for (const q of [a, b]) laatikko(q[0] - .1, q[0] + .1, q[1] - .1, q[1] + .1, -.3, .1, '#a7a49b', PINTA.betoni);
  }
  const f = [-.613, .79], o = [.79, .613];        // aidan suunta ja ulospäin
  const kaappi = (t0, t1, sy, kk, vari, kansi) => {
    const m = (t0 + t1) / 2, X = 16.72 + f[0] * m, Z = 2.48 + f[1] * m, x = P(X, Z, 0), su = (d, s) => [(d[0] * C - d[1] * S) * s, 0, -(d[0] * S + d[1] * C) * s], y0 = kork(X, Z) - .1, b = (z0, z1, l, w, c, dx = 0) => k.laatikko([x[0] + su(o, dx)[0], y0 + (z0 + z1) / 2, x[2] + su(o, dx)[2]], su(f, l / 2), Y((z1 - z0) / 2), su(o, w / 2), c, PINTA.pelti);
    b(0, .22, t1 - t0, sy, '#8f8c84'); b(.22, kk, t1 - t0 - .02, sy - .02, vari); b(kk, kk + .05, t1 - t0 + .05, sy + .06, kansi); b(.3, kk - .05, .02, .01, '#5b5a52', sy / 2);
  };
  kaappi(0, .95, .45, 1.3, '#b29a5c', '#8f7c4c'); kaappi(1, 2.1, .4, 1.05, HARMAA, '#c3c6c4');
  // hiekka-alue kulman puolella (viheralueen raja kaupungin aineistosta) ja lautataso idän ja radan puolella
  laatikko(-.4, 10.95, D, D + 1.4, -.35, .02, '#8f8276', PINTA.lauta); laatikko(L, 10.95, -.4, D, -.35, .02, '#8f8276', PINTA.lauta);
  const ala = [[9.4, -1], [15.4, -1], [17.7, -.35], [18.8, .65], [19.05, 1.2]], yla = [[9.4, 6.6], [12.76, 7], [16.2, 3.75], [19.05, 1.2]];
  const raja = (r, u) => { let i = 0; while (i < r.length - 2 && r[i + 1][0] < u) i++; const [a, b] = [r[i], r[i + 1]]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); };
  const hiekka = (u, t) => { const a = raja(ala, u), b = raja(yla, u), v = a + (b - a) * t; return [u, v, kork(u, v) - maa + .035]; }, su = (19.05 - 9.4) / 24;
  for (let i = 0; i < 24; i++) for (let j = 0; j < 16; j++) { const a = 9.4 + i * su, q = [hiekka(a, j / 16), hiekka(a + su, j / 16), hiekka(a + su, (j + 1) / 16), hiekka(a, (j + 1) / 16)]; kh.nelio(...q.map(z => P(...z)), '#a58d7d', PINTA.asfaltti, q.map(z => [z[0], z[1]])); }
  const mh = kh.verkko(aineet.rakenne, P(0, 0, 0)); mh.castShadow = false; ryhma.add(mh);
  const m = k.verkko(aineet.rakenne, P(0, 0, 0)); m.name = 'Thairuokakioski'; ryhma.add(m);
  // valokyltit idän ja radan puolella: hehkuvat hämärällä
  const levy = (kuva, w, kk, paikka, kierto, oma) => { const a = valaise(new THREE.MeshStandardMaterial({ map: kuva, roughness: .5 }), { oma: `diffuseColor.rgb * ${oma}` }); a.userData.oma = [kuva]; const q = new THREE.Mesh(new THREE.PlaneGeometry(w, kk), a); q.position.fromArray(paikka); q.rotation.y = kierto; q.receiveShadow = true; ryhma.add(q); };
  const ita = Math.atan2(C, -S), pohjoinen = Math.atan2(-S, -C), nimi = valokyltti();
  laatikko(L, L + .1, 1.22, 4.68, .93, 2.27, VALKO); laatikko(6.72, 9.45, D, D + .1, .93, 2.27, VALKO); laatikko(L, L + .05, .2, 1.02, .93, 2.27, KERMA);
  levy(nimi, 3.38, 1.28, P(L + .106, 2.95, 1.6), ita, '1.'); levy(nimi, 2.66, 1.28, P(8.085, D + .106, 1.6), pohjoinen, '1.'); levy(ruokalista(), .76, 1.28, P(L + .056, .61, 1.6), ita, '.5');
}
