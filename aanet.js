// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Pelin äänet: ratikka, ovet, matkustajat ja kaupunki. Ainekset lasketaan tiedostossa aanilahteet.js.
import * as THREE from 'three';
import { VAIHTEET, VALIVAIHTEET } from './ajo.js';
import { LINTUSAKEET, teeAinekset } from './aanilahteet.js';
import { VALO } from './valot.js';

const rajaa = (v, a, b) => Math.max(a, Math.min(b, v));
const liuku = (a, b, v) => { const t = rajaa((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const HAMMAS = 32;              // Hz jokaista m/s kohti: 40 km/h -> noin 355 Hz (mitattu Urbos 3 ja Škoda 15T)
const AKSELIVALI = .9;          // akselin etäisyys telin keskeltä
const TUOMIOKIRKKO = [669, 58, -226];
const HILJAISUUS = [[0, .55], [2600, .8], [3400, 1], [5200, .85], [6200, .7], [7200, .45], [9400, .5], [9800, .6], [11800, .35]];   // kaupungin humina matkan mukaan
const taulukko = (l, x) => { let i = 0; while (i < l.length - 2 && l[i + 1][0] < x) i++; const [[a, u], [b, v]] = [l[i], l[i + 1]]; return u + (v - u) * rajaa((x - a) / (b - a), 0, 1); };

export function teeAanet({ rata, d, ajo, ratikka, matkustajat, puita, vedet, paikat }) {
  const { t } = ajo, ainekset = teeAinekset();
  const saumat = [...d.sillat.flatMap(([a, b]) => [[a, 1], [b, 1]]), ...d.pysakit.flatMap(p => [[p.m - 27, .45], [p.m + 27, .45]]), ...[...Object.values(VAIHTEET), ...VALIVAIHTEET.map(h => [h.a, h.b])].flatMap(([a, b]) => [[a + 1, .6], [a + 15, .85], [b - 15, .85], [b - 1, .6]])];   // sillat, pysäkit ja vaihteet
  const akselit = ratikka.mitat.telit.flatMap(x => [x - AKSELIVALI, x + AKSELIVALI]);
  let c = null, A = null, N = null, paalla = true, voima = .6, koe = false, edel = null, kiihtyvyys = 0, laskuri = 0, puut = 0, vesi = 0, vaki = { ulkona: 0, sisalla: 0, ovella: 0 };
  let kuulutettu = null, painettu = null, lintu = 2, lokki = 5, lyonti = 4, lyonteja = 3, edellinen = '', askelia = 0, puhuja = null, viheltaa = null, vihellyksia = 0;
  const V = new THREE.Vector3(), O = new THREE.Vector3(), P = new THREE.Vector3();

  const kohti = (q, v, h = .07) => q.setTargetAtTime(v, c.currentTime, h);
  const liita = (solmu, ...kohteet) => { for (const k of kohteet) solmu.connect(k); return solmu; };
  const vahvistin = (g, ...k) => { const q = c.createGain(); q.gain.value = g; return liita(q, ...k); };
  const suodin = (laji, f, Q, ...k) => { const b = c.createBiquadFilter(); b.type = laji; b.frequency.value = f; b.Q.value = Q; return liita(b, ...k); };
  const silmukka = (nimi, ...k) => { const s = c.createBufferSource(); s.buffer = A[nimi]; s.loop = true; liita(s, ...k); s.start(0, Math.random() * A[nimi].duration); return s; };
  const aalto = l => c.createPeriodicWave(new Float32Array(l.length), new Float32Array(l));

  function rakenna() {
    const n = {}, sr = c.sampleRate, puristin = c.createDynamicsCompressor(); puristin.threshold.value = -16; puristin.ratio.value = 4; n.voima = vahvistin(voima * voima, c.destination); puristin.connect(n.voima);   // pelaajan säätö vasta puristimen jälkeen, jotta se vaikuttaa koko matkalla
    n.paa = vahvistin(0, puristin);
    n.sisa = vahvistin(0, n.paa);                                        // kuuluu vain ratikan sisällä
    n.ulkosuodin = suodin('lowpass', 18000, .3, n.ulkotaso = vahvistin(1, n.paa));   // seinät vaimentavat ulkoäänet
    n.ulko = vahvistin(1, n.ulkosuodin); n.lasi = suodin('lowpass', 2200, .4, n.sisa);
    // katujen kaiku; alikulussa voimakkaampi
    const L = sr * 1.3 | 0, k = new AudioBuffer({ length: L, sampleRate: sr, numberOfChannels: 2 });
    for (let m = 0; m < 2; m++) { const y = new Float32Array(L); for (let i = 0; i < L; i++) { const s = i / sr; y[i] = (Math.random() * 2 - 1) * Math.exp(-s * 5.2) * Math.min(1, s / .02) * .03; } k.copyToChannel(y, m); }
    const kaikulaite = c.createConvolver(); kaikulaite.normalize = false; kaikulaite.buffer = k; kaikulaite.connect(n.paa); n.kaiku = vahvistin(.25, kaikulaite);
    n.suunta = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); liita(n.suunta, n.ulko, n.kaiku);
    n.ilma = suodin('lowpass', 16000, .3, n.suunta); n.ratikka = vahvistin(0, n.ilma);   // ratikka ulkoa kuultuna
    const kaksi = nimi => { const q = { u: vahvistin(0, n.ratikka), s: vahvistin(0, n.sisa) }; q.lahde = silmukka(nimi, q.u, q.s); return q; };
    n.kulku = { u: vahvistin(0, n.ratikka), s: vahvistin(0, n.sisa) }; n.kulku.a = silmukka('kulku', n.kulku.u); n.kulku.b = silmukka('sisakulku', n.kulku.s);
    n.puhallin = kaksi('puhallin'); n.silta = kaksi('silta'); n.kirskunta = kaksi('kirskunta'); n.hankaus = kaksi('hankaus');
    // vetomoottorit: hammaspyörien sävel vauhdin mukaan, vieressä hieman eri vireiset telit; taajuusmuuttaja kuuluu lähdössä
    n.moottori = { u: vahvistin(0, n.ratikka), s: vahvistin(0, suodin('lowpass', 1500, .5, n.sisa)) }; n.savel = [];
    [[1, .5, [0, 1, .34, .3, .1, .08]], [1.011, .42, [0, 1, .3, .22, .1]], [1.125, .2, [0, 1, .15]], [.5, .16, [0, 1, .4, .2]]].forEach(([m, g, h]) => { const o = c.createOscillator(); o.setPeriodicWave(aalto(h)); liita(o, vahvistin(g, n.moottori.u, n.moottori.s)); o.start(); n.savel.push([o, m]); });
    n.muuttaja = vahvistin(0, n.moottori.u, n.moottori.s); n.kantoaalto = [-1, 1].map(m => { const o = c.createOscillator(); o.type = 'triangle'; liita(o, n.muuttaja); o.start(); return [o, m]; });
    n.hurina = { u: vahvistin(0, n.ratikka), s: vahvistin(0, n.sisa) }; for (const [f, g] of [[100, .5], [290, .55], [580, .14]]) { const o = c.createOscillator(); o.frequency.value = f; liita(o, vahvistin(g, n.hurina.u, n.hurina.s)); o.start(); }
    // ympäristö
    n.kaupunki = vahvistin(0, n.ulko); silmukka('kaupunki', n.kaupunki); n.lehdet = vahvistin(0, n.ulko); silmukka('lehdet', n.lehdet); n.vesi = vahvistin(0, n.ulko); silmukka('vesi', n.vesi);
    n.autot = vahvistin(0, n.autosuunta = c.createStereoPanner ? c.createStereoPanner() : c.createGain()); liita(n.autosuunta, n.ulko); silmukka('auto', n.autot);
    n.sorinaU = vahvistin(0, n.ulko); silmukka('sorina', n.sorinaU); n.sorinaS = vahvistin(0, n.sisa); silmukka('sorina', n.sorinaS);
    N = n;   // vasta kun kaikki on valmista
  }
  function soita(nimi, voima, kohteet, { viive = 0, nopeus = 1, pan = null } = {}) {
    if (voima < .002) return;
    const s = c.createBufferSource(), g = vahvistin(voima); s.buffer = A[nimi]; s.playbackRate.value = nopeus;
    let p = g; if (pan !== null && c.createStereoPanner) { p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); }
    liita(p, ...kohteet); s.connect(g); s.start(c.currentTime + viive); s.onended = () => p.disconnect();
  }
  const molemmat = (nimi, u, s, o) => { soita(nimi, u, [N.ratikka], o); soita(nimi, s, [N.sisa], o); };

  // kuulutus puhutaan vain, jos laitteessa on oma suomenkielinen ääni; tekstiä ei lähetetä verkkoon
  function puhu(teksti) {
    const l = globalThis.speechSynthesis?.getVoices().filter(v => v.lang.toLowerCase().startsWith('fi') && v.localService) ?? []; if (!l.length) return;
    const u = new SpeechSynthesisUtterance(teksti); u.voice = l[0]; u.lang = 'fi-FI'; u.rate = .95; u.volume = Math.min(1, voima * 1.2); clearTimeout(puhuja);
    puhuja = setTimeout(() => speechSynthesis.speak(u), 1500);
  }
  const vaiti = () => { clearTimeout(puhuja); globalThis.speechSynthesis?.cancel(); };

  // hitaammin vaihtuvat asiat: puut, vesi ja väki kuuntelijan ympärillä
  function kuuntele(kamera, sisalla) {
    puut = rajaa(puita(kamera.position.x, kamera.position.z, 60) / 26, 0, 1);
    vesi = vedet.reduce((v, [x, z, r]) => Math.max(v, liuku(r, r * .25, Math.hypot(kamera.position.x - x, kamera.position.z - z))), 0);
    const v = { ulkona: 0, sisalla: 0, ovella: 0 };
    for (const h of matkustajat.hahmot) {
      if (h.tila === 'kuski') continue;
      if (h.tila === 'ovella') v.ovella++;
      if (h.v !== null) v.sisalla++; else if (!sisalla) v.ulkona += 1 / (1 + (Math.hypot(h.x - kamera.position.x, h.y - kamera.position.y, h.z - kamera.position.z) / 7) ** 2);
      else v.ulkona += .12;
    }
    vaki = v;
  }

  function tapahtumat(kamera, sisalla, etu, dt) {
    const e = edel, ovi = ajo.ovi(), v = t.nopeus, ds = t.s - e.s, kuulijaX = sisalla ? (etu ? 12 : 4) : null;
    // kiskonsaumat: jokainen akseli kolahtaa omalla hetkellään
    if (Math.abs(ds) > 1e-4 && Math.abs(ds) < 4) for (const a of akselit) {
      const p = t.s + t.suunta * a, q = p - ds;
      for (const [m, k] of saumat) if ((p - m) * (q - m) <= 0 && p !== q) molemmat('kolahdus', k * rajaa(.16 + v * .075, 0, .95), k * rajaa(.12 + v * .06, 0, .75) / (1 + (kuulijaX === null ? 9 : Math.abs(kuulijaX - a)) / 6), { nopeus: .92 + Math.random() * .16 });
    }
    if (ovi > 0 && e.ovi === 0) { molemmat('merkkiaani', .16, .13); molemmat('ovimoottori', .5, .34, { viive: .08 }); }
    if (ovi < 1 && e.ovi === 1) molemmat('ovimoottori', .55, .4, { nopeus: 1.04 });
    if (!t.paate && t.seis > 0 && t.seis < 3 && !(e.seis > 0 && e.seis < 3) && !t.pidossa) molemmat('varoitus', .1, .07);
    if (v < .05 && e.v >= .05) molemmat('jarrulukko', .3, .26);
    if (v > 0 && e.v === 0) molemmat('jarrulukko', .22, .2, { nopeus: 1.18 });
    // seuraavan pysäkin kuulutus, kun ratikka on päässyt liikkeelle, ja pysähtymisnappi ennen pysäkkiä
    const seuraava = t.pysakit[t.seuraava];
    if (!t.paate && t.seis === 0 && v > 3 && kuulutettu !== seuraava) {
      kuulutettu = seuraava; soita('kuulutus', etu ? .1 : .2, [N.sisa]);
      if (sisalla) puhu(`Seuraava pysäkki: ${seuraava.nimi}.${t.seuraava === t.pysakit.length - 1 ? ' Päätepysäkki.' : ''}`);
    }
    if (t.seis === 0 && !t.paate && vaki.ovella && painettu !== seuraava && ajo.jaljella() < 90) { painettu = seuraava; soita('stopnappi', etu ? .1 : .16, [N.sisa]); }
    // askeleet lähellä kuuntelijaa
    askelia = Math.min(3, askelia + dt * 14);
    for (const h of matkustajat.hahmot) {
      const n = Math.floor(h.askel / Math.PI), uusi = n !== h.askelia; h.askelia = n;
      if (!uusi || h.kay < .5 || askelia < 1 || (h.v !== null) !== sisalla) continue;
      if (sisalla) { askelia--; soita('askel', etu ? .02 : .05, [N.sisa], { nopeus: .7 + Math.random() * .3 }); continue; }
      const m = V.set(h.x, h.y, h.z).distanceTo(kamera.position); if (m > 24) continue;
      askelia--; soita('askel', .3 / (1 + (m / 4) ** 2), [N.ulko], { nopeus: .85 + Math.random() * .4, pan: rajaa(V.applyMatrix4(kamera.matrixWorldInverse).x / (m + 1), -1, 1) * .8 });
    }
    // linnut, lokit ja tuomiokirkon kello
    const pan = () => Math.random() * 1.6 - .8;
    if ((lintu -= dt * (.15 + puut)) < 0) { lintu = 3.5 + Math.random() * 8; const l = LINTUSAKEET.filter(q => q !== edellinen); edellinen = l[Math.random() * l.length | 0]; if (puut > .08 && Math.random() > .92 * VALO.uYo.value) soita(edellinen, (.02 + .07 * Math.random()) * (.4 + .6 * puut), [N.ulko, N.kaiku], { nopeus: .94 + Math.random() * .12, pan: pan() }); }
    const tori = liuku(220, 60, Math.hypot(kamera.position.x - paikat.tori[0], kamera.position.z - paikat.tori[2]));
    if ((lokki -= dt * Math.max(vesi, tori * .6)) < 0) { lokki = 4 + Math.random() * 12; if (Math.random() > .92 * VALO.uYo.value) soita(`lokki${1 + (Math.random() * 3 | 0)}`, .04 + .1 * Math.random(), [N.ulko, N.kaiku], { nopeus: .93 + Math.random() * .14, pan: pan() }); }
    const kirkko = V.fromArray(TUOMIOKIRKKO).distanceTo(kamera.position);
    if (kirkko < 480 && (lyonti -= dt) < 0) {
      soita('kirkonkello', .5 / (1 + (kirkko / 90) ** 1.4), [N.ulko, N.kaiku], { pan: rajaa(V.applyMatrix4(kamera.matrixWorldInverse).x / kirkko, -1, 1) * .7 });
      lyonti = --lyonteja > 0 ? 3.1 : 70; if (lyonteja <= 0) lyonteja = 3;
    }
  }

  return {
    get paalla() { return paalla; },
    get tila() { return c?.state ?? 'ei'; },
    async kaynnista(konteksti) { // selain sallii äänen vasta napin painamisen jälkeen
      const K = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!konteksti && !K) return;
      if (konteksti || !c) { c = konteksti ?? new K(); koe = !!konteksti; N = null; edel = null; c.resume?.().catch?.(() => {}); A = await ainekset; if (!N) rakenna(); } else if (c.state !== 'running') c.resume().catch(() => {});
    },
    get voimakkuus() { return voima; },
    saada(x) { voima = rajaa(x, 0, 1); if (N) kohti(N.voima.gain, voima * voima, .03); },   // 0..1, neliö tuntuu korvassa tasaiselta
    kytke(x) { paalla = x; if (!x) vaiti(); },
    tauko(x) { if (!c) return; if (x) { vaiti(); c.suspend(); } else c.resume().catch(() => {}); },
    kello() { if (N && paalla && (koe || c.state === 'running')) { soita('kello', .42, [N.ratikka]); soita('kello', .13, [N.sisa]); } },
    huuto(nimi, voima, paikka, kamera, sisalla) { // suuttunut matkustaja laiturilla; ohjaamoon kuuluu lasin läpi
      if (!N || !paalla || (c.state !== 'running' && !koe)) return; const m = V.fromArray(paikka).distanceTo(kamera.position); if (m > 120) return;
      const g = voima / (1 + (m / 16) ** 1.2), o = { nopeus: .93 + Math.random() * .14, pan: rajaa(V.applyMatrix4(kamera.matrixWorldInverse).x / (m + 1), -1, 1) * .8 };
      soita(nimi, g, [N.ulko, N.kaiku], o); if (sisalla) soita(nimi, g * .45, [N.lasi], o);
    },
    vihella() { // nappi aloittaa ja lopettaa; joka kerta puolisävelaskel korkeammalta. Palauttaa true, kun viheltely alkoi
      if (!N || !paalla || (c.state !== 'running' && !koe)) return false;
      if (viheltaa) { const q = viheltaa; viheltaa = null; q.g.gain.setTargetAtTime(0, c.currentTime, .03); q.s.stop(c.currentTime + .2); return false; }
      const s = c.createBufferSource(), g = vahvistin(.3); s.buffer = A.vihellys; s.playbackRate.value = 2 ** (vihellyksia++ % 8 / 12); liita(g, vahvistin(1, N.sisa), vahvistin(.5, N.ratikka)); s.connect(g); s.start();
      const q = viheltaa = { s, g }; s.onended = () => { g.disconnect(); if (viheltaa === q) viheltaa = null; }; return true;
    },
    elain(nimi, voima, paikka, kamera) { // linnun ääni omasta paikastaan
      if (!N || !paalla || (c.state !== 'running' && !koe)) return; const m = V.fromArray(paikka).distanceTo(kamera.position); if (m > 140) return;
      soita(nimi, voima / (1 + (m / 14) ** 1.3), [N.ulko, N.kaiku], { nopeus: .92 + Math.random() * .16, pan: rajaa(V.applyMatrix4(kamera.matrixWorldInverse).x / (m + 1), -1, 1) * .8 });
    },
    // pisteet: ratikan keula, nivel ja perä pelin koordinaateissa
    paivita({ kamera, nakyma, pisteet, dt, autot = [0, 0] }) {
      if (!N || (c.state !== 'running' && !koe)) return;
      const sisalla = nakyma === 'ohjaamo' || nakyma === 'matkustamo', etu = nakyma === 'ohjaamo', v = t.nopeus;
      if (!edel || Math.abs(t.s - edel.s) > 40 || edel.nakyma !== nakyma) { edel = { s: t.s, v, ovi: edel?.s === undefined || Math.abs(t.s - edel.s) > 40 ? 0 : edel.ovi, seis: t.seis, nakyma, k: 0 }; laskuri = 0; if (!sisalla) vaiti(); }
      if ((laskuri -= dt) <= 0) { laskuri = .35; kuuntele(kamera, sisalla); }
      if (dt > 0) kiihtyvyys += ((v - edel.v) / dt - kiihtyvyys) * Math.min(1, dt * 5);
      if (paalla) tapahtumat(kamera, sisalla, etu, dt);
      Object.assign(edel, { s: t.s, v, ovi: ajo.ovi(), seis: t.seis });
      if ((edel.k += dt) < .03 && dt > 0) return; edel.k = 0;

      const veto = rajaa(kiihtyvyys / .8, 0, 1), jarru = rajaa(-kiihtyvyys / 1.1, 0, 1), ovi = ajo.ovi(), aika = c.currentTime, elo = 1 + .12 * Math.sin(aika * .9) + .08 * Math.sin(aika * 2.3 + 1);
      const [a, b] = [rata.suunta(t.s - 5), rata.suunta(t.s + 5)], kaarre = Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1])) / 10;
      const osuus = l => l.reduce((q, [x, y]) => Math.max(q, liuku(-14, 6, Math.min(t.s - x, y - t.s))), 0), sillalla = osuus(d.sillat.filter(q => q[1] - q[0] < 60)), alla = osuus(d.tunnelit);
      // ratikan etäisyys ja suunta
      let e = 1e9; for (let i = 0; i < 2; i++) { P.set(pisteet[i].x, pisteet[i].y, pisteet[i].z); O.set(pisteet[i + 1].x, pisteet[i + 1].y, pisteet[i + 1].z).sub(P); const u = rajaa(V.copy(kamera.position).sub(P).dot(O) / O.lengthSq(), 0, 1); P.addScaledVector(O, u); const m = P.distanceTo(kamera.position); if (m < e) { e = m; edel.lahin = [P.x, P.y, P.z]; } }
      V.fromArray(edel.lahin).applyMatrix4(kamera.matrixWorldInverse); if (N.suunta.pan) kohti(N.suunta.pan, sisalla ? 0 : rajaa(V.x / Math.max(6, e), -1, 1) * .75);
      kohti(N.paa.gain, paalla ? 1.15 : 0, .05); kohti(N.sisa.gain, sisalla ? 1 : 0, .05);
      kohti(N.ratikka.gain, sisalla ? .5 * ovi : 1 / (1 + (e / 16) ** 1.3), .05); kohti(N.ilma.frequency, sisalla ? 9000 : rajaa(20000 - e * 110, 4000, 18000));
      kohti(N.ulkosuodin.frequency, sisalla ? 650 + 9000 * ovi : 18000); kohti(N.ulkotaso.gain, sisalla ? .42 + .4 * ovi : 1); kohti(N.kaiku.gain, (sisalla ? .08 : .22) + (sisalla ? .25 : 1) * alla, .2);

      const w = (v / 11) ** 1.25; kohti(N.kulku.u.gain, 1.15 * w * elo); kohti(N.kulku.s.gain, .62 * w * elo * (1 + .25 * alla)); for (const s of [N.kulku.a, N.kulku.b]) kohti(s.playbackRate, .8 + .024 * v);
      kohti(N.silta.u.gain, .9 * sillalla * w); kohti(N.silta.s.gain, .5 * sillalla * w);
      kohti(N.puhallin.u.gain, .11); kohti(N.puhallin.s.gain, etu ? .13 : .16); kohti(N.hurina.u.gain, .012 + .02 * veto); kohti(N.hurina.s.gain, .014 + .016 * veto);
      const f = Math.max(8, v * HAMMAS), voima = liuku(.4, 3, v) * (.2 + .8 * Math.max(veto, .8 * jarru)); for (const [o, m] of N.savel) kohti(o.frequency, f * m, .03);
      kohti(N.moottori.u.gain, .17 * voima); kohti(N.moottori.s.gain, (etu ? .075 : .1) * voima);
      kohti(N.muuttaja.gain, .2 * Math.max(veto, jarru * .5) * liuku(.02, .5, v) * (1 - liuku(3.5, 8, v))); for (const [o, m] of N.kantoaalto) kohti(o.frequency, 1000 + m * (30 + 26 * v), .04);
      const kirsk = liuku(1 / 80, 1 / 26, kaarre) * liuku(1.8, 5, v) * rajaa(.55 + .6 * Math.sin(aika * .7) * Math.sin(aika * 1.9 + 2), 0, 1); kohti(N.kirskunta.u.gain, .13 * kirsk, .15); kohti(N.kirskunta.s.gain, .045 * kirsk, .15);
      const hank = jarru * liuku(4.5, 1.2, v) * liuku(.05, .5, v); kohti(N.hankaus.u.gain, .1 * hank + .05 * w * liuku(1 / 90, 1 / 30, kaarre)); kohti(N.hankaus.s.gain, .035 * hank);

      const tuuli = .6 + .3 * Math.sin(aika * .23) + .22 * Math.sin(aika * .61 + 2); kohti(N.kaupunki.gain, .26 * taulukko(HILJAISUUS, t.s) * (1 + .15 * Math.sin(aika * .31)), .4);
      kohti(N.lehdet.gain, .05 * puut * tuuli, .5); kohti(N.vesi.gain, .1 * vesi * (.6 + .4 * Math.sin(aika * 1.7) * Math.sin(aika * .53)), .3);
      kohti(N.autot.gain, 1.5 * autot[0], .08); if (N.autosuunta.pan) kohti(N.autosuunta.pan, .85 * autot[1], .08);
      kohti(N.sorinaU.gain, .09 * (1 - Math.exp(-vaki.ulkona / 3)), .4); kohti(N.sorinaS.gain, (etu ? .02 : .055) * (1 - Math.exp(-vaki.sisalla / 9)), .4);
    },
  };
}
