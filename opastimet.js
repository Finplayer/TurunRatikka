// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Ratikan omat liikennevalot: S = seis, vaakaviiva = vaihtumassa, nuoli = aja. Toiminta on ajo.js:ssä, tässä paikat ja ulkonäkö.
import * as THREE from 'three';
import { valaise } from './valot.js';

// meno ja paluu = opastimen paikka radan metreinä kumpaankin suuntaan ajettaessa; a ja b = risteyksen reunat. 13 isoa risteystä, joissa on valot jo nyt (koe/opastinpaikat.py, OpenStreetMap)
export const RISTEYKSET = [
  { nimi: 'Kuljetuskatu', meno: 348, paluu: 432, a: 355, b: 418 },
  { nimi: 'Tukholmankatu', meno: 1034, paluu: 1077, a: 1041, b: 1070 },
  { nimi: 'Ratapihankatu', meno: 2967, paluu: 3024, a: 2975, b: 3017 },
  { nimi: 'Puutarhakatu', meno: 3292, paluu: 3343, a: 3299, b: 3336 },
  { nimi: 'Aurakatu', meno: 3968, paluu: 4018, a: 3975, b: 4012 },
  { nimi: 'Brahenkatu', meno: 4274, paluu: 4323, a: 4281, b: 4316 },
  { nimi: 'Aninkaistenkatu', meno: 4430, paluu: 4490, a: 4439, b: 4476 },
  { nimi: 'Uudenmaankatu', meno: 4591, paluu: 4634, a: 4598, b: 4627 },
  { nimi: 'Hämeenkatu', meno: 4780, paluu: 4855, a: 4804, b: 4831 },
  { nimi: 'Kiinamyllynkatu', meno: 5376, paluu: 5426, a: 5390, b: 5419 },
  { nimi: 'Tykistökatu', meno: 5920, paluu: 5985, a: 5927, b: 5978 },
  { nimi: 'Jaanintie', meno: 7945, paluu: 7983, a: 7952, b: 7976 },
  { nimi: 'Suurpäänkatu', meno: 9714, paluu: 9756, a: 9721, b: 9741 },
];
const SIVU = 3.5, LINSSI = .15, VALI = .36, ALIN = 2.55;   // m: etäisyys radan keskeltä, linssin säde, linssien väli, alimman linssin korkeus
const NAKYY = 420;       // m: kauempana olevia ei piirretä
const TILAT = ['seis', 'viiva', 'nuoli'];

function kuvio(tila) { // kolme linssiä päällekkäin, yksi palaa
  const c = document.createElement('canvas'), w = 128, h = 384; c.width = w; c.height = h;
  const x = c.getContext('2d'); x.fillStyle = '#0b0c0d'; x.fillRect(0, 0, w, h); x.lineCap = 'butt'; x.lineJoin = 'miter';
  TILAT.forEach((t, i) => {
    const y = 64 + i * 128, palaa = t === tila; x.fillStyle = '#17191b'; x.beginPath(); x.arc(64, y, 54, 0, 7); x.fill();
    x.strokeStyle = x.fillStyle = palaa ? '#fffdf4' : '#24272a'; x.lineWidth = 13;
    x.shadowColor = '#fff6dd'; x.shadowBlur = palaa ? 12 : 0;
    if (t === 'seis') { x.font = '700 92px Archivo, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('S', 64, y + 5); }
    if (t === 'viiva') x.fillRect(24, y - 7, 80, 14);
    if (t === 'nuoli') { x.beginPath(); x.moveTo(64, y + 42); x.lineTo(64, y - 30); x.moveTo(27, y + 3); x.lineTo(64, y - 34); x.lineTo(101, y + 3); x.stroke(); }
    x.shadowBlur = 0;
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function teeOpastimet(scene, rata, ajo) {
  const ryhma = new THREE.Group(), kuvat = Object.fromEntries(TILAT.map(t => [t, new THREE.MeshBasicMaterial({ map: kuvio(t), toneMapped: false })]));
  const musta = valaise(new THREE.MeshStandardMaterial({ color: '#121415', roughness: .6 })), harmaa = valaise(new THREE.MeshStandardMaterial({ color: '#7d8486', roughness: .5, metalness: .3 }));
  const keski = ALIN + VALI, G = {
    tolppa: new THREE.CylinderGeometry(.055, .055, ALIN + 3 * VALI + .3, 12), jalka: new THREE.CylinderGeometry(.1, .11, .16, 14),
    runko: new THREE.BoxGeometry(.38, 3 * VALI + .06, .2), naama: new THREE.PlaneGeometry(VALI, 3 * VALI),
    koroke: new THREE.CylinderGeometry(.34, .38, .3, 20),
    lippa: new THREE.CylinderGeometry(LINSSI + .012, LINSSI + .012, .2, 18, 1, true, Math.PI * .5, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2),
  };
  const kivi = valaise(new THREE.MeshStandardMaterial({ color: '#b7b3aa', roughness: .9 }));
  const lippa = musta.clone(); lippa.side = THREE.DoubleSide; valaise(lippa);
  const opastimet = RISTEYKSET.flatMap((r, i) => [1, -1].map(suunta => {
    const s = suunta > 0 ? r.meno : r.paluu, [x, y, z] = rata.kohta(s, suunta * SIVU), [tx, tz] = rata.suunta(s), o = new THREE.Group();
    const lisaa = (g, m, px, py, pz) => { const e = new THREE.Mesh(g, m); e.position.set(px, py, pz); e.castShadow = m !== kuvat.seis; o.add(e); return e; };
    o.position.set(x, y, z); o.rotation.y = Math.atan2(-tx * suunta, -tz * suunta);   // naama tulevaa ratikkaa kohti
    lisaa(G.tolppa, harmaa, 0, (ALIN + 3 * VALI + .3) / 2 - .3, -.17); lisaa(G.jalka, harmaa, 0, .18, -.17);
    lisaa(G.koroke, kivi, 0, -.03, -.17).scale.z = 1.9;
    lisaa(G.runko, musta, 0, keski, 0);
    const naama = lisaa(G.naama, kuvat.seis, 0, keski, .102);
    for (let k = 0; k < 3; k++) lisaa(G.lippa, lippa, 0, ALIN + k * VALI, .2);
    ryhma.add(o); return { i, suunta, naama, s, o };
  }));
  scene.add(ryhma);
  return {
    ryhma, opastimet,
    paivita() { ryhma.visible = ajo.valot.paalla; for (const o of opastimet) { o.o.visible = Math.abs(o.s - ajo.t.s) < NAKYY; const m = kuvat[ajo.valot.tila(o.i, o.suunta)]; if (o.naama.material !== m) o.naama.material = m; } },
  };
}
