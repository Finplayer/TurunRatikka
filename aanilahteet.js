// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Äänten ainekset: silmukat ja yksittäiset äänet lasketaan koodilla, äänitteitä ei ole mukana.
// Taajuusjakaumat, moottorin sävel, kiskonsauman kolahdus ja kaarteen kirskunta on mitattu oikeiden matalalattiaratikoiden äänitteistä (Wikimedia Commons).
import { arpa } from './aineet.js';
import { HUUDOT } from './huudot.js';

export const SR = 44100;
const TERSSIT = [50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000];
const JAKAUMAT = { // dB terssikaistoittain
  kulku: [-28, -22, -16, -12, -11, -11, -11, -8, -9, -11, -13, -13, -12, -14, -16, -19, -20, -23, -25, -25, -26, -28, -33],
  auto: [-16, -13, -14, -16, -17, -17, -16, -15, -14, -12, -10, -8, -7, -8, -10, -13, -16, -19, -23, -27, -31, -35, -39],   // arvio: renkaat noin 800 Hz, moottori matalalla
  sisakulku: [-26, -20, -15, -14, -13, -13, -11, -9, -9, -8, -11, -12, -15, -17, -20, -23, -25, -29, -31, -32, -34, -36, -40],
  puhallin: [-20, -18, -17, -17, -18, -12, -10, -8, -11, -12, -11, -12, -14, -14, -16, -19, -20, -24, -22, -20, -21, -24, -32],
  kaupunki: [-14, -10, -10, -9, -9, -10, -13, -14, -15, -14, -16, -18, -18, -20, -19, -22, -24, -27, -32, -34, -36, -40, -44],
  lehdet: [-70, -70, -70, -66, -62, -58, -54, -50, -46, -40, -34, -28, -23, -18, -14, -11, -9, -8, -8, -9, -11, -13, -16],
  silta: [-9, -6, -5, -6, -8, -12, -16, -20, -25, -29, -33, -37, -41, -45, -49, -53, -57, -60, -62, -64, -66, -68, -70],
  hankaus: [-60, -58, -54, -50, -46, -42, -38, -34, -30, -26, -23, -20, -17, -14, -12, -10, -9, -9, -10, -11, -13, -16, -20],
  vesi: [-60, -50, -40, -32, -26, -20, -16, -13, -11, -10, -9, -9, -10, -11, -13, -15, -18, -21, -25, -29, -33, -37, -42],
};

function fft(re, im) { // paikallaan, pituus kahden potenssi
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1;
    for (; j & b; b >>= 1) j ^= b;
    j ^= b;
    if (i < j) { let v = re[i]; re[i] = re[j]; re[j] = v; v = im[i]; im[i] = im[j]; im[j] = v; }
  }
  for (let l = 2; l <= n; l <<= 1) {
    const h = l >> 1, c = new Float64Array(h), s = new Float64Array(h);
    for (let k = 0; k < h; k++) { c[k] = Math.cos(2 * Math.PI * k / l); s[k] = Math.sin(2 * Math.PI * k / l); }
    for (let i = 0; i < n; i += l) for (let k = 0; k < h; k++) {
      const a = i + k, b = a + h, x = re[b] * c[k] - im[b] * s[k], y = re[b] * s[k] + im[b] * c[k];
      re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
    }
  }
}
function puskuri(kanavat, sr = SR) {
  const b = new AudioBuffer({ length: kanavat[0].length, sampleRate: sr, numberOfChannels: kanavat.length });
  kanavat.forEach((d, i) => b.copyToChannel(d, i));
  return b;
}
const tasaa = (y, taso) => { let e = 0; for (const v of y) e += v * v; const k = taso / Math.sqrt(e / y.length); return Float32Array.from(y, v => v * k); };

// Saumaton kohinasilmukka: jakauma tehdään taajuuksina ja muunnetaan ääneksi. voima(f) = amplitudi taajuudella f.
function kohina(voima, siemen, kanavia = 1) {
  const n = 131072, re = new Float64Array(n), im = new Float64Array(n), r = arpa(siemen);
  for (let k = 8; k < n / 2; k++) {
    const g = voima(k * SR / n); if (g < 1e-7) continue;
    for (const i of [k, n - k]) { const a = g * Math.sqrt(-2 * Math.log(1 - r())), p = 2 * Math.PI * r(); re[i] = a * Math.cos(p); im[i] = a * Math.sin(p); }
  }
  fft(re, im);
  return puskuri([re, im].slice(0, kanavia).map(d => tasaa(d, .2)));
}
const jakauma = l => f => {
  const x = Math.log2(f / 50) * 3, i = Math.max(0, Math.min(l.length - 2, Math.floor(x)));
  const dB = x < 0 ? l[0] + x * 4 : x > l.length - 1 ? l.at(-1) - (x - l.length + 1) * 3 : l[i] + (l[i + 1] - l[i]) * (x - i);
  return 10 ** (dB / 20) / Math.sqrt(f);
};
const viivat = l => f => l.reduce((s, [c, w, a]) => s + a * Math.exp(-(((f - c) / w) ** 2)), 0);

// Puheensorina: kymmenen puhujaa, joiden tavut ovat vokaaleja ilman sanoja
function sorina(siemen) {
  const sr = 22050, n = sr * 7, y = new Float32Array(n), r = arpa(siemen), V = [[700, 1150], [480, 1750], [300, 2200], [480, 850], [320, 700], [680, 1550], [420, 1500]];
  for (let q = 0; q < 10; q++) {
    const pohja = q % 2 ? 175 + 50 * r() : 98 + 32 * r(), taso = .5 + .7 * r();
    let i = r() * n | 0; const loppu = i + n * .93;
    while (i < loppu) {
      const tavuja = 3 + r() * 8 | 0; let vaihe = 0, a1 = 0, a2 = 0, b1 = 0, b2 = 0;
      for (let t = 0; t < tavuja && i < loppu; t++) {
        const L = (.1 + .13 * r()) * sr | 0, [f1, f2] = V[r() * V.length | 0], k = q % 2 ? 1.14 : 1, R1 = Math.exp(-Math.PI * 90 / sr), R2 = Math.exp(-Math.PI * 130 / sr);
        const c1 = 2 * R1 * Math.cos(2 * Math.PI * f1 * k / sr), c2 = 2 * R2 * Math.cos(2 * Math.PI * f2 * k / sr), f0 = pohja * (1.12 - .22 * t / tavuja + .1 * r());
        for (let j = 0; j < L; j++) {
          vaihe += f0 / sr; let x = 0; if (vaihe >= 1) { vaihe -= 1; x = 1; }
          x = x * Math.sin(Math.PI * j / L) + (r() - .5) * .03;
          const u = x + c1 * a1 - R1 * R1 * a2, v = x + c2 * b1 - R2 * R2 * b2; a2 = a1; a1 = u; b2 = b1; b1 = v;
          y[(i + j) % n] += taso * (u + .45 * v);
        }
        i += L + (r() * .05 * sr | 0);
      }
      i += (.25 + 1.1 * r()) * sr | 0;
    }
  }
  return puskuri([tasaa(y, .2)], sr);
}

const S = (f, t) => Math.sin(2 * Math.PI * f * t), H = (t, tau) => Math.exp(-t / tau);
function kerta(kesto, f, taso = .7) { // yksittäinen ääni, huippu = taso, alku ja loppu ilman naksahdusta
  const n = Math.round(kesto * SR), y = new Float32Array(n); let h = 1e-6;
  for (let i = 0; i < n; i++) { y[i] = f(i / SR, i) * Math.min(1, i / 40, (n - i) / 400); h = Math.max(h, Math.abs(y[i])); }
  for (let i = 0; i < n; i++) y[i] *= taso / h;
  return puskuri([y]);
}
function liuku(kesto, osat, sarja = [1]) { // viheltävät äänet: [alku, kesto, taajuus(u), voima(u)], u = 0..1
  const n = Math.round(kesto * SR), y = new Float32Array(n); let h = 1e-6;
  for (const [t0, d, f, g] of osat) { let p = 0; const a = Math.round(t0 * SR), L = Math.round(d * SR); for (let i = 0; i < L && a + i < n; i++) { const u = i / L; p += 2 * Math.PI * f(u) / SR; let v = 0; sarja.forEach((k, j) => { v += k * Math.sin(p * (j + 1)); }); y[a + i] += v * g(u); } }
  for (const v of y) h = Math.max(h, Math.abs(v)); for (let i = 0; i < n; i++) y[i] *= .7 / h;
  return puskuri([y]);
}
const kaari = u => Math.sin(Math.PI * u) ** .7;

// Lintulajit; jokaisesta lasketaan kolme erilaista säettä
const SAKEITA = 3;
const LINNUT = {
  talitiainen: r => { const n = 3 + r() * 3 | 0, a = 4300 + 600 * r(), b = a * (.72 + .08 * r()), T = .29 + .1 * r(); return liuku(n * T + .2, [...Array(n).keys()].flatMap(i => [[i * T, T * .33, () => a, kaari], [i * T + T * .42, T * .4, () => b, kaari]])); },
  peippo: r => { const n = 9 + r() * 4 | 0, a = 4900 + 500 * r(), k = .125 + .02 * r(), L = n * (k - n * .0014); return liuku(L + .5, [...Array(n).keys()].map(i => [i * (k - i * .0028), .09, u => a - i * 220 + 1100 * (1 - u) * (1 - u), u => kaari(u) * (.5 + i * .05)]).concat([[L, .13, u => 2500 + 1700 * u, kaari], [L + .14, .2, u => a - 500 - 2300 * u, kaari]])); },
  varpunen: r => { let t = 0; const l = []; for (let i = 0; i < 3 + r() * 4; i++) { const a = 3000 + 700 * r(), b = 900 + 900 * r(); l.push([t, .07 + .05 * r(), u => a + b * Math.sin(Math.PI * u) + 260 * Math.sin(40 * u + i), kaari]); t += .2 + .3 * r(); } return liuku(t + .2, l, [1, .25]); },
  mustarastas: r => { let t = 0; const l = []; for (let i = 0; i < 4 + r() * 4; i++) { const a = 1700 + 900 * r(), b = (r() - .5) * 900, c = r() < .3 ? 160 : 0, d = .14 + .26 * r(); l.push([t, d, u => a + b * u + c * Math.sin(22 * u), kaari]); t += d + .03 + .08 * r(); } l.push([t, .22, u => 3600 + 900 * Math.sin(50 * u), u => .35 * kaari(u)]); return liuku(t + .3, l, [1, .12]); },
};
// Riitelevät lokit ja naakat: äänten kesto, väli, kaari ja yläsävelet on mitattu äänitteistä (lokit tappelevat leivästä, Wikimedia Commons)
const RIITA = {
  ga: (n, k) => () => liuku(n * .147 + .15, [...Array(n).keys()].map(i => [i * .147, .075, u => k * 395 * (.88 + .16 * Math.sin(Math.PI * u)), u => kaari(u) * (1 - .35 * Math.abs(i / n - .4))]), [.25, .7, 1, .9, .6, .35, .2]),
  kjau: (n, k) => () => liuku(n * .4 + .2, [...Array(n).keys()].map(i => [i * .4 + .03 * (i % 2), .19, u => k * 480 * (.8 + .22 * Math.sin(Math.PI * u) ** .7), kaari]), [.2, 1, .6, .35, .25, .15, .1]),
  parkaisu: k => () => liuku(.8, [[0, .58, u => k * 560 * (.8 + .5 * Math.sin(Math.PI * u ** .8)) * (1 + .012 * Math.sin(u * 210)), u => Math.min(1, u * 9) * (1 - u) ** .5]], [.25, 1, .45, .4, .3, .25, .15]),
};
const naakka = (n, k) => () => liuku(n * .255 + .1, [...Array(n).keys()].map(i => [i * .255, .14, u => k * (610 + 75 * Math.sin(Math.PI * Math.min(1, u * 1.5)) - 70 * u), u => Math.min(1, u * 16) * (1 - u) ** .9]), [.15, 1, .4, .9, .35, .3, .15]);   // lyhyt "kjak"
const lokki = (n, k) => () => liuku(n * .42 + .3, [...Array(n).keys()].map(i => [i * .42, .3 + .04 * (n - i), u => k * (820 + 520 * Math.sin(Math.PI * Math.min(1, u * 1.35 + .12)) - 90 * u), u => kaari(u) * (1 - .5 * i / n)]), [.8, 1, .75, .5, .3, .18]);

const KERRAT = {
  kolahdus() { const r = arpa(3); return kerta(.32, t => S(75, t) * H(t, .07) * 1.1 + S(107, t) * H(t, .06) + S(183, t) * H(t, .05) * .9 + S(215, t) * H(t, .05) * .8 + S(376, t) * H(t, .035) * .8 + S(1162, t) * H(t, .012) * .4 + (r() - .5) * 1.8 * H(t, .008)); },
  // kuljettajan kello: kaksi lyöntiä teräskupuun
  kello: () => kerta(1.5, t => [0, .25].reduce((s, t0, i) => { const u = t - t0; return u < 0 ? s : s + (i ? .9 : 1) * (S(1180, u) * H(u, .3) + .8 * S(1187, u) * H(u, .26) + .62 * S(2460, u) * H(u, .16) + .4 * S(3930, u) * H(u, .09) + .25 * S(5400, u) * H(u, .05)); }, 0)),
  ovimoottori() { const r = arpa(5); let a = 0, b = 0; return kerta(1.15, t => { a += (r() - .5 - a) * .22; b += (a - b) * .12; const u = Math.min(1, t / .95), k = Math.min(1, u / .12, (1 - u) / .1), m = 118 + 62 * Math.sin(Math.PI * Math.min(1, u * 1.1)); return (t < .95 ? Math.max(0, k) * (S(m, t) * .16 + S(m * 2.02, t) * .1 + (a - b) * 1.3 + b * 1.2) : 0) + (t > .93 ? (t - .93 < .22 ? 1 : 0) * (S(92, t - .93) * H(t - .93, .035) + S(210, t - .93) * H(t - .93, .025) * .6 + (r() - .5) * H(t - .93, .012)) : 0); }); },
  merkkiaani: () => kerta(.62, t => [[0, 1046], [.16, 1318]].reduce((s, [a, f]) => t < a ? s : s + (S(f, t - a) + .2 * S(f * 2, t - a)) * H(t - a, .13), 0)),
  varoitus: () => kerta(2.9, t => { const u = t % .3; return u < .15 ? (S(2150, t) + .3 * S(850, t)) * Math.min(1, u / .006, (.15 - u) / .006) : 0; }),
  kuulutus: () => kerta(1.9, t => [[0, 784], [.42, 587]].reduce((s, [a, f]) => { const u = t - a; return u < 0 ? s : s + Math.min(1, u / .012) * (S(f, u) * H(u, .5) + .28 * S(f * 2, u) * H(u, .28) + .1 * S(f * 3, u) * H(u, .15)); }, 0)),
  stopnappi: () => kerta(.7, t => (S(1568, t) + .3 * S(3136, t)) * H(t, .16)),
  jarrulukko() { const r = arpa(9); return kerta(.7, t => S(64, t) * H(t, .05) * 1.2 + S(148, t) * H(t, .03) + S(520, t) * H(t, .012) * .5 + (r() - .5) * (.9 * H(t, .01) + (t > .05 ? .22 * H(t - .05, .16) : 0))); },
  askel() { const r = arpa(11); let a = 0; return kerta(.14, t => { a += (r() - .5 - a) * .35; return a * (H(t, .009) * 1.6 + (t > .055 ? H(t - .055, .012) * .9 : 0)) + S(155, t) * H(t, .012) * .25; }); },
  // kirkonkello: hyrinä, isku, terssi, kvintti ja oktaavi; soiva sävel on arvio
  kirkonkello: () => kerta(6.5, t => [[.5, .55, 3.2], [1, 1, 2.1], [1.19, .75, 1.7], [1.5, .4, 1.2], [2, .95, 1.1], [2.52, .35, .7], [2.99, .45, .55], [4.03, .3, .35], [5.3, .16, .2]].reduce((s, [k, a, tau]) => s + a * S(207 * k, t) * H(t, tau), 0)),
  riita1: RIITA.ga(7, 1), riita2: RIITA.kjau(4, 1), riita3: RIITA.parkaisu(1), riita4: RIITA.ga(5, 1.1), riita5: RIITA.kjau(3, 1.12),
  naakka1: naakka(1, 1), naakka2: naakka(2, 1.08), naakka3: naakka(3, .95),
  lokki1: lokki(3, 1), lokki2: lokki(5, 1.12), lokki3: lokki(1, .92),
  ...Object.fromEntries(Object.entries(LINNUT).flatMap(([nimi, f], i) => Array.from({ length: SAKEITA }, (_, k) => [nimi + k, () => f(arpa(100 * i + 17 * k + 3))]))),
};
export const LINTUSAKEET = Object.keys(LINNUT).flatMap(nimi => Array.from({ length: SAKEITA }, (_, k) => nimi + k));

// Kaikki ainekset yksi kerrallaan, jotta sivu ei jähmety laskennan ajaksi
export async function teeAinekset() {
  const a = {}, tyot = [];
  for (const [i, [nimi, l]] of Object.entries(JAKAUMAT).entries()) tyot.push([nimi, () => kohina(jakauma(l), 21 + i, nimi === 'kaupunki' || nimi === 'lehdet' ? 2 : 1)]);
  tyot.push(['kirskunta', () => kohina(viivat([[1162, 6, 1], [1118, 5, .35], [2326, 9, .5], [3490, 12, .22], [4655, 14, .1]]), 71)], ['sorina', () => sorina(5)], ...Object.entries(KERRAT), ...Object.entries(HUUDOT));
  for (const [nimi, f] of tyot) { a[nimi] = f(); await new Promise(r => setTimeout(r)); }
  return a;
}
