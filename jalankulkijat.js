// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Jalankulkijat: kävelevät jalkakäytävää suojatielle, odottavat ratikkaa ja autoja, ylittävät kadun ja jatkavat matkaa.
// Reitit (jalankulkijat.json) tekee koe/liikenne/jalkareitit.py. Hahmot ovat samoja kuin pysäkeillä (hahmo.js).
import * as THREE from 'three';
import { arpa } from './aineet.js';
import { TYYPIT } from './autot.js';
import { hahmoaine, muoto } from './hahmo.js';
import { VALO } from './valot.js';

const NAKYY = 230, ENINTAAN = 110;             // m ratikasta: kauempana ei ole kävelijöitä
const KEULA = 13.9, RATA = 3.5, AUTO = 1.4, BUSSI = 15.4;    // m: ratikan keskeltä keulaan; kuinka lähelle radan ja kaistan keskiviivaa kävelijä ei jää seisomaan
const KIIHTYY = 1.15, HUIPPU = 13.9;           // m/s², m/s: nopein mahdollinen ratikka tasaisella
const HITAIN = 1.15, VARA = 1, JARRU = 2.4;   // m/s, s, m/s²: kävelijä varautuu hitaaseen vauhtiin, autot ehtivät pysähtyä tasaisesti
const RAKO = .9, LEPO = 6, KESTO = 11;         // m: tätä kapeampaan väliin ei pysähdytä; s: autojen vuoro kävelijöiden jälkeen ja kävelijöiden pisin yhtenäinen vuoro
const PAIKAT = [.4, -.4, 1.1, -1.1];           // odotuspaikat kadun reunassa, + = oikealle
const { min, max, abs, sqrt, hypot, atan2, sin, cos, floor } = Math;
const rajaa = (v, a, b) => max(a, min(b, v)), kohti = (v, w, d) => v < w ? min(w, v + d) : max(w, v - d);

// murtoviiva [[x, y, z]…] pelin akseleissa: paikka ja suunta matkan mukaan
function teeViiva(p) {
  const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2]));
  return { pituus: s.at(-1), s, p, kohta(x) { let a = 0, b = s.length - 1; x = rajaa(x, 0, s[b]); while (b - a > 1) { const c = (a + b) >> 1; if (s[c] <= x) a = c; else b = c; } const f = (x - s[a]) / (s[b] - s[a] || 1), u = p[a], v = p[b]; return [u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f, u[2] + (v[2] - u[2]) * f]; } };
}

export function teeJalankulkijat(scene, { ajo, rata, liikenne, matkustajat, siemen }) {
  const { t } = ajo, r = arpa(siemen + 311), sek = (a, b) => a + (b - a) * r(), aika = { value: 0 }, [aine, syvyys] = hahmoaine(aika);
  let tiet = [], verkot = null, lista = [], katsoja = null, lahi = 14, kevyt = false, viime = t.s, laskuri = 0, haettu = false;

  function teeVerkot() {
    verkot = [true, false].map(tarkka => {
      const geo = muoto(tarkka), luku = () => new THREE.InstancedBufferAttribute(new Float32Array(ENINTAAN * 4), 4), v = new THREE.InstancedMesh(geo, aine, ENINTAAN);
      geo.setAttribute('aAsento', v.asento = luku()); geo.setAttribute('aMuut', v.muut = luku()); v.suojatiella = true;   // autot väistävät näitä suojatien varauksista
      v.customDepthMaterial = syvyys; v.frustumCulled = false; v.castShadow = v.receiveShadow = true; v.count = 0; scene.add(v); return v;
    });
  }
  function hae() {
    haettu = true;
    fetch(new URL('jalankulkijat.json', import.meta.url)).then(v => { if (!v.ok) throw new Error(`jalankulkijat.json ${v.status}`); return v.json(); }).then(d => {
      const k = l => l.map(([x, y, z]) => [x, z, -y]);
      tiet = d.map(q => { const yli = teeViiva(k(q.yli)), c = yli.kohta(yli.pituus / 2); return { m: q.m, laji: q.laji, yli, keski: c, paat: [q.alku.map(k), q.loppu.map(k)], reitit: new Map(), alueita: -1, vyot: [], paalla: false, seuraava: 0 }; });
      teeVerkot();
    }).catch(e => console.warn('Jalankulkijat eivät latautuneet', e));
  }

  // ------------------------------------------------ mitä suojatiellä ylitetään: kaistat ja rata matkana suojatien alusta
  const naytteet = new Map();                  // kaista -> karkeat pisteet
  function kaistalta(q) { let n = naytteet.get(q); if (!n) { n = []; for (let p = 0; p <= q.pituus; p += 4) { const [x, , z] = q.paikka(p); n.push(x, z); } naytteet.set(q, n); } return n; }
  function suojatielle(k, x, z) { // matka suojatien alusta ja etäisyys keskiviivasta
    const { p, s } = k.yli; let paras = null;
    for (let i = 1; i < p.length; i++) { const ax = p[i - 1][0], az = p[i - 1][2], ux = p[i][0] - ax, uz = p[i][2] - az, l = ux * ux + uz * uz, f = ((x - ax) * ux + (z - az) * uz) / l; if (f < -.001 || f > 1.001) continue; const e = hypot(x - ax - ux * f, z - az - uz * f); if (!paras || e < paras.e) paras = { e, u: s[i - 1] + (s[i] - s[i - 1]) * f }; }
    return paras;
  }
  // mihin auto pysähtyy: suojatien eteen, tai jos suojatie on risteyksen takana, jo risteyksen pysäytysviivalle
  const pysahtyy = (q, p0, p1, bussi) => min(p0, ...q.portit.filter(g => g.viiva < p0 + 1 && (p1 < g.ulos + 8 || (bussi && p0 - BUSSI < g.ulos))).map(g => g.viiva - .3));   // bussin perä ei saa jäädä radalle
  function tutki(k) {
    const osat = [], n = k.yli.pituus, [cx, , cz] = k.keski;
    let alku = null, m0 = 1e9, m1 = -1e9, loppu = 0;            // rata
    for (let u = 0; u <= n; u += .25) {
      const [x, , z] = k.yli.kohta(u); let s = k.m, e = 1e9; for (let a = k.m - 45; a <= k.m + 45; a += 3) { const q = rata.kohta(a), d = hypot(q[0] - x, q[2] - z); if (d < e) { e = d; s = a; } }
      for (let w = 1.5; w > .1; w /= 2) for (const a of [s - w, s + w]) { const q = rata.kohta(a), d = hypot(q[0] - x, q[2] - z); if (d < e) { e = d; s = a; } }
      if (e < RATA) { alku ??= u; loppu = u; m0 = min(m0, s); m1 = max(m1, s); }
    }
    if (alku !== null) osat.push({ a: alku - .1, b: loppu + .1, rata: [m0 - .8, m1 + .8] });
    for (const A of liikenne.alueet) for (const q of A.polut) {
      const l = kaistalta(q), R = n / 2 + 5; let i0 = 1e9, i1 = -1; for (let i = 0; i < l.length; i += 2) if (abs(l[i] - cx) < R && abs(l[i + 1] - cz) < R) { i0 = min(i0, i); i1 = i; }
      if (i1 < 0) continue;
      let p0 = 1e9, p1 = -1, u0 = 1e9, u1 = -1;
      for (let p = max(0, i0 * 2 - 4); p <= min(q.pituus, i1 * 2 + 4); p += .25) { const [x, , z] = q.paikka(p), w = suojatielle(k, x, z); if (w && w.e < 1.6) { p0 = min(p0, p); p1 = max(p1, p); u0 = min(u0, w.u); u1 = max(u1, w.u); } }
      if (p1 < 0) continue;
      const s = { n: 0, pyynto: 0, lepo: 0, kesto: 0, kohdat: [] }, lisaa = (q, d) => { const e = { s, q, p0: p0 + d - 1.3, p1: p1 + d + .3 }; e.T = pysahtyy(q, e.p0, e.p1); e.TB = pysahtyy(q, e.p0, e.p1, true); s.kohdat.push(e); (q.suojat ??= []).push(e); };
      lisaa(q, 0);
      for (const B of liikenne.alueet) for (const e of B.polut) if (e.jatko?.kaista === q && p0 < 45) lisaa(e, e.jatko.siirto);   // auto voi olla vielä edellisellä kaistalla
      const w = AUTO + (q.bussit ? .4 : 0); osat.push({ a: u0 - w, b: u1 + w, s });
    }
    osat.sort((a, b) => a.a - b.a); k.vyot = [];
    for (const o of osat) { const v = k.vyot.at(-1); if (v && o.a < v.b + RAKO) { v.b = max(v.b, o.b); v.osat.push(o); } else k.vyot.push({ a: o.a, b: o.b, osat: [o] }); }
  }
  function irti(k) { for (const v of k.vyot) for (const o of v.osat) if (o.s) for (const e of o.s.kohdat) e.q.suojat = e.q.suojat.filter(x => x !== e); k.vyot = []; }

  // ------------------------------------------------ milloin voi mennä
  function ratikkaan(a, b) { // s, jolloin ratikka voi aikaisintaan olla radan välillä a–b
    if (t.s + KEULA > a && t.s - KEULA < b) return 0;
    let paras = Infinity; const v = t.nopeus, kaantyy = v < .3 && (t.haara || t.paate), y0 = rata.kohta(t.s)[1];
    for (const su of kaantyy ? [1, -1] : [t.suunta]) {
      const d = su > 0 ? a - t.s - KEULA : t.s - KEULA - b; if (d < 0) continue;
      const kiihtyy = KIIHTYY + 15 * max(0, (y0 - rata.kohta(su > 0 ? a : b)[1]) / (d + KEULA)), h = (HUIPPU ** 2 - v * v) / (2 * kiihtyy);   // alamäessä enemmän
      paras = min(paras, (d < h ? (sqrt(v * v + 2 * kiihtyy * d) - v) / kiihtyy : (HUIPPU - v) / kiihtyy + (d - h) / HUIPPU) + (t.seis > 0 ? min(t.seis, 3) : 0));   // ovet sulkeutuvat kolmessa sekunnissa
    }
    return paras;
  }
  const raja = (e, a) => TYYPIT[a.tyyppi].L > 6 ? e.TB : e.T;
  const odottaako = s => s.kohdat.some(e => e.q.autoja.some(a => { const T = raja(e, a); return a.p <= T + .3 && a.p > T - 22; }));
  function kaistaVapaa(s) {
    if ((s.lepo > 0 || (s.n && s.kesto > KESTO)) && odottaako(s)) return false;
    return s.kohdat.every(e => e.q.autoja.every(a => { const T = raja(e, a); return a.p - TYYPIT[a.tyyppi].L > e.p1 || (a.p <= T + .3 && a.v ** 2 <= 2 * JARRU * max(0, T - a.p) + .02); }));
  }
  // osat kävelijän suunnassa: [alku, loppu, osa] matkana kävelijän reitillä
  const kaanna = (w, o) => w.su > 0 ? [w.x0 + o.a, w.x0 + o.b, o] : [w.x0 + w.k.yli.pituus - o.b, w.x0 + w.k.yli.pituus - o.a, o];
  function voiMenna(w, v) {
    return v.osat.every(o => { const [, b] = kaanna(w, o); return o.s ? kaistaVapaa(o.s) : ratikkaan(...o.rata) > (b - w.x) / HITAIN + VARA; });
  }
  function vali(w, i) { // mahtuuko vyöhykkeen takana olevaan väliin odottamaan
    const v = w.vyot[i], e = w.vyot[i + 1]; if (!e) return true;
    let n = 0; for (const o of lista) if (o !== w && o.k === w.k) { const c = o.su === w.su ? o.x : w.x0 * 2 + w.k.yli.pituus + (o.x0 - w.x0) - o.x; if ((c > v.a && c < e.a + .2) || (o.su !== w.su && c > v.a && c < e.b)) n++; }
    return n < 2 * max(1, floor((e.a - v.b) / .8));
  }

  // ------------------------------------------------ kävelijät
  function reitti(k, su, i, j) { // koko matka: jalkakäytävä, suojatie ja jalkakäytävä
    const avain = su * (1 + i + 3 * j); let q = k.reitit.get(avain); if (q) return q;
    const [A, B] = su > 0 ? k.paat : [k.paat[1], k.paat[0]], yli = su > 0 ? k.yli.p : [...k.yli.p].reverse(), alku = [...A[i]].reverse(), p = [...alku, ...yli, ...B[j]];
    q = teeViiva(p.filter((v, n) => !n || hypot(v[0] - p[n - 1][0], v[2] - p[n - 1][2]) > .05)); q.x0 = teeViiva([...alku, yli[0]]).pituus;
    k.reitit.set(avain, q); return q;
  }
  function uusi(k, x = null) {
    const su = r() < .5 ? 1 : -1, [A, B] = su > 0 ? k.paat : [k.paat[1], k.paat[0]], R = reitti(k, su, r() * A.length | 0, r() * B.length | 0);
    const w = { k, su, R, x0: R.x0, x: x ?? 0, sivu: 0, oma: sek(.2, .75), vais: 0, vauhti: sek(1.18, 1.5), v: 0, haive: x === null ? 0 : 1, kay: 1, askel: r() * 6, kasi: 0, siemen: (++laskuri * .618 + .31) % 1, koko: r() < .1 ? sek(.72, .84) : sek(.92, 1.06), lisa: (r() < .4 ? 0 : r() < .7 ? 1 : 2) + 4 * (r() < .3 ? 1 : r() < .35 ? 2 : 0), viive: 0, paikka: null, menee: -1, jumi: 0, ohita: 0, puhelin: r() < .3, kulma: 0 };
    w.vyot = k.vyot.map(v => { const [a, b] = kaanna(w, v); return { a, b, osat: v.osat }; }).sort((a, b) => a.a - b.a);
    if (x !== null) { w.x = r() < .5 ? sek(0, max(0, R.x0 - 2)) : sek(R.x0 + k.yli.pituus + 1, R.pituus - 3); w.menee = w.x > R.x0 ? w.vyot.length - 1 : -1; }   // valmiina kävelijät ovat jalkakäytävällä
    w.sivu = w.oma; w.v = w.vauhti; sijoita(w, 1); if (lista.some(o => hypot(o.X - w.X, o.Z - w.Z) < .9)) return; lista.push(w);
  }
  function sijoita(w, heti = 0) {
    const a = w.R.kohta(w.x - .45), b = w.R.kohta(w.x + .45), c = w.R.kohta(w.x), l = hypot(b[0] - a[0], b[2] - a[2]) || 1, ux = (b[0] - a[0]) / l, uz = (b[2] - a[2]) / l, s = rajaa(w.sivu + w.vais, -1.3, 1.3);
    w.ux = ux; w.uz = uz; w.X = c[0] - uz * s; w.Y = c[1]; w.Z = c[2] + ux * s; if (heti) w.kulma = atan2(ux, uz);
  }
  const vapauta = (w, kaikki) => { if (w.varaus) w.varaus = w.varaus.filter(([s, b]) => { if (!kaikki && w.x < b) return true; if (!--s.n) { s.lepo = LEPO; s.kesto = 0; } return false; }); };

  function liiku(w, dt, muut) {
    w.haive = kohti(w.haive, w.x > w.R.pituus - 1.4 ? 0 : 1, dt * 1.1);
    const i = w.menee + 1, v = w.vyot[i]; let tavoite = w.vauhti, sivu = w.oma, katse = null;
    if (v && w.x > v.a - 2.4) { // kadun reunassa
      if (w.viive > 0) w.viive -= dt; else if (vali(w, i) && voiMenna(w, v)) { w.menee = i; w.paikka = null; w.odotti = 0; w.varaus ??= []; for (const o of v.osat) if (o.s) { o.s.n++; w.varaus.push([o.s, kaanna(w, o)[1]]); } }
      if (w.menee < i) {
        if (!w.paikka) { const varatut = lista.filter(o => o.k === w.k && o.su === w.su && o.paikka?.i === i).map(o => o.paikka.n), tila = i ? w.vyot[i].a - w.vyot[i - 1].b : 9; let n = 0; while (varatut.includes(n)) n++; w.paikka = { i, n: n, x: v.a - .25 - min(floor(n / 4) * .75, max(0, tila - .5)), sivu: PAIKAT[n % 4] + .12 * (w.siemen - .5) }; }
        if ((w.odotti = (w.odotti ?? 0) + dt) > 2.5 && vali(w, i) && v.osat.every(o => o.s || ratikkaan(...o.rata) > (kaanna(w, o)[1] - w.x) / HITAIN + VARA + 2)) for (const { s } of v.osat) if (s && !s.lepo) s.pyynto = .4;   // autot antavat tietä odottavalle
        sivu = w.paikka.sivu; const e = w.paikka.x - w.x; tavoite = e < .03 ? 0 : min(tavoite, e * 1.6 + .12);
        if (e < .3) { const p = v.osat[0].rata && t.nopeus > .3 && ratikkaan(...v.osat[0].rata) < 15 ? rata.kohta(t.s) : null; if (p) katse = atan2(p[0] - w.X, p[2] - w.Z); if (!w.seisoo) { w.seisoo = true; w.viive = max(w.viive, 0); } }
      }
    }
    if (w.menee === i && w.seisoo) { w.seisoo = false; w.lahto = sek(0, .3); }
    if (w.lahto > 0) { w.lahto -= dt; tavoite = 0; }
    const ylittaa = w.menee >= 0 && w.x > w.vyot[w.menee].a - 2.4 && w.x < w.vyot[w.menee].b;   // kadulla ei hidastella
    // muut ihmiset: samaan suuntaan kulkevan perässä hidastetaan, vastaantulija ja seisoja kierretään
    let vais = 0; if (w.ohita > 0) w.ohita -= dt;
    for (const o of muut) {
      if (o === w) continue; const dx = o.X - w.X, dz = o.Z - w.Z; if (abs(dx) > 1.9 || abs(dz) > 1.9 || abs(o.Y - w.Y) > 1) continue;
      const eteen = dx * w.ux + dz * w.uz, oikea = dz * w.ux - dx * w.uz; if (eteen < -.5 || eteen > 1.8 || abs(oikea) > .62) continue;
      const samaan = o.v > .15 && o.ux * w.ux + o.uz * w.uz > .35;
      if (samaan) {
        if (eteen > .05 && eteen < .95 && abs(oikea) < .5 && !w.ohita) tavoite = min(tavoite, max(ylittaa ? HITAIN : 0, o.v * (eteen < .7 ? .75 : .98)));
        if (eteen < .6 && abs(oikea) < .5) vais += (oikea > 0 || (oikea === 0 && w.siemen > o.siemen) ? -1 : 1) * (.55 - abs(oikea));   // rinnakkain kävelevät pitävät väliä
      } else if (eteen > -.2 && (w.v > .1 || o.v > .1)) {
        const s = abs(oikea) < .04 ? (w.siemen > (o.siemen ?? .5) ? -1 : 1) : oikea > 0 ? -1 : 1; vais += s * (.66 - abs(oikea)) * 1.5;
        if (!ylittaa && eteen > 0 && eteen < .55 && abs(oikea) < .42 && !w.ohita) tavoite = min(tavoite, .25);
      }
    }
    if (w.paikka && w.paikka.x - w.x < .6) vais = 0;   // odottajilla on omat paikat
    w.vais = rajaa(kohti(w.vais, rajaa(vais ? w.vais + vais : 0, -.95, .95), dt * (vais ? 1 : .35)), -.95, .95);
    if (tavoite < .5 && !w.paikka && !w.lahto) { if ((w.jumi += dt) > 2) { w.ohita = 1.5; w.jumi = 0; } } else w.jumi = 0;
    w.v = kohti(w.v, tavoite, dt * 3.2); if (ylittaa && !(w.lahto > 0)) w.v = max(w.v, min(w.vauhti, HITAIN));
    const d = w.v * dt; w.x += w.paikka ? min(d, max(0, w.paikka.x - w.x)) : d; w.sivu = kohti(w.sivu, sivu, dt * (w.v > .1 ? .55 : .3));
    vapauta(w); sijoita(w);
    w.kay = kohti(w.kay, w.v > .12 ? 1 : 0, dt * 5); w.askel += d * 4.5; w.kasi = kohti(w.kasi, w.puhelin && w.v < .1 ? 1 : 0, dt * 2);
    const s = katse ?? atan2(w.ux, w.uz), e = atan2(sin(s - w.kulma), cos(s - w.kulma)); w.kulma += e * min(1, dt * (katse === null ? 7 : 2.5));
    return w.x < w.R.pituus - .05 || w.haive > 0;
  }

  // kuinka usein uusi kävelijä lähtee: keskustassa ja päivällä eniten
  const vilkkaus = k => (k.m > 2300 && k.m < 5600 ? 9 : k.m > 5600 && k.m < 7000 ? 13 : 20) * (VALO.uYo.value > .6 ? 4 : VALO.uYo.value > .01 ? 1.5 : 1) * (kevyt ? 1.8 : 1);
  function tyhjenna(k) { for (const w of lista) if (!k || w.k === k) vapauta(w, true); lista = k ? lista.filter(w => w.k !== k) : []; for (const q of k ? [k] : tiet) { q.paalla = false; for (const v of q.vyot) for (const { s } of v.osat) if (s) s.pyynto = s.lepo = 0; } }

  function piirra() {
    if (!verkot) return; for (const v of verkot) v.count = 0;
    for (const w of lista) {
      const e = katsoja ? hypot(w.X - katsoja.position.x, w.Z - katsoja.position.z) : 1e9, v = verkot[e < lahi ? 0 : 1], n = v.count; if (n >= ENINTAAN) continue;
      const c = cos(w.kulma) * w.koko, s = sin(w.kulma) * w.koko, m = v.instanceMatrix.array, i = n * 16;
      m[i] = c; m[i + 1] = 0; m[i + 2] = -s; m[i + 3] = 0; m[i + 4] = 0; m[i + 5] = w.koko; m[i + 6] = 0; m[i + 7] = 0; m[i + 8] = s; m[i + 9] = 0; m[i + 10] = c; m[i + 11] = 0; m[i + 12] = w.X; m[i + 13] = w.Y; m[i + 14] = w.Z; m[i + 15] = 1;
      v.asento.setXYZW(n, 0, w.kay, w.askel, w.kasi); v.muut.setXYZW(n, w.siemen, w.haive, 1, w.lisa); v.count++;
    }
    for (const v of verkot) { v.visible = v.count > 0; v.instanceMatrix.needsUpdate = v.asento.needsUpdate = v.muut.needsUpdate = true; }
  }
  return {
    miksi: w => { const v = w.vyot[w.menee + 1]; return v && [vali(w, w.menee + 1), ...v.osat.map(o => o.s ? [kaistaVapaa(o.s), +o.s.lepo.toFixed(1), o.s.n, +o.s.kesto.toFixed(1), ...o.s.kohdat.map(({ q, p1, T }) => [+T.toFixed(1), +p1.toFixed(1), q.autoja.filter(a => a.p - 5 <= p1 && a.p > T - 15).map(a => [+a.p.toFixed(1), +a.v.toFixed(1)]).join('/')])] : ['R', +ratikkaan(...o.rata).toFixed(1), +((kaanna(w, o)[1] - w.x) / HITAIN + VARA).toFixed(1)])]; },
    get lista() { return lista; }, get tiet() { return tiet; }, ratikkaan, tutki,
    alusta() { tyhjenna(); }, kevenna(x) { kevyt = x; }, katsoja(kamera, etaisyys) { katsoja = kamera; lahi = etaisyys; },
    askel(dt) { // ennen autoja, jotta ne näkevät varaukset heti; palauttaa true, kun joku on näkyvissä
      if (!haettu) hae(); if (!tiet.length) return false;
      const hyppy = abs(t.s - viime) > 30; viime = t.s; if (hyppy || dt > .5) { tyhjenna(); if (dt > .5) { piirra(); return false; } }
      aika.value += dt; const alueita = liikenne.alueet.length;
      for (const k of tiet) {
        const e = abs(k.m - t.s), paalle = e < (kevyt ? 150 : NAKYY);
        if (k.paalla && e > NAKYY + 30) tyhjenna(k);
        if (k.paalla) for (const v of k.vyot) for (const { s } of v.osat) if (s) { s.pyynto -= dt; if (s.n) s.kesto += dt; else s.lepo = max(0, s.lepo - dt); }
        if (!paalle) continue;
        if (k.alueita !== alueita) { tyhjenna(k); irti(k); tutki(k); k.reitit.clear(); k.alueita = alueita; }
        if (!k.paalla) { k.paalla = true; k.seuraava = sek(0, 6); for (let n = 34 / vilkkaus(k) + r() | 0; n-- > 0;) uusi(k, 1); }   // väkeä on jo matkalla
        if ((k.seuraava -= dt) < 0) { k.seuraava = sek(.3, 1.7) * vilkkaus(k); if (lista.length < ENINTAAN - 10) { uusi(k); if (r() < .18) k.seuraava = 1.2; } }
      }
      if (!lista.length) { piirra(); return false; }
      const vaki = matkustajat.hahmot.filter(h => h.v === null && h.haive > .3).map(h => ({ X: h.x, Y: h.y, Z: h.z, ux: sin(h.kulma), uz: cos(h.kulma), v: h.polku.length && h.viive <= 0 ? h.vauhti : 0, siemen: h.siemen }));
      for (let n = Math.ceil(dt / .05), h = dt / n; n-- > 0;) { const muut = vaki.length ? [...lista, ...vaki] : lista; lista = lista.filter(w => { if (liiku(w, h, muut) | 0) return true; vapauta(w, true); return false; }); }
      piirra(); return true;
    },
  };
}
