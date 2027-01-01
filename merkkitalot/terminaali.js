// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Havainnekuvat: https://pesark.com/ferry%20terminal%20turku.html ja
// https://www.portofturku.fi/ferry-terminal-turku/terminaali/ (PES-Arkkitehdit / Turun Satama, vain mallinnusviitteinä).
// Työmaakuvat 3/2026 ja 5/2026: https://www.turku.fi/ajankohtaista/turun-sataman-uuden-matkustajaterminaalin-nimeksi-tulee-fregatti
// (Ramboll CM / Turun kaupunki, vain mallinnusviitteinä). Kentän puolella (P3-P4-P0) on levyseinä, jossa kolmion muotoinen ikkuna taittuu
// kulman P4 yli; muilla sivuilla (P0-P3) on lasia kahdessa kerroksessa, terassi ja leveä räystäs. Korkeudet ja räystään leveys on arvioitu kuvista.
import * as THREE from 'three';
import { Kasa, PINTA, arpa } from '../aineet.js';
import { valaise } from '../valot.js';

export const id = 'terminaali', keski = [-2486, -1521];

const POHJA = [[-2535.7, -1543], [-2506.9, -1569.1], [-2443.6, -1523.2], [-2443.5, -1468.9], [-2515.1, -1520.8]];
const RAYSTAS = [5.2, 5.2, 5.2, 2.4, 2], KORKEUS = [16.2, 16.3, 16.9, 16.7, 15.9];   // räystään leveys sivuittain ja katon korkeus kulmittain
const LASI_YLA = 14.4, TERASSI = 9.6, VALI = 6.4;
const VARI = { levy: '#eceeee', levy2: '#dcdfe0', alakatto: '#efebe4', katto: '#c9cccc', hopea: '#aeb6b6', vaalea: '#c4c6bf',
  sokkeli: '#868780', karmi: '#565f60', lasi: '#7e8d90', tummaLasi: '#5d6e74', valoLasi: '#93a0a2', teras: '#a5aaa7', puu: '#e6cda6' };

// Alumiinilevyn pinta: saumat 1,2 x 2,4 m:n levyjen välissä, rei'itetyssä myös tiheät pienet reiät. Kuva on 4,8 m leveä.
function levykuva(reiat) {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const x = c.getContext('2d'), satu = arpa(reiat ? 71 : 37), M = 1024 / 4.8;
  x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const v = 240 + satu() * 7 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i * 256, j * 512, 256, 512); }
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${satu() < .5 ? '255,255,255' : '120,125,130'},.05)`; x.fillRect(satu() * 1024, 0, 1 + satu() * 5, 1024); }
  if (reiat) {
    x.fillStyle = 'rgba(70,76,80,.42)';
    for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) if (i % 16 && j % 32 && satu() < .86) x.fillRect(i * 16 - 3, j * 16 - 3, 6, 6);
  }
  x.fillStyle = 'rgba(90,96,100,.55)';
  for (let i = 0; i < 4; i++) x.fillRect(i * 256 - 1, 0, 3, 1024);
  for (let j = 0; j < 2; j++) x.fillRect(0, j * 512 - 1, 1024, 3);
  x.fillRect(1022, 0, 2, 1024); x.fillRect(0, 1022, 1024, 2);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 4.8, 1 / 4.8);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function rakenna(ryhma, aineet, korkeus) {
  const rakennus = new Kasa(), lasi = new Kasa(), valoisat = new Kasa(), levy = new Kasa(), reika = new Kasa();
  // Rakentajalle annetaan vain kohteen oman 500 m maisemaruudun korkeus.
  const maa = (x, y) => {
    if (x < -2500 || x >= -2000 || y < -2000 || y >= -1500) return 1.9;
    const h = korkeus(x, y);
    return Number.isFinite(h) ? h : 1.9;
  };
  const pohjataso = Math.min(...POHJA.map(([x, y]) => maa(x, y)));
  const P = ([x, y, z]) => [x, pohjataso + z, -y];
  const Q = (k, a, b, c, d, vari, uv = null, laji = PINTA.silea) => k.nelio(P(a), P(b), P(c), P(d), vari, laji, uv);
  const kolmio = (k, a, b, c, vari, uv = null) => { Q(k, a, b, c, c, vari, uv && [...uv, uv[2]]); k.i.length -= 3; };
  const B = (k, x, y, z, l, w, h, vari, ux = 1, uy = 0, laji = PINTA.silea) => {
    k.laatikko(P([x, y, z]), [ux * l / 2, 0, -uy * l / 2], [-uy * w / 2, 0, -ux * w / 2], [0, h / 2, 0], vari, laji);
  };
  const S = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const putki = (a, b, r, vari, latva = r) => rakennus.putki(P(a), P(b), r, latva, vari, PINTA.silea, 6);

  // Sivut: s = metriä alkukulmasta (ulkoa katsottuna vasemmalta oikealle), u = metriä seinästä ulospäin
  const SIVU = POHJA.map((a, i) => {
    const b = POHJA[(i + 1) % 5], L = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [e[1], -e[0]];
    return { L, e, n, p: (s, z, u = 0) => [a[0] + e[0] * s + n[0] * u, a[1] + e[1] * s + n[1] * u, z] };
  });
  // kahden vierekkäisen sivun ulospäin siirrettyjen linjojen leikkaus kulmassa i
  const kulma = (i, ua, ub, z) => {
    const A = SIVU[(i + 4) % 5], C = SIVU[i], D = A.e[0] * C.n[0] + A.e[1] * C.n[1], m = (ub - ua * (A.n[0] * C.n[0] + A.n[1] * C.n[1])) / D;
    return [POHJA[i][0] + A.n[0] * ua + A.e[0] * m, POHJA[i][1] + A.n[1] * ua + A.e[1] * m, z];
  };
  const K = POHJA.map((_, i) => kulma(i, RAYSTAS[(i + 4) % 5], RAYSTAS[i], KORKEUS[i]));
  // levykolmio tai -nelikulmio sivulla i: saumat kulkevat sivun suunnassa
  const uv = (i, q) => { const { e, n } = SIVU[i], [x, y] = POHJA[i], dx = q[0] - x, dy = q[1] - y; return [dx * e[0] + dy * e[1], q[2] + (dx * n[0] + dy * n[1]) * .6]; };
  const L3 = (k, i, a, b, c, vari) => kolmio(k, a, b, c, vari, [a, b, c].map(q => uv(i, q)));

  // Katto: viisi loivaa lapetta, ohut reuna ja kolmion muotoinen kattoikkuna
  const harja = [-2488, -1523, 17.7], reuna = .34;
  K.forEach((a, i) => {
    const b = K[(i + 1) % 5], ua = [a[0], a[1], a[2] + reuna], ub = [b[0], b[1], b[2] + reuna];
    kolmio(levy, ua, ub, harja, VARI.katto, [ua, ub, harja].map(q => [q[0], q[1]]));
    Q(rakennus, a, b, ub, ua, '#d5d8d8');
    Q(rakennus, SIVU[i].p(0, -.5, .06), SIVU[i].p(SIVU[i].L, -.5, .06), SIVU[i].p(SIVU[i].L, .3, .06), SIVU[i].p(0, .3, .06), VARI.sokkeli, null, PINTA.betoni);
  });
  { const a = [-2494, -1528, 17.3], b = [-2482.5, -1524.5, 17.3], c = [-2489, -1515.5, 17.3], h = [-2487, -1523.5, 19.3];
    kolmio(lasi, a, b, h, VARI.tummaLasi); kolmio(levy, b, c, h, VARI.levy, [b, c, h].map(q => [q[0], q[1]])); kolmio(levy, c, a, h, VARI.levy2, [c, a, h].map(q => [q[0], q[1]])); }

  // Levyseinä kentän ja altaan puolella. Seinä kallistuu ulos räystään kärkiä kohti.
  const seina = (i, s, z, u = 0) => {   // piste kaltevalla seinällä
    const { L, n, p } = SIVU[i], t = s / L, yla = S(K[i], K[(i + 1) % 5], t), ala = p(s, 0), q = S(ala, yla, z / yla[2]);
    return [q[0] + n[0] * u, q[1] + n[1] * u, z];
  };
  const ylaZ = (i, s) => KORKEUS[i] + (KORKEUS[(i + 1) % 5] - KORKEUS[i]) * s / SIVU[i].L;
  const KARKI = 4.9, SYV = -.55;
  for (const [i, ikkuna] of [[3, s => (s / SIVU[3].L - .56) / .44], [4, s => 1 - s / SIVU[4].L / .44]]) {
    const { L } = SIVU[i], raja = i === 3 ? .56 * L : .44 * L, N0 = Math.round((i === 3 ? raja : L - raja) / 2.4), N1 = Math.round((i === 3 ? L - raja : raja) / 1.5), sarakkeet = [];
    const lisaa = (a, b, n) => { for (let k = 0; k < n; k++) sarakkeet.push([a + (b - a) * k / n, a + (b - a) * (k + 1) / n]); };
    if (i === 3) { lisaa(0, raja, N0); lisaa(raja, L, N1); } else { lisaa(0, raja, N1); lisaa(raja, L, N0); }
    const pala = (k, s0, s1, a0, a1, y0, y1, vari, u = 0) => Q(k, seina(i, s0, a0, u), seina(i, s1, a1, u), seina(i, s1, y1, u), seina(i, s0, y0, u), vari, [[s0, a0], [s1, a1], [s1, y1], [s0, y0]]);
    for (const [s0, s1] of sarakkeet) {
      const m = (s0 + s1) / 2, z0 = ylaZ(i, s0), z1 = ylaZ(i, s1);
      if (ikkuna(m) <= 0) { pala(reika, s0, s1, 0, 0, z0, z1, VARI.levy); continue; }
      const Y = LASI_YLA, a0 = Y - (Y - KARKI) * Math.max(0, ikkuna(s0)), a1 = Y - (Y - KARKI) * Math.max(0, ikkuna(s1));
      pala(reika, s0, s1, 0, 0, a0, a1, VARI.levy); pala(reika, s0, s1, Y, Y, z0, z1, VARI.levy);
      pala(valoisat, s0, s1, a0, a1, Y, Y, VARI.tummaLasi, SYV);
      Q(rakennus, seina(i, s0, a0), seina(i, s1, a1), seina(i, s1, a1, SYV), seina(i, s0, a0, SYV), VARI.hopea);
      Q(rakennus, seina(i, s0, Y, SYV), seina(i, s1, Y, SYV), seina(i, s1, Y), seina(i, s0, Y), VARI.karmi);
      if (Y - a0 > .3) pala(rakennus, s0 - .05, s0 + .05, a0, a0, Y, Y, VARI.karmi, SYV + .06);
    }
    pala(rakennus, i === 3 ? L - .12 : 0, i === 3 ? L : .12, 0, 0, KARKI, KARKI, VARI.karmi, .03);   // sauma kulmassa
    // matalat ikkunat ja ovet [alku, loppu, ala, ylä, ruutuja]
    for (const [a, b, z0, z1, r] of i === 3 ? [[6, 22.5, .9, 3.2, 8], [24, 25.2, .05, 2.5, 1], [59.5, 66.4, 4.7, 6.7, 5], [69, 70.5, 2.4, 4.4, 1], [60.5, 65, .05, 3.1, 0], [50.5, 52, .05, 2.4, 0]] : [[11.5, 15.6, .05, 3.3, 0], [19, 20.1, .05, 2.4, 0]]) {
      pala(rakennus, a - .12, b + .12, Math.max(.02, z0 - .12), Math.max(.02, z0 - .12), z1 + .12, z1 + .12, VARI.karmi, .03);
      if (!r) { pala(rakennus, a, b, z0, z0, z1, z1, '#8d9698', .05); for (let z = z0 + .55; z < z1 - .2; z += .55) pala(rakennus, a, b, z, z, z + .03, z + .03, '#6d7678', .06); }
      else for (let j = 0; j < r; j++) { const w = (b - a) / r; pala(valoisat, a + j * w + .05, a + (j + 1) * w - .05, z0, z0, z1, z1, VARI.tummaLasi, .05); }
    }
  }

  // Lasisivut: kaksi lasivyötä, välissä välipohja, päällä leveä räystään alapinta
  const karki1 = kulma(1, 3.6, 3.6, 10.1), karki2 = kulma(2, 3.6, 3.6, 10.4);
  const ALKU = .2 * SIVU[0].L, LOPPU = .65 * SIVU[2].L;   // tästä kulmaan P0 / P3 on umpinainen levy
  const kaide = (a, b) => {
    const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4)), y = (q, h) => [q[0], q[1], q[2] + h];
    for (let j = 0; j <= n; j++) { const q = S(a, b, j / n); putki(y(q, 0), y(q, 1.02), .025, VARI.teras); }
    putki(y(a, 1.06), y(b, 1.06), .05, '#a98a62'); putki(y(a, .55), y(b, .55), .015, VARI.teras);
  };
  for (const [i, s0, s1] of [[0, ALKU, SIVU[0].L], [1, 0, SIVU[1].L], [2, 0, LOPPU]]) {
    const { p, e, L } = SIVU[i], n = Math.round((s1 - s0) / 1.9);
    const F = (k, a, b, z0, z1, vari, u = 0, laji = PINTA.silea) => Q(k, p(a, z0, u), p(b, z0, u), p(b, z1, u), p(a, z1, u), vari, null, laji);
    F(rakennus, s0, s1, .3, LASI_YLA, VARI.karmi, -.06);
    F(levy, s0, s1, VALI, TERASSI, VARI.levy2, .02);
    for (const [z0, z1, jako] of [[.35, VALI, 3.3], [TERASSI, LASI_YLA, 0]]) for (let j = 0; j < n; j++) {
      const a = s0 + (s1 - s0) * j / n + .045, b = s0 + (s1 - s0) * (j + 1) / n - .045, k = j * 7 % 5 ? valoisat : lasi, v = k === lasi ? VARI.lasi : VARI.valoLasi;
      if (jako) { F(k, a, b, z0, jako - .05, v); F(k, a, b, jako + .05, z1, v); } else F(k, a, b, z0, z1, v);
      const [x, y] = p(a - .045, 0, .07); B(rakennus, x, y, (z0 + z1) / 2, .07, .2, z1 - z0, '#8f9899', ...e);
    }
    const a = i === 0 ? p(s0, LASI_YLA) : p(0, LASI_YLA), b = p(s1, LASI_YLA), ka = K[i], kb = K[(i + 1) % 5];
    L3(levy, i, a, b, kb, VARI.alakatto); L3(levy, i, a, kb, ka, VARI.alakatto);
  }

  // Umpinaiset päädyt, joista taite nousee katon terävään kärkeen
  {
    const { p, L } = SIVU[2], A = p(LOPPU, LASI_YLA, .14), Bb = p(LOPPU, 0, .14), C = p(L, 0);
    L3(reika, 2, A, Bb, C, VARI.levy); L3(reika, 2, A, C, K[3], VARI.levy2);
    const { p: p0 } = SIVU[0], A0 = p0(ALKU, LASI_YLA, .14), B0 = p0(ALKU, 0, .14), C0 = p0(0, 0);
    L3(reika, 0, C0, B0, A0, VARI.levy); L3(reika, 0, C0, A0, K[0], VARI.levy2);
  }

  // Terassien taitellut kaiteet: itäsivu, eteläsivu ja niiden väliset portaat
  {
    const { p } = SIVU[2], r0 = p(LOPPU, VALI - .05, .12), r1 = p(LOPPU, TERASSI, .12), c = p(0, VALI + .2);
    L3(levy, 2, karki2, r0, r1, VARI.levy); L3(levy, 2, c, r0, karki2, VARI.alakatto);
    kolmio(rakennus, karki2, r1, p(0, TERASSI), '#a7a79f'); kaide(karki2, r1);
    const { p: q, L } = SIVU[0], l0 = q(ALKU, VALI - .05, .12), l1 = q(ALKU, TERASSI, .12), d = q(L, VALI + .2);
    L3(levy, 0, l0, karki1, l1, VARI.levy); L3(levy, 0, l0, d, karki1, VARI.alakatto);
    kolmio(rakennus, l1, karki1, q(L, TERASSI), '#a7a79f'); kaide(l1, karki1);
  }
  {
    const { p, L } = SIVU[1], f = (t, z, u) => p(t * L, z, u);
    const a = f(.17, 9.5, 1.5), d = f(.48, .3, .7), c = f(0, VALI + .2, 0), b = f(.37, 9.6, 1.5), g = f(.8, .3, .7), h = f(.94, .3, .3), c2 = f(1, VALI + .2, 0);
    L3(levy, 1, karki1, c, a, VARI.levy2); L3(levy, 1, c, d, a, VARI.levy);
    Q(levy, d, f(.48, .3, 0), f(.17, 9.5, 0), a, VARI.alakatto);
    L3(levy, 1, b, g, karki2, VARI.levy); L3(levy, 1, g, h, karki2, VARI.levy2); L3(levy, 1, h, c2, karki2, VARI.alakatto);
    Q(levy, f(.8, .3, 0), g, b, f(.37, 9.6, 0), VARI.alakatto);
    Q(rakennus, karki1, a, f(.17, TERASSI - .1, 0), f(0, TERASSI, 0), '#a7a79f'); Q(rakennus, b, karki2, f(1, TERASSI, 0), f(.37, TERASSI, 0), '#a7a79f');
    kaide(karki1, a); kaide(b, karki2);
    // portaat lasin takana: porraslinja ja askelmien reunat
    for (let j = 0; j < 30; j++) { const t = .2 + .31 * j / 30, z = 9.1 - 8.8 * j / 30; Q(rakennus, f(t, z - .75, .1), f(t + .0104, z - .75, .1), f(t + .0104, z, .1), f(t, z, .1), '#d2d3cf'); }
  }

  // Sisäänkäynnit ja puinen seinä niiden vieressä
  {
    const { p, e, n } = SIVU[2], L = SIVU[2].L, w = (t0, t1) => Q(rakennus, p(t0 * L, .35, .1), p(t1 * L, .35, .1), p(t1 * L, 3.25, .1), p(t0 * L, 3.25, .1), VARI.puu, null, PINTA.puu);
    w(.515, .645); w(.1, .17);
    for (const t of [.05, .385, .465]) {
      const s = t * L, kehys = '#c9cac4', C = (ds, u, z, l, syv, h, vari) => { const [x, y] = p(s + ds, 0, u); B(rakennus, x, y, z, l, syv, h, vari, ...e); };
      C(0, .95, 3.2, 4.4, 1.9, .2, kehys); for (const k of [-2.1, 2.1]) C(k, .95, 1.6, .16, 1.9, 3.1, kehys);
      C(0, .9, .33, 4.4, 2, .06, VARI.sokkeli);
      for (const k of [-1.9, -.95, 0, .95, 1.9]) C(k, 1.5, 1.6, .09, .1, 2.6, VARI.teras);
      C(0, 1.5, 2.95, 4.0, .1, .14, VARI.teras);
      for (let k = 0; k < 4; k++) { const a = s - 1.85 + k * .95; Q(valoisat, p(a, .4, 1.5), p(a + .85, .4, 1.5), p(a + .85, 2.85, 1.5), p(a, 2.85, 1.5), '#8ea2a6'); C(-1.1 + k * .95, 1.58, 1.4, .05, .05, .5, VARI.teras); }
    }
  }

  // Aukion matalat istutusaltaat kukkineen, penkit ja lipputangot. maa() on korkeus merenpinnasta, joten pohjataso vähennetään.
  const satu = arpa(412);
  for (const [x, y, leveys] of [[-2423, -1528, 6.4], [-2410, -1491, 7], [-2401, -1488, 5.6]]) {
    const z = maa(x, y) - pohjataso, syv = 4.2;
    B(rakennus, x, y, z + .1, syv, leveys, .5, '#aaa9a1', 1, 0, PINTA.betoni);
    B(rakennus, x, y, z + .33, syv - .3, leveys - .3, .08, '#4f5a34', 1, 0, PINTA.nurmi);
    B(rakennus, x + syv / 2 + .32, y, z + .42, .5, leveys * .6, .09, '#8d7049', 1, 0, PINTA.puu);
    for (const k of [-.25, .25]) B(rakennus, x + syv / 2 + .32, y + k * leveys, z + .17, .4, .12, .42, '#7d8180');
    for (let j = 0; j < 64; j++) {
      const a = x + (satu() - .5) * (syv - 1), b = y + (satu() - .5) * (leveys - 1), r = .26 + satu() * .2, h = .22 + satu() * .3, m = satu(), v = m < .45 ? '#8fa85c' : m < .75 ? '#a78fd0' : m < .9 ? '#e3c552' : '#b7c77a';
      rakennus.putki(P([a, b, z + .34]), P([a, b, z + .34 + h]), r * .8, r, '#7f9a50', PINTA.nurmi, 6);
      rakennus.putki(P([a, b, z + .34 + h]), P([a, b, z + .46 + h * 1.5]), r, r * .25, v, PINTA.nurmi, 6, true);
    }
  }   // puut ovat kaupungin ruuduissa (koe/tee_koko_reitti.py, TERMINAALIN_PUUT)
  for (const [x, y, h] of [[-2396, -1497, 11.6], [-2398.2, -1494, 12.3], [-2400.4, -1491, 11.6]]) {
    const z = maa(x, y) - pohjataso;
    B(rakennus, x, y, z + .12, .63, .63, .26, '#a0a29b', 1, 0, PINTA.betoni);
    putki([x, y, z + .21], [x, y, z + h], .075, '#e1e2dd', .045);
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
  const lasiaine = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .16, metalness: .45, envMapIntensity: 1.1 });
  const valo = valaise(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .16, metalness: .4, envMapIntensity: 1.1 }),
    { oma: 'vec3(.54,.38,.20)' });
  lasiaine.userData.oma = []; valo.userData.oma = [];
  const kirkas = valoisat.verkko(valo, origo);
  kirkas.castShadow = false;
  ryhma.add(rakennus.verkko(aineet.rakenne, origo), lasi.verkko(lasiaine, origo), kirkas);
  for (const [k, reiat] of [[levy, false], [reika, true]]) {
    const kuva = levykuva(reiat), aine = valaise(new THREE.MeshStandardMaterial({ vertexColors: true, map: kuva, roughness: .46, metalness: .22, envMapIntensity: 1.7 }));
    aine.userData.oma = [kuva];
    const m = k.verkko(aine, origo); m.geometry.setAttribute('uv', m.geometry.getAttribute('uv0')); ryhma.add(m);
  }
}
