// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Turun savupiiput: kaupunkiruudun rungot läheltä, kaukosiluetit ja numeropiipun varusteet tässä.
import * as THREE from 'three';
import { Kasa } from './aineet.js';

const TAU = Math.PI * 2, KAUKANA = 1130, RAJA = 2200;
const TIILI = '#874f39', METALLI = '#414140', NOKI = '#3e332f';
const P = (r, a, h) => [r * Math.sin(a), h, -r * Math.cos(a)];
const pisteet = [
  { nimi: 'Numeropiippu', paikka: [-1533.69, 6.62, 1255.73], h: 101, ala: 4.61, yla: 2.65,
    jalka: -.33, vari: TIILI, tiili: true, poisto: [4.23, 33] },
  { nimi: 'Linnankadun matala piippu', paikka: [-1549.73, 6.20, 1275.47], h: 44, ala: 2.10, yla: 1.64,
    jalka: 2.8, vari: '#835143', tiili: true, poisto: [2.28, 22] },
  { nimi: 'Lämpölaitos', paikka: [-1549.37, 15.71, 797.61], h: 60, ala: 2.05, yla: 2.04,
    jalka: -2, vari: '#9b8c79', tiili: false, poisto: [2.39, 39] },
  { nimi: 'Tyks', paikka: [1475.77, 22.57, -353.04], h: 63.27, ala: 1.80, yla: 1.81,
    jalka: 1.5, vari: '#965e4d', tiili: true, poisto: [2.06, 49] },
];

function rengas(k, rivit, sivuja = 28) {
  for (let j = 1; j < rivit.length; j++) {
    const [r, h] = rivit[j - 1], [R, H, vari] = rivit[j];
    for (let i = 0; i < sivuja; i++) {
      const a = i * TAU / sivuja, b = (i + 1) * TAU / sivuja;
      k.nelio(P(r, b, h), P(r, a, h), P(R, a, H), P(R, b, H), vari);
    }
  }
}

// Rungon vanhat kolmiot poistetaan vain samasta kaupunkiruudusta ja piipun omasta jalanjäljestä.
export function piippujenKolmiot(osat, [cx, cy]) {
  const { talo_p: p, talo_i: i } = osat;
  if (!p || !i) return i;
  const lahella = pisteet.filter(({ paikka: [x,,z] }) => Math.abs(x-cx)<255 && Math.abs(z+cy)<255);
  if (!lahella.length) return i;
  const tulos = [];
  for (let j = 0; j < i.length; j += 3) {
    const a = i[j]*4, b = i[j+1]*4, c = i[j+2]*4;
    const korvaa = lahella.some(({ paikka: [x,y,z], poisto: [r,h] }) =>
      Math.max(p[a+1],p[b+1],p[c+1])>100*(y+h) &&
      [a,b,c].every(k => (p[k]*.01+cx-x)**2 + (p[k+2]*.01-cy-z)**2 < r*r));
    if (!korvaa) tulos.push(i[j],i[j+1],i[j+2]);
  }
  return new i.constructor(tulos);
}

function rakennaRunko(p) {
  const k = new Kasa();
  const r = p.nimi === 'Numeropiippu' ? sade(p.jalka) : p.ala;
  rengas(k, [[r, p.jalka], [p.yla, p.h - 1.5, p.vari], [p.yla - .01, p.h - .28, p.vari],
    [p.yla + .09, p.h - .23, p.vari], [p.yla + .09, p.h, p.vari],
    [p.yla - .34, p.h, NOKI], [p.yla - .38, p.h - .68, NOKI], [.01, p.h - .7, NOKI]], 32);
  return k;
}

function tiiliaine(tiili, korkeus) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96 });
  const usva = { value: 0 }, juuri = { value: 0 };
  m.userData.piipunSumu = { usva, juuri };
  m.onBeforeCompile = s => {
    s.uniforms.uPiipunUsva = usva;
    s.uniforms.uPiipunJuuri = juuri;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPiippu;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPiippu = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vPiippu;\nconst float uPiipunH = ${korkeus.toFixed(2)};\nuniform float uPiipunUsva, uPiipunJuuri;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float d = length(vViewPosition);
        float k = atan(vPiippu.x, vPiippu.z) * max(1.0, length(vPiippu.xz));
        vec2 g = vec2(k * 3.75, vPiippu.y * 12.5);
        g.x += mod(floor(g.y), 2.0) * .5;
        vec2 reuna = min(fract(g), 1. - fract(g));
        float sauma = 1. - smoothstep(.026, .095, min(reuna.x, reuna.y));
        float vaihtelu = fract(sin(dot(floor(g), vec2(12.9898, 78.233))) * 43758.5453);
        float lahi = 1. - smoothstep(25., 105., d);
        diffuseColor.rgb *= mix(1., .89 + .2 * vaihtelu, lahi * ${tiili ? '1.' : '0.'});
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.23, .18, .14), sauma * .25 * lahi * ${tiili ? '1.' : '0.'});
        diffuseColor.rgb *= 1. - .24 * (1. - smoothstep(0., 1.2, uPiipunH - vPiippu.y));`)
      .replace('#include <fog_fragment>', '#ifdef USE_FOG\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, max(uPiipunUsva, uPiipunJuuri * (1. - smoothstep(5., 37., vPiippu.y))));\n#endif');
  };
  m.customProgramCacheKey = () => `piipun-pinta-${tiili}-${korkeus}`;
  return m;
}

function hoitotaso(k, r0, r1, h, tolppia) {
  rengas(k, [[r0, h - .18], [r1, h - .18, METALLI], [r1, h, METALLI], [r0, h, METALLI]], tolppia);
  for (let i = 0; i < tolppia; i++) {
    const a = i * TAU / tolppia, b = (i + 1) * TAU / tolppia;
    k.putki(P(r1 - .04, a, h), P(r1 - .04, a, h + 1.07), .034, .034, METALLI, 0, 3);
    for (const z of [.54, 1.07]) k.putki(P(r1, a, h + z), P(r1, b, h + z), .041, .041, METALLI, 0, 3);
  }
}

// Omat yksiviivaiset numerot. Ääriviivat taipuvat piipun pintaa pitkin.
const VIIVAT = {
  1: [[.15,.24],[.78,.05],[.45,.95]],
  2: [[.08,.22],[.26,.08],[.65,.03],[.89,.12],[.92,.28],[.77,.45],[.5,.61],[.19,.84],[.06,.96],[.88,.94]],
  3: [[.1,.17],[.37,.05],[.77,.05],[.89,.15],[.81,.28],[.54,.46],[.75,.47],[.91,.56],[.9,.72],[.72,.88],[.46,.96],[.14,.91]],
  4: [[.66,.08],[.08,.63],[.94,.64],[.72,.58],[.72,.14],[.7,.96]],
  5: [[.91,.06],[.32,.08],[.19,.42],[.43,.38],[.72,.42],[.85,.56],[.8,.74],[.64,.89],[.34,.96],[.13,.91]],
  8: [[.49,.47],[.26,.32],[.27,.17],[.49,.06],[.74,.06],[.88,.17],[.85,.32],[.61,.48],[.3,.62],[.16,.78],[.23,.9],[.45,.96],[.72,.89],[.84,.77],[.76,.61],[.49,.47]],
};
const LUVUT = [1, 1, 2, 3, 5, 8, 13, 21, 34, 55];
const NUMEROSUUNTA = 74 * Math.PI / 180; // arvio. Julkisivu näkyy Aurajoen ja Martin suunnasta.

function numerokuva() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 1024;
  const x = c.getContext('2d');
  x.lineCap = x.lineJoin = 'round';
  for (let i = 0; i < LUVUT.length; i++) {
    const a = String(LUVUT[i]), leveys = 30, vali = 7, korkeus = 61;
    const alku = (c.width - (a.length * leveys + (a.length - 1) * vali)) / 2;
    const y = 31 + i * 101;
    for (let j = 0; j < a.length; j++) {
      const z = alku + j * (leveys + vali);
      x.beginPath();
      VIIVAT[a[j]].forEach(([u,v], k) => x[k ? 'lineTo' : 'moveTo'](z + u * leveys + 7 * (1 - v), y + v * korkeus));
      x.strokeStyle = '#ff4520'; x.shadowColor = '#ff1f04'; x.shadowBlur = 12; x.lineWidth = 6.5; x.stroke();
      x.shadowBlur = 0; x.strokeStyle = '#ffc17a'; x.lineWidth = 2.7; x.stroke();
    }
  }
  const kuva = new THREE.CanvasTexture(c);
  kuva.colorSpace = THREE.SRGBColorSpace;
  kuva.anisotropy = 4;
  return kuva;
}

function sade(h) { return 4.61 - .0195 * h; }

function numerot(kuva) {
  const geom = new THREE.BufferGeometry(), p = [], uv = [], i = [];
  const leveys = 4.7;
  for (const [h, v] of [[58.75, 0], [95.25, 1]]) {
    for (let s = 0; s <= 16; s++) {
      const u = s / 16, r = sade(h) + .1;
      p.push(...P(r, NUMEROSUUNTA + (u - .5) * leveys / r, h));
      uv.push(1 - u, v);
    }
  }
  for (let j = 0; j < 16; j++) i.push(j, j + 1, j + 17, j + 1, j + 18, j + 17);
  geom.setIndex(i);
  geom.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const aine = new THREE.MeshBasicMaterial({ map: kuva, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  return new THREE.Mesh(geom, aine);
}

function lentoesteet() {
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(i => P(3.79, i * TAU / 4 + .32, 96.85)), 3));
  return new THREE.Points(geometria, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uKoko: { value: 5 }, uVoima: { value: 0 } },
    vertexShader: `uniform float uKoko;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        gl_PointSize = uKoko;
      }`,
    fragmentShader: `uniform float uVoima;
      void main() {
        float r = length(gl_PointCoord - .5) * 2.;
        float halo = (1. - smoothstep(.1, 1., r)) * .32;
        float ydin = 1. - smoothstep(.13, .52, r);
        gl_FragColor = vec4(1., .07 + ydin * .32, .025, (ydin + halo) * uVoima);
      }`,
  }));
}

// Valonumerot ovat Mario Merzin teos (1994). Ne näkyvät vain, kun käyttölupa on selvä.
const NUMEROT_LUVALLA = false;

export function teePiiput() {
  const ryhma = new THREE.Group(), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96 });
  const piiput = pisteet.map(p => {
    const osa = new THREE.Group(), paikka = new THREE.Vector3(...p.paikka);
    osa.name = p.nimi;
    const runko = rakennaRunko(p).verkko(tiiliaine(p.tiili, p.h));
    runko.castShadow = runko.receiveShadow = false;
    osa.add(runko);
    ryhma.add(osa);
    if (p.nimi !== 'Numeropiippu') return { osa, paikka, runko };

    const sidottu = new Kasa();
    hoitotaso(sidottu, 2.82, 3.80, 95.1, 26);
    hoitotaso(sidottu, 3.05, 4.26, 69, 22);
    const varusteet = sidottu.verkko(m);
    varusteet.castShadow = varusteet.receiveShadow = false;
    const teksti = NUMEROT_LUVALLA ? numerot(numerokuva()) : null, valot = lentoesteet();
    osa.add(varusteet, valot);
    if (teksti) osa.add(teksti);
    return { osa, paikka, runko, teksti, valot };
  });
  const ero = new THREE.Vector3();
  let yo = 0;
  return {
    ryhma,
    yo(voima) { yo = THREE.MathUtils.clamp(voima, 0, 1); },
    paivita(kamera, korkeus) {
      for (const { osa, paikka, runko, teksti, valot } of piiput) {
        const d = ero.copy(paikka).sub(kamera.position).length();
        osa.visible = d < RAJA;
        if (!osa.visible) continue;
        const s = Math.min(1, KAUKANA / Math.max(1, d));
        osa.position.copy(kamera.position).addScaledVector(ero, s);
        osa.scale.setScalar(s);
        const haive = 1 - THREE.MathUtils.smoothstep(d, RAJA - 380, RAJA);
        const { usva, juuri } = runko.material.userData.piipunSumu;
        usva.value = 1 - haive * Math.exp(-Math.max(0, d - 120) / 1600);
        juuri.value = THREE.MathUtils.smoothstep(d, 1040, 1440);
        if (!valot) continue;
        if (teksti) {
          teksti.material.opacity = (.47 + yo * .53) * haive;
          teksti.material.color.setRGB(.38 + yo * .62, .32 + yo * .68, .25 + yo * .75);
        }
        valot.visible = yo > .08;
        valot.material.uniforms.uKoko.value = Math.max(3, korkeus * .0105 * Math.min(1.7, 620 / Math.max(1, d)));
        valot.material.uniforms.uVoima.value = Math.min(1, yo * 1.6) * haive;
      }
    },
  };
}
