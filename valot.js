// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Yövalot: katuvalojen, laiturien ja ratikan valo lasketaan varjostimessa yhdestä kartasta, joten satojakaan lamppuja varten ei tarvita oikeita valonlähteitä.
import * as THREE from 'three';

const N = 256, KOKO = 640, S = KOKO / N;   // kartta seuraa ratikkaa: 640 x 640 m, 2,5 m pisteessä
const luvut = new Float32Array(N * N * 4), puolikkaat = new Uint16Array(N * N * 4), kartta = new THREE.DataTexture(puolikkaat, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
kartta.magFilter = kartta.minFilter = THREE.LinearFilter;
// uYo 0 = päivä, 1 = yö; uPaivanvalo = päivänvalon osuus; kartta: r = valo maassa, g = r x maan korkeus, b = julkisivuvalaistus
export const VALO = { uYo: { value: 0 }, uPaivanvalo: { value: 1 }, uValot: { value: kartta }, uValoPaikka: { value: new THREE.Vector3() }, uKeila: { value: new THREE.Vector3() }, uKeilaSuunta: { value: new THREE.Vector3(1, 0, 0) } };
const GLSL = `
  uniform float uYo, uPaivanvalo; uniform highp sampler2D uValot; uniform vec3 uValoPaikka, uKeila, uKeilaSuunta;
  vec3 yovalo(vec3 vari, vec3 n, vec3 katse) {
    if (uYo < .01) return vec3(0.);
    mat3 M = transpose(mat3(viewMatrix)); vec3 p = cameraPosition - M * katse, m = normalize(M * n);
    vec2 q = (p.xz - uValoPaikka.xy) * uValoPaikka.z; vec4 k = texture2D(uValot, q);
    k *= smoothstep(0., .06, min(min(q.x, q.y), min(1. - q.x, 1. - q.y)));
    float h = p.y - k.g / max(k.r, 1e-3), ylos = max(m.y, 0.);
    vec3 v = vec3(1., .78, .52) * k.r * smoothstep(9.5, 2.5, h) * (.42 + .58 * ylos);
    v += vec3(1., .84, .62) * k.b * (1. - .75 * ylos);
    vec3 d = p - uKeila; float e = length(d); d /= max(e, .01);   // ratikan ajovalot
    v += vec3(1., .95, .86) * smoothstep(.9, .992, dot(d, uKeilaSuunta)) * (max(-dot(m, d), 0.) * .9 + .1) * 2.6 / (1. + e * e / 420.);
    return vari * v * uYo;
  }`;

// Lisää yövalon valmiiseen aineeseen (GLSL-lausekkeet): kerroin = kuinka paljon ulkovaloja pinta saa, oma = pinnan oma hehku yöllä
export function valaise(m, { kerroin = '1.', oma = 'vec3(0.)' } = {}) {
  const alku = m.onBeforeCompile, avain = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    alku.call(m, s, r); Object.assign(s.uniforms, VALO);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL)
      .replace('#include <opaque_fragment>', `outgoingLight += yovalo(diffuseColor.rgb, normal, vViewPosition) * ${kerroin} + uYo * ${oma};\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `${avain}|yo${kerroin}${oma}`; m.needsUpdate = true;
  return m;
}

// Lampun pää ja valokehä: näkyvät vain, kun valot palavat
const kehakuva = () => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.12, 'rgba(255,255,255,.55)'); g.addColorStop(.4, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
};
const keha = new THREE.PointsMaterial({ size: 3.4, map: kehakuva(), color: '#ffcf96', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, visible: false });
export function valokehat(paikat) { // [x, y, z, ...]
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(paikat, 3));
  const m = new THREE.Points(g, keha); m.renderOrder = 3; return m;
}

export function asetaYo(yo) {
  VALO.uYo.value = yo; VALO.uPaivanvalo.value = 1 - .94 * yo;
  keha.visible = yo > .2; keha.opacity = .35 + .5 * yo;
}

// lamput: [x, maan korkeus, z, voima, säde]; julkisivut: [x, z, säde, voima]
export function piirraKartta(x0, z0, lamput, julkisivut) {
  luvut.fill(0); const ax = Math.round(x0 / S) * S - KOKO / 2, az = Math.round(z0 / S) * S - KOKO / 2;
  const alue = (x, z, r, tee) => {
    const u = (x - ax) / S - .5, v = (z - az) / S - .5, q = r / S;
    if (u < -q || v < -q || u > N + q || v > N + q) return;
    for (let j = Math.max(0, Math.ceil(v - q)); j <= Math.min(N - 1, v + q); j++) for (let i = Math.max(0, Math.ceil(u - q)); i <= Math.min(N - 1, u + q); i++) {
      const e = Math.hypot(i - u, j - v) / q; if (e < 1) tee((j * N + i) * 4, e);
    }
  };
  for (const [x, y, z, voima, r] of lamput) alue(x, z, r, (o, e) => { const w = voima * (1 - e * e) ** 2 / (1 + 5 * e * e); luvut[o] += w; luvut[o + 1] += w * y; });
  for (const [x, z, r, voima] of julkisivut) alue(x, z, r, (o, e) => { luvut[o + 2] = Math.max(luvut[o + 2], voima * Math.min(1, (1 - e) * 4)); });
  for (let i = 0; i < luvut.length; i += 4) if (luvut[i]) { const k = 1 / (1 + .6 * luvut[i]); luvut[i] *= k; luvut[i + 1] *= k; }   // vierekkäiset lamput eivät saa puhkipolttaa laituria
  for (let i = 0; i < luvut.length; i++) puolikkaat[i] = luvut[i] ? THREE.DataUtils.toHalfFloat(luvut[i]) : 0;
  VALO.uValoPaikka.value.set(ax, az, 1 / KOKO); kartta.needsUpdate = true;
}
