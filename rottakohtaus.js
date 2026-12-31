// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Tuomiokirkkosillan päässä rotta juoksee joskus radan yli. Useimmiten se ehtii, joskus se kääntyy takaisin ja joskus jähmettyy kiskoille:
// silloin soittokello tai jarrutus pelastaa sen.
// Jos rotta jää alle, paikalle lentää lokkeja ja naakkoja riitelemään saaliista. Verta ei näytetä.
import { teeLintu } from './linnut.js';
import { VALO } from './valot.js';

const M = 4597, RAIDE = 1.6, ODOTUS = 4.6, POIS = 230;   // paikka radalla, raiteen keskikohta ja odotuspaikka radan keskeltä (m)
const { sin, cos, max, min, abs, sign, PI, hypot, atan2 } = Math;

export function teeRottakohtaus({ scene, satu, aina, aine, aani, rata, pituus }, teeElain) {
  const [rx, ry, rz] = rata.kohta(M), [sx, sz] = rata.suunta(M), P = (e, sivu) => [rx + sx * e - sz * sivu, rz + sz * e + sx * sivu];   // e = m eteenpäin radalla, sivu + = oikealle
  let rotta = null, linnut = [], kuollut = null, ohi = 0, kaukana = false;
  const maa = () => ry, luoti = pituus / 2;
  function poista() { if (rotta) scene.remove(rotta.ryhma); if (kuollut) scene.remove(kuollut.ryhma); for (const L of linnut) scene.remove(L.ryhma); rotta = kuollut = null; linnut = []; ohi = 0; }

  function aloita(suunta, s) {
    if (kuollut || (M - s) * suunta < luoti + 30) return false;   // ratikka on jo liian lähellä tai menossa poispäin
    const arpa = satu(), tapa = arpa < .5 ? 'yli' : arpa < .67 ? 'takaisin' : 'jaa';
    rotta = Object.assign(teeElain('rotta', aine), { suunta, sivu: ODOTUS * suunta, e: 0, tila: 'odottaa', v: 0, vaihe: 0, kulma: null, aika: 0, tauko: 0, tapa, kaanto: 0, lahto: tapa === 'yli' ? 3 + satu() * 2.5 : tapa === 'takaisin' ? 3.4 + satu() : 3, kohta: (tapa === 'yli' ? -ODOTUS : tapa === 'takaisin' ? 2.45 : RAIDE + (satu() - .5) * .5) * suunta });
    scene.add(rotta.ryhma); return true;
  }
  function rottaAskel(dt, k, v) { // k = ratikan keulan matka rottaan
    const r = rotta, d = r.suunta; r.aika += dt; let kohde = null;
    if (r.tila === 'odottaa') { if (v > 2.5 && k < v * r.lahto + 3 && k > v * (r.lahto - 1)) r.tila = 'juoksee'; } // rotta lähtee 3–5 sekuntia ennen ratikkaa
    if (r.tila === 'juoksee') { kohde = r.kohta; if (abs(r.sivu - kohde) < .05) r.tila = { yli: 'poissa', takaisin: 'epäröi', jaa: 'jähmettyi' }[r.tapa]; }
    if (r.tila === 'epäröi' && (r.tauko += dt) > .45) r.tila = 'palaa';
    if (r.tila === 'palaa') { kohde = ODOTUS * d; r.kaanto = min(PI, r.kaanto + dt * 11); if (abs(r.sivu - kohde) < .05) r.tila = 'poissa'; }
    if (r.tila === 'jähmettyi' && v < 1 && k > 0 && (r.tauko += dt) > 1.6) r.tila = 'pakenee';
    if (r.tila === 'pakenee') { kohde = -ODOTUS * d; if (abs(r.sivu - kohde) < .05) r.tila = 'poissa'; }
    const haluttu = kohde === null ? 0 : r.tila === 'pakenee' || r.tila === 'palaa' ? 3.4 : 2.7; r.v += (haluttu - r.v) * min(1, dt * 14); if (kohde !== null) { const m = r.v * dt, e = kohde - r.sivu; r.sivu += abs(e) < m ? e : sign(e) * m; }
    const l = min(1, r.v / 1.6); r.vaihe = (r.vaihe + r.v * dt / (r.askel * 1.7)) % 1; const [x, z] = P(r.e, r.sivu), poikki = atan2(-(sx * -d), -sz * -d);   // katse ajosuunnasta katsoen radan yli
    const katse = r.tila === 'jähmettyi' ? 1.0 * d * -1 : 0; r.ryhma.position.set(x, ry, z); r.ryhma.rotation.y = poikki + r.kaanto; r.asento(r.vaihe, l, r.tila === 'jähmettyi' ? 1 : 0, katse, r.tila === 'jähmettyi' ? 0 : r.aika);
    if (k <= 0 && r.edellinen > 0 && abs(r.sivu - RAIDE * d) < 1.2) { // jäi alle: jäljelle jää pieni litteä mytty
      r.asento(.2, .5, 0, .5, 0); r.keho.scale.set(1.12, .4, 1.3); r.keho.rotation.x = .25; r.ryhma.rotation.y += .7; kuollut = { ryhma: r.ryhma, x, z, aika: 0, tuli: false }; rotta = null; ohi = 0; return;
    }
    r.edellinen = k;
  }

  // ---------- linnut saaliilla ----------
  const kehalla = (kulma, r) => [kuollut.x + cos(kulma) * r, kuollut.z + sin(kulma) * r], kulmaan = L => atan2(L.p.z - kuollut.z, L.p.x - kuollut.x), etaisyys = L => hypot(L.p.x - kuollut.x, L.p.z - kuollut.z);
  function tuoLinnut() {
    kuollut.tuli = true; ['lokki', 'naakka', 'naakka', 'lokki', 'naakka', 'naakka'].forEach((laji, i) => {
      const L = teeLintu(laji, aine, maa, satu), a = 2.4 + satu() * 1.4, m = 38 + i * 9; L.kulma = i * PI / 3 + satu() * .5; L.omat = laji === 'lokki' ? .42 : .95 + satu() * .8;
      L.aseta(kuollut.x + cos(a) * m, ry + 13 + satu() * 5, kuollut.z + sin(a) * m, -cos(a) * 7, -sin(a) * 7); L.tila = 'lasku'; L.laskeudu(...kehalla(L.kulma, L.omat)); L.uhka = 0; scene.add(L.ryhma); linnut.push(L); if (i === 0) aani('riita2', .8, L.p.toArray());
    });
  }
  function linnutAskel(dt, vaara) {
    const lokit = linnut.filter(L => L.laji === 'lokki');
    linnut.forEach((L, i) => {
      if (vaara && L.tila !== 'lento') { L.levitys = 0; L.lenna(kuollut.x, kuollut.z, 9 + i * 1.1, ry + 9 + (i % 3) * 1.6, i % 2 ? 1 : -1); L.odotus = 0; if (i < 3) aani(i ? 'naakka3' : 'riita1', .6, L.p.toArray()); }
      else if (!vaara && L.tila === 'lento' && (L.odotus += dt) > 1.5 + i * .7) L.laskeudu(...kehalla(L.kulma, L.omat));
      if (L.tila === 'maa') {
        L.katso = [kuollut.x, kuollut.z]; L.odotus -= dt; L.uhka = max(0, L.uhka - dt); L.levitys = L.uhka > 0 ? 1 : 0;
        if (L.uhka > 0 && L.kohti) L.katso = [L.kohti.p.x, L.kohti.p.z];
        if (L.odotus < 0 && !L.kohde) {
          const m = etaisyys(L);
          if (L.laji === 'lokki') { // lokki pitää saalista ja ajaa lähimmän varkaan pois siivet levällään
            const varas = linnut.filter(q => q !== L && q.tila === 'maa' && etaisyys(q) < .85).sort((a, b) => hypot(a.p.x - L.p.x, a.p.z - L.p.z) - hypot(b.p.x - L.p.x, b.p.z - L.p.z))[0];
            if (varas && satu() < .75) {
              L.uhka = 1 + satu() * .6; L.kohti = varas; L.nokkii = 0; L.odotus = 1.3 + satu(); aani(`riita${1 + (satu() * 5 | 0)}`, .6, L.p.toArray());
              if (varas.laji === 'naakka') { const a = kulmaan(varas) + (satu() - .5) * .6; varas.nokkii = 0; varas.kulma = a; varas.kavele(...kehalla(a, 1.5 + satu() * .8), 2.3); varas.odotus = 1 + satu() * 2.2; aani(`naakka${1 + (satu() * 3 | 0)}`, .5, varas.p.toArray()); }
              else { varas.uhka = 1.2; varas.kohti = L; varas.nokkii = 0; varas.odotus = 1.6; }
            } else if (m > .62) { L.kavele(...kehalla(kulmaan(L), .42)); L.odotus = .4; } else { L.nokkii = .8 + satu() * 1.3; L.odotus = L.nokkii + .3; }
          } else if (m > .6 && linnut.filter(q => q !== L && q.laji === 'naakka' && etaisyys(q) < .7).length < 2) { // naakka hivuttautuu takaisin
            const a = lokit.reduce((q, l) => { const e = atan2(sin(q - kulmaan(l)), cos(q - kulmaan(l))); return abs(e) < .8 ? q + (e < 0 ? -.8 : .8) : q; }, kulmaan(L)); L.kavele(...kehalla(a, .34), .75); L.odotus = .3 + satu() * .5;
          } else if (m <= .6) { L.nokkii = .7 + satu(); L.odotus = L.nokkii + satu() * .5; } else { if (satu() < .3) aani('naakka1', .35, L.p.toArray()); L.kavele(...kehalla(kulmaan(L) + (satu() - .5) * 1.2, m), .5); L.odotus = .8 + satu() * 1.6; }
        }
      }
      L.askel(dt);
    });
  }
  return {
    aloita, get kesken() { return !!(rotta || kuollut); }, get tila() { return { rotta: rotta?.tila ?? null, tapa: rotta?.tapa ?? null, sivu: rotta?.sivu, kuollut: !!kuollut, linnut }; },
    alusta() { if (rotta) { scene.remove(rotta.ryhma); rotta = null; } },   // alle jäänyt rotta ja linnut jäävät paikoilleen
    kello(s, suunta) { const k = (M - s) * suunta - luoti; if (rotta && k > 0 && k < 90 && ['odottaa', 'juoksee', 'jähmettyi'].includes(rotta.tila)) rotta.tila = rotta.tila === 'odottaa' ? 'varuillaan' : rotta.tapa === 'takaisin' ? 'palaa' : 'pakenee'; },
    askel(dt, s, v, suunta) {
      if (!rotta && !kuollut) return false;
      const e = abs(s - M), k = (M - s) * suunta - luoti;
      if (e > POIS) { if (!kaukana) { kaukana = true; if (rotta || ++ohi >= 2) poista(); for (const L of linnut) { L.ryhma.visible = false; L.levitys = 0; L.maahan(...kehalla(L.kulma, L.omat)); } if (kuollut) kuollut.ryhma.visible = false; } return false; }
      if (kaukana) { kaukana = false; if (kuollut) kuollut.ryhma.visible = true; for (const L of linnut) L.ryhma.visible = true; }
      if (rotta) rottaAskel(dt, k, v);
      if (kuollut) {
        const ohitettu = -k > pituus + 5, vaara = !ohitettu && (k < (v > .5 ? max(22, v * 2.6) : 5));
        kuollut.aika += dt; if (!kuollut.tuli && ohitettu && kuollut.aika > 5 && VALO.uYo.value < .6) tuoLinnut();   // yöllä linnut nukkuvat
        linnutAskel(dt, vaara);
      }
      return true;
    },
  };
}
