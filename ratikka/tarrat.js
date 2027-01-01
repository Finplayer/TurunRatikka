// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Matkustamon tarrat, julisteet, reittikartta ja merkit: kaikki piirretään yhteen kuvaan, omat muodot ilman yhtiöiden merkkejä.
import * as THREE from 'three';

const F = 'RatikkaArchivo, Archivo, Arial, sans-serif', KELTA = '#f4c21a', MUSTA = '#14181a', VALKO = '#f6f6f2', SINI = '#1c4f86', PUNA = '#c9261b', VIHREA = '#118049', HARMAA = '#5b666b';
// paikat kuvassa 3072 × 1024: x, y, leveys, korkeus
const P = {
  kartta: [0, 0, 3072, 348], juliste_matkaa: [0, 352, 912, 228], juliste_kiinni: [916, 352, 912, 228], juliste_paikka: [1832, 352, 912, 228], ovi: [0, 584, 1000, 150],
  lattia_tila: [1004, 584, 880, 440], ohje: [1888, 584, 260, 440], kartta_pieni: [2152, 584, 260, 440], hatajarru: [2416, 584, 160, 310], hatapoistuminen: [2580, 584, 160, 310], varoitusraita: [2744, 584, 140, 350],
  vasara: [2888, 584, 124, 200], lukija: [2888, 788, 132, 232], ohjaamo: [0, 738, 680, 170], tila: [0, 912, 220, 110], kamera: [224, 912, 110, 110], savuton: [338, 912, 110, 110], stop: [452, 912, 150, 58],
};

const teksti = (x, s, a, b, koko, { vari = MUSTA, paino = 700, kohta = 'left', leveys = 1e9 } = {}) => { x.textAlign = kohta; x.textBaseline = 'alphabetic'; x.fillStyle = vari; do x.font = `${paino} ${koko}px ${F}`; while (x.measureText(s).width > leveys && --koko > 6); x.fillText(s, a, b); };
const laatikko = (x, a, b, w, h, r, vari) => { x.fillStyle = vari; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
const viiva = (x, p, w, vari) => { x.strokeStyle = vari; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); };
const pallo = (x, a, b, r, vari) => { x.fillStyle = vari; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };

// merkit ruudussa −50…50
const MERKIT = {
  pyoratuoli(x, v) { pallo(x, -6, -36, 8, v); viiva(x, [[-6, -22], [-3, 4], [18, 4], [27, 28], [35, 25]], 9, v); viiva(x, [[-4, -10], [15, -10]], 7, v); x.strokeStyle = v; x.lineWidth = 7; x.beginPath(); x.arc(-3, 16, 21, 2.0 - .9, 4.3); x.stroke(); x.beginPath(); x.arc(-3, 16, 21, 4.1 - 2 * Math.PI + 2.6 - 2.6, 1.12); },
  vaunut(x, v) { x.fillStyle = v; x.beginPath(); x.moveTo(-28, -8); x.lineTo(20, -8); x.arc(-4, -8, 24, 0, Math.PI * .97); x.fill(); x.beginPath(); x.moveTo(-4, -12); x.arc(-4, -12, 26, Math.PI, Math.PI * 1.5); x.fill(); viiva(x, [[20, -8], [30, -32], [40, -32]], 6, v); pallo(x, -18, 31, 8, v); pallo(x, 12, 31, 8, v); },
  istuja(x, v) { pallo(x, -12, -34, 9, v); viiva(x, [[-14, -18], [-11, 8], [14, 8], [17, 36]], 11, v); viiva(x, [[-26, -14], [-22, 20], [6, 20]], 5, v); viiva(x, [[24, -20], [24, 36]], 5, v); viiva(x, [[24, -20], [17, -24]], 5, v); },
  kiinni(x, v) { pallo(x, -6, -24, 9, v); viiva(x, [[-6, -8], [-6, 14]], 15, v); viiva(x, [[-10, 16], [-12, 42]], 8, v); viiva(x, [[-2, 16], [3, 42]], 8, v); viiva(x, [[-1, -8], [13, -18], [20, -32]], 6, v); viiva(x, [[21, -48], [21, 46]], 5, v); },
  juoksija(x, v) { pallo(x, 8, -33, 8, v); viiva(x, [[2, -18], [-6, 4]], 12, v); viiva(x, [[-6, 6], [10, 16], [4, 36]], 8, v); viiva(x, [[-7, 6], [-16, 22], [-32, 22]], 8, v); viiva(x, [[3, -18], [18, -6], [28, -12]], 6, v); viiva(x, [[1, -18], [-15, -16], [-22, -2]], 6, v); },
  kasikahva(x, v) { viiva(x, [[-24, -36], [24, -36]], 9, v); viiva(x, [[-18, -36], [-18, -14]], 6, v); viiva(x, [[18, -36], [18, -14]], 6, v); viiva(x, [[-22, -12], [22, -12]], 9, v); x.fillStyle = v; x.beginPath(); x.roundRect(-16, -8, 32, 30, 7); x.fill(); viiva(x, [[-22, 2], [-16, 12]], 8, v); viiva(x, [[0, 20], [0, 42]], 20, v); },
  vasara(x, v) { x.save(); x.rotate(-.7); viiva(x, [[0, -14], [0, 42]], 9, v); x.fillStyle = v; x.beginPath(); x.moveTo(-32, -18); x.lineTo(-20, -28); x.lineTo(22, -28); x.lineTo(22, -8); x.lineTo(-20, -8); x.fill(); x.restore(); viiva(x, [[-36, 12], [-28, 20]], 4, v); viiva(x, [[-42, -2], [-32, 2]], 4, v); },
  kamera(x, v) { x.save(); x.rotate(.25); x.fillStyle = v; x.beginPath(); x.roundRect(-34, -20, 52, 26, 5); x.fill(); x.fillRect(20, -14, 12, 14); x.restore(); viiva(x, [[-12, 6], [-18, 26], [-36, 26]], 6, v); },
  savuke(x, v) { x.fillStyle = v; x.fillRect(-34, 2, 48, 11); x.fillRect(18, 2, 5, 11); x.fillRect(27, 2, 5, 11); viiva(x, [[20, -6], [20, -14], [30, -20], [30, -30]], 4, v); },
};
const merkki = (x, nimi, a, b, koko, vari) => { x.save(); x.translate(a, b); x.scale(koko / 100, koko / 100); MERKIT[nimi](x, vari); x.restore(); };

function kartta(x, w, h, pysakit) { // koko linja: pysäkit tasavälein, nimet vinossa
  x.fillStyle = VALKO; x.fillRect(0, 0, w, h); const n = pysakit.length; if (!n) return;
  laatikko(x, 40, 60, 104, 104, 18, KELTA); teksti(x, '1', 92, 143, 94, { paino: 800, kohta: 'center' }); teksti(x, pysakit[0], 40, 222, 46, { paino: 800, leveys: 330 }); teksti(x, '– ' + pysakit[n - 1], 40, 272, 46, { paino: 800, leveys: 330 });
  const Y = h - 62, a = 440, b = w - 300, X = i => a + (b - a) * i / (n - 1); viiva(x, [[a, Y], [b, Y]], 15, KELTA);
  pysakit.forEach((s, i) => { const p = i === 0 || i === n - 1; pallo(x, X(i), Y, p ? 21 : 15, MUSTA); pallo(x, X(i), Y, p ? 12 : 8, VALKO); x.save(); x.translate(X(i) + 4, Y - 30); x.rotate(-.62); teksti(x, s, 0, 0, 34, { paino: p ? 800 : 600, leveys: 330 }); x.restore(); });
  teksti(x, 'Linja 1 · Linje 1 · Line 1', 40, h - 32, 24, { vari: HARMAA, paino: 600 });
}
function kaupunki(x, a, y, k, v) { // kirkon torni, linna, puita, ratikka
  x.save(); x.translate(a, y); x.scale(k, k); x.fillStyle = v;
  x.fillRect(150, -62, 120, 62); x.beginPath(); x.moveTo(146, -62); x.lineTo(168, -96); x.lineTo(252, -96); x.lineTo(274, -62); x.fill(); x.fillRect(104, -128, 46, 128); x.beginPath(); x.moveTo(104, -128); x.lineTo(112, -150); x.lineTo(118, -158); x.lineTo(122, -184); x.lineTo(127, -210); x.lineTo(132, -184); x.lineTo(136, -158); x.lineTo(142, -150); x.lineTo(150, -128); x.fill(); x.fillRect(126, -224, 2.4, 18);
  x.fillRect(-180, -66, 190, 66); for (const q of [-180, -28]) { x.fillRect(q, -98, 40, 98); x.beginPath(); x.moveTo(q - 4, -98); x.lineTo(q + 20, -130); x.lineTo(q + 44, -98); x.fill(); } x.beginPath(); x.moveTo(-140, -66); x.lineTo(-130, -84); x.lineTo(-38, -84); x.lineTo(-28, -66); x.fill();
  for (const [q, r] of [[40, 20], [72, 26], [300, 24], [336, 17], [-212, 22]]) { pallo(x, q, -r - 12, r, v); x.fillRect(q - 2.5, -16, 5, 16); } x.restore();
}
const juliste = (x, w, h, pohja, vari, [fi, sv, en], piirros) => { x.fillStyle = pohja; x.fillRect(0, 0, w, h); piirros(x); teksti(x, fi, 250, 92, 52, { vari, paino: 800, leveys: w - 280 }); teksti(x, sv, 250, 146, 34, { vari, paino: 600, leveys: w - 280 }); teksti(x, en, 250, 192, 34, { vari, paino: 600, leveys: w - 280 }); };
const kylttipari = (x, w, h, [v1, m1, t1], [v2, m2, t2]) => { for (const [i, [v, m, t]] of [[v1, m1, t1], [v2, m2, t2]].entries()) { const y = i * h / 2; laatikko(x, 24, y + 6, 112, 112, 12, VALKO); laatikko(x, 29, y + 11, 102, 102, 9, v); merkki(x, m, w / 2, y + 62, 88, VALKO); teksti(x, t, w / 2, y + 142, 19, { kohta: 'center', leveys: w - 8 }); } };

const PIIRRA = {
  kartta,
  juliste_matkaa: (x, w, h) => { x.fillStyle = KELTA; x.fillRect(0, 0, w, h); kaupunki(x, 620, h - 10, .92, '#d79f06'); x.fillStyle = MUSTA; x.fillRect(0, h - 10, w, 10); teksti(x, 'Hyvää matkaa!', 36, 92, 66, { paino: 800 }); teksti(x, 'Trevlig resa!', 36, 146, 38, { paino: 600 }); teksti(x, 'Have a nice trip!', 36, 192, 38, { paino: 600 }); },
  juliste_kiinni: (x, w, h) => juliste(x, w, h, SINI, VALKO, ['Pidä kiinni matkan aikana', 'Håll i dig under resan', 'Please hold on'], x => { pallo(x, 124, h / 2, 94, VALKO); merkki(x, 'kiinni', 124, h / 2, 158, SINI); }),
  juliste_paikka: (x, w, h) => juliste(x, w, h, '#e9ecea', MUSTA, ['Anna paikka sitä tarvitsevalle', 'Ge plats åt den som behöver', 'Offer your seat to those in need'], x => { pallo(x, 124, h / 2, 94, '#1f6d6a'); merkki(x, 'istuja', 124, h / 2, 148, VALKO); }),
  ovi: (x, w, h) => { teksti(x, 'Ovi avautuu napista', w / 2, 52, 42, { kohta: 'center', paino: 800, vari: '#2b3236' }); teksti(x, 'Tryck på knappen · Press to open', w / 2, 98, 30, { kohta: 'center', paino: 600, vari: HARMAA }); x.fillStyle = KELTA; x.fillRect(w / 2 - 150, 118, 300, 8); },
  lattia_tila: (x, w, h) => { x.strokeStyle = KELTA; x.lineWidth = 12; x.beginPath(); x.roundRect(10, 10, w - 20, h - 20, 40); x.stroke(); merkki(x, 'pyoratuoli', w * .28, h / 2, 300, VALKO); merkki(x, 'vaunut', w * .72, h / 2 + 8, 290, VALKO); },
  ohje: (x, w, h) => { laatikko(x, 0, 0, w, h, 14, VALKO); laatikko(x, 0, 0, w, 74, 14, SINI); x.fillStyle = SINI; x.fillRect(0, 50, w, 24); teksti(x, 'Matkustajalle', w / 2, 49, 32, { kohta: 'center', vari: VALKO, paino: 800, leveys: w - 24 }); [['kiinni', 'Pidä kiinni', 'Håll i dig'], ['istuja', 'Anna paikka', 'Ge plats'], ['vaunut', 'Tilaa vaunuille', 'Plats för vagnar'], ['savuke', 'Ei tupakointia', 'Rökning förbjuden']].forEach(([m, a, b], i) => { const y = 122 + i * 88; pallo(x, 48, y, 35, i === 3 ? PUNA : '#1f6d6a'); merkki(x, m, 48, y, 52, VALKO); teksti(x, a, 94, y - 2, 23, { paino: 800, leveys: 158 }); teksti(x, b, 94, y + 24, 18, { paino: 600, vari: HARMAA, leveys: 158 }); }); },
  kartta_pieni: (x, w, h, pysakit) => { laatikko(x, 0, 0, w, h, 14, '#0d1316'); laatikko(x, 14, 14, 48, 48, 9, KELTA); teksti(x, '1', 38, 53, 44, { paino: 800, kohta: 'center' }); teksti(x, 'Pysäkit · Hållplatser', 74, 46, 20, { vari: VALKO, paino: 700, leveys: w - 84 }); const n = Math.max(2, pysakit.length), y0 = 88, d = (h - 108) / (n - 1); viiva(x, [[30, y0], [30, y0 + d * (n - 1)]], 5, KELTA); pysakit.forEach((s, i) => { pallo(x, 30, y0 + d * i, 6.5, KELTA); pallo(x, 30, y0 + d * i, 3, '#0d1316'); teksti(x, s, 48, y0 + d * i + 5, 15, { vari: VALKO, paino: 600, leveys: w - 56 }); }); },
  hatajarru: (x, w, h) => kylttipari(x, w, h, [PUNA, 'kasikahva', 'Hätäjarru'], [VIHREA, 'juoksija', 'Hätäavaus']),
  hatapoistuminen: (x, w, h) => kylttipari(x, w, h, [VIHREA, 'juoksija', 'Hätäavaus'], [SINI, 'kamera', 'Kamera']),
  varoitusraita: (x, w, h) => { laatikko(x, 0, 0, w, h, 12, MUSTA); merkki(x, 'kiinni', w / 2, 74, 108, KELTA); ['Varo', 'sulkeutuvia', 'ovia'].forEach((s, i) => teksti(x, s, w / 2, 168 + i * 27, 23, { kohta: 'center', vari: VALKO, paino: 800, leveys: w - 14 })); ['Se upp för', 'dörrarna'].forEach((s, i) => teksti(x, s, w / 2, 262 + i * 24, 20, { kohta: 'center', vari: KELTA, paino: 600 })); x.fillStyle = KELTA; x.fillRect(0, h - 26, w, 8); },
  vasara: (x, w, h) => { laatikko(x, 0, 0, w, 124, 12, VALKO); laatikko(x, 5, 5, w - 10, 114, 9, PUNA); merkki(x, 'vasara', w / 2 + 4, 58, 92, VALKO); laatikko(x, 0, 130, w, 68, 8, VALKO); teksti(x, 'Hätävasara', w / 2, 158, 19, { kohta: 'center', leveys: w - 10 }); teksti(x, 'Nödhammare', w / 2, 184, 16, { kohta: 'center', vari: HARMAA, leveys: w - 10 }); },
  lukija: (x, w, h) => { laatikko(x, 4, 4, w - 8, 118, 8, '#0d2a4a'); teksti(x, 'Näytä lippu', w / 2, 36, 19, { kohta: 'center', vari: VALKO, leveys: w - 20 }); teksti(x, 'Visa biljett', w / 2, 58, 15, { kohta: 'center', vari: '#b9cbdc', paino: 600, leveys: w - 20 }); laatikko(x, 46, 72, 40, 40, 6, '#3fae63'); viiva(x, [[55, 92], [63, 101], [78, 82]], 6, VALKO); pallo(x, w / 2, 180, 46, KELTA); for (const r of [12, 22, 32]) { x.strokeStyle = MUSTA; x.lineWidth = 6; x.beginPath(); x.arc(w / 2 - 16, 180, r, -.75, .75); x.stroke(); } },
  ohjaamo: (x, w, h) => { laatikko(x, 0, 0, w, h, 18, '#e9ecea'); laatikko(x, 14, 14, 142, 142, 12, PUNA); laatikko(x, 36, 72, 98, 26, 4, VALKO); teksti(x, 'Pääsy kielletty', 182, 70, 50, { paino: 800, leveys: w - 200 }); teksti(x, 'Tillträde förbjudet · No entry', 182, 124, 32, { paino: 600, vari: HARMAA, leveys: w - 200 }); },
  tila: (x, w, h) => { laatikko(x, 0, 0, w, h, 12, SINI); merkki(x, 'pyoratuoli', 62, h / 2, 88, VALKO); merkki(x, 'vaunut', 158, h / 2 + 2, 84, VALKO); },
  kamera: (x, w, h) => { laatikko(x, 0, 0, w, h, 12, SINI); merkki(x, 'kamera', w / 2 + 4, h / 2, 92, VALKO); },
  savuton: (x, w, h) => { pallo(x, w / 2, h / 2, 54, PUNA); pallo(x, w / 2, h / 2, 42, VALKO); merkki(x, 'savuke', w / 2, h / 2 + 4, 76, MUSTA); viiva(x, [[w / 2 - 32, h / 2 - 32], [w / 2 + 32, h / 2 + 32]], 10, PUNA); },
  stop: (x, w, h) => teksti(x, 'STOP', w / 2, h - 10, 52, { kohta: 'center', paino: 800, leveys: w - 6 }),
};

export function teeTarrat(tarrat, aniso, pieni = false) {
  const W = 3072, H = 1024, k = pieni ? .5 : 1, c = document.createElement('canvas'); c.width = W * k; c.height = H * k; const x = c.getContext('2d'), kuva = new THREE.CanvasTexture(c); kuva.colorSpace = THREE.SRGBColorSpace; kuva.anisotropy = aniso;
  let avain = null;
  function pysakit(nimet) { // reittikartta piirretään uudelleen vain, kun linjan pysäkit vaihtuvat
    const a = nimet.join('|'); if (a === avain) return; avain = a; x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H);
    for (const [n, [a0, b0, w, h]] of Object.entries(P)) { x.save(); x.translate(a0, b0); x.beginPath(); x.rect(0, 0, w, h); x.clip(); PIIRRA[n](x, w, h, nimet); x.restore(); } kuva.needsUpdate = true;
  }
  const p = [], uv = [], no = [], i = [], a = new THREE.Vector3(), b = new THREE.Vector3(), nn = new THREE.Vector3(), v3 = ([q, r, s]) => new THREE.Vector3(q, s, -r);
  for (const { laji, v, o } of tarrat) {
    const [u0, v0, w, h] = P[laji], n = v.length, V = v.map(v3), O = o.map(v3), k0 = p.length / 3;
    for (let j = 0; j < n; j++) { nn.copy(a.copy(O[j]).sub(V[j])).cross(b.copy(V[Math.min(n - 1, j + 1)]).sub(V[Math.max(0, j - 1)])).normalize(); for (const [q, e] of [[V[j], 1], [O[j], w - 1]]) { p.push(q.x, q.y, q.z); no.push(nn.x, nn.y, nn.z); uv.push((u0 + e) / W, 1 - (v0 + h - 1 - (h - 2) * j / (n - 1)) / H); } if (j) { const q = k0 + 2 * j; i.push(q - 2, q - 1, q + 1, q - 2, q + 1, q); } }
  }
  const g = new THREE.BufferGeometry(), m = p.length / 3, aine = new Uint8Array(m * 4); for (let j = 0; j < m; j++) { aine[j * 4 + 1] = 205; aine[j * 4 + 2] = 1; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aine', new THREE.BufferAttribute(aine, 4)); g.setIndex(i);
  return { kuva, g, pysakit };
}
