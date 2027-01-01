// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Pinnat ja aineet: kaikki kuviot piirretään ohjelmassa, joten peli ei lataa valokuvatekstuureja.
import * as THREE from 'three';
import { valaise } from './valot.js';

export const PINTA = { silea: 0, asfaltti: 1, nupukivi: 2, nurmi: 3, betoni: 4, laatta: 5, teras: 6, graniitti: 7, ohjaus: 8, tiili: 9, lauta: 10, pelti: 11, kivimuuri: 12, rappaus: 13, puu: 14, sepeli: 15, junarata: 16 };
// kuvion koko metreinä ja kiilto; sama järjestys kuin yllä
const KOKO = [2, 4, 2, 2.5, 4, 2, 1, 2, .6, 1.25, 1, 1, 4, 4, 1, 2, 2.4];
const KARHEUS = [.72, .95, .9, 1, .92, .88, .3, .8, .85, .92, .85, .62, .95, .95, .8, .98, .97];
const P = 512;

export function arpa(siemen) {
  let a = siemen >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// saumaton kohina: ruudukko toistuu kuvan leveydellä
function kohinakentta(ruutuja, siemen) {
  const r = arpa(siemen), g = Float32Array.from({ length: ruutuja * ruutuja }, r);
  return (x, y) => {
    const u = x * ruutuja, v = y * ruutuja, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
    const f = a * a * (3 - 2 * a), h = b * b * (3 - 2 * b), k = (p, q) => g[((q % ruutuja) + ruutuja) % ruutuja * ruutuja + ((p % ruutuja) + ruutuja) % ruutuja];
    return (k(i, j) * (1 - f) + k(i + 1, j) * f) * (1 - h) + (k(i, j + 1) * (1 - f) + k(i + 1, j + 1) * f) * h;
  };
}

const vali = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// Jokainen kuvio palauttaa [kirkkaus r, g, b, korkeus] pisteessä (0..1, 0..1). Kirkkaus 1 = aineen oma väri.
function kuviot() {
  const hieno = kohinakentta(256, 1), rae = kohinakentta(128, 2), keski = kohinakentta(32, 3), iso = kohinakentta(8, 4), oma = kohinakentta(64, 5);
  const harmaa = (v, h) => [v, v, v, h];
  // kivirivit limittäin: palauttaa etäisyyden saumaan ja kiven numeron
  const limitys = (x, y, nx, ny, siirto) => {
    const v = y * ny, j = Math.floor(v), u = x * nx + (j % 2) * siirto, i = Math.floor(u);
    return [Math.min(u - i, 1 - u + i) / nx, Math.min(v - j, 1 - v + j) / ny, ((i % nx) + nx) % nx * 31 + j * 17];
  };
  const siru = Float32Array.from({ length: 997 }, arpa(9)), sirun = n => siru[n % 997];
  return [
    (x, y) => harmaa(.97 + .05 * hieno(x, y), .5),
    (x, y) => { const r = rae(x, y), h = hieno(x, y), l = h > .9 ? .16 : 0; return harmaa(.8 + .16 * h + .12 * (r - .5) + .14 * (iso(x, y) - .5) + l, .5 + .3 * h); },
    (x, y) => { // nupukivi 10 x 10 cm, hieman epätasainen
      const [a, b, n] = limitys(x + .004 * (oma(x, y) - .5), y + .006 * (oma(y, x) - .5), 18, 18, .5), d = Math.min(a, b) * 2, k = vali(.004, .016, d), s = sirun(n), v = .74 + .34 * s;
      return [(v + .05 * (s - .4)) * (.42 + .58 * k) + .1 * (hieno(x, y) - .5), v * (.42 + .58 * k) + .1 * (hieno(x, y) - .5), (v - .04 * (s - .4)) * (.43 + .57 * k) + .1 * (hieno(x, y) - .5), .15 + .85 * vali(.002, .03, d)];
    },
    (x, y) => { const h = hieno(x, y), r = rae(x, y), k = keski(x, y), v = .56 + .5 * h * (.5 + .5 * r) + .3 * k; return [v * (.95 + .16 * (r - .5)), v, v * .82, h * .8 + .2 * r]; },
    (x, y) => { const s = Math.min(x, 1 - x, y, 1 - y); return harmaa((.88 + .08 * hieno(x, y) + .14 * (iso(x, y) - .5) + .08 * (keski(x, y) - .5)) * (.75 + .25 * vali(.0008, .003, s)), .5 + .1 * hieno(x, y)); },
    (x, y) => { // betonilaatta 50 x 50 cm limittäin
      const [a, b, n] = limitys(x, y, 4, 4, .5), d = Math.min(a, b) * 2, k = vali(.003, .009, d);
      return harmaa((.86 + .15 * sirun(n + 40) + .1 * (hieno(x, y) - .5) + .1 * (iso(x, y) - .5)) * (.55 + .45 * k), .2 + .8 * k);
    },
    (x, y) => harmaa(.86 + .2 * hieno(x * .05, y) * 1, .5),
    (x, y) => { const h = hieno(x, y), r = hieno(y, x), t = r > .82 ? -.3 : h > .85 ? .14 : 0; return [.93 + t + .1 * (r - .5), .91 + t + .1 * (h - .5), .9 + t, .5]; },
    (x, y) => { const u = (x * 6) % 1 - .5, v = (y * 6) % 1 - .5, d = Math.hypot(u, v), k = vali(.36, .26, d); return harmaa(.86 + .16 * k + .06 * (hieno(x, y) - .5), k); },
    (x, y) => { // tiili 25 x 7,5 cm
      const [a, b, n] = limitys(x, y, 5, 16, .5), d = Math.min(a, b) * 1.25, k = vali(.004, .008, d), s = sirun(n);
      const v = .78 + .36 * s + .12 * (hieno(x, y) - .5); return [v * k + (1 - k) * 1.12, v * (.97 - .1 * s) * k + (1 - k) * 1.2, v * (.95 - .12 * s) * k + (1 - k) * 1.24, k];
    },
    (x, y) => { const v = (y * 7) % 1, n = Math.floor(y * 7), k = vali(0, .1, v) * (.93 + .07 * v); return harmaa((.93 + .08 * sirun(n + 7) + .1 * (hieno(x * .08, y) - .5)) * (.6 + .4 * k), v * .6); },
    (x, y) => { const v = .5 + .5 * Math.sin(x * Math.PI * 2 * 6); return harmaa(.8 + .22 * v + .04 * (iso(x, y) - .5), v); },
    (x, y) => { // luonnonkivimuuri: kivien rajat solukohinasta
      let d1 = 9, d2 = 9, n = 0; const u = x * 9, v = y * 13, i = Math.floor(u), j = Math.floor(v);
      for (let q = -1; q < 2; q++) for (let w = -1; w < 2; w++) { const a = ((i + w) % 9 + 9) % 9, b = ((j + q) % 13 + 13) % 13, m = a * 53 + b * 7, d = Math.hypot(i + w + .15 + .7 * sirun(m) - u, (j + q + .15 + .7 * sirun(m + 331) - v) * .8); if (d < d1) { d2 = d1; d1 = d; n = m; } else if (d < d2) d2 = d; }
      const k = vali(.02, .14, d2 - d1), s = sirun(n + 90), t = .74 + .36 * s + .16 * (rae(x, y) - .5);
      return [t * k + (1 - k) * .98, t * (.98 - .06 * sirun(n + 3)) * k + (1 - k) * .95, t * (.96 - .1 * sirun(n + 3)) * k + (1 - k) * .88, k * (.7 + .3 * s)];
    },
    (x, y) => harmaa(.95 + .07 * (hieno(x, y) - .5) + .1 * (iso(x, y) - .5) + .05 * (keski(x, y) - .5), .5 + .12 * rae(x, y)),
    (x, y) => { const v = .8 + .22 * keski(x * .1, y) + .12 * (hieno(x * .06, y) - .5); return [v, v * .97, v * .92, .5]; },
    (x, y) => { const h = hieno(x, y), r = rae(x, y); return harmaa(.5 + .6 * h * r + .28 * r, h * r); },
    (x, y) => { // sepeli ja neljä betonista ratapölkkyä 60 cm:n välein; x poikki radan, y pitkin rataa
      const h = hieno(x, y), r = rae(x, y), v = Math.abs((y * 4) % 1 - .5) * .6, k = vali(.15, .125, v) * vali(.13, .15, x) * vali(.87, .85, x), s = .5 + .6 * h * r + .28 * r;
      return [s * (1 - k) + k * 1.2, s * .95 * (1 - k) + k * 1.17, s * .9 * (1 - k) + k * 1.1, .3 * h * r + k * .7];
    },
  ];
}

export function teePinnat() {
  const kaikki = kuviot(), data = new Uint8Array(P * P * 4 * kaikki.length);
  kaikki.forEach((f, k) => {
    let o = k * P * P * 4;
    for (let j = 0; j < P; j++) for (let i = 0; i < P; i++, o += 4) {
      const c = f((i + .5) / P, (j + .5) / P);
      for (let q = 0; q < 3; q++) data[o + q] = Math.max(0, Math.min(255, c[q] * 200));
      data[o + 3] = Math.max(0, Math.min(255, c[3] * 255));
    }
  });
  const t = new THREE.DataArrayTexture(data, P, P, kaikki.length);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

const luku = v => v.toFixed(4);
// GLSL: pinnan kuvio metreistä. rgb = kirkkauskerroin (1 = aineen oma väri), a = korkeus normaalia varten
// Vapaa kamera: talosta ja puista jää pois vain se kohta, joka peittää ratikan. Pisteet: keula, nivel ja perä (w = 1 käytössä)
export const leikkaus = { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] };
export const LEIKKAUS_GLSL = `
  uniform vec4 uLeikkaus[3]; varying vec3 vMaa;
  float peitto(vec3 u, float e, vec3 a, vec3 b) { // katseviivan etäisyys ratikan puolikkaasta; suuri luku, jos piste ei ole ratikan edessä
    vec3 v = b - a, w = cameraPosition - a; float k = dot(u, v), t = clamp((dot(v, w) - k * dot(u, w)) / max(dot(v, v) - k * k, 1e-3), 0., 1.);
    vec3 p = a + v * t - cameraPosition; float s = dot(p, u);
    return e < s - 2.2 ? length(p - u * s) - s * .008 : 99.;
  }
  void leikkaa() {
    if (uLeikkaus[0].w < .5) return;
    vec3 q = vMaa - cameraPosition; float e = length(q); vec3 u = q / e;
    float d = min(peitto(u, e, uLeikkaus[0].xyz, uLeikkaus[1].xyz), peitto(u, e, uLeikkaus[1].xyz, uLeikkaus[2].xyz));
    float jaa = min(smoothstep(2.4, 3., d), smoothstep(1.5, 4., e)); // pehmeä reuna, ja kameran edessä olevat oksat pois
    if (jaa < 1. && jaa <= fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))))) discard;
  }
`;
export const PINTA_GLSL = `
  uniform mediump sampler2DArray uPinnat;
  const float PK[${KOKO.length}] = float[](${KOKO.map(luku).join(',')});
  const float PR[${KARHEUS.length}] = float[](${KARHEUS.map(luku).join(',')});
  vec4 pinta(vec2 m, int k) { vec4 t = texture(uPinnat, vec3(m / PK[k], float(k))); return vec4(t.rgb * 1.275, t.a); }
  float hajo(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float kohina(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hajo(i), hajo(i + vec2(1, 0)), f.x), mix(hajo(i + vec2(0, 1)), hajo(i + vec2(1, 1)), f.x), f.y); }
  vec3 kohota(vec3 n, vec3 paikka, float h, float puoli) { // normaali korkeuden muutoksesta
    vec3 sx = dFdx(paikka), sy = dFdy(paikka), a = cross(sy, n), b = cross(n, sx);
    float d = dot(sx, a) * puoli;
    vec3 g = sign(d) * (dFdx(h) * a + dFdy(h) * b);
    return normalize(abs(d) * n - g);
  }
`;

// Rakennetut osat (rata, laiturit, sillat, pylväät): väri ja pinnan laji kärkipisteissä, uv metreinä
export function rakenneaine(pinnat) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: .8 });
  m.onBeforeCompile = s => {
    s.uniforms.uPinnat = { value: pinnat };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float laji; attribute vec2 uv0; flat varying int vLaji; varying vec2 vM;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vLaji = int(laji + .5); vM = uv0;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nflat varying int vLaji; varying vec2 vM;' + PINTA_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec4 pk = pinta(vM, vLaji); diffuseColor.rgb *= pk.rgb;
        if (vLaji == ${PINTA.nurmi} || vLaji == ${PINTA.asfaltti}) diffuseColor.rgb *= .86 + .28 * kohina(vM * .31);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = PR[vLaji];')
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor = vLaji == ${PINTA.teras} ? .6 : 0.;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float syv = (vLaji == ${PINTA.nupukivi} ? .016 : vLaji == ${PINTA.laatta} || vLaji == ${PINTA.ohjaus} ? .005 : vLaji == ${PINTA.nurmi} ? .03 : vLaji == ${PINTA.kivimuuri} ? .03 : .003) * smoothstep(60., 8., length(vViewPosition));
        normal = kohota(normal, -vViewPosition, pk.a * syv, faceDirection);`);
  };
  return valaise(m);
}

// Kiinteiden osien kasaaja: yksi verkko ja yksi aine koko lohkolle
export class Kasa {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.l = []; this.i = []; this.vari = new THREE.Color(); }
  // nelikulmio kiertosuunnassa a, b, c, d (vastapäivään ulkoa katsottuna); uv metreinä
  nelio(a, b, c, d, vari, laji = 0, uv = null, normaalit = null) {
    const o = this.p.length / 3, C = this.vari.set(vari);
    if (!normaalit) {
      const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], k = Math.hypot(...n) || 1;
      n[0] /= k; n[1] /= k; n[2] /= k;
      normaalit = [n, n, n, n];
    }
    if (!uv) {
      const w = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
      uv = [[0, 0], [w, 0], [w, h], [0, h]];
    }
    [a, b, c, d].forEach((q, k) => { this.p.push(...q); this.n.push(...normaalit[k]); this.uv.push(...uv[k]); this.c.push(C.r, C.g, C.b); this.l.push(laji); });
    this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  // laatikko: kanta on kolme vektoria [paikka, x, y, z] (puolikkaat mitat mukana)
  laatikko(o, x, y, z, vari, laji = 0) {
    const q = (a, b, c) => [o[0] + x[0] * a + y[0] * b + z[0] * c, o[1] + x[1] * a + y[1] * b + z[1] * c, o[2] + x[2] * a + y[2] * b + z[2] * c];
    this.nelio(q(-1, -1, 1), q(1, -1, 1), q(1, 1, 1), q(-1, 1, 1), vari, laji);
    this.nelio(q(1, -1, -1), q(-1, -1, -1), q(-1, 1, -1), q(1, 1, -1), vari, laji);
    this.nelio(q(1, -1, 1), q(1, -1, -1), q(1, 1, -1), q(1, 1, 1), vari, laji);
    this.nelio(q(-1, -1, -1), q(-1, -1, 1), q(-1, 1, 1), q(-1, 1, -1), vari, laji);
    this.nelio(q(-1, 1, 1), q(1, 1, 1), q(1, 1, -1), q(-1, 1, -1), vari, laji);
    this.nelio(q(-1, -1, -1), q(1, -1, -1), q(1, -1, 1), q(-1, -1, 1), vari, laji);
  }
  // putki pisteestä a pisteeseen b
  putki(a, b, r0, r1, vari, laji = 0, sivuja = 8, kansi = false) {
    const e = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = e.length(); e.divideScalar(L || 1);
    const u = new THREE.Vector3(Math.abs(e.y) > .9 ? 1 : 0, Math.abs(e.y) > .9 ? 0 : 1, 0).cross(e).normalize(), v = new THREE.Vector3().crossVectors(e, u);
    const keha = k => { const t = k / sivuja * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); return [u.x * c + v.x * s, u.y * c + v.y * s, u.z * c + v.z * s]; };
    for (let k = 0; k < sivuja; k++) {
      const m = keha(k), n = keha(k + 1), P = (o, r, w) => [o[0] + w[0] * r, o[1] + w[1] * r, o[2] + w[2] * r];
      this.nelio(P(a, r0, m), P(a, r0, n), P(b, r1, n), P(b, r1, m), vari, laji, [[0, 0], [.1, 0], [.1, L], [0, L]], [m, n, n, m]);
      if (kansi) this.nelio(b, P(b, r1, m), P(b, r1, n), b, vari, laji, null, [e, e, e, e].map(q => [q.x, q.y, q.z]));
    }
  }
  verkko(aine, keski = [0, 0, 0]) {
    const g = new THREE.BufferGeometry(), n = this.p.length / 3, p = new Float32Array(this.p.length);
    for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) p[i + k] = this.p[i + k] - keski[k];
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(this.n), 3));
    g.setAttribute('uv0', new THREE.BufferAttribute(Float32Array.from(this.uv), 2));
    g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(this.c), 3));
    g.setAttribute('laji', new THREE.BufferAttribute(Float32Array.from(this.l), 1));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1));
    const m = new THREE.Mesh(g, aine);
    m.position.fromArray(keski);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

export function vapauta(ryhma, sailyta = new Set()) {
  if (ryhma.userData.poistettu) return;
  ryhma.userData.poistettu = true;
  ryhma.removeFromParent();
  for (const f of ryhma.userData.vapautukset ?? []) f();
  delete ryhma.userData.vapautukset;
  const geometriat = new Set(), aineet = new Set(), kuvat = new Set();
  ryhma.traverse(o => {
    if (o.geometry && !sailyta.has(o.geometry)) geometriat.add(o.geometry);
    if (o.isInstancedMesh) o.dispose();
    for (const m of [o.material].flat()) if (m?.userData.oma) {
      aineet.add(m);
      for (const t of m.userData.oma) kuvat.add(t);
    }
  });
  for (const g of geometriat) g.dispose();
  for (const m of aineet) m.dispose();
  for (const t of kuvat) { t.dispose(); t.image?.close?.(); }
}
