// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Kenttä ja kaistojen suunta sataman aluekartasta, ks. satama_viitteet/alue.png.
// https://www.portofturku.fi/ferry-terminal-turku/alue-_ja_liikennesuunnittelu/ (Turun Satama, vain mallinnusviite).
// Ajoneuvojen esikuvat: satama_viitteet/s4.jpg. Tunnukseton kalusto ja sijoittelu ovat arvioita.
import * as THREE from 'three';
import { Kasa, PINTA } from '../aineet.js';
import { valaise } from '../valot.js';

export const id = 'satamakentta', keski = [-2430, -1350];

const KENTTA = [[-2412, -1206], [-2308, -1361], [-2475, -1486], [-2539, -1390], [-2496, -1256]];
const S = [.8, .6], N = [-.6, .8], KAISTOJA = 48;
const ENV = { renkaat: '#24262a', vanne: '#949997', lasi: '#36464f', tumma: '#444b4c',
  lamppu: '#e9e9d8', takavalo: '#a43029', pelti: '#ebeded' };
const NEUTRAALIT = ['#eaebea', '#666d71', '#d2d3d0', '#3e596a', '#772e36', '#494c50', '#a6a7a5'];
const NUMEROT = ['111/101/101/101/111', '010/110/010/010/111', '111/001/111/100/111',
  '111/001/111/001/111', '101/101/111/001/001', '111/100/111/001/111', '111/100/111/101/111',
  '111/001/010/010/010', '111/101/111/101/111', '111/101/111/001/111'];
const RAHTI = ['#b2b7ad', '#e1e3db', '#65778a', '#a35f45', '#8e9ba2', '#d0ccbd'];

const tulo = (a, b) => a[0] * b[0] + a[1] * b[1];
const XY = (u, v) => [S[0] * u + N[0] * v, S[1] * u + N[1] * v];
const vKoordinaatit = KENTTA.map(q => tulo(q, N));
const vAlku = Math.min(...vKoordinaatit) + 2;
const kaistaVali = (Math.max(...vKoordinaatit) - 2 - vAlku) / KAISTOJA;

function kaista(i) {
  const v = vAlku + (i + .5) * kaistaVali;
  const leikkaukset = [];
  for (let j = 0; j < KENTTA.length; j++) {
    const k = (j + 1) % KENTTA.length, a = vKoordinaatit[j] - v, b = vKoordinaatit[k] - v;
    if (a * b >= 0) continue;
    const u = tulo(KENTTA[j], S), w = tulo(KENTTA[k], S);
    leikkaukset.push(u + (w - u) * a / (a - b));
  }
  return [Math.min(...leikkaukset) + 5, Math.max(...leikkaukset) - 5, v];
}

export function runkogeometria(rekka) { // false = henkilöauto, true = rekka, 'vaunu' = irrallinen perävaunu
  const k = new Kasa();
  const B = (x, y, z, l, w, h, var_, laji = PINTA.silea) =>
    k.laatikko([x, z, -y], [l / 2, 0, 0], [0, 0, -w / 2], [0, h / 2, 0], var_, laji);
  const rengas = (x, y, r, w) => {
    const a = [x, r, -y - w / 2], b = [x, r, -y + w / 2];
    k.putki(a, b, r, r, ENV.renkaat, PINTA.silea, 8);
    k.putki([x, r, b[2] + .013], [x, r, a[2] - .013], r * .52, r * .52, ENV.vanne, PINTA.silea, 6);
    for (const z of [a[2] - .006, b[2] + .006]) {
      for (let j = 0; j < 8; j++) {
        const p = i => [x + Math.cos(i * Math.PI / 4) * r, r + Math.sin(i * Math.PI / 4) * r, z];
        const c = [x, r, z], u = p(j), v = p(j + 1);
        k.nelio(c, z < -y ? v : u, z < -y ? u : v, c, ENV.renkaat);
        k.i.length -= 3;
      }
    }
  };

  if (rekka) {
    // 16,5 m yhdistelmä: erillinen vetoauton ohjaamo ja pressukapelli.
    B(-1.23, 0, .84, 13.85, 2.44, .36, ENV.tumma);
    B(-1.23, 0, 2.62, 13.66, 2.55, 2.73, ENV.pelti, PINTA.pelti);
    B(-1.23, 0, 4.015, 13.67, 2.54, .12, '#aeb7b6');
    if (rekka === 'vaunu') {
      for (const y of [-.85, .85]) { B(3.1, y, .42, .16, .16, .84, '#6f7778'); B(3.1, y, .05, .36, .3, .1, '#6f7778'); }
    } else {
      B(6.88, 0, 2.17, 2.5, 2.46, 2.23, ENV.pelti, PINTA.pelti);
      B(6.72, 0, 3.64, 2.17, 2.38, .77, ENV.pelti, PINTA.pelti);
      B(8.145, 0, 2.81, .067, 2.12, .68, ENV.lasi);
      B(8.147, 0, 1.52, .066, 1.66, .64, ENV.tumma);
      B(8.17, 0, .84, .16, 2.49, .24, '#8a908e');
    }
    B(-8.14, 0, 1.09, .18, 2.52, .21, ENV.tumma);
    for (const s of [-1, 1]) {
      for (const x of rekka === 'vaunu' ? [-6.25, -5.05, -3.85] : [-6.25, -5.05, -3.85, 4.82, 7.24]) rengas(x, s * 1.065, .474, .29);
      if (rekka !== 'vaunu') {
        B(7.31, s * 1.249, 2.8, 1.1, .063, .72, ENV.lasi);
        B(7.86, s * 1.46, 2.68, .18, .16, .43, ENV.tumma);
        B(8.149, s * .94, 1.14, .065, .32, .20, ENV.lamppu);
      }
      B(-8.179, s * .96, 1.12, .055, .39, .16, ENV.takavalo);
      B(-1.22, s * 1.277, 1.42, 13.52, .016, .075, '#c2c7c0');
      B(-1.22, s * 1.277, 3.87, 13.52, .016, .055, '#aeb7b6');
    }
  } else {
    // Kupera vyölinja ja pyöristyvät puskurit. Sekä katto että lasipinnat kapenevat etu- ja takalasilla.
    const muodot = [
      { profiili: [[-2.22, .58], [-2.08, .81], [-1.77, .87], [1.71, .87], [2.05, .76], [2.17, .50]], z: .40 },
      { profiili: [[-2.25, .65], [-2.11, .83], [-1.77, .91], [1.71, .9], [2.08, .79], [2.22, .54]], z: .70 },
      { profiili: [[-2.18, .59], [-2.01, .79], [-1.72, .85], [1.66, .85], [2.05, .72], [2.14, .52]], z: .88 },
      { profiili: [[-1.57, .60], [-1.43, .73], [-1.22, .78], [.77, .77], [.97, .68], [1.06, .52]], z: .90 },
      { profiili: [[-1.08, .49], [-.94, .59], [-.76, .64], [.29, .64], [.47, .55], [.54, .46]], z: 1.42 },
      { profiili: [[-1.025, .45], [-.88, .53], [-.70, .56], [.26, .56], [.42, .50], [.48, .43]], z: 1.47 },
    ];
    const kehät = muodot.map(({ profiili, z }) => profiili.map(([x, y]) => [x, z, y])
      .concat([...profiili].reverse().map(([x, y]) => [x, z, -y])));
    for (let r = 1; r < kehät.length; r++) {
      const a = kehät[r - 1], b = kehät[r];
      for (let i = 0; i < a.length; i++) {
        const j = (i + 1) % a.length;
        const ikkuna = r === 4;
        k.nelio(a[i], a[j], b[j], b[i], ikkuna ? ENV.lasi : ENV.pelti, ikkuna ? PINTA.silea : PINTA.pelti);
      }
    }
    const katto = kehät.at(-1), c = [-.22, 1.475, 0];
    for (let i = 0; i < katto.length; i++) {
      k.nelio(katto[i], katto[(i + 1) % katto.length], c, c, ENV.pelti, PINTA.pelti);
      k.i.length -= 3;
    }
    for (const s of [-1, 1]) {
      for (const x of [-1.36, 1.35]) rengas(x, s * .755, .314, .22);
      B(2.153, s * .6, .758, .117, .30, .145, ENV.lamppu);
      B(-2.164, s * .66, .766, .117, .30, .136, ENV.takavalo);
      B(.61, s * .916, 1.03, .236, .152, .10, ENV.tumma);
    }
  }
  return k.verkko(null).geometry;
}

export function kalustoaine(rekka) {
  const aine = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rekka ? .68 : .44 });
  // Pintamerkintä ohjaa korin tai pressun värin. Lasi, renkaat ja valot käyttävät omia värejään.
  aine.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float laji;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nif(laji < 10.) vColor.rgb = color.rgb;');
  };
  aine.customProgramCacheKey = () => 'satama-ajoneuvot';
  return aine;
}

function kalusto(ryhma, maa, rekka, paikat) {
  const paletti = rekka ? RAHTI : NEUTRAALIT;
  const aine = kalustoaine(rekka);
  const m = new THREE.InstancedMesh(runkogeometria(rekka), aine, paikat.length);
  const muunnos = new THREE.Matrix4(), kulu = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(S[1], S[0]) + Math.PI);
  const p = new THREE.Vector3(), mitta = new THREE.Vector3(), vari = new THREE.Color();
  paikat.forEach(([u, v], i) => {
    const [x, y] = XY(u, v);
    p.set(x - keski[0], maa(x, y), -y + keski[1]);
    mitta.set(1 - (i % 5) * (rekka ? .025 : .035), 1 - (i % 4) * .028, 1 - (i % 3) * .045);
    m.setMatrixAt(i, muunnos.compose(p, kulu, mitta));
    m.setColorAt(i, vari.set(paletti[(i * 3 + Math.floor(i / 4)) % paletti.length]));
  });
  m.position.set(keski[0], 0, -keski[1]);
  m.castShadow = m.receiveShadow = true;
  ryhma.add(m);
}

export function rakenna(ryhma, aineet, korkeus) {
  const maa = (x, y) => {
    if (x < -2500 || x >= -2000 || y < -1500 || y >= -1000) return 1.9;
    const h = korkeus(x, y);
    return Number.isFinite(h) ? h : 1.9;
  };
  const k = new Kasa();
  const P = (x, y, z) => [x, z, -y];
  const B = (x, y, z, l, w, h, vari, ux = S[0], uy = S[1]) =>
    k.laatikko(P(x, y, z), [ux * l / 2, 0, -uy * l / 2], [-uy * w / 2, 0, -ux * w / 2], [0, h / 2, 0], vari, PINTA.silea);
  const putki = (a, b, r, vari, r2 = r) => k.putki(P(...a), P(...b), r, r2, vari, PINTA.silea, 6);

  const rekat = [], autot = [];
  for (const [i, n] of [[3, 5], [5, 3], [6, 4], [9, 2], [12, 4], [15, 3], [18, 4]]) {
    const [a, b, v] = kaista(i);
    for (let j = 0; j < n; j++) rekat.push([Math.min(a + 18 + i % 4 * 3, b - 12 - (n - 1) * 19) + j * 19, v]);
  }
  for (const [i, n] of [[22, 8], [23, 6], [27, 4], [29, 7], [32, 3], [34, 5], [38, 4], [42, 3]]) {
    const [a, b, v] = kaista(i);
    for (let j = 0; j < n; j++) autot.push([Math.min(a + 16 + i % 5 * 2, b - 9 - (n - 1) * 6.7) + j * 6.7, v]);
  }
  kalusto(ryhma, maa, true, rekat);
  kalusto(ryhma, maa, false, autot);

  for (const i of [1, 8, 15, 22, 29, 36, 44]) {
    const [a, b, v] = kaista(i);
    for (const u of [a - 1.6, b + 1.6]) {
      const [x, y] = XY(u, v), z = maa(x, y), h = 25.5 + (i % 4) * 1.08;
      B(x, y, z + .22, 1.57, 1.57, .46, '#a7a8a0');
      putki([x, y, z + .46], [x, y, z + h], .235, '#929c9c', .12);
      B(x, y, z + h - .1, 2.3, .45, .23, '#4b5557');
      for (const s of [-1, 1]) B(x + s * S[0] * .64, y + s * S[1] * .64, z + h - .26, .71, .47, .17, '#ffefbe');
    }
  }

  for (const i of [5, 12, 19, 26, 33, 40]) {
    const [a, , v] = kaista(i);
    const [x, y] = XY(a + .8, v - kaistaVali * .5), z = maa(x, y);
    B(x, y, z + 1.19, 3.36, 1.35, 2.38, '#babdb7');
    B(x, y, z + 1.75, 2.48, 1.41, .67, '#40575e');
    B(x, y, z + 3.01, 4.62, 4.45, .26, '#a8afb1');
    for (const u of [-1.78, 1.78]) {
      const [a, b] = [x + u * S[0] + N[0] * 1.94, y + u * S[1] + N[1] * 1.94];
      putki([a, b, maa(a, b)], [a, b, z + 2.91], .072, '#7f898b');
    }
    B(x - S[0] * 2.27, y - S[1] * 2.27, z + 2.74, .096, 2.07, .42, '#384448');
    const numero = String(i + 1);
    Array.from(numero, Number).forEach((n, d) => {
      NUMEROT[n].split('/').forEach((rivi, r) => {
        for (let c = 0; c < 3; c++) {
          if (rivi[c] !== '1') continue;
          const sivu = (d * 4 + c - (numero.length * 4 - 2) / 2) * .072;
          B(x - S[0] * 2.337 + N[0] * sivu, y - S[1] * 2.337 + N[1] * sivu,
            z + 2.885 - r * .072, .037, .065, .065, '#ffefbe');
        }
      });
    });
  }

  // Aidat pitkille reunoille. Molemmat ajokaistojen päät jäävät avoimiksi.
  for (const [a, b] of [[KENTTA[1], KENTTA[2]], [KENTTA[3], KENTTA[4]], [KENTTA[4], KENTTA[0]]]) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 4.5);
    const piste = j => [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n];
    for (let i = 0; i <= n; i++) {
      const [x, y] = piste(i), z = maa(x, y);
      B(x, y, z + 1.12, .094, .094, 2.24, '#75827f');
      if (i === n) continue;
      const [xx, yy] = piste(i + 1), zz = maa(xx, yy);
      for (const h of [.26, .85, 1.46, 2.09]) putki([x, y, z + h], [xx, yy, zz + h], .025, '#879591');
    }
  }

  const aine = valaise(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }),
    { oma: 'vec3(.69,.61,.41) * step(.74,diffuseColor.r) * (1.-step(.65,diffuseColor.b))' });
  ryhma.add(k.verkko(aine, P(keski[0], keski[1], 0)));
}
