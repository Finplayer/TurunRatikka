// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Vipusenaukio Taitokampuksen pysäkin vieressä: pyöreä porras- ja hissirakennus, istutusaltaat, penkit ja portaat alas kadulle.
// Paikat on luettu katusuunnitelmasta 2025 ja kaavasta 76-2023 (Turun kaupunki). Kansi itse on tiedostossa kampussilta.js. Rakennuksen ulkonäkö on arvio.
import * as THREE from 'three';
import { arpa, Kasa, PINTA } from '../aineet.js';
import { AUKION_LAMPUT } from '../kampussilta.js';
import { kaide, portaat } from '../portaat.js';
import { valaise } from '../valot.js';

export const id = 'vipusenaukio', keski = [1960, -165];

const C = [1964.8, -159.7], Z = 28.14, ALA = 26.72, R = 5.6, N = 28;
const ALLAS = [
  [[1935.3, -144.7, 28.14], [1944.5, -150.5, 28.14], [1955.8, -151.3, 28.13], [1955.3, -165.6, 28.14], [1951.1, -170.6, 28.14], [1934.6, -150.5, 28.14]],
  [[2013.9, -116.9, 26.48], [2011.1, -120.8, 26.6], [2008.6, -128.3, 26.73], [2010.6, -135.3, 26.77], [2029.2, -127.2, 26.23], [2026.7, -121.1, 26.25]],
];

export function rakenna(ryhma, aineet, korkeus) {
  const k = new Kasa(), lasi = new Kasa(), valoisat = new Kasa(), satu = arpa(417);
  const P = ([x, y, z]) => [x, z, -y];
  const maa = (x, y, muu) => { const h = x >= 1500 && x < 2000 && y >= -500 && y < 0 ? korkeus(x, y) : muu; return Number.isFinite(h) ? h : muu; };
  const kolmio = (a, b, c, vari, laji) => { k.nelio(P(a), P(b), P(c), P(c), vari, laji, [a, b, c, c].map(q => [q[0], q[1]])); k.i.length -= 3; };
  const keha = (a, r, z) => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r, z];
  const OVI = Math.atan2(-177.5 - C[1], 1979.6 - C[0]), maaTaso = maa(...C, 21.97);

  // Pyöreä rakennus: ylhäällä lasiseinä ja puinen alakatto, kannen alla sama muoto maahan asti
  const kerros = (z0, z1, ovi, tausta) => {
    for (let i = 0; i < N; i++) {
      const a = ovi + (i - .5) / N * 2 * Math.PI, b = a + 2 * Math.PI / N, m = (a + b) / 2;
      const auki = i === 0 || i === 1;   // kaksi lasia auki oven kohdalla
      if (!auki) valoisat.nelio(P(keha(a, R, z0 + .12)), P(keha(b, R, z0 + .12)), P(keha(b, R, z1)), P(keha(a, R, z1)), i % 3 ? '#9fb0b2' : '#8ea1a5');
      if (!auki) k.nelio(P(keha(a, R + .05, z0)), P(keha(b, R + .05, z0)), P(keha(b, R + .05, z0 + .14)), P(keha(a, R + .05, z0 + .14)), '#8b8880', PINTA.betoni);
      for (const t of [a, ...(auki ? [] : [m])]) { const p = keha(t, R + .12, (z0 + z1) / 2), u = [Math.cos(t), 0, -Math.sin(t)], v = [-Math.sin(t), 0, -Math.cos(t)]; k.laatikko(P(p), u.map(q => q * .16), [0, (z1 - z0) / 2, 0], v.map(q => q * .035), tausta, PINTA.puu); }
    }
  };
  kerros(Z, Z + 3.5, OVI, '#a9794c'); kerros(maaTaso, ALA, OVI + 2.6, '#8f9391');
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * 2 * Math.PI, b = (i + 1) / 40 * 2 * Math.PI, r = 6.9;
    kolmio([...C, Z + 4.05], keha(a, r, Z + 3.92), keha(b, r, Z + 3.92), '#6b7a4a', PINTA.nurmi);              // viherkatto
    kolmio([...C, Z + 3.5], keha(b, r, Z + 3.5), keha(a, r, Z + 3.5), '#b98d5c', PINTA.lauta);
    k.nelio(P(keha(a, r, Z + 3.5)), P(keha(b, r, Z + 3.5)), P(keha(b, r, Z + 3.94)), P(keha(a, r, Z + 3.94)), '#3f4a4d', PINTA.pelti);
  }
  // hissikuilu läpi kannen ja portaat kannelta kadulle
  const H = [C[0] - 1.2, C[1] + 1.6];
  k.laatikko(P([...H, (maaTaso + Z + 3.5) / 2]), [1.1, 0, 0], [0, (Z + 3.5 - maaTaso) / 2, 0], [0, 0, 1.15], '#b3afa6', PINTA.betoni);
  for (const z of [maaTaso, Z]) { k.laatikko(P([H[0] + 1.11, H[1], z + 1.1]), [.02, 0, 0], [0, 1.1, 0], [0, 0, .55], '#9aa1a3', PINTA.teras); k.laatikko(P([H[0] + 1.13, H[1], z + 1.1]), [.01, 0, 0], [0, 1.1, 0], [0, 0, .012], '#33393b'); }
  k.laatikko(P([C[0] + 1.2, C[1] - 2.1, Z + .012]), [2.6, 0, 0], [0, .01, 0], [0, 0, .85], '#1e2021');         // porrasaukko
  kaide(k, [[C[0] - 1.4, C[1] - 1.2, Z], [C[0] + 3.8, C[1] - 1.2, Z], [C[0] + 3.8, C[1] - 3, Z], [C[0] - 1.4, C[1] - 3, Z]], { kork: 1.05 });
  portaat(k, { ylhaalla: [C[0] + 4.3, C[1] - 2.1, Z - .2], suunta: [-1, 0], leveys: 1.7, ala: maaTaso + .03, pituus: 8.8, lepo: .9 });

  // Istutusaltaat: kivireunus, multa, kasveja ja matala penkki reunalla. Puut tulevat kaupungin ruuduista (koe/pihat.py, KANSIPUUT).
  ALLAS.forEach((A, n) => {
    const cx = A.reduce((s, p) => s + p[0], 0) / A.length, cy = A.reduce((s, p) => s + p[1], 0) / A.length, cz = A.reduce((s, p) => s + p[2], 0) / A.length;
    let ala = 0; A.forEach((p, i) => { const q = A[(i + 1) % A.length]; ala += p[0] * q[1] - q[0] * p[1]; });
    const B = ala < 0 ? [...A].reverse() : A, sis = ([x, y, z], t, h) => { const L = Math.hypot(cx - x, cy - y); return [x + (cx - x) / L * t, y + (cy - y) / L * t, z + h]; };
    B.forEach((p, i) => {
      const q = B[(i + 1) % B.length];
      k.nelio(P([...p.slice(0, 2), p[2] - .05]), P([...q.slice(0, 2), q[2] - .05]), P(sis(q, 0, .48)), P(sis(p, 0, .48)), '#b7b3aa', PINTA.graniitti);
      k.nelio(P(sis(p, 0, .48)), P(sis(q, 0, .48)), P(sis(q, .5, .48)), P(sis(p, .5, .48)), '#c4c0b6', PINTA.graniitti);
      kolmio(sis(p, .48, .42), sis(q, .48, .42), [cx, cy, cz + .62], '#4f5f30', PINTA.nurmi);
    });
    for (let i = 0; i < 95; i++) { // kasvit altaan sisällä
      const j = satu() * B.length | 0, t = satu(), u = .12 + .8 * Math.sqrt(satu()), p = B[j], q = B[(j + 1) % B.length];
      const x = cx + (p[0] + (q[0] - p[0]) * t - cx) * u, y = cy + (p[1] + (q[1] - p[1]) * t - cy) * u, z = cz + (p[2] + (q[2] - p[2]) * t - cz) * u + .42, r = .25 + satu() * .35, h = .35 + satu() * .6;
      k.putki(P([x, y, z - .1]), P([x, y, z + h * .6]), r * .8, r, '#56703a', PINTA.nurmi, 6); k.putki(P([x, y, z + h * .6]), P([x, y, z + h]), r, r * .25, ['#8fa85c', '#a78fd0', '#7f9a50', '#d9c56a', '#c98f9f'][satu() * 5 | 0], PINTA.nurmi, 6, true);
    }
    for (const [i, t] of n ? [[0, .5]] : [[0, .5], [2, .3], [2, .7], [4, .5]]) { // puinen istuintaso reunuksen päällä
      const p = B[i], q = B[(i + 1) % B.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], x = p[0] + (q[0] - p[0]) * t - e[1] * .28, y = p[1] + (q[1] - p[1]) * t + e[0] * .28, z = p[2] + (q[2] - p[2]) * t + .52, m = Math.min(1.7, L * .18);
      k.laatikko(P([x, y, z]), [e[0] * m, 0, -e[1] * m], [0, .03, 0], [-e[1] * .24, 0, -e[0] * .24], '#b98d5c', PINTA.puu);
    }
  });
  // aukion valaisimet
  for (const [x, y, z] of AUKION_LAMPUT) {
    k.putki(P([x, y, z]), P([x, y, z + 4.6]), .07, .05, '#39474a', PINTA.silea, 8); k.putki(P([x, y, z + 4.6]), P([x, y, z + 4.72]), .34, .3, '#39474a', PINTA.silea, 12, true);
    for (let i = 0; i < 12; i++) { const a = i / 6 * Math.PI, b = (i + 1) / 6 * Math.PI, q = t => P([x + Math.cos(t) * .29, y + Math.sin(t) * .29, z + 4.59]); valoisat.nelio(q(b), q(a), P([x, y, z + 4.59]), P([x, y, z + 4.59]), '#fff3da'); }
  }
  // portaat aukiolta pohjoiseen ja sillan mutkasta alas kadulle; terassin pilarit
  portaat(k, { ylhaalla: [2000.6, -134, 27], suunta: [.2425, .9701], leveys: 2.7, ala: maa(2004.7, -116, 22.12) + .03, pituus: 18 });
  portaat(k, { ylhaalla: [1895.1, -257.4, 27.4], suunta: [-.777, -.6295], leveys: 6, ala: maa(1874, -275, 20.88) + .03, pituus: 26, pohja: 17, avoin: 5.5 });
  for (const [x, y] of [[1983, -202.6], [1992.5, -212.8], [1988.5, -195], [1997.5, -207.5]]) k.putki(P([x, y, 20.8]), P([x, y, ALA + .02]), .5, .5, '#aaa69d', PINTA.betoni, 14);

  const origo = P([...keski, 0]);
  const valo = valaise(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: .3, envMapIntensity: 1.1, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide }), { oma: 'vec3(.62,.46,.26)' });
  valo.userData.oma = [];
  const kirkas = valoisat.verkko(valo, origo); kirkas.castShadow = false; kirkas.renderOrder = 1;
  ryhma.add(k.verkko(aineet.rakenne, origo), kirkas);
}
