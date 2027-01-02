// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Joukahaisensilta, Vipusenaukio ja Taitokampuksen terassi radan kannella. Leveydet ja korkeudet on luettu katusuunnitelmasta (Turun kaupunki 2025)
// ja pituusleikkauksesta; kaiteet, istutusten kasvit ja valaisimet ovat arvioita. Kansi alkaa metristä 6324 ja päättyy 6606:aan, päissä on pengerluiska.
import { arpa, PINTA } from './aineet.js';
import { kaide } from './portaat.js';
import { pensas } from './pensaat.js';

const ALKU = 6234, LOPPU = 6676, KANSI = [6324, 6606], REUNA = 3.02, PAKSU = 1.45;
const V = { nupu: '#8d8880', laatta: '#aaa69d', aukio: '#b6a998', pyora: '#8b5346', reuna: '#c0bcb2', betoni: '#aaa69d', ala: '#8f8b84', multa: '#4a3d30', teras: '#4b5759' };
// kannen reuna radan keskeltä [metri, m]: vasen = aukion puoli, oikea = kampuksen puoli
const VASEN = [[6234, 9.6], [6256, 11.5], [6324, 12.2], [6366, 13], [6406, 13.5], [6506, 13.5], [6562, 14], [6606, 14], [6638, 12.6], [6676, 9.6]];
const OIKEA = [[6234, 7.5], [6324, 8.2], [6372, 8.2], [6398, 13.5], [6504, 13.4], [6606, 14.2], [6638, 12], [6676, 9.6]];
const EROTUS = [[6392, 4.9], [6420, 7.4], [6554, 7.4], [6580, 4.9]];       // erotuskaistan ulkoreuna: pysäkin kohdalla odotustila, sen jälkeen istutuksia ja pyörätelineitä
const YLITYS = [[6429, 6433.5], [6482.5, 6487]];                           // suojatiet pysäkin päissä
// Laajennukset kannen ulkopuolella: reunaviiva kartan pisteinä metrien mukaan. auki = ei kaidetta seuraavaan pisteeseen (portaat tai talon seinä)
// aukion pylväsvalaisimet [itä, pohjoinen, kannen korkeus]: merkkitalot/vipusenaukio.js piirtää pylväät
export const AUKION_LAMPUT = [[1925, -141, 28.15], [1944, -144.5, 28.15], [1955.5, -176, 28.15], [1975, -152.5, 28.08], [1990, -146, 27.42], [2003.5, -138, 26.9], [2029.5, -124.6, 26.16]];
const AUKIO = [[1914.4, -137.2], [1928.3, -125.9], [1939.1, -138.4], [1974, -146.9], [1987.4, -141.1], [1999.3, -134.3, 'auki'], [2001.9, -133.7], [2006.2, -115.3], [2034, -121], [2042.5, -126.2]];
const TERASSI = [[1976.7, -198.6], [1995.5, -219], [2001, -210.7, 'auki'], [2004.3, -175.3, 'auki']];
const SEINA = [[1996.5, -181.1, 'auki'], [2028.9, -158.3, 'auki'], [2074.4, -154.5, 'auki'], [2080, -154]];
const PORRASAUKKO = [6377.5, 6384.5];                                      // portaat mutkasta alas kadulle, oikea reuna
// Istutukset erotuskaistalla: [puoli, alku, loppu] ja pyörätelineet
const ISTUTUS = [[-1, 6506, 6517], [-1, 6530, 6541], [-1, 6552, 6560], [1, 6508, 6519], [1, 6534, 6545]];
const TELINEET = [[-1, 6519, 6528], [-1, 6543, 6550], [1, 6521, 6532]];

export function teeKampussilta({ rata, P, askeleet, pylvaat }) {
  const taulu = t => s => { let i = 1; while (i < t.length - 1 && t[i][0] < s) i++; const [a, u] = t[i - 1], [b, v] = t[i], x = Math.max(0, Math.min(1, (s - a) / (b - a))); return u + (v - u) * x * x * (3 - 2 * x); };
  const e1 = taulu(EROTUS), e2 = s => e1(s) + 2.6, vasen = taulu(VASEN), oikeaT = taulu(OIKEA);
  const oikealle = s => { const [tx, tz] = rata.suunta(s); return [-tz, -tx]; };          // oikealle osoittava vektori kartalla [itä, pohjoinen]
  // Radan metri, jonka kohtisuora osuu pisteeseen
  function metri([x, y], a, b) {
    let paras = a, e = 1e9;
    for (let s = a; s <= b; s += .25) { const [px, , pz] = rata.kohta(s, 0), q = (px - x) ** 2 + (pz + y) ** 2; if (q < e) { e = q; paras = s; } }
    return paras;
  }
  function laajennus(m, pisteet, a, b) {
    const S = pisteet.map(p => metri(p, a, b));
    const leveys = s => { // kohtisuoran ja reunaviivan leikkaus
      let i = 0; while (i < S.length - 2 && S[i + 1] <= s) i++;
      const [px, , pz] = rata.kohta(s, 0), [rx, ry] = oikealle(s), [x0, y0] = pisteet[i], [x1, y1] = pisteet[i + 1], ex = x1 - x0, ey = y1 - y0;
      const n = m * (rx * ey - ry * ex);
      return Math.abs(n) < 1e-3 ? 0 : ((x0 - px) * ey - (y0 + pz) * ex) / n;
    };
    return { m, pisteet, S, a: S[0], b: S.at(-1), leveys };
  }
  const aukio = laajennus(-1, AUKIO, 6461, 6586), terassi = laajennus(1, TERASSI, 6471, 6516), seina = laajennus(1, SEINA, 6496, 6616);
  const reuna = (s, m) => m < 0 ? vasen(s) : s > seina.a && s < seina.b ? seina.leveys(s) : oikeaT(s);
  const jatko = (s, m) => (m < 0 ? [aukio] : [terassi]).find(q => s > q.a && s < q.b);
  const vapaa = (s, m) => !jatko(s, m) && !(m > 0 && s > seina.a && s < seina.S[2]);      // reunapalkki ja kaide
  const sarja = (p, q, v) => Array.from({ length: Math.round((q - p) / v) + 1 }, (_, i) => p + i * v);   // tiheä jako kohdissa, joissa kaistat siirtyvät
  const rajat = [...KANSI, ...YLITYS.flat(), ...PORRASAUKKO, aukio.a, aukio.b, terassi.a, terassi.b, seina.a, seina.S[2], ...aukio.S, ...terassi.S, ...seina.S, 6424, 6492, ...sarja(6368, 6426, 1.5), ...sarja(6552, 6582, 1.5)];
  const kannella = s => s > KANSI[0] && s < KANSI[1];

  // pinta kahden reunan välissä: A = vasen ja B = oikea reuna ylhäältä kulkusuuntaan katsottuna
  function pinta(k, l, A, B, vari, laji, uva, uvb) {
    let ed = null;
    for (const s of l) { const nyt = [A(s), B(s), uva(s), uvb(s)]; if (ed) k.nelio(ed[0], ed[1], nyt[1], nyt[0], vari, laji, [ed[2], ed[3], nyt[3], nyt[2]]); ed = nyt; }
  }
  const s0 = ALKU;
  const vyo = (k, l, m, x0, x1, h, vari, laji, alas = false) => { // vaakapinta puolella m, etäisyydet radan keskeltä
    const F = x => typeof x === 'function' ? x : () => x, a = F(x0), b = F(x1), [u, v] = m > 0 ? [a, b] : [b, a], [p, q] = alas ? [v, u] : [u, v];
    pinta(k, l, s => P(s, m * p(s), h), s => P(s, m * q(s), h), vari, laji, s => [m * p(s), s - s0], s => [m * q(s), s - s0]);
  };
  const pysty = (k, l, m, x, yla, ala, ulos, vari = V.betoni) => { // pystypinta; ulos = 1 poispäin radasta
    const X = typeof x === 'function' ? x : () => x, yl = s => P(s, m * X(s), yla), al = s => P(s, m * X(s), ala), e = m * ulos > 0;
    pinta(k, l, e ? yl : al, e ? al : yl, vari, PINTA.betoni, s => [s - s0, e ? yla : ala], s => [s - s0, e ? ala : yla]);
  };
  const paaty = (k, s, x0, x1, suunta, m, yla = 0) => { // laajennuksen pääty radan poikki
    const q = [P(s, m * x0, -PAKSU), P(s, m * x1, -PAKSU), P(s, m * x1, yla), P(s, m * x0, yla)];
    if (suunta * m < 0) k.nelio(...q, V.betoni, PINTA.betoni); else k.nelio(q[1], q[0], q[3], q[2], V.betoni, PINTA.betoni);
  };

  function piirra(k, valot, a, b) {
    const A = Math.max(a, ALKU), B = Math.min(b, LOPPU);
    if (B <= A) return;
    const jako = [...new Set([A, ...rajat.filter(r => r > A + .05 && r < B - .05), B])].sort((p, q) => p - q);
    for (let i = 1; i < jako.length; i++) {
      const keski = (jako[i - 1] + jako[i]) / 2, l = askeleet(jako[i - 1], jako[i]), kansi = kannella(keski), suoja = YLITYS.some(([p, q]) => keski > p && keski < q);
      const sisin = {};
      for (const m of [-1, 1]) {
        const r = s => reuna(s, m), J = jatko(keski, m), palkki = vapaa(keski, m), ulko = s => r(s) - (palkki ? .35 : 0), porras = m > 0 && keski > PORRASAUKKO[0] && keski < PORRASAUKKO[1];
        vyo(k, l, m, REUNA, e1, -.004, suoja || (keski > 6424 && keski < 6492) ? V.laatta : V.nupu, suoja || (keski > 6424 && keski < 6492) ? PINTA.laatta : PINTA.nupukivi);
        vyo(k, l, m, e1, s => e1(s) + .14, .004, V.reuna, PINTA.graniitti);
        vyo(k, l, m, s => e1(s) + .14, s => e2(s) - .16, -.012, V.pyora, PINTA.asfaltti);
        vyo(k, l, m, s => e2(s) - .16, e2, .004, V.reuna, PINTA.graniitti);
        vyo(k, l, m, e2, porras ? r : ulko, -.002, V.laatta, PINTA.laatta);
        if (suoja) for (let q = e1(keski) + .5; q < e2(keski) - .5; q += .8) vyo(k, l, m, q, q + .4, .001, '#e2e0d8', PINTA.asfaltti);
        if (palkki && !porras) { // reunapalkki
          vyo(k, l, m, ulko, r, .14, V.reuna, PINTA.betoni); pysty(k, l, m, ulko, .14, -.05, -1);
          pysty(k, l, m, r, .14, kansi ? -.62 : -1.1, 1);
        } else if (porras) pysty(k, l, m, r, 0, -.62, 1);
        if (kansi) {
          if (palkki || porras) { // viisto uloke palkista laatan alle
            const ra = s => r(s) - 2.4, yl = s => P(s, m * r(s), -.62), al = s => P(s, m * ra(s), -PAKSU);
            pinta(k, l, m > 0 ? yl : al, m > 0 ? al : yl, V.ala, PINTA.betoni, s => [0, s - s0], s => [2.5, s - s0]); sisin[m] = ra;
          } else sisin[m] = r;
        }
        if (J) { // aukio tai terassi
          const D = s => Math.max(r(s), J.leveys(s)), auki = J.pisteet[Math.max(0, J.S.findLastIndex(q => q <= keski))][2];
          vyo(k, l, m, r, D, -.002, V.aukio, PINTA.laatta); vyo(k, l, m, r, D, -PAKSU, V.ala, PINTA.betoni, true);
          pysty(k, l, m, s => D(s), auki ? 0 : .1, -PAKSU, 1);
        }
      }
      if (kansi) pinta(k, l, s => P(s, sisin[1](s), -PAKSU), s => P(s, -sisin[-1](s), -PAKSU), V.ala, PINTA.betoni, s => [0, s - s0], s => [20, s - s0]);
    }
    const omat = s => s >= a && s < b;
    // laajennusten päädyt ja kaiteet reunaviivaa pitkin
    for (const J of [aukio, terassi]) {
      const k0 = J.a + .01, k1 = J.b - .01;
      if (omat(J.a) && J.leveys(k0) > reuna(k0, J.m) + .3) { paaty(k, J.a, reuna(k0, J.m), J.leveys(k0), -1, J.m, .1); viiva(k, [rajapiste(k0, J.m, reuna(k0, J.m)), [...J.pisteet[0], rata.kohta(k0)[1]]], omat, k0); }
      if (omat(J.b) && J.leveys(k1) > reuna(k1, J.m) + .6) paaty(k, J.b, reuna(k1, J.m), J.leveys(k1), 1, J.m);
      J.pisteet.forEach((p, i) => { const q = J.pisteet[i + 1]; if (q && !p[2]) viiva(k, [[p[0], p[1], J.S[i]], [q[0], q[1], J.S[i + 1]]], omat); });
    }
    // kaide reunapalkin päällä
    for (const m of [-1, 1]) {
      let jono = [];
      const tyhjenna = () => { if (jono.length > 1) kaide(k, jono); jono = []; };
      for (let s = Math.max(Math.ceil(A / 2) * 2, ALKU + 14); s <= Math.min(b, LOPPU - 12); s += 2) {
        const ok = vapaa(s, m) && !(m > 0 && s > PORRASAUKKO[0] - .5 && s < PORRASAUKKO[1] + .5);
        if (!ok) { tyhjenna(); continue; }
        const [x, y, z] = P(s, m * (reuna(s, m) - .17), .14); jono.push([x, -z, y]);
      }
      tyhjenna();
    }
    for (const [s, e] of [[KANSI[0], 1], [KANSI[1], -1]]) if (omat(s)) { // maatuet
      const q = [P(s, -vasen(s), -7), P(s, reuna(s, 1), -7), P(s, reuna(s, 1), -.1), P(s, -vasen(s), -.1)];
      if (e > 0) k.nelio(q[1], q[0], q[3], q[2], V.betoni, PINTA.betoni); else k.nelio(...q, V.betoni, PINTA.betoni);
      for (const m of [-1, 1]) pysty(k, askeleet(e > 0 ? s - 7 : s, e > 0 ? s : s + 7), m, q => reuna(q, m) - .02, -.05, -6, 1);   // siipimuuri
    }
    // erotuskaistan istutukset ja pyörätelineet
    ISTUTUS.forEach(([m, p, q], i) => { if (!omat(p)) return;
      const l = askeleet(p, q), satu = arpa(900 + i), x0 = 4.3, x1 = 6.9;
      vyo(k, l, m, x0 + .12, x1 - .12, .3, V.multa, PINTA.nurmi);
      for (const [x, e] of [[x0, -1], [x1, 1]]) { vyo(k, l, m, e < 0 ? x : x - .12, e < 0 ? x + .12 : x, .36, V.reuna, PINTA.graniitti); pysty(k, l, m, x, .36, -.05, e, V.reuna); }
      for (const [s, e] of [[p, -1], [q, 1]]) { const c = [P(s, m * x0, -.05), P(s, m * x1, -.05), P(s, m * x1, .36), P(s, m * x0, .36)]; if (e * m < 0) k.nelio(...c, V.reuna, PINTA.graniitti); else k.nelio(c[1], c[0], c[3], c[2], V.reuna, PINTA.graniitti); }
      for (let n = 0; n < (q - p) * 4; n++) {
        const s = p + .4 + satu() * (q - p - .8), d = m * (x0 + .4 + satu() * (x1 - x0 - .8));
        const r = .2 + satu() * .2, h = .3 + satu() * .35;
        pensas(k, P(s, d, .28), r, h, satu);
      }
    });
    for (const [m, p, q] of TELINEET) if (omat(p)) for (let s = p; s <= q; s += 1) { // kaaritelineet radan poikki
      const c = [[4.7, 0], [4.7, .72], [4.95, .86], [6.05, .86], [6.3, .72], [6.3, 0]].map(([x, h]) => P(s, m * x, h));
      for (let n = 1; n < c.length; n++) k.putki(c[n - 1], c[n], .025, .025, '#8b9294', PINTA.teras, 6);
    }
    // valaisimet pylväissä: varsi jalkakäytävän päälle
    for (const [s, d] of lamput) if (omat(s)) {
      const m = Math.sign(d); k.putki(P(s, d, 6.3), P(s, d - m * 1.5, 6.45), .035, .03, '#39474a', PINTA.silea, 6);
      const p = P(s, d - m * 1.6, 6.45), [tx, tz] = rata.suunta(s); k.laatikko(p, [tx * .14, 0, tz * .14], [0, .045, 0], [-tz * .3, 0, tx * .3], '#39474a');
      valot.laatikko([p[0], p[1] - .055, p[2]], [tx * .11, 0, tz * .11], [0, .012, 0], [-tz * .25, 0, tx * .25], '#fff');
    }
  }
  const rajapiste = (s, m, d) => { const [x, y, z] = P(s, m * d, 0); return [x, -z, y]; };
  // kaide laajennuksen reunalla: korkeus radan metristä, kaksi metriä kerrallaan
  function viiva(k, [p, q], omat, kiintea) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 3.6));
    for (let i = 0; i < n; i++) {
      const R = t => { const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t; return [x, y, (kiintea ? rata.kohta(kiintea)[1] : rata.kohta(p[2] + (q[2] - p[2]) * t)[1]) + .08]; };
      const s = kiintea ?? p[2] + (q[2] - p[2]) * (i + .5) / n;
      if (omat(s)) kaide(k, [R(i / n), R((i + 1) / n)]);
    }
  }
  const lamput = pylvaat.filter(([s, , laji]) => s > ALKU + 10 && s < LOPPU && laji === 1).map(([s, v]) => [s, -v]);
  const valopisteet = lamput.map(([s, d]) => [...P(s, d - Math.sign(d) * 1.8, 0), 1.2, 15]).concat(AUKION_LAMPUT.map(([x, y, z]) => [x, z, -y, 1.2, 13]), [[1964.8, 28.14, 159.7, 1.3, 11]]);
  return { piirra, valopisteet };
}
