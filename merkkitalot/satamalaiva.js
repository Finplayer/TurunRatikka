// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Autolautan mittasuhteet ja kansijako: satama_viitteet/s5.jpg ja s6.jpg.
// Kyljen vertailukuva: https://commons.wikimedia.org/wiki/File:Baltic_Princess_in_Turku_Harbour.jpg (JIP, CC BY-SA 3.0).
// Kokonaismitat ja laituripaikka työlistasta. Kansikorkeudet ja yksittäiset laitteet ovat arvioita.
import * as THREE from 'three';
import { Kasa, PINTA } from '../aineet.js';
import { valaise } from '../valot.js';

export const id = 'satamalaiva', keski = [-2674, -1633];

// S2:n reunapalkin keskilinjasiirto ja puolileveys ovat satamaviivat.js:ssä 1,1 ja 1,3 m.
const LAITURI = [[-2594, -1550], [-2722, -1721]];
const X = .6, Y = .8, SIVUSIIRTO = 2.85;
const RUNKO = [
  [-106, 0], [-105, 5.2], [-101, 9.2], [-95, 12.4], [-85, 14.1],
  [-71, 14.5], [-34, 14.5], [12, 14.5], [45, 14.4], [62, 13.9],
  [75, 12.5], [85, 10.1], [94, 7.3], [101, 4], [106, 0],
];
const MAALI = {
  runko: '#243843', pohja: '#653736', nauha: '#aeb4ac', valkea: '#e5e6df',
  kansi: '#647a77', katto: '#a7afad', kaide: '#c9cfcb', lasi: '#304b56',
  lamppu: '#7c796b', vene: '#cf712d', laite: '#4d5e60', koysi: '#8b8671',
};

function kehä(profiili, z, pituus = 1, leveys = 1, siirto = 0) {
  const puolikas = profiili.map(([u, v]) => [u * pituus + siirto, -v * leveys, z]);
  return puolikas.concat(puolikas.slice(1, -1).reverse().map(([u, v, h]) => [u, -v, h]));
}

export function rakenna(ryhma, aineet, korkeus, vesi = -.2) {
  const rakenne = new Kasa(), ikkuna = new Kasa(), valot = new Kasa();
  const piste = ([u, v, z]) => [keski[0] + X * u - Y * (v + SIVUSIIRTO), vesi + z, -keski[1] - Y * u - X * (v + SIVUSIIRTO)];
  const nelio = (k, a, b, c, d, vari) => k.nelio(piste(a), piste(b), piste(c), piste(d), vari, PINTA.silea);
  const laatikko = (k, u, v, z, l, w, h, vari) => k.laatikko(piste([u, v, z]),
    [X * l / 2, 0, -Y * l / 2], [-Y * w / 2, 0, -X * w / 2], [0, h / 2, 0], vari, PINTA.silea);
  const putki = (a, b, r, vari, r2 = r) => rakenne.putki(piste(a), piste(b), r, r2, vari, PINTA.silea, 6);
  const kuori = (alempi, ylempi, vari, katto) => {
    const harja = [(ylempi[0][0] + Math.max(...ylempi.map(p => p[0]))) / 2, 0, ylempi[0][2]];
    for (let i = 0; i < alempi.length; i++) {
      const j = (i + 1) % alempi.length;
      nelio(rakenne, alempi[i], alempi[j], ylempi[j], ylempi[i], vari);
      if (katto) nelio(rakenne, ylempi[i], ylempi[j], harja, harja, katto);
    }
  };

  const pohja = kehä(RUNKO, -5.8, .89, .57, -3);
  const vesiRaja = kehä(RUNKO, .38, .98, .93);
  const nauha = kehä(RUNKO, 1, .985, .94);
  const kansi = kehä(RUNKO, 9.4);
  kuori(pohja, vesiRaja, MAALI.pohja);
  kuori(vesiRaja, nauha, MAALI.nauha);
  kuori(nauha, kansi, MAALI.runko, MAALI.kansi);
  putki([92, 0, -2.0], [100.5, 0, -2.0], 2.8, MAALI.pohja, 1.8);
  putki([100.5, 0, -2.0], [104.8, 0, -1.6], 1.8, MAALI.pohja, .15);

  // Kannen etuseinä kallistuu taakse ja kaartuu samassa linjassa kerroksesta toiseen.
  const muodot = (perä, keula, leveys, z) => kehä([
    [perä, 0], [perä, leveys * .74], [perä + 3, leveys], [keula - 9, leveys],
    [keula - 3, leveys * .82], [keula, leveys * .42], [keula + 1, 0],
  ], z);
  const valipiste = (a, b, t) => a.map((k, i) => k + (b[i] - k) * t);
  const pinta = (k, P, a, b, c, d, vari) =>
    nelio(k, P(a, c), P(b, c), P(b, d), P(a, d), vari);
  const kerrokset = [
    [-94, 78.9, 13.45, 9.4], [-91, 77.65, 13.45, 13.35], [-88, 76.4, 13.37, 17.12],
    [-84, 75.15, 13.28, 20.86], [-84, 73.90, 13.02, 24.62], [-82, 72.65, 12.63, 28.36],
  ];
  for (let kansi = 1; kansi < kerrokset.length; kansi++) {
    const A = muodot(...kerrokset[kansi - 1]), B = muodot(...kerrokset[kansi]);
    const parveke = kansi >= 4;
    for (let i = 0; i < A.length; i++) {
      const j = (i + 1) % A.length;
      const P = (s, h) => valipiste(valipiste(A[i], A[j], s), valipiste(B[i], B[j], s), h);
      const pitkä = i === 2 || i === 9;
      const perä = i < 2 || i > 9;
      const leveys = Math.hypot(A[i][0] - A[j][0], A[i][1] - A[j][1]);
      const n = Math.max(1, Math.round(leveys / (pitkä ? 3.2 : 2.45)));
      if (perä && kansi > 2) {
        pinta(rakenne, P, 0, 1, 0, .13, MAALI.valkea);
        pinta(rakenne, P, 0, 1, .9, 1, MAALI.valkea);
        for (const z of [.19, .34]) putki(P(0, z), P(1, z), .045, MAALI.kaide);
        for (let j = 0; j <= n; j++) putki(P(j / n, .11), P(j / n, .34), .036, MAALI.kaide);
        const sisä = (s, h) => { const [u, v, z] = P(s, h); return [u + 8.5, v * .91, z]; };
        pinta(rakenne, sisä, 0, 1, 0, 1, MAALI.valkea);
        for (let q = 0; q < n; q++) {
          const lasi = (s, h) => { const p = sisä(s, h); p[0] -= .07; return p; };
          pinta(q % 3 ? ikkuna : valot, lasi, (q + .12) / n, (q + .9) / n, .27, .7, q % 3 ? MAALI.lasi : MAALI.lamppu);
        }
        nelio(rakenne, P(0, .12), P(1, .12), sisä(1, .12), sisä(0, .12), MAALI.kansi);
      } else if (pitkä && parveke) {
        pinta(rakenne, P, 0, 1, 0, .22, MAALI.valkea);
        pinta(rakenne, P, 0, 1, .92, 1, MAALI.valkea);
        const sisä = (s, h) => { const [u, v, z] = P(s, h); return [u, v - Math.sign(v) * 1.24, z]; };
        pinta(rakenne, sisä, 0, 1, .2, .92, MAALI.valkea);
        nelio(rakenne, P(0, .21), P(1, .21), sisä(1, .21), sisä(0, .21), MAALI.kansi);
        for (let q = 0; q < n; q++) {
          const a = q / n, b = (q + 1) / n, jaonReuna = a + .055 / n;
          pinta(ikkuna, P, jaonReuna, b - .03 / n, .235, .425, '#65828b');
          nelio(rakenne, P(a, .22), sisä(a, .22), sisä(a, .92), P(a, .92), '#bfc6c3');
          pinta(rakenne, P, a, jaonReuna, .2, .94, MAALI.valkea);
          const lasi = (s, h) => { const [u, v, z] = sisä(s, h); return [u, v + Math.sign(v) * .06, z]; };
          const yö = (q + kansi + i) % 4 === 0;
          pinta(yö ? valot : ikkuna, lasi, a + .16 / n, b - .18 / n, .26, .79, yö ? MAALI.lamppu : MAALI.lasi);
        }
      } else {
        pinta(rakenne, P, 0, 1, 0, 1, MAALI.valkea);
        for (let q = 0; q < n; q++) {
          const lasi = (s, h) => {
            const p = P(s, h);
            if (perä) p[0] -= .085;
            else if (!pitkä) p[0] += .083;
            p[1] += Math.sign(p[1]) * .075;
            return p;
          };
          const yö = (q + i + kansi) % (pitkä ? 4 : 3) === 0;
          const korkea = kansi > 1 || !pitkä;
          pinta(yö ? valot : ikkuna, lasi, (q + .09) / n, (q + .91) / n,
            korkea ? .39 : .49, korkea ? .78 : .73, yö ? MAALI.lamppu : MAALI.lasi);
        }
      }
    }
    if (kansi === kerrokset.length - 1) {
      const keskellä = [0, 0, B[0][2]];
      for (let i = 0; i < B.length; i++) {
        nelio(rakenne, B[i], B[(i + 1) % B.length], keskellä, keskellä, MAALI.katto);
        rakenne.i.length -= 3;
      }
    }
  }

  for (const puoli of [-1, 1]) {
    const kylki = puoli * 14.16;
    laatikko(rakenne, -1.5, kylki, 6.35, 136.5, .15, .29, MAALI.nauha);
    for (let u = -63; u < 63; u += 6.0) {
      const satamaportti = puoli < 0 && u > 49 && u < 60;
      if (satamaportti) continue;
      laatikko(ikkuna, u, puoli * 14.38, 7.79, 3.12, .09, .63, '#18232a');
    }
    if (puoli < 0) {
      laatikko(rakenne, 60.5, -14.21, 6.4, 7.6, .18, 4.12, MAALI.laite);
      laatikko(ikkuna, 60.5, -14.34, 6.4, 7.15, .06, 3.75, '#263740');
      laatikko(valot, 64.4, -14.36, 8.45, .32, .14, .3, MAALI.lamppu);
    }

    for (const u of [-63, -49, -35, -21, -7, 7]) {
      const v = puoli * 13.1;
      const ala = kehä([[-6.7, 0], [-4.7, 1.25], [2.4, 1.32], [5.5, .83], [6.8, 0]], 17.14, 1, 1, u);
      const ylä = kehä([[-6.7, 0], [-4.65, 1.53], [2.6, 1.55], [5.7, .93], [6.8, 0]], 18.18, 1, 1, u);
      for (const r of [ala, ylä]) for (const p of r) p[1] += v;
      for (let i = 0; i < ala.length; i++) {
        const j = (i + 1) % ala.length;
        nelio(rakenne, ala[i], ala[j], ylä[j], ylä[i], MAALI.vene);
        nelio(rakenne, ylä[i], ylä[j], [u, v, 18.61], [u, v, 18.61], MAALI.valkea);
        rakenne.i.length -= 3;
      }
      laatikko(ikkuna, u, v + puoli * 1.39, 18.12, 4.6, .08, .27, MAALI.lasi);
      for (const a of [-4.65, 4.65]) {
        putki([u + a, puoli * 12.25, 16.9], [u + a, puoli * 13, 20.09], .11, MAALI.laite);
        putki([u + a, puoli * 13, 20.09], [u + a, v + puoli * .8, 18.82], .095, MAALI.laite);
      }
    }

    for (const [a, b, v, z] of [[-98, -93, 10.1, 9.4], [78.5, 96, 7.4, 9.4], [-81, 64, 12.23, 28.36]]) {
      const y = puoli * v;
      for (const h of [.52, 1.06]) putki([a, y, z + h], [b, y, z + h], .045, MAALI.kaide);
      for (let u = a; u <= b; u += 3.05) putki([u, y, z], [u, y, z + 1.06], .035, MAALI.kaide);
    }

    laatikko(rakenne, 66, puoli * 11.63, 28.51, 10.5, 5.64, 2.55, MAALI.valkea);
    laatikko(ikkuna, 66, puoli * 14.49, 28.96, 8.6, .075, 1.14, MAALI.lasi);
    laatikko(valot, 71.29, puoli * 11.9, 29.0, .092, 2.92, .91, MAALI.lamppu);
    for (const u of [-83, -49, -13, 31, 74]) {
      laatikko(valot, u, puoli * 13.32, 19.8, .68, .27, .31, MAALI.lamppu);
    }
  }

  const siltaAla = muodot(52, 73.2, 11.25, 27.1);
  const siltaYla = muodot(53, 72.5, 11.75, 31.03);
  kuori(siltaAla, siltaYla, MAALI.valkea, MAALI.katto);
  for (let i = 3; i <= 8; i++) {
    const j = i + 1;
    const lasiPiste = (u, h) => {
      const p = valipiste(valipiste(siltaAla[i], siltaAla[j], u), valipiste(siltaYla[i], siltaYla[j], u), h);
      p[0] += .09;
      p[1] *= 1.008;
      return p;
    };
    for (let n = 0; n < 3; n++) pinta(n === 1 ? valot : ikkuna, lasiPiste, (n + .055) / 3, (n + .945) / 3, .46, .855,
      n === 1 ? MAALI.lamppu : MAALI.lasi);
  }
  const kotelo = (u, z, p, w) => kehä([[-p, 0], [-p, w * .67], [-p * .68, w],
    [p * .62, w], [p, w * .61], [p * 1.04, 0]], z, 1, 1, u);
  kuori(kotelo(-51, 28.32, 11, 6.2), kotelo(-54, 34.55, 8.8, 5.5), MAALI.valkea);
  kuori(kotelo(-54, 34.55, 8.8, 5.5), kotelo(-55.3, 35.7, 7.82, 5.06), MAALI.runko, MAALI.laite);
  for (const [u, v, z] of [[-57, -1.67, 36.2], [-57, 1.67, 36.2], [-53.8, 0, 36.4]]) {
    putki([u + .23, v, 35.45], [u, v, z], .70, MAALI.laite, .63);
  }
  putki([65, 0, 30.75], [61.4, 0, 39], .49, MAALI.valkea, .16);
  putki([65, 0, 33.25], [65, 0, 34.13], 1.18, MAALI.valkea);
  for (const [u, z, w] of [[63.7, 34.9, 6.8], [62.9, 36.3, 5.3], [62.2, 37.6, 3.65]]) {
    putki([u, -w / 2, z], [u, w / 2, z], .09, MAALI.valkea);
    laatikko(rakenne, u, 0, z + .35, .63, w * .67, .27, MAALI.valkea);
  }
  putki([61.4, 0, 39], [61.4, 0, 41], .065, MAALI.kaide, .035);
  laatikko(valot, 61.4, 0, 40.1, .24, .24, .25, MAALI.lamppu);
  laatikko(rakenne, -104.28, 0, 5.9, 1.3, 11.4, 5.32, MAALI.laite);
  laatikko(ikkuna, -105.01, 0, 5.82, .13, 10.7, 4.78, '#374852');
  for (const v of [-5.62, 5.62]) laatikko(valot, -104.93, v, 8.5, .14, .24, .24, MAALI.lamppu);
  laatikko(rakenne, 98.5, 0, 6.4, 1.25, 6.4, 3.65, MAALI.runko);

  // Laiturin puolen köydet painuvat hieman kiinnityspisteiden välissä.
  for (const [u, v, t] of [[-89, -12, .95], [-74, -13, .82], [67, -11, .13], [85, -7.6, .05]]) {
    const [x, y] = LAITURI[0].map((a, i) => a + t * (LAITURI[1][i] - a));
    const dx = x - keski[0], dy = y - keski[1];
    const h = korkeus(x + Y * 3, y - X * 3);
    const b = [X * dx + Y * dy, -Y * dx + X * dy - SIVUSIIRTO + .9,
      Math.max(1.25, (Number.isFinite(h) ? h : 1.9) - vesi + .26)];
    const a = [u, v, 9.65], m = [(u + b[0]) / 2, (v + b[1]) / 2, (a[2] + b[2]) / 2 - .53];
    putki(a, m, .064, MAALI.koysi);
    putki(m, b, .064, MAALI.koysi);
  }

  const origo = piste([0, 0, 0]);
  const lasi = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .36, metalness: .12 });
  const hehku = valaise(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .51 }),
    { oma: 'vec3(.82,.56,.27)' });
  const verkot = [rakenne.verkko(aineet.rakenne, origo), ikkuna.verkko(lasi, origo), valot.verkko(hehku, origo)];
  for (const verkko of verkot.slice(1)) verkko.castShadow = false;
  ryhma.add(...verkot);
}
