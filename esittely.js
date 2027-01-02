// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Ratikat: etusivun valinta, tiedot ja katselu, jossa ratikkaa voi tarkastella (ovet, vilkut, virroitin ja lähikuvat).
import { kunVaihtuu, t as T } from './kieli.js';

// Katselun kohdat: vaunun osa, paikka vaunussa (x eteen, y ylös, z oikealle), kierto menosuunnasta, nousu ja etäisyys. Kierto ja z vaihtavat puolta ovien mukaan.
export const RATIKAT = {
  moderni: {
    nimi: 'Moderni', hae: () => import('./ratikka/ratikka.js'), otsikko: 'Moderni ratikka', lyhyt: 'Oma malli: matala lattia ja ovet molemmilla puolilla.',
    teksti: 'Peliin suunniteltu oma malli. Se ei ole Turun tuleva ratikka.',
    tiedot: [['Pituus', '26,8 m'], ['Leveys', '2,65 m'], ['Vaunun osia', '2'], ['Telejä', '4'], ['Ovia', '4 kummallakin puolella'], ['Lattia', '36 cm kiskosta'], ['Ohjaamo', 'kummassakin päässä'], ['Istumapaikkoja', '44']],
    kohdat: { ovi: ['etu', 1.85, 1.5, 1.2, 1.15, .1, 6.5], teli: ['etu', 3.9, .7, 1.2, 1.3, .06, 5], keula: ['etu', 6.2, 1.5, 0, .5, .1, 8], pera: ['taka', 6.2, 1.5, 0, 2.64, .1, 8], virroitin: ['etu', -2.5, 3.9, 0, .95, .35, 9] },
  },
  cornichon: {
    nimi: 'Cornichon', hae: () => import('./cornichon/cornichon.js'), otsikko: 'Cornichon', lyhyt: 'Baselin vihreä ratikka 1980-luvulta. Ovet ovat vain oikealla.',
    teksti: 'Baselin ratikka Sveitsistä: moottorivaunu Be 4/4 499 ja perävaunu B4S 1491. Lempinimi tarkoittaa pientä suolakurkkua, koska vaunu on kapea ja vihreä. Turussa se ei ole koskaan ajanut.',
    tiedot: [['Moottorivaunu', 'Schindler, 1986–1987'], ['Sarja', '26 vaunua (477–502)'], ['Perävaunu', 'FFA, 1971–1972'], ['Pituus', '27,7 m'], ['Leveys', '2,20 m'], ['Teho', '300 kW'], ['Huippunopeus', '60 km/h'], ['Ovia', '6, kaikki oikealla'], ['Ohjaamo', 'vain edessä'], ['Istumapaikkoja', '54'], ['Raideleveys Baselissa', '1 000 mm']],
    kohdat: { ovi: ['etu', 0, 1.7, 1.1, 1.15, .1, 6.5], teli: ['etu', 3.2, .7, 1.1, 1.3, .06, 5], keula: ['etu', 6.3, 1.7, 0, .5, .1, 8], pera: ['taka', -6.3, 1.6, 0, 2.64, .1, 8], virroitin: ['etu', 3.6, 4.5, 0, .95, .3, 9] },
  },
};
const KOHDAT = [['koko', 'Koko ratikka'], ['keula', 'Keula'], ['pera', 'Perä'], ['ovi', 'Ovi'], ['teli', 'Teli'], ['virroitin', 'Virroitin']];
const hae = id => document.getElementById(id);

// peli: { nykyinen() = ratikan nimi, ratikka(), ohjain, kamera, seisoo(), vaihda(nimi), ilmoita(teksti), muuttui(), vapaaksi(), aja() }
export function teeEsittely(peli) {
  const { ohjain } = peli, paikka = { osa: null, p: [0, 0, 0] }, tila = { auki: false, ovi: 0, puoli: 1, vilkku: false, kello: 0, alhaalla: false, lasku: 0 };
  let haluttu = null, kohta = 'koko';
  const nappi = (teksti, toimi) => { const b = document.createElement('button'); b.type = 'button'; b.onclick = () => { toimi(); b.blur(); }; b.dataset.teksti = teksti; return b; };
  const valinnat = [hae('vratikka'), hae('eratikka')].flatMap(e => Object.entries(RATIKAT).map(([nimi, r]) => { const b = nappi(r.nimi, () => peli.vaihda(nimi)); b.dataset.ratikka = nimi; e.append(b); return b; }));
  const ovet = nappi('Avaa ovet', vaihdaOvet), vilkut = nappi('Vilkut', () => { if (voiko()) { tila.vilkku = !tila.vilkku; tila.kello = 0; kirjoita(); } }), virroitin = nappi('Laske virroitin', () => { if (!voiko()) return; tila.alhaalla = !tila.alhaalla; if (tila.alhaalla) katso('virroitin'); kirjoita(); });
  hae('etoimet').append(ovet, vilkut, virroitin);
  const kohdat = KOHDAT.map(([nimi, teksti]) => { const b = nappi(teksti, () => katso(nimi)); b.dataset.kohta = nimi; return b; }); hae('ekohdat').append(...kohdat);
  hae('eaja').onclick = () => peli.aja();

  const voiko = () => peli.seisoo() || (peli.ilmoita(T('Pysäytä ratikka ensin.')), false);
  const katsoo = () => Math.sign(peli.ratikka().osat.etu.kaanto.worldToLocal(peli.kamera.position.clone()).z) || 1;   // 1 = kamera on ratikan oikealla puolella
  const kaksipuolinen = () => !peli.ratikka().yksisuuntainen;
  function vaihdaOvet() {
    if (!tila.auki) {
      if (!voiko()) return;
      if (tila.ovi === 0) tila.puoli = kaksipuolinen() ? katsoo() : 1;   // ovet sillä puolella, jolta katsotaan
    }
    tila.auki = !tila.auki; if (tila.auki && kohta !== 'ovi') katso('ovi'); kirjoita();
  }
  function katso(nimi) {
    peli.vapaaksi(); kohta = nimi;
    if (nimi === 'koko') haluttu = { kierto: Math.sign(Math.sin(ohjain.kierto) || 1) * .62, nousu: .13, matka: innerWidth < innerHeight ? 34 : 27, p: null };
    else {
      // ovi katsotaan avoimelta puolelta, teli radan puolelta (laituri peittäisi pyörät) ja muut siltä puolelta, jolla kamera jo on
      const [osa, x, y, z, kierto, nousu, matka] = RATIKAT[peli.nykyinen()].kohdat[nimi], { osat } = peli.ratikka();
      const oikea = nimi === 'teli' ? -peli.laituri() : nimi === 'ovi' ? (!kaksipuolinen() ? 1 : tila.ovi || tila.auki ? tila.puoli : katsoo()) : -Math.sign(Math.sin(ohjain.kierto) || 1);
      const k = osat.etu.kaanto.worldToLocal(osat[osa].kaanto.localToWorld(peli.keski().set(x, y, z * oikea)));   // kohde aina etuvaunun metreissä
      haluttu = { kierto: -oikea * kierto, nousu, matka: matka * (innerWidth < innerHeight ? 1.25 : 1), p: [k.x, k.y, k.z] };
      haluttu.kierto += 2 * Math.PI * Math.round((ohjain.kierto - haluttu.kierto) / (2 * Math.PI));   // lyhyempää kautta
    }
    // lähtö nykyisestä kuvasta: kohde on ratikan keskellä tai edellisessä kohdassa, aina etuvaunun metreissä
    if (!paikka.osa) { const k = peli.ratikka().osat.etu.kaanto.worldToLocal(peli.keski()); paikka.p = [k.x, k.y, k.z]; paikka.osa = 'etu'; }
    haluttu.loppu = haluttu.p; haluttu.p ??= (k => [k.x, k.y, k.z])(peli.ratikka().osat.etu.kaanto.worldToLocal(peli.keski()));
    kirjoita(); peli.muuttui();
  }
  function kirjoita() {
    const nimi = peli.nykyinen(), r = RATIKAT[nimi];
    ovet.dataset.teksti = tila.auki ? 'Sulje ovet' : 'Avaa ovet'; virroitin.dataset.teksti = tila.alhaalla ? 'Nosta virroitin' : 'Laske virroitin'; vilkut.setAttribute('aria-pressed', String(tila.vilkku));
    for (const b of valinnat) b.setAttribute('aria-pressed', String(b.dataset.ratikka === nimi));
    for (const b of kohdat) b.setAttribute('aria-pressed', String(b.dataset.kohta === kohta));
    for (const b of [...valinnat, ovet, vilkut, virroitin, ...kohdat]) { const x = T(b.dataset.teksti); if (b.textContent !== x) b.textContent = x; }
    hae('ratikkatieto').textContent = T(r.lyhyt); hae('enimi').textContent = T(r.otsikko); hae('eteksti').textContent = T(r.teksti);
    hae('etiedot').replaceChildren(...r.tiedot.flatMap(([a, b]) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = T(a); dd.textContent = T(b); return [dt, dd]; }));
    peli.muuttui();
  }
  function lopeta() { Object.assign(tila, { auki: false, vilkku: false, alhaalla: false, ovi: 0, lasku: 0 }); paikka.osa = null; haluttu = null; kohta = 'koko'; kirjoita(); }
  kunVaihtuu(kirjoita);

  return {
    tila, kirjoita, lopeta, katso,
    aloita(ovi, puoli) { Object.assign(tila, { ovi, auki: ovi > .5, puoli: puoli || 1 }); kirjoita(); },   // pysäkillä auki olleet ovet jäävät auki
    ovi: puoli => puoli === undefined || puoli === tila.puoli ? tila.ovi : 0,
    vilkku: () => tila.vilkku && tila.kello % .8 < .42,
    kohde: v => { if (!paikka.osa) return false; peli.ratikka().osat[paikka.osa].kaanto.localToWorld(v.fromArray(paikka.p)); return true; },
    irti() { haluttu = null; },   // käsin pyöritys keskeyttää kameran siirtymän
    koko() { paikka.osa = null; haluttu = null; kohta = 'koko'; kirjoita(); },   // kaksoisnapsautus palauttaa koko ratikan
    askel(dt) { // ovet, virroitin ja kameran pehmeä siirtymä; palauttaa true, kun jokin liikkuu
      let liikkuu = tila.vilkku; tila.kello += dt;
      if (tila.auki && !peli.seisoo()) { tila.auki = false; kirjoita(); }
      for (const [k, paalla, kesto] of [['ovi', tila.auki, 1.8], ['lasku', tila.alhaalla, 2.4]]) { const v = Number(paalla); if (tila[k] !== v) { tila[k] = v ? Math.min(1, tila[k] + dt / kesto) : Math.max(0, tila[k] - dt / kesto); liikkuu = true; } }
      if (haluttu) {
        const k = 1 - Math.exp(-dt * 5), ero = ['kierto', 'nousu', 'matka'].map(n => { const e = haluttu[n] - ohjain[n]; ohjain[n] += e * k; return Math.abs(e); });
        haluttu.p.forEach((q, i) => { const e = q - paikka.p[i]; paikka.p[i] += e * k; ero.push(Math.abs(e)); }); liikkuu = true;
        if (Math.max(...ero) < .01) { if (!haluttu.loppu) paikka.osa = null; haluttu = null; }
      }
      return liikkuu;
    },
  };
}
