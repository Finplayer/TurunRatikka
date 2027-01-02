// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Tuomiokirkkosillan sinisorsat. Maailmassa +X itään, +Y ylös ja -Z pohjoiseen.
import * as THREE from 'three';
import { arpa } from './aineet.js';

const VESI = -.2; // reitti.json
const KESKI = new THREE.Vector3(508.23, VESI, -207.38);
const U = [.595, -.804], V = [.804, .595]; // sillan ja joen suunnat kartassa
// Ryhmien keskipisteet vesi- ja siltakartan mukaan, [pitkin jokea, poikki joen, jäseniä].
const RYHMAT = [[-77, 38, 3], [-20.5, 10, 2], [76, -48, 3], [20.5, -9, 2]];
const MUOTO = [[.49, .08], [-.90, .50], [-.34, -.99]];
const { sin, cos, atan2, hypot, min, max, exp, PI } = Math;
const TAU = 2 * PI, silea = THREE.MathUtils.smoothstep;
const pino = (t, alku, kesto) => silea(t, alku, alku + kesto);

function sorsanMuoto(koiras) {
  const pos = [], ind = [], vari = [], paa = [], c = new THREE.Color();
  // Rengasprofiili pitkittäisakselilla. Pää ja kaula ovat samaa verkkoa muotoa varten.
  function profiili(rivit, sivuja, osa, variPiste) {
    const o = pos.length / 3;
    for (let j = 0; j < rivit.length; j++) {
      const [x, y, ry, rz] = rivit[j];
      for (let i = 0; i < sivuja; i++) {
        const a = i * TAU / sivuja, h = y + ry * cos(a), z = rz * sin(a);
        pos.push(x, h, z);
        variPiste(c, x, h, z); vari.push(c.r, c.g, c.b); paa.push(osa);
        if (j) {
          const b = o + (j - 1) * sivuja + i, k = o + (j - 1) * sivuja + (i + 1) % sivuja;
          ind.push(b, k, b + sivuja, k, k + sivuja, b + sivuja);
        }
      }
    }
  }
  const ruskea = new THREE.Color('#7f6445'), raita = new THREE.Color('#bda981'), tumma = new THREE.Color('#454038');
  profiili([[-.348,.073,.002,.003],[-.277,.070,.027,.059],[-.202,.054,.064,.094],
    [-.105,.043,.088,.117],[.008,.038,.092,.116],[.097,.046,.09,.097],[.174,.062,.059,.069],[.211,.064,.002,.003]], 14, 0,
    (c, x, y, z) => {
      const kylki = Math.abs(z);
      if (koiras) {
        c.set(x > .108 ? '#68443d' : x < -.23 ? '#27272a' : y > .095 ? '#635647' : '#c1c3ba');
        if (x < -.20 && kylki > .032 && y < .107) c.set('#eeeee2');
      } else {
        const pilkku = sin(x * 91 + kylki * 95) * sin(y * 116 - x * 28);
        c.copy(ruskea).lerp(pilkku > 0 ? tumma : raita, .55 * Math.abs(pilkku));
      }
      if (x < -.055 && x > -.22 && kylki > .080 && y > .071 && y < .115) c.set('#454b82');
      c.multiplyScalar(.91 + .14 * silea(y, .009, .13));
    });
  // Kaula kurottuu eteen ja levenee poskiksi ennen litteää nokkaa.
  profiili([[.061,.079,.003,.003],[.094,.12,.059,.047],[.125,.153,.079,.053],[.166,.164,.078,.060],
    [.211,.173,.066,.059],[.249,.164,.050,.043],[.272,.151,.025,.031],[.276,.149,.003,.003]], 12, 1,
    (c, x, y, z) => {
      if (koiras) {
        c.set(y < .108 ? '#644038' : y < .122 ? '#efebe0' : z > 0 ? '#185940' : '#185a50');
        c.multiplyScalar(.86 + .24 * silea(y, .12, .23));
      } else {
        c.set(y > .203 ? '#64533d' : y > .174 && y < .191 && x > .16 ? '#5d4b37' : '#a08863');
        c.multiplyScalar(.93 + .14 * sin(173 * x + 44 * y) * sin(46 * z));
      }
    });
  profiili([[.247,.149,.015,.029],[.275,.141,.017,.032],[.311,.130,.012,.029],[.340,.127,.005,.018],[.344,.127,.003,.002]], 8, 1,
    (c, x, y) => c.set(x > .332 ? '#423c31' : koiras ? '#c7aa43' : y < .132 ? '#c68b4f' : '#806048'));
  for (const z of [-1, 1]) {
    const o = pos.length / 3, x = .217, y = .192, reunaan = z * .0555;
    c.set('#151513');
    pos.push(x - .010, y, reunaan, x, y - .010, reunaan, x + .010, y, reunaan,
      x, y + .010, reunaan, x, y, z * .062);
    for (let i = 0; i < 4; i++) {
      vari.push(c.r, c.g, c.b); paa.push(1);
      const a = o + i, b = o + (i + 1) % 4;
      ind.push(z > 0 ? a : b, z > 0 ? b : a, o + 4);
    }
    vari.push(c.r, c.g, c.b); paa.push(1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(vari, 3));
  g.setAttribute('aPaa', new THREE.Float32BufferAttribute(paa, 1));
  g.setIndex(ind);
  g.computeVertexNormals();
  return g;
}

function linnunAine(uni) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88 });
  m.onBeforeCompile = s => {
    s.uniforms.uUni = uni;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n attribute float aPaa; uniform float uUni;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float a = -.70 * uUni * aPaa;
        vec2 q = transformed.xy - vec2(.15, .10);
        transformed.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * q + vec2(.15, .10)
          - vec2(.070, .042) * uUni * aPaa;`);
  };
  return m;
}

// Jokainen ryhmä pysyy ennalta mitatulla uintialueellaan. Muodostelma kiertyy ryhmän mukana.
function ui(ryhma, sorsa, t, p, tangentti) {
  const a = ryhma.kulma + t * ryhma.vauhti + .25 * sin(t * .089 + ryhma.kulma);
  const x = ryhma.u + 3.7 * cos(a), z = ryhma.v + 2.4 * sin(a);
  const f = -3.7 * sin(a), g = 2.4 * cos(a), l = hypot(f, g);
  tangentti?.set(f / l, g / l);
  const d = sorsa.u + .13 * sin(t * .68 + sorsa.vaihe), e = sorsa.v + .11 * cos(t * .78 + sorsa.vaihe);
  p.set(x + (d * f - e * g) / l, z + (d * g + e * f) / l);
}

function teeVanat(n, uni) {
  const jako = 6, g = new THREE.BufferGeometry(), p = new Float32Array(n * 2 * jako * 12);
  const c = new Float32Array(n * 2 * jako * 16), i = [], hohde = new THREE.Color('#b6c4b8');
  for (let a = 0; a < p.length / 3; a += 4) i.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  for (let a = 0; a < c.length; a += 4) {
    c[a] = hohde.r;
    c[a + 1] = hohde.g;
    c[a + 2] = hohde.b;
  }
  g.setIndex(i);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(c, 4).setUsage(THREE.DynamicDrawUsage));
  const verkko = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false,
  }));
  verkko.frustumCulled = false;
  function vana(n, x, z, fx, fz, vauhti, sukellus) {
    let v = n * 2 * jako * 4;
    const voima = silea(vauhti, .04, .29) * (1 - uni.value) * (1 - sukellus * .7);
    for (const m of [-1, 1]) for (let j = 0; j < jako; j++) {
      for (let paate = 0; paate < 2; paate++) {
        const a = (j + paate) / jako;
        const matka = .18 + a * (.63 + 1.36 * min(vauhti, .65));
        const reuna = m * (.065 + a * .31), leveys = .023 + a * .035;
        for (let l = -1; l <= 1; l += 2, v++) {
          const sivu = reuna + l * leveys;
          p[v * 3] = x - fx * matka - fz * sivu;
          p[v * 3 + 1] = VESI + .009;
          p[v * 3 + 2] = z - fz * matka + fx * sivu;
          c[v * 4 + 3] = voima * (1 - a) ** 2 * .31;
        }
      }
    }
  }
  return { verkko, vana, paivita() { g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; } };
}

export function teeSorsat(scene, { siemen = 0 } = {}) {
  const satu = arpa(siemen + 3813), ryhma = new THREE.Group(), uni = { value: 0 };
  const n = RYHMAT.reduce((summa, [, , n]) => summa + n, 0), aine = linnunAine(uni);
  const koiraat = new THREE.InstancedMesh(sorsanMuoto(true), aine, n / 2);
  const naaraat = new THREE.InstancedMesh(sorsanMuoto(false), aine, n / 2);
  const vanat = teeVanat(n, uni), linnut = [];
  ryhma.name = 'Aurajoen sinisorsat';
  let indeksi = 0;
  for (const [joki, poikki, maara] of RYHMAT) {
    const keski = { u: KESKI.x + V[0] * joki + U[0] * poikki, v: KESKI.z - V[1] * joki - U[1] * poikki,
      kulma: TAU * satu(), vauhti: .069 + .039 * satu() };
    for (let j = 0; j < maara; j++, indeksi++) {
      const [u, v] = MUOTO[j];
      linnut.push({ ryhma: keski, u, v, koiras: indeksi % 2 === 0, vaihe: TAU * satu(), koko: .90 + .10 * satu() });
    }
  }
  for (const a of [koiraat, naaraat]) {
    a.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    a.frustumCulled = false;
  }
  ryhma.add(koiraat, naaraat, vanat.verkko);
  ryhma.visible = false;
  scene.add(ryhma);
  const O = new THREE.Object3D(), p = new THREE.Vector2(), q = new THREE.Vector2(), tangentti = new THREE.Vector2();
  let aika = 0, yovoima = 0, seuraava = 5 + 6 * satu(), sukeltaa = satu() * n | 0;

  return {
    ryhma,
    yo(u) { yovoima = silea(u, .55, .86); },
    paivita(dt, kamera) {
      ryhma.visible = kamera.position.distanceToSquared(KESKI) < 250 ** 2;
      if (!ryhma.visible) return;
      dt = min(max(0, dt), .1);
      if (uni.value === 1 && yovoima === 1) return;
      uni.value += (yovoima - uni.value) * (1 - exp(-dt * 2.8));
      if (Math.abs(uni.value - yovoima) < .001) uni.value = yovoima;
      aika += dt * (1 - uni.value);
      let osuus = aika - seuraava;
      if (osuus >= 2.4) {
        seuraava = aika + 17 + 20 * satu();
        sukeltaa = satu() * n | 0;
        osuus = -1;
      }
      const pulahdus = (pino(osuus, 0, .6) - pino(osuus, 1.44, .84)) * (1 - uni.value);
      for (let i = 0; i < n; i++) {
        const s = linnut[i], d = i === sukeltaa ? pulahdus : 0;
        ui(s.ryhma, s, aika, p, tangentti);
        ui(s.ryhma, s, aika + .18, q);
        const dx = q.x - p.x, dz = q.y - p.y, l = hypot(dx, dz);
        // Kääntyminen seuraa parvea myös, kun yksilön liike hidastuu lähes nollaan.
        const fx = dx + .035 * tangentti.x, fz = dz + .035 * tangentti.y, f = hypot(fx, fz);
        const koko = s.koko * (s.koiras ? 1 : .93);
        O.position.set(p.x, VESI + .006 + .009 * sin(aika * 5 + s.vaihe) - d * .043, p.y);
        O.rotation.set(.02 * sin(aika * 3 + s.vaihe), atan2(-fz, fx), -1.32 * d, 'YZX');
        O.scale.setScalar(koko);
        O.updateMatrix();
        (s.koiras ? koiraat : naaraat).setMatrixAt(i >> 1, O.matrix);
        vanat.vana(i, p.x, p.y, fx / f, fz / f, l / .18, d);
      }
      vanat.verkko.visible = uni.value < .999;
      vanat.paivita();
      koiraat.instanceMatrix.needsUpdate = naaraat.instanceMatrix.needsUpdate = true;
    },
  };
}
