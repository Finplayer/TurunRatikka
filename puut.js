// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Puut: radan vieressä kolmiulotteiset mallit, kauempana samasta mallista otettu kuva ristikkäisillä pinnoilla.
import * as THREE from 'three';
import { arpa, leikkaus, LEIKKAUS_GLSL } from './aineet.js';
import { valaise } from './valot.js';

const LAJIT = [
  { nimi: 'lehtipuu', korkeus: 14, runko: .2, kuori: [92, 84, 74], lehti: [66, 90, 40], latva: 8.6 },
  { nimi: 'koivu', korkeus: 15.6, runko: .2, kuori: [222, 218, 206], lehti: [86, 108, 48], latva: 8 },
  { nimi: 'manty', korkeus: 16.6, runko: .25, kuori: [120, 84, 60], lehti: [52, 80, 48], latva: 12 },
  { nimi: 'kuusi', korkeus: 18.8, runko: .24, kuori: [84, 70, 60], lehti: [38, 64, 38], latva: 7 },
];
const MALLEJA = 2, LAHELLA = 95, ARKKI = 1024, W = 758, H = 482;
const A = [0, .53, .74, .995], B = [0, .005, .74, .47], KUORI = [.8, .97];   // oksakuvat ja kuori arkissa: u0, v0, u1, v1
const lerp = (a, b, t) => a + (b - a) * t;

// Oksat ja lehdet piirretään yhteen kuvaan lajia kohti: kaksi oksaa ja kaistale kuorta
function arkki({ nimi, kuori, lehti }) {
  const r = arpa(900 + nimi.length), sek = (a, b) => a + (b - a) * r();
  const c = document.createElement('canvas'); c.width = c.height = ARKKI;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.lineCap = 'round';
  const osa = (y, f) => { g.save(); g.beginPath(); g.rect(0, y, W, H); g.clip(); g.translate(0, y); f(); g.restore(); };
  const viiva = (x, y, X, Y, vari, l) => { g.strokeStyle = vari; g.lineWidth = l; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); };
  const savy = (v, hajonta = .16) => `rgb(${lehti.map(q => q * v * sek(1 - hajonta, 1 + hajonta) | 0)})`;
  const neula = (x, y, a, l, v) => { g.strokeStyle = savy(v); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); };
  if (nimi === 'kuusi') {
    osa(5, () => { // oksa ylhäältä: tyvi vasemmalla, sivuoksat viistoon kärkeä kohti
      const oksa = (x, y, a, l, w) => { viiva(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, '#4a3a2c', w); g.lineWidth = 3; for (let i = 0; i < l; i += 3.4) for (const m of [-1, 1]) neula(x + Math.cos(a) * i, y + Math.sin(a) * i, a + m * sek(.5, 1), sek(12, 21), .95 + .5 * i / l); };
      for (let i = 40; i < 700; i += 27) for (const m of [-1, 1]) oksa(i, H / 2, m * sek(.62, .85), Math.min(205, (720 - i) * .62 + 34) * sek(.75, 1), 4);
      oksa(4, H / 2, 0, 735, 8);
    });
    osa(537, () => { // sama oksa sivulta: riippuvat sivuoksat
      for (let k = 0; k < 2; k++) for (let i = 6; i < 744; i += 5.5) {
        const t = i / 744, y = 26 + 34 * Math.sin(t * 3), l = (190 + 250 * Math.sin(Math.min(1, t * 1.15) * 2.8)) * sek(.45, 1) * (k ? .7 : 1);
        g.lineWidth = 3.4;
        for (let q = 0; q < l; q += 13) neula(i + sek(-4, 4), y + q, 1.57 + sek(-.55, .55), 22, (k ? 1.2 : .8) + .3 * r());
      }
    });
  } else if (nimi === 'manty') {
    const pilvi = () => {
      for (let k = 0; k < 46; k++) {
        const a = r() * 6.28, d = Math.sqrt(r()), x = W / 2 + Math.cos(a) * d * 330, y = H * .52 + Math.sin(a) * d * 170, v = .8 + .7 * Math.max(0, 1 - y / H) + .14 * r();
        viiva(W / 2, H * .82, x, y + 20, '#6b4a34', 4);
        g.lineWidth = 2.7;
        for (let i = 0; i < 150; i++) neula(x + sek(-26, 26), y + sek(-16, 16), r() * 6.28, sek(16, 34), v);
      }
    };
    osa(5, pilvi); osa(537, pilvi);
  } else {
    const lehtia = nimi === 'koivu' ? () => { // riippuvat ohuet oksat
      for (let k = 0; k < 24; k++) {
        const x0 = sek(120, W - 120), y0 = sek(20, H * .45), l = sek(120, 250), k0 = sek(-60, 60);
        viiva(x0 + (W / 2 - x0) * .22, Math.max(4, y0 - 46), x0, y0, 'rgba(92,84,58,.9)', 1.8);
        for (let i = 0; i < 62; i++) {
          const t = r(), x = x0 + k0 * t * t + sek(-27, 27), y = y0 + l * t + sek(-14, 14);
          g.fillStyle = savy(.78 + .4 * (1 - y / H) + .24 * r()); g.beginPath(); g.ellipse(x, y, sek(7, 10.5), sek(5, 7), r() * 6.28, 0, 6.28); g.fill();
        }
      }
    } : () => { // tuuhea lehtiryhmä: isommat lehdet, valo ylhäältä
      for (let k = 0; k < 30; k++) viiva(W / 2 + sek(-20, 20), H * .95, sek(90, W - 90), sek(60, H - 80), 'rgba(84,72,54,.9)', 3);
      const ryhmat = Array.from({ length: 26 }, () => { const a = r() * 6.28, d = Math.sqrt(r()); return [W / 2 + Math.cos(a) * d * 285, H * .5 + Math.sin(a) * d * 165, sek(48, 82)]; }).sort((a, b) => b[1] - a[1]);
      for (const [x, y, s] of ryhmat) for (let i = 0; i < 92; i++) {
        const a = r() * 6.28, d = Math.sqrt(r()) * s, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * .75;
        g.fillStyle = savy(.62 + .34 * (1 - Y / H) + .24 * (1 - (Y - y + s) / (2 * s)) + .2 * r(), .12); g.beginPath(); g.ellipse(X, Y, sek(9, 14), sek(6, 10), r() * 6.28, 0, 6.28); g.fill();
      }
    };
    osa(5, lehtia); osa(537, lehtia);
  }
  for (let y = 0; y < ARKKI; y += 2) for (let x = 790; x < ARKKI; x += 6) { const v = sek(.78, 1.12); g.fillStyle = `rgb(${kuori.map(q => q * v | 0)})`; g.fillRect(x, y, 6, 2 + 6 * r()); }
  for (let i = 0; i < (nimi === 'koivu' ? 90 : 260); i++) {
    if (nimi === 'koivu') { g.fillStyle = `rgba(40,36,32,${sek(.6, .95)})`; g.fillRect(sek(785, 1000), r() * ARKKI, sek(14, 60), sek(2, 8)); }
    else { g.fillStyle = 'rgba(34,26,20,.45)'; g.fillRect(sek(785, 1020), r() * ARKKI, sek(1, 4), sek(10, 60)); }
  }
  // läpinäkyvien pisteiden väri täytetään lehden värillä, jottei reunoihin tule tummaa kehää
  const p = g.getImageData(0, 0, ARKKI, ARKKI).data, u = new Uint8Array(p.length);
  for (let j = 0; j < ARKKI; j++) for (let i = 0; i < ARKKI; i++) { const a = (j * ARKKI + i) * 4, b = ((ARKKI - 1 - j) * ARKKI + i) * 4, t = p[a + 3] < 40; for (let q = 0; q < 3; q++) u[b + q] = t ? lehti[q] : p[a + q]; u[b + 3] = p[a + 3]; }
  const t = new THREE.DataTexture(u, ARKKI, ARKKI, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

function puumalli(laji, siemen) {
  const { nimi, korkeus, runko: paksu } = laji, r = arpa(siemen), sek = (a, b) => a + (b - a) * r();
  const pos = [], nor = [], uv = [], col = [], ix = [], V = (x, y, z) => new THREE.Vector3(x, y, z), latva = V(0, laji.latva, 0);
  const lehtipuu = nimi === 'koivu' || nimi === 'lehtipuu';
  function nelio(p, [u0, v0, u1, v1], valo, normaali) {
    const o = pos.length / 3;
    p.forEach((q, i) => {
      pos.push(q.x, q.y, q.z);
      const n = normaali ?? q.clone().sub(latva).multiplyScalar(lehtipuu ? .16 : .24).setY(Math.max(.7, (q.y - latva.y) * .1 + .95)).normalize();
      nor.push(n.x, n.y, n.z); uv.push(i === 1 || i === 2 ? u1 : u0, i > 1 ? v1 : v0);
      const v = Array.isArray(valo) ? valo[i] : valo; col.push(v, v, v);
    });
    ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const taipuma = nimi === 'kuusi' ? 0 : sek(.2, .55), suunta = r() * 6.28;
  const runko = y => V(Math.cos(suunta) * taipuma * Math.sin(y / korkeus * 3), y, Math.sin(suunta) * taipuma * Math.sin(y / korkeus * 3));
  const sade = y => paksu * Math.pow(1 - y / korkeus * .93, .85) * (1 + .5 * Math.exp(-y * 1.6));
  for (let k = 0, S = 6, T = 7; k < S; k++) {
    const y0 = k / S * korkeus, y1 = (k + 1) / S * korkeus, a = runko(y0), b = runko(y1);
    for (let i = 0; i < T; i++) {
      const q = i / T * 6.283, w = (i + 1) / T * 6.283, P = (o, R, f) => V(o.x + Math.cos(f) * R, o.y, o.z + Math.sin(f) * R), n = V(Math.cos((q + w) / 2), .15, Math.sin((q + w) / 2)).normalize();
      const v0 = k % 2 ? .5 : .02, u = m => KUORI[0] + (KUORI[1] - KUORI[0]) * m / T;
      nelio([P(a, sade(y0), w), P(a, sade(y0), q), P(b, sade(y1), q), P(b, sade(y1), w)], [u(i), v0, u(i + 1), v0 + .4], .8, n);
    }
  }
  const oksa = (a, b, w) => { const s = V(0, 0, 0).subVectors(b, a).cross(V(0, 1, 0)).normalize().multiplyScalar(w), y = V(0, w, 0); for (const q of [s, y]) nelio([a.clone().sub(q), b.clone().sub(q), b.clone().add(q), a.clone().add(q)], [KUORI[0], .1, KUORI[0] + .02, .4], nimi === 'koivu' ? .4 : .7); };
  if (nimi === 'kuusi') {
    const kerroksia = 24;
    for (let i = 0; i < kerroksia; i++) {
      const t = i / (kerroksia - 1), y = .9 + 17.2 * Math.pow(t, .93), R = 3.75 * Math.pow(1 - t, .86) + .22, n = t > .85 ? 4 : 6;
      for (let k = 0; k < n; k++) {
        const a = i * 2.4 + (k + sek(-.2, .2)) / n * 6.283, l = R * sek(.8, 1.12), c = Math.cos(a), s = Math.sin(a), w = l * .42 + .12;
        const P = (d, m, h) => V(c * d - s * m, y + h, s * d + c * m), N = V(c * .75, .8, s * .75).normalize(), k0 = .5 + .2 * t, k1 = .95 + .2 * t, km = (k0 + k1) / 2, u = lerp(A[0], A[2], .55);
        nelio([P(.05, -w, 0), P(l * .55, -w, -l * .2), P(l * .55, w, -l * .2), P(.05, w, 0)], [A[0], A[1], u, A[3]], [k0, km, km, k0], N);
        nelio([P(l * .55, -w, -l * .2), P(l, -w * .9, -l * .24), P(l, w * .9, -l * .24), P(l * .55, w, -l * .2)], [u, A[1], A[2], A[3]], [km, k1, k1, km], N);
        const h = .8 + l * .34;
        nelio([P(.05, 0, -h), P(l, 0, -l * .24 - h * .55), P(l, 0, -l * .24 + .1), P(.05, 0, .12)], B, [k0 * .85, k1 * .85, k1, k0], N);
      }
    }
    for (const a of [0, 1.57]) nelio([V(-.42 * Math.cos(a), 17.2, -.42 * Math.sin(a)), V(.42 * Math.cos(a), 17.2, .42 * Math.sin(a)), V(.1 * Math.cos(a), 19, .1 * Math.sin(a)), V(-.1 * Math.cos(a), 19, -.1 * Math.sin(a))], B, 1.05);
  } else {
    const M = nimi === 'manty', K = nimi === 'koivu', n = M ? 34 : K ? 64 : 78;
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n, y = M ? lerp(8.6, 17.1, Math.pow(t, .8)) : K ? lerp(3.6, 16, Math.pow(t, .92)) : lerp(3.4, 13.4, t);
      const R = M ? 3.5 * Math.sin(lerp(.75, 2.75, t)) : K ? 3.5 * Math.sin(Math.pow(lerp(.1, .97, t), .72) * Math.PI) : 4.7 * Math.sqrt(Math.max(.05, 1 - Math.pow((t - .42) / .62, 2)));
      const a = i * 2.4 + sek(-.3, .3), d = R * Math.sqrt(sek(.25, 1)), k = runko(Math.min(y, korkeus)), q = V(k.x + Math.cos(a) * d, y, k.z + Math.sin(a) * d);
      const valo = lerp(M ? .68 : .8, M ? 1.12 : 1.16, Math.max(0, Math.min(1, .55 * d / 3.4 + .5 * t)));
      if (i % (M ? 2 : 3) === 0 && y < korkeus) oksa(runko(Math.max(1, y - d * (M ? .35 : .75) - .3)), q, M ? .045 : K ? .016 : .03);
      const w = M ? sek(1.25, 1.75) : K ? sek(1, 1.45) : sek(1.25, 1.8), h = M ? w * .52 : w * .95, S = r() < .5 ? A : B, b = r() * 3.14;
      for (const e of M ? [b, b + 1.05, b + 2.1] : [b, b + 1.57]) { const c = Math.cos(e) * w, s = Math.sin(e) * w; nelio([V(q.x - c, q.y - h, q.z - s), V(q.x + c, q.y - h, q.z + s), V(q.x + c, q.y + h, q.z + s), V(q.x - c, q.y + h, q.z - s)], S, [valo * .84, valo * .84, valo * 1.06, valo * 1.06]); }
      if (M) nelio([V(q.x - w, q.y - .1, q.z - w * .8), V(q.x + w, q.y, q.z - w * .8), V(q.x + w, q.y + .1, q.z + w * .8), V(q.x - w, q.y, q.z + w * .8)], S, valo * .95, V(0, 1, 0));
      else if (i % 2) { const c = Math.cos(b) * w, s = Math.sin(b) * w; nelio([V(q.x - c + s, q.y - .2, q.z - s - c), V(q.x + c + s, q.y + .15, q.z + s - c), V(q.x + c - s, q.y + .2, q.z + s + c), V(q.x - c - s, q.y - .15, q.z - s + c)], S, valo); } // latvus ylhäältä
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [n, a, k] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
  g.setIndex(ix);
  return g;
}

// lehtien läpi tuleva valo ja kuvien vaihtuminen malleiksi keskipisteen lähellä
function lehtiaine(asetukset, kuvana, keski) {
  const m = new THREE.MeshStandardMaterial({ alphaTest: .42, side: THREE.DoubleSide, roughness: .95, envMapIntensity: .55, alphaToCoverage: true, ...asetukset });
  m.onBeforeCompile = s => {
    s.uniforms.uKeski = keski; s.uniforms.uLeikkaus = leikkaus;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMaa;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vMaa = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + LEIKKAUS_GLSL).replace('#include <map_fragment>', 'leikkaa();\n#include <map_fragment>');
    if (kuvana) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uKeski;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n vec4 juuri = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.); if (distance(juuri.xz, uKeski.xy) < uKeski.z) gl_Position = vec4(2., 2., 2., 1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `vec2 pks = fwidth(vMapUv) * ${kuvana ? '256.' : '1024.'}; diffuseColor.a *= 1. + .35 * clamp(log2(max(pks.x, pks.y)), 0., 4.);\n#include <alphatest_fragment>`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor = vec3(0.); material.specularF90 = 0.;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vec3(.12, .13, .07) * uPaivanvalo;');
  };
  return valaise(m, { kerroin: '.6' });
}

export function teePuut(renderer, scene) {
  const keski = { value: new THREE.Vector3(0, 0, LAHELLA) }, lahi = [], KW = 256, KH = 384, n = LAJIT.length * MALLEJA;
  const kohde = new THREE.WebGLRenderTarget(KW * n, KH, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  kohde.texture.anisotropy = 4;
  const vanha = { kohde: renderer.getRenderTarget(), vari: renderer.getClearColor(new THREE.Color()), alfa: renderer.getClearAlpha(), itse: renderer.autoClear };
  renderer.autoClear = false;
  const kuvaus = new THREE.Scene(), kam = new THREE.OrthographicCamera(-1, 1, 1, 0, -30, 30), kortit = [];
  LAJIT.forEach((laji, i) => {
    const kuva = arkki(laji), aine = lehtiaine({ map: kuva, vertexColors: true }, false, keski), littea = new THREE.MeshBasicMaterial({ map: kuva, vertexColors: true, alphaTest: .42, side: THREE.DoubleSide });
    for (let k = 0; k < MALLEJA; k++) {
      const g = puumalli(laji, 40 * (k + 1) + laji.nimi.length), nro = i * MALLEJA + k;
      g.computeBoundingBox();
      const b = g.boundingBox, puoli = Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z) * 1.02, kork = b.max.y * 1.01;
      Object.assign(kam, { left: -puoli, right: puoli, top: kork, bottom: 0 }); kam.position.set(0, 0, 0); kam.updateProjectionMatrix();
      const m = new THREE.Mesh(g, littea); kuvaus.add(m);
      kohde.viewport.set(nro * KW, 0, KW, KH); kohde.scissor.set(nro * KW, 0, KW, KH); kohde.scissorTest = true;
      renderer.setRenderTarget(kohde);
      renderer.setClearColor(new THREE.Color(`rgb(${laji.lehti})`), 0); renderer.clear();
      renderer.render(kuvaus, kam); kuvaus.remove(m);
      // ristikkäiset kuvat: normaalit ylös ja ulos, jolloin latvus valaistuu pehmeästi
      const p = [], nn = [], uv = [], ix = [];
      for (const a of [.4, .4 + Math.PI / 2]) {
        const c = Math.cos(a), s = Math.sin(a), o = p.length / 3;
        for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(x * c * puoli, y * kork, x * s * puoli); const e = new THREE.Vector3(x * c * .5, .85, x * s * .5).normalize(); nn.push(e.x, e.y, e.z); uv.push((nro + (x + 1) / 2 * .98 + .01) / n, y); }
        ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
      const kg = new THREE.BufferGeometry(); kg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); kg.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); kg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); kg.setIndex(ix); kortit.push(kg);
      const lm = new THREE.InstancedMesh(g, aine, 420); lm.count = 0; lm.frustumCulled = false; lm.castShadow = lm.receiveShadow = true; scene.add(lm); lahi.push(lm);
    }
  });
  kohde.scissorTest = false;
  renderer.setRenderTarget(vanha.kohde); renderer.setClearColor(vanha.vari, vanha.alfa); renderer.autoClear = vanha.itse;
  const korttiaine = lehtiaine({ map: kohde.texture }, true, keski), O = new THREE.Object3D(), vari = new THREE.Color();

  // sama paikka, koko ja sävy sekä mallille että kuvalle
  function aseta(verkko, i, [x, y, z, h, laji], siemen) {
    const r = arpa(siemen), k = h / LAJIT[laji].korkeus;
    O.position.set(x, y - .05, z); O.rotation.set(0, r() * 6.283, 0); const l = k * (.88 + .28 * r()); O.scale.set(l, k, l); O.updateMatrix();
    verkko.setMatrixAt(i, O.matrix);
    const v = .84 + .3 * r(), s = r(); verkko.setColorAt(i, vari.setRGB(v * (.92 + .18 * s), v, v * (.92 + .1 * (1 - s))));
  }
  const mallinro = (p, siemen) => p[4] * MALLEJA + (Math.imul(siemen, 2654435761) >>> 16) % MALLEJA;
  const joukot = new Set();
  let mx = 1e9, mz = 1e9, sade = LAHELLA;
  function lisaa(ryhma, data) { // data: x, y, z, korkeus, laji
    const puut = [];
    for (let i = 0; i < data.length; i += 5) puut.push({ p: Array.from(data.subarray(i, i + 5)), siemen: Math.round(data[i] * 7 + data[i + 2] * 13) >>> 0 });
    const osat = Array.from({ length: n }, () => []);
    for (const q of puut) { q.nro = mallinro(q.p, q.siemen); osat[q.nro].push(q); }
    osat.forEach((l, i) => {
      if (!l.length) return;
      const m = new THREE.InstancedMesh(kortit[i], korttiaine, l.length); l.forEach((q, j) => aseta(m, j, q.p, q.siemen)); m.computeBoundingSphere(); m.receiveShadow = false; ryhma.add(m);
    });
    const joukko = { puut, poista() { joukot.delete(joukko); mx = 1e9; } };
    joukot.add(joukko);
    if (mx < 1e9) { const x = mx, z = mz; mx = 1e9; paivita(x, z); }   // ruutu latautui kameran ympärille: lähipuut heti näkyviin, ei vasta ratikan liikkuessa
    return joukko;
  }
  function paivita(x, z) {
    if (Math.hypot(x - mx, z - mz) < 14) return;
    mx = x; mz = z; keski.value.set(x, z, sade);
    const luku = new Array(n).fill(0);
    if (sade) for (const j of joukot) for (const q of j.puut) if (Math.hypot(q.p[0] - x, q.p[2] - z) < sade && luku[q.nro] < 420) aseta(lahi[q.nro], luku[q.nro]++, q.p, q.siemen);
    lahi.forEach((m, i) => { m.count = luku[i]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
  }
  function maara(x, z, r) { let l = 0; for (const j of joukot) for (const q of j.puut) if (Math.abs(q.p[0] - x) < r && Math.abs(q.p[2] - z) < r) l++; return l; }
  return { lisaa, paivita, maara, kortit: new Set(kortit), tarkkuus(k) { sade = k ? LAHELLA : 0; mx = 1e9; } };
}
