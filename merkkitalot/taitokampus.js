// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Taitokampus Joukahaisensillan vieressä. Pohja, sisäänkäynnit ja portaat on luettu katusuunnitelmasta ja kerrosluku kaavasta 76-2023 (Turun kaupunki).
// Julkisivu on tehty kaupungin havainnekuvan mallin mukaan (ruosteenruskeat pystylamellit, ikkunat vaakariveissä); kuvaa ei ole pelissä.
// Katon korkeus (+56,5) ja lamellien mitat ovat arvioita.
import * as THREE from 'three';
import { arpa, Kasa, PINTA } from '../aineet.js';
import { portaat } from '../portaat.js';
import { pensas } from '../pensaat.js';
import { valaise } from '../valot.js';

export const id = 'taitokampus', keski = [2040, -186];

const POHJA = [[1996.1, -181.1], [2028.9, -158], [2074.4, -154.1], [2076.3, -177.8], [2031.7, -215], [1997.8, -203.3]];
const KANSI = [27.98, 26.57, 25, null, null, 28.14];      // kannen korkeus seinän alussa; null = alapihan puoli
const MAA = 21.3, PIHA = 21.8, KATTO = 56.5, JAKO = 1.33;
const RIVIT = [32.4, 36.5, 40.6, 44.7, 48.8], RIVI = 2.35;
const VARI = { lamelli: '#7a4a33', lamelli2: '#6c3f2b', levy: '#4d2c20', karmi: '#26140f', lasi: '#788a90', valoLasi: '#8f9a98', katto: '#5a5552', betoni: '#aaa69d', nurmi: '#53662f' };
// [seinä, kohta metreinä seinän alusta, leveys jakoina, lattian korkeus]
const OVET = [[5, 11, 4, 28.16], [0, 12, 3, 27.6], [1, 20, 3, 25.85], [1, 30.5, 2, 25.55], [2, 20.5, 3, PIHA], [3, 54, 4, PIHA], [4, 26.5, 3, 28.15]];

export function rakenna(ryhma, aineet, korkeus) {
  const k = new Kasa(), lasi = new Kasa(), valoisat = new Kasa(), satu = arpa(761);
  const P = ([x, y, z]) => [x, z, -y];
  const maa = (x, y) => { const h = x >= 2000 && x < 2500 && y >= -500 && y < 0 ? korkeus(x, y) : MAA; return Number.isFinite(h) ? h : MAA; };
  const ruutu = (kasa, p, a, b, z0, z1, u, vari, laji = PINTA.silea) => kasa.nelio(P(p(b, z0, u)), P(p(a, z0, u)), P(p(a, z1, u)), P(p(b, z1, u)), vari, laji, [[b, z0], [a, z0], [a, z1], [b, z1]]);

  POHJA.forEach((a, i) => {
    const b = POHJA[(i + 1) % 6], L = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-e[1], e[0]];   // n = ulospäin
    const p = (s, z, u = 0) => [a[0] + e[0] * s + n[0] * u, a[1] + e[1] * s + n[1] * u, z];
    const jakoja = Math.round(L / JAKO), j = L / jakoja, kansi = KANSI[i] !== null, k1 = KANSI[(i + 1) % 6] ?? KANSI[i];
    const lattia = s => kansi ? KANSI[i] + (k1 - KANSI[i]) * s / L : PIHA;
    const ovi = s => OVET.find(([w, c, lev]) => w === i && Math.abs(s - c) < lev * j / 2 + .05);
    ruutu(k, p, 0, L, MAA - .8, KATTO, 0, VARI.levy, PINTA.pelti);
    // lasi sisääntulokerroksessa ja ikkunat kerroksittain
    for (let q = 0; q < jakoja; q++) {
      const s0 = q * j + .13, s1 = (q + 1) * j - .13, c = (q + .5) * j, z = lattia(c) + .12, o = ovi(c), yla = kansi ? 31.1 : 25.9;
      ruutu(k, p, s0 - .03, s1 + .03, z - .1, yla + .06, .02, VARI.karmi);
      ruutu(satu() < .8 || o ? valoisat : lasi, p, s0 + .03, s1 - .03, z, yla, .045, o ? VARI.valoLasi : VARI.lasi);
      const poikki = (o ? o[3] : z) + (o ? 2.3 : 2.75); if (poikki < yla - .3) ruutu(k, p, s0, s1, poikki, poikki + .09, .07, VARI.karmi);
      for (const [r, z0] of [...(kansi ? [] : [28.1]), ...RIVIT].entries()) {
        if (satu() < .06) continue;   // umpinainen levy muutaman ikkunan paikalla
        ruutu(k, p, s0 + .01, s1 - .01, z0 - .05, z0 + RIVI + .05, .02, VARI.karmi);
        ruutu(satu() < (r % 3 === 1 ? .62 : .4) ? valoisat : lasi, p, s0 + .07, s1 - .07, z0, z0 + RIVI, .045, VARI.lasi);
        ruutu(k, p, s0 + .07, s1 - .07, z0 + .78, z0 + .84, .06, VARI.karmi);
      }
    }
    // pystylamellit: etupinta ja kyljet, ovien kohdalla vasta katoksen yläpuolelta
    for (let q = 0; q <= jakoja; q++) {
      const s = Math.max(.12, Math.min(L - .12, q * j)), o = ovi(s), z0 = o && Math.abs(s - o[1]) < o[2] * j / 2 - .1 ? o[3] + 3.1 : MAA - .8, v = q % 2 ? VARI.lamelli : VARI.lamelli2, S = .56, w = .11;
      ruutu(k, p, s - w, s + w, z0, KATTO, S, v, PINTA.pelti);
      for (const m of [-1, 1]) { const c = [p(s + m * w, z0, S), p(s + m * w, z0, 0), p(s + m * w, KATTO, 0), p(s + m * w, KATTO, S)].map(P); if (m > 0) k.nelio(c[1], c[0], c[3], c[2], v, PINTA.pelti); else k.nelio(...c, v, PINTA.pelti); }
    }
    // räystäslista ja parven reuna
    { const c = p(L / 2, KATTO - .12, .2); k.laatikko(P(c), [e[0] * (L / 2 + .4), 0, -e[1] * (L / 2 + .4)], [0, .16, 0], [n[0] * .42, 0, -n[1] * .42], VARI.lamelli2, PINTA.pelti); }
    for (const [w, c, lev, z] of OVET) if (w === i) { // katos ja oven kynnys
      const h = lev * j / 2 + .5; k.laatikko(P(p(c, z + 3, 1.05)), [e[0] * h, 0, -e[1] * h], [0, .13, 0], [n[0] * 1.05, 0, -n[1] * 1.05], VARI.lamelli2, PINTA.pelti);
      valoisat.laatikko(P(p(c, z + 2.86, 1)), [e[0] * (h - .5), 0, -e[1] * (h - .5)], [0, .015, 0], [n[0] * .1, 0, -n[1] * .1], '#f2e6cf');
      ruutu(k, p, c - .05, c + .05, z, z + 2.3, .08, VARI.karmi);
      for (const m of [-1, 1]) k.putki(P(p(c + m * .16, z + .85, .12)), P(p(c + m * .16, z + 1.35, .12)), .02, .02, '#c9ccca', PINTA.teras, 5);
    }
  });
  const kolmio = (a, b, c, vari, laji) => { k.nelio(P(a), P(b), P(c), P(c), vari, laji, [a, b, c, c].map(q => [q[0], q[1]])); k.i.length -= 3; };
  for (let i = 1; i < 5; i++) kolmio([...POHJA[0], KATTO - .5], [...POHJA[i + 1], KATTO - .5], [...POHJA[i], KATTO - .5], VARI.katto, PINTA.sepeli);
  for (const [x, y, l, w, h] of [[2030, -184, 13, 7, 2.4], [2052, -172, 9, 6, 1.9], [2015, -192, 5, 4, 1.5]]) k.laatikko(P([x, y, KATTO - .5 + h / 2]), [l * .41, 0, -l * .29], [0, h / 2, 0], [w * .29, 0, w * .41], '#8a8580', PINTA.pelti);

  // portaat terassilta alapihalle talon seinän vieressä
  portaat(k, { ylhaalla: [2001.96, -208.1, 28.14], suunta: [.9453, -.3263], leveys: 5, ala: maa(2026, -215) + .03, pituus: 26, pohja: 20.8 });
  // vihreä luiska portaiden vieressä: yläreuna terassin reunassa, alareuna pihassa
  const b = [1995.5, -219, 28.05], c = [2001, -210.7, 28.05], d = [2013, -240, maa(2013, -240)], e = [2025.7, -219, maa(2025.7, -219)], n = 7;
  const R = (u, v) => { const q = [0, 1, 2].map(i => (b[i] + (c[i] - b[i]) * u) * (1 - v) + (d[i] + (e[i] - d[i]) * u) * v); q[2] += .35 * Math.sin(u * 9 + v * 4) * Math.sin(Math.PI * v) * Math.sin(Math.PI * u) - .03; return q; };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const q = [R(i / n, j / n), R(i / n, (j + 1) / n), R((i + 1) / n, (j + 1) / n), R((i + 1) / n, j / n)];
    k.nelio(...q.map(P), VARI.nurmi, PINTA.nurmi, q.map(([x, y]) => [x, y]));
  }
  for (const [p, q, r] of [[b, [1989, -224, 21.5], [2004, -247, 21.4]], [b, [2004, -247, 21.4], d]]) kolmio(p, q, r, VARI.nurmi, PINTA.nurmi);
  const istuta = (x, y, z, r, h) => pensas(k, P([x, y, z]), r, h, satu);
  for (let i = 0; i < 70; i++) { const u = .05 + satu() * .9, v = .05 + satu() * .88, [x, y, z] = R(u, v); istuta(x, y, z, .3 + satu() * .45, .5 + satu() * .7); }
  // alapihan pensasryhmät ja penkit polun varrella
  for (const [x, y, s] of [[2046, -232, 9], [2060, -221, 8], [2074, -207, 7], [2088, -190, 7], [2106, -178, 6], [2052, -203.5, 6], [2030, -240, 7]]) for (let i = 0; i < s * 1.6; i++) { const a = x + (satu() - .5) * s, c2 = y + (satu() - .5) * s * .55; istuta(a, c2, maa(a, c2), .3 + satu() * .4, .45 + satu() * .6); }
  for (const [x, y, a] of [[2033, -233.4, .63], [2051, -217, .72], [2067, -202, .78], [2081, -188.5, .72]]) {
    const z = maa(x, y), u = [Math.cos(a), 0, -Math.sin(a)], v = [Math.sin(a), 0, Math.cos(a)], s = (q, f) => q.map(w => w * f);
    for (const o of [-.17, 0, .17]) k.laatikko([x + v[0] * o, z + .46, -y + v[2] * o], s(u, 1), [0, .025, 0], s(v, .07), '#b98d5c', PINTA.puu);
    for (const h of [.66, .84]) k.laatikko([x - v[0] * .3, z + h, -y - v[2] * .3], s(u, 1), [0, .06, 0], s(v, .02), '#b98d5c', PINTA.puu);
    for (const o of [-.75, .75]) k.laatikko([x + u[0] * o, z + .22, -y + u[2] * o], s(u, .03), [0, .24, 0], s(v, .22), '#4b5759');
  }
  const origo = P([...keski, 0]);
  const lasiaine = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: .5, envMapIntensity: 1.15 });
  const valo = valaise(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .14, metalness: .42, envMapIntensity: 1.1 }), { oma: 'vec3(.54,.38,.20)' });
  lasiaine.userData.oma = []; valo.userData.oma = [];
  const kirkas = valoisat.verkko(valo, origo), tumma = lasi.verkko(lasiaine, origo); kirkas.castShadow = tumma.castShadow = false;
  ryhma.add(k.verkko(aineet.rakenne, origo), tumma, kirkas);
}
