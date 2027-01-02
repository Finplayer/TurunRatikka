// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Radanvarren kadut oikeina pintoina: ajokaistat, reunakivet, erotuskaistat, pyörätiet, jalkakäytävät ja tiemerkinnät.
// Leveydet tulevat reitin tiedoista (koe/katuprofiilit.json, omat profiilit metreittäin radan keskeltä ulospäin).
import { PINTA } from './aineet.js';

const RATA = 3.02;                       // radan pinnan reuna radan keskeltä
const TASO = -.07, AJO = .02, KIVI = .065, NOUSU = .10;   // m: maa kiskosta; ajoradan, ratakaistan ja jalkakäytävän korkeus maasta
const V = { asfaltti: '#515356', nupu: '#8d8880', erotus: '#9a958b', laatta: '#aaa69d', pyora: '#8b5346', reuna: '#c0bcb2', valkoinen: '#e2e0d8', multa: '#4a3d30', nurmi: '#53662f' };
const YLOS = [0, 1, 0], YLOS4 = [YLOS, YLOS, YLOS, YLOS];
const sekoita = (a, b, t) => a + (b - a) * t;

export function teeKadut(d, rata, askeleet) {
  const K = d.katu;
  if (!K) return { piirra() {}, suojatiet: [] };
  const P = (s, sivu, h) => { const q = rata.kohta(s, sivu); q[1] += h; return q; };
  const osuus = s => K.osuudet.findIndex(([a, b]) => s >= a - .01 && s <= b + .01);
  function reunat(s, m) { // m = 1 oikea, -1 vasen: etäisyydet radan keskeltä
    const t = m > 0 ? K.oikea : K.vasen; let i = 1; while (i < t.length - 1 && t[i][0] < s) i++;
    const [a, b] = [t[i - 1], t[i]], u = Math.max(0, Math.min(1, (s - a[0]) / (b[0] - a[0]))), ulos = [];
    for (let k = 1, e = 0; k < 7; k++) ulos.push(e += sekoita(a[k], b[k], u));
    return ulos;
  }
  const ND = K.korko_d.length, NP = ND / 2, D = [...K.korko_d.slice(0, NP), -9.6, 9.6, ...K.korko_d.slice(NP)];
  function maa(s, sivu) { // maan korkeus kiskosta sivusuunnassa
    const o = osuus(s); if (o < 0) return TASO;
    const [a, b] = K.osuudet[o], h = K.korko[o], n = h.length / ND - 1, u = Math.max(0, Math.min(n - 1e-4, (s - a) / 4)), i = Math.floor(u), t = u - i;
    const arvo = k => k === NP || k === NP + 1 ? 0 : sekoita(h[i * ND + (k > NP ? k - 2 : k)], h[(i + 1) * ND + (k > NP ? k - 2 : k)], t) / 100;
    const x = Math.max(D[0], Math.min(D[ND + 1] - 1e-4, sivu)); let k = 0; while (x >= D[k + 1]) k++;
    return TASO + sekoita(arvo(k), arvo(k + 1), (x - D[k]) / (D[k + 1] - D[k]));
  }
  const puolella = (p, m) => !p || (p === 'o') === (m > 0);   // liittymä voi olla vain toisella puolella
  const risteys = (s, m) => K.risteykset.some(([a, b, p]) => s > a && s < b && (!m || puolella(p, m))), ylitys = s => K.suojatiet.some(([a, b]) => s > a && s < b);
  const alas = [...K.suojatiet, ...K.risteykset, ...K.osuudet.flatMap(([a, b]) => [[a - 9, a], [b, b + 9]])];
  const nousu = s => NOUSU * Math.max(0, Math.min(1, ...alas.map(([a, b]) => Math.max(a - s, s - b) / 1.2)));   // reunakivi laskee ylityspaikoissa
  const kate = (s, m, alue) => K.alueet.find(([a, b, p, x]) => x === alue && s > a && s < b && puolella(p, m))?.[4];   // n = nurmi, a = asfaltti, muuten kiveys
  const kaksi = s => K.kaksisuunta.some(([a, b]) => s >= a && s <= b);
  const rajat = [...new Set([...alas.flatMap(([a, b]) => [a - 1.2, a, b, b + 1.2]), ...K.osuudet.flat(), ...K.alueet.flatMap(([a, b]) => [a, b])])].sort((a, b) => a - b);
  // osuuksien päät, joissa kääntyvä risteys; merkinnät niihin
  const kaistoja = (s, m) => { const e = reunat(s, m); const w = e[1] - e[0]; return w > 9.3 ? 3 : w > 5.4 ? 2 : 1; };

  function pinnat(k, a, b) {
    const v = [a, ...rajat.filter(r => r > a && r < b), b], uv = (x, s) => [x, s - a];
    for (let n = 1; n < v.length; n++) {
      const l = askeleet(v[n - 1], v[n]), keski = (v[n - 1] + v[n]) / 2, Y = ylitys(keski);
      for (const m of [-1, 1]) {
        const R = risteys(keski, m), vieri = kate(keski, m, 'r'), vali = kate(keski, m, 'e');
        const taso = (s0, s1, x0, x1, y0, y1, h0, h1, vari, laji) => { // sisä- ja ulkoreuna kohdissa s0 ja s1
          if (Math.max(x1 - x0, y1 - y0) < .02) return;
          const q = [[s0, x0, h0], [s0, x1, h0], [s1, y1, h1], [s1, y0, h1]]; if (m < 0) q.reverse();
          const [i, j, g, f] = q; k.nelio(...[i, j, g, f].map(([s, x, h]) => P(s, m * x, maa(s, m * x) + h)), vari, laji, q.map(([s, x]) => uv(m * x, s)), YLOS4);
        };
        const pysty = (s0, s1, x0, x1, ala, yla0, yla1, ulos) => { // reunakiven kylki; ulos = -1 kohti rataa
          const q = [[s0, x0, ala], [s1, x1, ala], [s1, x1, yla1], [s0, x0, yla0]], N = rata.suunta(s0), w = m * ulos, nor = [-N[1] * w, 0, N[0] * w];
          if (w < 0) q.reverse();
          k.nelio(...q.map(([s, x, h]) => P(s, m * x, maa(s, m * x) + h)), V.reuna, PINTA.graniitti, q.map(([s, , h]) => [s - a, h]), [nor, nor, nor, nor]);
        };
        let ed = null;
        for (const s of l) {
          const e = reunat(s, m), y = AJO + nousu(s);
          if (ed) {
            const [s0, E, y0] = ed, T = (i, j, h0, h1, vari, laji, p = 0) => {
              const w = Math.max(E[j] - E[i], e[j] - e[i]), osia = Math.max(1, Math.ceil(w / 3));
              for (let o = 0; o < osia; o++) taso(s0, s, sekoita(E[i] + p, E[j], o / osia), sekoita(E[i] + p, E[j], (o + 1) / osia), sekoita(e[i] + p, e[j], o / osia), sekoita(e[i] + p, e[j], (o + 1) / osia), h0, h1, vari, laji);
            };
            const A = [V.asfaltti, PINTA.asfaltti], N = [V.nupu, PINTA.nupukivi], L = [V.laatta, PINTA.laatta], G = [V.nurmi, PINTA.nurmi], tie = Math.max(E[2] - E[0], e[2] - e[0]) > .05;
            // ratakaista radan pinnan reunasta ajorataan
            if (Math.max(E[0], e[0]) > RATA + .05) taso(s0, s, RATA, E[0], RATA, e[0], KIVI, KIVI, ...(R ? A : Y ? vieri === 'n' ? L : A : vieri === 'n' ? G : vieri === 'a' ? A : N));
            if (tie) pysty(s0, s, E[0], e[0], AJO - .02, KIVI, KIVI, 1);
            if (R) { T(0, 5, AJO, AJO, ...A); }
            else {
              T(0, 1, AJO, AJO, ...A); T(1, 2, AJO, AJO, ...N);
              if (tie) pysty(s0, s, E[2], e[2], AJO - .02, y0, y, -1);
              taso(s0, s, E[2], E[2] + .14, e[2], e[2] + .14, y0, y, V.reuna, PINTA.graniitti);
              T(2, 3, y0, y, ...(Y ? L : vali === 'n' ? G : [V.erotus, PINTA.nupukivi]), .14);
              const p = [E, e].map(q => Math.max(q[3], q[2] + .14));   // pyörätie alkaa reunakiven takaa
              taso(s0, s, p[0], E[4], p[1], e[4], y0, y, V.pyora, PINTA.asfaltti);
              taso(s0, s, E[4], E[4] + .12, e[4], e[4] + .12, y0, y, V.reuna, PINTA.graniitti);
              T(4, 5, y0, y, V.laatta, PINTA.laatta, .12);
            }
            pysty(s0, s, E[5], e[5], -.3, y0, y, 1);
          }
          ed = [s, e, y];
        }
        // osuuden pää: reuna maahan asti
        for (const [q, w] of K.osuudet.flatMap(([o, p]) => [[o, -1], [p, 1]])) if (q >= v[n - 1] - .01 && q <= v[n] + .01 && (w < 0 ? q < v[n] - .01 : q > v[n - 1] + .01)) {
          const e = reunat(q, m), z = [P(q, m * RATA, TASO - .3), P(q, m * e[5], TASO - .3), P(q, m * e[5], maa(q, m * e[5]) + AJO), P(q, m * RATA, TASO + AJO)];
          for (const c of [z, [z[1], z[0], z[3], z[2]]]) k.nelio(...c, V.asfaltti, PINTA.asfaltti);
        }
      }
    }
  }

  function merkinnat(k, a, b) {
    const sisalla = s => s >= a && s < b;
    const pala = (s0, s1, x0, x1, h, vari = V.valkoinen, laji = 0) => { // x oikealle +
      if (x0 > x1) [x0, x1] = [x1, x0];
      const q = [[s0, x0], [s0, x1], [s1, x1], [s1, x0]]; k.nelio(...q.map(([s, x]) => P(s, x, maa(s, x) + h)), vari, laji, q.map(([s, x]) => [x, s - a]), YLOS4);
    };
    const kulmat = (q, h) => k.nelio(...q.map(([s, x]) => P(s, x, maa(s, x) + h)), V.valkoinen, 0, q, YLOS4);
    const H = AJO + .008;
    // kuvio ajokaistalla: u eteenpäin, v oikealle ajosuunnassa; m = 1 kulkee Varissuolle, -1 satamaan
    const kuvio = (s, x, m, h) => (...q) => { let r = q.map(([u, v]) => [s + m * u, m * (x + v)]); const ala = (r[1][0] - r[0][0]) * (r[2][1] - r[0][1]) - (r[1][1] - r[0][1]) * (r[2][0] - r[0][0]); if (ala > 0) r = r.reverse(); if (r.length < 4) r.push(r[2]); kulmat(r, h); };
    for (const [c, e] of K.suojatiet) if (sisalla(c)) for (const m of [-1, 1]) {
      const r = reunat((c + e) / 2, m);
      for (let x = r[0] + .3; x < r[2] - .3; x += 1) pala(c, e, m * x, m * Math.min(r[2] - .1, x + .5), H);
      if (kate((c + e) / 2, m, 'r') !== 'n') for (let x = RATA + .1; x < r[0] - .3; x += 1) pala(c, e, m * x, m * Math.min(r[0] - .05, x + .5), KIVI + .008);
    }
    const paat = [...K.osuudet.flatMap(([q, w]) => [[q, -1], [w, 1]]), ...K.risteykset.flatMap(([q, w]) => [[q, 1], [w, -1]])];
    for (const [s, m] of paat) { // pysäytysviiva risteyksen suojatien eteen
      const y = K.suojatiet.find(([c, e]) => m > 0 ? e <= s && s - e < 9 : c >= s && c - s < 9); if (!y) continue;
      const q = m > 0 ? y[0] - 1.4 : y[1] + 1.4, r = reunat(q, m); if (!sisalla(q)) continue;
      if (kaksi(q)) { const t = reunat(q, -1), k = (t[0] + t[1]) / 2; pala(q - .2, q + .2, -(m > 0 ? t[0] + .15 : k + .1), -(m > 0 ? k - .1 : t[1] - .15), H); }   // kaksisuuntainen ajorata on radan vasemmalla puolella
      else if (r[1] - r[0] > .5) pala(q - .2, q + .2, m * (r[0] + .15), m * (r[1] - .15), H);
    }
    for (const [sivu, s, sisin, uloin] of K.nuolet) {
      const m = sivu === 'o' ? 1 : -1;
      for (const matka of [18, 38]) {
        const q = s - m * matka, r = reunat(q, m); if (!sisalla(q) || kaistoja(q, m) < 2) continue;
        [sisin, uloin].forEach((laji, i) => {
          const t = kuvio(q, sekoita(r[0], r[1], .25 + .5 * i), m, H);
          t([0, -.08], [0, .08], [laji.includes('s') ? 3.4 : 2.6, .08], [laji.includes('s') ? 3.4 : 2.6, -.08]);
          if (laji.includes('s')) t([3.4, -.3], [3.4, .3], [5, 0]);
          for (const [kirjain, e] of [['v', -1], ['o', 1]]) if (laji.includes(kirjain)) { t([1.7, .08 * e], [2.6, .6 * e], [2.6, .78 * e], [1.45, .08 * e]); t([2.0, .62 * e], [3.0, .62 * e], [2.55, 1.15 * e]); }
        });
      }
    }
    // kaistaviivat, pysäköintiruudut ja pyörätien kuviot
    for (let s = Math.ceil(a / 4) * 4; s < b; s += 4) if (osuus(s) >= 0 && osuus(s + 1) === osuus(s)) for (const m of [-1, 1]) {
      if (kaistoja(s, m) < 2 || kaistoja(s + 1, m) < 2 ||
          [...K.risteykset, ...K.suojatiet].some(([q,w]) => s < w + 2 && s + 1 > q - 2) ||
          paat.some(([q]) => Math.abs(q-s) < 6)) continue;
      const g = Math.min(kaistoja(s, m), kaistoja(s + 1, m));
      for (let j = 1; j < g; j++) { const x = q => { const e = reunat(q, m); return m * sekoita(e[0], e[1], j / g); }; kulmat([[s,x(s)-.05], [s,x(s)+.05], [s+1,x(s+1)+.05], [s+1,x(s+1)-.05]], H); }
    }
    for (let s = Math.ceil(a / 6) * 6; s < b; s += 6) if (osuus(s) >= 0) for (const m of [-1, 1]) {
      const r = reunat(s,m);
      if (r[2] - r[1] > 2) pala(s - .05, s + .05, m * r[1], m * r[2], H);
    }
    for (let s = Math.ceil(a / 48) * 48 + 9; s < b; s += 48) if (osuus(s - 2) >= 0 && osuus(s + 3) >= 0 && !risteys(s) && !ylitys(s) && !ylitys(s + 2)) for (const m of [-1, 1]) {
      const r = reunat(s, m), t = kuvio(s, (r[3] + r[4]) / 2, m, AJO + nousu(s) + .008), jana = (u0, v0, u1, v1, w = .028) => { const L = Math.hypot(u1 - u0, v1 - v0), n = [-(v1 - v0) / L * w, (u1 - u0) / L * w]; t([u0 - n[0], v0 - n[1]], [u0 + n[0], v0 + n[1]], [u1 + n[0], v1 + n[1]], [u1 - n[0], v1 - n[1]]); };
      for (const c of [-.36, .36]) for (let i = 0; i < 10; i++) { const [p, q] = [i, i + 1].map(j => j / 10 * Math.PI * 2); jana(.34 * Math.cos(p), c + .23 * Math.sin(p), .34 * Math.cos(q), c + .23 * Math.sin(q)); }
      for (const j of [[0, -.36, .55, -.16], [.55, -.16, 0, 0], [0, 0, 0, -.36], [.55, -.16, .55, .24], [0, 0, .55, .24], [0, .36, .72, .22], [.72, .22, .72, .36], [.55, -.16, .7, -.2], [.7, -.29, .7, -.1]]) jana(...j);
      // suuntanuoli kuvion edessä
      t([1.3, -.05], [1.3, .05], [2, .05], [2, -.05]); t([2, -.2], [2, .2], [2.6, 0]);
    }
    // pyörätien jatke: valkoiset ruudut suorassa risteyksessä ja kääntyvien risteysten yli
    for (const [c, e, p] of K.risteykset) for (let s = c + .3; s < e - .5; s += 1) if (sisalla(s)) for (const m of [-1, 1]) if (puolella(p, m)) { const r = reunat(s, m); for (const x of [r[3], r[4]]) pala(s, s + .5, m * (x - .2), m * (x + .2), H); }
    for (const [s, vasen] of K.puut) if (sisalla(s)) { const h = AJO + nousu(s); pala(s - .8, s + .8, -vasen - .8, -vasen + .8, h + .004, V.reuna, PINTA.graniitti); pala(s - .68, s + .68, -vasen - .68, -vasen + .68, h + .012, V.multa, PINTA.sepeli); }
    K.linkkivalit.forEach(([e], i) => { if (sisalla(e)) for (const l of K.linkit.slice(i * 2, i * 2 + 2)) linkki(k, l); });
  }

  function linkki(k, l) { // [x, y, z, ajoradalla] metrin välein
    const n = l.map((_, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; });
    const Q = (i, w, h, t = 0) => { const j = Math.min(l.length - 1, i + 1), x = sekoita(l[i][0], l[j][0], t) + n[i][0] * w, y = sekoita(l[i][1], l[j][1], t) + n[i][1] * w; return [x, sekoita(l[i][2], l[j][2], t) + h, -y]; };
    for (let i = 0; i < l.length - 1; i++) {
      const uv = [[-.75, i], [-.75, i + 1], [.75, i + 1], [.75, i]].reverse();
      if (!l[i][3]) k.nelio(Q(i, -.75, .055), Q(i + 1, -.75, .055), Q(i + 1, .75, .055), Q(i, .75, .055), V.pyora, PINTA.asfaltti, uv, YLOS4);
      else for (const w of [-.8, .8]) k.nelio(Q(i, w - .2, .055), Q(i, w - .2, .055, .5), Q(i, w + .2, .055, .5), Q(i, w + .2, .055), V.valkoinen, 0, null, YLOS4);
    }
  }

  return {
    suojatiet: K.suojatiet,
    reunat,   // [ratakaista, ajorata, reunakivi, ...] radan keskeltä; m = 1 oikea, -1 vasen
    korkeus(s, sivu) { const e = reunat(s, sivu < 0 ? -1 : 1), x = Math.abs(sivu); return maa(s, sivu) + (x < e[0] ? KIVI : x < e[2] ? AJO : AJO + nousu(s)); },   // pinnan korkeus kiskosta
    piirra(k, merkit, a, b) {
      for (const [q, w] of K.osuudet) { const x = Math.max(a, q), y = Math.min(b, w); if (y - x > .5) pinnat(k, x, y); }
      if (K.osuudet[0][0] < b && K.osuudet.at(-1)[1] > a) merkinnat(merkit, a, b);
    },
  };
}
