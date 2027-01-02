// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
import * as THREE from 'three';
import { teeAjo, teeRata } from './ajo.js';
import { teeAanet } from './aanet.js';
import { leikkaus } from './aineet.js';
import { teeElaimet } from './elaimet.js';
import { teeJalankulkijat } from './jalankulkijat.js';
import { teeLiikenne } from './liikenne.js';
import { RISTEYKSET, teeOpastimet } from './opastimet.js';
import { teeHiiri } from './hiiri.js';
import { desimaali, kieli, kunVaihtuu, t as T } from './kieli.js';
import { VENEET } from './kohteet.js';
import { teeMaisema } from './maisema.js';
import { teeMatkustajat } from './matkustajat.js';
import { RATIKAT, teeEsittely } from './esittely.js';
import { AJAT, teeTaivas } from './taivas.js';
import { teeLinkkitorni } from './linkkitorni.js';
import { teePiiput } from './piiput.js';
import { teeSorsat } from './sorsat.js';
import { VALO, valaise } from './valot.js';

const hae = id => document.getElementById(id);
const kamerat = [...document.querySelectorAll('[data-kamera]')];
// Kevyt grafiikka hitaalle koneelle: ei varjoja eikä lähipuiden 3D-malleja, pienempi tarkkuus
const GRAFIIKKA = { tarkka: { tarkkuus: 1.5, varjot: 4096, puut: true, ihmiset: 14 }, kevyt: { tarkkuus: 1, varjot: 0, puut: false, ihmiset: 7 } };

// Pieni muisti selaimessa: valinnat säilyvät käyntikerrasta toiseen (yksityisessä selauksessa eivät)
const muisti = { lue(k) { try { return localStorage.getItem(k); } catch { return null; } }, kirjoita(k, v) { try { localStorage.setItem(k, v); } catch { /* ei tallennusta */ } } };
const paina = (napit, valittu) => { for (const b of napit) b.setAttribute('aria-pressed', String(valittu(b))); };

function teeKartta(d, rata) {
  const c = hae('kartta'), ctx = c.getContext('2d');
  const pisteet = Array.from({ length: Math.floor(rata.pituus / 7) + 1 }, (_, i) => rata.kohta(i * 7));
  const minX = Math.min(...pisteet.map(p => p[0])), maxX = Math.max(...pisteet.map(p => p[0]));
  const minZ = Math.min(...pisteet.map(p => p[2])), maxZ = Math.max(...pisteet.map(p => p[2]));
  const zoom = Math.min((c.width - 32) / (maxX - minX), (c.height - 32) / (maxZ - minZ));
  function kuva(s) {
    const [x, , z] = rata.kohta(s);
    return [c.width / 2 + (x - (minX + maxX) / 2) * zoom, c.height / 2 + (z - (minZ + maxZ) / 2) * zoom];
  }
  const pohja = document.createElement('canvas');
  pohja.width = c.width;
  pohja.height = c.height;
  const k = pohja.getContext('2d');
  k.strokeStyle = '#7f9cc6';
  k.lineWidth = 4;
  k.lineJoin = 'round';
  k.beginPath();
  for (let s = 0; s <= rata.pituus; s += 7) k.lineTo(...kuva(s));
  k.stroke();
  k.fillStyle = '#ffffff';
  for (const { m } of d.pysakit) {
    k.beginPath();
    k.arc(...kuva(m), 4, 0, 2 * Math.PI);
    k.fill();
  }
  function piirra(s) {
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(pohja, 0, 0);
    ctx.fillStyle = '#f3c62d';
    ctx.beginPath();
    ctx.arc(...kuva(s), 8, 0, 2 * Math.PI);
    ctx.fill();
  }
  function osuma(e) { // lähin pysäkki napsautuksen kohdalla
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) * c.width / r.width, y = (e.clientY - r.top) * c.height / r.height;
    const [lahin] = d.pysakit.map(p => { const [a, b] = kuva(p.m); return [p, Math.hypot(a - x, b - y)]; }).sort((a, b) => a[1] - b[1]);
    return lahin[1] < 24 ? lahin[0] : null;
  }
  return { piirra, osuma };
}

// Ajokahvan asento keskellä näkökenttää: täyttyy keskeltä oikealle (veto) tai vasemmalle (jarru)
const portaat = [...hae('kahva').querySelectorAll('i')], kahvateksti = hae('kahva').querySelector('b');
function naytaKahva(ajo) {
  const k = ajo.kahva(), n = Math.round(k), laji = n > 0 ? 'veto' : n < 0 ? 'jarru' : 'nolla';
  const asento = `${laji}${n}${ajo.t.auto}${kieli()}`;
  if (hae('kahva').dataset.asento === asento) return;
  Object.assign(hae('kahva').dataset, { asento, laji, auto: String(ajo.t.auto) });
  portaat.forEach((e, i) => { const p = 4 - i; e.dataset.paalla = String(n === 0 ? p === 0 : p !== 0 && Math.sign(p) === Math.sign(n) && Math.abs(p) <= Math.abs(n)); });
  kahvateksti.textContent = n > 0 ? T('Veto {0}', n) : n < 0 ? T('Jarru {0}', -n) : T('Rullaus');
}

// Vaihdenappi näkyy vain, kun reitin varren vaihde on edessä tai jo käytössä
function naytaVaihde(ajo) {
  const v = ajo.vaihde(), b = hae('vaihde'), nayta = v && !(ajo.t.auto && v.tila !== 'edessa' && v.tila !== 'valittu');
  if (b.hidden !== !nayta) b.hidden = !nayta;
  if (!nayta) return v;
  const teksti = T({ edessa: 'Vaihda raidetta', valittu: 'Peru vaihde' }[v.tila] ?? 'Vaihda suunta');
  if (b.firstChild.textContent !== `${teksti} `) b.firstChild.textContent = `${teksti} `;
  b.dataset.valmis = String(v.tila === 'valmis'); b.setAttribute('aria-pressed', String(v.tila === 'valittu')); b.disabled = v.tila === 'ylitys';
  return v;
}

let perilla = false, naytaIlmoitus = () => {};
function mittarit(ajo) {
  naytaKahva(ajo);
  const { t } = ajo, opaste = ajo.valot.seuraava(), lahella = opaste && opaste.matka < 200;
  { const e = hae('opaste'), teksti = lahella ? `${Math.max(0, Math.round(opaste.matka / 5) * 5)} m` : ''; e.hidden = !lahella; if (lahella) { e.dataset.tila = opaste.tila; if (e.lastElementChild.textContent !== teksti) e.lastElementChild.textContent = teksti; } }
  const kmh = Math.round(t.nopeus * 3.6), r = ajo.raja();
  const seuraava = ajo.kohde();
  hae('nopeus').textContent = kmh;
  hae('nopeus').parentElement.dataset.yli = String(kmh > r);
  hae('raja').textContent = r;
  hae('kohde').textContent = seuraava.nimi;
  hae('matka').textContent = t.paate ? T('Päätepysäkki') : t.seis > 0 ? `${T('Pysäkillä')} · ${t.seuraava + 1}/${t.pysakit.length}` : `${Math.max(0, Math.round(ajo.jaljella()))} m · ${t.seuraava + 1}/${t.pysakit.length}`;
  hae('auto').setAttribute('aria-pressed', String(t.auto));
  let tila = t.auto ? T('Automaattiajo käynnissä. Ota ohjat: Veto tai Jarru.') : t.vipu > 0 ? T('Veto {0}/4', t.vipu) : t.vipu < 0 ? T('Jarru {0}/4', -t.vipu) : T('Rullaus');
  if (!t.auto && t.vipu <= 0 && !t.nopeus) tila = T('Lähde liikkeelle: Veto tai W.');
  if (!t.auto && t.vipu > 0 && t.nopeus < .02 && ajo.nousu() > .02) tila = T('Veto {0}/4 · ylämäki, lisää vetoa', t.vipu);
  if (lahella && opaste.tila !== 'nuoli' && opaste.matka < 60) tila = t.nopeus < .055 ? T('Seis-opastin. Odota nuolta.') : t.auto ? tila : T('{0} · seis-opastin edessä', tila);
  const vaihde = naytaVaihde(ajo);
  if (vaihde && !t.auto && t.seis <= 0) {
    if (vaihde.tila === 'valittu') tila = T('Vaihde käännetty. Raide vaihtuu {0} m päästä.', Math.max(0, Math.round(vaihde.matka / 5) * 5));
    if (vaihde.tila === 'ylitys') tila = T('Ratikka vaihtaa raidetta.');
    if (vaihde.tila === 'ohi') tila = T('Raide vaihtui. Pysäytä ratikka {0} m matkalla.', Math.round(vaihde.matka));
    if (vaihde.tila === 'valmis') tila = T('Vaihda suunta: nappi tai E.');
  }
  const laiturilla = !t.auto && ajo.ovialueella();
  if (laiturilla) tila = t.nopeus < .055 && t.vipu <= 0 ? T('Laiturilla. Avaa ovet: Ovet tai O.') : T('{0} · laiturin kohdalla', tila);
  hae('ovet').dataset.valmis = String(laiturilla && t.nopeus < .055);
  if (t.seis > 0) {
    const sulkeutuu = ajo.ovi() < 1 && t.seis < 2;
    tila = sulkeutuu ? T('Ovet sulkeutuvat') : t.pidossa ? T('Ovet auki · matkustajia vielä ovella') : t.kiire ? T('Ovet auki · lähtö, kun matkustajat ovat kyydissä') : T('Ovet auki · lähtö {0} s', Math.ceil(t.seis));
    if (!t.auto && !t.kiire && !sulkeutuu && t.seis > 3) tila += T(' · Ovet (O) sulkee, Veto (W) sulkee ja lähtee');
  }
  if (t.paate) {
    const ohitettu = t.tulokset.find(p => p.virhe === null);
    tila = ohitettu ? T('Ajo päättyi. {0} jäi väliin.', ohitettu.nimi) : T('Perillä · {0} onnistunutta pysähdystä.', t.tulokset.length);
    if (ajo.valot.ohi) tila += T(' Seis-opastimen ohi: {0}.', ajo.valot.ohi);
  }
  if (t.paate && !perilla && document.body.dataset.piilossa) naytaIlmoitus(tila, 8000);   // tilarivi on piilossa
  perilla = t.paate;
  if (hae('tila').textContent !== tila) hae('tila').textContent = tila;
}

async function kaynnista() {
  const haku = new URLSearchParams(location.search);
  const pyynto = await fetch('./reitti.json');
  if (!pyynto.ok) throw new Error(T('Reittiaineisto ({0})', pyynto.status));
  const d = await pyynto.json();
  const canvas = hae('maailma');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), taivas = teeTaivas(renderer, scene), linkkitorni = teeLinkkitorni(), piiput = teePiiput(), sorsat = teeSorsat(scene, { siemen: haku.has('koe') ? 7 : Date.now() % 9973 });
  scene.add(linkkitorni.ryhma, piiput.ryhma); linkkitorni.yo(0);
  const kamera = new THREE.PerspectiveCamera(58, 1, .16, 1300);
  const rata = teeRata(d.pisteet, d.langat), ajo = teeAjo(d, RISTEYKSET);
  const { t } = ajo;
  const suunta = haku.get('suunta') === '-1' ? -1 : 1;
  const lahto = d.pysakit.find(p => p.nimi === haku.get('lahto'));
  ajo.alusta(suunta, lahto);
  const kartta = teeKartta(d, rata);
  let likainen = true;
  // ratikan valinta muistetaan; toinen ratikka ladataan vasta, kun se valitaan
  const ladatut = {};
  async function lataa(nimi, edistyy) {
    const r = ladatut[nimi] = await (await RATIKAT[nimi].hae()).lataaRatikka(scene, renderer, { varjo: false, pieni: Math.min(screen.width, screen.height) < 600, edistyy });
    // katuvalot osuvat myös ratikan kylkiin, matkustamo valaisee itse itsensä
    if (r.valaistavat) for (const [m, kerroin] of r.valaistavat) valaise(m, { kerroin });
    else r.ryhma.traverse(o => { const m = o.material; if (m?.isMeshStandardMaterial && !m.transparent && m.customProgramCacheKey().startsWith('ratikka_') && !m.userData.yo) { m.userData.yo = true; valaise(m, { kerroin: '(1. - .9 * step(.5, vAo.y))' }); } });
    return r;
  }
  let ratikkanimi = haku.get('ratikka') ?? muisti.lue('ratikka'); if (!Object.hasOwn(RATIKAT, ratikkanimi ?? '')) ratikkanimi = 'moderni';
  let [ratikka, maisema] = await Promise.all([
    lataa(ratikkanimi, p => {
      hae('lpalkki').firstElementChild.style.width = `${Math.round(p * 80)}%`;
      if (p >= 1) hae('lteksti').textContent = T('Rakennetaan kaupunkia');
    }),
    teeMaisema(renderer, scene, d, rata, t.s, t.suunta, () => { likainen = true; }),
  ]);
  ajo.yksisuuntaiseksi(!!ratikka.yksisuuntainen);
  let nakyma = document.body.dataset.nakyma = 'vapaa', aikaNyt = 'paiva';
  const matkustajat = teeMatkustajat(scene, d, rata, ratikka, ajo, haku.has('koe') ? 7 : Date.now() % 1e6);
  matkustajat.nakyma(nakyma);
  const elaimet = teeElaimet(scene, d, haku.has('koe') ? 7 : Date.now() % 1e6, haku.has('elaimet'), { rata, kadut: maisema.rakenteet.kadut, korkeus: maisema.korkeus, pituus: 27.8, autoton: (L, aika) => liikenne.autoton(L, aika) });
  ajo.pidossa(matkustajat.pida);
  const opastimet = teeOpastimet(scene, rata, ajo), liikenne = teeLiikenne(scene, { ajo, siemen: haku.has('koe') ? 7 : Date.now() % 1e6 });
  const jalankulkijat = teeJalankulkijat(scene, { ajo, rata, liikenne, matkustajat, siemen: haku.has('koe') ? 7 : Date.now() % 1e6 });
  liikenne.kavelijat(() => jalankulkijat.lista);
  let ohiajoja = 0;
  if (haku.get('valot') === 'seis') ajo.valot.arpa = () => .3;   // kokeilua varten: valo pysäyttää aina, kun se on sallittu
  const satama = rata.kohta(0), aanet = teeAanet({
    rata, d, ajo: { ...ajo, ovi: () => Math.max(tarkastelu() ? 0 : ajo.ovi(), esittely.ovi()) }, ratikka: { get mitat() { return ratikka.mitat; } }, matkustajat, puita: maisema.puut.maara, vedet: [...VENEET.map(([x, y]) => [x, -y, 80]), [satama[0], satama[2], 260]],
    paikat: { tori: rata.kohta(d.pysakit.find(p => p.nimi === 'Kauppatori').m) },
  });
  const asema = new THREE.Vector3(), maali = new THREE.Vector3(), YLOS = new THREE.Vector3(0, 1, 0);
  let katse = muisti.lue('katse'); if (!['hiiri', 'kuva'].includes(katse)) katse = null;   // null = hiirellä vedon suuntaan, sormella kuvaa vetäen
  const ohjain = teeHiiri(canvas, {
    nakyma: () => nakyma, muuttui: () => { likainen = true; }, katsesuunta: tyyppi => katse ? (katse === 'hiiri' ? 1 : -1) : tyyppi === 'touch' ? -1 : 1,
    vapaaksi() { // ulkonäkymästä jatketaan samasta paikasta
      if (nakyma === 'vapaa') return;
      kameranPaikasta();
      vaihdaKamera('vapaa');
    },
  });
  function kameranPaikasta() { // vapaan kameran kulmat ja etäisyys nykyisestä kuvasta
    maali.copy(asema).setY(asema.y + 1.8).sub(kamera.position).negate();
    ohjain.matka = Math.max(5, maali.length()); ohjain.nousu = Math.asin(maali.y / ohjain.matka); ohjain.kierto = Math.atan2(maali.x, maali.z) - kulku();
  }
  let menosuunta = null;
  const kulku = () => { const [x, z] = rata.suunta(t.s); return Math.atan2(x * t.suunta, z * t.suunta); };

  // katselu: tiedot, ovet, vilkut, virroitin ja lähikuvat (esittely.js)
  const esittely = teeEsittely({
    nykyinen: () => ratikkanimi, ratikka: () => ratikka, ohjain, kamera, seisoo: () => t.nopeus < .05 && !t.auto, keski: () => asema.clone().setY(asema.y + 1.8), laituri: () => ajo.laiturinPuoli(ajo.kohde()) * t.suunta || 1,
    vaihda: nimi => vaihdaRatikka(nimi), ilmoita: x => ilmoita(x), muuttui: () => { likainen = true; }, vapaaksi: () => { if (nakyma !== 'vapaa') { kameranPaikasta(); vaihdaKamera('vapaa'); } }, aja: () => lahde(kesken ? null : false),
  });
  for (const e of ['pointerdown', 'wheel']) canvas.addEventListener(e, () => esittely.irti(), { capture: true, passive: true });
  canvas.addEventListener('dblclick', () => { if (tila === 'katselu') esittely.koko(); });

  const tarkastelu = () => tila === 'katselu' && !t.auto && t.nopeus < .055;   // ratikka seisoo katseltavana: ovet tottelevat vain katselun nappia ja lähtö odottaa
  function asento() {
    const raide = ajo.sivu(t.s), ovipuoli = ajo.laiturinPuoli(ajo.kohde()) * t.suunta;
    ratikka.sijoita(s => rata.kohta(s, ajo.sivu(s)), t.s, t.suunta, 0, (t.s - t.pysakit[0].m) * t.suunta);
    { const lanka = rata.lanka(t.s), k = esittely.tila.lasku; ratikka.virroitin(lanka - Math.max(0, lanka - ratikka.mitat.virroitinalas) * k * k * (3 - 2 * k)); }
    asema.fromArray(rata.kohta(t.s, raide));
    { const omat = tarkastelu() ? 0 : ajo.ovi(); ratikka.ovet(ovipuoli, Math.max(omat, esittely.ovi(ovipuoli))); ratikka.ovet(-ovipuoli, esittely.ovi(-ovipuoli)); }
    // seuraavan pysäkin näytöt, linjakilvet ja ohjaamon ruudut
    ratikka.naytto({
      linja: '1', maaranpaa: t.pysakit.at(-1).nimi, pysakit: t.pysakit.slice(t.seuraava).map(p => p.nimi),
      tila: t.paate ? 'paate' : t.seis > 0 ? 'pysakilla' : 'ajossa', pysahtyy: ajo.jaljella() < 220,
      matka: ajo.jaljella(), nopeus: t.nopeus * 3.6, raja: ajo.raja(),
    });
    ratikka.reitti(t.pysakit.map(p => p.nimi));   // linjakartta matkustamon seinällä
    const taakse = nakyma === 'ohjaamo' ? THREE.MathUtils.smoothstep(Math.abs(ohjain.katse), 1.3, 2.4) : 0;   // kuljettaja katsoo taakseen
    ratikka.valot({ jarru: t.vipu < 0 || t.nopeus < .05, vilkku: esittely.vilkku(), yo: AJAT[aikaNyt].yo, ohjaamossa: nakyma === 'ohjaamo' ? 1 - taakse : 0 });
    if (VALO.uYo.value) { // ajovalojen keila
      const v = ratikka.osat.etu.kaanto; v.localToWorld(VALO.uKeila.value.set(7, 1, 0));
      v.localToWorld(VALO.uKeilaSuunta.value.set(17, .1, 0)).sub(VALO.uKeila.value).normalize();
      maisema.yovalot(t.s, t.suunta);
    }
    if (ratikka.kamera(nakyma, kamera)) { // katse kääntyy hiirellä
      if (taakse) { kamera.translateX(-Math.sign(ohjain.katse) * .46 * taakse); kamera.translateZ(-.08 * taakse); }   // kallistutaan niskatuen ohi
      if (ohjain.katse || ohjain.kallistus) { kamera.rotateOnWorldAxis(YLOS, ohjain.katse); kamera.rotateX(ohjain.kallistus); }
      if (ohjain.tarkennus !== 1) kamera.fov = 2 * Math.atan(Math.tan(kamera.fov * Math.PI / 360) / ohjain.tarkennus) * 180 / Math.PI;
      kamera.updateProjectionMatrix();
    } else {
      if (kamera.fov !== 58) { kamera.fov = 58; kamera.updateProjectionMatrix(); }
      if (nakyma === 'ulkoa') { // radan yllä ratikan edessä: siinä ei ole koskaan taloa välissä
        const lisa = Math.max(0, 1 - kamera.aspect) * 14;
        kamera.position.fromArray(rata.kohta(t.s + t.suunta * (25 + lisa), -raide * 1.9));
        kamera.position.y += 3.5 + lisa * .15;
        maali.copy(asema).setY(asema.y + 1.7);
      } else if (nakyma === 'vapaa') {
        const uusi = kulku(); // kiertokulma seuraa ratikkaa pehmeästi kaarteissa
        menosuunta ??= uusi;
        const ero = Math.atan2(Math.sin(uusi - menosuunta), Math.cos(uusi - menosuunta));
        menosuunta = Math.abs(ero) > .6 || Math.abs(ero) < .0005 ? uusi : menosuunta + ero * .03;
        if (menosuunta !== uusi) likainen = true;
        if (!esittely.kohde(maali)) maali.copy(asema).setY(asema.y + 1.8);
        asetaVapaaKamera(maali, kamera.position, ohjain.kierto);
        if (valikossa() && !alkukuvaaOhjataan) rajaaAlkukuva(maali, kamera.position);
      } else {
        kamera.position.fromArray(rata.kohta(t.s - t.suunta * 28, raide - t.suunta * 12));
        kamera.position.y = asema.y + 44;
        maali.fromArray(rata.kohta(t.s + t.suunta * 16));
      }
      kamera.lookAt(maali);
    }
    maisema.rakenteet.kamera(kamera);
    ratikka.mitat.leikkaus.forEach(([v, x], i) => { // keula, nivel, perä
      ratikka.osat[v].kaanto.localToWorld(maali.set(x, 1.8, 0)); leikkaus.value[i].set(maali.x, maali.y, maali.z, nakyma === 'vapaa' ? 1 : 0);
    });
  }

  // Tilat: valikko (etusivu, aika seisoo), ajo ja katselu
  const suunnat = [...document.querySelectorAll('[data-suunta]')], laadut = [...document.querySelectorAll('[data-laatu]')], ajat = [];
  let tila = 'valikko', taso = 'tarkka', kesken = false, pyorii = false, keskikulma = .62;
  const valikossa = () => tila === 'valikko';
  function asetaVapaaKamera(kohde, silma, kierto) {
    const a = menosuunta + kierto, c = Math.cos(ohjain.nousu) * ohjain.matka;
    silma.set(kohde.x + Math.sin(a) * c, kohde.y + Math.sin(ohjain.nousu) * ohjain.matka, kohde.z + Math.cos(a) * c);
    silma.y = Math.max(silma.y, (maisema.korkeus(silma.x, -silma.z) ?? asema.y) + .7);
  }
  const alkusade = new THREE.Ray(), alkuosuma = new THREE.Vector3(), alkusivu = new THREE.Vector3();
  const alkualue = new THREE.Box3(), alkuosa = new THREE.Box3(), alkumatriisi = new THREE.Matrix4();
  const alkupuu = new THREE.Vector3(), alkuvasen = new THREE.Vector3(), alkuoikea = new THREE.Vector3();
  const alkukoe = new THREE.Vector3();
  let alkuesteet, alkukuvaaOhjataan = false;

  function rajaaAlkukuva(kohde, silma) {
    const matka = kohde.distanceTo(silma), sade = Math.max(36, Math.ceil(matka / 16) * 16);
    // Maisemaruudun ensimmäinen verkko on maasto. Tunnista myös myöhemmin lisätyt merkkitalot.
    const ruudut = scene.children.filter(g => {
      const maa = g.children[0];
      return g.visible && maa?.material?.userData.oma?.length &&
        Math.abs(maa.position.x - kohde.x) < 251 + sade && Math.abs(maa.position.z - kohde.z) < 251 + sade;
    });
    const tunnus = ruudut.map(g => `${g.id}:${g.children.length}`).join(',');
    if (!alkuesteet || alkuesteet.sade !== sade || alkuesteet.tunnus !== tunnus || !alkuesteet.kohde.equals(kohde)) {
      const seinat = [], rungot = [];
      alkualue.min.copy(kohde).addScalar(-sade - 1);
      alkualue.max.copy(kohde).addScalar(sade + 1);
      for (const ryhma of ruudut) ryhma.traverseVisible(o => {
        if (!o.isMesh || o === ryhma.children[0]) return;
        const g = o.geometry, p = g.attributes.position;
        o.updateWorldMatrix(true, false);
        if (o.isInstancedMesh) {
          if (!maisema.puut.kortit.has(g)) return;
          if (!g.boundingBox) g.computeBoundingBox();
          for (let i = 0; i < o.count; i++) {
            o.getMatrixAt(i, alkumatriisi);
            alkumatriisi.premultiply(o.matrixWorld);
            alkupuu.setFromMatrixPosition(alkumatriisi);
            if (!alkualue.containsPoint(alkupuu)) continue;
            const m = alkumatriisi.elements, leveys = .9 * Math.hypot(m[0], m[2]) + .25;
            // Puukortit ja lähimallit käyttävät samoja paikkoja ja mittakaavoja.
            alkuvasen.copy(alkupuu).addScalar(-leveys);
            alkuoikea.copy(alkupuu).addScalar(leveys);
            alkuoikea.y = alkupuu.y + g.boundingBox.max.y * m[5] + .25;
            rungot.push(new THREE.Box3(alkuvasen.clone(), alkuoikea.clone()));
          }
          return;
        }
        if (!o.castShadow && o.material !== maisema.aineet.talo) return;
        if (!g.boundingBox) g.computeBoundingBox();
        if (!alkuosa.copy(g.boundingBox).applyMatrix4(o.matrixWorld).intersectsBox(alkualue)) return;
        const pisteet = Array.from({ length: p.count }, (_, i) =>
          new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld));
        const ix = g.index;
        for (let i = 0; i < (ix?.count ?? p.count); i += 3) {
          const a = pisteet[ix ? ix.getX(i) : i], b = pisteet[ix ? ix.getX(i + 1) : i + 1], c = pisteet[ix ? ix.getX(i + 2) : i + 2];
          alkuosa.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c);
          if (alkualue.intersectsBox(alkuosa)) seinat.push([a, b, c]);
        }
      });
      alkuesteet = { sade, tunnus, kohde: kohde.clone(), seinat, rungot };
    }

    {
      const pysty = kamera.aspect < 1;
      const kiertoavain = `${menosuunta}:${keskikulma}:${ohjain.matka}:${ohjain.nousu}:${pysty}`;
      if (alkuesteet.kiertoavain !== kiertoavain) {
        let paras = -Infinity;
        // Pidä kierto samalla puolella koko keinunnan ajan. Ahtaalla kadulla käänny radan suuntaan.
        for (const kerroin of [1, .75, .5, .25, -.25, -.5, -.75, -1, 0]) {
          let lahin = Infinity;
          for (const vaihe of [-1, -.5, 0, .5, 1]) {
            asetaVapaaKamera(kohde, alkukoe, keskikulma * (1 + vaihe * .28 / .62) * kerroin);
            lahin = Math.min(lahin, alkukuvanVapaa(kohde, alkukoe, pysty ? 1.35 : .65));
          }
          if (lahin > paras) { paras = lahin; alkuesteet.kerroin = kerroin; }
          if (lahin >= ohjain.matka - 1) break;
        }
        alkuesteet.kiertoavain = kiertoavain;
      }
      asetaVapaaKamera(kohde, silma, ohjain.kierto * alkuesteet.kerroin);
    }
    const vapaa = alkukuvanVapaa(kohde, silma);
    alkusade.at(Math.max(.4, vapaa), silma);
  }

  function alkukuvanVapaa(kohde, silma, sivutila = .28) {
    alkusade.origin.copy(kohde);
    alkusade.direction.subVectors(silma, kohde).normalize();
    let vapaa = kohde.distanceTo(silma);
    for (const runko of alkuesteet.rungot) {
      if (alkusade.intersectBox(runko, alkuosuma)) vapaa = Math.min(vapaa, kohde.distanceTo(alkuosuma) - .45);
    }
    // Silmän ympärillä on tilaa myös leikkaustasolle. Seinät testataan kummaltakin puolelta.
    alkusivu.crossVectors(alkusade.direction, YLOS).normalize().multiplyScalar(sivutila);
    for (const puoli of [0, -1, 1]) {
      alkusade.origin.copy(kohde).addScaledVector(alkusivu, puoli);
      for (const [a, b, c] of alkuesteet.seinat) {
        if (alkusade.intersectTriangle(a, b, c, false, alkuosuma)) {
          vapaa = Math.min(vapaa, alkusade.origin.distanceTo(alkuosuma) - .50);
        }
      }
    }
    alkusade.origin.copy(kohde);
    for (let d = .5; d <= vapaa; d += .5) {
      alkusade.at(d, alkuosuma);
      if (alkuosuma.y < (maisema.korkeus(alkuosuma.x, -alkuosuma.z) ?? -Infinity) + .65) {
        vapaa = d - .5;
        break;
      }
    }
    return vapaa;
  }
  const nimeaAloitus = () => { hae('aloita').textContent = T(kesken ? 'Jatka ajoa' : 'Aja itse'); };
  function vaihdaTila(uusi) {
    tila = document.body.dataset.tila = uusi;
    hae('valikko').hidden = uusi !== 'valikko';
    if (uusi === 'ajo') kesken = true;
    if (uusi === 'valikko') { nimeaAloitus(); etukuva(); hae('valikko').scrollTop = 0; if (!matchMedia('(pointer: coarse)').matches) hae('aloita').focus({ preventScroll: true }); }
    else { alkuesteet = null; document.activeElement?.blur(); }
    hae('esittely').hidden = uusi !== 'katselu'; if (uusi === 'katselu') esittely.aloita(ajo.ovi(), ajo.laiturinPuoli(ajo.kohde()) * t.suunta); else esittely.lopeta();
    koko();
  }
  function suuntaaEtukuva() { // kamera on ratikan vapaalla puolella, ei lähilaiturin takana. Cornichonista näytetään ovipuoli.
    if (ratikka.yksisuuntainen) { if (keskikulma > 0) { keskikulma *= -1; ohjain.kierto *= -1; } return; }
    if (ajo.sivu(t.s) * t.suunta * keskikulma < 0) { keskikulma *= -1; ohjain.kierto *= -1; }
  }
  function etukuva() { // etusivulla ratikka näkyy etuviistosta ja kamera keinuu hitaasti
    vaihdaKamera('vapaa');
    const pysty = canvas.clientWidth < canvas.clientHeight;
    keskikulma = pysty ? .3 : .62; Object.assign(ohjain, { kierto: keskikulma, nousu: .13, matka: pysty ? 34 : 27 });
    alkukuvaaOhjataan = false; suuntaaEtukuva();
    pyorii = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  for (const e of ['pointerdown', 'wheel']) canvas.addEventListener(e, () => {
    // Käsin pyöritys jatkuu näkyvästä kuvasta. Sen jälkeen etäisyys ei muutu itsestään, vaikka katos tai puu tulee väliin.
    if (valikossa() && !alkukuvaaOhjataan) kameranPaikasta();
    alkukuvaaOhjataan = true; pyorii = false;
  }, { capture: true });
  let ajokamera = 'ohjaamo';
  function lahde(auto = null) { // null = jatka samalla ajotavalla
    if (auto !== null && t.auto !== auto) ajo.automaatti();
    vaihdaKamera(ajokamera); vaihdaTila('ajo');
  }
  function vaihdaAika(nimi) {
    aikaNyt = nimi; taivas.aseta(nimi); maisema.yo(AJAT[nimi].yo); linkkitorni.yo(AJAT[nimi].yo); piiput.yo(AJAT[nimi].yo); sorsat.yo(AJAT[nimi].yo);
    hae('aika').textContent = T(AJAT[nimi].nimi); paina(ajat, b => b.dataset.aika === nimi);
    muisti.kirjoita('aika', nimi); likainen = true;
  }
  const seuraavaAika = () => { const l = Object.keys(AJAT); vaihdaAika(l[(l.indexOf(aikaNyt) + 1) % l.length]); };
  for (const [nimi, a] of Object.entries(AJAT)) { const b = document.createElement('button'); b.type = 'button'; b.dataset.aika = nimi; b.textContent = T(a.nimi); b.onclick = () => vaihdaAika(nimi); ajat.push(b); }
  hae('vaika').append(...ajat); hae('aika').onclick = seuraavaAika;

  function koko() {
    const w = canvas.clientWidth, h = Math.max(1, canvas.clientHeight);
    renderer.setSize(w, h, false);
    kamera.aspect = w / h;
    if (valikossa()) { // ratikka näkyy valikon vieressä tai puhelimessa sen yläpuolella
      const r = hae('valikko').getBoundingClientRect(), alla = r.width > w * .8;
      kamera.setViewOffset(w, h, alla ? 0 : -r.width / 2, alla ? r.height / 2 : 0, w, h);
    } else if (tila === 'katselu' && nakyma === 'vapaa' && !piilossa()) { // sama tietotaulun vieressä
      const r = hae('esittely').getBoundingClientRect(), alla = r.width > w * .8;
      kamera.setViewOffset(w, h, alla ? 0 : -(r.right + 12) / 2, alla ? (h - r.top) / 2 : 0, w, h);
    } else kamera.clearViewOffset();
    kamera.updateProjectionMatrix();
    likainen = true;
  }
  function vaihdaKamera(nimi) {
    nakyma = document.body.dataset.nakyma = nimi;
    if (tila === 'ajo') ajokamera = nimi; else if (tila === 'katselu') koko();
    Object.assign(ohjain, { katse: 0, kallistus: 0, tarkennus: 1 }); menosuunta = null;
    matkustajat.nakyma(nimi); matkustajat.piirra();
    for (const b of kamerat) b.setAttribute('aria-pressed', String(b.dataset.kamera === nakyma));
    likainen = true;
  }
  function naytaSuunta(dir) {
    const jarjestys = dir > 0 ? d.pysakit : [...d.pysakit].reverse();
    for (const v of [hae('lahto'), hae('pysakki')]) { v.replaceChildren(...jarjestys.slice(0, -1).map(p => new Option(p.nimi, p.nimi))); v.value = t.pysakit[0].nimi; }
    { const o = new Option(T('{0} (pääte)', jarjestys.at(-1).nimi), jarjestys.at(-1).nimi); o.disabled = true; hae('pysakki').append(o); }
    hae('reittinimi').textContent = dir > 0 ? 'Satama–Varissuo' : 'Varissuo–Satama';
    paina(suunnat, b => Number(b.dataset.suunta) === dir);
  }
  ajo.kunKaantyy(() => { // suunta vaihtui reitin varrella: kyydissä olijat jatkavat ja ulkokamera pysyy paikallaan
    naytaSuunta(t.suunta); matkustajat.kaanna(); maisema.paivita(t.s, t.suunta);
    if (nakyma === 'vapaa') { ohjain.kierto += Math.PI; menosuunta = null; }
    naytaPysakki(); ilmoita(T('Ajosuunta vaihtui: {0}.', hae('reittinimi').textContent), 5000); likainen = true;
  });
  function alusta(dir = t.suunta, pysakki = t.pysakit[0]) {
    ajo.alusta(dir, pysakki); naytaSuunta(dir);
    kesken = tila === 'ajo'; nimeaAloitus();
    maisema.paivita(t.s, t.suunta);
    if (valikossa() && !alkukuvaaOhjataan) suuntaaEtukuva();
    asento();
    matkustajat.alusta(); matkustajat.piirra(); elaimet.alusta(); jalankulkijat.alusta(); liikenne.alusta();
    likainen = true;
  }

  function grafiikka(nimi) {
    const g = GRAFIIKKA[nimi];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, g.tarkkuus));
    taivas.varjot(g.varjot); matkustajat.katsoja(kamera, g.ihmiset); jalankulkijat.katsoja(kamera, g.ihmiset); jalankulkijat.kevenna(nimi === 'kevyt');
    maisema.puut.tarkkuus(g.puut); liikenne.kevenna(nimi === 'kevyt');
    taso = nimi; paina(laadut, b => b.dataset.laatu === nimi);
    maisema.paivita(t.s, t.suunta);
    koko();
  }

  // Ratikan vaihto: uusi lähtee pysäkiltä, jolla oltiin tai joka ohitettiin viimeksi
  let haussa = false;
  async function vaihdaRatikka(nimi) {
    if (haussa || nimi === ratikkanimi) return;
    haussa = true; const napit = [...document.querySelectorAll('[data-ratikka]')]; for (const b of napit) b.disabled = true;
    try {
      const uusi = ladatut[nimi] ?? await lataa(nimi, p => { if (p < 1) hae('ratikkatieto').textContent = hae('eteksti').textContent = `${T('Ladataan ratikkaa')} ${Math.round(p * 100)} %`; });
      const pysakki = d.pysakit.find(p => p.nimi === hae('pysakki').value) ?? t.pysakit[0];
      ratikka.ovet(1, 0); ratikka.ovet(-1, 0); ratikka.nayta(false); ratikka = uusi; ratikka.nayta(true); ratikkanimi = nimi; muisti.kirjoita('ratikka', nimi);
      matkustajat.vaihda(ratikka); ajo.yksisuuntaiseksi(!!ratikka.yksisuuntainen); esittely.lopeta();
      const paate = t.suunta > 0 ? d.pysakit.at(-1) : d.pysakit[0];
      if (t.auto) ajo.automaatti();
      if (pysakki === paate) alusta(-t.suunta, pysakki); else alusta(t.suunta, pysakki);
      renderer.shadowMap.needsUpdate = true;
    } catch (virhe) { console.error(virhe); ilmoita(T('Ratikkaa ei voitu ladata. Yritä uudelleen.')); }
    haussa = false; for (const b of napit) b.disabled = false; esittely.kirjoita();
  }

  const ohjaa = x => { if (tila === 'katselu') lahde(); ajo.ohjaa(x); likainen = true; };
  hae('veto').onclick = () => ohjaa(t.vipu + 1);
  hae('jarru').onclick = () => ohjaa(t.vipu - 1);
  hae('rullaa').onclick = () => ohjaa(0);
  hae('alusta').onclick = () => alusta();
  let ilmoitusaika = 0;
  function ilmoita(teksti, ms = 3500) { hae('ilmoitus').textContent = teksti; clearTimeout(ilmoitusaika); ilmoitusaika = setTimeout(() => { hae('ilmoitus').textContent = ''; }, ms); }
  hae('ovet').onclick = () => {
    if (tila === 'katselu') lahde();
    const vastaus = ajo.ovinappi(); likainen = true;
    if (vastaus === 'vauhti') ilmoita(T('Pysäytä ratikka ensin, sitten ovet aukeavat.'));
    if (vastaus === 'paikka') ilmoita(T('Ovet aukeavat vain pysäkin laiturilla.'));
  };
  hae('vaihde').onclick = () => {
    if (tila === 'katselu') lahde();
    const vastaus = ajo.kaytaVaihdetta(); likainen = true; hae('vaihde').blur();
    const syy = { kaukana: 'Edessä ei ole vaihdetta.', lahella: 'Vaihde on liian lähellä tähän nopeuteen.', vauhti: 'Pysäytä ratikka ensin.', ovet: 'Odota, että ovet sulkeutuvat.' }[vastaus];
    if (syy) ilmoita(T(syy));
    if (vastaus === 'valittu') ilmoita(T('Vaihde käännetty. Ratikka siirtyy viereiselle raiteelle ja voi palata takaisin.'), 5000);
    if (vastaus === 'peruttu') ilmoita(T('Vaihde palautettu. Matka jatkuu suoraan.'));
  };
  const katseet = [...document.querySelectorAll('[data-katse]')], naytaKatse = () => paina(katseet, b => b.dataset.katse === (katse ?? (matchMedia('(pointer: coarse)').matches ? 'kuva' : 'hiiri')));
  for (const b of katseet) b.onclick = () => { katse = b.dataset.katse; muisti.kirjoita('katse', katse); naytaKatse(); };
  naytaKatse();
  const valonapit = [...document.querySelectorAll('[data-valot]')];
  function kytkeValot(paalla) { ajo.valot.paalla = paalla; paina(valonapit, b => (b.dataset.valot === '1') === paalla); likainen = true; }
  for (const b of valonapit) b.onclick = () => { kytkeValot(b.dataset.valot === '1'); muisti.kirjoita('valot', b.dataset.valot); };
  kytkeValot(muisti.lue('valot') !== '0');
  const autonapit = [...document.querySelectorAll('[data-liikenne]')];
  function kytkeLiikenne(paalla) { liikenne.kytke(paalla); jalankulkijat.alusta(); paina(autonapit, b => (b.dataset.liikenne === '1') === paalla); likainen = true; }
  for (const b of autonapit) b.onclick = () => { kytkeLiikenne(b.dataset.liikenne === '1'); muisti.kirjoita('liikenne', b.dataset.liikenne); };
  kytkeLiikenne(muisti.lue('liikenne') !== '0');
  function siirry(pysakki) { // kesken ajon: ajotapa säilyy
    const auto = t.auto, paate = t.suunta > 0 ? d.pysakit.at(-1) : d.pysakit[0];
    if (pysakki === paate) alusta(-t.suunta, pysakki); else alusta(t.suunta, pysakki);   // päätepysäkiltä pääsee vain takaisin päin
    if (auto && !t.auto) ajo.automaatti();
  }
  let katuNyt = '';
  function naytaKatu() { // kyltti ylhäällä keskellä: katu, jolla ratikka kulkee (koe/kadunnimet.py)
    const nimi = d.kadut?.findLast(k => k[0] <= t.s)?.[1] ?? '';
    if (T(nimi) !== katuNyt) { hae('katu').textContent = katuNyt = T(nimi); }
  }
  function naytaPysakki() { // valikko näyttää, millä pysäkillä ollaan tai mikä ohitettiin viimeksi
    const v = hae('pysakki'), nimi = t.pysakit[t.seis > 0 || t.paate ? t.seuraava : Math.max(0, t.seuraava - 1)].nimi;
    if (document.activeElement !== v && v.value !== nimi) v.value = nimi;
  }
  hae('pysakki').onchange = e => { siirry(d.pysakit.find(p => p.nimi === e.target.value)); e.target.blur(); };
  hae('kartta').onclick = e => { const p = kartta.osuma(e); if (p) siirry(p); };
  hae('kaanny').onclick = () => { const auto = t.auto; suunnat.find(b => Number(b.dataset.suunta) !== t.suunta).click(); if (auto && !t.auto) ajo.automaatti(); hae('kaanny').blur(); };
  for (const b of suunnat) b.onclick = () => {
    if (Number(b.dataset.suunta) === t.suunta) return;
    const alkupaa = t.suunta > 0 ? d.pysakit[0] : d.pysakit.at(-1);
    alusta(-t.suunta, t.pysakit[0] === alkupaa || t.paate ? t.pysakit.at(-1) : t.pysakit[0]);
  };
  hae('lahto').onchange = e => { alusta(t.suunta, d.pysakit.find(p => p.nimi === e.target.value)); e.target.blur(); };   // muuten ajonäppäimet menisivät valikolle
  hae('auto').onclick = () => { ajo.automaatti(); likainen = true; };
  let valittu = haku.get('grafiikka') ?? muisti.lue('grafiikka');
  if (!Object.hasOwn(GRAFIIKKA, valittu ?? '')) valittu = null;
  // Hidas kone: kun kuva nykii kaksi mittausta peräkkäin (alle 27 kuvaa/s), siirrytään kevyeen grafiikkaan
  const mittaus = { kesto: 0, kuvia: 0, hitaita: 0 };
  function mittaaNopeus(ero) {
    if (valittu || taso !== 'tarkka' || ero > 1000) return;
    mittaus.kesto += ero;
    if (++mittaus.kuvia < 20 || mittaus.kesto < 3000) return;
    mittaus.hitaita = mittaus.kesto / mittaus.kuvia > 37 ? mittaus.hitaita + 1 : 0;
    mittaus.kesto = mittaus.kuvia = 0;
    if (mittaus.hitaita < 2) return;
    grafiikka('kevyt');
    ilmoita(T('Kuva nyki, joten grafiikka vaihtui kevyeksi. Voit vaihtaa sen takaisin asetuksista.'), 9000);
  }
  for (const b of laadut) b.onclick = () => { valittu = b.dataset.laatu; muisti.kirjoita('grafiikka', valittu); grafiikka(valittu); };
  function kytkeAanet(paalla) {
    aanet.kytke(paalla);
    const x = paalla ? Math.round(aanet.voimakkuus * 100) : 0; hae('voimakkuus').value = x; hae('voimaluku').textContent = x ? `${x} %` : T('Pois');
    muisti.kirjoita('aanet', paalla ? '1' : '0');
  }
  function aanetPois() { aanet.kaynnista(); kytkeAanet(!aanet.paalla); ilmoita(T(aanet.paalla ? 'Äänet päällä' : 'Äänet pois')); }
  hae('voimakkuus').oninput = e => { const x = e.target.value / 100; if (x) { aanet.saada(x); muisti.kirjoita('voima', String(x)); } kytkeAanet(x > 0); };
  hae('voimakkuus').onchange = () => { aanet.kaynnista(); aanet.kello(); };   // näytteeksi soittokello
  // asetukset aukeavat etusivulta ja kesken ajon; ajo seisoo sen ajan
  const asetukset = hae('asetukset');
  for (const b of document.querySelectorAll('.asetuksiin')) b.onclick = () => { b.blur(); asetukset.showModal(); };
  hae('asvalmis').onclick = () => asetukset.close();
  asetukset.onclick = e => { if (e.target === asetukset) asetukset.close(); };   // napautus ikkunan viereen sulkee
  hae('kello').onclick = () => { aanet.kaynnista(); aanet.kello(); elaimet.kello(t.s, t.suunta); };
  elaimet.aaneksi((nimi, voima, paikka) => aanet.elain(nimi, voima, paikka, kamera));
  matkustajat.aaneksi((nimi, voima, paikka) => aanet.huuto(nimi, voima, paikka, kamera, ['ohjaamo', 'matkustamo'].includes(nakyma)));
  hae('vihella').onclick = () => { aanet.kaynnista(); aanet.vihella(); };
  for (const b of kamerat) b.onclick = () => vaihdaKamera(b.dataset.kamera);
  // valikot piiloon: automaattiajossa ja katselussa jää vain Näytä-nappi, itse ajettaessa myös ajonapit (tyyli.css)
  const piilossa = () => document.body.dataset.piilossa === '1';
  function piilota(pois) { if (pois) document.body.dataset.piilossa = '1'; else delete document.body.dataset.piilossa; muisti.kirjoita('piilossa', pois ? '1' : '0'); if (tila === 'katselu') koko(); }
  naytaIlmoitus = ilmoita;
  hae('piilota').onclick = () => { piilota(!piilossa()); hae('piilota').blur(); };
  piilota(muisti.lue('piilossa') === '1');
  const toimet = {
    KeyW: hae('veto').onclick, ArrowUp: hae('veto').onclick,
    KeyS: hae('jarru').onclick, ArrowDown: hae('jarru').onclick,
    KeyX: hae('rullaa').onclick, Space: () => ohjaa(-4), KeyO: hae('ovet').onclick, KeyE: hae('vaihde').onclick, KeyR: hae('alusta').onclick,
    KeyA: hae('auto').onclick, KeyK: hae('kello').onclick, KeyV: hae('vihella').onclick, KeyM: aanetPois, KeyT: seuraavaAika,
    Escape: () => vaihdaTila('valikko'), KeyH: hae('piilota').onclick,
    KeyC: () => vaihdaKamera(kamerat[(kamerat.findIndex(b => b.dataset.kamera === nakyma) + 1) % kamerat.length].dataset.kamera),
  };
  window.addEventListener('keydown', e => {
    if (asetukset.open) return;
    if ((e.target instanceof HTMLSelectElement && !e.code.startsWith('Key')) || e.altKey || e.ctrlKey || e.metaKey || !Object.hasOwn(toimet, e.code) || (valikossa() && !['KeyT', 'KeyM'].includes(e.code))) return;
    if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return;
    e.preventDefault();
    if (!e.repeat || ['KeyW', 'KeyS', 'ArrowUp', 'ArrowDown'].includes(e.code)) toimet[e.code]();
  });
  window.addEventListener('resize', koko);
  grafiikka(valittu ?? (matchMedia('(pointer: coarse)').matches ? 'kevyt' : 'tarkka'));   // puhelin ja tabletti aloittavat kevyellä
  { const x = Number(muisti.lue('voima')); if (x > 0 && x <= 1) aanet.saada(x); }
  kytkeAanet(muisti.lue('aanet') !== '0');
  const aikaAlussa = haku.get('aika') ?? muisti.lue('aika');
  vaihdaAika(Object.hasOwn(AJAT, aikaAlussa ?? '') ? aikaAlussa : 'paiva');
  alusta();
  function kielelle() { // kesken ajonkin: vain tekstit vaihtuvat, ajo jatkuu samasta kohdasta
    hae('reittimatka').textContent = `${desimaali(((d.pysakit.at(-1).m - d.pysakit[0].m) / 1000).toFixed(1).replace('.', ','))} km`;
    for (const b of ajat) b.textContent = T(AJAT[b.dataset.aika].nimi);
    hae('aika').textContent = T(AJAT[aikaNyt].nimi); hae('ilmoitus').textContent = '';
    hae('pysakki').lastElementChild.textContent = T('{0} (pääte)', hae('pysakki').lastElementChild.value);
    if (!aanet.paalla) hae('voimaluku').textContent = T('Pois');
    nimeaAloitus(); likainen = true;
  }
  kunVaihtuu(kielelle); kielelle();
  const nopeutus = Number(haku.get('nopea'));
  const kerroin = nopeutus === 1 ? 16 : nopeutus > 1 ? Math.min(nopeutus, 96) : 1;
  hae('aloita').onclick = () => lahde(kesken ? null : false);
  hae('aloitaauto').onclick = () => lahde(true);
  hae('katsele').onclick = () => { if (!alkukuvaaOhjataan) kameranPaikasta(); pyorii = false; vaihdaTila('katselu'); };
  hae('bvalikko').onclick = () => vaihdaTila('valikko');
  if (haku.get('auto') === '1') lahde(true); else vaihdaTila('valikko');
  // selain sallii äänet vasta napsautuksen tai näppäimen jälkeen; nopeutettu ajo on äänetön
  if (kerroin === 1) for (const tapahtuma of ['pointerup', 'keydown']) window.addEventListener(tapahtuma, () => { if (aanet.tila !== 'running') aanet.kaynnista(); });
  let aanetToimii = true;
  let aika = performance.now(), jaannos = 0, viimeRuutu = t.s, vakiLiikkuu = true;
  document.addEventListener('visibilitychange', () => { aika = performance.now(); jaannos = 0; aanet.tauko(document.hidden); });
  if (haku.has('koe')) { // testien kahva
    window.koe = { jalankulkijat, esittely, vaihdaRatikka, opastimet, liikenne, vaihdaAika, vaihdaTila, VALO, THREE, ajo, get ratikka() { return ratikka; }, kamera, scene, renderer, rata, maisema, taivas, d, ohjain, matkustajat, elaimet, aanet, asento, leikkaus, vaihdaKamera, grafiikka, askel(s) { for (let i = 0; i < s * 50; i++) ajo.askel(.02); maisema.paivita(t.s, t.suunta); }, siirra(m) { t.s = m; t.seis = 0; t.haara = null; ajo.valot.alusta(); t.seuraava = Math.max(1, t.pysakit.findIndex(p => (p.m - m) * t.suunta > 0)); matkustajat.alusta(); maisema.paivita(m, t.suunta); } };
  }
  requestAnimationFrame(function ruutu(nyt) {
    requestAnimationFrame(ruutu);   // heti alussa: yksittäinen virhe ei pysäytä peliä
    const rakennettiin = maisema.rakenteet.tyo(), dt = valikossa() || asetukset.open ? 0 : Math.min(Math.max(0, nyt - aika) / 1000, .08) * kerroin;
    if (valikossa() && pyorii) { ohjain.kierto = keskikulma + .28 * keskikulma / .62 * Math.sin(nyt / 9000); likainen = true; }
    if (tila === 'katselu' && esittely.askel(Math.min(.08, Math.max(0, nyt - aika) / 1000))) likainen = true;
    if (likainen || rakennettiin || vakiLiikkuu || t.nopeus > 0 || t.vipu > 0 || t.auto || t.seis > 0 || ajo.valot.seuraava()?.matka < 210) {
      jaannos += dt;
      while (jaannos >= .02) {
        if (tarkastelu()) ajo.valot.askel(.02, t.s); else ajo.askel(.02);
        jaannos -= .02;
      }
      if (Math.abs(t.s - viimeRuutu) > 12) {
        maisema.paivita(t.s, t.suunta);
        viimeRuutu = t.s;
      }
      likainen = false;
      asento(); opastimet.paivita();
      if (ajo.valot.ohi > ohiajoja) ilmoita(T('Ajoit seis-opastimen ohi.'), 5000);
      ohiajoja = ajo.valot.ohi;
      { const a = matkustajat.askel(dt), b = elaimet.askel(dt, t.s, rata.kohta(t.s), t.nopeus, t.suunta), j = jalankulkijat.askel(dt), c = liikenne.askel(dt, kamera); vakiLiikkuu = (a || b || c || j) && !valikossa(); }
      taivas.paivita(nyt / 1000, asema, kamera);
      maisema.aika(nyt / 1000);
      window.koe?.ennen?.();
      linkkitorni.paivita(kamera, canvas.height); piiput.paivita(kamera, canvas.height); sorsat.paivita(dt, kamera);
      mittarit(ajo);
      kartta.piirra(t.s); naytaPysakki(); naytaKatu();
      renderer.render(scene, kamera);
    }
    if (!valikossa()) {
      mittaaNopeus(nyt - aika);
      if (aanetToimii) try { aanet.paivita({ kamera, nakyma, pisteet: leikkaus.value, dt, autot: liikenne.aani(kamera) }); } catch (virhe) { // äänivika ei saa pysäyttää ajoa
        console.error(virhe);
        aanetToimii = false;
      }
    }
    aika = nyt;
    if (!hae('lataus').hidden && !hae('lataus').classList.contains('pois')) { // ensimmäinen kuva on valmis
      hae('lataus').classList.add('pois'); setTimeout(() => { hae('lataus').hidden = true; }, 700);
    }
  });
}

setTimeout(() => { if (!document.body.dataset.tila) hae('lpaivita').hidden = false; }, 20000);

kaynnista().catch(virhe => {
  console.error(virhe);
  hae('lteksti').textContent = T('Peliä ei voitu avata. {0}', virhe.message); hae('lpaivita').hidden = false;
});
