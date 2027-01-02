// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Ulkoportaat ja kaiteet: yhteinen osa sillalle, aukiolle ja kampukselle. Paikat ovat kartan metreinä [itä, pohjoinen, korkeus].
import { PINTA } from './aineet.js';

const W = ([x, y, z]) => [x, z, -y];
const KIVI = '#b9b5aa', KYLKI = '#a5a198', TERAS = '#4b5759';

// Kaide pisteestä toiseen: tolpat noin 1,8 m välein, käsijohde ja kaksi johdetta. Pisteet [x, y, z] ovat kaiteen alareunassa.
export function kaide(k, pisteet, { kork = 1.15, vari = TERAS, johteet = [.42, .8] } = {}) {
  for (let i = 0; i + 1 < pisteet.length; i++) {
    const a = pisteet[i], b = pisteet[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.8));
    const q = (t, h) => W([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + h]);
    for (let j = i ? 1 : 0; j <= n; j++) k.putki(q(j / n, 0), q(j / n, kork - .02), .022, .022, vari, PINTA.silea, 5);
    for (const [h, r] of [[kork, .032], ...johteet.map(h => [h, .013])]) k.putki(q(0, h), q(1, h), r, r, vari, PINTA.silea, 5);
  }
}

// Porrasjuoksu: ylhaalla = yläreunan keskipiste, suunta = alaspäin (yksikkövektori), ala = maan korkeus. Lepotaso enintään 14 nousun välein.
// Askelman etenemä venyy niin, että portaat ovat halutun mittaiset (pituus). Palauttaa alareunan keskipisteen.
export function portaat(k, { ylhaalla, suunta, leveys, ala, pituus, lepo = 1.6, vari = KIVI, keskikaide = leveys > 4, kaiteet = [-1, 1], pohja: pohja0 = ala - .6, avoin = 0 }) {   // avoin = metrit yläreunasta, joilla portaiden alla on vapaata tilaa (rautatie)
  const [x, y, z] = ylhaalla, [dx, dy] = suunta, H = z - ala, n = Math.ceil(H / .155), nousu = H / n, jaksoja = Math.ceil(n / 14), tasoja = jaksoja - 1;
  const ete = pituus ? Math.max(.28, Math.min(.5, (pituus - tasoja * lepo) / n)) : .32, w = leveys / 2;
  const P = (t, s, h) => W([x + dx * t - dy * s, y + dy * t + dx * s, h]);   // s + = vasemmalle kulkusuunnasta alas
  let t = 0, h = z, askel = 0; const taitteet = [[0, z]];
  const puoli = Math.ceil(n / jaksoja);
  const sivut = (t0, t1, yla) => { // umpinaiset kyljet; avoimella osalla vain laatan paksuus ja alapinta
    const pohja = t1 <= avoin ? yla - .55 : pohja0;
    if (t1 <= avoin) k.nelio(P(t0, -w, pohja), P(t0, w, pohja), P(t1, w, pohja), P(t1, -w, pohja), KYLKI, PINTA.betoni, [[-w, t0], [w, t0], [w, t1], [-w, t1]]);
    else if (avoin && t0 <= avoin) k.nelio(P(t0, -w, pohja), P(t0, w, pohja), P(t0, w, yla), P(t0, -w, yla), KYLKI, PINTA.betoni, [[-w, pohja], [w, pohja], [w, yla], [-w, yla]]);
    k.nelio(P(t0, w, pohja), P(t0, w, yla), P(t1, w, yla), P(t1, w, pohja), KYLKI, PINTA.betoni, [[t0, pohja], [t0, yla], [t1, yla], [t1, pohja]]);
    k.nelio(P(t1, -w, pohja), P(t1, -w, yla), P(t0, -w, yla), P(t0, -w, pohja), KYLKI, PINTA.betoni, [[t1, pohja], [t1, yla], [t0, yla], [t0, pohja]]);
  };
  const taso = (t0, t1, yla, v, laji) => k.nelio(P(t0, w, yla), P(t0, -w, yla), P(t1, -w, yla), P(t1, w, yla), v, laji, [[w, t0], [-w, t0], [-w, t1], [w, t1]]);
  while (askel < n) {
    // nousu alas ja askelman taso; etureunassa vaalea raita
    k.nelio(P(t, w, h - nousu), P(t, -w, h - nousu), P(t, -w, h), P(t, w, h), '#8f8b82', PINTA.betoni);
    h -= nousu; askel++;
    const lepotaso = askel % puoli === 0 && askel < n, e = askel === n ? .3 : lepotaso ? lepo : ete;
    taso(t, t + e - .05, h, vari, PINTA.graniitti); taso(t + e - .05, t + e, h + .002, '#e4e1d8', PINTA.graniitti);
    sivut(t, t + e, h);
    if (lepotaso) { taitteet.push([t, h], [t + e, h]); }
    t += e;
  }
  taitteet.push([t, h]);
  const linja = s => taitteet.map(([q, v], i) => { const [a, b, c] = P(q, s, v + (i ? 0 : 0)); return [a, -c, b]; });
  for (const s of kaiteet) kaide(k, linja(s * (w - .1)), { kork: 1.0, johteet: [.5] });
  if (keskikaide) kaide(k, linja(0), { kork: .95, johteet: [] });
  return [x + dx * t, y + dy * t, ala];
}
