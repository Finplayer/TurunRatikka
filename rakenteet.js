// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Radan rakenteet 160 m:n lohkoina: kiskot ja pinta, sillat, laiturit, pylväät, ajolanka ja Varissuon alikulku.
import * as THREE from 'three';
import { haarasivu, RAIDELEVEYS, RAIDEVALI, raidesivu, VAIHTEET, VALIVAIHTEET } from './ajo.js';
import { Kasa, PINTA, vapauta } from './aineet.js';
import { teeKadut } from './kadut.js';
import { teeKampussilta } from './kampussilta.js';
import { valaise } from './valot.js';

const YLOS = [0, 1, 0], LOHKO = 160, NAKYVA = 900, PUOLI = RAIDEVALI / 2, SISA = RAIDELEVEYS / 2;
const REUNA = 3.02;                    // radan pinnan reuna radan keskeltä
const LAITURI = { reuna: 2.97, leveys: 2.9, korkeus: .28, pituus: 42, luiska: 3.2 };
const KANNATIN = .75;                  // kannatinlangan korkeus ajolangasta pylvään kohdalla
const TIENKAITEET = [[9690, 9709, 18.45]];   // tien kansi: koe/tee_koko_reitti.py TIEN_KANNET
const VARI = { teras: '#c3c6c6', uurre: '#17181a', kumi: '#2b2c2e', betoni: '#aaa69d', graniitti: '#b7b3aa', asfaltti: '#6a6b6d', nupu: '#8d8880', nurmi: '#53662f', pylvas: '#39474a', kaide: '#4b5759', valkoinen: '#e6e4dc', puu: '#a9794c' };

// Poikkileikkaus: [d0, h0, d1, h1, väri, pinta] radan keskeltä oikealle, korkeus kiskon selästä
function poikkileikkaus(laji) { // 0 asfaltti, 1 nupukivi, 2 nurmi, 3 suojatie
  const ulos = [], pohja = [[VARI.asfaltti, PINTA.asfaltti], [VARI.nupu, PINTA.nupukivi], [VARI.nurmi, PINTA.nurmi], [VARI.asfaltti, PINTA.asfaltti]][laji];
  const h = laji === 2 ? -.018 : -.005, kumi = laji === 2 ? .06 : .026;
  const pinta = (a, b) => {
    if (laji !== 3) { ulos.push([a, h, b, h, ...pohja]); return; }
    for (let d = Math.floor(a / .5) * .5; d < b - 1e-6; d += .5) { // valkoiset juovat 0,5 m välein
      const p = Math.max(a, d), q = Math.min(b, d + .5);
      if (q - p > .005) ulos.push([p, h, q, h, ...(Math.round(d / .5) % 2 ? [VARI.valkoinen, PINTA.asfaltti] : pohja)]);
    }
  };
  for (const t of [-PUOLI, PUOLI]) {
    const kisko = m => { // m = -1 vasen, 1 oikea kisko; uurre raiteen sisäpuolella
      const x = v => t + m * v, sivu = (a, b, ha, hb, ...q) => ulos.push(m > 0 ? [x(a), ha, x(b), hb, ...q] : [x(b), hb, x(a), ha, ...q]);
      sivu(SISA - .056 - kumi, SISA - .056, h, -.002, VARI.kumi, 0);
      sivu(SISA - .056, SISA - .042, 0, 0, VARI.teras, PINTA.teras);
      sivu(SISA - .042, SISA, -.012, -.012, VARI.uurre, 0);
      sivu(SISA, SISA + .056, 0, 0, VARI.teras, PINTA.teras);
      sivu(SISA + .056, SISA + .056 + kumi, -.002, h, VARI.kumi, 0);
    };
    kisko(-1); kisko(1);
    pinta(t - SISA + .056 + kumi, t + SISA - .056 - kumi);
    const uloin = SISA + .056 + kumi;
    pinta(t < 0 ? -REUNA + .14 : 0, t - uloin);
    pinta(t + uloin, t < 0 ? 0 : REUNA - .14);
  }
  for (const m of [-1, 1]) {
    const reunus = [m * (REUNA - .14), -.003, m * REUNA, -.003], alas = [m * REUNA, -.003, m * REUNA, -.5];
    ulos.push([...(m > 0 ? reunus : [reunus[2], reunus[3], reunus[0], reunus[1]]), VARI.graniitti, PINTA.graniitti]);
    ulos.push([...(m > 0 ? alas : [alas[2], alas[3], alas[0], alas[1]]), VARI.graniitti, PINTA.betoni]);
  }
  return ulos;
}

// Langat: jokainen väli on kameraan kääntyvä nauha, joka ei ohene alle pikselin vaan himmenee
function lanka_aine() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uPikseli: { value: .001 }, uVari: { value: new THREE.Color('#2c3133').convertLinearToSRGB() } }]),
    vertexShader: `attribute vec3 suunta; attribute vec2 leveys; uniform float uPikseli; varying float vPeitto;
      #include <fog_pars_vertex>
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.); vec3 d = normalize((modelViewMatrix * vec4(suunta, 0.)).xyz), n = normalize(cross(d, normalize(mvPosition.xyz)));
        float pienin = -mvPosition.z * uPikseli, w = max(leveys.y, pienin); vPeitto = clamp(leveys.y / max(pienin, 1e-5), .3, 1.);
        mvPosition.xyz += n * w * leveys.x; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform vec3 uVari; varying float vPeitto;
      #include <fog_pars_fragment>
      void main() { gl_FragColor = vec4(uVari, vPeitto);
        #include <fog_fragment>
      }`,
  });
}
class Langat {
  constructor() { this.p = []; this.s = []; this.l = []; this.i = []; }
  vali(a, b, r = .008) {
    const o = this.p.length / 3, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    for (const [q, m] of [[a, -1], [a, 1], [b, 1], [b, -1]]) { this.p.push(...q); this.s.push(...d); this.l.push(m, r); }
    this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  verkko(aine) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('suunta', new THREE.Float32BufferAttribute(this.s, 3)); g.setAttribute('leveys', new THREE.Float32BufferAttribute(this.l, 2)); g.setIndex(this.i);
    const m = new THREE.Mesh(g, aine); m.renderOrder = 2; return m;
  }
}

function kyltti(nimi, lev, kork, piirra) {
  const c = document.createElement('canvas'); c.width = lev; c.height = kork; piirra(c.getContext('2d'), lev, kork, nimi);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const mahduta = (x, teksti, koko, lev) => { do x.font = `600 ${koko}px "Trebuchet MS", system-ui, sans-serif`; while (x.measureText(teksti).width > lev && --koko > 12); };
const nimikyltti = nimi => kyltti(nimi, 1024, 128, (x, w, h) => { x.fillStyle = '#1d3438'; x.fillRect(0, 0, w, h); x.fillStyle = '#e9a13b'; x.fillRect(0, 0, 118, h); x.fillStyle = '#1d3438'; x.textAlign = 'center'; x.textBaseline = 'middle'; mahduta(x, '1', 92, 90); x.fillText('1', 59, h / 2 + 5); x.fillStyle = '#f6f4ec'; x.textAlign = 'left'; mahduta(x, nimi, 80, w - 170); x.fillText(nimi, 148, h / 2 + 5); });
const aikanaytto = suunta => kyltti(suunta, 512, 128, (x, w, h) => { x.fillStyle = '#0c0f10'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffb340'; x.textBaseline = 'middle'; for (const [y, min] of [[36, '2 min'], [92, '9 min']]) { x.textAlign = 'left'; mahduta(x, `1 ${suunta}`, 40, 330); x.fillText(`1 ${suunta}`, 18, y); x.textAlign = 'right'; mahduta(x, min, 40, 130); x.fillText(min, w - 18, y); } });

export function teeRakenteet(renderer, scene, d, rata, aineet, katuylitykset = []) {
  const profiilit = [0, 1, 2, 3].map(poikkileikkaus), langat = lanka_aine();
  const lasi = new THREE.MeshStandardMaterial({ color: '#a9bcc0', transparent: true, opacity: .26, roughness: .04, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.3 });
  const valo = new THREE.MeshBasicMaterial({ color: '#fff4dd', toneMapped: false });
  const P = (s, sivu, h) => { const q = rata.kohta(s, sivu); q[1] += h; return q; };
  const suojatiet = [...d.pysakit.flatMap(({ m }) => [[m - 28.5, m - 25], [m + 25, m + 28.5]]).filter(([a, b]) => a > 2 && b < rata.pituus - 2), ...(d.katu?.suojatiet ?? []), ...katuylitykset];
  const vaihteet = [...[1, -1].map(q => ({ a: VAIHTEET[q][0], b: VAIHTEET[q][1], sivu: s => raidesivu(s, q) })), ...VALIVAIHTEET.map(h => ({ ...h, sivu: s => haarasivu(s, h) }))];
  const pinnalla = s => d.pinnat.find(([a, b]) => s >= a && s < b)?.[2] ?? 0;
  const vaihdealueet = vaihteet.filter(({ a }) => a < 200 || pinnalla(a) !== 1).map(({ a, b }) => [a - 3, b + 3]);   // vaihteen kohdalla on asfaltti, ei nurmea
  const rajat = [...new Set([0, rata.pituus, ...d.pinnat.flat().filter((v, i) => i % 3 < 2), ...suojatiet.flat(), ...vaihdealueet.flat()])].sort((a, b) => a - b);
  const lajissa = s => suojatiet.some(([a, b]) => s > a && s < b) ? 3 : vaihdealueet.some(([a, b]) => s > a && s < b) ? 0 : pinnalla(s);
  const kaarre = s => { const a = rata.suunta(s - 4), b = rata.suunta(s + 4); return Math.abs(a[0] * b[1] - a[1] * b[0]) / 8; };
  function askeleet(a, b) { // tiheä jako kaarteissa, harva suoralla
    const l = [a];
    for (let s = a; s < b - .01;) { s = Math.min(b, s + (kaarre(s + 1) > 1 / 350 ? 1 : 3)); if (b - s < .6) s = b; l.push(s); }
    return l;
  }
  const kadut = teeKadut(d, rata, askeleet), kampussilta = teeKampussilta({ rata, P, askeleet, pylvaat: d.pylvaat });
  // nauha radan suuntaan: poikkileikkauksen jana [d0, h0] -> [d1, h1], normaali vasemmalle janan suunnasta eli ylös, kun d kasvaa
  function nauha(k, l, a0, [d0, h0, d1, h1, vari, laji], korkeus = () => 0) {
    const dd = d1 - d0, dh = h1 - h0, n = Math.hypot(dd, dh) || 1, pysty = Math.abs(dh) > Math.abs(dd);
    let ed = null;
    for (const s of l) {
      const [tx, tz] = rata.suunta(s), k0 = korkeus(s), nor = [-(-tz) * dh / n, dd / n, -tx * dh / n];
      const nyt = { a: P(s, d0, h0 + k0), b: P(s, d1, h1 + k0), nor, ua: [pysty ? h0 : d0, s - a0], ub: [pysty ? h1 : d1, s - a0] };
      if (ed) k.nelio(ed.a, ed.b, nyt.b, nyt.a, vari, laji, [ed.ua, ed.ub, nyt.ub, nyt.ua], [ed.nor, ed.nor, nyt.nor, nyt.nor]);
      ed = nyt;
    }
  }
  const kanta = s => { const [tx, tz] = rata.suunta(s); return { T: k => [tx * k, 0, tz * k], R: k => [-tz * k, 0, tx * k], Y: k => [0, k, 0], kulma: Math.atan2(-tz, tx) }; };

  function pinta(k, a, b) {
    const v = [a, ...rajat.filter(r => r > a && r < b), b];
    for (let i = 1; i < v.length; i++) { const l = askeleet(v[i - 1], v[i]); for (const q of profiilit[lajissa((v[i - 1] + v[i]) / 2)]) nauha(k, l, a, q); }
  }

  // Vaihde: raiteelta toiselle kulkevat kiskot päätepysäkkien lähellä ja kolmessa kohdassa reitin varrella. Päällä ovat vielä kaikkien kiskojen uurteet, jotta risteykset näyttävät oikeilta.
  function vaihde(k, l, { a, b, sivu }) {
    const M = Array.from({ length: Math.round((b - a) * 2) + 1 }, (_, i) => a + i / 2);
    const juova = (x, y, h, vari, laji = 0, keski = sivu) => {
      let ed = null;
      for (const s of M) { const o = keski(s), nyt = [P(s, o + x, h), P(s, o + y, h), s - a]; if (ed) k.nelio(ed[0], ed[1], nyt[1], nyt[0], vari, laji, [[x, ed[2]], [y, ed[2]], [y, nyt[2]], [x, nyt[2]]], [YLOS, YLOS, YLOS, YLOS]); ed = nyt; }
    };
    const levea = (m, x, y, ...q) => juova(Math.min(m * x, m * y), Math.max(m * x, m * y), ...q);
    for (const m of [-1, 1]) {
      levea(m, SISA - .082, SISA + .082, .002, VARI.kumi);
      levea(m, SISA - .056, SISA + .056, .004, VARI.teras, PINTA.teras);
    }
    for (const m of [-1, 1]) for (const keski of [sivu, () => -PUOLI, () => PUOLI]) levea(m, SISA - .042, SISA, .006, VARI.uurre, 0, keski);
    for (const [s, e] of [[a + 1.2, 1], [b - 1.2, -1]]) { // kääntölaitteen kansi kielien kärjessä
      const { T, R, Y } = kanta(s), o = sivu(s); k.laatikko(P(s, o, .004), T(.42), Y(.006), R(.36), '#5d6263', PINTA.teras);
      k.laatikko(P(s + e * .9, o, .004), T(.16), Y(.005), R(SISA - .1), '#4c5152', PINTA.teras);
    }
    for (let i = 4; i < M.length; i += 4) l.vali(P(M[i - 4], sivu(M[i - 4]), rata.lanka(M[i - 4])), P(M[i], sivu(M[i]), rata.lanka(M[i])), .008);   // ajolanka samaa reittiä
  }

  function silta(k, [a, b, leveys, alus]) {
    const w = leveys / 2, l = askeleet(a, b), paksu = alus === 'katu' ? .8 : 1.35, syvyys = { katu: 6, joki: 9 }[alus];
    for (const m of [-1, 1]) {
      const r = (d0, h0, d1, h1, ...q) => m > 0 ? [d0, h0, d1, h1, ...q] : [-d1, h1, -d0, h0, ...q];
      nauha(k, l, a, r(REUNA, w > 10 ? -.12 : -.02, w - .3, w > 10 ? -.12 : -.02, VARI.betoni, PINTA.laatta));   // leveällä sillalla katu tulee kannen päälle
      nauha(k, l, a, r(w - .3, .12, w, .12, VARI.graniitti, PINTA.betoni));
      nauha(k, l, a, m > 0 ? [w - .3, -.02, w - .3, .12, VARI.graniitti, PINTA.betoni] : [-w + .3, .12, -w + .3, -.02, VARI.graniitti, PINTA.betoni]);
      nauha(k, l, a, r(w, .12, w, -paksu, VARI.betoni, PINTA.betoni));
      // kaide: tolpat 2 m välein, käsijohde ja kaksi johdetta
      const n = Math.max(2, Math.round((b - a) / 2)), o = m * (w - .15);
      for (let i = 0; i <= n; i++) { const s = a + (b - a) * i / n; k.putki(P(s, o, .1), P(s, o, 1.18), .025, .025, VARI.kaide, 0, 5); }
      for (const [h, p] of [[1.2, .035], [.82, .014], [.46, .014]]) for (let i = 0; i < n; i++) k.putki(P(a + (b - a) * i / n, o, h), P(a + (b - a) * (i + 1) / n, o, h), p, p, VARI.kaide, 0, 5);
      for (const [s, e] of [[a, -1], [b, 1]]) { // siipimuuri kannen jatkeena
        const L = askeleet(e < 0 ? s - 5 : s, e < 0 ? s : s + 5);
        nauha(k, L, a, r(w - .3, .12, w, .12, VARI.graniitti, PINTA.betoni)); nauha(k, L, a, r(w, .12, w, -syvyys, VARI.betoni, PINTA.betoni));
        nauha(k, L, a, m > 0 ? [w - .3, -.4, w - .3, .12, VARI.graniitti, PINTA.betoni] : [-w + .3, .12, -w + .3, -.4, VARI.graniitti, PINTA.betoni]);
      }
    }
    nauha(k, l, a, [w, -paksu, -w, -paksu, '#8f8b84', PINTA.betoni]);
    for (const [s, e] of [[a, 1], [b, -1]]) { // maatuki
      const q = [P(s, -w, -syvyys), P(s, w, -syvyys), P(s, w, -.1), P(s, -w, -.1)];
      if (e > 0) k.nelio(q[1], q[0], q[3], q[2], VARI.betoni, PINTA.betoni); else k.nelio(...q, VARI.betoni, PINTA.betoni);
    }
  }
  function pilari(k, [s, sivu, maa]) { // Joukahaisensillan pyöreät pilarit laatan alapintaan
    const p = P(s, sivu, -1.45);
    k.putki([p[0], maa - .8, p[2]], [p[0], p[1] + .02, p[2]], .62, .62, VARI.betoni, PINTA.betoni, 18);
  }

  function alikulku(k, valot, [a, b, w, h]) { // rata kauppakeskuksen alla
    const l = askeleet(a, b), betoni = '#8e8a83';
    nauha(k, l, a, [w, h, w, -.4, betoni, PINTA.betoni].map((v, i) => i === 1 ? -.4 : i === 3 ? h : v));
    nauha(k, l, a, [-w, h, -w, -.4, betoni, PINTA.betoni]);
    nauha(k, l, a, [w, h - .05, -w, h - .05, '#77746f', PINTA.betoni]);
    for (let s = a + 3; s < b - 2; s += 8) {
      const { T, R, Y } = kanta(s);
      k.laatikko(P(s, 0, h - .3), T(.22), Y(.26), R(w), '#807c76', PINTA.betoni);
      for (const x of [-6.3, 6.3]) { k.putki(P(s, x, -.3), P(s, x, h - .5), .3, .3, '#9a958c', PINTA.betoni, 14); valot.laatikko(P(s + 4, x * .75, h - .16), T(1.5), Y(.05), R(.1), '#fff'); }
    }
  }

  const { reuna: LR, leveys: LL, korkeus: LH, pituus: LP, luiska } = LAITURI;
  function laituri(k, lasit, ryhma, { nimi, m }, puoli, maaranpaa) {
    const a = m - LP / 2, b = m + LP / 2, l = [...new Set([...askeleet(a, a + luiska), ...askeleet(a + luiska, b - luiska), ...askeleet(b - luiska, b)])];
    const kork = s => LH * Math.min(1, Math.max(0, s - a) / luiska, Math.max(0, b - s) / luiska);
    const r = (d0, h0, d1, h1, ...q) => puoli > 0 ? [d0, h0, d1, h1, ...q] : [-d1, h1, -d0, h0, ...q];
    const U = LR + LL, w = (x, h) => (s) => P(s, puoli * x, h);
    const pysty = (x, ulos, v, laji) => { // pystypinta laiturin pinnasta maahan
      let ed = null;
      for (const s of l) {
        const y = P(s, puoli * x, kork(s) + .001), z = P(s, puoli * x, -.3), n = kanta(s).R(puoli * ulos), nyt = [z, y, n, s - a];
        if (ed) { const q = [ed[0], nyt[0], nyt[1], ed[1]], u = [[ed[3], 0], [nyt[3], 0], [nyt[3], .5], [ed[3], .5]], e = [ed[2], nyt[2], nyt[2], ed[2]]; if (puoli * ulos < 0) k.nelio(q[1], q[0], q[3], q[2], v, laji, [u[1], u[0], u[3], u[2]], [e[1], e[0], e[3], e[2]]); else k.nelio(...q, v, laji, u, e); }
        ed = nyt;
      }
    };
    pysty(LR, -1, '#a9a59c', PINTA.betoni); pysty(U, 1, '#a9a59c', PINTA.betoni);
    nauha(k, l, a, r(LR, 0, LR + .32, 0, '#d9d5cb', PINTA.graniitti), kork);
    nauha(k, l, a, r(LR + .32, 0, LR + .62, 0, '#efe9d6', PINTA.ohjaus), kork);
    nauha(k, l, a, r(LR + .62, 0, U - .15, 0, '#a7a29a', PINTA.laatta), kork);
    nauha(k, l, a, r(U - .15, 0, U, 0, '#c2beb4', PINTA.graniitti), kork);
    // katos neljässä osassa kaarteen mukaan
    const taka = U - .42, etu = U - 2.05, H = LH + 2.62, osia = 4, vali = 2.4, alku = m - osia * vali / 2;
    for (let i = 0; i <= osia; i++) {
      const s = alku + i * vali, { T, R, Y } = kanta(s);
      k.laatikko(w(taka, LH + 1.3)(s), T(.035), Y(1.32), R(.05), VARI.pylvas);
      k.laatikko(P(s, puoli * (taka + etu) / 2, H - .06), T(.035), Y(.06), R((taka - etu) / 2 + .05), VARI.pylvas);
    }
    for (let i = 0; i < osia; i++) {
      const s = alku + (i + .5) * vali, { T, R, Y } = kanta(s), L = vali / 2 + .02;
      k.laatikko(P(s, puoli * (taka + etu) / 2, H + .04), T(L), Y(.045), R((taka - etu) / 2 + .22), '#48565a');
      k.laatikko(P(s, puoli * (taka + etu) / 2, H - .012), T(L), Y(.01), R((taka - etu) / 2 + .16), VARI.puu, PINTA.lauta);
      const t = [T(vali / 2 - .06), Y(.98)], o = w(taka, LH + 1.32)(s), q = (x, y) => [o[0] + t[0][0] * x, o[1] + t[1][1] * y, o[2] + t[0][2] * x];
      lasit.nelio(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), '#ffffff');
      k.laatikko(w(taka, LH + .3)(s), T(L), Y(.03), R(.025), VARI.pylvas); k.laatikko(w(taka, LH + 2.32)(s), T(L), Y(.03), R(.025), VARI.pylvas);
      if (i && i < 3) { // penkki
        for (const x of [-.13, 0, .13]) k.laatikko(P(s, puoli * (taka - .42 + x), LH + .46), T(L - .1), Y(.022), R(.055), VARI.puu, PINTA.puu);
        for (const x of [-.8, .8]) k.laatikko(P(s + x, puoli * (taka - .42), LH + .22), T(.03), Y(.22), R(.17), VARI.pylvas);
      }
    }
    for (const x of [-1, 1]) { // lasinen päätyseinä
      const s = m + x * osia * vali / 2, A = P(s, puoli * (taka - 1.1), LH + .34), B = P(s, puoli * taka, LH + .34), C = P(s, puoli * taka, LH + 2.3), D = P(s, puoli * (taka - 1.1), LH + 2.3);
      lasit.nelio(A, B, C, D, '#ffffff'); k.putki(P(s, puoli * (taka - 1.1), LH), P(s, puoli * (taka - 1.1), H - .06), .022, .022, VARI.pylvas, 0, 6);
    }
    const kyltit = [];
    const taulu = (s, x, h, lev, kork, kuva, kaanto) => { // kaksipuolinen levy; kaanto 0 = radan suuntainen
      const { kulma } = kanta(s), o = P(s, puoli * x, h);
      for (const e of [0, 1]) { const v = new THREE.Mesh(new THREE.PlaneGeometry(lev, kork), kuva); v.position.fromArray(o); v.rotation.y = kulma + kaanto + e * Math.PI; v.translateZ(.045); kyltit.push(v); }
    };
    const levy = (kuva, lisa = {}, oma = '0.') => { const aine = valaise(new THREE.MeshStandardMaterial({ map: kuva, roughness: .5, ...lisa }), { oma: `diffuseColor.rgb * ${oma}` }); aine.userData.oma = [kuva]; return aine; };
    const nimet = levy(nimikyltti(nimi), {}, '1.1'), ajat = levy(aikanaytto(maaranpaa), { emissiveMap: null });
    ajat.emissive.set('#ffffff'); ajat.emissiveMap = ajat.map; ajat.emissiveIntensity = 1.1;
    // nimi katoksen otsassa ja pysäkkitolppa laiturin etupäässä
    { const s = m, { T, R, Y } = kanta(s); k.laatikko(P(s, puoli * (etu - .22), H + .02), T(1.3), Y(.15), R(.04), VARI.pylvas); taulu(s, etu - .22, H + .02, 2.4, .27, nimet, 0); }
    { const s = m + puoli * (LP / 2 - luiska - 1.2), x = U - .75, { T, R, Y } = kanta(s);
      k.putki(P(s, puoli * x, LH), P(s, puoli * x, LH + 3.25), .05, .05, VARI.pylvas, 0, 10);
      k.laatikko(P(s, puoli * x, LH + 3.02), T(.04), Y(.14), R(.92), VARI.pylvas); taulu(s, x, LH + 3.02, 1.76, .22, nimet, Math.PI / 2);
      k.laatikko(P(s, puoli * x, LH + 2.6), T(.045), Y(.2), R(.7), '#1b2022'); taulu(s, x, LH + 2.6, 1.32, .33, ajat, Math.PI / 2);
      k.laatikko(P(s, puoli * x, LH + 1.35), T(.03), Y(.42), R(.3), '#dcdad2'); }
    { const s = m - puoli * (osia * vali / 2 + 1.3), x = U - .6; k.putki(P(s, puoli * x, LH), P(s, puoli * x, LH + .82), .2, .22, '#55615f', 0, 14, true); }
    // kaide laiturin takareunassa
    for (let s = a + luiska; s < b - luiska - .5; s += 2) if (Math.abs(s + 1 - m) > osia * vali / 2 + .6) {
      const e = Math.min(b - luiska, s + 2), x = U - .1;
      for (const h of [.55, 1.02]) k.putki(P(s, puoli * x, LH + h), P(e, puoli * x, LH + h), .02, .02, VARI.kaide, 0, 5);
      for (const q of [s, e]) k.putki(P(q, puoli * x, LH), P(q, puoli * x, LH + 1.02), .022, .022, VARI.kaide, 0, 5);
    }
    ryhma.add(...kyltit);
  }

  // Pylväät: varsi ulottuu molempien raiteiden yli tai kaksi pylvästä kannattaa poikkivaijeria
  const tuet = [...new Set(d.pylvaat.map(p => p[0]))].sort((a, b) => a - b);
  function pylvas(k, l, [s, vasen, laji], pari) {
    const sivu = -vasen, h = rata.lanka(s) + KANNATIN, y0 = -.4, yla = Math.max(7, h + .75), m = Math.sign(sivu);
    if (laji === 2) k.putki(P(s, sivu, h + .2), P(s, sivu, h + .75), .07, .07, VARI.pylvas, 0, 8, true);   // vaijeri kiinnittyy talon seinään
    else {
      k.putki(P(s, sivu, y0), P(s, sivu, yla), .13, .085, VARI.pylvas, 0, 12, true);
      k.putki(P(s, sivu, -.05), P(s, sivu, .16), .21, .19, '#2f3a3c', 0, 12, true);
    }
    const ripustin = t => { // ohjainvarsi pitää ajolangan paikallaan
      k.putki(P(s, t + m * .78, h - .02), P(s, t + m * .06, rata.lanka(s) + .05), .014, .012, '#5a6262', 0, 5);
      k.putki(P(s, t, h - .06), P(s, t, h + .06), .035, .035, '#6f4a35', 0, 8, true);
    };
    if (!laji) {
      const paa = -m * (PUOLI + .35);
      k.putki(P(s, sivu, h), P(s, paa, h + .03), .042, .03, VARI.pylvas, 0, 8);
      l.vali(P(s, sivu, yla - .08), P(s, -m * .5, h + .05), .009);
      [-PUOLI, PUOLI].forEach(ripustin);
    } else if (pari && m > 0) {
      const o = -pari[1];
      let ed = null;
      for (let i = 0; i <= 8; i++) { const t = i / 8, p = P(s, sivu + (o - sivu) * t, h + .55 - 2.2 * t * (1 - t)); if (ed) l.vali(ed, p, .009); ed = p; }
      l.vali(P(s, sivu, h - .02), P(s, o, h - .02), .009);
      [-PUOLI, PUOLI].forEach(ripustin);
    }
  }
  function ajolangat(l, a, b) {
    const kannatin = s => { // kannatinlanka roikkuu tukien välissä
      const i = tuet.findIndex(t => t > s), p = i > 0 ? tuet[i - 1] : -1, q = i >= 0 ? tuet[i] : -1, h = rata.lanka(s);
      if (p < 0 || q < 0 || h < 5.2 || q - p > 62) return h + .1;
      const u = (s - p) / (q - p); return h + KANNATIN - .52 * 4 * u * (1 - u) * Math.min(1, (q - p) / 38);
    };
    const n = Math.round((b - a) / 2);
    for (const t of [-PUOLI, PUOLI]) for (let i = 0; i < n; i++) {
      const s = a + (b - a) * i / n, e = a + (b - a) * (i + 1) / n;
      l.vali(P(s, t, rata.lanka(s)), P(e, t, rata.lanka(e)), .008);
      const k0 = kannatin(s), k1 = kannatin(e);
      l.vali(P(s, t, k0), P(e, t, k1), .007);
      if (i % 3 === 1 && k0 - rata.lanka(s) > .16) l.vali(P(s, t, rata.lanka(s)), P(s, t, k0), .004);
    }
  }

  const n = Math.ceil(rata.pituus / LOHKO), lohkot = Array.from({ length: n }, (_, i) => ({ a: i * LOHKO, b: Math.min(rata.pituus, (i + 1) * LOHKO), ryhma: null }));
  const paat = [d.pysakit[0].nimi, d.pysakit.at(-1).nimi];
  function rakenna(o) {
    const { a, b } = o, r = new THREE.Group(), keski = rata.kohta((a + b) / 2), k = new Kasa(), katu = new Kasa(), merkit = new Kasa(), lasit = new Kasa(), valot = new Kasa(), l = new Langat(), sisalla = s => s >= a && s < b;
    pinta(k, a, b);
    for (const q of vaihteet) if (sisalla(q.a)) vaihde(k, l, q);
    for (const q of d.sillat) if (q[3] !== 'rata' && sisalla(q[0])) silta(k, q);
    for (const [s0, s1, d0] of TIENKAITEET) if (sisalla(s0)) { // ajoradan kaide alikulun päällä
      const n = Math.round((s1 - s0) / 2), s = i => s0 + (s1 - s0) * i / n;
      for (let i = 0; i <= n; i++) k.putki(P(s(i), d0, -.1), P(s(i), d0, 1.12), .025, .025, VARI.kaide, 0, 5);
      for (const [h, p] of [[1.14, .035], [.76, .014], [.4, .014]]) for (let i = 0; i < n; i++) k.putki(P(s(i), d0, h), P(s(i + 1), d0, h), p, p, VARI.kaide, 0, 5);
    }
    kampussilta.piirra(k, valot, a, b);
    for (const q of d.pilarit) if (sisalla(q[0])) pilari(k, q);
    for (const q of d.tunnelit) if (sisalla(q[0])) alikulku(k, valot, q);
    for (const q of d.pysakit) if (sisalla(q.m)) for (const m of [-1, 1]) laituri(k, lasit, r, q, m, m > 0 ? paat[1] : paat[0]);
    d.pylvaat.forEach((q, i) => { if (sisalla(q[0])) pylvas(k, l, q, q[2] ? [d.pylvaat[i - 1], d.pylvaat[i + 1]].find(e => e && e[0] === q[0]) : null); });
    ajolangat(l, a, b);
    r.add(k.verkko(aineet.rakenne, keski), l.verkko(langat));
    kadut.piirra(katu, merkit, a, b);
    for (const [q, aine] of [[katu, aineet.rakenne], [merkit, aineet.merkki]]) if (q.i.length) { const m = q.verkko(aine, keski); m.castShadow = false; r.add(m); }
    if (lasit.i.length) { const m = lasit.verkko(lasi, keski); m.castShadow = false; m.renderOrder = 1; r.add(m); }
    if (valot.i.length) { const m = valot.verkko(valo, keski); m.castShadow = false; r.add(m); }
    r.traverse(q => { q.updateMatrixWorld(); q.matrixAutoUpdate = false; });
    o.ryhma = r; scene.add(r);
  }
  let jono = [];
  const koko = new THREE.Vector2();
  // katosten ja alikulun valot yökarttaan: x, maan korkeus, z, voima, säde
  const valopisteet = [
    ...kampussilta.valopisteet,
    ...d.pysakit.flatMap(({ m }) => [-1, 1].flatMap(p => [-3, 3].map(s => [...P(m + s, p * (LR + LL - 1.25), LH), 1.5, 9]))),
    ...d.tunnelit.flatMap(([a, b]) => Array.from({ length: Math.floor((b - a) / 8) }, (_, i) => [...P(a + 7 + i * 8, 0, 0), 1.3, 13])),
  ];
  return {
    kadut, valopisteet,
    yo(y) { langat.uniforms.uVari.value.set('#2c3133').lerp(new THREE.Color('#090c11'), y).convertLinearToSRGB(); },
    lanka_aine: langat,
    paivita(s) {
      const matka = o => Math.max(o.a - s, s - o.b, 0);
      for (const o of lohkot) if (o.ryhma && matka(o) > NAKYVA + 200) { vapauta(o.ryhma); o.ryhma = null; }
      jono = lohkot.filter(o => !o.ryhma && matka(o) < NAKYVA).sort((p, q) => matka(p) - matka(q));
      while (jono.length && matka(jono[0]) < 170) rakenna(jono.shift());
    },
    tyo() { if (!jono.length) return false; rakenna(jono.shift()); return true; }, // yksi lohko ruutua kohti
    kamera(k) { renderer.getDrawingBufferSize(koko); langat.uniforms.uPikseli.value = .62 * Math.tan(k.fov * Math.PI / 360) * 2 / koko.y; },
    valmis: () => !jono.length,
  };
}
