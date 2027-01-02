// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
export const RAIDEVALI = 3.2;
export const RAIDELEVEYS = 1.435;

// Päätepysäkkien vaihteet: ratikka lähtee samalta raiteelta, jolle se saapui, ja vaihtaa oikealle raiteelle vasta vaihteessa.
// avain = ajosuunta, [alku, loppu] radan metreinä. Kraatarinkadun paikka on katusuunnitelmasta (koe/raidevaihdot.py), Sataman paikka on arvio.
export const VAIHTEET = { 1: [62, 102], [-1]: [11674, 11718] };
// Reitin varrella ratikka voi vaihtaa raidetta ja kääntyä takaisin: [alku, loppu] sekä mihin ratikan keskikohta pysähtyy vaihteen jälkeen kumpaankin suuntaan
// ajettaessa (meno, paluu). Vaihde vie + puolen raiteelta − puolelle, kun metrit kasvavat. Kaksi ensimmäistä on katusuunnitelmista, Varissuon paikka on arvio.
export const VALIVAIHTEET = [
  { a: 4352, b: 4385, meno: 4409, paluu: 4333 },   // Eerikinkatu
  { a: 5211, b: 5243, meno: 5283, paluu: 5171 },   // Hämeenkatu
  { a: 9735, b: 9775, meno: 9810, paluu: 9707 },   // Varissuon liikekeskus
];
const VAIHDE_NAKYY = 400, VAIHDE_IRTI = 16.5;      // m: milloin vaihteen voi kääntää ja milloin perä on varmasti ohi
const VAIHDERAJA = 20, KAARI = .275;   // km/h vaihteessa; kaaren osuus kummassakin päässä, välissä on suora
function osuus(s, a, b) { // 0 = vaihteen alku, 1 = loppu
  const x = Math.max(0, Math.min(1, (s - a) / (b - a))), k = 1 - KAARI;
  return x < KAARI ? x * x / (2 * KAARI * k) : x > k ? 1 - (1 - x) ** 2 / (2 * KAARI * k) : (x - KAARI / 2) / k;
}
// ratikan raide: etäisyys radan keskeltä kohdassa s
export const raidesivu = (s, suunta) => RAIDEVALI * (osuus(s, ...VAIHTEET[suunta]) - .5);
export const haarasivu = (s, h) => RAIDEVALI * (.5 - osuus(s, h.a, h.b));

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

// Liikennevalot: opastin lepää S-asennossa, ratikka ilmoittautuu PYYNTO metriä ennen ja saa nuolen
const KEULA = 13.9;      // m ratikan keskeltä keulaan (pidemmän ratikan mukaan)
const AUTOT_SEIS = 100;    // m: autojen valo vaihtuu vasta tässä, jotta risteävä liikenne näkyy ohjaamosta
const PYYNTO = 200, VIIVE = 1.2;          // m, s nuoleen, kun ei tarvitse odottaa
const ODOTUS = [5, 12], ODOTTAA = 1 / 3;  // s seisontaa ja kuinka usein valo pysäyttää
const LAHELLA = 15;      // m, tästä odotus alkaa kulua; pysäkillä tai jonossa seisova odottaa kauempanakin
function teeValot(risteykset, t, ajo) {
  const v = { paalla: true, arpa: Math.random, ohi: 0, viimeksi: null, risteykset, vapaa: () => true };   // vapaa(i): muu liikenne on pysähtynyt ja risteys tyhjä
  let tilat, odotti;
  v.kaanna = () => { const { ohi, viimeksi } = v; v.alusta(); Object.assign(v, { ohi, viimeksi }); };
  v.alusta = () => { tilat = risteykset.map(() => ({ tila: 'seis', aika: 0, jono: null, ohitettu: false })); odotti = false; v.ohi = 0; v.viimeksi = null; };
  const paikka = i => t.suunta > 0 ? risteykset[i].meno : risteykset[i].paluu;
  const matka = i => (paikka(i) - t.s) * t.suunta - KEULA;   // keulasta opastimeen
  // seuraava opastin edessä: { i, tila, matka }
  v.seuraava = () => {
    if (!v.paalla || t.paate) return null;
    let paras = null;
    for (let i = 0; i < risteykset.length; i++) { const e = matka(i); if (!tilat[i].ohitettu && e > -1 && (!paras || e < paras.matka)) paras = { i, tila: tilat[i].tila, matka: e }; }
    return paras;
  };
  // autojen valo on punainen lähestymisestä siihen asti, kun ratikan perä on ohi; odotuksen alussa autoilla on vielä vihreä
  v.pyytaa = i => {
    const q = tilat[i]; if (t.paate || matka(i) > AUTOT_SEIS) return false;
    if (q.ohitettu) return (t.s - (t.suunta > 0 ? risteykset[i].b : risteykset[i].a)) * t.suunta - KEULA < 0;
    return q.tila !== 'seis' || (q.jono !== null && q.jono < 4);
  };
  v.tila = (i, suunta) => suunta === t.suunta ? tilat[i].tila : 'seis';
  // pysäkki ennen opastinta: nuolta pyydetään vasta, kun ovet sulkeutuvat tai pysäkki ajetaan ohi
  const pysakkiEdessa = i => {
    if ((paikka(i) - ajo.kohde().m) * t.suunta <= 0) return false;
    return t.seis > 0 ? t.seis > VAROITUS : !(ajo.jaljella() < 0 && t.nopeus > 3) && ajo.jaljella() > -OVIALUE;
  };
  v.askel = (dt, s0) => {
    if (!v.paalla || t.paate) return;
    for (let j = 0; j < risteykset.length; j++) { // ajojärjestyksessä, jotta kahta S:ää ei arvota peräkkäin
      const i = t.suunta > 0 ? j : risteykset.length - 1 - j, q = tilat[i], e = matka(i), ennen = e + (t.s - s0) * t.suunta;
      if (q.ohitettu) { // risteys vapautuu, kun perä on ohi: viiva ja sitten S
        const pera = (t.s - (t.suunta > 0 ? risteykset[i].b : risteykset[i].a)) * t.suunta - KEULA;
        if (q.tila !== 'seis' && pera > 0) { if (q.tila === 'nuoli') { q.tila = 'viiva'; q.aika = 0; } else if ((q.aika += dt) > 2.5) q.tila = 'seis'; }
        continue;
      }
      if (e <= 0 && ennen <= 0) { q.ohitettu = true; q.tila = 'seis'; continue; }   // siirretty suoraan ohi tai lähtö opastimen takaa
      if (ennen > 0 && e <= 0 && ennen - e < 2) { // keula ohitti opastimen
        q.ohitettu = true;
        if (q.tila !== 'nuoli') { v.ohi++; v.viimeksi = risteykset[i].nimi; q.tila = 'seis'; }
        continue;
      }
      if (e > PYYNTO || e <= 0) continue;
      if (q.tila === 'nuoli') { // jos ratikka jää seisomaan, vuoro menee muille
        q.aika = t.nopeus < .5 && t.seis <= 0 ? q.aika + dt : 0;
        if (q.aika > 25) { q.tila = 'viiva'; q.aika = 0; }
      } else if (q.tila === 'viiva') {
        if ((q.aika += dt) > 2.5) { q.tila = 'seis'; q.jono = 6; }
      } else if (q.jono === null) {
        if (pysakkiEdessa(i)) continue;
        const odottaa = !odotti && v.arpa() < ODOTTAA; odotti = odottaa;
        q.odottaa = odottaa; q.jono = odottaa ? ODOTUS[0] + v.arpa() * (ODOTUS[1] - ODOTUS[0]) : VIIVE;
      } else if (!q.odottaa || e < LAHELLA || (t.nopeus < .5 && t.seis <= 0 && e < 60)) {
        if ((q.jono -= dt) <= 0 && v.vapaa(i)) { q.tila = 'nuoli'; q.aika = 0; }
      }
    }
  };
  v.alusta();
  return v;
}

export function teeAjo(reitti, risteykset = []) {
  const t = {};
  let valot = null;
  const seis = 16;        // s, pysähdys pysäkillä
  let pida = () => false; // ovet pysyvät auki, kun matkustajia on vielä ovella
  let liikenne = () => null;
  const perusraja = 40;   // km/h katuradalla (arvio)
  const kaikki = [...reitti.rajoitukset, ...[1, -1].map(q => [VAIHTEET[q][0] - 14, VAIHTEET[q][1] + 14, VAIHDERAJA, q])];
  let kaarteet = kaikki;
  let yksisuuntainen = false;   // ohjaamo vain edessä ja ovet vain oikealla: aina oikea raide, ei vaihteita (kääntyminen on oikeasti silmukassa)
  const rajoita = () => { kaarteet = kaikki.filter(q => !q[3] || (q[3] === t.suunta && !yksisuuntainen)); if (t.haara) kaarteet.push([t.haara.a - 14, t.haara.b + 14, VAIHDERAJA]); };
  // raide kohdassa s; käännetty välivaihde vie viereiselle raiteelle vain pysähtymispaikkaan asti
  const sivu = s => yksisuuntainen ? RAIDEVALI / 2 * t.suunta : t.haara && s > t.haara.paluu - 30 && s < t.haara.meno + 30 ? haarasivu(s, t.haara) : raidesivu(s, t.suunta);
  const laiturinPuoli = pysakki => Math.sign(sivu(pysakki.m));   // 1 tai -1 radan keskeltä
  const haaranLoppu = () => ((t.suunta > 0 ? t.haara.meno : t.haara.paluu) - t.s) * t.suunta;   // m pysähtymispaikkaan
  // välivaihteen tila näytölle: edessa, valittu, ylitys, ohi (pysäytä ratikka) tai valmis (suunnan voi vaihtaa)
  function vaihde() {
    if (t.paate || yksisuuntainen) return null;
    if (!t.haara) {
      let paras = null;
      for (const h of VALIVAIHTEET) { const e = ((t.suunta > 0 ? h.a : h.b) - t.s) * t.suunta - KEULA; if (e > 2 && e < VAIHDE_NAKYY && (!paras || e < paras.matka)) paras = { tila: 'edessa', matka: e, h }; }
      return paras;
    }
    const { a, b } = t.haara, alkuun = ((t.suunta > 0 ? a : b) - t.s) * t.suunta - KEULA, ohi = (t.s - (t.suunta > 0 ? b : a)) * t.suunta;
    if (alkuun > 0) return { tila: 'valittu', matka: alkuun };
    return { tila: ohi < VAIHDE_IRTI ? 'ylitys' : t.nopeus < .055 && t.seis <= 0 ? 'valmis' : 'ohi', matka: Math.max(0, haaranLoppu()) };
  }
  // vaihdenappi: kääntää vaihteen tai palauttaa sen, ja vaihteen jälkeen vaihtaa ajosuunnan. Palauttaa syyn, jos ei onnistu.
  function kaytaVaihdetta() {
    const v = vaihde();
    if (!v) return 'kaukana';
    if (v.tila === 'edessa') {
      if (t.nopeus ** 2 - ((VAIHDERAJA + 1) / 3.6) ** 2 > 2 * .85 * (v.matka - 1)) return 'lahella';
      t.haara = v.h; rajoita(); return 'valittu';
    }
    if (v.tila === 'valittu') { t.haara = null; rajoita(); return 'peruttu'; }
    if (v.tila !== 'valmis') return t.seis > 0 ? 'ovet' : 'vauhti';
    const jarjestys = t.suunta > 0 ? [...reitti.pysakit].reverse() : reitti.pysakit;
    Object.assign(t, { suunta: -t.suunta, haara: null, nopeus: 0, vipu: 0, kiire: false, seuraava: 1 });
    t.pysakit = jarjestys.slice(Math.max(0, jarjestys.findIndex(p => (p.m - t.s) * t.suunta > OVIALUE) - 1));   // ensimmäinen on taakse jäävä pysäkki
    rajoita(); valot.kaanna(); kaantyi();
    return 'kaantyi';
  }
  let kaantyi = () => {};
  function alusta(suunta = 1, lahto) {
    const jarjestys = suunta > 0 ? reitti.pysakit : [...reitti.pysakit].reverse();
    const indeksi = Math.max(0, jarjestys.slice(0, -1).indexOf(lahto));
    const pysakit = jarjestys.slice(indeksi);
    Object.assign(t, {
      suunta, pysakit, s: pysakit[0].m, nopeus: 0, vipu: 0, auto: false,
      seuraava: 0, seis, kiire: false, paate: false, tulokset: [], haara: null,
    });
    rajoita();
    valot?.alusta();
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
  function askel(dt) { const s0 = t.s; liiku(dt); valot.askel(dt, s0); }
  function liiku(dt) {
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
    const edessa = liikenne();
    let a = t.vipu < 0 ? t.vipu * .29 : VETO[t.vipu];
    if (t.auto) {
      let tavoite = Math.min((raja() - 1) / 3.6, Math.sqrt(2 * .64 * Math.max(0, d - .32)));
      for (const [a, b, r] of kaarteet) {
        const m = t.suunta > 0 ? a : b;
        const matka = (m - t.s) * t.suunta;
        if (matka >= 0 && matka < 250) tavoite = Math.min(tavoite, Math.sqrt(((r - 1) / 3.6) ** 2 + 2 * .55 * matka));
      }
      if (t.haara) tavoite = Math.min(tavoite, Math.sqrt(2 * .64 * Math.max(0, haaranLoppu() - .5)));
      const o = valot.seuraava();
      if (o && o.tila !== 'nuoli') tavoite = Math.min(tavoite, Math.sqrt(2 * .64 * Math.max(0, o.matka - 2.3)));
      if (edessa) tavoite = Math.min(tavoite, Math.sqrt(edessa.nopeus ** 2 + 1.28 * Math.max(0, edessa.matka - 3)));
      a = Math.min(.82, Math.max(-1.16, (tavoite - v) * 2.4));
      t.kahva = a < 0 ? a / .29 : a / VETO[4] * 4;
    }
    if (t.auto) a -= v > 0 ? .08 + .002 * v * v : 0;   // automaatti tasaa mäet itse
    else {
      if (a > 0) a *= Math.min(1, 8 / Math.max(v, .1));   // moottorien teho rajoittaa vetoa kovassa vauhdissa
      if (v > 0 || t.vipu > 0) a -= .025 + .0004 * v * v + 9.81 * nousu();   // paikallaan seisova vaunu pysyy jarrulla
    }
    if (edessa) {
      const tavoite = Math.sqrt(edessa.nopeus ** 2 + 2.2 * Math.max(0, edessa.matka - 2));
      if (v > tavoite || edessa.matka < 2) a = Math.min(a, Math.max(-2.6, (tavoite - v) * 2.4));
    }
    t.nopeus = Math.max(0, Math.min(50 / 3.6, v + dt * a));
    if (t.haara) { // väärälle raiteelle ei voi jatkaa: ratikka jarruttaa itse viimeistään pysähtymispaikkaan
      const e = haaranLoppu(), katto = Math.sqrt(2 * 1.1 * Math.max(0, e - .1));
      if (t.nopeus > katto) { t.nopeus = katto < .12 ? 0 : katto; if (!t.nopeus) t.vipu = 0; }
    }
    const askel = dt * (v + t.nopeus) / 2;
    const vapaa = edessa ? Math.max(0, edessa.matka - .8) : Infinity;
    if (askel > vapaa) t.nopeus = Math.min(t.nopeus, edessa.nopeus);
    t.s += t.suunta * Math.min(askel, vapaa);
    if (t.haara && t.auto && vaihde()?.tila === 'valmis' && !(Math.abs(jaljella()) < 6)) { kaytaVaihdetta(); return; }   // pysäkin kohdalla ovet ensin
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
  valot = teeValot(risteykset, t, { kohde, jaljella });
  return { t, valot, kahva, alusta, ohjaa, automaatti, askel, kohde, jaljella, raja, ovi, nousu, ovialueella, ovinappi, sivu, laiturinPuoli, vaihde, kaytaVaihdetta, yksisuuntaiseksi(x) { yksisuuntainen = x; if (x) t.haara = null; rajoita(); }, pidossa(f) { pida = f; }, kunKaantyy(f) { kaantyi = f; }, liikenneEste(f) { liikenne = f; } };
}
