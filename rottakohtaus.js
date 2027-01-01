// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Tuomiokirkkosillan kummassakin päässä rotta kulkee kadun reunaa ja juoksee joskus yli. Kesken matkan se saattaa pysähtyä kuuntelemaan, joskus keskelle kiskoja:
// silloin soittokello tai jarrutus pelastaa sen.
// Jos rotta jää alle, paikalle lentää lokkeja ja naakkoja riitelemään saaliista. Verta ei näytetä.
import { teeLintu } from './linnut.js';
import { VALO } from './valot.js';

export const ROTTAPAIKAT = [4597, 4496];   // m radalla: sillan itäpää ja länsipää (Eerikinkadun risteyksen jälkeen)
const RAIDE = 1.6, ALUE = 9, POIS = 230;   // m: raiteen keskikohta radan keskeltä, rotan alue radan suunnassa
const KAVELY = 1.15, JUOKSU = 2.7, PAKO = 3.5;   // m/s
const { sin, cos, max, min, abs, sign, PI, hypot, atan2 } = Math;

export function teeRottakohtaus({ scene, d, kadut, satu, aina, aine, aani, rata, pituus, M }, teeElain) {
  const ry = rata.kohta(M)[1], pylvaat = d.pylvaat.map(p => p[0] - M).filter(e => abs(e) < ALUE + 2), vali = (a, b) => a + (b - a) * satu();
  const reuna = (e, puoli) => puoli * (kadut.reunat(M + e, puoli)[2] - .3);   // ajoradalla reunakiven vieressä
  let rotta = null, linnut = [], kuollut = null, ohi = 0, kaukana = false;
  const maa = () => ry, luoti = pituus / 2;
  function poista() { if (rotta) scene.remove(rotta.ryhma); if (kuollut) scene.remove(kuollut.ryhma); for (const L of linnut) scene.remove(L.ryhma); rotta = kuollut = null; linnut = []; ohi = 0; }

  function aloita(suunta, s) {
    if (kuollut || (M - s) * suunta < luoti + 30) return false;   // ratikka on jo liian lähellä tai menossa poispäin
    const arpa = satu(), tapa = arpa < .4 ? 'yli' : arpa < .8 ? 'kiskoilla' : 'kadulla', puoli = satu() < .5 ? 1 : -1, e = vali(-.8, .8) * ALUE;   // missä rotta pysähtyy kuuntelemaan
    rotta = Object.assign(teeElain('rotta', aine), { suunta, tapa, puoli, e, sivu: reuna(e, puoli), tila: 'reunalla', menee: satu() < .5 ? 1 : -1, matka: vali(1.5, 5), tauko: 0, v: 0, vaihe: 0, kulma: null, aika: 0, istuu: 0, katse: 0, ylitti: false, pysahdys: null,
      vara: tapa === 'yli' ? vali(1.4, 3) : tapa === 'kiskoilla' ? vali(2.5, 4.5) : vali(3, 5), kesto: tapa === 'kiskoilla' ? vali(1.5, 5.5) : vali(1, 2.5) });
    scene.add(rotta.ryhma); return true;
  }
  function ylitykseen(r, pysahdys) { r.tila = 'ylittää'; r.kohde = -r.puoli; r.pysahdys = pysahdys; r.vauhti = JUOKSU; }
  function rottaAskel(dt, s, v) {
    const r = rotta, D = r.suunta, k = (M + r.e - s) * D - luoti, kiskot = RAIDE * D; r.aika += dt;   // k = ratikan keulan matka rottaan
    let haluttu = 0, dx = 0, dy = 0;   // suunta: dx radan suuntaan, dy sivulle
    if (r.tila === 'reunalla') { // kulkee kadun reunaa, pysähtyy hetkeksi nuuskimaan ja kääntyy välillä
      dx = r.menee;
      if (r.tauko > 0) { if ((r.tauko -= dt) <= 0) { r.matka = vali(2, 6); if (satu() < .25) r.menee *= -1; } } else { haluttu = KAVELY; if ((r.matka -= r.v * dt) <= 0) r.tauko = vali(.4, 1.3); }
      if (r.e * r.menee > ALUE) { r.menee *= -1; r.tauko = 0; r.matka = vali(3, 7); }
      if (!r.ylitti && !pylvaat.some(e => abs(e - r.e) < .6)) {
        const aika = v > 2.5 ? k / v : 99, perille = abs(r.sivu - kiskot) / JUOKSU + .25, ero = aika - perille - r.vara;
        if (k > 0 && ero <= 0 && ero > -.6) ylitykseen(r, r.tapa === 'yli' ? null : r.tapa === 'kiskoilla' ? kiskot + vali(-.5, .5) : r.puoli * vali(2.9, abs(r.sivu) - 1.5));
        else if (-k > pituus + 6) ylitykseen(r, null);   // ratikka meni jo: yli rauhassa
      }
    } else if (r.tila === 'kuuntelee') {
      dy = r.kohde; r.kesto -= dt;
      const edessa = (kiskot - r.sivu) * r.kohde > 1.2, turvassa = !edessa || k < -pituus - 1 || v < 1 || k / v > 1.7;   // kadulla kuunteleva ei lähde enää ratikan eteen
      if (r.kesto <= 0 && turvassa) { r.tila = 'ylittää'; r.vauhti = PAKO; if (satu() < .3) r.kohde *= -1; }
    } else { // ylittää
      dy = r.kohde; haluttu = r.vauhti;
      if (r.pysahdys !== null && (r.pysahdys - r.sivu) * dy < .12) { r.pysahdys = null; r.tila = 'kuuntelee'; haluttu = 0; }
      else if (-k > -.5 && -k < pituus + 1 && (kiskot - r.sivu) * dy > 1.5 && (kiskot - r.sivu) * dy < 2.3) haluttu = 0;   // ratikka on kohdalla
      else if (r.sivu * dy >= abs(reuna(r.e, dy))) { r.tila = 'reunalla'; r.puoli = dy; r.ylitti = true; r.menee = satu() < .5 ? 1 : -1; r.matka = vali(3, 7); r.tauko = 0; dx = r.menee; dy = 0; }
    }
    const kuulee = r.tila === 'kuuntelee'; r.v += (haluttu - r.v) * min(1, dt * (haluttu ? 9 : 16)); if (!haluttu && r.v < .04) r.v = 0;
    r.e += dx * r.v * dt; r.sivu += dy * r.v * dt; if (r.tila === 'reunalla') r.sivu += (reuna(r.e, r.puoli) - r.sivu) * min(1, dt * 3);
    const S = M + r.e, [x, y, z] = rata.kohta(S, r.sivu), [sx, sz] = rata.suunta(S), wx = sx * dx - sz * dy, wz = sz * dx + sx * dy, suunta = atan2(-wz, wx);
    r.kulma ??= suunta; const ero = atan2(sin(suunta - r.kulma), cos(suunta - r.kulma)); r.kulma += ero * min(1, dt * 10);
    r.istuu += ((kuulee ? 1 : 0) - r.istuu) * min(1, dt * 7); const kohti = kuulee ? .9 * sign(sin(r.aika * 2.1 + r.vara * 9)) * min(1, abs(sin(r.aika * 2.1 + r.vara * 9)) * 2.5) : 0; r.katse += (kohti - r.katse) * min(1, dt * 9);   // pää kääntyy puolelta toiselle
    const l = min(1, r.v / 1.3); r.vaihe = (r.vaihe + r.v * dt / (r.askel * (r.v > 2 ? 1.7 : 1.15))) % 1; r.ryhma.position.set(x, y + kadut.korkeus(S, r.sivu), z); r.ryhma.rotation.y = r.kulma; r.asento(r.vaihe, l, r.istuu, r.katse, r.aika);
    if (k <= 0 && r.edellinen > 0 && abs(r.sivu - kiskot) < 1.2) { // jäi alle: jäljelle jää pieni litteä mytty
      r.asento(.2, .5, 0, .5, 0); r.keho.scale.set(1.12, .4, 1.3); r.keho.rotation.x = .25; r.ryhma.rotation.y += .7; kuollut = { ryhma: r.ryhma, x, z, paikka: S, aika: 0, tuli: false }; rotta = null; ohi = 0; return;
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
    kello(s, suunta) { // kello säikäyttää: rotta juoksee pois kiskoilta tai jää reunalle
      if (!rotta) return; const r = rotta, k = (M + r.e - s) * suunta - luoti; if (k <= 0 || k > 90) return;
      if (r.tila === 'reunalla') r.ylitti = true; else { if (abs(r.sivu - RAIDE * suunta) > 1.3 && (RAIDE * suunta - r.sivu) * r.kohde > 0) r.kohde *= -1; r.tila = 'ylittää'; r.pysahdys = null; r.vauhti = PAKO; }   // ei enää ratikan eteen
    },
    askel(dt, s, v, suunta) {
      if (!rotta && !kuollut) return false;
      const e = abs(s - M), k = ((kuollut?.paikka ?? M) - s) * suunta - luoti;
      if (e > POIS) { if (!kaukana) { kaukana = true; if (rotta || ++ohi >= 2) poista(); for (const L of linnut) { L.ryhma.visible = false; L.levitys = 0; L.maahan(...kehalla(L.kulma, L.omat)); } if (kuollut) kuollut.ryhma.visible = false; } return false; }
      if (kaukana) { kaukana = false; if (kuollut) kuollut.ryhma.visible = true; for (const L of linnut) L.ryhma.visible = true; }
      if (rotta) rottaAskel(dt, s, v);
      if (kuollut) {
        const ohitettu = -k > pituus + 5, vaara = !ohitettu && (k < (v > .5 ? max(22, v * 2.6) : 5));
        kuollut.aika += dt; if (!kuollut.tuli && ohitettu && kuollut.aika > 5 && VALO.uYo.value < .6) tuoLinnut();   // yöllä linnut nukkuvat
        linnutAskel(dt, vaara);
      }
      return true;
    },
  };
}
