// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Cornichon: baselilainen moottorivaunu Be 4/4 499 ja perävaunu B4S 1491 omana mallina. Samat kutsut kuin ratikka/ratikka.js:ssä.
// Yksisuuntavaunu: ohjaamo on vain edessä ja ovet vain oikealla. Malli pakataan skriptillä koe/pakkaa_cornichon.py.
import * as THREE from 'three';
import { kieli, t as T } from '../kieli.js';
import { hae, heijastus } from '../ratikka/ratikka.js';

const JUURI = new URL('.', import.meta.url).href, TAVUT = 4.51e6;
// keski = vaunun keskikohta junan keskeltä; telit ja akselit vaunun keskeltä
const VAUNUT = [
  { nimi: 'be44', osa: 'etu', keski: 6.88, telit: [3.2, -3.2], pyora: .335 },
  { nimi: 'b4s', osa: 'taka', keski: -6.99, telit: [3.2, -3.2], pyora: .33 },
];
// Sisätilan paikat vaunun omissa metreissä (x eteen, z oikealle). Penkit: selkänojan takareuna, katse, sivut (ikkuna ensin).
const ISTUIN = 1.36, KATTOLATTIA = .855, ALALATTIA = .355;
const penkit = l => { const u = []; for (const [x, k, ...z] of l) z.forEach((q, i) => u.push({ x: x + k * .33, z: q, y: ISTUIN, kulma: k * Math.PI / 2, pari: z.length < 2 ? null : u.length + (i ? -1 : 1), ikkuna: i === 0 })); return u; };
const PORRAS = (x, k) => [[x + k, .36, KATTOLATTIA], [x + k, 1.16, .34]];   // ylin porras ja astinlauta
const SISATILAT = [
  { ovet: [4.9, 0, -5.3], kaista: [.1, .3, .22], kynnys: (i, x) => PORRAS(x, 0), kaytava: .2, rajat: [-5.5, 4.4], lattia: () => KATTOLATTIA, sivut: [-.16, .5],
    istuimet: penkit([[-3.005, -1, -.768, -.358], [-2.97, 1, -.768, -.358], [-2.26, 1, -.768, -.358], [1.335, 1, -.813, -.403], [2.05, 1, -.813, -.403], [2.77, 1, -.813, -.403], [-1.54, 1, -.74], [-.825, 1, -.74], [-.105, 1, -.74], [.615, 1, -.74],
      [-4.43, 1, .738], [-3.735, 1, .738], [-3.04, 1, .738], [-2.345, 1, .738], [-.83, -1, .738], [.925, 1, .738], [1.615, 1, .738], [2.31, 1, .738], [4.3, -1, .738]]),
    seisonta: [[-.35, -.25], [.35, -.22], [-4.75, -.35], [-5.35, -.35]],
    odotus: [[[4.35, .2], [3.85, .2], [3.35, .2]], [[0, .12], [.5, .12], [-.5, .12], [1, .18], [-1, .18]], [[-5.3, .05], [-4.8, .08], [-4.3, .2], [-3.8, .2]]] },
  { ovet: [3.2, .37, -5.38], kaista: [.25, .28, .2], kynnys: (i, x) => i === 1 ? [[x, .92, ALALATTIA]] : PORRAS(x, 0), kaytava: .27, rajat: [-5.5, 5.4], sivut: [.02, .5],
    lattia: x => x > 2.12 || x < -2.34 ? KATTOLATTIA : x > 1.655 ? ALALATTIA + (x - 1.655) / .465 * .5 : x < -1.8 ? ALALATTIA + (-1.8 - x) / .54 * .5 : ALALATTIA,
    istuimet: penkit([[-1.865, -1, -.732, -.228], [-3.62, 1, -.732, -.228], [-4.34, 1, -.7, -.228], [1.7, 1, -.732, -.228], [3.47, 1, -.732, -.228], [4.27, 1, -.67, -.2], [-1.865, -1, .76], [-3.55, 1, .76], [-4.27, 1, .72], [1.7, 1, .755], [4.15, 1, .72]]),
    seisonta: [[1.25, -.45], [-.35, -.5], [-1, .5], [-5.2, -.3]],
    odotus: [[[3.2, .2], [2.7, .27], [3.7, .27], [4.2, .27]], [[.2, .35], [.75, .35], [.2, -.15], [.75, -.15], [-.35, .3], [1.25, .3]], [[-5.35, .05], [-4.85, .18], [-4.35, .27], [-3.85, .27]]] },
];

function pura(b) { // otsikko ja tavutasot: paikat 1/4000 m ja kuvan koordinaatit erotuksina, normaalit tavuina
  const v = new Uint8Array(b), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(v.subarray(4, 4 + n))), osat = { be44: {}, b4s: {} }; let k = 4 + n;
  const erot = (m, l, T, jako) => { const u = new T(m * l), t = m * l; for (let c = 0; c < l; c++) { let x = 0; for (let i = 0; i < m; i++) { const j = k + c * m + i, q = v[j] | v[j + t] << 8 | v[j + 2 * t] << 16; u[i * l + c] = (x += (q >>> 1) ^ -(q & 1)) / jako; } } k += 3 * t; return u; };
  for (const [vaunu, nimi, origo, m, i] of h.osat) {
    const g = new THREE.BufferGeometry(), p = erot(m, 3, Float32Array, 4000), N = new Int8Array(m * 4);
    for (let c = 0; c < 3; c++) for (let j = 0; j < m; j++) N[j * 4 + c] = v[k + c * m + j]; k += 3 * m;
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(erot(m, 2, Float32Array, 16384), 2)); g.setIndex(new THREE.BufferAttribute(erot(i, 1, Uint32Array, 1), 1));
    osat[vaunu][nimi] = { g, origo };
  }
  return { osat, ovet: h.ovet };
}

const YOSAVY = new THREE.Color('#ffe6c4');
export async function lataaRatikka(scene, renderer, { edistyy = () => {}, pieni = false } = {}) {
  let ladattu = 0; const lisaa = k => { ladattu += k; edistyy(Math.min(1, ladattu / TAVUT)); }, aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  async function kuva(nimi, vari) {
    const koko = pieni ? { resizeWidth: 1024, resizeHeight: 1024, resizeQuality: 'high' } : {}, suuri = /^(be44|b4s)_vari$/.test(nimi) ? (pieni ? { ...koko, resizeWidth: 2048, resizeHeight: 2048 } : {}) : nimi.includes('seats') ? {} : koko;
    const b = await createImageBitmap(new Blob([await hae(`${JUURI}${nimi}.webp`, lisaa)], { type: 'image/webp' }), { colorSpaceConversion: 'none', ...suuri }), t = new THREE.Texture(b);
    t.flipY = false; t.anisotropy = aniso; if (vari) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
  }
  const kaksi = n => Promise.all([kuva(n + '_vari', true), kuva(n + '_orm', false)]);
  const [malli, k0, s0, k1, s1, kangas] = await Promise.all([hae(JUURI + 'malli.gz', lisaa).then(pura), kaksi('be44'), kaksi('be44_sisa'), kaksi('b4s'), kaksi('b4s_sisa'), kuva('be44_seats_vari', true)]);
  kangas.wrapS = kangas.wrapT = THREE.RepeatWrapping;
  const ymparisto = heijastus(renderer), U = { uSisavalo: { value: new THREE.Color(0) }, uPaiva: { value: 1 }, uLahella: { value: 0 } }, ryhma = new THREE.Group(); ryhma.name = 'ratikka'; scene.add(ryhma);

  // kori saa valonsa pelin omista valoista ja ympäristökuvasta vain heijastukset; sisätilaan tulee vain osa auringosta, ja katon valot hehkuvat pinnoissa
  const valaistavat = [];
  function aine(laji, kuvat, lisa = {}) {
    const sisus = laji === 'sisus', lasi = laji === 'lasi', [map, orm] = kuvat ?? [], m = new THREE.MeshStandardMaterial({ envMap: ymparisto, roughness: 1, metalness: 1, ...(map ? { map } : {}), ...(orm ? { aoMap: orm, roughnessMap: orm, metalnessMap: orm } : {}), ...lisa });
    m.customProgramCacheKey = () => `cornichon_${laji}${orm ? 1 : 0}`;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSisavalo; uniform float uPaiva; uniform float uLahella;')
        .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace(/iblIrradiance \+= getIBLIrradiance\([^;]*;/, ''))
        .replace('#include <aomap_fragment>', lasi ? 'reflectedLight.indirectSpecular *= mix(uPaiva, uPaiva * .12, uLahella); reflectedLight.directSpecular *= 1. - .85 * uLahella;' : `
          float ao = ${orm ? 'texture2D(aoMap, vAoMapUv).r' : '.8'}, aos = sqrt(ao);
          ${sisus ? `reflectedLight.directDiffuse *= .22 * aos; reflectedLight.directSpecular *= .06; reflectedLight.indirectDiffuse *= .16 + .62 * aos; reflectedLight.indirectSpecular *= (.10 + .30 * aos) * uPaiva;
          totalEmissiveRadiance += diffuseColor.rgb * uSisavalo * (.25 + .75 * aos);` : `reflectedLight.directDiffuse *= .35 + .65 * smoothstep(0., .7, ao); reflectedLight.indirectDiffuse *= (.2 + .8 * ao) * (1. + .5 * uPaiva); reflectedLight.indirectSpecular *= ao * uPaiva;`}`);
      if (lasi) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'vec3 kk = reflectedLight.indirectSpecular + reflectedLight.directSpecular; diffuseColor.a = clamp(diffuseColor.a * mix(1., .35, uLahella) + clamp(max(kk.r, max(kk.g, kk.b)), 0., 1.), 0., .96);\n#include <opaque_fragment>');
    };
    if (!lasi) valaistavat.push([m, sisus ? '.1' : '1.']);
    return m;
  }
  const hehku = (vari, tumma) => new THREE.MeshStandardMaterial({ color: tumma, emissive: vari, emissiveIntensity: 0, roughness: .4 });
  const A = { kori: [aine('kori', k0), aine('kori', k1)], sisus: [aine('sisus', s0), aine('sisus', s1)], penkki: aine('sisus', [kangas], { metalness: 0, roughness: .9 }), lasi: aine('lasi', null, { color: '#0e1a1c', roughness: .04, metalness: 0, transparent: true, opacity: .2, envMapIntensity: 1.25, depthWrite: false }) };
  const sisavalo = hehku('#fff1d8', '#f3efe4'), kilpivalo = hehku('#fff6e0', '#f3efe2'), vilkut = hehku('#ff9a1e', '#8a4a10'), eteen = hehku('#fff3dc', '#e9e6de'), taakse = hehku('#ff0600', '#4a0c08'), jarru = hehku('#ff0800', '#4a0c08'), sammunut = hehku('#000000', '#4a0c08');

  const kyltit = [], lehdet = [];
  const vaunut = VAUNUT.map((T, nro) => {
    const O = malli.osat[T.nimi], v = { ...T, ryhma: new THREE.Group(), kaanto: new THREE.Group(), telit: [], pyorat: [] }, k = v.kaanto; v.ryhma.add(k); ryhma.add(v.ryhma);
    const aineet = { interior: A.sisus[nro], seats: A.penkki, interior_light: sisavalo, signs: kilpivalo, headlights: eteen, taillights: nro ? taakse : sammunut, brakelights: nro ? jarru : sammunut, blinkers_lft: vilkut, blinkers_rgt: vilkut };
    const verkko = n => { const lasi = /glass$/.test(n), m = new THREE.Mesh(O[n].g, lasi ? A.lasi : aineet[n] ?? A.kori[nro]); m.name = n; m.position.fromArray(O[n].origo); m.castShadow = !lasi && !['interior', 'seats', 'interior_light'].includes(n); m.receiveShadow = !lasi; if (lasi) m.renderOrder = 3; return m; };
    const teleissa = new Set(['b1', 'b2', 'w1', 'w2', 'w3', 'w4']);
    T.telit.forEach((x, i) => { const t = new THREE.Group(); t.position.x = x; for (const n of [`b${i + 1}`, `w${2 * i + 1}`, `w${2 * i + 2}`]) { const m = verkko(n); m.position.x -= x; t.add(m); if (n[0] === 'w') v.pyorat.push(m); } k.add(t); v.telit.push(t); });
    for (const n in O) { if (teleissa.has(n)) continue; const m = verkko(n); k.add(m); if (n === 'kytkin') v.kytkin = m; const o = malli.ovet[T.nimi].osat[n]; if (o) lehdet.push({ m, k: o[2] }); if (/^p\d$/.test(n)) (v.virroitin ??= {})[n] = m; }
    for (const [laji, p, u, w, [lev, kor]] of malli.ovet[T.nimi].kyltit) { // linjanumero ja määränpää piirretään kilven pintaan
      const led = laji !== 'line' && laji !== 'destination', H = 96, W = Math.round(H * lev / kor), X = new THREE.Vector3(...u), Y = new THREE.Vector3(...w), Z = X.clone().cross(Y), c = document.createElement('canvas'); c.width = W; c.height = H;
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(lev, kor), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); m.position.set(...p).addScaledVector(X, lev / 2).addScaledVector(Y, kor / 2).addScaledVector(Z, .003); m.renderOrder = 2; k.add(m);
      kyltit.push({ numero: laji.startsWith('line'), kirjoita(x) { const g = c.getContext('2d'); let f = laji.startsWith('line') ? 104 : 88; g.clearRect(0, 0, W, H); g.fillStyle = led ? '#d6e632' : '#101417'; g.textAlign = 'center'; g.textBaseline = 'middle'; do g.font = `700 ${f}px Archivo, Arial`; while (g.measureText(x).width > W * .96 && (f -= 4) > 20); g.fillText(x, W / 2, H * .54); t.needsUpdate = true; } });
    }
    return v;
  }), [etu, taka] = vaunut;

  // sisätilan näytöt: linja, määränpää, seuraava pysäkki ja kaksi sitä seuraavaa. Sama kuva kaikissa; [vaunu, x, y, z, suunta, leveys, korkeus]
  const ruutu = document.createElement('canvas'), rk = ruutu.getContext('2d'), ruutukuva = new THREE.CanvasTexture(ruutu), ruutuaine = new THREE.MeshBasicMaterial({ map: ruutukuva }); ruutu.width = 512; ruutu.height = 304; ruutukuva.colorSpace = THREE.SRGBColorSpace; ruutukuva.anisotropy = aniso;
  for (const [v, x, y, z, s, l, h] of [[etu, 4.926, 2.856, -.1, -1, .45, .268], [taka, -.586, 2.737, .22, 1, .436, .25]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), ruutuaine); m.position.set(x, y, z); m.rotation.y = s * Math.PI / 2; v.kaanto.add(m); }
  let ruudussa = '';
  function piirraRuutu(linja, maaranpaa, pysakit, tila) {
    const q = [linja, maaranpaa, tila, kieli(), ...pysakit.slice(0, 3)].join('|'); if (q === ruudussa) return; ruudussa = q;
    const g = rk, kirjoita = (x, sx, y, koko, paino, vari, W) => { g.fillStyle = vari; do g.font = `${paino} ${koko}px Archivo, Arial`; while (g.measureText(x).width > W && (koko -= 2) > 14); g.fillText(x, sx, y); };
    g.fillStyle = '#f2f4ee'; g.fillRect(0, 0, 512, 304); g.fillStyle = '#1c7a55'; g.fillRect(0, 0, 512, 62); g.textBaseline = 'middle'; g.textAlign = 'left';
    kirjoita(linja, 22, 33, 44, 700, '#fff', 60); kirjoita(maaranpaa, 92, 33, 36, 650, '#fff', 400);
    kirjoita(T(tila === 'paate' ? 'Päätepysäkki · Ändhållplats' : tila === 'pysakilla' ? 'Pysäkki · Hållplats' : 'Seuraava pysäkki · Nästa hållplats'), 22, 90, 24, 500, '#4a5550', 470); kirjoita(pysakit[0] ?? maaranpaa, 22, 139, 56, 750, '#14201b', 470);
    pysakit.slice(1, 3).forEach((p, i) => { g.fillStyle = '#1c7a55'; g.beginPath(); g.arc(34, 206 + i * 52, 8, 0, 7); g.fill(); kirjoita(p, 60, 207 + i * 52, 32, 550, '#2b3833', 430); });
    ruutukuva.needsUpdate = true;
  }

  // virroitin: kaksi vartta, polvi niiden leikkauksessa edessä, kelkka vaakasuorassa langan alla
  const V = etu.virroitin, P0 = [3.43, 3.52], K0 = [4.71, 4.75], H0 = [3.12, 5.82], LANKA0 = 5.95, L1 = Math.hypot(K0[0] - P0[0], K0[1] - P0[1]), L2 = Math.hypot(H0[0] - K0[0], H0[1] - K0[1]), kulma = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  function virroitin(lanka) {
    const H = [H0[0], Math.max(4.15, lanka - (LANKA0 - H0[1]))], dx = H[0] - P0[0], dy = H[1] - P0[1], D = Math.min(Math.hypot(dx, dy), L1 + L2 - .001), a = (L1 ** 2 - L2 ** 2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, L1 ** 2 - a * a)), K = [P0[0] + a * dx / D + h * dy / D, P0[1] + a * dy / D - h * dx / D];
    V.p1.rotation.z = kulma(P0, K) - kulma(P0, K0); V.p2.position.set(K[0], K[1], 0); V.p2.rotation.z = kulma(K, H) - kulma(K0, H0); V.p3.position.set(H[0], H[1], 0);
  }

  const Y = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), c = new THREE.Vector3(), e = new THREE.Vector3(), z = new THREE.Vector3(), y = new THREE.Vector3(), b0 = new THREE.Vector3(), b1 = new THREE.Vector3(), m4 = new THREE.Matrix4(), q1 = new THREE.Quaternion();
  // Kytkimet ovat aina kiinni toisissaan: kaarteessa vaunujen päät kääntyvät ulos, joten perävaunu kulkee hiukan lähempänä kuin suoralla
  const TAPPI = [etu.kytkin.position.x, taka.kytkin.position.x], VALI = etu.keski + TAPPI[0] - taka.keski - TAPPI[1], ta = new THREE.Vector3(), tb = new THREE.Vector3(); let lisa = 0;
  function sijoita(kohta, s, suunta = 1, sivu = 0, matka = s * suunta) {
    for (const v of vaunut) {
      let t0, t1;
      for (let k = 0; k < 4; k++) {
        [t0, t1] = VAUNUT[vaunut.indexOf(v)].telit.map(q => s + suunta * (v.keski + q + (v === taka ? lisa : 0))); a.fromArray(kohta(t0, sivu)); c.fromArray(kohta(t1, sivu)); e.copy(a).sub(c).normalize(); if (v === etu) break;
        const ero = tb.copy(a).add(c).multiplyScalar(.5).addScaledVector(e, TAPPI[1]).distanceTo(ta) - VALI; if (Math.abs(ero) < .002 || Math.abs(ero) > 2) break; lisa += ero;
      }
      z.copy(e).cross(Y).normalize(); y.copy(z).cross(e); if (v === etu) ta.copy(a).add(c).multiplyScalar(.5).addScaledVector(e, TAPPI[0]);
      v.ryhma.position.copy(a).add(c).multiplyScalar(.5); v.ryhma.quaternion.setFromRotationMatrix(m4.makeBasis(e, y, z)); v.ryhma.updateMatrixWorld(true); q1.copy(v.ryhma.quaternion).invert();
      [t0, t1].forEach((q, i) => { // teli seuraa kiskoa: kääntyy ja nyökkää korin alla
        e.fromArray(kohta(q + suunta * .88, sivu)).sub(b1.fromArray(kohta(q - suunta * .88, sivu))).applyQuaternion(q1).normalize(); const T = v.telit[i];
        T.rotation.set(0, Math.atan2(-e.z, e.x), Math.asin(e.y), 'YZX'); T.position.copy(v.kaanto.worldToLocal(b0.fromArray(kohta(q, sivu))));
      });
      for (const w of v.pyorat) w.rotation.z = -matka / v.pyora; v.ryhma.updateMatrixWorld(true);
    }
    for (const [v, toinen, x, m] of [[etu, taka, TAPPI[1], -1], [taka, etu, TAPPI[0], 1]]) { // kytkin osoittaa toisen vaunun tappiin
      const q = v.kaanto.worldToLocal(toinen.kaanto.localToWorld(ta.set(x, .46, 0))).sub(tb.set(v.kytkin.position.x, .46, 0)).multiplyScalar(m); v.kytkin.rotation.set(0, Math.atan2(-q.z, q.x), 0); v.kytkin.updateMatrixWorld(true);
    }
  }
  let auki = -1; const QA = new THREE.Quaternion(), QB = new THREE.Quaternion();
  function ovet(puoli, k) { // vain oikealla (puoli 1) on ovia; asennot kiinni -> auki ovat mallissa
    if (puoli !== 1 || auki === k) return; auki = k;
    for (const { m, k: l } of lehdet) { const q = k * (l.length - 1), i = Math.min(l.length - 2, Math.floor(q)), A = l[i], B = l[i + 1], t = q - i; m.position.set(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); m.quaternion.copy(QA.set(A[3], A[4], A[5], A[6]).slerp(QB.set(B[3], B[4], B[5], B[6]), t)); }
  }
  function valot({ yo = 0, jarru: j = false, sisa = true, vilkku = false, ohjaamossa = 0 } = {}) {
    ruutuaine.color.setScalar(1 - .5 * yo); eteen.emissiveIntensity = yo > .3 ? 6 : 1.6; taakse.emissiveIntensity = yo > .3 ? 2.2 : 1.1; jarru.emissiveIntensity = j ? 2.4 : 0; vilkut.emissiveIntensity = vilkku ? 2.5 : 0; kilpivalo.emissiveIntensity = sisa ? (yo > .3 ? 1.5 : .55) : 0; sisavalo.emissiveIntensity = sisa ? (yo > .3 ? 1.5 : 1.15) : 0;
    U.uSisavalo.value.set('#fff6ea').lerp(YOSAVY, yo).multiplyScalar(sisa ? .34 - (.02 + .27 * ohjaamossa) * yo : 0); U.uPaiva.value = 1 - .92 * yo;
  }
  const KAMERAT = { ohjaamo: { v: etu, p: [5.66, 2.08, -.02], k: [15.6, -.1, -.02], fov: 64 }, matkustamo: { v: etu, p: [-4.1, 2.3, .16], k: [2.5, 1.95, 0], fov: 62 }, perala: { v: taka, p: [-4.6, 2.2, .2], k: [1.2, 1.7, .1], fov: 62 } }, kp = new THREE.Vector3(), kk = new THREE.Vector3();
  function kamera(nimi, kam) { const K = KAMERAT[nimi]; U.uLahella.value = K ? 1 : 0; if (!K) return false; kam.position.copy(K.v.kaanto.localToWorld(kp.fromArray(K.p))); kam.up.set(0, 1, 0); kam.lookAt(K.v.kaanto.localToWorld(kk.fromArray(K.k))); if (kam.fov !== K.fov) { kam.fov = K.fov; kam.updateProjectionMatrix(); } return true; }
  let maali = null;
  function naytto({ linja = '1', maaranpaa = '', pysakit = [], tila = 'ajossa' } = {}) { piirraRuutu(linja, maaranpaa, pysakit, tila); const q = `${linja} ${maaranpaa}`; if (q === maali) return; maali = q; for (const k of kyltit) k.kirjoita(k.numero ? linja : maaranpaa); }
  virroitin(5.65); valot(); ovet(1, 0); document.fonts?.ready.then(() => { const [l, ...m] = (maali ?? '1').split(' '); maali = null; ruudussa = ''; naytto({ linja: l, maaranpaa: m.join(' ') }); });
  return {
    ryhma, sijoita, vara: () => Math.max(...vaunut.flatMap(v => v.telit.map(t => Math.abs(t.position.z)))), ovet, valot, virroitin, kamera, naytto, reitti() {}, valaistavat, osat: { etu, taka }, nayta(x) { ryhma.visible = x; },
    mitat: { pituus: 27.74, leveys: 2.2, telit: [10.08, 3.68, -3.79, -10.19], lattia: KATTOLATTIA, virroitinalas: 4.28, leikkaus: [['etu', 5.8], ['etu', -6.9], ['taka', -5.8]] }, yksisuuntainen: true,
    // matkustajille: vaunujen paikat ratikan keskeltä, ovet, istuimet ja käytävä
    sisus: { vaunut: VAUNUT.map((T, i) => ({ osa: T.osa, suunta: 1, keski: T.keski, ...SISATILAT[i] })), kuski: { v: 0, x: 5.62, y: 1.29, z: -.02 } },
  };
}
