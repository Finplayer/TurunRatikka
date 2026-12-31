// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
export const RAIDEVALI = 3.2;
export const RAIDELEVEYS = 1.435;

const LANKA = 5.65;      // ajolangan korkeus kiskosta
const VAROITUS = 3;       // s ennen lähtöä: varoitusääni ja ovien sulkeutuminen, kun kaikki ovat päässeet ovista
const VETO = [0, .4, .65, .9, 1.12];   // m/s², vedon portaat
export const OVIALUE = 8.5;   // m merkistä kumpaankin suuntaan: kaikki ovet ovat laiturin tasaisella osalla ja keula ylettyy laiturin päähän
const OHI = 16;          // m merkin ohi: pysäkki jäi väliin
const PUOLIKAS = 13;     // m, puolet ratikasta: mäki vaikuttaa koko vaunun pituudelta
const LANKALUISKA = 55;  // m, langan lasku matalan kohdan molemmin puolin

// Rata metrin välein annetuista pisteistä: Catmull–Rom-käyrä, jolloin suunta ei nyi pisteiden kohdalla.
export function teeRata(pisteet, langat = []) {
  const pituus = pisteet.length - 1;
  const p = i => pisteet[i < 0 ? 0 : i > pituus ? pituus : i];
  function kohta(s, sivu = 0) {
    const m = Math.max(0, Math.min(pituus, s));
    const i = Math.min(Math.floor(m), pituus - 1), t = m - i;
    const a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2);
    const w0 = ((2 - t) * t - 1) * t / 2, w1 = ((3 * t - 5) * t * t + 2) / 2, w2 = ((4 - 3 * t) * t + 1) * t / 2, w3 = (t - 1) * t * t / 2;
    let x = a[0] * w0 + b[0] * w1 + c[0] * w2 + d[0] * w3, z = -(a[1] * w0 + b[1] * w1 + c[1] * w2 + d[1] * w3);
    const y = a[2] * w0 + b[2] * w1 + c[2] * w2 + d[2] * w3;
    const v0 = (4 - 3 * t) * t - 1, v1 = (9 * t - 10) * t, v2 = (8 - 9 * t) * t + 1, v3 = (3 * t - 2) * t;
    const dx = a[0] * v0 + b[0] * v1 + c[0] * v2 + d[0] * v3, dz = -(a[1] * v0 + b[1] * v1 + c[1] * v2 + d[1] * v3);
    const n = Math.hypot(dx, dz) || 1;
    if (m !== s) { x += dx / n * (s - m); z += dz / n * (s - m); }  // radan pään yli jatketaan suoraan
    return [x - dz / n * sivu, y, z + dx / n * sivu];
  }
  // ajosuunta vaakatasossa: [x, z] yksikkövektorina
  function suunta(s) {
    const a = kohta(s - .5), b = kohta(s + .5), n = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    return [(b[0] - a[0]) / n, (b[2] - a[2]) / n];
  }
  function lanka(s) {
    let h = LANKA;
    for (const [a, b, matala] of langat) {
      const t = Math.min(1, Math.max(a - s, s - b, 0) / LANKALUISKA);
      h = Math.min(h, matala + (LANKA - matala) * t * t * (3 - 2 * t));
    }
    return h;
  }
  return { pituus, kohta, suunta, lanka };
}

export function teeAjo(reitti) {
  const t = {};
  const seis = 16;        // s, pysähdys pysäkillä
  let pida = () => false; // ovet pysyvät auki, kun matkustajia on vielä ovella
  const perusraja = 40;   // km/h katuradalla (arvio)
  const kaarteet = reitti.rajoitukset;
  function alusta(suunta = 1, lahto) {
    const jarjestys = suunta > 0 ? reitti.pysakit : [...reitti.pysakit].reverse();
    const indeksi = Math.max(0, jarjestys.slice(0, -1).indexOf(lahto));
    const pysakit = jarjestys.slice(indeksi);
    Object.assign(t, {
      suunta, pysakit, s: pysakit[0].m, nopeus: 0, vipu: 0, auto: false,
      seuraava: 0, seis, kiire: false, paate: false, tulokset: [],
    });
  }
  // kahvan asento näytölle: -4 = täysi jarru, 4 = täysi veto; automaatin asento on liukuva
  const kahva = () => t.auto ? (t.seis > 0 || t.paate ? 0 : t.kahva ?? 0) : t.vipu;
  function ohjaa(vipu) {
    if (t.paate) return;
    t.auto = false;
    t.vipu = Math.max(-4, Math.min(4, vipu));
    t.kiire = t.seis > 0 && t.vipu > 0;   // kuljettaja haluaa lähteä: ovet kiinni heti, kun matkustajat ovat päässeet ovista
  }
  function automaatti() {
    if (t.paate) alusta(t.suunta, t.pysakit[0]);
    t.vipu = 0;
    t.auto = !t.auto;
  }
  // radan nousu ajosuuntaan (0.05 = 5 %)
  function nousu() {
    const P = reitti.pisteet, y = s => P[Math.max(0, Math.min(P.length - 1, Math.round(s)))][2];
    return t.suunta * (y(t.s + PUOLIKAS) - y(t.s - PUOLIKAS)) / (2 * PUOLIKAS);
  }
  const kohde = () => t.pysakit[t.seuraava];
  const jaljella = () => (kohde().m - t.s) * t.suunta;
  const raja = () => kaarteet.reduce((v, [a, b, r]) => t.s >= a && t.s <= b ? Math.min(v, r) : v, perusraja);
  function kirjaa(osui) {
    t.tulokset.push({ nimi: kohde().nimi, virhe: osui ? -jaljella() : null });
    if (t.seuraava === t.pysakit.length - 1) {
      Object.assign(t, { paate: true, nopeus: 0, auto: false, vipu: 0 });
    } else if (osui) {
      t.seis = seis;
      t.nopeus = 0;
      t.vipu = 0;
    } else {
      t.seuraava++;
    }
  }
  const ovialueella = () => !t.paate && t.seis <= 0 && Math.abs(jaljella()) <= OVIALUE;
  // ovinappi: true = ovet aukeavat tai sulkeutuvat, muuten syy, miksi eivät
  function ovinappi() {
    if (t.paate) return true;
    if (t.seis > 0) { t.kiire = true; return true; }
    if (!ovialueella()) return 'paikka';
    if (t.nopeus >= .055) return 'vauhti';
    kirjaa(true);
    return true;
  }
  function askel(dt) {
    if (t.paate) return;
    if (t.seis > 0) {
      if (t.kiire && t.seis > VAROITUS && t.seis < seis - 1.6) t.seis = VAROITUS;
      t.pidossa = t.seis >= VAROITUS && t.seis - dt < VAROITUS && pida();
      if (t.pidossa) { t.seis = VAROITUS; return; }
      t.seis = Math.max(0, t.seis - dt);
      if (t.seis === 0) { t.seuraava++; t.kiire = false; }
      return;
    }
    const v = t.nopeus;
    const d = jaljella();
    let a = t.vipu < 0 ? t.vipu * .29 : VETO[t.vipu];
    if (t.auto) {
      let tavoite = Math.min((raja() - 1) / 3.6, Math.sqrt(2 * .64 * Math.max(0, d - .32)));
      for (const [a, b, r] of kaarteet) {
        const m = t.suunta > 0 ? a : b;
        const matka = (m - t.s) * t.suunta;
        if (matka >= 0 && matka < 250) tavoite = Math.min(tavoite, Math.sqrt(((r - 1) / 3.6) ** 2 + 2 * .55 * matka));
      }
      a = Math.min(.82, Math.max(-1.16, (tavoite - v) * 2.4));
      t.kahva = a < 0 ? a / .29 : a / VETO[4] * 4;
    }
    if (t.auto) a -= v > 0 ? .08 + .002 * v * v : 0;   // automaatti tasaa mäet itse
    else {
      if (a > 0) a *= Math.min(1, 8 / Math.max(v, .1));   // moottorien teho rajoittaa vetoa kovassa vauhdissa
      if (v > 0 || t.vipu > 0) a -= .025 + .0004 * v * v + 9.81 * nousu();   // paikallaan seisova vaunu pysyy jarrulla
    }
    t.nopeus = Math.max(0, Math.min(50 / 3.6, v + dt * a));
    t.s += t.suunta * dt * (v + t.nopeus) / 2;
    // automaatti avaa ovet itse, kuljettaja napista
    if (t.auto && t.nopeus < .055 && jaljella() <= 3 && jaljella() >= -OVIALUE) {
      kirjaa(true);
    } else if (jaljella() < -(t.auto ? OVIALUE : OHI)) {
      kirjaa(false);
    }
  }
  const ovi = () => {
    if (t.paate && t.tulokset.at(-1)?.virhe !== null) return 1;
    if (t.seis <= 0) return 0;
    return Math.max(0, Math.min(1, (seis - t.seis) / .9, t.seis / .9));
  };
  alusta();
  return { t, kahva, alusta, ohjaa, automaatti, askel, kohde, jaljella, raja, ovi, nousu, ovialueella, ovinappi, pidossa(f) { pida = f; } };
}
