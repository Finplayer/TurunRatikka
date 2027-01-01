// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Suuttuneiden matkustajien huudot ja kuljettajan viheltely. Kaikki lasketaan koodilla, äänitteitä ei ole.
// Viheltely: Gubben Noak eli Ukko Nooa (C. M. Bellman, 1700-luku, ei tekijänoikeutta). Sävelet: Beskrivning av Svenska Folkdanser 1, nro 27 (runeberg.org).
import { arpa } from './aineet.js';

const SR = 22050, { sin, cos, exp, min, max, abs, PI, round, tanh } = Math;
function valmis(y, taso = .7) { // huippu = taso, päissä ei naksahdusta
  let h = 1e-6; const n = y.length; for (let i = 0; i < n; i++) { y[i] *= min(1, i / 60, (n - 1 - i) / 300); h = max(h, abs(y[i])); }
  const b = new AudioBuffer({ length: n, sampleRate: SR, numberOfChannels: 1 }); b.copyToChannel(y.map(v => v * taso / h), 0); return b;
}
const kohdassa = (l, t) => { let i = 0; while (i < l.length - 2 && l[i + 1][0] < t) i++; const [a, u] = l[i], [b, v] = l[i + 1], k = max(0, min(1, (t - a) / (b - a))), s = k * k * (3 - 2 * k); return u.map ? u.map((x, j) => x + (v[j] - x) * s) : u + (v - u) * s; };

// Ääniraon pulssi viiden formantin läpi. Huudossa rako on auki lyhyen ajan, joten yläsävelet ovat vahvat.
const VOK = { a: [780, 1250, 2550], e: [560, 1850, 2550], i: [360, 2200, 2900], o: [560, 900, 2500], y: [370, 1850, 2300], ö: [540, 1450, 2350], n: [270, 1250, 2300] };
function huuto({ kesto, savel, vokaalit, voima, henki = [[0, 0], [1, 0]], k = 1, kahea = .3, siemen }) {
  const n = round(kesto * SR), y = new Float32Array(n), r = arpa(siemen), z = new Float64Array(10), KAISTA = [95, 120, 170, 260, 320], B = new Float64Array(5), C = new Float64Array(5);
  const F = vokaalit.map(([t, v]) => [t, VOK[v]]); let ph = 0, jakso = 0, f = 200, varina = 1, sarma = 1;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    if (i % 64 === 0) { const q = kohdassa(F, t); [...q, 3500, 4500].forEach((g, j) => { const R = exp(-PI * KAISTA[j] * k / SR); B[j] = 2 * R * cos(2 * PI * min(g * k, SR * .47) / SR); C[j] = -R * R; }); f = kohdassa(savel, t); }
    ph += f * varina / SR; if (ph >= 1) { ph -= 1; jakso++; varina = 1 + (r() - .5) * .05 * (.4 + kahea); sarma = 1 - kahea * (jakso % 2 ? .45 : 0) - r() * .15 * kahea; }
    const x = ph / .46, kohina = r() - .5; let v = (x < 1 ? x * (2 - 3 * x) * sarma + kohina * .12 * kahea : kohina * .03) * kohdassa(voima, t) + kohina * .5 * kohdassa(henki, t);
    for (let j = 0; j < 5; j++) { const u = (1 - B[j] - C[j]) * v + B[j] * z[j * 2] + C[j] * z[j * 2 + 1]; z[j * 2 + 1] = z[j * 2]; z[j * 2] = u; v = u; }
    y[i] = v;
  }
  let e = 0, h = 1e-6; for (let i = 0; i < n; i++) { const v = y[i]; y[i] = v - e * .93; e = v; h = max(h, abs(y[i])); }   // huudossa yläsävelet ovat vahvemmat kuin puheessa
  for (let i = 0; i < n; i++) y[i] = tanh(y[i] / h * 1.8);
  return valmis(y);
}
const H = (a, b) => [[0, .9], [a, .8], [b, 0], [9, 0]];   // h-alku

// sävel tavuina: [nuotti puolisävelinä C:stä, pituus kahdeksasosina]
const NOOA = (A => [...A, ...[4, 4, 4, 4].map(s => [s, 1]), [7, 2], [5, 2], ...[2, 2, 2, 2].map(s => [s, 1]), [5, 2], [4, 2], ...A])([[0, 1], [0, 1], [0, 1], [4, 1], [2, 1], [2, 1], [2, 1], [5, 1], [4, 1], [4, 1], [2, 1], [2, 1], [0, 4]]);
function vihellys() {
  const T = .185, r = arpa(77), nuotit = []; let a = .03; for (const [s, l] of NOOA) { nuotit.push([a, l * T, 1046.5 * 2 ** ((s + (r() - .5) * .3) / 12)]); a += l * T; }
  const n = round((a + .1) * SR), y = new Float32Array(n); let p = 0, f = nuotit[0][2], g = 0, i0 = 0, z1 = 0, z2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR; while (i0 < nuotit.length - 1 && t >= nuotit[i0 + 1][0]) i0++;
    const [s, l, hz] = nuotit[i0], u = t - s, soi = u > 0 && u < l - (l > .3 ? .09 : .028) ? 1 : 0;
    f += (hz * (1 - .035 * exp(-u / .022)) - f) * .006; g += (soi * (1 - .25 * min(1, u / .5)) - g) * (soi ? .006 : .009);   // sävel liukuu paikalleen alhaalta
    const varina = l > .3 ? .008 * min(1, u / .25) : .002; p += 2 * PI * f * (1 + varina * sin(2 * PI * 5.6 * t)) / SR;
    const q = 2 * .985 * cos(2 * PI * f / SR), kohina = (r() - .5) * .07 + q * z1 - .97 * z2; z2 = z1; z1 = kohina;   // puhallus soi samalla korkeudella
    y[i] = g * (sin(p) + .05 * sin(2 * p) + .02 * sin(3 * p) + .1 * kohina);
  }
  return valmis(y);
}

export const HUUDOT = {
  huuto1: () => huuto({ siemen: 1, kesto: .72, savel: [[0, 225], [.16, 315], [.4, 290], [.72, 205]], vokaalit: [[0, 'e'], [.25, 'e'], [.45, 'i'], [.72, 'i']], voima: [[0, 0], [.07, 1], [.5, .9], [.72, 0]], henki: H(.05, .1) }),                    // hei!
  huuto2: () => huuto({ siemen: 2, kesto: .8, k: .95, kahea: .45, savel: [[0, 190], [.18, 262], [.45, 240], [.8, 165]], vokaalit: [[0, 'o'], [.35, 'o'], [.55, 'i'], [.8, 'i']], voima: [[0, 0], [.08, 1], [.58, .85], [.8, 0]], henki: H(.06, .11) }),   // hoi!
  huuto3: () => huuto({ siemen: 3, kesto: 1.05, k: .97, kahea: 1, savel: [[0, 170], [.25, 232], [.6, 215], [1.05, 140]], vokaalit: [[0, 'ö'], [1.05, 'ö']], voima: [[0, 0], [.1, 1], [.75, .8], [1.05, 0]], henki: [[0, 0], [.8, .03], [1.05, .25]] }),        // ööh, vanhempi mies
  huuto4: () => huuto({ siemen: 4, kesto: .78, k: 1.16, kahea: .2, savel: [[0, 370], [.2, 540], [.45, 495], [.78, 350]], vokaalit: [[0, 'e'], [.28, 'e'], [.5, 'i'], [.78, 'i']], voima: [[0, 0], [.07, 1], [.55, .9], [.78, 0]], henki: H(.05, .1) }),      // hei!, nainen
  huuto5: () => huuto({ siemen: 5, kesto: .85, kahea: .55, savel: [[0, 215], [.15, 265], [.34, 235], [.5, 325], [.85, 230]], vokaalit: [[0, 'n'], [.05, 'n'], [.12, 'o'], [.3, 'o'], [.36, 'n'], [.42, 'n'], [.49, 'y'], [.85, 'y']], voima: [[0, 0], [.03, .35], [.12, 1], [.28, .9], [.37, .3], [.42, .35], [.5, 1], [.74, .95], [.79, 0], [.85, 0]], henki: [[0, 0], [.8, 0], [.815, .7], [.85, 0]] }),   // no nyt!
  huuto6: () => huuto({ siemen: 6, kesto: 1, k: 1.14, kahea: .3, savel: [[0, 350], [.22, 450], [.42, 430], [.6, 545], [1, 340]], vokaalit: [[0, 'o'], [.36, 'o'], [.46, 'a'], [1, 'a']], voima: [[0, 0], [.06, .9], [.34, .9], [.38, 0], [.45, 0], [.49, 1], [.8, .9], [1, 0]], henki: [[0, 0], [.43, 0], [.45, .8], [.48, 0], [1, 0]] }),   // oota!, nainen
  vihellys,
};
