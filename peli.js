import * as THREE from 'three';
import { RAIDEVALI, teeAjo, teeRata } from './ajo.js';
import { teeAanet } from './aanet.js';
import { leikkaus } from './aineet.js';
import { teeHiiri } from './hiiri.js';
import { VENEET } from './kohteet.js';
import { teeMaisema } from './maisema.js';
import { teeMatkustajat } from './matkustajat.js';
import { lataaRatikka } from './ratikka/ratikka.js';
import { teeTaivas } from './taivas.js';

const hae = id => document.getElementById(id);
const napit = [...document.querySelectorAll('button')];
const kamerat = [...document.querySelectorAll('[data-kamera]')];
// Kevyt grafiikka hitaalle koneelle: ei varjoja eikä lähipuiden 3D-malleja, pienempi tarkkuus
const GRAFIIKKA = { tarkka: { tarkkuus: 1.5, varjot: 4096, puut: true }, kevyt: { tarkkuus: 1, varjot: 0, puut: false } };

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
  k.strokeStyle = '#6f9290';
  k.lineWidth = 4;
  k.lineJoin = 'round';
  k.beginPath();
  for (let s = 0; s <= rata.pituus; s += 7) k.lineTo(...kuva(s));
  k.stroke();
  k.fillStyle = '#e0eaeb';
  for (const { m } of d.pysakit) {
    k.beginPath();
    k.arc(...kuva(m), 4, 0, 2 * Math.PI);
    k.fill();
  }
  return s => {
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(pohja, 0, 0);
    ctx.fillStyle = '#ffda7c';
    ctx.beginPath();
    ctx.arc(...kuva(s), 8, 0, 2 * Math.PI);
    ctx.fill();
  };
}

function mittarit(ajo) {
  const { t } = ajo;
  const kmh = Math.round(t.nopeus * 3.6), r = ajo.raja();
  const seuraava = ajo.kohde();
  hae('nopeus').textContent = kmh;
  hae('nopeus').parentElement.dataset.yli = String(kmh > r);
  hae('raja').textContent = r;
  hae('kohde').textContent = seuraava.nimi;
  hae('matka').textContent = t.paate ? 'Päätepysäkki' : t.seis > 0 ? `Pysäkillä · ${t.seuraava + 1}/${t.pysakit.length}` : `${Math.max(0, Math.round(ajo.jaljella()))} m · ${t.seuraava + 1}/${t.pysakit.length}`;
  hae('auto').setAttribute('aria-pressed', String(t.auto));
  let tila = t.auto ? 'Automaattiajo käynnissä. Ota ohjat: Veto tai Jarru.' : t.vipu > 0 ? `Veto ${t.vipu}/4` : t.vipu < 0 ? `Jarru ${-t.vipu}/4` : 'Rullaus';
  if (!t.auto && !t.vipu && !t.nopeus) tila = 'Lähde liikkeelle: Veto tai W.';
  if (t.seis > 0) {
    const sulkeutuu = ajo.ovi() < 1 && t.seis < 2;
    tila = sulkeutuu ? 'Ovet sulkeutuvat' : t.pidossa ? 'Ovet auki · matkustajia vielä ovella' : t.kiire ? 'Ovet auki · lähtö, kun matkustajat ovat kyydissä' : `Ovet auki · lähtö ${Math.ceil(t.seis)} s`;
    if (!t.auto && !t.kiire && !sulkeutuu && t.seis > 3) tila += ' · Veto (W) sulkee ovet';
  }
  if (t.paate) {
    const ohitettu = t.tulokset.find(p => p.virhe === null);
    tila = ohitettu ? `Ajo päättyi. ${ohitettu.nimi} jäi väliin.` : `Perillä · ${t.tulokset.length} onnistunutta pysähdystä.`;
  }
  if (hae('tila').textContent !== tila) hae('tila').textContent = tila;
}

async function kaynnista() {
  const haku = new URLSearchParams(location.search);
  const pyynto = await fetch('./reitti.json');
  if (!pyynto.ok) throw new Error(`Reittiaineisto (${pyynto.status})`);
  const d = await pyynto.json();
  const canvas = hae('maailma');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), taivas = teeTaivas(renderer, scene);
  const kamera = new THREE.PerspectiveCamera(58, 1, .16, 1300);
  const rata = teeRata(d.pisteet, d.langat), ajo = teeAjo(d);
  const { t } = ajo;
  const suunta = haku.get('suunta') === '-1' ? -1 : 1;
  const lahto = d.pysakit.find(p => p.nimi === haku.get('lahto'));
  ajo.alusta(suunta, lahto);
  hae('reittimatka').textContent = `${((d.pysakit.at(-1).m - d.pysakit[0].m) / 1000).toFixed(1).replace('.', ',')} km`;
  const kartta = teeKartta(d, rata);
  let likainen = true;
  const [ratikka, maisema] = await Promise.all([
    lataaRatikka(scene, renderer, { varjo: false, edistyy: p => {
      hae('tila').textContent = `Ladataan ratikkaa… ${Math.round(p * 100)} %`;
    } }),
    teeMaisema(renderer, scene, d, rata, t.s, t.suunta, () => { likainen = true; }),
  ]);
  let nakyma = document.body.dataset.nakyma = 'ohjaamo';
  const matkustajat = teeMatkustajat(scene, d, rata, ratikka, ajo, haku.has('koe') ? 7 : Date.now() % 1e6);
  matkustajat.nakyma(nakyma);
  ajo.pidossa(matkustajat.pida);
  const satama = rata.kohta(0), aanet = teeAanet({
    rata, d, ajo, ratikka, matkustajat, puita: maisema.puut.maara, vedet: [...VENEET.map(([x, y]) => [x, -y, 80]), [satama[0], satama[2], 260]],
    paikat: { tori: rata.kohta(d.pysakit.find(p => p.nimi === 'Kauppatori').m) },
  });
  const asema = new THREE.Vector3(), maali = new THREE.Vector3(), YLOS = new THREE.Vector3(0, 1, 0);
  const ohjain = teeHiiri(canvas, {
    nakyma: () => nakyma, muuttui: () => { likainen = true; },
    vapaaksi() { // ulkonäkymästä jatketaan samasta paikasta
      if (nakyma === 'vapaa') return;
      maali.copy(asema).setY(asema.y + 1.8).sub(kamera.position).negate();
      ohjain.matka = Math.max(5, maali.length()); ohjain.nousu = Math.asin(maali.y / ohjain.matka); ohjain.kierto = Math.atan2(maali.x, maali.z) - kulku();
      vaihdaKamera('vapaa');
    },
  });
  let menosuunta = null;
  const kulku = () => { const [x, z] = rata.suunta(t.s); return Math.atan2(x * t.suunta, z * t.suunta); };

  function asento() {
    const raide = RAIDEVALI / 2 * t.suunta;
    ratikka.sijoita(rata.kohta, t.s, t.suunta, raide, (t.s - t.pysakit[0].m) * t.suunta);
    ratikka.virroitin(rata.lanka(t.s));
    asema.fromArray(rata.kohta(t.s, raide));
    ratikka.ovet(1, ajo.ovi());
    // seuraavan pysäkin näytöt, linjakilvet ja ohjaamon ruudut
    ratikka.naytto({
      linja: '1', maaranpaa: t.pysakit.at(-1).nimi, pysakit: t.pysakit.slice(t.seuraava).map(p => p.nimi),
      tila: t.paate ? 'paate' : t.seis > 0 ? 'pysakilla' : 'ajossa', pysahtyy: ajo.jaljella() < 220,
      matka: ajo.jaljella(), nopeus: t.nopeus * 3.6, raja: ajo.raja(),
    });
    ratikka.valot({ jarru: t.vipu < 0 || t.nopeus < .05 });
    if (ratikka.kamera(nakyma, kamera)) { // katse kääntyy hiirellä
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
        const a = menosuunta + ohjain.kierto, c = Math.cos(ohjain.nousu) * ohjain.matka;
        maali.copy(asema).setY(asema.y + 1.8);
        kamera.position.set(maali.x + Math.sin(a) * c, maali.y + Math.sin(ohjain.nousu) * ohjain.matka, maali.z + Math.cos(a) * c);
        kamera.position.y = Math.max(kamera.position.y, (maisema.korkeus(kamera.position.x, -kamera.position.z) ?? asema.y) + .7);
      } else {
        kamera.position.fromArray(rata.kohta(t.s - t.suunta * 28, raide - t.suunta * 12));
        kamera.position.y = asema.y + 44;
        maali.fromArray(rata.kohta(t.s + t.suunta * 16));
      }
      kamera.lookAt(maali);
    }
    maisema.rakenteet.kamera(kamera);
    [[ratikka.osat.etu, 5.8], [ratikka.osat.etu, -6.7], [ratikka.osat.taka, 5.8]].forEach(([v, x], i) => { // keula, nivel, perä
      v.kaanto.localToWorld(maali.set(x, 1.8, 0)); leikkaus.value[i].set(maali.x, maali.y, maali.z, nakyma === 'vapaa' ? 1 : 0);
    });
  }

  function koko() {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    kamera.aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    kamera.updateProjectionMatrix();
    likainen = true;
  }
  function vaihdaKamera(nimi) {
    nakyma = document.body.dataset.nakyma = nimi;
    Object.assign(ohjain, { katse: 0, kallistus: 0, tarkennus: 1 }); menosuunta = null;
    matkustajat.nakyma(nimi); matkustajat.piirra();
    for (const b of kamerat) b.setAttribute('aria-pressed', String(b.dataset.kamera === nakyma));
    likainen = true;
  }
  function alusta(dir = t.suunta, pysakki = t.pysakit[0]) {
    ajo.alusta(dir, pysakki);
    const jarjestys = dir > 0 ? d.pysakit : [...d.pysakit].reverse();
    const valikko = hae('lahto');
    valikko.replaceChildren(...jarjestys.slice(0, -1).map(p => new Option(p.nimi, p.nimi)));
    valikko.value = t.pysakit[0].nimi;
    maisema.paivita(t.s, t.suunta);
    asento();
    matkustajat.alusta(); matkustajat.piirra();
    likainen = true;
  }

  function grafiikka(nimi) {
    const g = GRAFIIKKA[nimi];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, g.tarkkuus));
    taivas.varjot(g.varjot);
    maisema.puut.tarkkuus(g.puut);
    hae('grafiikka').textContent = g.varjot ? 'Grafiikka: tarkka' : 'Grafiikka: kevyt';
    hae('grafiikka').dataset.taso = nimi;
    maisema.paivita(t.s, t.suunta);
    koko();
  }

  const ohjaa = x => { ajo.ohjaa(x); likainen = true; };
  hae('veto').onclick = () => ohjaa(t.vipu + 1);
  hae('jarru').onclick = () => ohjaa(t.vipu - 1);
  hae('rullaa').onclick = () => ohjaa(0);
  hae('alusta').onclick = () => alusta();
  hae('suunta').onclick = () => {
    const alkupaa = t.suunta > 0 ? d.pysakit[0] : d.pysakit.at(-1);
    const pysakki = t.pysakit[0] === alkupaa || t.paate ? t.pysakit.at(-1) : t.pysakit[0];
    alusta(-t.suunta, pysakki);
  };
  hae('lahto').onchange = e => { alusta(t.suunta, d.pysakit.find(p => p.nimi === e.target.value)); e.target.blur(); };   // muuten ajonäppäimet menisivät valikolle
  hae('auto').onclick = () => { ajo.automaatti(); likainen = true; };
  let valittu = haku.get('grafiikka');
  try { valittu ??= localStorage.getItem('grafiikka'); } catch { /* ei tallennusta */ }
  if (!Object.hasOwn(GRAFIIKKA, valittu ?? '')) valittu = null;
  // Hidas kone: kun kuva nykii kaksi mittausta peräkkäin (alle 27 kuvaa/s), siirrytään kevyeen grafiikkaan
  const mittaus = { kesto: 0, kuvia: 0, hitaita: 0 };
  function mittaaNopeus(ero) {
    if (valittu || hae('grafiikka').dataset.taso !== 'tarkka' || ero > 1000) return;
    mittaus.kesto += ero;
    if (++mittaus.kuvia < 20 || mittaus.kesto < 3000) return;
    mittaus.hitaita = mittaus.kesto / mittaus.kuvia > 37 ? mittaus.hitaita + 1 : 0;
    mittaus.kesto = mittaus.kuvia = 0;
    if (mittaus.hitaita < 2) return;
    grafiikka('kevyt');
    hae('ilmoitus').textContent = 'Kuva nyki, joten grafiikka vaihtui kevyeksi. Voit vaihtaa sen takaisin yläreunasta.';
    setTimeout(() => { hae('ilmoitus').textContent = ''; }, 9000);
  }
  hae('grafiikka').onclick = () => {
    const uusi = hae('grafiikka').dataset.taso === 'tarkka' ? 'kevyt' : 'tarkka';
    try { localStorage.setItem('grafiikka', uusi); } catch { /* yksityinen selaus: valinta ei säily */ }
    valittu = uusi;
    grafiikka(uusi);
  };
  function kytkeAanet(paalla) {
    aanet.kytke(paalla);
    hae('aanet').textContent = paalla ? 'Äänet: päällä' : 'Äänet: pois';
    try { localStorage.setItem('aanet', paalla ? '1' : '0'); } catch { /* yksityinen selaus: valinta ei säily */ }
  }
  hae('aanet').onclick = () => { aanet.kaynnista(); kytkeAanet(!aanet.paalla); };
  hae('kello').onclick = () => { aanet.kaynnista(); aanet.kello(); };
  for (const b of kamerat) b.onclick = () => vaihdaKamera(b.dataset.kamera);
  const toimet = {
    KeyW: hae('veto').onclick, ArrowUp: hae('veto').onclick,
    KeyS: hae('jarru').onclick, ArrowDown: hae('jarru').onclick,
    KeyX: hae('rullaa').onclick, Space: () => ohjaa(-4), KeyR: hae('alusta').onclick,
    KeyA: hae('auto').onclick, KeyK: hae('kello').onclick, KeyM: hae('aanet').onclick,
    KeyC: () => vaihdaKamera(kamerat[(kamerat.findIndex(b => b.dataset.kamera === nakyma) + 1) % kamerat.length].dataset.kamera),
  };
  window.addEventListener('keydown', e => {
    if ((e.target instanceof HTMLSelectElement && !e.code.startsWith('Key')) || e.altKey || e.ctrlKey || e.metaKey || !Object.hasOwn(toimet, e.code)) return;
    if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return;
    e.preventDefault();
    if (!e.repeat || ['KeyW', 'KeyS', 'ArrowUp', 'ArrowDown'].includes(e.code)) toimet[e.code]();
  });
  window.addEventListener('resize', koko);
  grafiikka(valittu ?? (matchMedia('(pointer: coarse)').matches ? 'kevyt' : 'tarkka'));   // puhelin ja tabletti aloittavat kevyellä
  let aanetPaalla = true;
  try { aanetPaalla = localStorage.getItem('aanet') !== '0'; } catch { /* ei tallennusta */ }
  kytkeAanet(aanetPaalla);
  alusta();
  for (const b of napit) b.disabled = false;
  hae('lahto').disabled = false;
  const nopeutus = Number(haku.get('nopea'));
  const kerroin = nopeutus === 1 ? 16 : nopeutus > 1 ? Math.min(nopeutus, 96) : 1;
  const aloitus = hae('aloitus');
  hae('aloita').focus({ preventScroll: true });
  hae('aloitaauto').onclick = () => { if (!t.auto) ajo.automaatti(); };
  if (haku.get('auto') === '1') { hae('aloitaauto').click(); aloitus.close(); }
  // selain sallii äänet vasta napsautuksen tai näppäimen jälkeen; nopeutettu ajo on äänetön
  if (kerroin === 1) for (const tapahtuma of ['pointerup', 'keydown']) window.addEventListener(tapahtuma, () => { if (aanet.tila !== 'running') aanet.kaynnista(); });
  let aanetToimii = true;
  let aika = performance.now(), jaannos = 0, viimeRuutu = t.s, vakiLiikkuu = true;
  document.addEventListener('visibilitychange', () => { aika = performance.now(); jaannos = 0; aanet.tauko(document.hidden); });
  if (haku.has('koe')) { // testien kahva
    window.koe = { THREE, ajo, ratikka, kamera, scene, renderer, rata, maisema, taivas, d, ohjain, matkustajat, aanet, asento, leikkaus, vaihdaKamera, grafiikka, askel(s) { for (let i = 0; i < s * 50; i++) ajo.askel(.02); maisema.paivita(t.s, t.suunta); }, siirra(m) { t.s = m; t.seis = 0; t.seuraava = Math.max(1, t.pysakit.findIndex(p => (p.m - m) * t.suunta > 0)); matkustajat.alusta(); maisema.paivita(m, t.suunta); } };
  }
  requestAnimationFrame(function ruutu(nyt) {
    requestAnimationFrame(ruutu);   // heti alussa: yksittäinen virhe ei pysäytä peliä
    const rakennettiin = maisema.rakenteet.tyo(), dt = aloitus.open ? 0 : Math.min(Math.max(0, nyt - aika) / 1000, .08) * kerroin;
    if (likainen || rakennettiin || vakiLiikkuu || t.nopeus > 0 || t.vipu > 0 || t.auto || t.seis > 0) {
      jaannos += dt;
      while (jaannos >= .02) {
        ajo.askel(.02);
        jaannos -= .02;
      }
      if (Math.abs(t.s - viimeRuutu) > 12) {
        maisema.paivita(t.s, t.suunta);
        viimeRuutu = t.s;
      }
      likainen = false;
      asento();
      vakiLiikkuu = matkustajat.askel(dt) && !aloitus.open;
      taivas.paivita(nyt / 1000, asema, kamera);
      maisema.aika(nyt / 1000);
      window.koe?.ennen?.();
      mittarit(ajo);
      kartta(t.s);
      renderer.render(scene, kamera);
    }
    if (!aloitus.open) {
      mittaaNopeus(nyt - aika);
      if (aanetToimii) try { aanet.paivita({ kamera, nakyma, pisteet: leikkaus.value, dt }); } catch (virhe) { // äänivika ei saa pysäyttää ajoa
        console.error(virhe);
        aanetToimii = false;
      }
    }
    aika = nyt;
  });
}

kaynnista().catch(virhe => {
  console.error(virhe);
  hae('tila').textContent = `Koeajoa ei voitu avata. ${virhe.message}`;
});
