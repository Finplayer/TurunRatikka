// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Ihmishahmo: yksi verkko, jonka raajat taipuvat varjostimessa. Vaatteet, hiukset, laukut ja ruumiinrakenne arvotaan hahmon siemenestä.
// Läheltä piirretään tarkka verkko (sormet, kasvot, vetoketju), kaukaa kevyt.
import * as THREE from 'three';
import { valaise } from './valot.js';

// Värit (osa): 0 iho, 1 hiukset, 2 takki, 3 housut, 4 kengät, 5 laukku, 7 musta, 8 valkoinen, 9 huulet, 10 kulmakarvat, 12 takin reunus, 13 kengänpohja, 14 laukun tasku, 16 silmän väri
// Nivelet: 0 vartalo, 1-4 jalat, 5-8 kädet, 9 pää, 10 helma. Valinnat: ks. nakyvissa() varjostimessa
export function muoto(tarkka) { // katse +z, jalat nollassa, pituus 1,76 m
  const p = [], t = [], ix = [], M = (a, b) => tarkka ? a : b;
  const loft = (renkaat, N, osa, nivel, valinta = 0, kulma = 2) => { // rengas: y, puolileveys, puolisyvyys, x, z
    const o = p.length / 3, R = renkaat.at(-1)[0] < renkaat[0][0] ? [...renkaat].reverse() : renkaat;   // aina alhaalta ylös, muuten pinta kääntyy nurin
    for (const [y, a, b, cx = 0, cz = 0] of R) for (let i = 0; i < N; i++) {
      const w = i / N * 6.2832, c = Math.cos(w), s = Math.sin(w), e = 2 / kulma;
      p.push(cx + a * Math.sign(c) * Math.abs(c) ** e, y, cz + b * Math.sign(s) * Math.abs(s) ** e); t.push(osa, nivel, valinta);
    }
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < N; i++) { const a = o + j * N + i, b = o + j * N + (i + 1) % N; ix.push(a, a + N, b, b, a + N, b + N); }
  };
  const nappi = (y, h, a, b, x, z, N, ...loput) => loft([[y - h, .001, .001, x, z], [y - h * .6, a * .75, b * .8, x, z], [y, a, b, x, z], [y + h * .6, a * .75, b * .8, x, z], [y + h, .001, .001, x, z]], N, ...loput);   // pieni soikea kappale

  // vartalo ja lantio
  loft([[.86, .001, .001], [.86, .164, .115], [.9, .174, .122], [.97, .171, .12], [1.05, .163, .115], [1.13, .158, .111], [1.22, .168, .116, 0, .004], [1.31, .18, .12, 0, .007], [1.38, .184, .116, 0, .004], [1.425, .172, .1], [1.447, .142, .085, 0, -.003], [1.467, .096, .07, 0, -.004], [1.476, .066, .058], [1.477, .03, .03]], M(20, 12), 2, 0, 0, 2.2);
  loft([[.8, .001, .001], [.8, .05, .05], [.83, .11, .08], [.87, .15, .098], [.9, .158, .108], [.93, .15, .1]], M(16, 10), 3, 0);
  // pää
  loft([[1.44, .056, .056, 0, -.004], [1.5, .05, .05], [1.56, .05, .054, 0, .004]], M(12, 7), 0, 9);
  loft([[1.515, .001, .001, 0, .045], [1.518, .022, .022, 0, .052], [1.53, .036, .038, 0, .045], [1.555, .053, .062, 0, .03], [1.58, .063, .078, 0, .019], [1.605, .069, .086, 0, .014], [1.63, .072, .0905, 0, .01], [1.655, .0745, .094, 0, .006], [1.685, .0755, .096, 0, .002], [1.71, .073, .092], [1.735, .062, .078], [1.752, .04, .05], [1.76, .001, .001]].filter((_, i) => tarkka || i % 2 === 0), M(18, 10), 0, 9);
  loft([[1.606, .001, .001, 0, .098], [1.609, .012, .015, 0, .099], [1.618, .0155, .021, 0, .1005], [1.635, .011, .016, 0, .1], [1.655, .008, .01, 0, .097], [1.664, .001, .001, 0, .096]], M(8, 5), 0, 9);
  for (const m of [-1, 1]) {
    if (tarkka) {
      nappi(1.645, .0075, .0135, .008, m * .031, .0905, 10, 8, 9); nappi(1.6455, .0055, .0052, .004, m * .0305, .0957, 8, 16, 9); nappi(1.6455, .0028, .0026, .002, m * .0305, .0985, 6, 7, 9); nappi(1.653, .0022, .0145, .0075, m * .0315, .0915, 10, 10, 9);
      loft([[1.612, .001, .001, m * .073], [1.62, .006, .009, m * .075], [1.645, .008, .014, m * .079, -.004], [1.662, .007, .014, m * .079, -.006], [1.672, .001, .001, m * .077, -.006]], 8, 0, 9);
      loft([[1.632, .001, .001, m * .031, .101], [1.634, .012, .004, m * .031, .101], [1.645, .018, .005, m * .032, .1], [1.655, .016, .004, m * .032, .1], [1.657, .001, .001, m * .032, .1]], 10, 7, 9, 16);   // aurinkolasit
      loft([[1.65, .0015, .05, m * .079, .045], [1.655, .0015, .05, m * .079, .045]], 6, 7, 9, 16, 5);
    } else nappi(1.645, .007, .011, .006, m * .03, .096, 6, 7, 9);
    nappi(1.6665, .0042, .016, .006, m * .031, .0915, M(8, 5), 10, 9, 19);
    loft([[1.659, .001, .001, m * .01, .1035], [1.659, .012, .006, m * .018, .1015], [1.676, .012, .006, m * .042, .0895], [1.676, .001, .001, m * .05, .085]], 6, 7, 9, 7);   // vihaiset kulmakarvat
  }
  if (tarkka) { nappi(1.589, .0055, .021, .009, 0, .0912, 10, 9, 9); nappi(1.652, .003, .016, .003, 0, .1, 6, 7, 9, 16); }
  nappi(1.583, .016, .019, .01, 0, .0925, 10, 7, 9, 7);   // huutava suu
  // hiukset, parta ja päähineet
  loft([[1.575, .045, .02, 0, -.066], [1.59, .066, .042, 0, -.05], [1.625, .076, .052, 0, -.048], [1.655, .0795, .062, 0, -.038], [1.678, .0825, .084, 0, -.017], [1.698, .083, .095, 0, -.005], [1.716, .0815, .1015], [1.747, .069, .087], [1.768, .046, .058], [1.779, .001, .001]], M(18, 10), 1, 9, 1);
  loft([[1.36, .03, .012, 0, -.112], [1.4, .075, .026, 0, -.108], [1.46, .082, .038, 0, -.09], [1.52, .085, .05, 0, -.07], [1.6, .087, .074, 0, -.032], [1.66, .0875, .09, 0, -.016], [1.69, .087, .098, 0, -.007], [1.72, .083, .102, 0, -.001], [1.747, .07, .088], [1.768, .047, .06], [1.781, .001, .001]], M(18, 10), 1, 9, 2);
  loft([[1.44, .001, .001, 0, -.13], [1.48, .018, .018, 0, -.136], [1.56, .026, .026, 0, -.142], [1.64, .026, .028, 0, -.135], [1.685, .02, .022, 0, -.113], [1.69, .001, .001, 0, -.1]], M(10, 6), 1, 9, 17);   // poninhäntä
  loft([[1.513, .001, .001, 0, .05], [1.515, .026, .027, 0, .052], [1.53, .04, .043, 0, .046], [1.555, .057, .067, 0, .03], [1.577, .066, .0785, 0, .0195], [1.5775, .05, .06, 0, .02]], M(18, 10), 10, 9, 15);
  nappi(1.6, .0045, .02, .008, 0, .0945, M(8, 5), 10, 9, 15);
  loft([[1.683, .086, .104], [1.7, .0865, .1055], [1.735, .079, .095], [1.765, .057, .07], [1.784, .03, .037], [1.79, .001, .001]], M(18, 12), 5, 9, 3);
  loft([[1.668, .084, .102], [1.67, .09, .1095], [1.702, .0905, .11], [1.706, .084, .102]], M(18, 12), 14, 9, 22);   // pipon käänne
  loft([[1.683, .001, .001, 0, .12], [1.684, .062, .062, 0, .118], [1.69, .062, .06, 0, .116], [1.696, .001, .001, 0, .1]], M(14, 8), 14, 9, 21);   // lippa

  for (const m of [-1, 1]) {
    const V = m > 0 ? 1 : 3, K = m > 0 ? 5 : 7;
    // jalka ja kenkä
    loft([[.93, .05, .065, m * .074], [.88, .073, .09, m * .08], [.8, .079, .095, m * .0855], [.72, .077, .089, m * .09], [.65, .073, .083, m * .092], [.56, .063, .071, m * .093], [.5, .059, .067, m * .093]], M(14, 8), 3, V);
    loft([[.5, .059, .067, m * .093], [.44, .058, .068, m * .094, -.003], [.36, .058, .066, m * .094, -.006], [.2, .049, .054, m * .095, -.004], [.062, .05, .055, m * .096, .002]], M(14, 8), 3, V + 1);
    loft([[0, .001, .001, m * .1, .048], [0, .046, .132, m * .1, .048], [.022, .048, .135, m * .1, .048], [.024, .04, .12, m * .1, .048]], M(16, 8), 13, V + 1, 0, 2.3);
    loft([[.02, .045, .129, m * .1, .048], [.045, .046, .122, m * .1, .043], [.07, .043, .095, m * .099, .022], [.09, .041, .07, m * .098, .006], [.12, .039, .05, m * .096, -.002], [.125, .001, .001, m * .096, -.002]], M(16, 8), 4, V + 1, 0, 2.3);
    // käsivarsi
    loft([[1.438, .001, .001, m * .14], [1.433, .03, .038, m * .146], [1.412, .046, .05, m * .164], [1.38, .051, .055, m * .182], [1.335, .0515, .055, m * .2], [1.27, .048, .052, m * .217], [1.2, .045, .049, m * .229], [1.14, .041, .045, m * .236]], M(14, 8), 2, K);
    loft([[1.14, .041, .045, m * .236], [1.08, .039, .043, m * .239], [1, .036, .04, m * .242], [.905, .03, .034, m * .245], [.9, .001, .001, m * .245]], M(14, 8), 2, K + 1);
    loft([[1.118, .03, .034, m * .237], [1.12, .0485, .0525, m * .237], [1.2, .05, .054, m * .229], [1.24, .044, .048, m * .222]], M(14, 8), 2, K, 24);   // t-paidan hiha
    if (tarkka) loft([[.9, .02, .024, m * .245], [.902, .034, .038, m * .245], [.935, .0355, .0395, m * .2445], [.937, .025, .03, m * .2445]], 14, 12, K + 1, 23);   // hihansuu
    // kämmen, peukalo ja sormet
    loft([[.925, .02, .025, m * .245], [.885, .018, .031, m * .245, .003], [.85, .016, .04, m * .244, .005], [.815, .0145, .041, m * .243, .006], [.806, .008, .035, m * .243, .006]], M(10, 6), 0, K + 1);
    if (tarkka) {
      loft([[.89, .001, .001, m * .241, .02], [.88, .013, .013, m * .24, .028], [.855, .012, .012, m * .236, .043], [.83, .0105, .0105, m * .232, .05], [.808, .0095, .0095, m * .23, .052], [.799, .001, .001, m * .23, .052]], 7, 0, K + 1);
      [.062, .078, .084, .074].forEach((L, i) => { const z = .006 + (i - 1.5) * .0198; loft([0, .2, .4, .6, .8, .95, 1].map((u, j) => [.818 - L * u, ...(j === 6 ? [.001, .001] : j === 5 ? [.006, .006] : [.0096 - u * .0016, .0096 - u * .0012]), m * .243, z]), 6, 0, K + 1, 18); });
    } else loft([0, .33, .66, 1].map(u => [.818 - .078 * u, .012 - u * .004, .038 - u * .012, m * .243, .006]), 6, 0, K + 1, 18);
    if (m < 0) loft([[.735, .001, .001, m * .235, .05], [.736, .036, .005, m * .235, .05], [.88, .036, .005, m * .235, .05], [.881, .001, .001, m * .235, .05]], 8, 7, K + 1, 6, 6);
  }

  // vaatteet
  loft([[1.445, .1, .074, 0, -.004], [1.474, .079, .071, 0, -.003], [1.512, .071, .07, 0, .002], [1.515, .064, .063, 0, .002], [1.47, .055, .055]], M(20, 12), 12, 0, 10, 2.1);   // kaulus
  loft([[.858, .16, .11], [.858, .17, .12], [.898, .18, .1265], [.901, .168, .117]], M(20, 12), 12, 0, 23, 2.2);   // helman resori
  loft([[.57, .17, .125], [.55, .192, .15], [.7, .187, .14], [.85, .18, .129], [.93, .1755, .1235], [1.02, .1675, .1185], [1.05, .15, .1]], M(20, 12), 2, 10, 12);   // pitkän takin helma
  loft([[.57, .16, .12], [.54, .186, .15], [.7, .18, .137], [.86, .171, .121], [.95, .15, .1]], M(20, 12), 3, 10, 13);   // hame
  loft([[1.42, .03, .02, 0, -.1], [1.45, .09, .05, 0, -.085], [1.5, .1, .056, 0, -.072], [1.545, .088, .042, 0, -.066], [1.55, .07, .025, 0, -.062], [1.5, .05, .015, 0, -.058]], M(14, 8), 12, 0, 11);   // huppu
  if (tarkka) {
    const rinta = [[.9, .122], [.97, .12], [1.05, .115], [1.13, .111], [1.22, .12], [1.31, .127], [1.38, .12], [1.425, .1], [1.45, .08], [1.474, .07]];
    loft(rinta.map(([y, z]) => [y, .007, .004, 0, z]), 6, 12, 0, 10, 4);   // vetoketju
    for (const m of [-1, 1]) {
      loft([[.96, .005, .004, m * .112, .099], [1.07, .005, .004, m * .088, .102]], 6, 12, 0, 10, 4);
      loft([[1.24, .001, .001, m * .03, .124], [1.245, .004, .004, m * .03, .124], [1.38, .004, .004, m * .03, .121], [1.46, .004, .004, m * .028, .078]], 5, 8, 0, 11);   // hupun nyörit
      loft([[1, .018, .006, m * .105, .098], [1.05, .018, .006, m * .105, .094], [1.13, .018, .006, m * .104, .088], [1.22, .018, .006, m * .103, .1], [1.31, .018, .006, m * .102, .108], [1.38, .018, .007, m * .1, .101], [1.43, .018, .012, m * .096, .08], [1.462, .018, .03, m * .09, .03], [1.47, .018, .03, m * .09, -.02]], 6, 14, 0, 4, 4);   // repun olkaimet
    }
    loft([[.93, .09, .006, 0, .117], [.935, .105, .011, 0, .116], [1.06, .075, .011, 0, .111], [1.065, .065, .005, 0, .111]], 10, 12, 0, 11, 4);   // hupparin tasku
    loft([[1.455, .09, .07, 0, -.003], [1.472, .079, .068, 0, -.002], [1.484, .067, .062], [1.484, .06, .057], [1.465, .05, .05]], 20, 12, 0, 20, 2.1);   // pyöreä pääntie
  }
  // reppu ja käsilaukku
  loft([[.96, .001, .001, 0, -.18], [.965, .13, .06, 0, -.185], [1.1, .15, .09, 0, -.195], [1.3, .145, .08, 0, -.185], [1.42, .1, .05, 0, -.155], [1.44, .001, .001, 0, -.15]], M(16, 10), 5, 0, 4, 3.4);
  loft([[1, .001, .001, 0, -.27], [1.005, .1, .03, 0, -.27], [1.15, .105, .035, 0, -.272], [1.18, .09, .02, 0, -.26], [1.185, .001, .001, 0, -.255]], M(12, 8), 14, 0, 4, 3.4);
  loft([[.47, .001, .001, .264], [.472, .045, .15, .264], [.6, .048, .155, .264], [.7, .03, .125, .262], [.705, .001, .001, .262]], M(14, 10), 5, 6, 5, 3.4);
  for (const m of [-1, 1]) loft([[.68, .005, .011, .262, m * .075], [.74, .005, .011, .258, m * .06], [.785, .005, .012, .252, m * .02], [.79, .005, .014, .25, 0]], 5, 14, 6, 5);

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
  const vec3 SILMAT[4] = ${varit(['#3d5f7d', '#4a3222', '#5a6b4a', '#2c2019'])};
  float ar(float k) { return fract(sin(aMuut.x * 91.7 + k * 47.31) * 43758.5453); }
  void taita(inout vec3 p, inout vec3 n, vec2 c, float a) { float s = sin(a), q = cos(a); p.yz -= c; p.yz = vec2(p.y * q + p.z * s, p.z * q - p.y * s) + c; n.yz = vec2(n.y * q + n.z * s, n.z * q - n.y * s); }
  // vaatetus: 0 takki, 1 huppari, 2 pitkä takki, 3 neule, 4 t-paita. Laukku 3 = kuljettajan virkapuku
  int tukka() { return int(aMuut.w + .5) % 4; } int laukku() { return int(aMuut.w + .5) / 4; }
  int asu() { float a = ar(20.); return laukku() == 3 || a < .36 ? 0 : a < .53 ? 1 : a < .65 ? 2 : a < .78 ? 3 : 4; }
  bool hame() { return tukka() == 1 && asu() != 2 && ar(28.) < .35; }
  bool nakyvissa(int v, float istuu, float kasi) {
    int a = asu(), h = tukka(); bool poni = h == 1 && ar(21.) < .4;
    return v == 0 || v == 18 ? true : v == 1 ? (h == 0 && ar(24.) > .07) || h == 3 || poni : v == 2 ? h == 1 && !poni : v == 3 ? h == 2 : v == 4 ? laukku() == 1 && istuu < .4 : v == 5 ? laukku() == 2 && istuu < .4
      : v == 6 ? kasi > .5 : v == 7 ? kasi < -1.5 : v == 10 ? a == 0 || a == 2 : v == 11 ? a == 1 : v == 12 ? a == 2 : v == 13 ? hame() : v == 15 ? h != 1 && laukku() != 3 && ar(30.) < .24 : v == 16 ? laukku() != 3 && ar(31.) < .1
      : v == 17 ? poni : v == 19 ? kasi > -1.5 : v == 20 ? a > 2 : v == 21 ? h == 2 && ar(25.) < .6 : v == 22 ? h == 2 && ar(25.) >= .6 : v == 23 ? a < 2 : v == 24 ? a == 4 : false;
  }
  void asento(inout vec3 p, inout vec3 n) {
    int nivel = int(tunnus.y + .5), val = int(tunnus.z + .5);
    float istuu = aAsento.x, kay = aAsento.y, v = aAsento.z, kasi = aAsento.w, viha = clamp(-kasi - 1., 0., 1.);   // kasi: 1 puhelin, -1 pitää kahvasta, -2 nyrkki pystyssä
    if (!nakyvissa(val, istuu, kasi)) { p = vec3(0., 1.2, 0.); return; }
    bool oik = nivel == 7 || nivel == 8;
    if (val == 18) { // sormet kaartuvat: rento käsi, puhelin, kahva tai nyrkki
      float m = p.x < 0. ? -1. : 1., o = (.243 - abs(p.x)), s = .818 - p.y, k = .55 + .5 * ar(oik ? 32. : 33.);
      if (oik) k = kasi > 0. ? mix(k, 1.7, kasi) : mix(k, 4.4, min(1., -kasi)); else if (laukku() == 2 && istuu < .4) k = 4.;
      float R = .08 / k, a = s / R; p.y = .818 - (R - o) * sin(a); p.x = m * (.243 - R + (R - o) * cos(a)); float q = cos(a), w = sin(a), ni = -n.x * m; n = vec3(-m * (ni * q - n.y * w), n.y * q + ni * w, n.z);
    }
    if (oik && nivel == 8 && viha > 0. && tunnus.x < .5) { vec3 c = vec3(-.245, .9, 0.); p = c + (p - c) * (1. + .3 * viha); }   // nyrkki erottuu kaukaakin
    // ruumiinrakenne
    float lev = mix(.94, 1.1, ar(22.)) - (tukka() == 1 ? .03 : 0.), syv = mix(.93, 1.2, ar(23.) * ar(23.));
    if (nivel == 0 || nivel == 10) { float f = smoothstep(1.5, 1.42, p.y); p.x *= 1. + (lev - 1.) * f; p.z *= 1. + (syv - 1.) * f; } else if (nivel >= 5 && nivel <= 8) p.x += sign(p.x) * .19 * (lev - 1.); else if (nivel <= 4) p.x *= 1. + (lev - 1.) * mix(.6, 1., smoothstep(.7, .85, p.y));
    if (val == 7 && p.y < 1.6) p.y = mix(1.583, p.y, .35 + .65 * abs(sin(uAika * 5. + ar(9.) * 6.28)));   // suu aukeaa ja sulkeutuu
    if (nivel == 9) { // pää kääntyilee hieman
      float k = (sin(uAika * (.23 + .2 * ar(1.)) + ar(2.) * 40.) + sin(uAika * .11 + ar(3.) * 40.)) * .28 * (1. - kay), s = sin(k), q = cos(k); p.xz = vec2(p.x * q + p.z * s, p.z * q - p.x * s); n.xz = vec2(n.x * q + n.z * s, n.z * q - n.x * s);
      if (kasi > .5) taita(p, n, vec2(1.5, 0.), .32 * kasi);
    }
    if (nivel == 10) { p.z += clamp(p.z / .05, -1., 1.) * kay * .5 * abs(sin(v)) * max(0., .92 - p.y); taita(p, n, vec2(.9, 0.), istuu * 1.5 * smoothstep(.95, .88, p.y)); }   // helma väistää askelta ja taipuu istuessa
    if (nivel >= 1 && nivel <= 4) {
      float o = nivel <= 2 ? v : v + 3.14159, reisi = kay * .44 * sin(o) + istuu * 1.5, polvi = -kay * (.12 + .85 * max(0., cos(o))) - istuu * (1.42 - .3 * ar(4. + float(nivel <= 2)));
      taita(p, n, vec2(.5, 0.), polvi * smoothstep(.57, .43, p.y)); // nivel taipuu pehmeästi, joten saumaan ei tule rakoa
      taita(p, n, vec2(.9, 0.), reisi);
    }
    if (nivel >= 5 && nivel <= 8) {
      float o = oik ? v : v + 3.14159, olka = kay * .36 * sin(o) + istuu * .36, kyyn = .1 + kay * .25 + istuu * (.5 + .25 * ar(6.)), ola = smoothstep(1.475, 1.37, p.y);
      if (oik && kasi > 0.) { olka = mix(olka, .42, kasi); kyyn = mix(kyyn, 1.75, kasi); }
      if (oik && kasi < 0.) { float k = min(-kasi, 1.); olka = mix(olka, 2.45, k); kyyn = mix(kyyn, .35, k); }
      if (oik && viha > 0.) { float h = sin(uAika * (12. + 4. * ar(7.)) + ar(8.) * 6.28); olka = mix(olka, 1.5 + .25 * h, viha); kyyn = mix(kyyn, 1.6 - .4 * h, viha); }
      taita(p, n, vec2(1.14, 0.), kyyn * smoothstep(1.21, 1.07, p.y));
      taita(p, n, vec2(1.42, 0.), olka * ola);
    }
    if (viha > 0. && istuu < .4) { float h = sin(uAika * (6. + 2. * ar(7.)) + ar(8.) * 6.28); p.z += viha * .07 * smoothstep(.85, 1.5, p.y) * (1. + .6 * h); p.y += viha * .012 * (1. + h); }   // keho keinuu mukana
    p.y += kay * .022 * abs(cos(v)) - istuu * .81;
  }
  vec3 hahmonvari() {
    int o = int(tunnus.x + .5), nivel = int(tunnus.y + .5); vec3 iho = IHO[int(pow(ar(10.), 1.5) * 5.99)], tukkavari = TUKKA[int(ar(11.) * 6.99)], takki = TAKKI[laukku() == 3 ? 12 : int(ar(12.) * 13.99)], laukkuvari = LAUKUT[int(ar(nivel == 9 ? 35. : 15.) * 5.99)];
    if (o == 2 && asu() == 4 && (nivel == 6 || nivel == 8)) return iho;   // t-paidan paljas käsivarsi
    if (o == 3 && nivel >= 1 && nivel <= 4) { if (hame()) return ar(27.) < .5 ? vec3(.02, .02, .024) : iho; if ((nivel == 2 || nivel == 4) && laukku() != 3 && ar(29.) < .12) return iho; }   // sukkahousut, sääret tai shortsit
    vec3 kenka = KENGAT[int(ar(14.) * 3.99)];
    return o == 0 ? iho : o == 1 ? tukkavari : o == 2 ? takki : o == 3 ? HOUSUT[int(ar(13.) * 6.99)] : o == 4 ? kenka : o == 5 ? laukkuvari : o == 8 ? vec3(.72, .7, .67) : o == 9 ? iho * vec3(.74, .42, .42) : o == 10 ? tukkavari * .55
      : o == 12 ? (dot(takki, vec3(.33)) < .035 ? takki * 2.2 + .012 : takki * .6) : o == 13 ? (ar(26.) < .5 ? vec3(.7, .69, .66) : vec3(.03)) : o == 14 ? laukkuvari * .6 : o == 16 ? SILMAT[int(ar(34.) * 3.99)] * .7 : vec3(.02);
  }`;
const PIILO = '\n { vec4 juuri = modelViewMatrix * instanceMatrix * vec4(0., 1.2 - aAsento.x * .8, 0., 1.); if (length(juuri.xyz) < .62) gl_Position = vec4(2., 2., 2., 1.); }';   // kameran päällä seisova ei peitä kuvaa
const HAIVE = 'if (vHaive.x < fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.99, 78.23))) * 43758.5)) discard;\n';

export function hahmoaine(aika) {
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
  return [valaise(m, { kerroin: 'step(.9, vHaive.y)', oma: 'vIho * .28 * (1. - step(.9, vHaive.y))' }), sy];   // kyydissä valaisee matkustamo
}
