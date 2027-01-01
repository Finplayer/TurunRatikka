// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Tunnistettavien talojen ryhmä: yksi verkko ja yksi kuva-arkki (muodot kaupunkimallista, julkisivut piirretty koe/tee_*.py:llä).
import * as THREE from 'three';
import { valaise } from '../valot.js';

const lataa = async nimi => { const f = await fetch(new URL(nimi, import.meta.url)); if (!f.ok) throw new Error(`${f.status} ${nimi}`); return f; };

async function teeGeometria(ryhma) {
  let b = await (await lataa(`${ryhma}.bin.gz`)).arrayBuffer(); const a = new Uint8Array(b, 0, 2);
  if (a[0] === 0x1f && a[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new DataView(b).getUint32(0, true), p = new Int16Array(b, 4, n * 3), u = new Uint16Array(b, 4 + n * 6, n * 2), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(p, q => q / 100), 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2, true)); g.computeVertexNormals();
  return g;
}

// Kuva puretaan taustalla. TextureLoader purkaisi sen vasta piirrettäessä, ja kuva pysähtyisi puhelimella puoleksi sekunniksi.
const kuvalataaja = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
async function lataaKuva(osoite) {
  const t = new THREE.Texture(await kuvalataaja.loadAsync(osoite));
  t.flipY = false; t.needsUpdate = true;
  return t;
}
const vapautaKuva = t => { t.dispose(); t.image.close(); };

async function teeAine(ryhma) {
  const kuvat = await Promise.allSettled(['', '_k', '_v'].map(n => lataaKuva(new URL(`${ryhma}${n}.webp`, import.meta.url).href)));
  const virhe = kuvat.find(r => r.status === 'rejected');
  if (virhe) {
    for (const r of kuvat) if (r.value) vapautaKuva(r.value);
    throw virhe.reason;
  }
  const [map, karheus, valot] = kuvat.map(r => r.value);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; karheus.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map, roughnessMap: karheus, roughness: 1, metalness: 0, envMapIntensity: .9 }); m.userData.yhteinen = true;
  m.userData.kuvat = [map, karheus, valot];
  // valokartta: r = ikkunan valo yöllä, g = valokyltti, b = valon sävy; lasi tunnetaan kiillosta
  m.onBeforeCompile = s => {
    s.uniforms.uYovalot = { value: valot };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uYovalot;').replace('#include <emissivemap_fragment>', `
      if (uYo > .01) { vec3 yv = texture2D(uYovalot, vMapUv).rgb; float lasi = smoothstep(.55, .25, roughnessFactor), kirkas = dot(diffuseColor.rgb, vec3(.33));
        totalEmissiveRadiance += uYo * (mix(vec3(1., .56, .24), vec3(1., .8, .55), yv.b) * yv.r * lasi * (.42 + diffuseColor.rgb * 2.5) + diffuseColor.rgb * yv.g * smoothstep(.3, .6, kirkas) * 1.6); }`);
  };
  return valaise(m);
}

function vapautaAine(m) {
  for (const t of m.userData.kuvat) vapautaKuva(t);
  m.dispose();
}

async function lataaRyhma(nimi) {
  const [g, m] = await Promise.allSettled([teeGeometria(nimi), teeAine(nimi)]);
  if (g.status === 'fulfilled' && m.status === 'fulfilled') return [g.value, m.value];
  g.value?.dispose();
  if (m.value) vapautaAine(m.value);
  throw g.reason ?? m.reason;
}

export function taloryhma(nimi, keski) {
  let nykyinen = null;
  async function rakenna(ryhma) {
    if (ryhma.userData.poistettu) return;
    const varaus = nykyinen ??= { valmis: lataaRyhma(nimi), kayttajia: 0 };
    varaus.kayttajia++;
    let vapautettu = false, verkko;
    function vapauta() {
      if (vapautettu) return;
      vapautettu = true;
      verkko?.removeFromParent();
      if (--varaus.kayttajia) return;
      nykyinen = null;
      // Myöhään valmistuva lataus vapauttaa vain oman varauksensa.
      varaus.valmis.then(([g, m]) => { g.dispose(); vapautaAine(m); }, () => {});
    }
    (ryhma.userData.vapautukset ??= []).push(vapauta);
    try {
      const [g, m] = await varaus.valmis;
      if (vapautettu) return;
      verkko = new THREE.Mesh(g, m);
      verkko.position.set(keski[0], 0, -keski[1]).sub(ryhma.position);
      verkko.castShadow = verkko.receiveShadow = true;
      verkko.name = `merkkitalot ${nimi}`;
      ryhma.add(verkko);
    } catch (e) {
      vapauta();
      throw new Error(`Merkkitalot ${nimi}`, { cause: e });
    }
  }
  return { keski, rakenna };
}
