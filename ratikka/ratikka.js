// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Neutraali kaksiosainen ratikka selaimeen (Three.js r170). Oma muotoilu, ei valmistajan tai liikennöitsijän kopio.
//   const ratikka = await lataaRatikka(scene, renderer, { edistyy: p => … });
//   ratikka.sijoita(rata.kohta, s, suunta, sivu, matka);   // rata.kohta(s, sivu) -> [x, y, z] kiskon pinnassa, metreinä; s = ratikan keskikohta
//   ratikka.naytto({ linja: '1', maaranpaa: 'Varissuo', pysakit: ['Kauppatori', …], tila: 'ajossa' | 'pysakilla' | 'paate', pysahtyy, matka, nopeus, raja });
//   ratikka.ovet(1, k);  ratikka.valot({ yo, jarru, sisa });  ratikka.kamera('ohjaamo' | 'matkustamo', kamera);
import * as THREE from 'three';
import { teeNaytot } from './naytot.js';
import { teeTarrat } from './tarrat.js';

const JUURI = new URL('.', import.meta.url).href;
const KUVIOT = { istuin: 1, istuin2: 2, lattia: 3, lattia2: 3 };   // pintakuviot varjostimessa: kangas, keinonahka, lattian hiput
const LASIT = { lasi: .30, tuulilasi: .10, lampunlasi: .10, valilasi: .14 };

export async function hae(url, lisaa) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const l = r.body.getReader(), p = []; let n = 0;
  for (;;) { const { done, value } = await l.read(); if (done) break; p.push(value); n += value.length; lisaa(value.length); }
  const b = new Blob(p), alku = new Uint8Array(await b.slice(0, 2).arrayBuffer());
  return alku[0] === 0x1f && alku[1] === 0x8b ? new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b.arrayBuffer(); // jotkin palvelimet purkavat tiedoston itse
}

// Mallin luvut ovat tiedostossa erotuksina edelliseen ja tavutasot erikseen (koe/pakkaa_ratikka.py); tulos on sama tavu tavulta kuin pakkaamaton malli.
function pura(d, tavut) {
  const v = new Uint8Array(tavut), b = new ArrayBuffer(Math.max(...d.osat.map(o => o.i[0] + o.i[1] * (o['leveä'] ? 4 : 2)))); let k = 0;
  const pois = u => (u >>> 1) ^ -(u & 1);
  for (const o of d.osat) { const t = new Int16Array(b, ...o.p), n = t.length / 3; for (let c = 0; c < 3; c++, k += 2 * n) for (let i = 0, x = 0; i < n; i++) t[i * 3 + c] = x += pois(v[k + i] | v[k + n + i] << 8); }
  for (const o of d.osat) { const t = new Int16Array(b, ...o.n), n = t.length / 3; for (let c = 0; c < 3; c++, k += 2 * n) for (let i = 0; i < n; i++) t[i * 3 + c] = v[k + i] | v[k + n + i] << 8; }
  for (const o of d.osat) { const t = new Uint8Array(b, ...o.a), n = t.length / 3; for (let c = 0; c < 3; c++, k += n) for (let i = 0, x = 0; i < n; i++) t[i * 3 + c] = x += v[k + i]; }
  for (const o of d.osat) { const t = o['leveä'] ? new Uint32Array(b, ...o.i) : new Uint16Array(b, ...o.i), n = t.length; for (let i = 0, x = 0; i < n; i++) t[i] = x += pois(v[k + i] | v[k + n + i] << 8 | v[k + 2 * n + i] << 16); k += 3 * n; }
  return b;
}

// oma pieni taivas heijastuksiin, jotta maali, lasi ja metalli eivät ole mustia ilman ympäristökuvaa
export function heijastus(renderer) {
  const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec3 v; void main(){ vec3 d = normalize(v); float h = d.y; vec3 t = mix(vec3(.82,.90,.98), vec3(.24,.42,.72), smoothstep(.02,.75,h)); vec3 k = vec3(.20,.19,.175) * (.75 + .25 * step(.0, sin(d.x * 9.) * sin(d.z * 11.)));'
      + ' float talot = .10 + .07 * step(.2, sin(atan(d.z, d.x) * 13.)) + .05 * step(.1, sin(atan(d.z, d.x) * 29. + 1.)); vec3 c = h > talot ? t : h > 0. ? vec3(.36,.33,.30) : k; vec3 a = normalize(vec3(-.55,.78,.32)); c += vec3(1.,.93,.80) * (pow(max(dot(d,a),0.), 700.) * 26. + pow(max(dot(d,a),0.), 12.) * .30); gl_FragColor = vec4(c, 1.); }' });
  const g = new THREE.SphereGeometry(10, 48, 32); s.add(new THREE.Mesh(g, m)); const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0, .1, 50).texture; g.dispose(); m.dispose(); p.dispose(); return t;
}

// Kuviot lasketaan ratikan omista metreistä ja häivytetään kaukana, jotta ne eivät välky.
const KUVIO = `
float arpa(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
vec3 kuvio(vec3 c, int laji, vec3 p, vec3 n) {
  vec3 a = abs(n); vec2 q = a.y > .6 ? p.xz : a.x > .5 ? p.zy : p.xy; float w = max(length(fwidth(q)), 1e-5);
  if (laji == 1) { // kangas: kudos ja lyhyet vaaleat, keltaiset ja turkoosit viivat
    vec2 r = q / .0026; float k = .5 + .5 * sin(r.x * 3.1416) * sin(r.y * 3.1416); c *= mix(1., .82 + .36 * k, clamp(1.4 - w / .0016, 0., 1.));
    vec2 g = q / .034, i = floor(g), f = fract(g) - .5; float h = arpa(i), t = floor(arpa(i + 7.) * 4.) * .7854; f += (vec2(arpa(i + 3.), arpa(i + 5.)) - .5) * .30; vec2 e = vec2(cos(t), sin(t));
    float s = clamp(dot(f, e), -.20, .20), m = length(f - e * s) - .050, v = clamp(.5 - m / (w / .034 * 1.2), 0., 1.) * clamp(1.5 - w / .012, 0., 1.);
    c = mix(c, h < .30 ? vec3(.62, .40, .03) : h < .62 ? vec3(.10, .30, .36) : vec3(.36, .44, .48), v * step(h, .86) * .85);
  } else if (laji == 2) { vec2 g = q / .006, i = floor(g); c *= mix(1., .90 + .20 * arpa(i), clamp(1.3 - w / .004, 0., 1.)); }
  else if (laji == 3) { // lattia: vaaleita ja tummia hippuja
    vec2 g = q / .011, i = floor(g), f = fract(g) - .5 - (vec2(arpa(i + 3.), arpa(i + 5.)) - .5) * .5; float h = arpa(i), m = length(f) - .10 - .13 * arpa(i + 9.), v = clamp(.5 - m / (w / .011 * 1.2), 0., 1.) * clamp(1.5 - w / .007, 0., 1.); c *= h < .28 ? 1. + 1.1 * v : h < .6 ? 1. - .45 * v : 1.;
  }
  return c;
}`;
const YOSAVY = new THREE.Color('#ffe6c4');   // matkustamon valo yöllä: himmeämpi ja lämpimämpi kuin päivällä
function teeAineet(d, ymparisto, kuva) {
  const n = d.varit.length, U = { uVarit: { value: d.varit.map(v => new THREE.Color(v.vari)) }, uPinta: { value: d.varit.map(v => new THREE.Vector4(v.karheus, v.metalli, LASIT[v.nimi] ?? 1, KUVIOT[v.nimi] ?? 0)) }, uSisavalo: { value: new THREE.Color(0) }, uPaiva: { value: 1 }, uLahella: { value: 0 }, uA: { value: new THREE.Matrix4() }, uB: { value: new THREE.Matrix4() } };
  function aine(laji) {
    const lasi = laji === 'lasi', nivel = laji === 'nivel', tarra = laji === 'tarra', m = new THREE.MeshStandardMaterial({ envMap: ymparisto, envMapIntensity: lasi ? 1.25 : 1, transparent: lasi || tarra, depthWrite: !lasi && !tarra, map: tarra ? kuva : null, side: nivel ? THREE.DoubleSide : THREE.FrontSide });
    m.customProgramCacheKey = () => 'ratikka_' + laji;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aine; uniform vec3 uVarit[${n}]; uniform vec4 uPinta[${n}]; varying vec3 vVari; varying vec4 vPinta; varying vec2 vAo; varying vec3 vKohta; varying vec3 vOma;${nivel ? ' uniform mat4 uA; uniform mat4 uB;' : ''}`)
        .replace('#include <begin_vertex>', `${nivel ? `float nt = clamp((position.x + ${d.mitat.palje.toFixed(4)}) / ${(2 * d.mitat.palje).toFixed(4)}, 0., 1.); vec3 transformed = mix((uB * vec4(position, 1.)).xyz, (uA * vec4(position, 1.)).xyz, nt);` : '#include <begin_vertex>'}\nint k = int(aine.x + .5); vVari = uVarit[k]; vPinta = uPinta[k]; vAo = vec2(aine.y / 255., aine.z); vKohta = position; vOma = normal;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSisavalo; uniform float uPaiva; uniform float uLahella; varying vec3 vVari; varying vec4 vPinta; varying vec2 vAo; varying vec3 vKohta; varying vec3 vOma;' + (lasi || tarra ? '' : KUVIO))
        .replace('#include <color_fragment>', tarra ? '' : 'diffuseColor.rgb = vVari; diffuseColor.a = vPinta.z;' + (lasi ? '' : ' if (vPinta.w > .5) diffuseColor.rgb = kuvio(diffuseColor.rgb, int(vPinta.w + .5), vKohta, vOma);')).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vPinta.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vPinta.y;')
        // ympäristökuva vain heijastuksiin: hajavalo tulee pelin omista valoista
        .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace(/iblIrradiance \+= getIBLIrradiance\([^;]*;/, ''))
        .replace('#include <aomap_fragment>', lasi ? 'reflectedLight.indirectSpecular *= mix(uPaiva, uPaiva * .12, uLahella); reflectedLight.directSpecular *= 1. - .85 * uLahella;' : `
          float ao = vAo.x, sisus = step(.5, vAo.y), aos = sqrt(ao), ulos = smoothstep(0., .75, ao);
          reflectedLight.directDiffuse *= mix(.30 + .70 * ulos, .22 * aos, sisus); reflectedLight.directSpecular *= mix(ulos, .06, sisus);
          reflectedLight.indirectDiffuse *= mix(.16 + .84 * ao, .16 + .62 * aos, sisus); reflectedLight.indirectSpecular *= mix(ao * uPaiva, (.10 + .16 * aos + .42 * vPinta.y * aos) * mix(.45 * vPinta.y, 1., uPaiva), sisus); reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, vec3(dot(reflectedLight.indirectSpecular, vec3(.3, .5, .2))), .75 * sisus);
          totalEmissiveRadiance += diffuseColor.rgb * uSisavalo * sisus * mix(.08 + .92 * ao, .25 + .75 * aos, uPaiva) * (1. - .62 * vPinta.y);`)
        .replace('#include <opaque_fragment>', lasi ? 'vec3 kk = reflectedLight.indirectSpecular + reflectedLight.directSpecular; float kiilto = clamp(max(kk.r, max(kk.g, kk.b)), 0., 1.); diffuseColor.a = clamp(diffuseColor.a * mix(1., .35, uLahella) + kiilto, 0., .96);\n#include <opaque_fragment>' : '#include <opaque_fragment>');
    };
    return m;
  }
  return { U, runko: aine('runko'), lasi: aine('lasi'), nivel: aine('nivel'), tarra: aine('tarra') };
}

export async function lataaRatikka(scene, renderer, { edistyy = () => {}, vari, varjo = true, pieni = false } = {}) {
  let n = 0; const lisaa = k => { n += k; edistyy(Math.min(1, n / 1.72e6)); }, aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const [d, tiivis, N] = await Promise.all([hae(JUURI + 'ratikka.json', lisaa).then(b => JSON.parse(new TextDecoder().decode(b))), hae(JUURI + 'ratikka.tiivis.gz', lisaa), teeNaytot(JUURI, aniso)]), b = pura(d, tiivis);
  if (vari) d.varit.find(v => v.nimi === 'maali2').vari = vari;
  const { mitat: M } = d, K = teeTarrat(d.tarrat, aniso, pieni), A = teeAineet(d, heijastus(renderer), K.kuva), G = {}, ryhma = new THREE.Group(); ryhma.name = 'ratikka'; scene.add(ryhma);
  for (const o of d.osat) {
    const g = new THREE.BufferGeometry(), p16 = new Int16Array(b, ...o.p), p = new Float32Array(p16.length), a3 = new Uint8Array(b, ...o.a), a = new Uint8Array(p16.length / 3 * 4), n16 = new Int16Array(b, ...o.n), n8 = new Int16Array(p16.length / 3 * 4);
    for (let i = 0; i < p.length; i++) p[i] = p16[i] * d.mittakaava;
    for (let i = 0, j = 0; i < a3.length; i += 3, j += 4) { a[j] = a3[i]; a[j + 1] = a3[i + 1]; a[j + 2] = a3[i + 2]; n8[j] = n16[i]; n8[j + 1] = n16[i + 1]; n8[j + 2] = n16[i + 2]; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n8, 4, true)); g.setAttribute('aine', new THREE.BufferAttribute(a, 4)); g.setIndex(new THREE.BufferAttribute(o['leveä'] ? new Uint32Array(b, ...o.i) : new Uint16Array(b, ...o.i), 1)); G[o.nimi + (o.lasi ? '_lasi' : '')] = { g, o };
  }
  const hehku = (vari, tumma, e = 0) => new THREE.MeshStandardMaterial({ color: tumma, emissive: vari, emissiveIntensity: e, roughness: .4 });
  const verkko = (nimi, aine) => { const { g, o } = G[nimi], m = new THREE.Mesh(g, aine ?? (o.lasi ? A.lasi : A.runko)); m.name = nimi; m.position.fromArray(o.origo); if (o.lasi) m.renderOrder = 3; else { m.castShadow = true; m.receiveShadow = true; } return m; };

  function puolisko(etu) { // etu: +X eteenpäin; taka: sama malli käännettynä
    const v = { etu, ryhma: new THREE.Group(), kaanto: new THREE.Group(), telit: [], pyorat: [], ovet: [], valot: { ajovalot: hehku('#fff3dc', etu ? '#e9e6de' : '#6d7375'), paivavalot: hehku('#ffffff', etu ? '#e9ecec' : '#4c5254'), takavalot: hehku('#ff0600', '#4a0c08'), jarruvalot: hehku('#ff0800', '#4a0c08'), vilkut: hehku('#ff9a1a', '#6b4210') } };
    v.ryhma.add(v.kaanto); if (!etu) v.kaanto.rotation.y = Math.PI; const k = v.kaanto;
    k.add(verkko('kori'), verkko('kori_lasi'), verkko('sisavalot', sisavalo)); for (const [l, m] of Object.entries(v.valot)) k.add(verkko(l, m));
    for (const i of [1, 2]) {
      const t = new THREE.Group(); t.position.fromArray(G['teli' + i].o.origo); const m = verkko('teli' + i); m.position.set(0, 0, 0); t.add(m); k.add(t); v.telit.push(t);
      for (const j of [2 * i - 1, 2 * i]) { const w = verkko('pyora' + j); w.position.sub(t.position); t.add(w); v.pyorat.push(w); }
    }
    for (const o of d.ovet) { const g = new THREE.Group(), q = o.nimi.replace('osa_', ''); g.add(verkko(q), verkko(q + '_lasi')); k.add(g); v.ovet.push({ g, puoli: (o.puoli === 'A' ? -1 : 1) * (etu ? 1 : -1), sivu: o.puoli === 'A' ? -1 : 1, suunta: o.suunta, ulos: o.ulos, liuku: o.liuku }); }
    if (etu) { k.add(verkko('vir')); v.vir = Object.fromEntries(['alavarsi', 'ohjaustanko', 'ylavarsi', 'kelkka'].map(q => { const m = verkko(q); k.add(m); return [q, m]; })); } else k.add(verkko('akku'));
    for (const q of d.naytot) if (etu || !q.laji.startsWith('ohjaamo')) k.add(N.pinta(q)); { const m = new THREE.Mesh(K.g, A.tarra); m.renderOrder = 2; m.receiveShadow = true; k.add(m); }
    ryhma.add(v.ryhma); return v;
  }
  const sisavalo = hehku('#fff1d8', '#f3efe4', .55), etu = puolisko(true), taka = puolisko(false), nivel = new THREE.Group(); { const m = verkko('nivel', A.nivel); m.frustumCulled = false; nivel.add(m, verkko('nivel_jaykka')); ryhma.add(nivel); }
  if (varjo) { // pehmeä varjo ratikan alle, kun pelissä ei ole varjokarttaa
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'), I = x.createImageData(256, 64);
    for (let j = 0; j < 64; j++) for (let i = 0; i < 256; i++) { const u = Math.min(i, 255 - i) / 255 * 15.2, w = Math.min(j, 63 - j) / 63 * 3.8, e = t => { const q = Math.min(1, t / .85); return q * q * (3 - 2 * q); }; I.data[(j * 256 + i) * 4 + 3] = 168 * e(w) * e(i > 127 ? u : u * .8); }
    x.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(c), m = new THREE.MeshBasicMaterial({ map: t, color: 0x000000, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
    for (const v of [etu, taka]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(13.95, 3.5).rotateX(-Math.PI / 2), m); q.position.set(.275, .045, 0); q.renderOrder = 1; v.kaanto.add(q); }
    const q = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 3.5).rotateX(-Math.PI / 2), m); q.geometry.attributes.uv.array.set([0, 1, 1, 1, 0, 0, 1, 0]); q.position.y = .045; q.renderOrder = 1; nivel.add(q);
  }

  // virroittimen varret lasketaan langan korkeudesta (kaksi vartta, polvi niiden leikkauksessa)
  const V = d.virroitin, P0 = [V.alanivel[0], V.alanivel[2]], suuntaKulma = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), K0 = [V.polvi[0], V.polvi[2]], H0 = [V.kelkka[0], V.kelkka[2]], Q0 = [V.ohjaustanko[0], V.ohjaustanko[2]], S0 = [K0[0] + .085, K0[1] - .055];
  function virroitin(lanka) {
    const H = [H0[0], lanka - (V.langan_korkeus - H0[1])], dx = H[0] - P0[0], dy = H[1] - P0[1], D = Math.min(Math.hypot(dx, dy), V.alavarsi + V.ylavarsi - .001), a = (V.alavarsi ** 2 - V.ylavarsi ** 2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, V.alavarsi ** 2 - a * a)), K = [P0[0] + a * dx / D + h * dy / D, P0[1] + a * dy / D - h * dx / D], v = etu.vir;
    v.alavarsi.rotation.z = suuntaKulma(P0, K) - suuntaKulma(P0, K0); const y = suuntaKulma(K, H) - suuntaKulma(K0, H0); v.ylavarsi.rotation.z = y; v.ylavarsi.position.set(K[0], K[1], 0); v.kelkka.position.set(H[0], H[1], 0);
    const c = Math.cos(y), s = Math.sin(y), S = [K[0] + .085 * c + .055 * s, K[1] + .085 * s - .055 * c]; v.ohjaustanko.rotation.z = suuntaKulma(Q0, S) - suuntaKulma(Q0, S0);
  }

  const Y = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), c = new THREE.Vector3(), e = new THREE.Vector3(), z = new THREE.Vector3(), y = new THREE.Vector3(), m4 = new THREE.Matrix4(), T = new THREE.Matrix4(), q1 = new THREE.Quaternion();
  const [t0, t1] = M.telit, X = x => M.nivel + x; // telin etäisyys nivelestä
  const EA = new THREE.Matrix4(), EB = new THREE.Matrix4(), b0 = new THREE.Vector3(), b1 = new THREE.Vector3(), jp = new THREE.Vector3(), q2 = new THREE.Quaternion();
  function puolikas(v, kohta, s, suunta, sivu) { // molemmat telit kiskoille, kori niiden varaan
    const j = v.etu ? 1 : -1, xa = j * X(v.etu ? t0 : t1), xb = j * X(v.etu ? t1 : t0); // xa = edempi teli ajosuunnassa
    a.fromArray(kohta(s + suunta * xa, sivu)); c.fromArray(kohta(s + suunta * xb, sivu)); e.copy(a).sub(c).normalize(); z.copy(e).cross(Y).normalize(); y.copy(z).cross(e);
    v.ryhma.position.copy(c).lerp(a, (j * M.nivel - xb) / (xa - xb)); v.ryhma.quaternion.setFromRotationMatrix(m4.makeBasis(e, y, z)); v.ryhma.updateMatrix();
  }
  function sijoita(kohta, s, suunta = 1, sivu = 0, matka = s * suunta) {
    let d = 0; // jyrkässä kaarteessa puoliskoja siirretään radan suunnassa, kunnes niiden päät kohtaavat nivelessä
    for (let k = 0; k < 3; k++) {
      puolikas(etu, kohta, s + suunta * d, suunta, sivu); puolikas(taka, kohta, s - suunta * d, suunta, sivu);
      EA.copy(etu.ryhma.matrix).multiply(T.makeTranslation(-M.nivel, 0, 0)); EB.copy(taka.ryhma.matrix).multiply(T.makeTranslation(M.nivel, 0, 0));
      a.setFromMatrixPosition(EA).sub(c.setFromMatrixPosition(EB)); e.set(1, 0, 0).applyQuaternion(q1.copy(etu.ryhma.quaternion).slerp(taka.ryhma.quaternion, .5)); const g = a.dot(e); if (Math.abs(g) < 5e-4) break; d -= g / 2;
    }
    jp.setFromMatrixPosition(EA).add(a.setFromMatrixPosition(EB)).multiplyScalar(.5); // nivelen paikka: kumpikin kori kääntyy uloimman telinsä ympäri sinne
    for (const v of [etu, taka]) {
      const j = v.etu ? 1 : -1, s1 = s + suunta * j * d, u0 = b0.fromArray(kohta(s1 + suunta * j * X(t0), sivu)), k0 = b1.setFromMatrixPosition(v.etu ? EA : EB);
q1.setFromUnitVectors(k0.sub(u0).normalize(), c.copy(jp).sub(u0).normalize()); v.ryhma.position.sub(u0).applyQuaternion(q1).add(u0); v.ryhma.quaternion.premultiply(q1); v.ryhma.updateMatrixWorld(true); q2.copy(v.kaanto.getWorldQuaternion(q2)).invert();
      [t0, t1].forEach((t, i) => { // teli seuraa kiskoa: kääntyy ja nyökkää korin alla
        const x = s1 + suunta * j * X(t), h = suunta * j * M.akseli; e.fromArray(kohta(x + h, sivu)).sub(b1.fromArray(kohta(x - h, sivu))).applyQuaternion(q2).normalize(); const T_ = v.telit[i];
        T_.rotation.set(0, Math.atan2(-e.z, e.x), Math.asin(e.y), 'YZX'); T_.position.copy(v.kaanto.worldToLocal(b1.fromArray(kohta(x, sivu)))); });
      for (const w of v.pyorat) w.rotation.z = -j * matka / M.pyora; v.ryhma.updateMatrixWorld(true);
    }
    // nivel puoliskojen väliin: palje venyy varjostimessa päästä päähän
    EA.copy(etu.ryhma.matrix).multiply(T.makeTranslation(-M.nivel, 0, 0)); EB.copy(taka.ryhma.matrix).multiply(T.makeTranslation(M.nivel, 0, 0));
    a.setFromMatrixPosition(EA); c.setFromMatrixPosition(EB); nivel.position.copy(a).add(c).multiplyScalar(.5); nivel.quaternion.copy(etu.ryhma.quaternion).slerp(taka.ryhma.quaternion, .5); nivel.updateMatrixWorld(true);
    T.copy(nivel.matrix).invert(); A.U.uA.value.multiplyMatrices(T, EA); A.U.uB.value.multiplyMatrices(T, EB); return a.distanceTo(c);
  }
  const vara = () => Math.max(...[etu, taka].flatMap(v => v.telit.map(t => Math.abs(t.position.z))));
  const auki = { 1: 0, [-1]: 0 };
  function ovet(puoli, k) { // puoli 1 = oikea ajosuuntaan, -1 = vasen; k 0 = kiinni, 1 = auki. Ovi tulee ensin ulos ja liukuu sitten kyljen viereen.
    if (auki[puoli] === k) return; auki[puoli] = k; const u = Math.min(1, k / .18), l = Math.max(0, (k - .14) / .86), p = t => t * t * (3 - 2 * t);
    for (const v of [etu, taka]) for (const o of v.ovet) if (o.puoli === puoli) o.g.position.set(o.suunta * o.liuku * p(l), 0, o.sivu * o.ulos * p(u)); N.paivita({ ovet: Math.max(auki[1], auki[-1]) });
  }
  function valot({ yo = 0, jarru = false, sisa = true, vilkku = false, ohjaamossa = false } = {}) { // ohjaamossa: yöllä kuljettajan tila on pimeä, jotta ulos näkee
    const p = 1 - .92 * yo; etu.valot.ajovalot.emissiveIntensity = yo > .3 ? 6 : 1.6; etu.valot.paivavalot.emissiveIntensity = 1.7; taka.valot.ajovalot.emissiveIntensity = taka.valot.paivavalot.emissiveIntensity = 0; etu.valot.takavalot.emissiveIntensity = etu.valot.jarruvalot.emissiveIntensity = 0; taka.valot.takavalot.emissiveIntensity = .75; taka.valot.jarruvalot.emissiveIntensity = jarru ? 1.15 : .06;
    for (const v of [etu, taka]) v.valot.vilkut.emissiveIntensity = vilkku ? 2.5 : 0; sisavalo.emissiveIntensity = sisa ? (yo > .3 ? 1.5 : 1.15) : 0; A.U.uSisavalo.value.set('#fff6ea').lerp(YOSAVY, yo).multiplyScalar(sisa ? (.34 - (.02 + .27 * ohjaamossa) * yo) : 0); A.U.uPaiva.value = p; N.paivita({ jarru });
  }
  // kamerat ratikan mukana: kuljettajan silmät ja matkustamo, josta näkyy seuraavan pysäkin näyttö
  const KAMERAT = { ohjaamo: { v: etu, p: [5.26, 1.74, 0], k: [15.2, -.45, 0], fov: 64 }, matkustamo: { v: etu, p: [-1.62, 1.98, .06], k: [1.2, 2.0, -.02], fov: 58 }, perala: { v: taka, p: [-1.62, 1.98, .06], k: [1.2, 2.0, -.02], fov: 58 } };
  const kp = new THREE.Vector3(), kk = new THREE.Vector3();
  function kamera(nimi, kam) { const K = KAMERAT[nimi]; A.U.uLahella.value = K ? 1 : 0; if (!K) return false; kam.position.copy(K.v.kaanto.localToWorld(kp.fromArray(K.p))); kam.up.set(0, 1, 0); kam.lookAt(K.v.kaanto.localToWorld(kk.fromArray(K.k))); if (kam.fov !== K.fov) { kam.fov = K.fov; kam.updateProjectionMatrix(); } return true; }
  K.pysakit([]); virroitin(5.65); valot(); ovet(1, 0); N.paivita({});
  return { ryhma, sijoita, vara, ovet, valot, virroitin, kamera, naytto: N.paivita, reitti: K.pysakit, nayttotila: N.tila, naytot: N, osat: { etu, taka, nivel }, mitat: { pituus: 2 * (M.nivel + M.nokka), leveys: 2.65, telit: [X(t0), X(t1), -X(t1), -X(t0)], lattia: M.lattia, virroitinalas: 4.55, leikkaus: [['etu', 5.8], ['etu', -6.7], ['taka', 5.8]], ovet: [X(1.85), X(-1.95), -X(-1.95), -X(1.85)] },
    maalaa(v) { d.varit.forEach((q, i) => { if (q.nimi === 'maali2') A.U.uVarit.value[i].set(v); }); }, nayta(x) { ryhma.visible = x; } };
}
