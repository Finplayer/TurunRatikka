// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Pääskyvuoren linkkitorni (Svalberga länktorn), Turun korkein rakennelma.
// Korkeudet: betoni 108 m, mastoineen 134,6 m maasta ja 191 m merestä (Wikipedia). Paikka ja kallion korkeus: kaupungin ja Maanmittauslaitoksen aineistot.
// Muoto on mitattu kuvasta Markus Koljonen, CC BY-SA 3.0, https://commons.wikimedia.org/wiki/File:P%C3%A4%C3%A4skyvuoren_linkkitorni.jpg
// Lentoestevalojen paikat ja maston ylin putki ovat arvioita.
import * as THREE from 'three';
import { Kasa } from './aineet.js';

const PAIKKA = new THREE.Vector3(3657.7, 56.4, 404.9);   // pelin akselit; kartan itä 3657,7 ja pohjoinen -404,9
const KAUKANA = 1150;                                    // m; tätä kauempaa torni piirretään samaan kulmaan pienempänä, koska kuva-ala loppuu 1300 metriin
const BETONI = '#968a77', ALUS = '#736b5d', REUNA = '#b0735a', KAIDE = '#4f5352', MASTO = '#a9b0b1';
const TAU = Math.PI * 2;

function rakenna() {
  const k = new Kasa(), P = (r, a, h) => [r * Math.cos(a), h, r * Math.sin(a)];
  // pyörähdyspinta: rivit alhaalta ylös [säde, korkeus, väri]; sileä ympäri, terävä rivien välissä, jos `terava`
  function sorvi(rivit, { sivuja = 40, ura = 0, terava = false } = {}) {
    const kal = rivit.slice(1).map(([r1, h1], i) => { const [r0, h0] = rivit[i], L = Math.hypot(r1 - r0, h1 - h0); return [(h1 - h0) / L, (r0 - r1) / L]; });
    const nor = (i, j) => { // rivin i normaali välin j puolelta
      if (terava) return kal[j];
      const a = kal[Math.max(0, i - 1)], b = kal[Math.min(kal.length - 1, i)], L = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / L, (a[1] + b[1]) / L];
    };
    for (let j = 0; j < kal.length; j++) for (let s = 0; s < sivuja; s++) {
      const a = s / sivuja * TAU, b = (s + 1) / sivuja * TAU, [r0, h0] = rivit[j], [r1, h1, vari] = rivit[j + 1];
      const ua = ura * (s % 2), ub = ura * ((s + 1) % 2), n0 = nor(j, j), n1 = nor(j + 1, j), N = (n, w) => [n[0] * Math.cos(w), n[1], n[0] * Math.sin(w)];
      k.nelio(P(r0 - ub, b, h0), P(r0 - ua, a, h0), P(r1 - ua, a, h1), P(r1 - ub, b, h1), vari, 0, null, ura ? null : [N(n0, b), N(n0, a), N(n1, a), N(n1, b)]);
    }
  }
  const kaide = (r, h, tolppia = 24) => {
    for (const z of [.55, 1.1]) for (let s = 0; s < tolppia; s++) k.putki(P(r, s / tolppia * TAU, h + z), P(r, (s + 1) / tolppia * TAU, h + z), .045, .045, KAIDE, 0, 3);
    for (let s = 0; s < tolppia; s++) k.putki(P(r, s / tolppia * TAU, h), P(r, s / tolppia * TAU, h + 1.1), .04, .04, KAIDE, 0, 3);
  };

  // jalka: uritettu alaosa, rengas ja ylöspäin kapeneva varsi
  sorvi([[9, -5, BETONI], [8.7, 2.6, BETONI]]);
  sorvi([[8.75, 2.6, ALUS], [6.45, 13.7, '#948872']], { sivuja: 144, ura: .2 });
  sorvi([[6.5, 13.7, REUNA], [6.62, 13.75, ALUS], [6.6, 14.05, REUNA], [6.25, 14.1, BETONI]], { terava: true });
  sorvi([[6.25, 14.1], [5.55, 19], [4.75, 26], [4.15, 33], [3.65, 39], [3.5, 42.5], [3.45, 69], [3.45, 107]].map(([r, h]) => [r, h, BETONI]), { sivuja: 48 });

  // tasot: kartiomainen alapinta, oranssi reuna, kansi ja kaide
  const taso = (r, h, alas, paksu) => {
    sorvi([[3.46, h - alas, ALUS], [r - .12, h - paksu, ALUS], [r, h - paksu, REUNA], [r, h, REUNA], [3.4, h + .02, '#8d8678']], { terava: true });
    kaide(r - .1, h, r > 5 ? 28 : 20);
  };
  taso(4.7, 43.2, 1.5, .4); taso(4.4, 69, 2.1, .4);
  taso(5.85, 88.2, 4.3, .55); taso(6.25, 93.2, 2.3, .55); taso(6.5, 97.9, 2.3, .55); taso(6.8, 102.7, 2.3, .55); taso(7.1, 107.6, 2.6, .6);
  sorvi([[3.4, 107.6, BETONI], [1.9, 108, BETONI], [.01, 108, BETONI]], { terava: true });

  // antennit tasoilla
  const levy = (r, a, h, sade, vari) => { const c = P(r, a, h), e = P(r + .35, a, h); k.putki(c, e, sade * .55, sade, vari, 0, 14, true); k.putki(P(r - 1.6, a, h), c, .1, .1, KAIDE, 0, 5); };
  levy(5.6, 2.5, 95.4, 1.25, '#7f8d90'); levy(5.7, 1.55, 99.6, .5, '#d9dcda'); levy(5.9, .7, 104.3, .55, '#d9dcda'); levy(5.5, 4.4, 90.3, .7, '#d9dcda'); levy(5.9, 5.4, 99.9, .8, '#8a9698');
  for (const [a, s] of [[.2, .45], [.9, .4], [1.7, .55], [2.6, .4], [3.2, .5], [4.1, .45], [5.1, .4], [5.8, .5]]) levy(4.75, a, 44.3, s, s > .44 ? '#d3d6d3' : '#3a3f41');
  { const a = .15, c = P(7, a, 97.6); k.laatikko(c, [.5 * Math.cos(a), 0, .5 * Math.sin(a)], [0, 1.2, 0], [-.45 * Math.sin(a), 0, .45 * Math.cos(a)], '#b4583c'); }
  for (let i = 0; i < 7; i++) { const a = .4 + i * .9; k.putki(P(6.7, a, 107.6), P(6.7, a, 110.2 + (i % 3) * .8), .05, .03, KAIDE, 0, 3); }

  // ristikkomasto: neljä paarretta, vaakasauvat ja ristit, päällä kärki ja putki
  const W = 1.3, H0 = 108, H1 = 128.4, N = 10, nurkka = (i, h, w = W) => [[-w, h, -w], [w, h, -w], [w, h, w], [-w, h, w]][i & 3], sauva = (a, b, r = .07) => k.putki(a, b, r, r, MASTO, 0, 4);
  for (let i = 0; i < 4; i++) {
    sauva(nurkka(i, H0), nurkka(i, H1), .11); sauva(nurkka(i, H1), [0, H1 + 1.9, 0], .09);
    for (let j = 0; j <= N; j++) {
      const h = H0 + (H1 - H0) * j / N, u = H0 + (H1 - H0) * (j + 1) / N; sauva(nurkka(i, h), nurkka(i + 1, h));
      if (j < N) sauva(nurkka(i + (j & 1), h), nurkka(i + 1 - (j & 1), u), .06);
    }
  }
  k.putki([0, H1 + 1.9, 0], [0, 134.6, 0], .1, .05, MASTO, 0, 6);
  for (const [i, h] of [[0, 113], [1, 113], [2, 113.4], [3, 118], [0, 118], [2, 121], [1, 124.5], [3, 125]]) { const q = nurkka(i, h, 1.62); k.laatikko(q, [.16, 0, 0], [0, 1, 0], [0, 0, .16], '#c9cdcb'); }
  return k;
}

export function teeLinkkitorni() {
  const u = { uSumu: { value: 0 }, uJuuri: { value: 0 }, uHorisontti: { value: 0 } };
  const aine = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, envMapIntensity: .8 });
  aine.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vT, vSuunta;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n vT = position; vSuunta = (modelMatrix * vec4(transformed, 1.)).xyz - cameraPosition;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vT, vSuunta; uniform float uSumu, uJuuri, uHorisontti;
      float lh(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float ln(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(lh(i), lh(i + vec2(1, 0)), f.x), mix(lh(i + vec2(0, 1)), lh(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { // valusaumat, valumajäljet ja paikatut laikut kuten kuvassa
          float k = atan(vT.z, vT.x) * 3.5, sauma = ln(vec2(k * .15, vT.y * .8)), valuma = ln(vec2(k * 2.2, vT.y * .09)), laikku = smoothstep(.62, .72, ln(vec2(k * .7, vT.y * .6))) * smoothstep(13.5, 15., vT.y) * smoothstep(30., 22., vT.y);
          diffuseColor.rgb *= .84 + .17 * sauma + .16 * valuma - .13 * laikku;
        }`)
      .replace('#include <fog_fragment>', `
        vec3 su = normalize(vSuunta);
        if (uHorisontti > .5) { // sama kaukainen metsänreuna kuin taivas.js piirtää
          float w = atan(su.z, su.x), m = .017 + .02 * ln(vec2(w * 5.1, 3.)) + .007 * ln(vec2(w * 23., 9.)) + .0026 * ln(vec2(w * 170., 5.));
          if (su.y < m) discard;
        }
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, max(uSumu, uJuuri * smoothstep(34., 6., vT.y)));`);
  };
  const ryhma = new THREE.Group(), torni = rakenna().verkko(aine);
  torni.castShadow = torni.receiveShadow = false;
  // punaiset lentoestevalot hämärässä ja yöllä
  const g = new THREE.BufferGeometry(), valoja = [[0, 134.8, 0], [7.1, 108.9, 0], [-7.1, 108.9, 0], [0, 108.9, 7.1], [0, 108.9, -7.1], [4.5, 70.3, 0], [-4.5, 70.3, 0], [0, 70.3, 4.5], [0, 70.3, -4.5]];
  g.setAttribute('position', new THREE.Float32BufferAttribute(valoja.flat(), 3));
  const valoaine = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uVoima: { value: 0 }, uKoko: { value: 8 } },
    vertexShader: 'uniform float uKoko; void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = uKoko; }',
    fragmentShader: 'uniform float uVoima; void main() { float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(1., .1, .06, (smoothstep(.5, .25, r) + .4 * pow(max(0., 1. - r), 2.)) * uVoima); }',
  });
  const valot = new THREE.Points(g, valoaine);
  ryhma.add(torni, valot);
  const ero = new THREE.Vector3(), vali = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  return {
    ryhma,
    yo(y) { valot.visible = y > 0; valoaine.uniforms.uVoima.value = y; },
    paivita(kamera, korkeus) { // korkeus = piirtoalan korkeus pisteinä
      const D = ero.copy(PAIKKA).sub(kamera.position).length(), s = Math.min(1, KAUKANA / D);
      ryhma.position.copy(kamera.position).addScaledVector(ero, s); ryhma.scale.setScalar(s);
      u.uSumu.value = 1 - Math.exp(-Math.max(0, D - 130) / 2100);
      u.uJuuri.value = vali(700, 950, D); u.uHorisontti.value = D > 900 ? 1 : 0;
      valoaine.uniforms.uKoko.value = korkeus * .011 * Math.max(.55, Math.min(1.6, 700 / D));
    },
  };
}
