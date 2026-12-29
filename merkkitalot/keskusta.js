// Kauppatorin ja Eerikinkadun talot: Hansakortteli, Antintalo, teatteri, Wiklund, Börs ja naapurit.
// Muodot kaupunkimallista, julkisivut piirretty koe/tee_merkkitalot.py:llä. Yksi verkko ja yksi kuva-arkki.
import * as THREE from 'three';

export const keski = [20, 100];
const lataa = async nimi => { const f = await fetch(new URL(nimi, import.meta.url)); if (!f.ok) throw new Error(`${f.status} ${nimi}`); return f; };
let valmis = null;

async function teeGeometria() {
  let b = await (await lataa('keskusta.bin.gz')).arrayBuffer(); const a = new Uint8Array(b, 0, 2);
  if (a[0] === 0x1f && a[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new DataView(b).getUint32(0, true), p = new Int16Array(b, 4, n * 3), u = new Uint16Array(b, 4 + n * 6, n * 2), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(p, q => q / 100), 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2, true)); g.computeVertexNormals();
  return g;
}

async function teeAine() {
  const l = new THREE.TextureLoader(), [map, karheus] = await Promise.all(['keskusta.webp', 'keskusta_k.webp'].map(n => l.loadAsync(new URL(n, import.meta.url).href)));
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; karheus.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map, roughnessMap: karheus, roughness: 1, metalness: 0, envMapIntensity: .9 }); m.userData.yhteinen = true;
  return m;
}

export function rakenna(ryhma, aineet, korkeus) { // palauttaa lupauksen: ruutu tulee näkyviin vasta, kun talot ovat mukana
  valmis ??= Promise.all([teeGeometria(), teeAine()]);
  return valmis.then(([g, m]) => {
    const v = new THREE.Mesh(g.clone(), m); v.position.set(keski[0], 0, -keski[1]).sub(ryhma.position); v.castShadow = v.receiveShadow = true; v.name = 'merkkitalot'; ryhma.add(v);
  }).catch(e => { valmis = null; console.warn('merkkitalot', e); });
}
