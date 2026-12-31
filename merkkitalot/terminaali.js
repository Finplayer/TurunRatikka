// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Havainnekuvat: https://pesark.com/ferry%20terminal%20turku.html ja
// https://www.portofturku.fi/ferry-terminal-turku/terminaali/ (PES-Arkkitehdit / Turun Satama, vain mallinnusviitteinä).
// Työmaakuva: https://www.turku.fi/ajankohtaista/turun-sataman-uuden-matkustajaterminaalin-nimeksi-tulee-fregatti
// (Ramboll CM / Turun kaupunki, lisenssiä ei ilmoitettu). Pohja työn mitoituksesta.
// Pellityksen taitoslinjat, ovenvälit ja S2-kulkusillan toteutus on arvioitu.
import * as THREE from 'three';
import { Kasa, PINTA } from '../aineet.js';
import { valaise } from '../valot.js';

export const id = 'terminaali', keski = [-2486, -1521];

const POHJA = [[-2535.7, -1543], [-2506.9, -1569.1], [-2443.6, -1523.2], [-2443.5, -1468.9], [-2515.1, -1520.8]];
const KATTO = [[-2537.5, -1544.6, 16.6], [-2507.4, -1570.5, 15.6], [-2439.6, -1523.8, 16.65],
  [-2439.5, -1466.2, 16.95], [-2516.8, -1519.6, 15.7]];
const VARI = { vaalea: '#c4c6bf', tumma: '#858e8e', hopea: '#aeb6b6', alakatto: '#8f9491',
  katto: '#696f70', sokkeli: '#868780', karmi: '#626b69', lasi: '#5e747c',
  tummaLasi: '#405862', valoLasi: '#687a7b', teras: '#a5aaa7' };

export function rakenna(ryhma, aineet, korkeus) {
  const rakennus = new Kasa(), lasi = new Kasa(), valoisat = new Kasa();
  // Rakentajalle annetaan vain kohteen oman 500 m maisemaruudun korkeus.
  const maa = (x, y) => {
    if (x < -2500 || x >= -2000 || y < -2000 || y >= -1500) return 1.9;
    const h = korkeus(x, y);
    return Number.isFinite(h) ? h : 1.9;
  };
  const pohjataso = Math.min(...POHJA.map(([x, y]) => maa(x, y)));
  const P = ([x, y, z]) => [x, pohjataso + z, -y];
  const Q = (k, a, b, c, d, vari) => k.nelio(P(a), P(b), P(c), P(d), vari, PINTA.silea);
  const kolmio = (k, a, b, c, vari) => {
    Q(k, a, b, c, c, vari);
    k.i.length -= 3;
  };
  const B = (k, x, y, z, l, w, h, vari, ux = 1, uy = 0) => {
    k.laatikko(P([x, y, z]), [ux * l / 2, 0, -uy * l / 2], [-uy * w / 2, 0, -ux * w / 2], [0, h / 2, 0], vari, PINTA.silea);
  };
  const S = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const putki = (a, b, r, vari, latva = r) => rakennus.putki(P(a), P(b), r, latva, vari, PINTA.silea, 6);
  const kartio = [-2487.5, -1526.4, 16.25];

  // Katto on lähes tasainen. Vinot julkisivut kannattavat sen ulkoreunaa.
  POHJA.forEach((a, i) => {
    const j = (i + 1) % POHJA.length, b = POHJA[j];
    kolmio(rakennus, KATTO[i], KATTO[j], kartio, i % 2 ? '#777b79' : VARI.katto);
    Q(rakennus, [...a, -.42], [...b, -.42], [...b, .34], [...a, .34], VARI.sokkeli);
    if (i === 2) return;

    const alareuna = [...S(a, b, .34), .34], taite = [...S(a, b, .62), 8.6];
    kolmio(rakennus, [...a, .34], alareuna, KATTO[i], VARI.tumma);
    kolmio(lasi, alareuna, taite, KATTO[i], VARI.tummaLasi);
    kolmio(rakennus, taite, KATTO[j], KATTO[i], VARI.vaalea);
    kolmio(rakennus, alareuna, [...b, .34], taite, VARI.vaalea);
    kolmio(rakennus, [...b, .34], KATTO[j], taite, VARI.hopea);
  });

  // Itäpäädyn lasiaulat erottuvat kahden leveän metallinauhan välistä.
  const E = (t, z, ulos = 0) => {
    const [x, y] = S(POHJA[2], POHJA[3], t);
    return [x + ulos, y, z];
  };
  const julkisivu = (k, a, b, alaA, alaB, ylaA, ylaB, vari, syvyys = -2.95) =>
    Q(k, E(a, alaA, syvyys), E(b, alaB, syvyys), E(b, ylaB, syvyys), E(a, ylaA, syvyys), vari);

  julkisivu(lasi, 0, 1, .34, .34, 15.7, 15.7, VARI.lasi);
  for (const [z0, z1] of [[.35, 3.34], [3.51, 6.24], [9.07, 13.47]]) {
    for (let i = 0; i < 27; i++) {
      const t = i / 27, t1 = (i + 1) / 27;
      const k = i > 5 && i < 22 && (i % 5 !== 0 || z0 < 1) ? valoisat : lasi;
      julkisivu(k, t + .0013, t1 - .0013, z0, z0, z1, z1, k === valoisat ? VARI.valoLasi : VARI.tummaLasi, -2.88);
      const [x, y] = E(t, 0, -2.83);
      B(rakennus, x, y, (z0 + z1) / 2, .17, .082, z1 - z0, VARI.karmi);
    }
    const [x, y] = E(.5, 0, -2.85);
    B(rakennus, x, y, z1, .22, 54.2, .13, VARI.karmi);
  }
  Q(rakennus, E(0, 13.12, -3), E(1, 13.48, -3), KATTO[3], KATTO[2], VARI.alakatto);
  Q(rakennus, E(.06, 5.8, -3), E(.77, 5.48, -3), E(.77, 9.02, .25), E(.06, 8.5, 3.2), VARI.alakatto);
  Q(rakennus, E(.06, 8.5, 3.2), E(.77, 9.02, .25), E(.77, 10.02, .18), E(.06, 9.2, 3.13), VARI.vaalea);

  kolmio(rakennus, E(0, .34), E(.24, .34, -1.3), E(.075, 8.48, 3.15), VARI.vaalea);
  kolmio(rakennus, E(.075, 8.48, 3.15), E(.24, .34, -1.3), E(.29, 9.67, .18), VARI.hopea);
  kolmio(rakennus, E(.76, .34), E(1, .34), KATTO[3], VARI.hopea);
  kolmio(rakennus, E(.76, .34), KATTO[3], E(.76, 13.45, -1.15), VARI.vaalea);
  kolmio(rakennus, E(.76, 13.45, -1.15), KATTO[3], E(.65, 13.5, -2.95), VARI.tumma);

  for (const t of [.34, .45, .56, .67]) {
    const [x, y] = E(t, 0, -2.96);
    const kehys = '#9b9e91', tummaKehys = '#636a68';
    B(rakennus, x + .89, y, 3.28, 1.99, 4.65, .21, VARI.teras);
    for (const sivu of [-1, 1]) {
      const yy = y + sivu * 2.03;
      B(rakennus, x - .012, yy, 3.00, .21, .22, .55, tummaKehys);
      putki([x + .029, yy, 3.0], [x + 1.59, yy, 3.18], .045, tummaKehys);
    }
    const sivut = [-1.77, -.87, 0, .87, 1.77];
    for (const d of sivut) B(rakennus, x + .1, y + d, 1.58, .185, .091, 2.45, kehys);
    B(rakennus, x + .13, y, 2.81, .208, 3.68, .14, kehys);
    B(rakennus, x + .38, y, .36, .86, 3.7, .07, VARI.sokkeli);
    for (let i = 0; i + 1 < sivut.length; i++) {
      const a = sivut[i] + .045, b = sivut[i + 1] - .045;
      Q(i % 3 ? valoisat : lasi, [x + .1, y + a, .4], [x + .1, y + b, .4],
        [x + .1, y + b, 2.74], [x + .1, y + a, 2.74], i % 3 ? '#788f92' : '#55707a');
      B(rakennus, x + .18, y + b - .10, 1.43, .06, .048, .36, VARI.teras);
    }
  }
  for (const [x, y, l, w, h] of [[-2475, -1512, 7.1, 1.55, .72], [-2492, -1531, 9.2, 2.3, 1.2], [-2505, -1543, 5.2, 2.6, .76]]) {
    B(rakennus, x, y, 16.22 + h / 2, l, w, h, VARI.tumma);
    for (let i = 1; i < 5; i++) B(rakennus, x + (i / 5 - .5) * l, y - w / 2, 16.54, .086, .09, .27, VARI.karmi);
  }

  // Aukion matalat istutusaltaat, länteen avautuvat penkit ja lipputangot.
  for (const [x, y, leveys] of [[-2423, -1528, 5.2], [-2410, -1491, 5.8], [-2401, -1488, 4.65]]) {
    const z = maa(x, y);
    B(rakennus, x, y, z + .18, 3.35, leveys, .42, '#aaa9a1');
    B(rakennus, x, y, z + .4, 3.18, leveys - .22, .09, '#777d54');
    B(rakennus, x + 1.47, y, z + .52, .69, leveys - .4, .115, '#665d49');
  }   // puut ovat kaupungin ruuduissa (koe/tee_koko_reitti.py, TERMINAALIN_PUUT)
  for (const [x, y, h] of [[-2396, -1497, 11.6], [-2398.2, -1494, 12.3], [-2400.4, -1491, 11.6]]) {
    const z = maa(x, y);
    B(rakennus, x, y, z + .12, .63, .63, .26, '#a0a29b');
    putki([x, y, z + .21], [x, y, z + h], .052, '#e1e2dd');
    B(rakennus, x, y, z + h, .14, .14, .15, '#dedfd7');
  }

  // Katettu kulkusilta. Kulkukansi on vähintään viisi metriä ajopinnan yläpuolella.
  const linja = [[-2523, -1548], [-2552, -1553], [-2582, -1570], [-2618, -1589], [-2629, -1588]];
  const taso = Math.max(10.3, 5.65 + Math.max(...linja.slice(0, -1).map((a, i) => {
    const b = linja[i + 1];
    return Math.max(...Array.from({ length: 11 }, (_, j) => maa(...S(a, b, j / 10)))) - pohjataso;
  })));
  const kaistaleveys = 2.08;
  const poikki = linja.map((a, i) => {
    const e = linja[Math.max(i - 1, 0)], f = linja[Math.min(i + 1, linja.length - 1)];
    const dx = f[0] - e[0], dy = f[1] - e[1], l = Math.hypot(dx, dy);
    return [dy / l, -dx / l];
  });
  const G = (i, puoli, z) => [linja[i][0] + poikki[i][0] * puoli * kaistaleveys,
    linja[i][1] + poikki[i][1] * puoli * kaistaleveys, taso + z];
  for (let i = 0; i < linja.length - 1; i++) {
    const j = i + 1;
    Q(rakennus, G(i, 1, -.58), G(j, 1, -.58), G(j, -1, -.58), G(i, -1, -.58), VARI.alakatto);
    Q(rakennus, G(i, -1, 3.16), G(j, -1, 3.16), G(j, 1, 3.16), G(i, 1, 3.16), VARI.vaalea);
    for (const s of [-1, 1]) {
      const put = (t0, t1, z0, z1, k, vari) => {
        const a = S(G(i, s, z0), G(j, s, z0), t0), b = S(G(i, s, z0), G(j, s, z0), t1);
        const c = S(G(i, s, z1), G(j, s, z1), t1), d = S(G(i, s, z1), G(j, s, z1), t0);
        if (s < 0) Q(k, a, b, c, d, vari);
        else Q(k, b, a, d, c, vari);
      };
      put(0, 1, -.58, .48, rakennus, VARI.hopea);
      put(0, 1, 2.64, 3.16, rakennus, VARI.hopea);
      const n = Math.ceil(Math.hypot(linja[i][0] - linja[j][0], linja[i][1] - linja[j][1]) / 2.27);
      for (let k = 0; k < n; k++) {
        const a = k / n, b = (k + 1) / n;
        put(a, a + .055 / n, .48, 2.64, rakennus, VARI.karmi);
        put(a + .055 / n, b, .48, 2.64, k % 5 ? valoisat : lasi, k % 5 ? VARI.valoLasi : VARI.lasi);
      }
    }
  }
  for (const i of [1, 3]) {
    const [x, y] = linja[i], [dx, dy] = poikki[i];
    for (const s of [-1, 1]) {
      const a = x + s * dx * (kaistaleveys + 1.7), b = y + s * dy * (kaistaleveys + 1.7);
      putki([a, b, maa(a, b) - pohjataso], [a, b, taso - 1.4], .37, VARI.teras);
      putki([a, b, taso - 1.4], G(i, s, -.62), .26, VARI.teras);
    }
  }
  Q(rakennus, G(4, -1, -.58), G(4, 1, -.58), G(4, 1, 3.16), G(4, -1, 3.16), VARI.hopea);

  const origo = P([...keski, 0]);
  const lasiaine = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .16 });
  const valo = valaise(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .41, metalness: .05 }),
    { oma: 'vec3(.54,.38,.20)' });
  const kirkas = valoisat.verkko(valo, origo);
  kirkas.castShadow = false;
  ryhma.add(rakennus.verkko(aineet.rakenne, origo), lasi.verkko(lasiaine, origo), kirkas);
}
