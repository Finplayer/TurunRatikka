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

async function teeAine(ryhma) {
  const l = new THREE.TextureLoader(), [map, karheus, valot] = await Promise.all(['', '_k', '_v'].map(o => `${ryhma}${o}.webp`).map(n => l.loadAsync(new URL(n, import.meta.url).href)));
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; karheus.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map, roughnessMap: karheus, roughness: 1, metalness: 0, envMapIntensity: .9 }); m.userData.yhteinen = true;
  // valokartta: r = ikkunan valo yöllä, g = valokyltti, b = valon sävy; lasi tunnetaan kiillosta
  m.onBeforeCompile = s => {
    s.uniforms.uYovalot = { value: valot };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uYovalot;').replace('#include <emissivemap_fragment>', `
      if (uYo > .01) { vec3 yv = texture2D(uYovalot, vMapUv).rgb; float lasi = smoothstep(.55, .25, roughnessFactor), kirkas = dot(diffuseColor.rgb, vec3(.33));
        totalEmissiveRadiance += uYo * (mix(vec3(1., .56, .24), vec3(1., .8, .55), yv.b) * yv.r * lasi * (.42 + diffuseColor.rgb * 2.5) + diffuseColor.rgb * yv.g * smoothstep(.3, .6, kirkas) * 1.6); }`);
  };
  return valaise(m);
}

export function taloryhma(nimi, keski) {
  let valmis = null;
  function rakenna(ryhma) { // palauttaa lupauksen: ruutu tulee näkyviin vasta, kun talot ovat mukana
    valmis ??= Promise.all([teeGeometria(nimi), teeAine(nimi)]);
    return valmis.then(([g, m]) => {
      const v = new THREE.Mesh(g.clone(), m); v.position.set(keski[0], 0, -keski[1]).sub(ryhma.position); v.castShadow = v.receiveShadow = true; v.name = `merkkitalot ${nimi}`; ryhma.add(v);
    }).catch(e => { valmis = null; console.warn('merkkitalot', nimi, e); });
  }
  return { keski, rakenna };
}
