// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Satamakentän jonokaistat sekä laitureiden S1 ja S2 reunat: reunapalkki, lepuuttajat ja pollarit.
// Paikat on mitattu sataman aluekartasta (noin 10 m), kaistojen määrä on kartasta ja leveys laskettu siitä. Laitureiden viivat ovat samat kuin koe/satama.py:ssä.
import { Kasa, PINTA } from '../aineet.js';

const KENTTA = [[-2412, -1206], [-2308, -1361], [-2475, -1486], [-2539, -1390], [-2496, -1256]], KAISTOJA = 48, S = [.8, .6], N = [-.6, .8];
const REUNAT = [ // vesi on kulkusuunnan vasemmalla puolella
  [[-2612, -1507], [-2645, -1531], [-2737, -1589], [-2746, -1592], [-2754, -1588], [-2756, -1580], [-2752, -1574], [-2606, -1472], [-2536, -1217], [-2565, -1203], [-2565, -1112]],
  [[-2697, -1744], [-2718, -1731], [-2722, -1721], [-2594, -1550], [-2612, -1507]],
];
const K = (x, y, z) => [x, z, -y];

// Jokainen maisemaruutu piirtää oman osansa, koska maan korkeus tunnetaan vain ruudun sisällä.
export const satamaviivat = keski => ({ keski, rakenna(ryhma, aineet, korkeus, vesi) {
  const oma = (x, y) => Math.floor(x / 500) === Math.floor(keski[0] / 500) && Math.floor(y / 500) === Math.floor(keski[1] / 500);
  const viivat = new Kasa(), k = new Kasa(), maa = (x, y) => korkeus(x, y) ?? 1.9;
  const viiva = (a, b, l, vari) => { // viiva seuraa maata neljän metrin välein
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 4)), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], o = [-u[1] * l / 2, u[0] * l / 2];
    const p = (t, m) => { const x = a[0] + u[0] * L * t + o[0] * m, y = a[1] + u[1] * L * t + o[1] * m; return K(x, y, maa(x, y) + .03); };
    for (let i = 0; i < n; i++) if (oma(a[0] + u[0] * L * (i + .5) / n, a[1] + u[1] * L * (i + .5) / n)) viivat.nelio(p(i / n, -1), p((i + 1) / n, -1), p((i + 1) / n, 1), p(i / n, 1), vari);
  };
  const v = KENTTA.map(q => q[0] * N[0] + q[1] * N[1]), alku = Math.min(...v) + 2, vali = (Math.max(...v) - 2 - alku) / KAISTOJA, paat = [];
  for (let i = 0; i <= KAISTOJA; i++) {
    const w = alku + i * vali, t = [];
    KENTTA.forEach((a, j) => { const b = KENTTA[(j + 1) % KENTTA.length], c = v[j] - w, d = v[(j + 1) % KENTTA.length] - w; if (c * d < 0) { const f = c / (c - d); t.push((a[0] + (b[0] - a[0]) * f) * S[0] + (a[1] + (b[1] - a[1]) * f) * S[1]); } });
    if (t.length < 2) continue;
    const a = Math.min(...t) + 5, b = Math.max(...t) - 5, P = s => [S[0] * s + N[0] * w, S[1] * s + N[1] * w]; if (b - a < 12) continue;
    viiva(P(a), P(b), .16, i % 8 ? '#d9d9d2' : '#d8b63a'); paat.push(P(a), P(b));
  }
  for (const m of [0, 1]) for (let i = m; i + 2 < paat.length; i += 2) viiva(paat[i], paat[i + 2], .3, '#d9d9d2');   // pysähtymisviivat
  if (viivat.i.length) { const m = viivat.verkko(aineet.merkki); m.castShadow = false; ryhma.add(m); }

  for (const R of REUNAT) for (let j = 0; j + 1 < R.length; j++) {
    const [a, b] = [R[j], R[j + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], ulos = [-u[1], u[0]], n = Math.max(1, Math.round(L / 6));
    for (let i = 0; i < n; i++) { // betoninen reunapalkki ja muuri veteen asti
      const q = t => [a[0] + u[0] * L * t, a[1] + u[1] * L * t], c = q((i + .5) / n).map((q, j) => q + ulos[j] * 1.1); if (!oma(c[0], c[1])) continue;
      const z = Math.max(1.6, maa(c[0] - ulos[0] * 4.5, c[1] - ulos[1] * 4.5)), h = L / n / 2 + .15;
      k.laatikko(K(c[0], c[1], (z + .16 + vesi - 1) / 2), [u[0] * h, 0, -u[1] * h], [0, (z + .16 - vesi + 1) / 2, 0], [-ulos[0] * 1.3, 0, ulos[1] * 1.3], '#a7a59d', PINTA.betoni);
      if (L > 25 && i % 2) { const f = [c[0] + ulos[0] * 1.55, c[1] + ulos[1] * 1.55]; k.laatikko(K(f[0], f[1], (z + vesi) / 2), [u[0] * .55, 0, -u[1] * .55], [0, (z - vesi) / 2 - .1, 0], [-ulos[0] * .3, 0, ulos[1] * .3], '#23262a'); }
      if (L > 25 && i % 4 === 0) { const f = [c[0] - ulos[0] * .2, c[1] - ulos[1] * .2]; k.putki(K(f[0], f[1], z + .1), K(f[0], f[1], z + .7), .2, .24, '#d8b63a', 0, 8, true); }
    }
  }
  if (k.i.length) ryhma.add(k.verkko(aineet.rakenne));
} });
