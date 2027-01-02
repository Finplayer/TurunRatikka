// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Eläimet radan varrella: rotta jokirannassa, kettu Joukahaisenkadulta Varissuolle ja rusakko Satamasta asemalle.
// Jokainen reitti arvotaan erikseen, kun ratikka lähestyy sitä. Laji, jota ei ole vielä nähty, tulee helpommin (ensi), ja jos matkalla ei ole
// näkynyt mitään KUIVA metriin, seuraava eläin tulee varmasti. Kettu tai rusakko voi saada kaverin (pari).
// Kettu ja rusakko puuhailevat koko ajan jotain (PUUHAT): haistelevat, kuuntelevat, syövät, istuvat ja kulkevat välillä eteenpäin. Ne juoksevat usein
// radan yli ratikan edessä, ehtivät aina ja jatkavat toisella puolella matkaansa (elainpolut.js: jatko). Vain rotta voi jäädä alle (rottakohtaus.js).
// Keskustassa on lokkeja ja naakkoja (linnut.js).
import * as THREE from 'three';
import { arpa } from './aineet.js';
import { POLUT } from './elainpolut.js';
import { elainmalli, maavarjo } from './elainmallit.js';
import { teeTorilokit } from './linnut.js';
import { ROTTAPAIKAT, teeRottakohtaus } from './rottakohtaus.js';
import { VALO, valaise } from './valot.js';

const NAKYY = 170, POIS = 230, KUIVA = 700;   // m radan suunnassa
// v = kulkunopeus m/s, juoksu = säikähtäneenä, matka = m ennen taukoa, tauko = s, mahdollisuus päivällä ja yöllä
const TAVAT = {
  kettu: { v: 1.9, juoksu: 7, matka: [9, 26], tauko: [1.6, 4.5], mahdollisuus: [.5, .65], ensi: .9, pari: .15, varoaika: 3.3, arka: 0 },
  rusakko: { v: 2.6, juoksu: 9, matka: [4, 14], tauko: [2, 6], mahdollisuus: [.65, .75], ensi: .95, pari: .45, varoaika: 2.7, arka: .6 },
  rotta: { v: 1.25, juoksu: 2.4, matka: [1.2, 5], tauko: [.4, 1.8], mahdollisuus: [.55, .65], ensi: .65, arka: .3 },
};
// Puuhat: paino = kuinka usein, kesto s tai matka m. v = nopeus; asento = istuu ja asento()n puuhat 0..1; pää = kuinka paljon se katselee ympärilleen
const PUUHAT = {
  kettu: [
    { n: 'haistelee', paino: 5, matka: [1.5, 5], v: [.45, .75], m: { nuuska: 1 }, paa: .35 }, { n: 'ravaa', paino: 5, matka: [6, 18], v: [1.6, 2.4], paa: .25 }, { n: 'kuuntelee', paino: 3, kesto: [1, 3], paa: 1 },
    { n: 'istuu', paino: 1.6, kesto: [2.5, 6], istuu: 1, paa: 1 }, { n: 'raapii', paino: .8, kesto: [1.6, 3], istuu: 1, m: { raapii: 1 }, paa: 0 }, { n: 'hiiresta', paino: 1.3, kesto: [3.4, 4.4], paa: 0 }, { n: 'venyy', paino: .5, kesto: [1.8, 2.4], m: { venyy: 1 }, paa: .2 },
    { n: 'kävelee', paino: 3, matka: [3, 9], v: [.8, 1.2], paa: .7 },
  ],
  rusakko: [
    { n: 'syö', paino: 5, kesto: [2, 6], istuu: .6, m: { nuuska: 1 }, paa: .25 }, { n: 'hyppelee', paino: 5, matka: [.6, 2.2], v: [1, 1.5], paa: .3 }, { n: 'loikkii', paino: 3.5, matka: [4, 12], v: [2.4, 3.8], paa: .1 },
    { n: 'kurkistaa', paino: 2, kesto: [1.4, 3.6], m: { pysty: 1 }, paa: 1 }, { n: 'pesee', paino: 1, kesto: [2, 4], m: { pesee: 1 }, paa: .1 }, { n: 'istuu', paino: 2.4, kesto: [1.2, 4], istuu: 1, paa: .8 }, { n: 'pinkaisee', paino: .7, matka: [6, 14], v: [5, 7], paa: 0 },
  ],
};
const { sin, cos, max, min, abs, PI } = Math, kohti = (a, b, k) => a + (b - a) * min(1, k), valissa = (a, b, t) => a + (b - a) * t;

const KOKO = { kettu: 1.5, rusakko: 1.8, rotta: 1.35 };   // isoja yksilöitä, jotta ne erottuvat ratikasta
const VARJO = { kettu: [.95, .42], rusakko: [.72, .4], rotta: [.32, .13] };

export function teeElain(laji, aine) {
  const M = elainmalli(laji), ryhma = new THREE.Group(), keho = new THREE.Group(); ryhma.add(keho); ryhma.scale.setScalar(KOKO[laji]);
  const osa = (isa, geo, x, y, z = 0) => { const m = new THREE.Mesh(geo, aine); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; isa.add(m); return m; };
  ryhma.add(maavarjo(...VARJO[laji], laji === 'rotta' ? .006 : .015));
  osa(keho, M.runko, 0, 0);
  const paa = osa(keho, M.paa, ...M.n.paa), hanta = osa(keho, M.hanta, ...M.n.hanta);
  const jalka = (k, puoli) => { const [x, y, z] = M.n[k], [px, py] = M.n[`${k}Polvi`], yla = osa(keho, M[`${k}Yla`], x, y, puoli * z); return { yla, ala: osa(yla, M[`${k}Ala`], px - x, py - y) }; };
  const jalat = [jalka('etu', -1), jalka('etu', 1), jalka('taka', -1), jalka('taka', 1)];
  // liike: vaihe = askeleen vaihe kierroksina, l = liikkeen määrä 0..1, istuu 0..1, katse = pään kääntö
  // m = puuhat 0..1: nuuska (kuono maassa), kyyry, raapii, pesee, pysty (takajaloilla), venyy; ilma = hypyn korkeus m, kallistus = hypyn asento
  const EI = {};
  function asento(vaihe, l, istuu, katse, aika, m = EI) {
    const w = vaihe * 2 * PI, { nuuska = 0, kyyry = 0, raapii = 0, pesee = 0, pysty = 0, venyy = 0, ilma = 0, kallistus = 0 } = m;
    keho.position.x = 0; keho.rotation.x = 0;
    if (laji !== 'rotta') keho.scale.set(1, 1 + .014 * sin(aika * 5.5), 1 + .022 * sin(aika * 5.5));   // hengitys
    if (laji === 'rusakko') { // loikka: takajalat yhdessä, etujalat yhdessä vastakkaiseen suuntaan
      const h = sin(w), ilmassa = max(0, sin(w + .5)), P = max(pysty, pesee * .62), i0 = max(istuu, P), nousu = istuu * .34 * (1 - P) + P * 1.02;
      keho.position.y = l * .075 * ilmassa + P * .085 - nuuska * .062 + ilma; keho.position.x = -P * .09; keho.rotation.z = l * .16 * cos(w + .4) + nousu * (1 - nuuska) - nuuska * .17 + kallistus;
      const r = keho.rotation.z;
      jalat.forEach((j, i) => {
        const etu = i < 2, ero = (i % 2 ? .12 : -.12) * l, pesu = pesee * (.95 + .22 * sin(aika * 15 + (i % 2) * .7));
        j.yla.rotation.z = etu ? l * (-.85 * h + ero) - (istuu * .34 * (1 - P) * (1 - nuuska) - nuuska * .17) - P * (1 - pesee) * .75 + pesu : l * (.95 * h + ero) - i0 * 1.01 - P * .62;
        j.ala.rotation.z = etu ? -l * .7 * max(0, cos(w)) - P * (1 - pesee) * .5 + pesee * 1.05 : l * -.55 * h + i0 * .67 + P * .0;
        j.yla.scale.y = etu ? (1 + istuu * .16 * (1 - P)) * (1 - nuuska * .5) : 1;
      });
      paa.rotation.set(0, katse * (1 - nuuska * .7), -r * .8 + l * .1 - nuuska * (.8 + .05 * sin(aika * 13)) - pesee * (.3 + .1 * sin(aika * 7.5)), 'YZX');
    } else { // ravi: ristikkäiset jalat yhdessä; rotalla sama, mutta pienempi liike
      const r = laji === 'rotta' ? .62 : .5, kettu = laji === 'kettu', I = kettu ? istuu : 0, koukku = kyyry * .8 + nuuska * .42 * (1 - l * .5);
      keho.position.y = l * (kettu ? .014 : .003) * abs(cos(w)) - kyyry * .07 - nuuska * .05 * +kettu + I * .035 + ilma; keho.rotation.z = (kettu ? I * .62 : istuu * .06) - nuuska * .3 * +kettu - venyy * .3 + kallistus; keho.rotation.y = kettu ? 0 : l * .09 * sin(w);
      if (kettu) { keho.position.x = I * .05 - venyy * .04; keho.position.y += venyy * .0; keho.rotation.x = raapii * (.12 + .02 * sin(aika * 50)); }
      const k = keho.rotation.z;
      jalat.forEach((j, i) => {
        const p = w + (i === 0 || i === 3 ? 0 : PI), eteen = max(0, cos(p)), etu = i < 2;
        j.yla.rotation.z = l * r * sin(p); j.ala.rotation.z = (etu ? -1 : 1) * l * (etu ? .95 : .55) * eteen; j.yla.scale.y = 1;
        if (!kettu) return;
        j.yla.rotation.z += (etu ? .62 : -.55) * koukku + (etu ? -I * .62 + venyy * 1.25 : I * .55 + venyy * .3); j.ala.rotation.z += (etu ? -1.15 : 1) * koukku + (etu ? -venyy * .25 : I * .0);
        if (etu) j.yla.scale.y = (1 + I * .22) * (1 - nuuska * .22); else if (I) { j.yla.rotation.z += -I * 1.5 ; j.ala.rotation.z += I * 1.62; }
        if (i === 3 && raapii) { j.yla.rotation.z = valissa(j.yla.rotation.z, .55 + .3 * sin(aika * 50), raapii); j.ala.rotation.z = valissa(j.ala.rotation.z, .35 + .35 * sin(aika * 50 + .6), raapii); }
      });
      const nuuskii = (1 - l) * (laji === 'rotta' ? .12 * sin(aika * 17) : 0);
      paa.rotation.set(raapii * .45, katse, (kettu ? -.12 * l - k * .85 - nuuska * (1.08 + .05 * sin(aika * 11)) - kyyry * .12 : 0) + nuuskii, 'YZX');
    }
    if (laji !== 'rotta') paa.position.set(M.n.paa[0], M.n.paa[1] - nuuska * .016, 0);
    hanta.rotation.set(0, laji === 'rusakko' ? 0 : (.1 + .1 * l) * sin(laji === 'rotta' ? w * .5 + aika : w) + (laji === 'kettu' ? (1 - l) * .22 * sin(aika * 1.1) * sin(aika * .37) : 0), laji === 'kettu' ? -.12 * l + .35 * (1 - l) * (1 - istuu) - istuu * .25 : 0);
  }
  return { ryhma, keho, asento, askel: M.askel * KOKO[laji] };
}

// maailma: { rata, korkeus(x, y), pituus = ratikan pituus }
export function teeElaimet(scene, d, siemen, aina, maailma) {
  const satu = arpa(siemen), aine = valaise(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, envMapIntensity: .7 }));
  const polut = POLUT.map(p => {
    const u = [0]; for (let i = 1; i < p.pisteet.length; i++) u.push(u[i - 1] + Math.hypot(p.pisteet[i][0] - p.pisteet[i - 1][0], p.pisteet[i][1] - p.pisteet[i - 1][1]));
    return { ...p, u, pituus: u.at(-1), arvottu: false, e: null };
  }).flatMap(p => p.laji === 'rotta' ? [p] : [p, p.toveri = { ...p, pari: p, toveri: p }]);   // pari = saman reitin toinen eläin
  let viime = null;   // kohta, jossa viimeksi näkyi eläin
  const nahty = new Set(), luoti = maailma.pituus / 2, YLITTAA = .7;
  const osat = { scene, d, satu, aina, aine, aani: (...a) => aani?.(...a), ...maailma }, kohtaukset = ROTTAPAIKAT.map(M => ({ M, arvottu: false, k: teeRottakohtaus({ ...osat, M }, teeElain) })), kohtaus = kohtaukset[0].k, torilokit = teeTorilokit(osat);
  let aani = null;
  const juoksee = oma => kohtaukset.some(q => q.k !== oma && q.k.tila.rotta);   // kiskoilla on vain yksi rotta kerrallaan
  const arvo = ([a, b]) => valissa(a, b, satu());
  function paikka(p, s) { // [x, korkeus, z] ja ylämäki
    const u = max(0, min(p.pituus - .001, s)); let i = 0; while (p.u[i + 1] <= u) i++;
    const a = p.pisteet[i], b = p.pisteet[i + 1], t = (u - p.u[i]) / (p.u[i + 1] - p.u[i]);
    return [valissa(a[0], b[0], t), valissa(a[2], b[2], t), -valissa(a[1], b[1], t), (b[2] - a[2]) / (p.u[i + 1] - p.u[i])];
  }
  function ilmesty(p) {
    const T = TAVAT[p.laji], e = p.e = { ...teeElain(p.laji, aine), s: p.pituus * (.15 + .7 * satu()), suunta: satu() < .5 ? -1 : 1, matka: 0, tauko: arvo(T.tauko), vaihe: 0, v: 0, istuu: 1, katse: 0, katsoo: 0, pelko: 0, maki: 0, kulma: null, aika: satu() * 9 };
    if (PUUHAT[p.laji]) { Object.assign(e, { m: {}, mieli: Object.fromEntries(PUUHAT[p.laji].map(q => [q.n, .4 + 1.4 * satu()])), luonne: .88 + .26 * satu(), istuu: 0, paikallaan: 0, kaannos: 0, paa: 0, ajelu: satu() * 20, raja: null, loikka: 0 }); valitse(p); e.puuha.jaljella *= satu(); }   // jokaisella on omat tapansa
    if (p.pari?.e) { const o = p.pari.e.s, k = 2.5 + 3 * satu(); e.s = o + k < p.pituus - 1 ? o + k : o - k; }
    scene.add(e.ryhma); nahty.add(p.laji); return e;
  }
  // Radan ylitys: eläin puuhailee reunan lähellä, hiipii radan viereen, kun ratikka lähestyy, ja lähtee vain, kun ehtii varmasti. Välillä se lähtee jo kaukaa ja ravaa rauhassa.
  function valmistaYlitys(p, s, suunta) {
    const T = TAVAT[p.laji], e = p.e, sopivat = (p.yli ?? []).map((q, i) => [...q, p.jatko?.[i]]).filter(([m]) => (m - s) * suunta - luoti > 75 && abs(m - (p.pari?.e?.yli?.m ?? -99)) > 1.5); if (!sopivat.length) return;
    const [m, L, J] = sopivat[satu() * sopivat.length | 0], [ax, ay] = L[0]; let i = 0, d = 1e9;
    p.pisteet.forEach((q, k) => { const e = Math.hypot(q[0] - ax, q[1] - ay); if (e < d) { d = e; i = k; } });
    if (p.pari?.e && abs(p.u[i] - p.pari.e.s) < 2) return;
    const s0 = p.u[i]; e.s = max(.5, min(p.pituus - .5, s0 + (satu() < .5 ? -1 : 1) * (1.5 + 6 * satu()))); e.suunta = s0 > e.s ? 1 : -1;
    e.yli = { m, L, J, s0, u: 0, pituus: Math.hypot(L.at(-1)[0] - ax, L.at(-1)[1] - ay), tila: 'puuhailee', v: satu() < .35 ? T.v * (1.25 + .4 * satu()) : T.juoksu * (.88 + .14 * satu()), vara: 4 + 26 * satu() * satu(), aalto: (satu() - .5) * .5 };
  }
  const aikaa = (Y, v) => (Y.pituus - Y.u + 1) / v + .3, turva = (Y, v, nopeus) => { const a = aikaa(Y, v); return nopeus * a + .7 * a * a + 5; };   // m, jotka ratikka voi enintään kulkea ylityksen aikana
  function ylita(p, dt, s, ratikka, nopeus, suunta) { // palauttaa false, kun eläin liikkuu tavalliseen tapaan
    const e = p.e, Y = e.yli, T = TAVAT[p.laji]; if (!Y) return false;
    const k = (Y.m - s) * suunta - luoti, raja = turva(Y, Y.v, max(nopeus, 2)) + Y.vara;
    if (Y.tila !== 'juoksee') {
      if (k < turva(Y, T.juoksu, nopeus)) { e.yli = null; e.raja = null; return false; }   // ei ehdi: jää omalle puolelleen
      if (Y.tila === 'puuhailee') { e.raja = [Y.s0 - 9, Y.s0 + 9]; if (k < raja + 3 + nopeus * (.5 + abs(e.s - Y.s0) / (p.laji === 'kettu' ? 1.5 : 2.4))) { Y.tila = 'reunaan'; e.kohde = Y.s0; } else return false; }
      if (Y.tila === 'reunaan') { if (abs(e.s - Y.s0) > .12) { e.hoppu = abs(e.s - Y.s0) / max(.5, (k - raja) / max(nopeus, 2) - .6); return false; } Y.tila = 'vaanii'; e.s = Y.s0; e.kohde = null; aloita(p, { n: 'vaanii', kesto: [99, 99], m: p.laji === 'kettu' ? { kyyry: .8 } : {}, istuu: 0, paa: 0 }); e.katsoo = 1; }
      if (Y.tila === 'vaanii') {
        if (k > raja) return false;
        if (k < turva(Y, Y.v, nopeus)) Y.v = T.juoksu;
        if (maailma.autoton && !maailma.autoton(Y.L, aikaa(Y, Y.v))) return false;   // auto on tulossa: odotetaan
        Y.tila = 'juoksee'; e.raja = null; e.katsoo = 0; e.puuha = { n: 'juoksee', m: {}, istuu: 0, paa: 0 };
      }
    }
    e.aika += dt; if (k < turva(Y, Y.v, nopeus)) Y.v = T.juoksu;
    e.v = kohti(e.v, Y.v, dt * 6); Y.u += e.v * dt;
    const n = Y.L.length - 1, t = min(n - .001, Y.u / Y.pituus * n), i = t | 0, a = Y.L[i], b = Y.L[i + 1], f = t - i, A = Y.L[0], B = Y.L[n], g = Math.atan2(B[1] - A[1], B[0] - A[0]), w = Y.aalto * sin(t / n * PI) ** 2, dw = Y.aalto * sin(2 * t / n * PI) * PI / Y.pituus;
    e.vaihe = (e.vaihe + e.v * dt / (e.askel * valissa(1, 1.9, min(1, max(0, e.v - T.v) / 4)))) % 1; puuhaa(e, dt);
    aseta(e, valissa(a[0], b[0], f) - sin(g) * w, valissa(a[2], b[2], f), -(valissa(a[1], b[1], f) + cos(g) * w), g + dw, 0, 1, ratikka, dt);
    if (Y.u >= Y.pituus) { // yli päästiin: matka jatkuu puiden suuntaan, yleensä vilkaisun jälkeen
      if (Y.J) { const u = [0]; for (let i = 1; i < Y.J.length; i++) u.push(u[i - 1] + Math.hypot(Y.J[i][0] - Y.J[i - 1][0], Y.J[i][1] - Y.J[i - 1][1])); e.polku = { pisteet: Y.J, u, pituus: u.at(-1) }; e.s = 0; e.suunta = 1; e.ajelu = 0; aloita(p, { n: 'pois', matka: [3, 11], v: [Y.v * .8, Y.v], paa: 0 }); e.seuraavaksi = satu() < .7 ? 'vilkaisee' : null; }
      else { e.s = Y.s0; e.polku = { pisteet: Y.L, u: Y.L.map((_, i) => i * Y.pituus / n), pituus: Y.pituus }; e.s = Y.pituus; e.raja = [Y.pituus - 1.5, Y.pituus]; aloita(p, { n: 'vilkaisee', kesto: [1, 3], paa: 1 }); }
      e.yli = null; e.ylitti = true;
    }
    return true;
  }
  // ---- puuhat: eläin valitsee itse, mitä se tekee seuraavaksi
  function aloita(p, q) {
    const e = p.e; e.puuha = { ...q, m: q.m ?? {}, istuu: q.istuu ?? 0, jaljella: arvo(q.kesto ?? q.matka), kello: 0, nopeus: q.v ? arvo(q.v) * e.luonne : 0 }; e.katsoo = 0;
  }
  function valitse(p) {
    const e = p.e, L = PUUHAT[p.laji], P = polkuna(p);
    if (e.seuraavaksi) { e.seuraavaksi = null; e.viime = 'vilkaisee'; aloita(p, { n: 'vilkaisee', kesto: [.8, 2.6], paa: 1 }); e.katsoo = 1; return; }
    const paino = q => q.n === e.viime ? 0 : q.paino * (e.mieli[q.n] ?? 1) * (q.matka && e.paikallaan > 1 ? 4 : 1) * (e.ylitti && q.matka ? 1.6 : 1); let a = satu() * L.reduce((x, q) => x + paino(q), 0), q = L[0];
    for (const o of L) if ((a -= paino(o)) <= 0) { q = o; break; }
    e.viime = q.n; e.paikallaan = q.matka ? 0 : e.paikallaan + 1; aloita(p, q);
    if (q.matka) { // mihin suuntaan: yleensä eteenpäin, reitin päässä takaisin
      const [x, y] = e.raja ?? [.4, P.pituus - .4], tila = e.suunta > 0 ? y - e.s : e.s - x; if (tila < 1.2 || satu() < (e.ylitti ? .08 : .22)) e.suunta *= -1;
      e.puuha.jaljella = min(e.puuha.jaljella, max(.3, e.suunta > 0 ? y - e.s : e.s - x));
    }
  }
  const polkuna = p => p.e.polku ?? p, LISAT = ['nuuska', 'kyyry', 'raapii', 'pesee', 'pysty', 'venyy'];
  function puuhaa(e, dt) { // asento liukuu puuhasta toiseen ja pää kääntyilee nykäyksittäin kuten oikealla eläimellä
    const q = e.puuha, m = e.m; q.kello += dt; for (const n of LISAT) m[n] = kohti(m[n] ?? 0, q.m[n] ?? 0, dt * (n === 'venyy' ? 2.5 : 5)); e.istuu = kohti(e.istuu, q.istuu, dt * 4);
    m.ilma = m.kallistus = 0;
    if (q.n === 'hiiresta') { // kettu kuulee hiiren: kyyristyy, loikkaa ja iskee kuonon maahan
      const t = q.kello, h = (t - 1.5) / .62; m.kyyry = kohti(m.kyyry, t > .5 && t < 1.5 ? 1 : 0, dt * 6); m.nuuska = kohti(m.nuuska, h > .75 ? 1 : 0, dt * 9);
      if (h > 0 && h < 1) { m.ilma = .42 * 4 * h * (1 - h); m.kallistus = .55 * cos(h * PI) - .1; e.loikka = 1.15 / .62; } else e.loikka = 0;
    } else e.loikka = 0;
    if (q.n === 'vaanii' && (e.levoton = (e.levoton ?? 0) - dt) < 0) { // radan vieressä: kyyristyy, nousee, vilkaisee ratikkaa ja toiselle puolelle
      e.levoton = .35 + .7 * satu(); q.m = e.askel < 1.5 ? { kyyry: .2 + .8 * satu() } : satu() < .45 ? { pysty: .3 + .5 * satu() } : satu() < .4 ? { nuuska: .7 } : {}; q.istuu = e.askel < 1.5 ? 0 : satu() < .5 ? .7 : .2; e.katsoo = satu() < .6 ? 1 : 0; e.paa = (satu() - .5) * 1.4;
    }
    if ((e.kaannos -= dt) < 0) { e.kaannos = .35 + 1.9 * satu() * satu() + (q.paa < .5 ? .5 : 0); e.paa = (satu() * 2 - 1) * 1.15 * q.paa; if (q.paa > .6 && satu() < .3) e.katsoo = satu() < .5 ? 1 : 0; }
  }
  function aseta(e, x, y, z, suunta, maki, l, ratikka, dt) {
    e.kulma ??= suunta; let ero = (suunta - e.kulma) % (2 * PI); if (ero > PI) ero -= 2 * PI; if (ero < -PI) ero += 2 * PI; e.kulma += ero * min(1, dt * (e.puuha && e.v < 3 ? 4 : 6)); e.ero = ero; e.maki = kohti(e.maki, maki, dt * 9);
    // tauolla eläin kääntää päänsä ratikkaa kohti tai katselee ympärilleen
    let k = Math.atan2(-(ratikka[2] - z), ratikka[0] - x) - e.kulma; k = Math.atan2(sin(k), cos(k));
    e.katse = kohti(e.katse, e.puuha ? (e.katsoo ? max(-1.2, min(1.2, k)) : e.paa) : l > .5 ? 0 : e.katsoo ? max(-1.15, min(1.15, k)) : .5 * sin(e.aika * .8), dt * (e.puuha ? 9 : 5));
    e.ryhma.position.set(x, y, z); e.ryhma.rotation.set(0, e.kulma, e.maki, 'YZX'); e.asento(e.vaihe, l, e.istuu, e.katse, e.aika, e.m);
  }
  function piilota(p) { if (p.e) scene.remove(p.e.ryhma); p.e = null; } // verkot ovat yhteisiä, joten niitä ei vapauteta
  function elele(p, dt, ratikka, nopeus) { // kettu ja rusakko: puuhasta toiseen reitillä
    const e = p.e, T = TAVAT[p.laji], P = polkuna(p), q = e.puuha; e.aika += dt;
    const [x0, , z0] = paikka(P, e.s), lahella = Math.hypot(x0 - ratikka[0], z0 - ratikka[2]);
    if (lahella < 24 && nopeus > 4 && !e.pelko && e.kohde == null) { // ratikka tulee läheltä: toinen pakenee, toinen jää katsomaan
      if (satu() < T.arka * dt * 1.5) pakene(p); else if (!e.katsoo && e.puuha.n !== 'vilkaisee' && satu() < dt * .5) { aloita(p, { n: 'vilkaisee', kesto: [1, 2.6], paa: 1 }); e.katsoo = 1; }
    }
    let v = 0; const [a, b] = e.raja ?? [.3, P.pituus - .3];
    if (e.kohde != null) { e.suunta = e.kohde > e.s ? 1 : -1; v = max(.5, min(T.juoksu * .8, e.hoppu)); if (q.n !== 'reunaan') aloita(p, { n: 'reunaan', matka: [99, 99], v: [1, 1], m: p.laji === 'kettu' ? { kyyry: .35 } : {}, paa: .2 }); }
    else if (q.nopeus) v = q.nopeus; else if (e.loikka) v = e.loikka;
    if (abs(e.ero ?? 0) > .8 && v) v = min(v, .35);   // ensin käännytään
    e.v = kohti(e.v, v, dt * (v > e.v ? 4 : 6)); if (!v && e.v < .04) e.v = 0;
    const rytmi = p.laji === 'rusakko' && e.v < 5 ? .35 + 1.02 * max(0, sin(e.vaihe * 2 * PI + .5)) * 1.27 : 1, d = e.v * rytmi * dt;   // rusakko etenee loikka kerrallaan
    let uusi = e.s + e.suunta * d; if (e.kohde != null && (e.kohde - uusi) * e.suunta < 0) uusi = e.kohde; e.s = max(.05, min(P.pituus - .05, uusi)); e.ajelu += d;
    q.jaljella -= q.nopeus ? d : dt; if (e.kohde == null && (q.jaljella <= 0 || (q.nopeus && (e.suunta > 0 ? e.s > b - .05 : e.s < a + .05) && !e.pelko))) { e.pelko = 0; valitse(p); }
    const o = p.toveri?.e; if (o && polkuna(p.toveri) === P && o.yli?.tila !== 'juoksee' && e.kohde == null && abs(e.s - o.s) < 1.4 && (o.s - e.s) * e.suunta > 0) e.suunta *= -1;   // kaverin läpi ei kävellä
    puuhaa(e, dt); const l = e.loikka ? 0 : min(1, max(e.v / T.v * (e.v < T.v ? 1.15 : 1), e.v || q.nopeus ? min(.5, abs(e.ero ?? 0) * .6) : 0)), pituus = e.askel * (e.v > T.v * 1.6 ? 1.9 : e.v < 1 ? .72 : 1);
    e.vaihe = (e.vaihe + max(e.loikka ? 0 : e.v, l > .1 ? .5 : 0) * dt / pituus) % 1; if (!e.v && p.laji === 'rusakko') e.vaihe = kohti(e.vaihe, 0, dt * 4);
    const f = min(1, e.ajelu / 6), sivu = (s, k = f * (e.yli ? max(0, min(1, abs(s - e.yli.s0) / 4)) : 1)) => (.34 * sin(s * .41 + e.luonne * 30) + .16 * sin(s * 1.07)) * k;   // ei viivasuoraan
    const A = paikka(P, e.s - .3), B = paikka(P, e.s + .3), [x, y, z, maki] = paikka(P, e.s), g = Math.atan2(-(B[2] - A[2]), B[0] - A[0]), w = sivu(e.s), dw = (sivu(e.s + .3) - sivu(e.s - .3)) / .6;
    let suunta = g + dw + (e.suunta < 0 ? PI : 0);
    aseta(e, x - sin(g) * w, y, z - cos(g) * w, suunta, Math.atan(maki * e.suunta), l, ratikka, dt);
  }
  function pakene(p) { const e = p.e, T = TAVAT[p.laji]; e.pelko = 1; aloita(p, { n: 'pakenee', matka: [10, 22], v: [T.juoksu * .8, T.juoksu], paa: 0 }); e.seuraavaksi = 'vilkaisee'; }
  function liiku(p, dt, ratikka, nopeus) {
    if (PUUHAT[p.laji]) return elele(p, dt, ratikka, nopeus);
    const e = p.e, T = TAVAT[p.laji]; e.aika += dt;
    const [x0, , z0] = paikka(p, e.s), lahella = Math.hypot(x0 - ratikka[0], z0 - ratikka[2]);
    if (lahella < 22 && nopeus > 4 && !e.pelko && satu() < T.arka * dt * 1.5) { e.pelko = 1; e.tauko = 0; e.matka = 14 + 10 * satu(); }
    if (e.tauko > 0) {
      e.tauko -= dt; if (e.tauko <= 0) { e.matka = arvo(T.matka); if (satu() < .18) e.suunta *= -1; }
    } else {
      e.matka -= e.v * dt; e.s += e.suunta * e.v * dt;
      if (e.matka <= 0) { e.tauko = arvo(T.tauko); e.pelko = 0; e.katsoo = satu() < .6 ? 1 : 0; }
      if (e.s < .3 || e.s > p.pituus - .3) { e.s = max(.3, min(p.pituus - .3, e.s)); e.suunta = e.s < 1 ? 1 : -1; e.tauko = arvo(T.tauko); e.pelko = 0; }
    }
    const o = p.toveri?.e; if (o && abs(e.s - o.s) < 1.4 && (o.s - e.s) * e.suunta > 0) e.suunta *= -1;   // kaverin läpi ei kävellä
    const v = e.tauko > 0 ? 0 : e.pelko ? T.juoksu : T.v; e.v = kohti(e.v, v, dt * 7); if (!v && e.v < .05) e.v = 0;
    const l = min(1, e.v / T.v), pituus = e.askel * (e.pelko ? 1.9 : 1); e.vaihe = (e.vaihe + e.v * dt / pituus) % 1; e.istuu = kohti(e.istuu, e.tauko > .5 ? 1 : 0, dt * 5);
    const [x, y, z, maki] = paikka(p, e.s), a = paikka(p, e.s - .35), b = paikka(p, e.s + .35), suunta = Math.atan2(-(b[2] - a[2]) * e.suunta, (b[0] - a[0]) * e.suunta);
    aseta(e, x, y, z, suunta, Math.atan(maki * e.suunta), l, ratikka, dt);
  }
  [...Object.keys(TAVAT), 'lokki', 'naakka'].forEach((laji, i) => setTimeout(() => elainmalli(laji), 2000 + i * 700));   // mallit valmiiksi jo valikossa, jotta ajo ei nyi
  return {
    polut,
    // palauttaa true, kun jokin eläin on näkyvissä ja kuva pitää piirtää
    askel(dt, s, ratikka, nopeus, suunta = 1) {
      let nakyvissa = false; for (const q of kohtaukset) if (q.k.askel(dt, s, nopeus, suunta)) nakyvissa = true;
      for (const q of kohtaukset.slice(1)) { // sillan länsipää arvotaan erikseen; itäpään rotta arvotaan reittinsä kanssa alempana
        const e = abs(q.M - s); if (e > POIS) q.arvottu = false;
        else if (e < NAKYY && !q.arvottu) { q.arvottu = true; const T = TAVAT.rotta; if (!q.k.kesken && !juoksee(q.k) && (aina || satu() < valissa(...T.mahdollisuus, VALO.uYo.value)) && q.k.aloita(suunta, s)) nahty.add('rotta'); }
      }
      viime ??= s; if (torilokit.askel(dt, s, nopeus)) nakyvissa = true;
      for (const p of polut) {
        const e = abs(p.m - s);
        if (e > POIS) { if (p.e) piilota(p); p.arvottu = false; continue; }
        if (e < NAKYY && !p.arvottu) { p.arvottu = true; const T = TAVAT[p.laji], [a, b] = T.mahdollisuus; if (p.pari ? p.pari.e && (aina || satu() < T.pari) : aina || abs(s - viime) > KUIVA || satu() < max(nahty.has(p.laji) ? 0 : T.ensi, valissa(a, b, VALO.uYo.value))) { if (p.laji === 'rotta' && (kohtaus.kesken || !juoksee(kohtaus) && (aina || satu() < .65) && kohtaus.aloita(suunta, s))) { nahty.add('rotta'); continue; } ilmesty(p); viime = p.m; if (satu() < YLITTAA) valmistaYlitys(p, s, suunta); } }
        if (p.e) { nakyvissa = true; if (!ylita(p, dt, s, ratikka, nopeus, suunta)) liiku(p, dt, ratikka, nopeus); }
      }
      return nakyvissa;
    },
    alusta() { for (const p of polut) { piilota(p); p.arvottu = false; } nahty.clear(); viime = null; for (const q of kohtaukset) { q.arvottu = false; q.k.alusta(); } torilokit.alusta(); },
    kello(s, suunta) { // soittokello säikäyttää rotan pois kiskoilta; kettu ja rusakko nostavat päänsä tai pinkaisevat karkuun
      for (const q of kohtaukset) q.k.kello(s, suunta);
      for (const p of polut) if (p.e && PUUHAT[p.laji] && p.e.kohde == null && !['vaanii', 'juoksee'].includes(p.e.yli?.tila) && abs(p.m - s) < 70) { if (satu() < .35 && !p.e.yli) pakene(p); else { aloita(p, { n: 'vilkaisee', kesto: [1.5, 3.5], istuu: 0, m: p.laji === 'rusakko' ? { pysty: 1 } : {}, paa: 1 }); p.e.katsoo = 1; } }
    },
    aaneksi(f) { aani = f; }, kohtaus, kohtaukset, torilokit,
    tuo(p) { p.arvottu = true; return p.e ?? ilmesty(p); }, // testejä varten
  };
}
