// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Matkustajat: odottavat laiturilla, nousevat ovista kyytiin, istuvat tai seisovat ja jäävät pois omalla pysäkillään.
// Hahmon muoto, vaatteet ja asennot ovat tiedostossa hahmo.js.
import * as THREE from 'three';
import { OVIALUE } from './ajo.js';
import { arpa } from './aineet.js';
import { hahmoaine, muoto } from './hahmo.js';

const LAITURI = { reuna: 2.97, korkeus: .28, puoli: 21, luiska: 3.2 };   // samat mitat kuin rakenteet.js
const ENINTAAN = 190;
// istuimet yhdessä puolikkaassa: selkänojan x, sivu (+ = vasen), katse (1 = ohjaamoon päin, 0 = käytävälle)
const ISTUIMET = [3.9, -4.1].flatMap(xb => [1, -1].flatMap(s => [.655, 1.062].flatMap(y => [[xb - 1.13, s * y, 1], [Math.min(xb + 1.13, 4.845), s * y, -1]])))
  .concat([.655, 1.062].flatMap(y => [[-1.1, y, 1], [1.02, y, -1]]), [[-5.8, .955, 0], [-5.8, -.955, 0]]);
const SEISOMAPAIKAT = [[.55, .66], [-.05, .7], [-.65, .66], [3.15, .27], [-3.45, -.27], [3.95, -.27], [-4.3, .27]];   // kolme ensimmäistä ovat avoimessa tilassa istuinten vastapäätä
// pois jäävien odotuspaikat oven edessä: etäisyys ovesta vaunun suuntaan ja laiturin puolelle, lähimmät ensin
const ODOTUS = [[.3, .62], [-.3, .62], [.3, .1], [-.3, .1], [.3, -.42], [-.3, -.42], [.3, -.94], [-.3, -.94]], TILA = .5, OVIA = 3;   // OVIA = ovia enintään vaunun yhdellä kyljellä
const OVET = [1.85, -1.95];
// Sisätila, jota matkustajat käyttävät. Jokaisella vaunulla: paikka ratikan keskeltä, suunta (-1 = käännetty), ovet, istuimet, seisomapaikat, odotuspaikat oven
// edessä ja lattian korkeus. kynnys = pisteet ovesta sisältä ulos. Toisella ratikalla (cornichon/cornichon.js) on oma ratikka.sisus samassa muodossa.
const PERUS = { kuski: { v: 0, x: 5.27, y: .95, z: 0 }, vaunut: ['etu', 'taka'].map((osa, n) => ({
  osa, suunta: n ? -1 : 1, keski: n ? -6.7 : 6.7, ovet: OVET, kaista: [.3, .3], kynnys: (i, x, o) => [[x, o * .9, .36]], kaytava: 0, rajat: [-5.2, 4.4], lattia: () => .36,
  sivut: x => (x > 2.6 && x < 5) || x < -2.8 ? [-.42, .42] : [-1, 1],   // istuinten välissä pysytään käytävällä
  istuimet: ISTUIMET.map(([x, y, e], i) => ({ ...(e ? { x: x + e * .19, z: -y, kulma: e * Math.PI / 2 } : { x, z: -y * .93, kulma: y > 0 ? 0 : Math.PI }), x0: x, y: .8, pari: i > 19 ? null : i % 4 < 2 ? i + 2 : i - 2, ikkuna: i % 4 > 1 })),
  seisonta: SEISOMAPAIKAT, odotus: (i, o) => ODOTUS.map(([a, b]) => [OVET[i] + a, o * b]),
})) };
const PAINO = { Satama: 9, Kauppatori: 15, Tuomiokirkko: 9, Yliopisto: 11, Keskussairaala: 10, 'Kupittaan kampus': 10, 'Varissuon liikekeskus': 10, 'Vanha asema': 8 };

// ---------------------------------------------------------------- liike
const rajaa = (v, a, b) => Math.max(a, Math.min(b, v));
const kohti = (v, w, dv) => v < w ? Math.min(w, v + dv) : Math.max(w, v - dv);

export function teeMatkustajat(scene, d, rata, ratikka, ajo, siemen = Date.now()) {
  const { t } = ajo, aika = { value: 0 }, [aine, syvyys] = hahmoaine(aika);
  const verkot = [true, false].map(tarkka => { // läheltä tarkka hahmo, kaukaa kevyt
    const geo = muoto(tarkka), luku = () => new THREE.InstancedBufferAttribute(new Float32Array(ENINTAAN * 4), 4), v = new THREE.InstancedMesh(geo, aine, ENINTAAN);
    geo.setAttribute('aAsento', v.asento = luku()); geo.setAttribute('aMuut', v.muut = luku());
    v.customDepthMaterial = syvyys; v.frustumCulled = false; v.castShadow = v.receiveShadow = true; v.count = 0; scene.add(v); return v;
  });
  let W, puolikkaat;   // nykyisen ratikan vaunut
  const vaihda = uusi => { W = (uusi.sisus ?? PERUS); puolikkaat = W.vaunut.map(q => uusi.osat[q.osa].kaanto); };
  vaihda(ratikka);
  let r = arpa(siemen), hahmot = [], laiturit = new Map(), varatut = new Set(), vaihe = null, kulunut = 0, kuski = null, laskuri = 0, katsoja = null, lahi = 14;
  const sek = (a, b) => a + (b - a) * r(), valitse = l => l[r() * l.length | 0];

  function hahmo(o) {
    const h = { v: null, x: 0, y: 0, z: 0, kulma: 0, katse: null, polku: [], istuu: 0, istuTavoite: 0, kay: 0, askel: r() * 6, kasi: 0, kasiTavoite: 0, siemen: ++laskuri * .618 % 1 + r() * .001, haive: 1, haiveTavoite: 1, koko: sek(.92, 1.06), vauhti: sek(1.05, 1.45), lisa: (r() < .45 ? 0 : r() < .7 ? 1 : 2) + 4 * (r() < .3 ? 1 : r() < .35 ? 2 : 0), viive: 0, jumi: 0, ohita: 0, tila: 'odottaa', ...o };
    if (r() < .1) h.koko = sek(.7, .82);
    hahmot.push(h);
    return h;
  }
  // laiturin piste radan mitoissa: s ja sivuetäisyys radan keskeltä
  function laiturilla(m, puoli, s, sivu) {
    const [x, y, z] = rata.kohta(s, puoli * sivu), e = Math.abs(s - m), L = LAITURI;
    const k = sivu > L.reuna && sivu < 5.9 && e < L.puoli ? L.korkeus * rajaa((L.puoli - e) / L.luiska, 0, 1) : -.06;
    return { v: null, x, y: y + k, z };
  }
  const ovenS = (v, i) => t.s + t.suunta * (W.vaunut[v].keski + W.vaunut[v].suunta * W.vaunut[v].ovet[i]), laituri = (q = ajo.kohde()) => ajo.laiturinPuoli(q), oikea = v => W.vaunut[v].suunta * laituri() * t.suunta;   // laiturin puoleinen kylki puolikkaan omissa akseleissa
  function paikanHaku(v, x) { // vapaa istuin läheltä ovea, muuten seisomapaikka
    // ikkunapaikka täyttyy ensin: käytäväpaikalla istuvan ohi mennään vain, kun muuta ei ole (parit: i ja i + 2)
    const { istuimet, seisonta } = W.vaunut[v], vieri = q => q.pari === null ? 0 : !q.ikkuna ? (varatut.has(`${v}i${q.pari}`) ? 0 : 1.6) : varatut.has(`${v}i${q.pari}`) ? 9 : 0;
    const vapaat = istuimet.map((q, i) => ({ avain: `${v}i${i}`, i, e: Math.abs((q.x0 ?? q.x) - x) + r() * 2.6 + vieri(q) })).filter(q => !varatut.has(q.avain)).sort((a, b) => a.e - b.e);
    if (vapaat.length && r() > .07) return { avain: vapaat[0].avain, v, istuin: vapaat[0].i };
    const seis = seisonta.map((q, i) => ({ avain: `${v}s${i}`, i, e: Math.abs(q[0] - x) + r() })).filter(q => !varatut.has(q.avain)).sort((a, b) => a.e - b.e);
    return seis.length ? { avain: seis[0].avain, v, seisoo: seis[0].i } : vapaat.length ? { avain: vapaat[0].avain, v, istuin: vapaat[0].i } : null;
  }
  const sisaan = (v, x, z = W.vaunut[v].kaytava, y = null) => ({ v, x, y: y ?? W.vaunut[v].lattia(x), z, lattialla: y === null });
  const kynnys = (v, i, x) => W.vaunut[v].kynnys(i, x, oikea(v)).map(([a, b, y]) => sisaan(v, a, b, y));   // ovesta sisältä ulos
  function asetu(h) { // paikalleen istumaan tai seisomaan
    const { istuin, seisoo } = h.paikka;
    if (istuin !== undefined) { const q = W.vaunut[h.paikka.v].istuimet[istuin]; h.katse = q.kulma; h.istuTavoite = 1; h.maali = [q.x, q.y, q.z]; h.kasiTavoite = r() < .35 ? 1 : 0; } else { h.katse = r() * 6.28; h.kasiTavoite = seisoo > 2 ? -1 : r() < .5 ? 1 : 0; }
    h.tila = 'kyydissa';
  }
  function kohdepysakki(alku) { // painotettu määränpää myöhemmistä pysäkeistä
    const l = t.pysakit.slice(alku).map((q, i) => (PAINO[q.nimi] ?? 4) * (i < 1 ? .8 : 1)); let a = r() * l.reduce((x, y) => x + y, 0);
    for (let i = 0; i < l.length; i++) if ((a -= l[i]) <= 0) return alku + i;
    return t.pysakit.length - 1;
  }
  function tayta(q, puoli) { // odottajat yhdelle laiturille
    const l = [], n = Math.round((PAINO[q.nimi] ?? 4) * sek(.55, 1.15)), penkki = [-1.8, -.7, .65, 1.75].sort(() => r() - .5);
    for (let i = 0; i < n; i++) {
      const h = hahmo({ laituri: q, puoli });
      if (penkki.length && r() < .28) { const s = q.m + penkki.pop(), k = laiturilla(q.m, puoli, s, 5.03); Object.assign(h, k, { y: k.y + .485, penkki: true, istuu: 1, istuTavoite: 1, s, sivu: 5.03 }); } else {
        for (let e = 0; e < 14; e++) { h.s = q.m + sek(-12.5, 12.5); h.sivu = sek(3.75, 5.15); if (!l.some(o => Math.hypot(o.s - h.s, o.sivu - h.sivu) < .75) && !(Math.abs(h.s - q.m) < 3 && h.sivu > 4.5) && !(Math.abs(Math.abs(h.s - q.m) - 4.8) < .5 && h.sivu > 4.1)) break; }
        Object.assign(h, laiturilla(q.m, puoli, h.s, h.sivu)); h.kasi = h.kasiTavoite = r() < .4 ? 1 : 0;
      }
      const [a, b] = rata.suunta(h.s); h.kulma = Math.atan2(b * puoli, -a * puoli) + (h.istuu ? 0 : sek(-.9, .9)); // kasvot rataan päin
      l.push(h);
    }
    laiturit.set(`${q.nimi}${puoli}`, l);
    return l;
  }
  function alusta() {
    hahmot = []; laiturit = new Map(); varatut = new Set(); vaihe = suututettu = null; r = arpa(siemen + laskuri);
    kuski = hahmo({ ...W.kuski, kulma: Math.PI / 2, istuu: 1, istuTavoite: 1, tila: 'kuski', koko: 1, lisa: 12, kasi: .45, kasiTavoite: .45 });
    const lahto = t.pysakit[0], reitilla = lahto !== d.pysakit[0] && lahto !== d.pysakit.at(-1);
    for (let i = 0; i < (reitilla ? 17 : 0); i++) { // matkan varrella kyydissä on jo väkeä
      const v = i % 2, p = paikanHaku(v, sek(-5, 4)); if (!p) break; varatut.add(p.avain);
      const h = hahmo({ v, paikka: p, kohde: kohdepysakki(1) }); asetu(h); h.istuu = h.istuTavoite; h.kasi = h.kasiTavoite; h.kulma = h.katse;
      if (h.maali) [h.x, h.y, h.z] = h.maali; else { [h.x, h.z] = W.vaunut[v].seisonta[p.seisoo]; h.y = W.vaunut[v].lattia(h.x); }
    }
    lahella();
  }
  // ajosuunta vaihtui kesken reitin: kyydissä olijat saavat uuden määränpään ja pysäkkien väki täydentyy
  function kaanna() {
    vaihe = suututettu = null;
    for (const h of hahmot) if (h.kohde >= 0 && h.v !== null) h.kohde = kohdepysakki(1);
    lahella();
  }
  function lahella() { // laiturien väki syntyy ja poistuu kaukana ratikasta
    t.pysakit.forEach((q, i) => {
      const e = Math.abs(q.m - t.s);
      for (const puoli of [-1, 1]) {
        const avain = `${q.nimi}${puoli}`, oma = puoli === laituri(q);
        if (!oma && (q === d.pysakit[0] || q === d.pysakit.at(-1))) continue;   // päätepysäkillä käytetään vain yhtä laituria
        if (e < 430 && !laiturit.has(avain) && !(oma && (i < t.seuraava || i === t.pysakit.length - 1))) tayta(q, puoli);
        else if (e > 460 && laiturit.has(avain)) { laiturit.delete(avain); hahmot = hahmot.filter(h => h.laituri !== q || h.puoli !== puoli || h.v !== null); }
      }
    });
  }
  // pois jäävä kävelee ennakkoon oven eteen omalle paikalleen; jos tilaa ei ole, hän odottaa paikallaan, kunnes ovet aukeavat
  const ovenMatka = (v, i, x) => Math.abs(W.vaunut[v].ovet[i] - x), lahinOvi = (v, x) => W.vaunut[v].ovet.reduce((b, _, i) => ovenMatka(v, i, x) < ovenMatka(v, b, x) ? i : b, 0), ovenVieri = h => ovenMatka(h.v, lahinOvi(h.v, h.x), h.x);
  function ovelle(h, pakko) {
    const v = h.v, x = h.x, i = lahinOvi(v, x), q = W.vaunut[v], paikat = typeof q.odotus === 'function' ? q.odotus(i, oikea(v)) : q.odotus[i], ovi = q.ovet[i]; let n = 0;
    while (n < paikat.length && varatut.has(`${v}o${i}${n}`)) n++;
    if (n === paikat.length && !pakko) return;
    h.ovi = i; h.jono = n; h.kaista = n % 2 ? -q.kaista[i] : q.kaista[i]; h.tila = 'ovella'; h.istuTavoite = 0; h.kasiTavoite = 0; h.katse = null; varatut.delete(h.paikka.avain); h.polku = [sisaan(v, rajaa(x, ...q.rajat))];
    if (n === paikat.length) { h.polku.push(sisaan(v, rajaa(ovi + h.kaista, ...q.rajat))); return; }
    h.viive = n * .55; h.odotus = `${v}o${i}${n}`; varatut.add(h.odotus);   // penkeiltä noustaan vuorotellen
    const [a, b] = paikat[n]; h.polku.push(sisaan(v, a), sisaan(v, a, b));
  }
  function ulos(h, m) {
    const v = h.v, x = W.vaunut[v].ovet[h.ovi] + h.kaista, puoli = laituri(), s = ovenS(v, h.ovi), pää = r() < .5 ? -1 : 1, S = s + W.vaunut[v].suunta * t.suunta * h.kaista, sisalta = kynnys(v, h.ovi, x);
    h.tila = 'poistuu'; h.kohde = -1; varatut.delete(h.odotus);
    h.polku = [...sisalta, laiturilla(m, puoli, S, 3.55), laiturilla(m, puoli, S + pää * 1.4, sek(3.7, 4.05)), laiturilla(m, puoli, m + pää * 17.4, sek(3.5, 4.2)), laiturilla(m, puoli, m + pää * 21.5, 4.4), laiturilla(m, puoli, m + pää * 30, sek(5.2, 6.4)), laiturilla(m, puoli, m + pää * 62, sek(5.8, 6.6))];
    h.ulkona = sisalta.length + 1;
  }
  function kyytiin(h, m) {
    let paras = null;
    W.vaunut.forEach((q, v) => q.ovet.forEach((_, i) => { const e = Math.abs(ovenS(v, i) - h.s) + vaihe.jono[v * OVIA + i] * .9; if (!paras || e < paras.e) paras = { v, i, e }; }));
    const { v, i } = paras, q = W.vaunut[v], ovi = q.ovet[i], p = paikanHaku(v, ovi); if (!p) return;
    varatut.add(p.avain); const n = vaihe.jono[v * OVIA + i]++, kaista = (n % 2 ? 1 : -1) * Math.min(.28, q.kaista[i]), x = ovi + kaista, o = oikea(v), S = ovenS(v, i) + q.suunta * t.suunta * kaista;
    Object.assign(h, { viha: null, paikka: p, tila: 'nousee', istuTavoite: 0, kasiTavoite: 0, katse: null, viive: vaihe.pois[v * OVIA + i] * .75 + n * .55 + sek(.1, .5), kohde: kohdepysakki(t.seuraava + 1) });
    const [kx, kz] = p.istuin !== undefined ? [q.istuimet[p.istuin].x, q.kaytava] : q.seisonta[p.seisoo], sisalle = q === PERUS.vaunut[v] ? [sisaan(v, x, o * .98), sisaan(v, ovi + kaista * .4, o * .2)] : [...kynnys(v, i, x).reverse(), sisaan(v, rajaa(ovi + kaista * .4, ...q.rajat))];
    h.polku = [laiturilla(m, laituri(), S, 3.65), ...sisalle]; h.sisalla = sisalle.length - 1;
    if (p.istuin !== undefined || Math.abs(kz - q.kaytava) < .3) h.polku.push(sisaan(v, rajaa(kx, q.rajat[0] - .2, q.rajat[1] - .1), kz)); else h.polku.push(sisaan(v, kx), sisaan(v, kx, kz));
  }

  const V = new THREE.Vector3(), Q = new THREE.Quaternion(), YLOS = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), S = new THREE.Vector3();
  function siirry(h, v) { // sama paikka toisessa koordinaatistossa: laituri <-> vaunu
    V.set(h.x, h.y, h.z); S.set(Math.sin(h.kulma), 0, Math.cos(h.kulma));
    if (h.v !== null) { puolikkaat[h.v].localToWorld(V); S.transformDirection(puolikkaat[h.v].matrixWorld); }
    if (v !== null) { puolikkaat[v].worldToLocal(V); S.transformDirection(M.copy(puolikkaat[v].matrixWorld).invert()); }
    [h.x, h.y, h.z] = V; h.kulma = Math.atan2(S.x, S.z); h.v = v;
  }
  // kuka on edessä: kävelijän perässä odotetaan, seisoja ja vastaantulija kierretään. Palauttaa [hidastus, sivuaskel]
  function vaista(h, ux, uz) {
    let paras = null, e0 = TILA; h.takana = null;
    for (const o of hahmot) {
      if (o === h || o.v !== h.v || o.istuu > .5 || o.haive < .3) continue;
      const dx = o.x - h.x, dz = o.z - h.z; if (dx > TILA || dx < -TILA || dz > TILA || dz < -TILA) continue;
      const e = Math.hypot(dx, dz), eteen = dx * ux + dz * uz; if (e < e0 && eteen > .2 * e) { e0 = e; paras = [o, eteen, dz * ux - dx * uz]; }
    }
    if (!paras) return null;
    const [o, , sivulla] = paras, samaan = o.polku.length && o.viive <= 0 && Math.sin(o.kulma) * ux + Math.cos(o.kulma) * uz > .3;
    if (samaan && o.takana === h) return null;   // kaksi ei jää odottamaan toisiaan
    if (samaan) { h.takana = o; return [0, 0]; }
    return [e0 < .38 ? .15 : .6, sivulla > 0 || (sivulla === 0 && h.siemen > .5) ? -1 : 1];
  }
  function liiku(h, dt) {
    if (h.viive > 0) { h.viive -= dt; if (h.viive > 0) return true; dt = -h.viive; h.viive = 0; }
    let liikkui = false, suunta = h.katse;
    const e0 = h.istuu; h.istuu = kohti(h.istuu, h.istuTavoite, dt * 1.7);
    if (h.penkki && h.v === null && e0 > h.istuu) { const e = e0 - h.istuu; h.y -= .485 * e; h.x += Math.sin(h.kulma) * .36 * e; h.z += Math.cos(h.kulma) * .36 * e; if (!h.istuu) h.penkki = false; }   // penkiltä noustaan sen eteen
    h.kasi = kohti(h.kasi, h.kasiTavoite, dt * (h.viha || h.kasi < -1 ? 6 : 2.5)); h.haive = kohti(h.haive, h.haiveTavoite, dt * 1.4);
    if (h.polku.length && h.istuu < .35) {
      let matka = dt * h.vauhti * (h.v === null ? 1.12 : .92);
      while (matka > 0 && h.polku.length) {
        const q = h.polku[0]; if (q.v !== h.v) siirry(h, q.v);
        const dx = q.x - h.x, dz = q.z - h.z, e = Math.hypot(dx, dz), w = e > .05 && !h.ohita ? vaista(h, dx / e, dz / e) : null;
        if (w) { // joku on edessä
          h.jumi += dt; if (h.jumi > (w[0] ? 2 : 7)) { h.ohita = 1; h.jumi = 0; }   // kukaan ei jää jumiin
          if (!w[0]) break;
          const sx = -dz / e * w[1] * matka * .7, sz = dx / e * w[1] * matka * .7; h.x += sx; h.z += sz; matka *= w[0];
          if (h.v !== null) { const q = W.vaunut[h.v].sivut; h.z = rajaa(h.z, ...(typeof q === 'function' ? q(h.x) : q)); }
        } else { h.jumi = Math.max(0, h.jumi - dt); if (h.ohita && (h.ohita -= dt) <= 0) h.ohita = 0; }
        const k = e > matka ? matka / e : 1;
        h.x += dx * k; h.z += dz * k; { const l = q.lattialla ? W.vaunut[q.v].lattia(h.x) : null; h.y = l !== null && Math.abs(h.y - l) < .1 ? l : h.y + (q.y - h.y) * k; } h.askel += e * k * 4.5; matka = k < 1 ? 0 : matka - e; if (e > .03) suunta = Math.atan2(dx, dz); liikkui = true;
        if (k === 1) { h.polku.shift(); if (h.sisalla !== undefined && h.tila === 'nousee' && h.sisalla-- <= 0) h.tila = 'sisalla'; if (h.tila === 'poistuu' && --h.ulkona <= 0) h.tila = 'laiturilla'; }
      }
      if (!h.polku.length) { if (h.tila === 'sisalla' || h.tila === 'nousee') asetu(h); else if (h.tila === 'laiturilla') h.haiveTavoite = 0; }
      if (h.tila === 'laiturilla' && h.polku.length === 1 && Math.hypot(h.polku[0].x - h.x, h.polku[0].z - h.z) < 2) h.haiveTavoite = 0;
    } else if (h.maali && h.istuTavoite) { // käytävältä istuimelle
      const k = Math.min(1, dt * 2.6 / Math.max(.05, 1.05 - h.istuu)); h.x += (h.maali[0] - h.x) * k; h.y += (h.maali[1] - h.y) * k; h.z += (h.maali[2] - h.z) * k;
      if (h.istuu === 1 && Math.abs(h.z - h.maali[2]) < .01) { [h.x, h.y, h.z] = h.maali; h.maali = null; } liikkui = true;
    } else if (h.v !== null && !h.istuTavoite && h.tila === 'ovella' && h.y !== W.vaunut[h.v].lattia(h.x)) h.y = kohti(h.y, W.vaunut[h.v].lattia(h.x), dt);
    h.kay = kohti(h.kay, h.polku.length && h.istuu < .35 ? 1 : 0, dt * 5);
    if (suunta !== null) { const e = Math.atan2(Math.sin(suunta - h.kulma), Math.cos(suunta - h.kulma)); h.kulma += e * Math.min(1, dt * 7); if (Math.abs(e) > .02) liikkui = true; }
    return liikkui || !!h.viha || h.istuu !== h.istuTavoite || h.kay > 0 || h.haive !== h.haiveTavoite || h.kasi !== h.kasiTavoite;
  }

  // Ohiajo: kun kuljettaja ei enää ehdi pysähtyä laiturille, odottajat kääntyvät ratikkaan päin, heristävät nyrkkiä ja huutavat
  let suututettu = null, huuda = null, hiljaa = 0;
  function ohiajo(dt) {
    const q = t.pysakit[t.seuraava], d = ajo.jaljella(); hiljaa -= dt;
    if (!t.auto && t.seis <= 0 && !t.paate && t.seuraava > 0 && q !== suututettu && t.nopeus > 3 && d < 45 && t.nopeus ** 2 / 2.4 > d + OVIALUE) {
      suututettu = q; for (const h of laiturit.get(`${q.nimi}${laituri(q)}`) ?? []) if (h.tila === 'odottaa' && r() < .85) h.viha = { viive: sek(0, 1), kesto: sek(6, 11), huuto: sek(.1, 2.2), kasi: h.kasiTavoite, kulma: h.kulma, nyrkki: r() < .85 };
    }
    for (const h of hahmot) {
      const w = h.viha; if (!w || (w.viive -= dt) > 0) continue;
      if ((w.kesto -= dt) <= 0) { h.viha = null; h.kasiTavoite = w.kasi; if (!h.istuu) h.katse = w.kulma; continue; }
      if (w.nyrkki) h.kasiTavoite = -2; else h.kasiTavoite = 0;
      if (!h.istuu) { const s = rajaa(h.s, t.s - 13, t.s + 13), [x, , z] = rata.kohta(s); h.katse = Math.atan2(x - h.x, z - h.z); }   // katse seuraa ratikkaa
      if ((w.huuto -= dt) < 0 && hiljaa <= 0) { w.huuto = sek(1.6, 4); hiljaa = .16; huuda?.(`huuto${1 + (h.siemen * 997 | 0) % 6}`, sek(.5, .8), [h.x, h.y + 1.6, h.z]); }
    }
  }
  function askel(dt) { // palauttaa true, kun joku liikkuu
    if (!hahmot.length) alusta();
    aika.value += dt; kulunut += dt;
    if (kulunut > .5) { kulunut = 0; lahella(); }
    const m = t.pysakit[t.seuraava].m, auki = ajo.ovi() > .92, pysakilla = t.seis > 0 || t.paate, kyydissa = h => h.tila === 'kyydissa' && (h.kohde === t.seuraava || t.paate);
    if (!pysakilla && t.seuraava > 0 && ajo.jaljella() < 90 && ajo.jaljella() > 0) for (const h of hahmot.filter(kyydissa).sort((a, b) => ovenVieri(a) - ovenVieri(b))) ovelle(h);
    if (!pysakilla) vaihe = null; else if (auki && vaihe?.i !== t.seuraava) {
      vaihe = { i: t.seuraava, jono: Array(2 * OVIA).fill(0), pois: Array(2 * OVIA).fill(0), kesto: 0 };
      for (const h of hahmot.filter(kyydissa).sort((a, b) => ovenVieri(a) - ovenVieri(b))) ovelle(h, true);
      for (const h of hahmot.filter(h => h.tila === 'ovella').sort((a, b) => a.jono - b.jono || ovenVieri(a) - ovenVieri(b))) { const n = vaihe.pois[h.v * OVIA + h.ovi]++, P = h.polku; ulos(h, m); h.polku.unshift(...P); h.ulkona += P.length; h.viive = n * (t.paate ? .95 : .6); }
      if (!t.paate) { const avain = `${t.pysakit[t.seuraava].nimi}${laituri()}`, l = laiturit.get(avain) ?? []; for (const h of l) if (h.tila === 'odottaa') kyytiin(h, m); laiturit.set(avain, l.filter(h => h.tila === 'odottaa')); }
    }
    if (vaihe) vaihe.kesto += dt;
    ohiajo(dt);
    let elossa = false;
    for (const h of hahmot) if (liiku(h, dt)) elossa = true;
    // ohi ajettu pysäkki: jäädään pois seuraavalla
    for (const h of hahmot) if (h.kohde >= 0 && h.kohde < t.seuraava && ['kyydissa', 'ovella'].includes(h.tila)) { h.kohde = t.seuraava; }
    hahmot = hahmot.filter(h => h.haive > 0);
    piirra();
    return elossa;
  }
  let nakyma = '';
  function piirra() {
    for (const v of verkot) v.count = 0;
    for (const h of hahmot) {
      if (h === kuski && nakyma === 'ohjaamo') continue;
      M.compose(V.set(h.x, h.y, h.z), Q.setFromAxisAngle(YLOS, h.kulma), S.setScalar(h.koko)); if (h.v !== null) M.premultiply(puolikkaat[h.v].matrixWorld);
      const e2 = katsoja ? V.setFromMatrixPosition(M).sub(katsoja.position).setY(0).lengthSq() : 1e9; if (e2 < 1.3 && nakyma === 'matkustamo') continue;   // ei naamaa kiinni kameraan
      const k = verkot[e2 < lahi * lahi ? 0 : 1], n = k.count; if (n >= ENINTAAN) continue;
      k.setMatrixAt(n, M); k.asento.setXYZW(n, h.istuu, h.kay, h.askel, h.kasi); k.muut.setXYZW(n, h.siemen, h.haive, h.v === null ? 1 : .62, h.lisa); k.count++;
    }
    for (const v of verkot) v.instanceMatrix.needsUpdate = v.asento.needsUpdate = v.muut.needsUpdate = true;
  }
  return {
    alusta, askel, piirra, kaanna, vaihda,
    nakyma(n) { nakyma = n; },
    aaneksi(f) { huuda = f; },
    katsoja(kamera, etaisyys) { katsoja = kamera; lahi = etaisyys; },   // tätä lähempänä piirretään tarkka hahmo
    // ovet pysyvät auki, kunnes kaikki ovat päässeet sisään tai ulos (enintään puoli minuuttia)
    pida: () => !!vaihe && vaihe.kesto < 30 && hahmot.some(h => h.tila === 'nousee' || h.tila === 'poistuu'),
    tila: () => { const l = {}; for (const h of hahmot) l[h.tila] = (l[h.tila] ?? 0) + 1; return l; },
    get hahmot() { return hahmot; },
    kyydissa: () => hahmot.filter(h => ['kyydissa', 'ovella', 'sisalla'].includes(h.tila)).length,
  };
}
