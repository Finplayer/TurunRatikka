// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Ratikan digitaaliset näytöt: katon pysäkkinäyttö, linjakilvet ja ohjaamon kolme ruutua. Kuvat piirretään canvasiin vain, kun sisältö muuttuu.
import * as THREE from 'three';
import { desimaali, kieli, t } from '../kieli.js';

const F = 'RatikkaArchivo, Archivo, Arial, sans-serif', KELTA = '#ffcc1f', MUSTA = '#0c0f11', VALKO = '#f7f8f6', HARMAA = '#9aa4a8';

function ruutu(w, h, aniso) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  return { c, x: c.getContext('2d'), t, w, h, avain: null };
}
// teksti, joka kutistuu ja viimeisenä keinona lyhenee annettuun leveyteen
function teksti(x, s, px, py, koko, leveys, { vari = VALKO, paino = 700, kohta = 'left', pienin = .55 } = {}) {
  let k = koko; x.textAlign = kohta; x.textBaseline = 'alphabetic'; x.fillStyle = vari;
  do x.font = `${paino} ${k}px ${F}`; while (x.measureText(s).width > leveys && (k -= 2) > koko * pienin);
  while (x.measureText(s).width > leveys && s.length > 2) s = s.slice(0, -2).trimEnd() + '…';
  x.fillText(s, px, py); return x.measureText(s).width;
}
function pyorea(x, a, b, w, h, r, vari) { x.fillStyle = vari; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); }

// Katon näyttö 0,87 × 0,19 m: vasemmalla linja, keskellä seuraava pysäkki, oikealla sitä seuraavat
function katto(r, n) {
  const { x, w, h } = r; x.fillStyle = MUSTA; x.fillRect(0, 0, w, h);
  x.fillStyle = KELTA; x.fillRect(0, 0, 214, h); teksti(x, n.linja, 107, h - 92, 236, 180, { vari: MUSTA, paino: 800, kohta: 'center' });
  teksti(x, n.kello, 107, h - 24, 50, 180, { vari: MUSTA, paino: 700, kohta: 'center' });
  const X = 256, perilla = n.tila === 'paate', laiturilla = n.tila === 'pysakilla' || perilla, lista = n.pysakit.slice(1, 4), L = lista.length ? 1080 : w - 40;
  teksti(x, t(perilla ? 'Päätepysäkki · Ändhållplats' : laiturilla ? 'Pysäkki · Hållplats' : 'Seuraava pysäkki · Nästa hållplats'), X, 74, 46, L - X - 20, { vari: laiturilla ? KELTA : '#c9d1d3', paino: 600 });
  teksti(x, n.pysakit[0] ?? '', X, 206, 128, L - X - 30, { paino: 800 });
  const y = h - 64;
  if (n.pysahtyy && !laiturilla) { pyorea(x, X, y - 14, 470, 56, 12, '#d32a1e'); teksti(x, t('PYSÄHTYY · STANNAR'), X + 235, y + 28, 38, 440, { kohta: 'center', paino: 800 }); } else teksti(x, perilla ? t('Kiitos matkasta') : t('Määränpää  {0}', n.maaranpaa), X, y + 28, 42, L - X - 30, { vari: HARMAA, paino: 600 });
  if (!lista.length) return;
  x.fillStyle = '#1b2226'; x.fillRect(L, 0, w - L, h); x.fillStyle = KELTA; x.fillRect(L + 45, 0, 10, h - (n.pysakit.length > 4 ? 0 : 60));
  lista.forEach((s, i) => { const Y = 78 + i * 98; x.fillStyle = KELTA; x.beginPath(); x.arc(L + 50, Y, 19, 0, 7); x.fill(); x.fillStyle = MUSTA; x.beginPath(); x.arc(L + 50, Y, 10, 0, 7); x.fill(); teksti(x, s, L + 92, Y + 17, 50, w - L - 116, { paino: 600 }); });
}

// Linjakilpi: keltaiset valopisteet 8 mm:n välein. Teksti piirretään ensin pienenä ja sitten piste kerrallaan.
function kilpi(r, n, leve) {
  const P = 8, A = Math.round(r.w / P), B = Math.round(r.h / P), p = kilpi.p ??= document.createElement('canvas'); p.width = A * 4; p.height = B * 4;
  const q = p.getContext('2d', { willReadFrequently: true }); q.fillStyle = '#000'; q.fillRect(0, 0, p.width, p.height);
  const l = teksti(q, n.linja, 8, p.height - 14, p.height - 16, 200, { vari: '#fff', paino: 700 }); teksti(q, n.maaranpaa, l + (leve ? 44 : 34), p.height - 18, p.height - 30, p.width - l - (leve ? 52 : 40), { vari: '#fff', paino: 600, pienin: .4 });
  const d = q.getImageData(0, 0, p.width, p.height).data, { x } = r; x.fillStyle = '#070808'; x.fillRect(0, 0, r.w, r.h);
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) {
    let s = 0; for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) s += d[((j * 4 + b) * p.width + i * 4 + a) * 4];
    x.fillStyle = s > 1750 ? '#ffc23a' : '#1b1a15'; x.beginPath(); x.arc(i * P + P / 2, j * P + P / 2, s > 1750 ? 3.7 : 2.3, 0, 7); x.fill();
  }
}

const kmh = v => Math.round(v);
const metrit = m => m >= 995 ? `${desimaali((m / 1000).toFixed(1).replace('.', ','))} km` : `${Math.max(0, Math.round(m / 10) * 10)} m`;
function mittari(r, n) {
  const { x, w, h } = r, X = w / 2, Y = h * .60, R = h * .47, a0 = Math.PI * .80, a1 = Math.PI * 2.20, k = v => a0 + (a1 - a0) * Math.min(1, v / 70); x.fillStyle = '#080c0e'; x.fillRect(0, 0, w, h);
  x.lineWidth = 16; x.strokeStyle = '#263137'; x.beginPath(); x.arc(X, Y, R, a0, a1); x.stroke(); x.strokeStyle = n.nopeus > n.raja + .5 ? '#ff4b3a' : '#4fd08a'; x.beginPath(); x.arc(X, Y, R, a0, Math.max(a0 + .001, k(n.nopeus))); x.stroke();
  x.strokeStyle = '#ff4b3a'; x.lineWidth = 26; x.beginPath(); x.arc(X, Y, R, k(n.raja) - .012, k(n.raja) + .012); x.stroke();
  for (let v = 0; v <= 70; v += 10) teksti(x, String(v), X + Math.cos(k(v)) * (R - 42), Y + Math.sin(k(v)) * (R - 42) + 9, 26, 60, { vari: '#a9b5b9', paino: 600, kohta: 'center' });
  teksti(x, String(kmh(n.nopeus)), X, Y + 34, 118, 240, { paino: 800, kohta: 'center' }); teksti(x, 'km/h', X, Y + 74, 28, 120, { vari: HARMAA, paino: 600, kohta: 'center' }); teksti(x, t('Raja {0}', kmh(n.raja)), X, h - 14, 34, 200, { vari: '#ff9a8f', paino: 700, kohta: 'center' });
}
function ajolista(r, n) {
  const { x, w, h } = r, laiturilla = n.tila === 'pysakilla' || n.tila === 'paate'; x.fillStyle = '#080c0e'; x.fillRect(0, 0, w, h); x.fillStyle = KELTA; x.fillRect(0, 0, w, 58);
  teksti(x, `${n.linja}  ${n.maaranpaa}`, 16, 42, 36, w - 150, { vari: MUSTA, paino: 800 }); teksti(x, n.kello, w - 14, 42, 34, 110, { vari: MUSTA, kohta: 'right' });
  teksti(x, t(laiturilla ? 'Pysäkillä' : 'Seuraava pysäkki'), 16, 96, 26, 260, { vari: HARMAA, paino: 600 }); if (!laiturilla) teksti(x, metrit(n.matka), w - 14, 100, 40, 190, { vari: KELTA, paino: 800, kohta: 'right' });
  teksti(x, n.pysakit[0] ?? '', 16, 152, 52, w - 30, { paino: 800 }); n.pysakit.slice(1, 5).forEach((s, i) => teksti(x, s, 40, 204 + i * 42, 32, w - 60, { vari: '#c4cdd0', paino: 600 }));
  x.fillStyle = KELTA; n.pysakit.slice(1, 5).forEach((s, i) => { x.beginPath(); x.arc(22, 193 + i * 42, 7, 0, 7); x.fill(); });
}
function ovitila(r, n) {
  const { x, w, h } = r; x.fillStyle = '#080c0e'; x.fillRect(0, 0, w, h); teksti(x, t('Ovet'), 18, 42, 32, 200, { vari: HARMAA, paino: 600 });
  const auki = n.ovet > .02; teksti(x, t(auki ? (n.ovet > .98 ? 'Auki' : 'Liikkuu') : 'Kiinni'), w - 18, 42, 34, 240, { vari: auki ? KELTA : '#4fd08a', paino: 800, kohta: 'right' });
  pyorea(x, 24, 112, w - 48, 104, 40, '#2b363c'); x.fillStyle = '#080c0e'; x.fillRect(w / 2 - 4, 112, 8, 104);
  for (const u of [.20, .40, .60, .80]) for (const s of [0, 1]) { const o = auki && s === 1; pyorea(x, 24 + (w - 48) * u - 24, s ? 206 : 104, 48, 18, 5, o ? KELTA : '#4fd08a'); }
  teksti(x, t(n.jarru ? 'Jarru' : n.nopeus < .5 ? 'Seis' : 'Ajo'), 18, h - 26, 38, 200, { paino: 700 }); teksti(x, t('Ajolanka 750 V'), w - 18, h - 26, 28, 260, { vari: HARMAA, paino: 600, kohta: 'right' });
}

export async function teeNaytot(juuri, aniso) {
  try { const f = new FontFace('RatikkaArchivo', `url(${juuri}archivo.woff2)`, { weight: '100 900' }); document.fonts.add(await f.load()); } catch { /* varafontti Arial */ }
  const R = { katto: ruutu(1624, 350, aniso), keula: ruutu(1288, 184, aniso), kylki: ruutu(1120, 168, aniso), ohjaamo_keski: ruutu(540, 336, aniso), ohjaamo_vasen: ruutu(520, 360, aniso), ohjaamo_oikea: ruutu(520, 360, aniso) };
  const piirra = { katto, keula: (r, n) => kilpi(r, n, true), kylki: (r, n) => kilpi(r, n, false), ohjaamo_keski: mittari, ohjaamo_vasen: ajolista, ohjaamo_oikea: ovitila };
  const avain = { // näyttö piirretään uudelleen vain, kun jokin sen omista tiedoista muuttuu
    katto: n => [n.linja, n.maaranpaa, n.tila, n.kello, n.pysahtyy, ...n.pysakit.slice(0, 5)], keula: n => [n.linja, n.maaranpaa], kylki: n => [n.linja, n.maaranpaa],
    ohjaamo_keski: n => [kmh(n.nopeus), kmh(n.raja)], ohjaamo_vasen: n => [n.linja, n.maaranpaa, n.kello, n.tila, metrit(n.matka), ...n.pysakit.slice(0, 5)], ohjaamo_oikea: n => [n.ovet > .02, n.ovet > .98, n.jarru, n.nopeus < .5],
  };
  const aine = {}; for (const [l, r] of Object.entries(R)) aine[l] = new THREE.MeshBasicMaterial({ map: r.t, toneMapped: false, color: l === 'katto' ? 0xf2f2f2 : 0xffffff });
  const tila = { linja: '1', maaranpaa: '', pysakit: [], tila: 'ajossa', pysahtyy: false, matka: 0, nopeus: 0, raja: 50, ovet: 0, jarru: false, kello: '' };
  function paivita(uusi) {
    Object.assign(tila, uusi); if (!('kello' in uusi)) tila.kello = new Date().toLocaleTimeString('fi-FI', { hour: '2-digit', minute: '2-digit' }).replace('.', ':');
    let muuttui = false;
    for (const l in R) { const a = kieli() + JSON.stringify(avain[l](tila)); if (R[l].avain === a) continue; R[l].avain = a; piirra[l](R[l], tila); R[l].t.needsUpdate = true; muuttui = true; }
    return muuttui;
  }
  function pinta({ laji, c, r, u, w, h }) {
    const v = ([a, b, d]) => new THREE.Vector3(a, d, -b), X = v(r), Y = v(u), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), aine[laji]); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, X.clone().cross(Y))); m.position.copy(v(c)); m.name = 'naytto_' + laji; return m;
  }
  return { paivita, pinta, tila, ruudut: R };
}
