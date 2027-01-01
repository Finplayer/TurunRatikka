// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Talojen julkisivut: yhdeksän talotyyppiä, joista jokaisella on oma maantasokerros ja kaksi erilaista ylempää ruutua.
import * as THREE from 'three';
import { arpa, leikkaus, LEIKKAUS_GLSL, PINTA, PINTA_GLSL } from './aineet.js';
import { valaise } from './valot.js';

const K = 256, RUUTUJA = 5;   // ruudut: 0 maantaso, 1 maantason ovi tai portti, 2 ja 3 ylemmät kerrokset, 4 ulkonevan parvekkeen takaseinä

// Yksi ruutu = yksi ikkunaväli kertaa yksi kerros. Värikuvan alfa kertoo, kuinka paljon seinän väri näkyy, lasikuva missä on lasia.
function piirturi() {
  const uusi = () => { const c = document.createElement('canvas'); c.width = c.height = K; return c.getContext('2d', { willReadFrequently: true }); };
  const v = uusi(), s = uusi(), l = uusi();   // väri, seinän osuus, lasi
  const suorakaide = (x, y, w, h, vari, seina = 0, lasi = 0) => {
    v.fillStyle = vari; v.fillRect(x, y, w, h);
    s.fillStyle = `rgb(${seina * 255},0,0)`; s.fillRect(x, y, w, h);
    l.fillStyle = `rgb(${lasi * 255},0,0)`; l.fillRect(x, y, w, h);
  };
  const seina = (x, y, w, h, kirkkaus) => { const k = Math.round(Math.min(1.25, kirkkaus) * 200); suorakaide(x, y, w, h, `rgb(${k},${k},${k})`, 1); };
  // ikkuna karmeineen: jako pysty- ja vaakapuitteisiin
  function ikkuna(x, y, w, h, { karmi = '#e9e6de', paksu = 6, pysty = [], vaaka = [], pelti = true, syva = 5 } = {}) {
    seina(x - 3, y - 3, w + 6, h + 6, .72);
    suorakaide(x, y, w, h, karmi);
    const sarakkeet = [0, ...pysty, 1], rivit = [0, ...vaaka, 1];
    for (let i = 1; i < sarakkeet.length; i++) for (let j = 1; j < rivit.length; j++) {
      const a = x + sarakkeet[i - 1] * w + paksu * (i === 1 ? 1 : .5), b = x + sarakkeet[i] * w - paksu * (i === sarakkeet.length - 1 ? 1 : .5);
      const c = y + rivit[j - 1] * h + paksu * (j === 1 ? 1 : .5), d = y + rivit[j] * h - paksu * (j === rivit.length - 1 ? 1 : .5);
      suorakaide(a, c, b - a, d - c, '#6d7f8a', 0, 1);
      v.fillStyle = 'rgba(12,16,20,.55)'; v.fillRect(a, c, b - a, syva);
    }
    if (pelti) suorakaide(x - 5, y + h, w + 10, 5, '#a9aaa6');
  }
  const alusta = () => { seina(0, 0, K, K, 1); };
  const lue = (kuva, tieto, o) => {
    const a = v.getImageData(0, 0, K, K).data, b = s.getImageData(0, 0, K, K).data, c = l.getImageData(0, 0, K, K).data;
    for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) {
      const p = (j * K + i) * 4, q = o + ((K - 1 - j) * K + i) * 4;
      kuva[q] = a[p]; kuva[q + 1] = a[p + 1]; kuva[q + 2] = a[p + 2]; kuva[q + 3] = b[p]; tieto[q] = c[p]; tieto[q + 3] = 255;
    }
  };
  return { suorakaide, seina, ikkuna, alusta, lue, v };
}

function ovi(t, vari, leveys = 78) {
  const x = (K - leveys) / 2;
  t.seina(x - 5, 65, leveys + 10, 180, .65);
  t.suorakaide(x, 69, leveys, 175, '#ddd7cb');
  t.suorakaide(x+5, 74, leveys-10, 168, vari);
  t.suorakaide(x+12, 86, Math.min(42, leveys-24), 64, '#4d5b62', 0, 1);
  t.suorakaide(x+leveys-17, 158, 9, 4, '#afada2');
  t.suorakaide(x-5, 242, leveys+10, 6, '#a39f95');
}

function julkisivu(asetus) {
  const { tavallinen, pieni, levea, vari, karmi, pysty = [.5], vaaka = [] } = asetus;
  const piirra = ([w,h], jako=pysty) => t => t.ikkuna((K-w)/2, 123-h/2, w, h, { karmi, pysty:jako, vaaka });
  return [piirra(tavallinen), t => ovi(t, vari), piirra(pieni, []), piirra(levea, [.31,.68]), () => {}];
}

const TYYPIT = {
  kivi: [ // rapattu keskustatalo, liikkeet maantasossa
    t => { t.seina(0, 0, K, 16, 1.12); t.seina(0, 16, K, 5, .7); for (let y = 60; y < 230; y += 34) t.seina(0, y, K, 3, .82); t.ikkuna(30, 52, 196, 168, { karmi: '#3b3631', paksu: 7, pysty: [.5], vaaka: [.24], pelti: false, syva: 12 }); t.suorakaide(0, 232, K, 24, '#7f7a74'); },
    t => { t.seina(0, 0, K, 16, 1.12); t.seina(0, 16, K, 5, .7); for (let y = 60; y < 230; y += 34) t.seina(0, y, K, 3, .82); t.suorakaide(0, 232, K, 24, '#7f7a74'); t.ikkuna(66, 50, 124, 206, { karmi: '#4a3526', paksu: 12, pysty: [.5], vaaka: [.22, .7], pelti: false, syva: 12 }); },
    t => { t.seina(0, 0, K, 9, 1.14); t.seina(0, 9, K, 4, .74); t.seina(66, 46, 124, 172, 1.13); t.ikkuna(78, 58, 100, 146, { pysty: [.5], vaaka: [.3] }); t.seina(60, 40, 136, 9, 1.18); t.seina(60, 49, 136, 3, .7); },
    t => { t.seina(0, 0, K, 9, 1.14); t.seina(0, 9, K, 4, .74); t.ikkuna(50, 60, 66, 142, { vaaka: [.3] }); t.ikkuna(140, 60, 66, 142, { vaaka: [.3] }); },
  ],
  elementti: [ // betonielementit, saumat näkyvissä, joka toisessa välissä parveke
    t => { t.seina(0, 0, K, 5, .68); t.seina(0, 0, 4, K, .72); t.ikkuna(28, 96, 88, 46, { pysty: [.5] }); t.ikkuna(148, 96, 76, 46, { pysty: [.5] }); t.suorakaide(0, 226, K, 30, '#8b8780'); },
    t => { t.seina(0, 0, K, 5, .68); t.seina(0, 0, 4, K, .72); t.suorakaide(0, 226, K, 30, '#8b8780'); t.suorakaide(54, 40, 150, 14, '#6d6f70'); t.ikkuna(66, 60, 124, 196, { karmi: '#4d5558', paksu: 9, pysty: [.42], vaaka: [.72], pelti: false }); },
    t => { t.seina(0, 0, K, 4, .7); t.seina(0, 0, 4, K, .74); t.ikkuna(54, 66, 148, 112, { pysty: [.33], paksu: 7 }); },
    t => { t.seina(0, 0, K, 4, .7); t.seina(0, 0, 4, K, .74); t.suorakaide(18, 26, 220, 130, '#4d4c4a'); t.ikkuna(40, 48, 70, 108, { pelti: false }); t.ikkuna(122, 48, 96, 108, { pysty: [.5], pelti: false }); t.v.fillStyle = 'rgba(0,0,0,.35)'; t.v.fillRect(18, 26, 220, 34); t.seina(10, 154, 236, 84, 1.12); t.seina(10, 150, 236, 6, .8); t.seina(10, 238, 236, 7, .6); },
    t => { t.seina(0, 0, K, 4, .7); t.seina(0, 0, 4, K, .74); t.ikkuna(34, 40, 62, 212, { vaaka: [.62], pelti: false }); t.ikkuna(110, 40, 112, 128, { pysty: [.5] }); },
  ],
  uusi: [ // 2000-luvun kerrostalo: korkeat ikkunat ja lasiparvekkeet
    t => { t.ikkuna(24, 44, 208, 180, { karmi: '#3d4144', pysty: [.34, .67], vaaka: [.2], pelti: false }); t.suorakaide(0, 236, K, 20, '#6b6a67'); },
    t => { t.suorakaide(0, 236, K, 20, '#6b6a67'); t.suorakaide(70, 40, 120, 216, '#5a5f61'); t.ikkuna(80, 52, 100, 204, { karmi: '#33373a', paksu: 8, pysty: [.5], vaaka: [.76], pelti: false }); },
    t => { t.seina(0, 0, K, 3, .8); t.ikkuna(70, 46, 116, 160, { karmi: '#4a4e51', pysty: [.36], vaaka: [.74] }); },
    t => { t.seina(0, 0, K, 3, .8); t.suorakaide(14, 14, 228, 224, '#5d6062'); t.suorakaide(20, 20, 216, 132, '#5e6f7a', 0, .8); for (let x = 20; x < 240; x += 54) t.suorakaide(x, 20, 3, 132, '#c9cccc'); t.suorakaide(20, 156, 216, 64, '#8b989c', 0, .55); t.suorakaide(14, 150, 228, 6, '#d9dbd8'); t.suorakaide(14, 222, 228, 16, '#c9c6bf'); },
    t => { t.seina(0, 0, K, 3, .8); t.ikkuna(26, 34, 204, 218, { karmi: '#4a4e51', paksu: 7, pysty: [.34, .67], pelti: false }); },
  ],
  toimisto: [ // nauhaikkunat ja lasinen maantaso
    t => { t.suorakaide(0, 26, K, 6, '#55595b'); t.ikkuna(0, 32, K, 196, { karmi: '#4b5154', paksu: 5, pysty: [.5], vaaka: [.24], pelti: false }); t.suorakaide(0, 230, K, 26, '#77746f'); },
    t => { t.suorakaide(0, 26, K, 6, '#55595b'); t.suorakaide(0, 230, K, 26, '#77746f'); t.ikkuna(0, 32, K, 224, { karmi: '#383d40', paksu: 8, pysty: [.25, .5, .75], vaaka: [.24], pelti: false }); },
    t => { t.ikkuna(0, 66, K, 120, { karmi: '#d9dad6', paksu: 5, pysty: [.5] }); t.seina(0, 0, K, 4, .8); },
    t => { t.ikkuna(26, 58, 204, 136, { karmi: '#e4e3dd', pysty: [.5], vaaka: [.28] }); t.seina(0, 0, K, 4, .8); },
  ],
  puu: [ // vuorilaudoitettu puutalo
    t => { t.ikkuna(72, 56, 112, 140, { karmi: '#f0ede4', paksu: 8, pysty: [.5], vaaka: [.34, .67] }); t.suorakaide(0, 234, K, 22, '#8d8983'); t.seina(0, 224, K, 10, 1.14); },
    t => { t.suorakaide(0, 234, K, 22, '#8d8983'); t.suorakaide(70, 42, 112, 200, '#f0ede4'); t.suorakaide(80, 84, 92, 154, '#5b4a38'); t.suorakaide(88, 94, 34, 62, '#4c3d2e'); t.suorakaide(130, 94, 34, 62, '#4c3d2e'); t.suorakaide(80, 52, 92, 26, '#5b6b74', 0, 1); },
    t => { t.ikkuna(76, 54, 104, 134, { karmi: '#f0ede4', paksu: 8, pysty: [.5], vaaka: [.34, .67] }); t.seina(0, 0, K, 8, 1.14); },
    t => { t.ikkuna(76, 54, 104, 134, { karmi: '#f0ede4', paksu: 8, pysty: [.5], vaaka: [.34, .67] }); t.seina(0, 0, K, 8, 1.14); },
  ],
  pientalo: [
    t => { t.ikkuna(60, 74, 140, 98, { karmi: '#ece8de', paksu: 7, pysty: [.38] }); t.suorakaide(0, 238, K, 18, '#8d8983'); },
    t => { t.suorakaide(0, 238, K, 18, '#8d8983'); t.suorakaide(88, 58, 82, 184, '#ece8de'); t.suorakaide(95, 65, 68, 175, '#6b5a45'); t.suorakaide(104, 76, 20, 70, '#5b6b74', 0, 1); },
    t => { t.ikkuna(66, 66, 124, 100, { karmi: '#ece8de', paksu: 7, pysty: [.5] }); },
    t => { t.ikkuna(92, 66, 72, 100, { karmi: '#ece8de', paksu: 7 }); },
  ],
  halli: [
    t => { t.suorakaide(0, 236, K, 20, '#807d78'); },
    t => { t.suorakaide(0, 236, K, 20, '#807d78'); t.suorakaide(48, 62, 160, 180, '#6f7678'); for (let y = 68; y < 240; y += 22) t.suorakaide(52, y, 152, 19, '#9aa2a3'); },
    t => { t.ikkuna(20, 70, 216, 56, { karmi: '#5b6163', pysty: [.25, .5, .75] }); },
    t => { t.ikkuna(20, 70, 216, 56, { karmi: '#5b6163', pysty: [.25, .5, .75] }); },
  ],
  tiili: [ // kirkot: korkea suippokaari-ikkuna koko seinän korkeudelta
    ...Array(4).fill(t => {
      const { v } = t, kaari = (x, y, w, h) => { v.beginPath(); v.moveTo(x, y + h); v.lineTo(x, y + w * .8); v.quadraticCurveTo(x + w * .06, y + w * .18, x + w / 2, y); v.quadraticCurveTo(x + w * .94, y + w * .18, x + w, y + w * .8); v.lineTo(x + w, y + h); v.closePath(); };
      t.kaari(kaari, 92, 70, 72, 134);
    }),
  ],
  linna: [
    t => {}, t => {},
    t => { t.ikkuna(112, 92, 34, 66, { karmi: '#d8d2c4', paksu: 5, pysty: [.5], vaaka: [.4], syva: 12 }); },
    t => { t.ikkuna(112, 92, 34, 66, { karmi: '#d8d2c4', paksu: 5, pysty: [.5], vaaka: [.4], syva: 12 }); },
  ],
  rintamamiestalo: julkisivu({ tavallinen:[104,126], pieni:[66,90], levea:[148,130], vari:'#69523f', karmi:'#efeee5', vaaka:[.35] }),
  matala: julkisivu({ tavallinen:[132,89], pieni:[78,70], levea:[190,104], vari:'#5b4641', karmi:'#e1d9cc', pysty:[.28] }),
  omakotitalo: julkisivu({ tavallinen:[124,110], pieni:[76,85], levea:[171,122], vari:'#686f6f', karmi:'#f1eee8' }),
  rivitalo: julkisivu({ tavallinen:[138,110], pieni:[82,79], levea:[172,120], vari:'#695d50', karmi:'#eae4d7' }),
  talli: [() => {}, t => {
    t.suorakaide(35, 44, 186, 208, '#bdb8ac');
    t.suorakaide(40, 48, 176, 201, '#656665');
    for (let y=52; y<246; y+=23) t.suorakaide(42,y,172,3,'#828380');
    t.suorakaide(121,185,14,4,'#aaa9a1');
  }, t => t.ikkuna(94, 77, 68, 63, { karmi: '#ccc5b4', pysty: [.5] }),
  t => ovi(t, '#62605a', 76), () => {}],
  liike: [
    t => t.ikkuna(12,65,232,146,{ karmi:'#59636a',paksu:6,pysty:[.33,.67],vaaka:[.25] }),
    t => ovi(t, '#515855', 101),
    t => t.ikkuna(77,68,102,100,{ karmi:'#565e60',pysty:[.5] }),
    t => t.ikkuna(8,51,240,168,{ karmi:'#59636a',paksu:6,pysty:[.33,.67],vaaka:[.25] }),
    () => {},
  ],
};
export const TALOTYYPIT = Object.keys(TYYPIT);

function teeKuvat() {
  const n = TALOTYYPIT.length * RUUTUJA, kuva = new Uint8Array(K * K * 4 * n), tieto = new Uint8Array(K * K * 4 * n), t = piirturi();
  // suippokaari piirretään kaikkiin kolmeen kuvaan samalla muodolla
  t.kaari = (muoto, x, y, w, h) => {
    t.seina(x - 10, y + h, w + 20, 8, 1.1);
    const kehys = document.createElement('canvas'); kehys.width = kehys.height = K;
    t.tayta(ctx => muoto(x - 9, y - 14, w + 18, h + 14), [226, 218, 204], .9, 0);
    t.tayta(ctx => muoto(x, y, w, h), [58, 56, 54], 0, 0);
    for (let i = 0; i < 3; i++) t.tayta(ctx => muoto(x + 4 + i * (w - 4) / 3, y + (i === 1 ? 10 : 30), (w - 16) / 3, h - (i === 1 ? 14 : 34)), [92, 104, 112], 0, 1);
  };
  t.tayta = (polku, [r, g, b], seina, lasi) => {
    polku(); t.v.fillStyle = `rgb(${r},${g},${b})`; t.v.fill();
    // sama alue seinä- ja lasikuvaan: luetaan rajaus värikuvan polusta
    t.lisat.push({ polku, seina, lasi });
  };
  TALOTYYPIT.forEach((nimi, i) => TYYPIT[nimi].forEach((piirra, j) => {
    t.lisat = [];
    t.alusta(); piirra(t);
    t.lue(kuva, tieto, (i * RUUTUJA + j) * K * K * 4);
    if (t.lisat.length) { // kaarevat alueet pikseli kerrallaan
      const o = (i * RUUTUJA + j) * K * K * 4;
      for (const { polku, seina, lasi } of t.lisat) {
        polku();
        for (let y = 0; y < K; y++) for (let x = 0; x < K; x++) if (t.v.isPointInPath(x + .5, y + .5)) { const q = o + ((K - 1 - y) * K + x) * 4; kuva[q + 3] = seina * 255; tieto[q] = lasi * 255; }
      }
    }
  }));
  const taulukko = (data, vari) => {
    const x = new THREE.DataArrayTexture(data, K, K, n);
    if (vari) x.colorSpace = THREE.NoColorSpace;
    x.wrapS = x.wrapT = THREE.ClampToEdgeWrapping; x.minFilter = THREE.LinearMipmapLinearFilter; x.magFilter = THREE.LinearFilter; x.generateMipmaps = true; x.anisotropy = 8; x.needsUpdate = true;
    return x;
  };
  return [taulukko(kuva, true), taulukko(tieto, false)];
}

export function taloaine(pinnat) {
  const [kuva, tieto] = teeKuvat(), m = new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: .9 });
  const nro = n => TALOTYYPIT.indexOf(n);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uPinnat: { value: pinnat }, uKuva: { value: kuva }, uTieto: { value: tieto }, uLeikkaus: leikkaus });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tieto; attribute vec4 vari; attribute vec2 ruutu; flat varying ivec4 vT; flat varying int vM; varying vec3 vS, vP; varying vec2 vR; varying vec3 vN0; varying vec3 vMaa;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vT = ivec4(tieto + .5); vS = vari.rgb; vM = int(vari.a * 255. + .5); vR = ruutu; vP = position; vN0 = normal; vMaa = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      flat varying ivec4 vT; flat varying int vM; varying vec3 vS, vP; varying vec2 vR; varying vec3 vN0; uniform mediump sampler2DArray uKuva, uTieto; ${PINTA_GLSL} ${LEIKKAUS_GLSL}
      vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
      // levyjen sauma: 1 saumassa, häipyy kaukana
      float sauma(vec2 m, vec2 koko, float leveys) { vec2 d = (.5 - abs(fract(m / koko) - .5)) * koko, w = fwidth(m); vec2 s = (1. - smoothstep(vec2(leveys), leveys + w, d)) * smoothstep(vec2(.3), vec2(.04), w); return max(s.x, s.y); }`)
      .replace('#include <color_fragment>', `
        leikkaa();
        vec3 seina = lin(vS); float lasi = 0., karheus = .92, kork = 0.; int tyyppi = vT.x; float siemen = float(vT.z);
        vec2 mitta = vec2(dot(vP.xz, normalize(vec2(-vN0.z, vN0.x) + 1e-5)), vP.y);
        if (vT.w == 0 || vT.w >= 3) {   // 3 pelkkä pinta, 4 seinä, jossa parvekkeet ovat omia osiaan
          int laji = (tyyppi == ${nro('puu')} || tyyppi == ${nro('rintamamiestalo')}) ? ${PINTA.lauta} : (tyyppi == ${nro('halli')} || tyyppi == ${nro('talli')}) ? ${PINTA.pelti} : tyyppi == ${nro('tiili')} ? ${PINTA.tiili} : tyyppi == ${nro('linna')} ? ${PINTA.kivimuuri} : (vS.r > vS.b * 1.38 && tyyppi != ${nro('kivi')} && vM == 255) ? ${PINTA.tiili} : ${PINTA.rappaus};
          // rekisterin tai kartan materiaali (koe/talovarit.py): 1 tiili, 2 betoni tai rappaus, 3 metallilevy, 4 puu, 5 kivi, 6 lasi, 255 ei tietoa
          if (vM < 7 && tyyppi != ${nro('tiili')} && tyyppi != ${nro('linna')}) laji = vM == 1 ? ${PINTA.tiili} : vM == 4 ? ${PINTA.lauta} : vM == 3 && (tyyppi == ${nro('halli')} || tyyppi == ${nro('talli')}) ? ${PINTA.pelti} : ${PINTA.rappaus};
          vec4 d = pinta(mitta, vT.w == 3 ? ${PINTA.rappaus} : laji); seina *= d.rgb; kork = d.a * (laji == ${PINTA.kivimuuri} ? .05 : laji == ${PINTA.tiili} ? .008 : laji == ${PINTA.lauta} ? .015 : .002);
          if (laji == ${PINTA.tiili} || vM < 7) seina = mix(vec3(dot(seina, vec3(.34))), seina, vM < 7 ? .66 : .72);   // sävynsäätö kirkastaa värejä, joten maalit haaleammiksi
          seina *= .93 + .14 * kohina(mitta * .11 + siemen);
          if (vM == 3) { karheus = .5; if (laji != ${PINTA.pelti}) { float u = sauma(mitta, vec2(2.4, .6), .008); seina *= (.95 + .1 * hajo(floor(mitta / vec2(2.4, .6)))) * (1. - .45 * u); } }
          if (vM == 5) { float u = sauma(mitta, vec2(.9, .6), .005); seina *= (.9 + .2 * hajo(floor(mitta / vec2(.9, .6)))) * (1. - .4 * u); karheus = .7; }
          if (vM == 6 && vT.w == 0) { float u = sauma(mitta, vec2(1.5, 1.7), .02); seina = mix(seina * .22, vec3(.09), u); karheus = mix(.08, .5, u); }
          vec3 c = seina;
          if ((vT.w == 0 || vT.w >= 4) && vR.y >= 0. && vR.y < float(vT.y)) {
            vec2 r = floor(vR), q = fract(vR); float h = hajo(vec2(r.x + siemen * 3.7, siemen)), w = hajo(r + siemen * 1.31);
            int k = r.y < .5 ? (h > .82 ? 1 : 0) : vT.w == 4 ? ((int(r.x) + vT.z) % 3 == 1 ? 4 : 2) : (h > .55 ? 3 : 2);   // sama sääntö: koe/julkisivuosat.py
            if (vT.w >= 5) {   // sisäänkäynnin ruutu annetaan mallista, valinta ei arvo useita ovia
              bool maantaso = r.y < .5;
              bool ovi = maantaso && vT.w >= 7 && int(r.x) == vT.w - 7;
              k = ovi ? 1 : vT.w == 5 || !maantaso ? 2 : (h < .38 ? 3 : 0);
              if (vT.w >= 251) k = maantaso && r.x == 0. ? vT.w - 249 : 0; // tallin luukku tai käyntiovi
            }
            vec2 gx = dFdx(vR), gy = dFdy(vR); vec3 u = vec3(q, float(tyyppi * ${RUUTUJA} + k));
            vec4 f = textureGrad(uKuva, u, gx, gy); lasi = textureGrad(uTieto, u, gx, gy).r;
            c = mix(lin(f.rgb), seina * f.rgb * 1.275, f.a);
            // jokaisella ikkunalla oma sisus: tumma huone, verho tai säleet
            vec3 huone = w < .5 ? vec3(.016, .02, .025) : w < .72 ? vec3(.17, .155, .13) * (.75 + .25 * sin(q.x * 90.)) : w < .84 ? vec3(.12, .125, .125) * (.8 + .2 * step(.5, fract(q.y * 26.))) : vec3(.045, .04, .032);
            c = mix(c, mix(huone, vec3(.02, .027, .034), smoothstep(.35, .9, q.y) * .5), lasi);
            if (uYo > .01) { // yöllä osa ikkunoista palaa; kaukana arpa häivytetään keskiarvoksi, jottei julkisivu välky
              float osuus = r.y < .5 && (tyyppi == ${nro('kivi')} || tyyppi == ${nro('toimisto')}) ? .75 : tyyppi == ${nro('toimisto')} ? .22 : tyyppi == ${nro('halli')} || tyyppi == ${nro('linna')} ? .12 : tyyppi == ${nro('tiili')} ? .8 : .42;
              float v = hajo(r * 1.7 + siemen * .77 + 3.1), l = mix(step(v, osuus), osuus * .8, smoothstep(.35, 1.1, max(fwidth(vR.x), fwidth(vR.y))));
              vec3 sisus = w < .5 ? vec3(.62) * (.55 + .45 * q.y) : huone * 5.2;
              totalEmissiveRadiance += sisus * mix(vec3(1., .56, .24), vec3(1., .8, .55), h) * lasi * l * uYo * (.45 + .75 * fract(v * 37.));
            }
            karheus = mix(karheus, .06, lasi); kork *= (1. - lasi) * f.a;
          }
          diffuseColor.rgb = c;
        } else { // katot: 1 tasakatto, 2 lape
          bool pelti = hajo(vec2(siemen, 4.)) > .42 || tyyppi == ${nro('tiili')};
          vec4 d = vT.w == 1 ? pinta(vR, ${PINTA.sepeli}) : pinta(vR, ${PINTA.rappaus});
          float n = .82 + .36 * kohina(vR * .17 + siemen);
          vec3 c = seina * (vT.w == 1 ? mix(vec3(.9), d.rgb, .45) : d.rgb) * n;
          if (vT.w == 2) { float e = pelti ? abs(fract(vR.x / .6) - .5) * .6 : abs(fract(vR.y / .34) - .5) * .34, fw = fwidth(pelti ? vR.x : vR.y); float o = 1. - smoothstep(.02, .035 + fw, .5 * (pelti ? .6 : .34) - e); c *= 1. - .22 * o * smoothstep(.5, .06, fw); karheus = pelti ? .55 : .9; }
          diffuseColor.rgb = c;
        }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = karheus;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = kohota(normal, -vViewPosition, kork * smoothstep(70., 10., length(vViewPosition)), 1.);');
  };
  return valaise(m);
}
