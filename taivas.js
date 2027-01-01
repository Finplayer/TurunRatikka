// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Taivas pilvineen, aurinko varjoineen, usva ja kaukainen metsänreuna
import * as THREE from 'three';
import { asetaYo } from './valot.js';
import { teeTahdet } from './tahdet.js';

// Vuorokaudenajat. Päivä on heinäkuun iltapäivä lounaasta. suunta = x itään, y ylös, z etelään; yo 0..1 sytyttää valot
export const AJAT = {
  aamu: { nimi: 'Aamu', suunta: [.86, .24, .3], valo: '#ffd3a1', voima: 2.7, taivas: '#4f86c0', horis: '#f0d2ae', hehku: '#ffc98f', pilvi: '#fff0e0', usva: '#dccfc0', metsa: [.47, .5, .49], hemi: ['#d9dde4', '#7d7265', .55], ymp: .85, kuvaus: 1.05, yo: 0 },
  paiva: { nimi: 'Päivä', suunta: [-.52, .62, .5], valo: '#fff2dc', voima: 3.3, taivas: '#2f6db4', horis: '#b4cfe4', hehku: '#fff0d2', pilvi: '#ffffff', usva: '#c3d3de', metsa: [.42, .52, .53], hemi: ['#e4e6e2', '#807866', .55], ymp: .85, kuvaus: 1, yo: 0 },
  ilta: { nimi: 'Ilta', suunta: [-.9, .13, -.3], valo: '#ff9e58', voima: 2.3, taivas: '#41608f', horis: '#f0ad7c', hehku: '#ff8a3c', pilvi: '#f7b48c', usva: '#c79d85', metsa: [.33, .31, .34], hemi: ['#c3b8bf', '#6a5b52', .5], ymp: .8, kuvaus: 1.06, yo: .5 },
  yo: { nimi: 'Yö', suunta: [-.4, .5, .5], valo: '#9db8e8', voima: .42, taivas: '#0b1730', horis: '#22344f', hehku: '#3a5078', pilvi: '#26344c', usva: '#1a2536', metsa: [.045, .065, .09], hemi: ['#6f86b4', '#2c2d33', .42], ymp: .7, kuvaus: 1.35, yo: 1 },
};

const helsinki = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Helsinki', year: 'numeric', month: 'numeric', day: 'numeric',
  timeZoneName: 'longOffset',
});

function suomenIlta(paiva) {
  const osat = Object.fromEntries(helsinki.formatToParts(paiva).map(({ type, value }) => [type, value]));
  const ilta = Date.UTC(+osat.year, +osat.month - 1, +osat.day, 23);
  const vyohyke = helsinki.formatToParts(ilta).find(osa => osa.type === 'timeZoneName').value;
  const [, etumerkki, tunti, minuutti] = /GMT([+-])(\d\d):(\d\d)/.exec(vyohyke);
  const ero = (+tunti * 60 + +minuutti) * (etumerkki === '+' ? 1 : -1);
  return ilta - ero * 60000;
}

export function teeTaivas(renderer, scene) {
  const S = new THREE.Vector3(), vari = () => ({ value: new THREE.Color() });
  const u = { uS: { value: S }, uT: vari(), uH: vari(), uG: vari(), uP: vari(), uU: vari(), uM: { value: new THREE.Vector3() }, uY: { value: 0 }, uA: { value: 0 }, uK: { value: 1 } };
  const aine = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform vec3 uS, uT, uH, uG, uP, uU, uM; uniform float uA, uK, uY;
      float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float f5(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.03 + vec2(7.1, 3.7); a *= .5; } return s; }
      void main() {
        vec3 d = normalize(vD); float y = max(d.y, 0.), a = max(dot(d, uS), 0.);
        vec3 c = mix(uH, uT, pow(smoothstep(0., .62, y), .62));
        c += uG * (pow(a, 7.) * .24 * (1. - y) + pow(a, 90.) * .5);
        vec2 q = d.xz / (d.y + .13) * 1.15 + uA * .004;
        float k = smoothstep(.55, .85, f5(q) + .18 * f5(q * 3.1)), v = f5(q + uS.xz * .18);
        c = mix(c, uP * (.74 + .5 * smoothstep(.7, .3, v)) + uG * pow(a, 8.) * .35, k * smoothstep(.015, .2, d.y) * .86);
        c = mix(c, vec3(dot(c, vec3(.35, .5, .15))) * vec3(1.03, 1., .94), (1. - uK) * .72);   // heijastusvalo on taivasta neutraalimpi, muuten varjot sinertävät
        c += uK * smoothstep(.99955, .9998, a) * uG * mix(26., 5., uY);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        // metsänreuna ja usva horisontissa: sama sävy kuin sumussa, joten maiseman reuna ei näy
        float w = atan(d.z, d.x), m = .017 + .02 * n(vec2(w * 5.1, 3.)) + .007 * n(vec2(w * 23., 9.)) + .0026 * n(vec2(w * 170., 5.));
        float metsa = smoothstep(m + .0012, m - .0012, d.y);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uU, smoothstep(.13, .0, d.y) * .85);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(uU, uM, .62), metsa * uK);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uU, smoothstep(.012, -.01, d.y));
      }`,
  });
  const kupu = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), aine);
  kupu.frustumCulled = false; kupu.renderOrder = -10;
  scene.add(kupu);
  scene.fog = new THREE.Fog('#ffffff', 130, 900);

  const tahdet = teeTahdet(u);
  scene.add(tahdet.pisteet);
  let viimeIlta, paivaysTarkistettu;
  function paivitaTahdet() {
    const nyt = Date.now(), minuutti = Math.floor(nyt / 60000);
    if (minuutti === paivaysTarkistettu) return;
    paivaysTarkistettu = minuutti;
    const ilta = suomenIlta(nyt);
    if (ilta !== viimeIlta) {
      tahdet.aseta(new Date(ilta));
      viimeIlta = ilta;
    }
  }

  const auri = new THREE.DirectionalLight();
  auri.castShadow = true;
  auri.shadow.bias = -.0003; auri.shadow.normalBias = .04;
  const V = 85;
  Object.assign(auri.shadow.camera, { left: -V, right: V, top: V, bottom: -V, near: 10, far: 520 });
  const hemi = new THREE.HemisphereLight();
  scene.add(auri, auri.target, hemi);

  // ympäristön heijastus samasta taivaasta, uusi joka vuorokaudenajalle
  const pm = new THREE.PMREMGenerator(renderer), ymp = new THREE.Scene(), maa = new THREE.MeshBasicMaterial();
  ymp.add(new THREE.Mesh(kupu.geometry, aine));
  ymp.add(new THREE.Mesh(new THREE.CircleGeometry(40, 32).rotateX(-Math.PI / 2).translate(0, -.6, 0), maa));
  let heijastus = null;
  const X = new THREE.Vector3(), Y = new THREE.Vector3();
  function aseta(nimi) {
    const a = AJAT[nimi];
    S.fromArray(a.suunta).normalize(); X.set(0, 1, 0).cross(S).normalize(); Y.crossVectors(S, X);
    u.uT.value.set(a.taivas); u.uH.value.set(a.horis); u.uG.value.set(a.hehku); u.uP.value.set(a.pilvi); u.uU.value.set(a.usva).convertLinearToSRGB(); u.uM.value.fromArray(a.metsa); u.uY.value = a.yo;
    scene.fog.color.set(a.usva); auri.color.set(a.valo); auri.intensity = a.voima;
    hemi.color.set(a.hemi[0]); hemi.groundColor.set(a.hemi[1]); hemi.intensity = a.hemi[2];
    maa.color.set('#6a6961').multiplyScalar(1 - .93 * a.yo);
    const savy = renderer.toneMapping, vanha = heijastus, aika = u.uA.value;
    u.uK.value = 0; u.uA.value = 0; renderer.toneMapping = THREE.NoToneMapping;
    heijastus = pm.fromScene(ymp, 0, .1, 100); vanha?.dispose();
    renderer.toneMapping = savy; u.uK.value = 1; u.uA.value = aika;
    scene.environment = heijastus.texture; scene.environmentIntensity = a.ymp; renderer.toneMappingExposure = a.kuvaus;
    if (nimi === 'yo') paivitaTahdet();
    tahdet.nayta(a.yo);
    asetaYo(a.yo);
    return a;
  }
  aseta('paiva');

  return {
    auri, suunta: S, aseta,
    varjot(koko) { // 0 = pois
      auri.castShadow = koko > 0;
      if (koko) auri.shadow.mapSize.set(koko, koko);
      auri.shadow.map?.dispose(); auri.shadow.map = null;
    },
    paivita(t, kohde, kamera) { // varjoalue seuraa ratikkaa varjokartan pisteen askelin, jottei reuna värise
      u.uA.value = t; kupu.position.copy(kamera.position);
      if (tahdet.pisteet.visible) paivitaTahdet();
      const px = 2 * V / auri.shadow.mapSize.x, a = Math.round(kohde.dot(X) / px) * px, b = Math.round(kohde.dot(Y) / px) * px;
      auri.target.position.set(0, 0, 0).addScaledVector(X, a).addScaledVector(Y, b).addScaledVector(S, kohde.dot(S));
      auri.position.copy(auri.target.position).addScaledVector(S, 260);
    },
  };
}
