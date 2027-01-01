// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Eläimet radan varrella: rotta jokirannassa, kettu Joukahaisenkadulta Varissuolle ja rusakko Satamasta asemalle.
// Jokainen reitti arvotaan erikseen, kun ratikka lähestyy sitä. Laji, jota ei ole vielä nähty, tulee helpommin (ensi), ja jos matkalla ei ole
// näkynyt mitään KUIVA metriin, seuraava eläin tulee varmasti. Kettu tai rusakko voi saada kaverin (pari).
// Kettu ja rusakko juoksevat usein radan yli ratikan edessä ja ehtivät aina. Vain rotta voi jäädä alle (rottakohtaus.js).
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
  function asento(vaihe, l, istuu, katse, aika) {
    const w = vaihe * 2 * PI;
    if (laji === 'rusakko') { // loikka: takajalat yhdessä, etujalat yhdessä vastakkaiseen suuntaan
      const h = sin(w), ilmassa = max(0, sin(w + .5));
      keho.position.y = l * .075 * ilmassa; keho.rotation.z = l * .16 * cos(w + .4) + istuu * .34;
      jalat.forEach((j, i) => {
        const etu = i < 2, ero = (i % 2 ? .12 : -.12) * l;
        j.yla.rotation.z = etu ? l * (-.85 * h + ero) - istuu * .34 : l * (.95 * h + ero) - istuu * 1.01; j.ala.rotation.z = etu ? -l * .7 * max(0, cos(w)) : l * -.55 * h + istuu * .67;
        j.yla.scale.y = etu ? 1 + istuu * .16 : 1;
      });
      paa.rotation.set(0, katse, -keho.rotation.z * .8 + l * .1, 'YZX');
    } else { // ravi: ristikkäiset jalat yhdessä; rotalla sama, mutta pienempi liike
      const r = laji === 'rotta' ? .62 : .5;
      keho.position.y = l * (laji === 'rotta' ? .003 : .014) * abs(cos(w)); keho.rotation.z = istuu * .06; keho.rotation.y = laji === 'rotta' ? l * .09 * sin(w) : 0;
      jalat.forEach((j, i) => {
        const p = w + (i === 0 || i === 3 ? 0 : PI), eteen = max(0, cos(p));
        j.yla.rotation.z = l * r * sin(p); j.ala.rotation.z = (i < 2 ? -1 : 1) * l * (i < 2 ? .95 : .55) * eteen;
      });
      const nuuskii = (1 - l) * (laji === 'rotta' ? .12 * sin(aika * 17) : 0);
      paa.rotation.set(0, katse, (laji === 'kettu' ? -.12 * l : 0) + nuuskii, 'YZX');
    }
    hanta.rotation.set(0, laji === 'rusakko' ? 0 : (.1 + .1 * l) * sin(laji === 'rotta' ? w * .5 + aika : w), laji === 'kettu' ? -.12 * l + .35 * (1 - l) : 0);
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
    if (p.pari?.e) { const o = p.pari.e.s, k = 2.5 + 3 * satu(); e.s = o + k < p.pituus - 1 ? o + k : o - k; }
    scene.add(e.ryhma); nahty.add(p.laji); return e;
  }
  // Radan ylitys: eläin odottaa reitin kohdassa, josta matka on mitattu vapaaksi, ja lähtee, kun ratikan keulaan on vielä reilusti matkaa.
  function valmistaYlitys(p, s, suunta) {
    const sopivat = (p.yli ?? []).filter(([m]) => (m - s) * suunta - luoti > 75 && abs(m - (p.pari?.e?.yli?.m ?? -99)) > 1.5); if (!sopivat.length) return;
    const [m, L] = sopivat[satu() * sopivat.length | 0], [ax, ay] = L[0]; let i = 0, d = 1e9;
    p.pisteet.forEach((q, k) => { const e = Math.hypot(q[0] - ax, q[1] - ay); if (e < d) { d = e; i = k; } });
    if (p.pari?.e && abs(p.u[i] - p.pari.e.s) < 2) return;
    p.e.s = p.u[i]; p.e.yli = { m, L, u: 0, pituus: Math.hypot(L.at(-1)[0] - ax, L.at(-1)[1] - ay), tila: 'odottaa' };
  }
  function ylita(p, dt, s, ratikka, nopeus, suunta) { // palauttaa false, kun eläin liikkuu tavalliseen tapaan
    const e = p.e, Y = e.yli, T = TAVAT[p.laji]; if (!Y) return false;
    const k = (Y.m - s) * suunta - luoti; e.aika += dt;
    if (Y.tila === 'odottaa') { if (nopeus > 2.5 && k < nopeus * T.varoaika + 12) { if (k > nopeus * (T.varoaika - 1) + 6) Y.tila = 'juoksee'; else { e.yli = null; return false; } } else if (k < 0) { e.yli = null; return false; } }
    const juoksee = Y.tila === 'juoksee'; e.v = kohti(e.v, juoksee ? T.juoksu : 0, dt * (juoksee ? 6 : 9)); if (!juoksee && e.v < .05) e.v = 0;
    if (juoksee) { Y.u += e.v * dt; if (Y.u >= Y.pituus) { Y.u = Y.pituus; Y.tila = 'perillä'; e.katsoo = 1; } }
    const n = Y.L.length - 1, t = min(n - .001, Y.u / Y.pituus * n), i = t | 0, a = Y.L[i], b = Y.L[i + 1], f = t - i, A = Y.L[0], B = Y.L[n], l = min(1, e.v / T.v);
    e.vaihe = (e.vaihe + e.v * dt / (e.askel * 1.9)) % 1; e.istuu = kohti(e.istuu, juoksee || (Y.tila === 'odottaa' && nopeus > 2.5 && k < nopeus * (T.varoaika + 1.2) + 12) ? 0 : 1, dt * 5);
    aseta(e, valissa(a[0], b[0], f), valissa(a[2], b[2], f), -valissa(a[1], b[1], f), Math.atan2(B[1] - A[1], B[0] - A[0]), 0, l, ratikka, dt); return true;
  }
  function aseta(e, x, y, z, suunta, maki, l, ratikka, dt) {
    e.kulma ??= suunta; let ero = (suunta - e.kulma) % (2 * PI); if (ero > PI) ero -= 2 * PI; if (ero < -PI) ero += 2 * PI; e.kulma += ero * min(1, dt * 6); e.maki = kohti(e.maki, maki, dt * 9);
    // tauolla eläin kääntää päänsä ratikkaa kohti tai katselee ympärilleen
    let k = Math.atan2(-(ratikka[2] - z), ratikka[0] - x) - e.kulma; k = Math.atan2(sin(k), cos(k));
    e.katse = kohti(e.katse, l > .5 ? 0 : e.katsoo ? max(-1.15, min(1.15, k)) : .5 * sin(e.aika * .8), dt * 5);
    e.ryhma.position.set(x, y, z); e.ryhma.rotation.set(0, e.kulma, e.maki, 'YZX'); e.asento(e.vaihe, l, e.istuu, e.katse, e.aika);
  }
  function piilota(p) { if (p.e) scene.remove(p.e.ryhma); p.e = null; } // verkot ovat yhteisiä, joten niitä ei vapauteta
  function liiku(p, dt, ratikka, nopeus) {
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
    const o = p.toveri?.e; if (o && !['juoksee', 'perillä'].includes(o.yli?.tila) && abs(e.s - o.s) < 1.4 && (o.s - e.s) * e.suunta > 0) e.suunta *= -1;   // kaverin läpi ei kävellä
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
    kello(s, suunta) { for (const q of kohtaukset) q.k.kello(s, suunta); },   // soittokello säikäyttää rotan pois kiskoilta
    aaneksi(f) { aani = f; }, kohtaus, kohtaukset, torilokit,
    tuo(p) { p.arvottu = true; return p.e ?? ilmesty(p); }, // testejä varten
  };
}
