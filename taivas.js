// Taivas pilvineen, aurinko varjoineen, usva ja kaukainen metsänreuna
import * as THREE from 'three';

const AURINKO = new THREE.Vector3(-.52, .62, .5).normalize();   // heinäkuun iltapäivä lounaasta
const USVA = '#c3d3de';
const VARI = { taivas: '#2f6db4', horisontti: '#b4cfe4', hehku: '#fff0d2', pilvi: '#ffffff' };

export function teeTaivas(renderer, scene) {
  const u = { uS: { value: AURINKO }, uT: { value: new THREE.Color(VARI.taivas) }, uH: { value: new THREE.Color(VARI.horisontti) }, uG: { value: new THREE.Color(VARI.hehku) }, uP: { value: new THREE.Color(VARI.pilvi) }, uU: { value: new THREE.Color(USVA).convertLinearToSRGB() }, uA: { value: 0 }, uK: { value: 1 } };
  const aine = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform vec3 uS, uT, uH, uG, uP, uU; uniform float uA, uK;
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
        c += uK * smoothstep(.99955, .9998, a) * uG * 26.;
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        // metsänreuna ja usva horisontissa: sama sävy kuin sumussa, joten maiseman reuna ei näy
        float w = atan(d.z, d.x), m = .017 + .02 * n(vec2(w * 5.1, 3.)) + .007 * n(vec2(w * 23., 9.)) + .0026 * n(vec2(w * 170., 5.));
        float metsa = smoothstep(m + .0012, m - .0012, d.y);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uU, smoothstep(.13, .0, d.y) * .85);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(uU, vec3(.42, .52, .53), .62), metsa * uK);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uU, smoothstep(.012, -.01, d.y));
      }`,
  });
  const kupu = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), aine);
  kupu.frustumCulled = false; kupu.renderOrder = -10;
  scene.add(kupu);
  scene.fog = new THREE.Fog(USVA, 130, 900);

  const auri = new THREE.DirectionalLight('#fff2dc', 3.3);
  auri.castShadow = true;
  auri.shadow.bias = -.0003; auri.shadow.normalBias = .04;
  const V = 85;
  Object.assign(auri.shadow.camera, { left: -V, right: V, top: V, bottom: -V, near: 10, far: 520 });
  const hemi = new THREE.HemisphereLight('#e4e6e2', '#807866', .55);
  scene.add(auri, auri.target, hemi);

  // ympäristön heijastus samasta taivaasta
  const pm = new THREE.PMREMGenerator(renderer), ymp = new THREE.Scene();
  ymp.add(new THREE.Mesh(kupu.geometry, aine));
  ymp.add(new THREE.Mesh(new THREE.CircleGeometry(40, 32).rotateX(-Math.PI / 2).translate(0, -.6, 0), new THREE.MeshBasicMaterial({ color: '#6a6961' })));
  u.uK.value = 0;
  const savy = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  scene.environment = pm.fromScene(ymp, 0, .1, 100).texture;
  renderer.toneMapping = savy;
  u.uK.value = 1;
  scene.environmentIntensity = .85;

  const X = new THREE.Vector3(0, 1, 0).cross(AURINKO).normalize(), Y = new THREE.Vector3().crossVectors(AURINKO, X);
  return {
    auri, suunta: AURINKO,
    varjot(koko) { // 0 = pois
      auri.castShadow = koko > 0;
      if (koko) auri.shadow.mapSize.set(koko, koko);
      auri.shadow.map?.dispose(); auri.shadow.map = null;
    },
    paivita(t, kohde, kamera) { // varjoalue seuraa ratikkaa varjokartan pisteen askelin, jottei reuna värise
      u.uA.value = t; kupu.position.copy(kamera.position);
      const px = 2 * V / auri.shadow.mapSize.x, a = Math.round(kohde.dot(X) / px) * px, b = Math.round(kohde.dot(Y) / px) * px;
      auri.target.position.set(0, 0, 0).addScaledVector(X, a).addScaledVector(Y, b).addScaledVector(AURINKO, kohde.dot(AURINKO));
      auri.position.copy(auri.target.position).addScaledVector(AURINKO, 260);
    },
  };
}
