// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Matkustajat: odottavat laiturilla, nousevat ovista kyytiin, istuvat tai seisovat ja jäävät pois omalla pysäkillään.
// Kaikki hahmot ovat yhtä verkkoa. Raajat taipuvat varjostimessa, joten kävely ja istuminen eivät vaadi luurankoa.
import * as THREE from 'three';
import { RAIDEVALI } from './ajo.js';
import { arpa } from './aineet.js';
import { valaise } from './valot.js';

const LAITURI = { reuna: 2.97, korkeus: .28, puoli: 21, luiska: 3.2 };   // samat mitat kuin rakenteet.js
const LATTIA = .36, ISTUIN = .80, ENINTAAN = 190;
// istuimet yhdessä puolikkaassa: selkänojan x, sivu (+ = vasen), katse (1 = ohjaamoon päin, 0 = käytävälle)
const ISTUIMET = [3.9, -4.1].flatMap(xb => [1, -1].flatMap(s => [.655, 1.062].flatMap(y => [[xb - 1.13, s * y, 1], [Math.min(xb + 1.13, 4.845), s * y, -1]])))
  .concat([.655, 1.062].flatMap(y => [[-1.1, y, 1], [1.02, y, -1]]), [[-5.8, .955, 0], [-5.8, -.955, 0]]);
const SEISOMAPAIKAT = [[.45, -.78], [-.15, -.82], [-.7, -.78], [2.3, .12], [1.35, -.05], [-2.35, .1], [.1, .05], [-3.1, 0], [3.2, .05]];
const OVET = [1.85, -1.95];
const PAINO = { Satama: 9, Kauppatori: 15, Tuomiokirkko: 9, Yliopisto: 11, Keskussairaala: 10, 'Kupittaan kampus': 10, 'Varissuon liikekeskus': 10, 'Vanha asema': 8 };

// ---------------------------------------------------------------- hahmon muoto
function muoto() { // katse +z, jalat nollassa, pituus 1,76 m. tunnus: väripaikka, nivel, valinta
  const p = [], t = [], ix = [];
  const loft = (renkaat, N, osa, nivel, valinta = 0, kulma = 2) => { // rengas: y, puolileveys, puolisyvyys, x, z
    const o = p.length / 3;
    for (const [y, a, b, cx = 0, cz = 0] of renkaat) for (let i = 0; i < N; i++) {
      const w = i / N * 6.2832, c = Math.cos(w), s = Math.sin(w), e = 2 / kulma;
      p.push(cx + a * Math.sign(c) * Math.abs(c) ** e, y, cz + b * Math.sign(s) * Math.abs(s) ** e); t.push(osa, nivel, valinta);
    }
    for (let j = 0; j < renkaat.length - 1; j++) for (let i = 0; i < N; i++) { const a = o + j * N + i, b = o + j * N + (i + 1) % N; ix.push(a, a + N, b, b, a + N, b + N); }
  };
  loft([[.85, .001, .001], [.85, .165, .112], [.93, .178, .122], [1.03, .166, .114], [1.13, .154, .104], [1.25, .174, .114, 0, .004], [1.35, .188, .118, 0, .006], [1.41, .192, .11], [1.45, .165, .094, 0, -.002], [1.485, .1, .072, 0, -.002], [1.503, .062, .06, 0, .002], [1.505, .03, .03, 0, .002]], 14, 2, 0);
  loft([[1.46, .054, .054, 0, 0], [1.55, .05, .052, 0, .006]], 9, 0, 9);
  loft([[1.522, .001, .001, 0, .04], [1.528, .03, .032, 0, .045], [1.555, .056, .066, 0, .024], [1.6, .069, .087, 0, .014], [1.65, .075, .096, 0, .006], [1.7, .075, .094], [1.735, .062, .076], [1.758, .001, .001]], 12, 0, 9);
  loft([[1.655, .001, .001, 0, .094], [1.65, .009, .012, 0, .1], [1.622, .015, .022, 0, .1], [1.612, .001, .001, 0, .1]], 6, 0, 9);
  for (const m of [-1, 1]) loft([[1.638, .001, .001, m * .03, .092], [1.645, .011, .006, m * .03, .096], [1.652, .001, .001, m * .03, .092]], 6, 7, 9);
  loft([[1.585, .06, .02, 0, -.068], [1.6, .078, .07, 0, -.03], [1.66, .084, .092, 0, -.012], [1.71, .082, .1, 0, -.003], [1.755, .06, .072], [1.778, .001, .001]], 12, 1, 9, 1);
  loft([[1.36, .03, .012, 0, -.112], [1.4, .075, .026, 0, -.108], [1.52, .084, .05, 0, -.07], [1.6, .086, .078, 0, -.026], [1.66, .087, .094, 0, -.012], [1.71, .084, .101, 0, -.003], [1.758, .06, .072], [1.782, .001, .001]], 12, 1, 9, 2);
  loft([[1.655, .089, .108], [1.69, .089, .108], [1.735, .078, .093], [1.785, .045, .055], [1.8, .001, .001]], 12, 5, 9, 3);
  for (const m of [-1, 1]) {
    const V = m > 0 ? 1 : 3, K = m > 0 ? 5 : 7;
    loft([[.95, .078, .09, m * .086], [.8, .087, .098, m * .09], [.65, .073, .083, m * .092], [.56, .063, .071, m * .093], [.5, .059, .067, m * .093]], 9, 3, V);
    loft([[.5, .059, .067, m * .093], [.44, .058, .068, m * .094, -.003], [.36, .058, .066, m * .094, -.006], [.2, .049, .054, m * .095, -.004], [.075, .052, .056, m * .096, .002]], 9, 3, V + 1);
    loft([[0, .001, .001, m * .1, .05], [0, .045, .13, m * .1, .05], [.035, .047, .13, m * .1, .05], [.075, .043, .085, m * .098, .02], [.115, .04, .05, m * .096, -.002]], 10, 4, V + 1);
    loft([[1.468, .001, .001, m * .172], [1.45, .042, .05, m * .184], [1.41, .053, .06, m * .2], [1.34, .054, .058, m * .214], [1.2, .045, .049, m * .231], [1.14, .041, .045, m * .236]], 9, 2, K);
    loft([[1.14, .041, .045, m * .236], [1.08, .039, .043, m * .239], [1.0, .037, .04, m * .242], [.9, .03, .033, m * .245]], 9, 2, K + 1);
    loft([[.905, .022, .028, m * .245], [.86, .019, .043, m * .245, .004], [.8, .015, .034, m * .243, .008], [.77, .001, .001, m * .242, .008]], 7, 0, K + 1);
    if (m < 0) loft([[.735, .001, .001, m * .235, .05], [.736, .036, .005, m * .235, .05], [.88, .036, .005, m * .235, .05], [.881, .001, .001, m * .235, .05]], 8, 7, K + 1, 6, 6);
  }
  loft([[.96, .001, .001, 0, -.18], [.965, .13, .06, 0, -.185], [1.1, .15, .09, 0, -.195], [1.3, .145, .08, 0, -.185], [1.42, .1, .05, 0, -.155], [1.44, .001, .001, 0, -.15]], 10, 5, 0, 4, 3.4);
  loft([[.6, .001, .001, .31], [.602, .045, .15, .31], [.72, .05, .16, .31], [.83, .03, .13, .31], [.835, .001, .001, .31]], 10, 5, 6, 5, 3.4);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('tunnus', new THREE.Float32BufferAttribute(t, 3)); g.setIndex(ix); g.computeVertexNormals();
  return g;
}

const varit = l => `vec3[${l.length}](${l.map(h => { const c = new THREE.Color(h); return `vec3(${[c.r, c.g, c.b].map(v => v.toFixed(4))})`; })})`;
const GLSL = `
  attribute vec3 tunnus; attribute vec4 aAsento; attribute vec4 aMuut; uniform float uAika; varying vec3 vIho; varying vec2 vHaive;
  const vec3 IHO[6] = ${varit(['#e3b899', '#d9a681', '#c78d66', '#e8c3a8', '#8a5a3c', '#5f3d2a'])};
  const vec3 TUKKA[7] = ${varit(['#3a2a1f', '#1d1a18', '#7a5a38', '#b8965a', '#8c8a86', '#5b3421', '#c9c4ba'])};
  const vec3 TAKKI[14] = ${varit(['#33415a', '#7d342e', '#4d5a45', '#2b2f33', '#b08d55', '#d8d4c8', '#516f86', '#8c4a5e', '#c26a3a', '#3f6b5c', '#6d6f73', '#c9b23f', '#20252b', '#9fb2bd'])};
  const vec3 HOUSUT[7] = ${varit(['#2a2f3b', '#3d4a63', '#1e2023', '#6a5c49', '#4a4d50', '#8d8674', '#56657c'])};
  const vec3 KENGAT[4] = ${varit(['#1b1a19', '#e4e2dc', '#4b3526', '#6d6f73'])};
  const vec3 LAUKUT[6] = ${varit(['#23272c', '#7a4a2c', '#a33a2e', '#3c5a4a', '#c9a24a', '#33476a'])};
  float ar(float k) { return fract(sin(aMuut.x * 91.7 + k * 47.31) * 43758.5453); }
  void taita(inout vec3 p, inout vec3 n, vec2 c, float a) { float s = sin(a), q = cos(a); p.yz -= c; p.yz = vec2(p.y * q + p.z * s, p.z * q - p.y * s) + c; n.yz = vec2(n.y * q + n.z * s, n.z * q - n.y * s); }
  void asento(inout vec3 p, inout vec3 n) {
    int nivel = int(tunnus.y + .5), val = int(tunnus.z + .5), lisa = int(aMuut.w + .5), tukka = lisa % 4, laukku = lisa / 4;
    float istuu = aAsento.x, kay = aAsento.y, v = aAsento.z, kasi = aAsento.w;
    if ((val == 1 && tukka != 0 && tukka != 3) || (val == 2 && tukka != 1) || (val == 3 && tukka != 2) || (val == 4 && (laukku != 1 || istuu > .4)) || (val == 5 && (laukku != 2 || istuu > .4)) || (val == 6 && kasi < .5)) { p = vec3(0., 1.2, 0.); return; }
    if (nivel == 9) { // pää kääntyilee hieman
      float k = (sin(uAika * (.23 + .2 * ar(1.)) + ar(2.) * 40.) + sin(uAika * .11 + ar(3.) * 40.)) * .28 * (1. - kay), s = sin(k), q = cos(k); p.xz = vec2(p.x * q + p.z * s, p.z * q - p.x * s); n.xz = vec2(n.x * q + n.z * s, n.z * q - n.x * s);
      if (kasi > .5) taita(p, n, vec2(1.5, 0.), .32 * kasi);
    }
    if (nivel >= 1 && nivel <= 4) {
      float o = nivel <= 2 ? v : v + 3.14159, reisi = kay * .44 * sin(o) + istuu * 1.5, polvi = -kay * (.12 + .85 * max(0., cos(o))) - istuu * (1.42 - .3 * ar(4. + float(nivel <= 2)));
      taita(p, n, vec2(.5, 0.), polvi * smoothstep(.57, .43, p.y)); // nivel taipuu pehmeästi, joten saumaan ei tule rakoa
      taita(p, n, vec2(.9, 0.), reisi);
    }
    if (nivel >= 5 && nivel <= 8) {
      bool vas = nivel <= 6; float o = vas ? v + 3.14159 : v, olka = kay * .36 * sin(o) + istuu * .36, kyyn = .1 + kay * .25 + istuu * (.5 + .25 * ar(6.)), ola = smoothstep(1.475, 1.37, p.y);
      if (!vas && kasi > 0.) { olka = mix(olka, .42, kasi); kyyn = mix(kyyn, 1.75, kasi); }
      if (!vas && kasi < 0.) { olka = mix(olka, 2.45, -kasi); kyyn = mix(kyyn, .35, -kasi); }
      taita(p, n, vec2(1.14, 0.), kyyn * smoothstep(1.21, 1.07, p.y));
      taita(p, n, vec2(1.42, 0.), olka * ola);
    }
    p.y += kay * .022 * abs(cos(v)) - istuu * .81;
  }
  vec3 hahmonvari() {
    int o = int(tunnus.x + .5);
    return o == 0 ? IHO[int(pow(ar(10.), 1.5) * 5.99)] : o == 1 ? TUKKA[int(ar(11.) * 6.99)] : o == 2 ? TAKKI[int(ar(12.) * 13.99)] : o == 3 ? HOUSUT[int(ar(13.) * 6.99)] : o == 4 ? KENGAT[int(ar(14.) * 3.99)] : o == 5 ? LAUKUT[int(ar(15.) * 5.99)] : vec3(.02);
  }`;
const PIILO = '\n { vec4 juuri = modelViewMatrix * instanceMatrix * vec4(0., 1.2 - aAsento.x * .8, 0., 1.); if (length(juuri.xyz) < .62) gl_Position = vec4(2., 2., 2., 1.); }';   // kameran päällä seisova ei peitä kuvaa
const HAIVE = 'if (vHaive.x < fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.99, 78.23))) * 43758.5)) discard;\n';

function hahmoaine(aika) {
  const m = new THREE.MeshStandardMaterial({ roughness: .88, envMapIntensity: .8 }), sy = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = s => {
    s.uniforms.uAika = aika;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normal, hp = position; asento(hp, objectNormal); vIho = hahmonvari(); vHaive = aMuut.yz;')
      .replace('#include <begin_vertex>', 'vec3 transformed = hp;').replace('#include <project_vertex>', '#include <project_vertex>' + PIILO);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vIho; varying vec2 vHaive;').replace('#include <color_fragment>', HAIVE + 'diffuseColor.rgb = vIho;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vHaive.y; reflectedLight.directDiffuse *= mix(.55, 1., step(.9, vHaive.y));');
  };
  sy.onBeforeCompile = s => {
    s.uniforms.uAika = aika;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL).replace('#include <begin_vertex>', 'vec3 transformed = position, hn = normal; asento(transformed, hn); vHaive = aMuut.yz; vIho = vec3(0.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vHaive;').replace('#include <map_fragment>', HAIVE);
  };
  return [valaise(m, { kerroin: 'step(.9, vHaive.y)', oma: 'vIho * .42 * (1. - step(.9, vHaive.y))' }), sy];   // kyydissä valaisee matkustamo
}

// ---------------------------------------------------------------- liike
const rajaa = (v, a, b) => Math.max(a, Math.min(b, v));
const kohti = (v, w, dv) => v < w ? Math.min(w, v + dv) : Math.max(w, v - dv);

export function teeMatkustajat(scene, d, rata, ratikka, ajo, siemen = Date.now()) {
  const { t } = ajo, aika = { value: 0 }, [aine, syvyys] = hahmoaine(aika), geo = muoto();
  const asento = new THREE.InstancedBufferAttribute(new Float32Array(ENINTAAN * 4), 4), muut = new THREE.InstancedBufferAttribute(new Float32Array(ENINTAAN * 4), 4);
  geo.setAttribute('aAsento', asento); geo.setAttribute('aMuut', muut);
  const verkko = new THREE.InstancedMesh(geo, aine, ENINTAAN);
  verkko.customDepthMaterial = syvyys; verkko.frustumCulled = false; verkko.castShadow = verkko.receiveShadow = true; verkko.count = 0; scene.add(verkko);
  const puolikkaat = [ratikka.osat.etu.kaanto, ratikka.osat.taka.kaanto];
  let r = arpa(siemen), hahmot = [], laiturit = new Map(), varatut = new Set(), vaihe = null, kulunut = 0, kuski = null, laskuri = 0;
  const sek = (a, b) => a + (b - a) * r(), valitse = l => l[r() * l.length | 0];

  function hahmo(o) {
    const h = { v: null, x: 0, y: 0, z: 0, kulma: 0, katse: null, polku: [], istuu: 0, istuTavoite: 0, kay: 0, askel: r() * 6, kasi: 0, kasiTavoite: 0, siemen: ++laskuri * .618 % 1 + r() * .001, haive: 1, haiveTavoite: 1, koko: sek(.92, 1.06), vauhti: sek(1.05, 1.45), lisa: (r() < .45 ? 0 : r() < .7 ? 1 : 2) + 4 * (r() < .3 ? 1 : r() < .35 ? 2 : 0), viive: 0, tila: 'odottaa', ...o };
    if (r() < .1) h.koko = sek(.7, .82);
    hahmot.push(h);
    return h;
  }
  // laiturin piste radan mitoissa: s ja sivuetäisyys radan keskeltä
  function laiturilla(m, puoli, s, sivu) {
    const [x, y, z] = rata.kohta(s, puoli * sivu), e = Math.abs(s - m), L = LAITURI;
    const k = sivu > L.reuna && sivu < 5.9 && e < L.puoli ? L.korkeus * rajaa((L.puoli - e) / L.luiska, 0, 1) : -.06;
    return { v: null, x, y: y + k, z };
  }
  const ovenS = (v, i) => t.s + t.suunta * (v ? -1 : 1) * (6.7 + OVET[i]), oikea = v => v ? -1 : 1;   // oikea kylki puolikkaan omissa akseleissa
  function istuinpiste(i) { const [x, y, e] = ISTUIMET[i]; return e ? { x: x + e * .19, z: -y, kulma: e * Math.PI / 2 } : { x, z: -y * .93, kulma: y > 0 ? 0 : Math.PI }; }
  function paikanHaku(v, x) { // vapaa istuin läheltä ovea, muuten seisomapaikka
    const vapaat = ISTUIMET.map((q, i) => ({ avain: `${v}i${i}`, i, e: Math.abs(q[0] - x) + r() * 2.6 })).filter(q => !varatut.has(q.avain)).sort((a, b) => a.e - b.e);
    if (vapaat.length && r() > .07) return { avain: vapaat[0].avain, v, istuin: vapaat[0].i };
    const seis = SEISOMAPAIKAT.map((q, i) => ({ avain: `${v}s${i}`, i, e: Math.abs(q[0] - x) + r() })).filter(q => !varatut.has(q.avain)).sort((a, b) => a.e - b.e);
    return seis.length ? { avain: seis[0].avain, v, seisoo: seis[0].i } : vapaat.length ? { avain: vapaat[0].avain, v, istuin: vapaat[0].i } : null;
  }
  const sisaan = (v, x, z) => ({ v, x, y: LATTIA, z });
  function asetu(h) { // paikalleen istumaan tai seisomaan
    const { istuin, seisoo } = h.paikka;
    if (istuin !== undefined) { const q = istuinpiste(istuin); h.katse = q.kulma; h.istuTavoite = 1; h.maali = [q.x, ISTUIN, q.z]; h.kasiTavoite = r() < .35 ? 1 : 0; } else { h.katse = r() * 6.28; h.kasiTavoite = seisoo > 2 ? -1 : r() < .5 ? 1 : 0; }
    h.tila = 'kyydissa';
  }
  function kohdepysakki(alku) { // painotettu määränpää myöhemmistä pysäkeistä
    const l = t.pysakit.slice(alku).map((q, i) => (PAINO[q.nimi] ?? 4) * (i < 1 ? .8 : 1)); let a = r() * l.reduce((x, y) => x + y, 0);
    for (let i = 0; i < l.length; i++) if ((a -= l[i]) <= 0) return alku + i;
    return t.pysakit.length - 1;
  }
  function tayta(q, puoli) { // odottajat yhdelle laiturille
    const l = [], n = Math.round((PAINO[q.nimi] ?? 4) * sek(.55, 1.15)), penkki = [-1.8, -.7, .65, 1.75].sort(() => r() - .5);
    for (let i = 0; i < n; i++) {
      const h = hahmo({ laituri: q, puoli });
      if (penkki.length && r() < .28) { const s = q.m + penkki.pop(), k = laiturilla(q.m, puoli, s, 5.03); Object.assign(h, k, { y: k.y + .485, istuu: 1, istuTavoite: 1, s, sivu: 5.03 }); } else {
        for (let e = 0; e < 14; e++) { h.s = q.m + sek(-12.5, 12.5); h.sivu = sek(3.75, 5.15); if (!l.some(o => Math.hypot(o.s - h.s, o.sivu - h.sivu) < .75) && !(Math.abs(h.s - q.m) < 3 && h.sivu > 4.5) && !(Math.abs(Math.abs(h.s - q.m) - 4.8) < .5 && h.sivu > 4.1)) break; }
        Object.assign(h, laiturilla(q.m, puoli, h.s, h.sivu)); h.kasi = h.kasiTavoite = r() < .4 ? 1 : 0;
      }
      const [a, b] = rata.suunta(h.s); h.kulma = Math.atan2(b * puoli, -a * puoli) + (h.istuu ? 0 : sek(-.9, .9)); // kasvot rataan päin
      l.push(h);
    }
    laiturit.set(`${q.nimi}${puoli}`, l);
    return l;
  }
  function alusta() {
    hahmot = []; laiturit = new Map(); varatut = new Set(); vaihe = null; r = arpa(siemen + laskuri);
    kuski = hahmo({ v: 0, x: 5.27, y: .95, z: 0, kulma: Math.PI / 2, istuu: 1, istuTavoite: 1, tila: 'kuski', koko: 1, lisa: 0, kasi: .45, kasiTavoite: .45 });
    const lahto = t.pysakit[0], reitilla = lahto !== d.pysakit[0] && lahto !== d.pysakit.at(-1);
    for (let i = 0; i < (reitilla ? 17 : 0); i++) { // matkan varrella kyydissä on jo väkeä
      const v = i % 2, p = paikanHaku(v, sek(-5, 4)); if (!p) break; varatut.add(p.avain);
      const h = hahmo({ v, y: LATTIA, paikka: p, kohde: kohdepysakki(1) }); asetu(h); h.istuu = h.istuTavoite; h.kasi = h.kasiTavoite; h.kulma = h.katse;
      if (h.maali) [h.x, h.y, h.z] = h.maali; else [h.x, h.z] = SEISOMAPAIKAT[p.seisoo];
    }
    lahella();
  }
  function lahella() { // laiturien väki syntyy ja poistuu kaukana ratikasta
    t.pysakit.forEach((q, i) => {
      const e = Math.abs(q.m - t.s);
      for (const puoli of [-1, 1]) {
        const avain = `${q.nimi}${puoli}`, oma = puoli === t.suunta;
        if (e < 430 && !laiturit.has(avain) && !(oma && (i < t.seuraava || i === t.pysakit.length - 1))) tayta(q, puoli);
        else if (e > 460 && laiturit.has(avain)) { laiturit.delete(avain); hahmot = hahmot.filter(h => h.laituri !== q || h.puoli !== puoli || h.v !== null); }
      }
    });
  }
  // pois jäävä kävelee ennakkoon oven eteen
  function ovelle(h) {
    const v = h.v, x = h.x; h.ovi = Math.abs(OVET[0] - x) < Math.abs(OVET[1] - x) ? 0 : 1; h.kaista = (h.siemen * 1000 | 0) % 2 ? .3 : -.3;
    h.tila = 'ovella'; h.istuTavoite = 0; h.kasiTavoite = 0; h.katse = null; varatut.delete(h.paikka.avain);
    h.polku = [sisaan(v, rajaa(x, -5.2, 4.4), 0), sisaan(v, OVET[h.ovi] + h.kaista * 1.2, oikea(v) * -.1)];
  }
  function ulos(h, m) {
    const v = h.v, x = OVET[h.ovi] + h.kaista, puoli = t.suunta, s = ovenS(v, h.ovi), pää = r() < .5 ? -1 : 1, S = s + (v ? -1 : 1) * t.suunta * h.kaista;
    h.tila = 'poistuu'; h.kohde = -1;
    h.polku = [sisaan(v, x, oikea(v) * .9), laiturilla(m, puoli, S, 3.55), laiturilla(m, puoli, S + pää * 1.4, sek(3.7, 4.05)), laiturilla(m, puoli, m + pää * 17.4, sek(3.5, 4.2)), laiturilla(m, puoli, m + pää * 21.5, 4.4), laiturilla(m, puoli, m + pää * 30, sek(5.2, 6.4)), laiturilla(m, puoli, m + pää * 62, sek(5.8, 6.6))];
    h.ulkona = 2;
  }
  function kyytiin(h, m) {
    let paras = null;
    for (const v of [0, 1]) for (const i of [0, 1]) { const e = Math.abs(ovenS(v, i) - h.s) + vaihe.jono[v * 2 + i] * .9; if (!paras || e < paras.e) paras = { v, i, e }; }
    const { v, i } = paras, p = paikanHaku(v, OVET[i]); if (!p) return;
    varatut.add(p.avain); const n = vaihe.jono[v * 2 + i]++, kaista = n % 2 ? .28 : -.28, x = OVET[i] + kaista, o = oikea(v), S = ovenS(v, i) + (v ? -1 : 1) * t.suunta * kaista;
    Object.assign(h, { paikka: p, tila: 'nousee', istuTavoite: 0, kasiTavoite: 0, katse: null, viive: vaihe.pois[v * 2 + i] * .75 + n * .55 + sek(.1, .5), kohde: kohdepysakki(t.seuraava + 1) });
    const [kx, kz] = p.istuin !== undefined ? [istuinpiste(p.istuin).x, 0] : SEISOMAPAIKAT[p.seisoo];
    h.polku = [laiturilla(m, t.suunta, S, 3.65), sisaan(v, x, o * .98), sisaan(v, OVET[i] + kaista * .4, o * .2)]; h.sisalla = 1;
    if (p.istuin !== undefined || Math.abs(kz) < .3) h.polku.push(sisaan(v, rajaa(kx, -5.4, 4.3), kz)); else h.polku.push(sisaan(v, kx, 0), sisaan(v, kx, kz));
  }

  const V = new THREE.Vector3(), Q = new THREE.Quaternion(), YLOS = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), S = new THREE.Vector3();
  function siirry(h, v) { // sama paikka toisessa koordinaatistossa: laituri <-> vaunu
    V.set(h.x, h.y, h.z); S.set(Math.sin(h.kulma), 0, Math.cos(h.kulma));
    if (h.v !== null) { puolikkaat[h.v].localToWorld(V); S.transformDirection(puolikkaat[h.v].matrixWorld); }
    if (v !== null) { puolikkaat[v].worldToLocal(V); S.transformDirection(M.copy(puolikkaat[v].matrixWorld).invert()); }
    [h.x, h.y, h.z] = V; h.kulma = Math.atan2(S.x, S.z); h.v = v;
  }
  function liiku(h, dt) {
    if (h.viive > 0) { h.viive -= dt; if (h.viive > 0) return true; dt = -h.viive; h.viive = 0; }
    let liikkui = false, suunta = h.katse;
    h.istuu = kohti(h.istuu, h.istuTavoite, dt * 1.7); h.kasi = kohti(h.kasi, h.kasiTavoite, dt * 2.5); h.haive = kohti(h.haive, h.haiveTavoite, dt * 1.4);
    if (h.polku.length && h.istuu < .35) {
      let matka = dt * h.vauhti * (h.v === null ? 1.12 : .92);
      while (matka > 0 && h.polku.length) {
        const q = h.polku[0]; if (q.v !== h.v) siirry(h, q.v);
        const dx = q.x - h.x, dz = q.z - h.z, e = Math.hypot(dx, dz), k = e > matka ? matka / e : 1;
        h.x += dx * k; h.z += dz * k; h.y += (q.y - h.y) * k; h.askel += e * k * 4.5; matka = k < 1 ? 0 : matka - e; if (e > .03) suunta = Math.atan2(dx, dz); liikkui = true;
        if (k === 1) { h.polku.shift(); if (h.sisalla !== undefined && h.tila === 'nousee' && h.sisalla-- <= 0) h.tila = 'sisalla'; if (h.tila === 'poistuu' && --h.ulkona <= 0) h.tila = 'laiturilla'; }
      }
      if (!h.polku.length) { if (h.tila === 'sisalla' || h.tila === 'nousee') asetu(h); else if (h.tila === 'laiturilla') h.haiveTavoite = 0; }
      if (h.tila === 'laiturilla' && h.polku.length === 1 && Math.hypot(h.polku[0].x - h.x, h.polku[0].z - h.z) < 2) h.haiveTavoite = 0;
    } else if (h.maali && h.istuTavoite) { // käytävältä istuimelle
      const k = Math.min(1, dt * 2.6 / Math.max(.05, 1.05 - h.istuu)); h.x += (h.maali[0] - h.x) * k; h.y += (h.maali[1] - h.y) * k; h.z += (h.maali[2] - h.z) * k;
      if (h.istuu === 1 && Math.abs(h.z - h.maali[2]) < .01) { [h.x, h.y, h.z] = h.maali; h.maali = null; } liikkui = true;
    } else if (h.v !== null && !h.istuTavoite && h.tila === 'ovella' && h.y !== LATTIA) h.y = kohti(h.y, LATTIA, dt);
    h.kay = kohti(h.kay, h.polku.length && h.istuu < .35 ? 1 : 0, dt * 5);
    if (suunta !== null) { const e = Math.atan2(Math.sin(suunta - h.kulma), Math.cos(suunta - h.kulma)); h.kulma += e * Math.min(1, dt * 7); if (Math.abs(e) > .02) liikkui = true; }
    return liikkui || h.istuu !== h.istuTavoite || h.kay > 0 || h.haive !== h.haiveTavoite || h.kasi !== h.kasiTavoite;
  }

  function askel(dt) { // palauttaa true, kun joku liikkuu
    if (!hahmot.length) alusta();
    aika.value += dt; kulunut += dt;
    if (kulunut > .5) { kulunut = 0; lahella(); }
    const m = t.pysakit[t.seuraava].m, auki = ajo.ovi() > .92, pysakilla = t.seis > 0 || t.paate, kyydissa = h => h.tila === 'kyydissa' && (h.kohde === t.seuraava || t.paate);
    if (!pysakilla && t.seuraava > 0 && ajo.jaljella() < 75 && ajo.jaljella() > 0) for (const h of hahmot) if (kyydissa(h)) ovelle(h);
    if (!pysakilla) vaihe = null; else if (auki && vaihe?.i !== t.seuraava) {
      vaihe = { i: t.seuraava, jono: [0, 0, 0, 0], pois: [0, 0, 0, 0], kesto: 0 };
      for (const h of hahmot) if (kyydissa(h)) ovelle(h);
      for (const h of hahmot) if (h.tila === 'ovella') { const n = vaihe.pois[h.v * 2 + h.ovi]++, P = h.polku; ulos(h, m); h.polku.unshift(...P); h.ulkona += P.length; h.viive = n * .55; }
      if (!t.paate) { const l = laiturit.get(`${t.pysakit[t.seuraava].nimi}${t.suunta}`) ?? []; for (const h of l) if (h.tila === 'odottaa') kyytiin(h, m); laiturit.set(`${t.pysakit[t.seuraava].nimi}${t.suunta}`, l.filter(h => h.tila === 'odottaa')); }
    }
    if (vaihe) vaihe.kesto += dt;
    let elossa = false;
    for (const h of hahmot) if (liiku(h, dt)) elossa = true;
    // ohi ajettu pysäkki: jäädään pois seuraavalla
    for (const h of hahmot) if (h.kohde >= 0 && h.kohde < t.seuraava && ['kyydissa', 'ovella'].includes(h.tila)) { h.kohde = t.seuraava; }
    hahmot = hahmot.filter(h => h.haive > 0);
    piirra();
    return elossa;
  }
  let nakyma = '';
  function piirra() {
    let n = 0;
    for (const h of hahmot) {
      if (n >= ENINTAAN || (h === kuski && nakyma === 'ohjaamo')) continue;
      M.compose(V.set(h.x, h.y, h.z), Q.setFromAxisAngle(YLOS, h.kulma), S.setScalar(h.koko)); if (h.v !== null) M.premultiply(puolikkaat[h.v].matrixWorld);
      verkko.setMatrixAt(n, M); asento.setXYZW(n, h.istuu, h.kay, h.askel, h.kasi); muut.setXYZW(n, h.siemen, h.haive, h.v === null ? 1 : .62, h.lisa); n++;
    }
    verkko.count = n; verkko.instanceMatrix.needsUpdate = asento.needsUpdate = muut.needsUpdate = true;
  }
  return {
    alusta, askel, piirra,
    nakyma(n) { nakyma = n; },
    // ovet pysyvät auki, kunnes kaikki ovat päässeet sisään tai ulos (enintään puoli minuuttia)
    pida: () => !!vaihe && vaihe.kesto < 30 && hahmot.some(h => h.tila === 'nousee' || h.tila === 'poistuu'),
    tila: () => { const l = {}; for (const h of hahmot) l[h.tila] = (l[h.tila] ?? 0) + 1; return l; },
    get hahmot() { return hahmot; },
    kyydissa: () => hahmot.filter(h => ['kyydissa', 'ovella', 'sisalla'].includes(h.tila)).length,
  };
}
