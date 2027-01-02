// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Kaupunki 500 m:n ruutuina: maasto, vesi, talot, katusillat, puut ja katuvalot ladataan ratikan ympärille ajon aikana.
import { piippujenKolmiot } from './piiput.js';
import * as THREE from 'three';
import { PINTA, PINTA_GLSL, Kasa, rakenneaine, teePinnat, vapauta } from './aineet.js';
import { taloaine } from './julkisivut.js';
import { teeKohteet } from './kohteet.js';
import { teePuut } from './puut.js';
import { teeRakenteet } from './rakenteet.js';
import { teeTiet } from './tiet.js';
import { piirraKartta, VALO, valaise, valokehat } from './valot.js';

const N = 128, VALI = 4;            // maaston ruudukko: 126 x 126 pistettä ja yksi rivi yli joka reunalla
const JULKISIVUVALOT = [[18, -217, 34, .85], [-208, -417, 38, .85], [669, -226, 46, .6], [-2092, 1650, 48, .6], [-2028, 1646, 48, .42]];   // ortodoksinen kirkko, taidemuseo, tuomiokirkko, Turun linna ja esilinna: x, z, säde, voima
const TORIVALOT = [-1, 0, 1].flatMap(u => [-1, 0, 1].map(v => { const a = u * 34, b = v * 30, c = Math.cos(.62), s = Math.sin(.62); return [80 + a * c - b * s, 5, -(144 + a * s + b * c), .55, 30]; }));   // Kauppatorin yleisvalo, arvio
const KENTTAVALOT = [[-2292, 1230], [-2294, 1330], [-2296, 1400], [-2322, 1438], [-2392, 1440], [-2255, 1497], [-2290, 1515]].map(([x, z]) => [x, 6, z, .5, 42]);   // sataman kentän mastot (merkkitalot/satamapiha.js), voima on arvio
const NAKYVA = 700, LATAUS = 760;   // m, ruudut tätä lähempänä näkyvät ja ladataan

async function lataaRuutu(juuri) {
  const f = await fetch(`${juuri}.bin.gz`);
  if (!f.ok) throw new Error(`${f.status} ${juuri}.bin.gz`);
  let b = await f.arrayBuffer();
  const alku = new Uint8Array(b, 0, 2);
  if (alku[0] === 0x1f && alku[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const h = new DataView(b).getUint32(0, true), d = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, h)));
  const LAJI = { i2: Int16Array, f4: Float32Array, u1: Uint8Array, u4: Uint32Array };
  for (const [k, [laji, kohta, n]] of Object.entries(d.osat)) d.osat[k] = new LAJI[laji](b, 4 + h + kohta, n);
  return d;
}

const kuvalataaja = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
async function lataaKuva(osoite, vari, aniso = 4) {
  const t = new THREE.Texture(await kuvalataaja.loadAsync(osoite));
  t.flipY = false;
  if (vari) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

// Maan pinta: väri ilmakuvasta, terävät reunat etäisyyskartoista ja kuviot maailman metreistä
function maa_aine(pinnat, vari, maski, vesi) {
  const m = new THREE.MeshStandardMaterial({ map: vari, roughness: .96, envMapIntensity: .75 });
  m.userData.oma = [vari, maski, vesi].filter(Boolean);
  if (vesi) m.defines = { ...m.defines, VESI: '' };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uPinnat: { value: pinnat }, uMaski: { value: maski }, uVesi: { value: vesi } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vM = vec2(position.x, -position.z);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vM; uniform sampler2D uMaski;
      #ifdef VESI
      uniform sampler2D uVesi;
      #endif
      ${PINTA_GLSL}
      float reuna(float d, float w) { return clamp(d / w + .5, 0., 1.); }`)
      .replace('#include <map_fragment>', `
        #ifdef VESI
        if (texture2D(uVesi, vMapUv).r > .5) discard;
        #endif
        vec3 ilma = texture2D(map, vMapUv).rgb, mk = (texture2D(uMaski, vMapUv).rgb - .5) * 4.;
        float et = length(vViewPosition), w = max(.035, length(fwidth(vM)) * .8), iso = kohina(vM * .09), pieni = kohina(vM * .8);
        float katu = reuna(mk.r, w), kiveys = reuna(mk.g, w), nurmi = reuna(mk.b + (pieni - .5) * .12, w * 1.5);
        vec4 pa = pinta(vM, ${PINTA.asfaltti}), pl = pinta(vM, ${PINTA.laatta}), pn = pinta(vM, ${PINTA.nurmi});
        // piha: ilmakuvan väri ja hiekan tai asfaltin rae
        vec3 c = ilma * mix(vec3(1.), pa.rgb, .9) * .92; float kork = pa.a * .15;
        vec3 vihrea = mix(vec3(.105, .165, .045), vec3(.165, .195, .07), iso) * mix(1., .75 + .5 * pieni, .6);
        vihrea = mix(vihrea, ilma * .8, .3) * pn.rgb * 1.12;
        c = mix(c, vihrea, nurmi); kork = mix(kork, pn.a, nurmi);
        vec3 kivi = mix(vec3(.37, .355, .335), vec3(.31, .305, .3), iso);
        kivi = mix(kivi, vec3(.30, .245, .222) * (.9 + .2 * iso), clamp((ilma.r / ilma.g - 1.3) * 5., 0., 1.)) * pl.rgb; // Kauppatorin graniitti
        c = mix(c, kivi, kiveys); kork = mix(kork, pl.a * .3, kiveys);
        vec3 asf = mix(vec3(.072, .0745, .081), vec3(.100, .1015, .106), iso * .6 + .4 * kohina(vM * .023 + 7.)) * pa.rgb;
        c = mix(c, asf, katu); kork = mix(kork, pa.a * .15, katu);
        // reunakivi kadun ja jalkakäytävän välissä, varjo sen juuressa
        float kivetty = smoothstep(.25, .5, mk.g), nauha = reuna(.16 + mk.r, w) * (1. - katu) * kivetty;
        c = mix(c, vec3(.46, .45, .435) * (.88 + .24 * kohina(vM * .7)), nauha * smoothstep(120., 30., et));
        c *= 1. - .35 * kivetty * smoothstep(.22, .0, mk.r) * katu * smoothstep(60., 15., et);
        kork += (1. - katu) * kivetty * 1.6 * smoothstep(-.02, -.06, mk.r);
        diffuseColor.rgb = c;`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = kohota(normal, -vViewPosition, kork * .028 * smoothstep(55., 6., et), 1.);');
  };
  return valaise(m);
}

function maasto(maa, aine) {
  const n = N - 2, p = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), ix = new Uint16Array((n - 1) * (n - 1) * 6);
  const h = (i, j) => maa[(j + 1) * N + i + 1] / 100;
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
    p.set([i * VALI - 250, h(i, j), 250 - j * VALI], k * 3);
    const dx = (h(i + 1, j) - h(i - 1, j)) / (2 * VALI), dz = (h(i, j - 1) - h(i, j + 1)) / (2 * VALI), l = 1 / Math.hypot(dx, 1, dz);
    nor.set([-dx * l, l, -dz * l], k * 3);
    uv.set([i / (n - 1), j / (n - 1)], k * 2);
  }
  for (let j = 0, k = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++, k += 6) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    // lävistäjä matalampaan suuntaan, jolloin luiskat eivät sahaa
    if (Math.abs(p[a * 3 + 1] - p[d * 3 + 1]) < Math.abs(p[b * 3 + 1] - p[c * 3 + 1])) ix.set([a, b, d, a, d, c], k); else ix.set([a, b, c, b, d, c], k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(ix, 1));
  const m = new THREE.Mesh(g, aine);
  m.receiveShadow = true;
  return m;
}

function talot({ talo_p: q, talo_uv, talo_t, talo_c, talo_i }, aine) {
  const n = q.length / 4, p = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = q[i * 4 + k] / 100;
  for (let t = 0; t < talo_i.length; t += 3) {
    const [a, b, c] = [talo_i[t] * 3, talo_i[t + 1] * 3, talo_i[t + 2] * 3];
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const o of [a, b, c]) { nor[o] += x; nor[o + 1] += y; nor[o + 2] += z; }
  }
  for (let i = 0; i < n * 3; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('ruutu', new THREE.BufferAttribute(talo_uv, 2));
  g.setAttribute('tieto', new THREE.BufferAttribute(talo_t, 4));
  g.setAttribute('vari', new THREE.BufferAttribute(talo_c, 4, true));
  g.setIndex(new THREE.BufferAttribute(talo_i, 1));
  const m = new THREE.Mesh(g, aine);
  m.castShadow = m.receiveShadow = true;
  return m;
}

// Joki ja satama: tyyni vesi, jonka aallot lasketaan varjostimessa
function vesiaine(aika) {
  const m = new THREE.MeshStandardMaterial({ color: '#3d4a3f', roughness: .12, metalness: .05, envMapIntensity: 1.1 });
  m.onBeforeCompile = s => {
    s.uniforms.uAika = aika;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vM = (modelMatrix * vec4(position, 1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vM; uniform float uAika; ${PINTA_GLSL.replace('uniform mediump sampler2DArray uPinnat;', '').replace(/vec4 pinta.*\n/, '')}
      float aalto(vec2 p) { float e = length(vViewPosition); return kohina(p * .45 + uAika * vec2(.18, .1)) + .5 * kohina(p * 1.1 - uAika * vec2(.2, .35)) * smoothstep(260., 40., e) + .16 * kohina(p * 3.6 + uAika * vec2(.7, -.4)) * smoothstep(60., 8., e); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float e = .12, a = aalto(vM), k = .16 * smoothstep(420., 20., length(vViewPosition)); vec3 n = normalize(vec3((a - aalto(vM + vec2(e, 0.))) * k / e, 1., (a - aalto(vM + vec2(0., e))) * k / e)); normal = normalize((viewMatrix * vec4(n, 0.)).xyz); }`);
  };
  return m;
}

function lamput(data, aine) { // x, y, z, varren suunta
  const k = new Kasa();
  k.putki([0, 0, 0], [0, 7.6, 0], .085, .06, '#59605f', 0, 6);
  k.putki([0, 7.6, 0], [1.5, 7.95, 0], .04, .035, '#59605f', 0, 5);
  k.laatikko([1.85, 7.96, 0], [.38, .03, 0], [0, .045, 0], [0, 0, .13], '#4b5150');
  const m1 = k.verkko(aine), n = data.length / 4, m = new THREE.InstancedMesh(m1.geometry, aine, n), O = new THREE.Object3D();
  for (let i = 0; i < n; i++) { O.position.set(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]); O.rotation.set(0, data[i * 4 + 3], 0); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }
  m.computeBoundingSphere();
  m.castShadow = true;
  return m;
}

// Junarata: sepeli pölkkyineen yhtenä nauhana ja kaksi kiskoa; matkustajalaiturit
function junarata(d, laituri = []) {
  const k = new Kasa();
  for (let i = 0; i < d.length; i += 6) {
    const a = [d[i], d[i + 1], d[i + 2]], b = [d[i + 3], d[i + 4], d[i + 5]], L = Math.hypot(b[0] - a[0], b[2] - a[2]), nx = (b[2] - a[2]) / L, nz = -(b[0] - a[0]) / L;
    const P = (q, s, h) => [q[0] + nx * s, q[1] + h, q[2] + nz * s];   // s > 0 vasemmalle
    k.nelio(P(a, -1.75, 0), P(b, -1.75, 0), P(b, 1.75, 0), P(a, 1.75, 0), '#8f867b', PINTA.junarata, [[0, 0], [0, L], [2.4, L], [2.4, 0]]);
    for (const m of [-1, 1]) k.nelio(P(a, m * 2.7, -.45), P(b, m * 2.7, -.45), P(b, m * 1.75, 0), P(a, m * 1.75, 0), '#857c71', PINTA.sepeli, null, [0, 0, 0, 0].map(() => [0, 1, 0]));
    for (const s of [-.76, .76]) {
      k.nelio(P(a, s - .036, .15), P(b, s - .036, .15), P(b, s + .036, .15), P(a, s + .036, .15), '#c9c9c6', PINTA.teras);
      k.nelio(P(a, s - .036, 0), P(b, s - .036, 0), P(b, s - .036, .15), P(a, s - .036, .15), '#5e4636'); k.nelio(P(b, s + .036, 0), P(a, s + .036, 0), P(a, s + .036, .15), P(b, s + .036, .15), '#5e4636');
    }
  }
  for (let i = 0; i < laituri.length; i += 12) {
    const [a, b, c, e] = [0, 3, 6, 9].map(o => [laituri[i + o], laituri[i + o + 1], laituri[i + o + 2]]), alas = q => [q[0], q[1] - .9, q[2]], v = (p, q, t) => p.map((w, n) => w + (q[n] - w) * t);
    const kaksin = (p, q, r, s, vari, laji) => { k.nelio(p, q, r, s, vari, laji); k.nelio(q, p, s, r, vari, laji); };
    const nurin = (c[0] - a[0]) * (b[2] - a[2]) - (c[2] - a[2]) * (b[0] - a[0]) > 0, taso = (p, q, r, s, vari, laji) => nurin ? k.nelio(q, p, s, r, vari, laji) : k.nelio(p, q, r, s, vari, laji);
    const w = Math.hypot(b[0] - a[0], b[2] - a[2]), r = [.6 / w, .75 / w];
    for (const [t0, t1, vari, laji] of [[0, r[0], '#a9a59d', PINTA.laatta], [r[0], r[1], '#e6e3da', PINTA.silea], [r[1], 1 - r[1], '#77777a', PINTA.asfaltti], [1 - r[1], 1 - r[0], '#e6e3da', PINTA.silea], [1 - r[0], 1, '#a9a59d', PINTA.laatta]])
      taso(v(a, b, t0), v(c, e, t0), v(c, e, t1), v(a, b, t1), vari, laji);
    kaksin(alas(a), alas(c), c, a, '#a39f97', PINTA.betoni); kaksin(alas(b), alas(e), e, b, '#a39f97', PINTA.betoni);
  }
  return k;
}

export async function teeMaisema(renderer, scene, d, rata, s, suunta, paivittyi) {
  const tietiedot = fetch('./tiet.json').then(r => {
    if (!r.ok) throw new Error(`Autokadut: HTTP ${r.status}`);
    return r.json();
  }).catch(e => { console.warn('Autokadut eivät latautuneet', e); return null; });
  const pinnat = teePinnat(), aika = { value: 0 }, aineet = { rakenne: rakenneaine(pinnat), merkki: Object.assign(rakenneaine(pinnat), { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8 }), talo: taloaine(pinnat), vesi: vesiaine(aika) };
  const tiemerkki = Object.assign(rakenneaine(pinnat), {
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8, transparent: true, depthWrite: false,
  });
  const merkkiShader = tiemerkki.onBeforeCompile;
  tiemerkki.onBeforeCompile = s => {
    merkkiShader(s);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>',
      'diffuseColor.a *= 1. - smoothstep(65., 165., length(vViewPosition));\n#include <opaque_fragment>');
  };
  const puut = teePuut(renderer, scene), kohteet = teeKohteet(d, rata, aineet);
  const tiedot = await tietiedot, kadut = teeTiet(tiedot, rata, d);
  const rakenteet = teeRakenteet(renderer, scene, d, rata, aineet, tiedot?.rataylitykset);
  const koko = d.ruudun_koko, ruudut = d.ruudut.map(([i, j]) => ({ i, j, nimi: `${i}_${j}`, ryhma: null, yritetty: 0, viimeksi: 0 }));
  const vesitaso = new THREE.PlaneGeometry(koko, koko).rotateX(-Math.PI / 2);
  let aktiivisia = 0, jonossa = [], jarjestys = 0, yopaikka = null;
  // yövalojen kartta ratikan edestä ja ympäriltä; piirretään uudelleen 50 m:n välein ja kun uusi ruutu latautuu
  function yovalot(m, dir) {
    if (!VALO.uYo.value || (yopaikka !== null && Math.abs(m - yopaikka) < 50)) return;
    yopaikka = m; const [x, , z] = rata.kohta(m + 120 * dir);
    piirraKartta(x, z, [...rakenteet.valopisteet, ...TORIVALOT, ...KENTTAVALOT, ...ruudut.flatMap(r => r.ryhma ? r.valot : [])], JULKISIVUVALOT);
  }

  // Aloitus Satamasta: linnan kuvat (1 Mt) ja muut ruudut haetaan vasta, kun ratikka on ladattu. Ne eivät näy alkukuvassa tai ovat kaukana.
  let myohemmin = s < d.pysakit[0].m + 100;
  async function rakenna(r, ryhma) {
    const juuri = `./kaupunki/${r.nimi}`;
    const tulokset = await Promise.allSettled([lataaRuutu(juuri), lataaKuva(`${juuri}.webp`, true, 2), lataaKuva(`${juuri}_m.webp`, false, 8)]);
    const [t, vari, maski] = tulokset.map(t => t.value);
    let vesi;
    try {
      const virhe = tulokset.find(t => t.status === 'rejected');
      if (virhe) throw virhe.reason;
      vesi = t.vesi ? await lataaKuva(`${juuri}_v.webp`, false) : null;
    } catch (e) {
      for (const kuva of [vari, maski]) if (kuva) { kuva.dispose(); kuva.image.close(); }
      throw e;
    }
    const { osat } = t, [cx, cy] = t.keski, paikka = m => { m.position.set(cx, 0, -cy); ryhma.add(m); return m; };
    paikka(maasto(osat.maa, maa_aine(pinnat, vari, maski, vesi)));
    osat.talo_i = piippujenKolmiot(osat, t.keski);
    if (osat.talo_i?.length) paikka(talot(osat, aineet.talo));
    if (vesi) {
      const v = paikka(new THREE.Mesh(vesitaso, aineet.vesi)); v.position.y = d.vesi; v.receiveShadow = true;
      const k = new Kasa(), a = osat.ranta;
      for (let i = 0; i < a.length; i += 6) {
        const p = [a[i], Math.max(.1, a[i + 1] + .05), a[i + 2]], q = [a[i + 3], Math.max(.1, a[i + 4] + .05), a[i + 5]], P = [p[0], d.vesi - 1.2, p[2]], Q = [q[0], d.vesi - 1.2, q[2]];
        k.nelio(P, Q, q, p, '#8d877c', PINTA.kivimuuri); k.nelio(Q, P, p, q, '#8d877c', PINTA.kivimuuri);
      }
      if (k.i.length) ryhma.add(k.verkko(aineet.rakenne));
    }
    if (osat.kansi?.length) {
      const k = new Kasa(), a = osat.kansi;
      for (let i = 0; i < a.length; i += 9) {
        const [p, q, r] = [0, 3, 6].map(o => [a[i + o], a[i + o + 1], a[i + o + 2]]), ala = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]);
        if (Math.abs(ala) > .02) { // kannen pinta ja sen alapuoli
          const [u, v] = ala > 0 ? [q, r] : [r, q], alas = w => [w[0], w[1] - .75, w[2]], uv = [p, u, v, v].map(w => [w[0], w[2]]);
          k.nelio(p, u, v, v, '#5c5d5f', PINTA.asfaltti, uv); k.nelio(alas(p), alas(v), alas(u), alas(u), '#8f8b84', PINTA.betoni, uv);
        } else for (const [u, v] of [[q, r], [r, q]]) k.nelio(p, u, v, v, '#a39e95', PINTA.betoni, [p, u, v, v].map(w => [w[0] + w[2], w[1]]));
      }
      ryhma.add(k.verkko(aineet.rakenne));
    }
    if (osat.juna?.length || osat.junalaituri?.length) { const m = junarata(osat.juna ?? [], osat.junalaituri).verkko(aineet.rakenne); m.castShadow = false; ryhma.add(m); }
    r.valot = [];
    if (osat.valot?.length) {
      const v = osat.valot, paat = [];
      for (let i = 0; i < v.length; i += 4) { const x = v[i] + 1.85 * Math.cos(v[i + 3]), z = v[i + 2] - 1.85 * Math.sin(v[i + 3]); r.valot.push([x, v[i + 1], z, 1.25, 19]); paat.push(x, v[i + 1] + 7.86, z); }
      ryhma.add(lamput(v, aineet.rakenne), valokehat(paat));
    }
    if (osat.puut?.length) r.puut = puut.lisaa(ryhma, osat.puut);
    r.korkeus = (x, y) => { // maan korkeus ruudun sisällä
      const u = (x - cx + 250) / VALI + 1, v = (y - cy + 250) / VALI + 1, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h = (p, q) => osat.maa[q * N + p] / 100;
      return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
    };
    const tiet = new Kasa(), viivat = new Kasa();
    const maankolmio = (x, y) => {
      const u = (x - cx + 250) / VALI + 1, v = (y - cy + 250) / VALI + 1;
      const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
      const h = (p, q) => osat.maa[q * N + p] / 100;
      const A = h(i,j), B = h(i+1,j), C = h(i,j+1), D = h(i+1,j+1);
      if (Math.abs(A-D) < Math.abs(B-C)) return a > b ? A+a*(B-A)+b*(D-B) : A+b*(C-A)+a*(D-C);
      return a+b < 1 ? A+a*(B-A)+b*(C-A) : D+(1-a)*(C-D)+(1-b)*(B-D);
    };
    kadut.piirra(tiet, viivat, cx, cy, koko, maankolmio);
    for (const [k, aine] of [[tiet, aineet.rakenne], [viivat, tiemerkki]]) {
      if (!k.i.length) continue;
      const m = k.verkko(aine, [cx,0,-cy]);
      m.castShadow = false; ryhma.add(m);
    }
    const pysayta = () => ryhma.traverse(o => { o.updateMatrixWorld(); o.matrixAutoUpdate = false; });
    const merkkitalot = () => kohteet.lisaa(r.nimi, ryhma, r.korkeus).then(pysayta);
    if (myohemmin) {
      myohemmin = async () => {
        aktiivisia++;
        try { await merkkitalot(); paivittyi(); } catch (e) { console.warn(`Maisemaruudun ${r.nimi} merkkitalot eivät latautuneet`, e); }
        finally { aktiivisia--; jono(); }
      };
      pysayta();
    } else {
      try { await merkkitalot(); } catch (e) { // kahden uusinnan jälkeen ruutu näytetään ilman puuttuvaa taloa: reikä maassa olisi pahempi
        if ((r.yrityksia ?? 0) < 2) throw e;
        console.warn(`Maisemaruutu ${r.nimi} näytetään ilman kaikkia merkkitaloja`, e); pysayta();
      }
    }
  }
  async function lataa(r) {
    const ryhma = new THREE.Group();
    r.lataus = true; aktiivisia++;
    try {
      await rakenna(r, ryhma);
      r.yrityksia = r.yritetty = 0;
      // Tuore ruutu näkyy kuten ennenkin seuraavaan sijaintipäivitykseen asti.
      // Kauas jäänyt keskeneräinen ruutu käsitellään heti piilotettuna.
      ryhma.visible = (r.etaisyys ?? 0) <= LATAUS;
      r.ryhma = ryhma;
      scene.add(ryhma);
      karsiPiilotetut();
      yopaikka = null;
      paivittyi();
    } catch (e) {
      poista(r, ryhma);
      r.yrityksia = (r.yrityksia ?? 0) + 1;
      const viive = 3000 * r.yrityksia;
      r.yritetty = performance.now() + viive;
      setTimeout(() => {
        if (r.etaisyys <= LATAUS && !r.ryhma && !r.lataus && !jonossa.includes(r)) {
          jonossa.push(r);
          jonossa.sort((a, b) => a.etaisyys - b.etaisyys);
          jono();
        }
      }, viive);
      console.warn(`Maisemaruutu ${r.nimi} ei latautunut`, e);
    }
    finally { r.lataus = false; aktiivisia--; }
  }
  const jono = () => { while (aktiivisia < 3 && jonossa.length) lataa(jonossa.shift()).then(jono); };
  const sailyta = new Set([vesitaso, ...puut.kortit]);
  function poista(r, ryhma = r.ryhma) {
    r.puut?.poista();
    r.puut = r.ryhma = r.korkeus = r.valot = null;
    vapauta(ryhma, sailyta);
  }
  function karsiPiilotetut() {
    const piilossa = ruudut.filter(r => r.ryhma && !r.ryhma.visible);
    piilossa.sort((a, b) => b.viimeksi - a.viimeksi).slice(4).forEach(r => poista(r));
  }

  const etaisyys = (r, [x, , z]) => Math.hypot(Math.max(r.i * koko - x, x - (r.i + 1) * koko, 0), Math.max(r.j * koko + z, -z - (r.j + 1) * koko, 0));
  function lahella(m, dir) {
    const nyt = rata.kohta(m), eteen = rata.kohta(m + 350 * dir);
    return ruudut.map(r => [r, Math.min(etaisyys(r, nyt), 120 + etaisyys(r, eteen))]).sort((a, b) => a[1] - b[1]);
  }
  function paivita(m, dir) {
    const lahimmat = lahella(m, dir), [x, , z] = rata.kohta(m);
    if (myohemmin) { myohemmin(); myohemmin = null; }
    jarjestys++;
    for (const [r, e] of lahimmat) {
      r.etaisyys = e;
      if (e <= LATAUS) r.viimeksi = jarjestys;
      if (r.ryhma) r.ryhma.visible = e <= NAKYVA;
    }
    jonossa = lahimmat.filter(([r, e]) => e <= LATAUS && !r.ryhma && !r.lataus && r.yritetty <= performance.now()).map(([r]) => r);
    jono();
    karsiPiilotetut();
    puut.paivita(x, z);
    rakenteet.paivita(m);
  }

  // lähtöpaikan lähin ruutu ja rata ennen ensimmäistä kuvaa, loput perässä
  const [[eka]] = lahella(s, suunta);
  await lataa(eka);
  if (!eka.ryhma) {
    await new Promise(resolve => setTimeout(resolve, Math.max(0, eka.yritetty - performance.now())));
    await lataa(eka);
  }
  if (!eka.ryhma) throw new Error(`Maisemaruutu ${eka.nimi} puuttuu lähtöpaikalta`);
  rakenteet.paivita(s);   // muut ruudut tulevat jonoon pelin ensimmäisestä päivityksestä
  return {
    paivita, puut, rakenteet, aineet, yovalot,
    yo(y) { rakenteet.yo(y); yopaikka = null; },
    korkeus(x, y) { return ruudut.find(r => r.ryhma && r.i === Math.floor(x / koko) && r.j === Math.floor(y / koko))?.korkeus(x, y); },
    aika(t) { aika.value = t; },
    valmis: () => aktiivisia === 0 && !jonossa.length && rakenteet.valmis(),
    tila: () => ({ ruutuja: ruudut.filter(r => r.ryhma).length, latautuu: aktiivisia + jonossa.length }),
  };
}
