// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Terminaalin ja Satamakadun välinen kenttä: lähtöselvityksen kaistat ja portti, perävaunujen ruudut, pysäköinti, aita ja valomastot.
// Kaistat, rekkaruudut ja aidan linja on mitattu sataman aluekartasta (noin 5 m), pysäköintirivit ilmakuvasta. Kaluston paikat ja portin ulkonäkö ovat arvioita.
// Maan pinnat, puut ja kadun valaisimet ovat kaupungin ruuduissa (koe/pihat.py, SATAMA).
import * as THREE from 'three';
import { arpa, Kasa, PINTA } from '../aineet.js';
import { teePysakoidut } from '../autot.js';
import { valaise } from '../valot.js';
import { kalustoaine, runkogeometria } from './satamakentta.js';

const KESKI = [-2308, -1411], R0 = 22, KAISTA = 3.75, KAISTOJA = 8, PORTTI = -1369;   // kaistat kiertävät saman pisteen
const AITA = [[[-2250, -1008], [-2250, -1448.5], [-2263, -1463.6], [-2291, -1463.6]], [[-2303, -1463.6], [-2434, -1463.6]]];
export const MASTOT = [[-2292, -1120], [-2292, -1230], [-2294, -1330], [-2296, -1400], [-2322, -1438], [-2392, -1440], [-2255, -1497.5], [-2290, -1515]];
const AUTOT = ['#eaebea', '#d2d3d0', '#a6a7a5', '#666d71', '#494c50', '#24272b', '#3e596a', '#772e36', '#2f4a3c', '#eaebea', '#8d8f90'], RAHTI = ['#e1e3db', '#e1e3db', '#b2b7ad', '#65778a', '#a35f45', '#c9a63c', '#8e9ba2'];
const K = (x, y, z) => [x, z, -y], { PI, sin, cos, hypot, ceil, floor } = Math;

// pysäköintirivit: alku, rivin suunta, ruutuja, auton suunta (nolla = itä)
const RIVIT = [
  [-2296, -1519.8, 0, 33, -PI / 2], [-2281, -1508.2, 0, 27, -PI / 2], [-2277, -1503.2, 0, 26, PI / 2], [-2266.5, -1491, 0, 6, PI / 2], [-2241, -1491, 0, 4, PI / 2],
  [-2394, -1489, 0, 21, PI / 2], [-2279, -1558.9, 0, 17, PI / 2], [-2243, -1573.4, .464, 18, .464 - PI / 2],
  [-2207.5, -1465, PI / 2, 9, 0], [-2207.5, -1431, PI / 2, 10, 0], [-2195.5, -1465, PI / 2, 24, PI],
];

export const satamapiha = keski => ({ keski, rakenna(ryhma, aineet, korkeus) {
  const oma = (x, y) => floor(x / 500) === floor(keski[0] / 500) && floor(y / 500) === floor(keski[1] / 500), maa = (x, y) => korkeus(x, y) ?? 2.2;
  const viivat = new Kasa(), k = new Kasa(), satu = arpa(613), autot = [], vaunut = [], rekat = [];
  const viiva = (a, b, l, vari) => { // viiva seuraa maata
    const L = hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, ceil(L / 4)), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], o = [-u[1] * l / 2, u[0] * l / 2];
    const p = (t, m) => { const x = a[0] + u[0] * L * t + o[0] * m, y = a[1] + u[1] * L * t + o[1] * m; return K(x, y, maa(x, y) + .03); };
    for (let i = 0; i < n; i++) if (oma(a[0] + u[0] * L * (i + .5) / n, a[1] + u[1] * L * (i + .5) / n)) viivat.nelio(p(i / n, -1), p((i + 1) / n, -1), p((i + 1) / n, 1), p(i / n, 1), vari);
  };
  const jono = (q, l, vari) => q.slice(1).forEach((b, i) => viiva(q[i], b, l, vari));
  const B = (x, y, z, l, w, h, vari, laji = PINTA.silea) => k.laatikko(K(x, y, z), [l / 2, 0, 0], [0, 0, -w / 2], [0, h / 2, 0], vari, laji);
  const putki = (a, b, r, vari, r2 = r, s = 6) => k.putki(K(...a), K(...b), r, r2, vari, PINTA.silea, s);
  const lisaa = (lista, x, y, kulma) => { if (oma(x, y)) lista.push([x, y, kulma]); };

  // lähtöselvityksen kaistat: pohjoisesta portin läpi ja kaarteessa länteen terminaalin jonokentälle
  for (let i = 0; i <= KAISTOJA; i++) {
    const r = R0 + i * KAISTA, q = [[KESKI[0] + r, -1012], [KESKI[0] + r, KESKI[1]]];
    for (let j = 1; j <= 14; j++) { const a = PI / 2 * j / 14; q.push([KESKI[0] + r * cos(a), KESKI[1] - r * sin(a)]); }
    q.push([-2424, KESKI[1] - r]); jono(q, i % KAISTOJA ? .14 : .2, i % KAISTOJA ? '#d9d9d2' : '#d8b63a');
  }
  const kx = i => KESKI[0] + R0 + (i + .5) * KAISTA;
  for (let i = 0; i < KAISTOJA; i++) viiva([kx(i) - 1.5, PORTTI + 7], [kx(i) + 1.5, PORTTI + 7], .35, '#e4e4dd');
  for (const [i, y] of [[1, 20], [1, 39], [2, 20], [4, 21], [4, 41], [4, 61], [2, -38]]) lisaa(rekat, kx(i), PORTTI + y, -PI / 2);
  for (const [i, y] of [[5, 11], [5, 18], [5, 24.5], [6, 11], [6, 17.5], [7, 11], [7, 18.5], [7, 25], [7, 31.5], [6, -14], [7, -33]]) lisaa(autot, kx(i), PORTTI + y, -PI / 2);
  if (oma(kx(3), PORTTI)) { // portti: katos pylväineen, kopit kaistojen välissä ja valotaulut
    const z = maa(kx(3), PORTTI), x0 = kx(0) - 2.4, x1 = kx(KAISTOJA - 1) + 2.4;
    B((x0 + x1) / 2, PORTTI, z + 5.5, x1 - x0, 9, .5, '#d5d9da', PINTA.pelti); B((x0 + x1) / 2, PORTTI + 4.53, z + 5.5, x1 - x0, .06, .34, '#2f6f8e');
    for (let i = 1; i < KAISTOJA; i++) {
      const x = KESKI[0] + R0 + i * KAISTA; B(x, PORTTI, z + .1, .95, 9.5, .22, '#b9b8b0', PINTA.betoni);
      if (i % 2) { B(x, PORTTI, z + 1.35, .9, 2.4, 2.3, '#dfe2e1', PINTA.pelti); B(x, PORTTI, z + 1.72, .94, 1.9, .8, '#3d525b'); }
      for (const y of [-3.9, 3.9]) putki([x, PORTTI + y, z + .2], [x, PORTTI + y, z + 5.3], .1, '#8b9596');
      B(x, PORTTI + 4.6, z + .75, .3, .3, 1.1, '#d8b63a');
    }
    for (let i = 0; i < KAISTOJA; i++) { B(kx(i), PORTTI + 4.62, z + 4.9, 1.5, .1, .5, '#20262a'); B(kx(i), PORTTI + 4.68, z + 4.9, .3, .03, .3, i % 3 === 1 ? '#c0392f' : '#39a557'); }
  }

  // perävaunujen ruudut: jonokentän vierus, vinoneliö ja pitkät pohjoisen rivit
  const ruutu = (x, y, l, lista, tod) => { if (satu() < tod) lisaa(lista, x + l / 2, y, 0); };
  for (let i = 0; i <= 13; i++) { const y = -1369 - 4 * i, x = -2305.5 + 1.336 * (y + 1361); viiva([x, y + 2], [x + 15.5, y + 2], .13, '#d9d9d2'); ruutu(x + .6, y, 14, vaunut, .68); }
  for (let i = 0; i <= 6; i++) { const y = -1402 - 4 * i, x = -2328 - 5.3 * i; viiva([x, y + 2], [x + 28, y + 2], .13, '#d9d9d2'); ruutu(x + .5, y, 18, i % 3 ? vaunut : rekat, .75); }
  viiva([-2365, -1428], [-2337, -1428], .13, '#d9d9d2');
  for (let b = 0; b < 5; b++) for (let i = 0; i <= 4; i++) {
    const x = -2392 + b * 18 + i * 3.9, y = -1078 - 37 * b; viiva([x, y], [x, y - 92], .13, '#d9d9d2');
    if (i < 4) for (let j = 0; j < 6; j++) if (satu() < .62) lisaa(vaunut, x + 1.95, y - 8 - j * 15, PI / 2);
  }

  // henkilöautot ruuduissaan; osa ruuduista on tyhjiä
  for (const [x0, y0, a, n, kulma] of RIVIT) {
    const u = [cos(a), sin(a)], e = [cos(kulma), sin(kulma)], P = (t, d) => [x0 + u[0] * t + e[0] * d, y0 + u[1] * t + e[1] * d];
    for (let i = 0; i <= n; i++) viiva(P(i * 2.5, -2.45), P(i * 2.5, 2.45), .1, '#dcdcd5');
    for (let i = 0; i < n; i++) { const v = satu(), q = satu(), [x, y] = P((i + .5) * 2.5 + (q - .5) * .25, (v - .5) * .5); if (satu() < .68) lisaa(autot, x, y, kulma + (q > .8 ? PI : 0) + (v - .5) * .03); }
  }

  // kenttää kiertävä verkkoaita
  for (const q of AITA) for (let j = 0; j + 1 < q.length; j++) {
    const [a, b] = [q[j], q[j + 1]], n = ceil(hypot(b[0] - a[0], b[1] - a[1]) / 4), P = i => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n];
    for (let i = 0; i < n; i++) {
      const [x, y] = P(i), [xx, yy] = P(i + 1); if (!oma(x, y)) continue; const z = maa(x, y), zz = oma(xx, yy) ? maa(xx, yy) : z;
      B(x, y, z + 1.15, .07, .07, 2.3, '#6d7a78'); for (const h of [.12, .6, 1.1, 1.6, 2.15]) putki([x, y, z + h], [xx, yy, zz + h], .018, '#8b9896', .018, 3);
    }
  }
  for (const [i, [x, y]] of MASTOT.entries()) { // valomastot
    if (!oma(x, y)) continue; const z = maa(x, y), h = y < -1480 ? 12 : 24 + i % 3;
    B(x, y, z + .25, 1.2, 1.2, .5, '#a7a8a0', PINTA.betoni); putki([x, y, z + .4], [x, y, z + h], .2, '#929c9c', .1); B(x, y, z + h, 2.6, .4, .2, '#4b5557');
    for (const s of [-1, 0, 1]) B(x + s * .9, y, z + h - .2, .6, .5, .16, '#ffefbe');
  }

  const kalusto = (lista, laji, varit) => {
    if (!lista.length) return; const m = new THREE.InstancedMesh(runkogeometria(laji), kalustoaine(laji), lista.length), O = new THREE.Object3D(), vari = new THREE.Color();
    lista.forEach(([x, y, kulma], i) => {
      O.position.set(x - keski[0], maa(x, y) + .02, keski[1] - y); O.rotation.set(0, kulma, 0); O.updateMatrix();
      m.setMatrixAt(i, O.matrix); m.setColorAt(i, vari.set(varit[satu() * varit.length | 0]));
    });
    m.position.set(keski[0], 0, -keski[1]); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); ryhma.add(m);
  };
  if (autot.length) {
    const m = teePysakoidut(autot.map(([x, y, kulma]) => { const q = satu(); return { tyyppi: q < .4 ? 0 : q < .68 ? 1 : q < .93 ? 2 : 3, vari: AUTOT[satu() * AUTOT.length | 0], paikka: [x - keski[0], maa(x, y) + .02, keski[1] - y], kulma }; }));
    m.position.set(keski[0], 0, -keski[1]); ryhma.add(m);
  }
  kalusto(rekat, true, RAHTI); kalusto(vaunut, 'vaunu', RAHTI);
  if (viivat.i.length) { const m = viivat.verkko(aineet.merkki); m.castShadow = false; ryhma.add(m); }
  if (k.i.length) {
    const aine = valaise(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), { oma: 'vec3(.69,.61,.41) * step(.74,diffuseColor.r) * (1.-step(.65,diffuseColor.b))' }), m = k.verkko(aine, K(...keski, 0));
    m.position.set(keski[0], 0, -keski[1]); ryhma.add(m);
  }
} });
