// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Muu liikenne (koe): autot kulkevat risteävää katua pitkin, odottavat omaa valoaan ja väistävät aina ratikkaa. Kadun linja, suojatiet ja valot: OpenStreetMap
import * as THREE from 'three';
import { arpa } from './aineet.js';
import { SEDAN, TYYPIT, lataaSedan, teeAutot } from './autot.js';
import { RISTEYKSET } from './opastimet.js';
import { VALO, valaise } from './valot.js';

// viiva: kadun keskiviiva [itä, pohjoinen]; alku ja loppu = m radasta kumpaankin suuntaan; pysays ja suojatie = m radasta viivan alun ja lopun puolella
// reunat = ajoradan reunat keskiviivasta (vasen, oikea) suojateillä; tolppa = valojen paikat ajosuuntaan oikealla [viivalla, risteyksen takana]; siirto = keskiviivan korjaus pelin asfaltille [alussa, lopussa] (mitattu ylhäältä 1.1.2027)
const KADUT = [{
  risteys: RISTEYKSET.findIndex(r => r.nimi === 'Puutarhakatu'), alku: 300, loppu: 245, kaista: 1.75, pysays: [14.6, 17.2], suojatie: [11.4, 13.8], reunat: [[-5.4, 3.8], [-8, 6.5]], tolppa: { 1: [4.7, 7.7], [-1]: [9.1, 6.3] }, siirto: [-.8, 0],
  viiva: [[-142.3, 322.1], [-152.9, 314.7], [-164.7, 306.6], [-183.2, 293.5], [-206, 277.8], [-215.2, 271.5], [-221.9, 267.2], [-228.5, 263.4], [-234.5, 259.8], [-242.7, 254.5], [-294.1, 219.9], [-304.7, 212.7], [-329.7, 195.6], [-358.8, 175.9], [-383.5, 159.2], [-392.3, 153.3], [-407.6, 143.2], [-416, 137.6], [-425.3, 131.4], [-434.9, 125], [-454.8, 111.4], [-464.9, 104.4], [-476.8, 95.9], [-489.1, 87.6], [-503.3, 78], [-517.6, 67.8], [-529.1, 59.9], [-537.7, 54.2], [-579.7, 25.9], [-603.9, 9.5], [-630.6, -8.5], [-635, -11.5]],
}];
const NAKYY = 430, AUTOJA = 24;          // m: kauempana risteyksestä liikennettä ei ole; autoja enintään
const KISKOT = 4.4, KAISTAT = 3.7;       // m: ratikan viemä tila kadun suunnassa ja autojen viemä tila radan suunnassa, puolikkaat
const KEULA = 13.4, VALI = 5.5;          // m ratikan keskeltä keulaan; s keskimäärin autojen välillä
const KELTAINEN = 3, PUNAKELTA = 1, VIHREA = 6;   // s
const KIIHDYTYS = 1.6, JARRUTUS = 2.2, SEURANTA = 1.3, RAKO = 2;   // älykkään kuljettajan malli (IDM): m/s², m/s², s, m
const VARIT = ['#dfe0de', '#dfe0de', '#9fa4a8', '#9fa4a8', '#4a4f54', '#4a4f54', '#15171a', '#15171a', '#1f3557', '#6d1216', '#2c4a3d', '#8a7c66', '#3f6f93'];
const { min, max, abs, sqrt, hypot } = Math;

function teeLinja(k, keski) { // tasavälein 1 m, taitteet pehmennetty, nolla radan kohdalla
  const m = [0]; k.viiva.forEach((p, i) => i && m.push(m[i - 1] + hypot(p[0] - k.viiva[i - 1][0], p[1] - k.viiva[i - 1][1])));
  const L = m.at(-1), raaka = []; for (let s = 0, i = 0; s <= L; s++) { while (m[i + 1] < s) i++; const u = (s - m[i]) / (m[i + 1] - m[i]); raaka.push([0, 1].map(q => k.viiva[i][q] + (k.viiva[i + 1][q] - k.viiva[i][q]) * u)); }
  const p = raaka.map((_, i) => { let w = 0, x = 0, y = 0; for (let j = -18; j <= 18; j++) { const q = raaka[i + j]; if (!q || !raaka[i - j]) continue; const g = Math.exp(-j * j / 98); w += g; x += g * q[0]; y += g * q[1]; } return [x / w, y / w]; });
  let o = 0; p.forEach((q, i) => { if (hypot(q[0] - keski[0], q[1] - keski[1]) < hypot(p[o][0] - keski[0], p[o][1] - keski[1])) o = i; });
  p.splice(0, p.length, ...p.map(([x, y], i) => { const [x0, y0] = p[max(0, i - 1)], [x1, y1] = p[min(p.length - 1, i + 1)], l = hypot(x1 - x0, y1 - y0), u = max(0, min(1, (i - o + 12) / 22)), v = k.siirto[0] + (k.siirto[1] - k.siirto[0]) * u * u * (3 - 2 * u); return [x + v * (y1 - y0) / l, y - v * (x1 - x0) / l]; }));
  const a = max(0, o - k.alku), kohta = u => { const s = min(p.length - 2.001, max(0, u + o)), i = Math.floor(s), f = s - i, [x0, y0] = p[i], [x1, y1] = p[i + 1]; return [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, x1 - x0, y1 - y0]; };
  return { kohta, alku: a - o, loppu: min(p.length - 3 - o, k.loppu) };
}

function valokuva(palaa) { // punainen, keltainen ja vihreä; palaa = [0|1, 0|1, 0|1]
  const c = document.createElement('canvas'); c.width = 96; c.height = 288; const x = c.getContext('2d'); x.fillStyle = '#0b0c0d'; x.fillRect(0, 0, 96, 288);
  [['#ff2a17', '#2b0b08'], ['#ffb01c', '#2b2009'], ['#17f59a', '#07281b']].forEach(([p, s], i) => { const y = 48 + i * 96; x.shadowColor = p; x.shadowBlur = palaa[i] ? 14 : 0; x.fillStyle = palaa[i] ? p : s; x.beginPath(); x.arc(48, y, 37, 0, 7); x.fill(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshBasicMaterial({ map: t, toneMapped: false });
}
const TILAT = { vihrea: [0, 0, 1], keltainen: [0, 1, 0], punainen: [1, 0, 0], punakelta: [1, 1, 0] };

function teeKatu(k, scene, { rata, ajo, korkeus, satunnainen, kuvat, sedan }) {
  const { t, valot } = ajo, r = RISTEYKSET[k.risteys], m0 = (r.a + r.b) / 2;
  let rm = m0; const ryhma = new THREE.Group(), autoja = [];
  const linja = teeLinja(k, [rata.kohta(m0)[0], -rata.kohta(m0)[2]]);
  { const [x, y] = linja.kohta(0); let paras = 1e9; for (let s = m0 - 25; s < m0 + 25; s += .25) { const q = rata.kohta(s), e = hypot(q[0] - x, -q[2] - y); if (e < paras) { paras = e; rm = s; } } }
  const kisko = rata.kohta(rm)[1], maa = new Map();
  let valmis = false, naamat = [];
  const tila = { valo: 'vihrea', aika: 99, rauha: 0, seuraava: [0, 0] };
  // pinnan korkeus 1 m välein kummankin kaistan kohdalla; kiskojen kohdalla radan päällyste
  function mittaa() {
    for (const d of [1, -1]) for (let u = linja.alku - 2; u <= linja.loppu + 2; u++) { const [x, y, dx, dy] = linja.kohta(u), h = korkeus(x + d * k.kaista * dy, y - d * k.kaista * dx); if (!Number.isFinite(h)) return false; const w = max(0, min(1, (4.3 - abs(u)) / .8)); maa.set(d * 1e4 + u, h + (max(h, kisko) - h) * w * w * (3 - 2 * w)); }
    return true;
  }
  const taso = (d, u) => { const i = Math.floor(u), f = u - i, a = maa.get(d * 1e4 + max(linja.alku - 2, min(linja.loppu + 1, i))), b = maa.get(d * 1e4 + max(linja.alku - 1, min(linja.loppu + 2, i + 1))); return a + (b - a) * f; };
  const paikka = (d, p) => { const u = d * p, [x, y, dx, dy] = linja.kohta(u); return [x + d * k.kaista * dy, taso(d, u), -(y - d * k.kaista * dx)]; };   // p = matka ajosuuntaan radasta

  // suojatiet, pysäytysviivat, keskiviiva ja autojen valot
  function rakenna() {
    const p = [], ind = [], nelio = (u0, u1, v0, v1) => { const o = p.length / 3; for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) { const [x, y, dx, dy] = linja.kohta(u), X = x + v * dy, Y = y - v * dx; p.push(X, (korkeus(X, Y) ?? kisko) + .02, -Y); } ind.push(o, o + 2, o + 1, o, o + 3, o + 2); };
    const pala = (u0, u1, v0, v1) => { const n = max(1, Math.ceil(abs(u1 - u0) / 1.5)); for (let i = 0; i < n; i++) nelio(u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + 1) / n, v0, v1); };
    [-1, 1].forEach((s, i) => {
      const [r0, r1] = k.reunat[i], c = s * k.suojatie[i]; for (let v = r0 + .15; v < r1 - .6; v++) pala(c - 1.5, c + 1.5, v, v + .5);
      const a = s * k.pysays[i], [v0, v1] = s < 0 ? [.15, r1 - .2] : [r0 + .6, -.15]; nelio(min(a, a + s * .4), max(a, a + s * .4), v0, v1);   // pysäytysviiva tulevan kaistan leveydeltä
      pala(min(a, a + s * 16), max(a, a + s * 16), -.05, .05); for (let u = k.pysays[i] + 19; u < 150; u += 9) pala(min(s * u, s * (u + 3)), max(s * u, s * (u + 3)), -.05, .05);
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => +(i % 3 === 1)), 3)); g.setIndex(ind);
    const viivat = new THREE.Mesh(g, valaise(new THREE.MeshStandardMaterial({ color: '#c9c8c2', roughness: .9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))); viivat.receiveShadow = true; ryhma.add(viivat);
    const harmaa = valaise(new THREE.MeshStandardMaterial({ color: '#7d8486', roughness: .5, metalness: .3 })), musta = valaise(new THREE.MeshStandardMaterial({ color: '#121415', roughness: .6, side: THREE.DoubleSide }));
    const G = { tolppa: new THREE.CylinderGeometry(.05, .05, 3.5, 12), runko: new THREE.BoxGeometry(.34, 1, .2), naama: new THREE.PlaneGeometry(.31, .93), lippa: new THREE.CylinderGeometry(.14, .14, .2, 16, 1, true, Math.PI * .5, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2) };
    for (const d of [1, -1]) for (const [u, v] of [[-k.pysays[d > 0 ? 0 : 1] + .3, k.tolppa[d][0]], [k.pysays[d > 0 ? 1 : 0] - 1.2, k.tolppa[d][1]]]) { // pysäytysviivalla ja risteyksen takana
      const [x, y, dx, dy] = linja.kohta(d * u), X = x + d * v * dy, Y = y - d * v * dx, o = new THREE.Group(); o.position.set(X, korkeus(X, Y) ?? kisko, -Y); o.rotation.y = Math.atan2(-dx * d, dy * d);
      const lisaa = (g2, m, ...q) => { const e = new THREE.Mesh(g2, m); e.position.set(...q); e.castShadow = true; o.add(e); return e; };
      lisaa(G.tolppa, harmaa, 0, 1.7, -.15); lisaa(G.runko, musta, 0, 2.95, 0); naamat.push(lisaa(G.naama, kuvat.vihrea, 0, 2.95, .101)); for (let i = -1; i < 2; i++) lisaa(G.lippa, musta, 0, 2.95 + i * .31, .19); ryhma.add(o);
    }
    scene.add(ryhma);
  }

  const pituus = a => TYYPIT[a.tyyppi].L, perat = a => a.p - pituus(a), arvo = l => l[satunnainen() * l.length | 0];
  const uusi = (d, p, v) => { const x = satunnainen(), tyyppi = sedan.valmis && satunnainen() < .14 && !autoja.some(a => a.tyyppi === SEDAN) ? SEDAN : x < .36 ? 0 : x < .64 ? 1 : x < .88 ? 2 : 3; return { d, p, v, tyyppi, vari: tyyppi === 3 && satunnainen() < .6 ? '#e4e4e1' : arvo(VARIT), v0: 9.6 + 1.8 * satunnainen(), kierto: 0, a: 0, lapi: false }; };
  const kaista = d => autoja.filter(a => a.d === d).sort((a, b) => b.p - a.p);
  const alkaa = d => d > 0 ? linja.alku : -linja.loppu, loppuu = d => d > 0 ? linja.loppu : -linja.alku, raja = d => -k.pysays[d > 0 ? 0 : 1];
  function tayta() { // risteykseen tultaessa autoja on jo matkalla; kiskoille ei synny yhtään
    autoja.length = 0; tila.valo = 'vihrea'; tila.aika = 99;
    for (const d of [1, -1]) { let p = loppuu(d) - 20 * satunnainen(); while (p > alkaa(d) + 8) { const a = uusi(d, p, 0); if (p < raja(d) - 2 || perat(a) > KISKOT + 1) { a.v = a.v0; autoja.push(a); } p -= 18 + -Math.log(1 - .97 * satunnainen()) * VALI * 8; } tila.seuraava[d > 0 ? 0 : 1] = 2 + 4 * satunnainen(); }
  }

  // ratikan uhka: aika sekunteina, jolloin keula voi olla kaistojen kohdalla; 0 = ratikka on niiden päällä
  function uhka() {
    const e = (t.s - rm) * t.suunta + KEULA; if (e - 2 * KEULA > KAISTAT) return Infinity; if (e > -KAISTAT) return 0;
    if (t.paate || t.seis > 0) return Infinity; const d = -KAISTAT - e, q = valot.paalla ? valot.seuraava() : null;
    if (q && q.i === k.risteys && q.tila !== 'nuoli' && t.nopeus ** 2 / 2.6 < q.matka + .5) return Infinity;   // pysähtyy vielä opastimelle
    return (sqrt(t.nopeus ** 2 + 2.4 * d) - t.nopeus) / 1.2;   // voi kiihdyttää 1,2 m/s²
  }
  const risteyksessa = () => autoja.some(a => a.p > raja(a.d) + .5 && perat(a) < KISKOT + .6);
  function valovuoro(dt) {
    const tarve = valot.paalla && valot.pyytaa(k.risteys); tila.aika += dt; tila.rauha = tarve ? 0 : tila.rauha + dt;
    const vaihda = v => { tila.valo = v; tila.aika = 0; };
    if (tila.valo === 'vihrea' && tarve && tila.aika > VIHREA) vaihda('keltainen'); else if (tila.valo === 'keltainen' && tila.aika > KELTAINEN) vaihda('punainen');
    else if (tila.valo === 'punainen' && tila.rauha > 1.5 && tila.aika > 3) vaihda('punakelta'); else if (tila.valo === 'punakelta' && tila.aika > PUNAKELTA) vaihda('vihrea');
  }
  const idm = (v, v0, rako, dv) => { const s = RAKO + max(0, v * SEURANTA + v * dv / (2 * sqrt(KIIHDYTYS * JARRUTUS))); return KIIHDYTYS * (1 - (v / v0) ** 4 - (s / max(.1, rako)) ** 2); };
  function liiku(dt) {
    const u = uhka();
    for (const d of [1, -1]) {
      let edella = null;
      for (const a of kaista(d)) {
        let k1 = idm(a.v, a.v0, 1e6, 0); const este = (paikka2, v2) => { k1 = min(k1, idm(a.v, a.v0, paikka2 - a.p, a.v - v2)); };
        if (edella) este(perat(edella), edella.v);
        const pysahdy = kohta => { const m = max(.02, kohta - a.p), tarve = a.v ** 2 / (2 * m); if (tarve > 1.5 || m < .25) k1 = min(k1, -max(tarve, .4)); else if (m < 6) k1 = min(k1, .9); };   // tasainen jarrutus tasan viivalle
        const viiva = raja(d), matka = viiva - a.p;
        if (matka > -.8) { // ennen pysäytysviivaa
          const seis = valot.paalla && tila.valo !== 'vihrea', ehtii = a.v ** 2 / (2 * max(.1, matka + .4)) < 3.4;
          if (!seis) a.lapi = false; else if (!ehtii && tila.valo === 'keltainen') a.lapi = true;
          const taynna = edella && perat(edella) < KISKOT + pituus(a) + 2.5 && edella.v < 3;   // risteykseen ei jäädä jonoon
          if ((seis && !a.lapi) || (taynna && ehtii)) pysahdy(viiva - .3);
        }
        if (a.p < -KISKOT - .2) { // ratikka kulkee aina ensin
          const e = KISKOT - a.p + pituus(a), aika = (sqrt(a.v ** 2 + 2 * 1.3 * e) - a.v) / 1.3;
          if (u < max(aika, e / max(a.v, 4)) + 1.2) { const pysahdys = matka > -.8 && a.v ** 2 / (2 * max(.1, matka + .4)) < 5 ? viiva : -KISKOT - .8; if (a.v ** 2 / (2 * max(.05, pysahdys + .5 - a.p)) < 9) pysahdy(pysahdys - .3); }
        }
        a.a = max(-8.5, k1); const v = max(0, a.v + a.a * dt), ds = (a.v + v) / 2 * dt; a.v = v; a.p += ds; a.kierto += ds; edella = a;
      }
      const i = d > 0 ? 0 : 1; if ((tila.seuraava[i] -= dt) < 0) { const viime = kaista(d).at(-1); if (autoja.length < AUTOJA && (!viime || perat(viime) > alkaa(d) + 9)) { autoja.push(uusi(d, alkaa(d), min(9, viime?.v ?? 9))); tila.seuraava[i] = 1.6 - Math.log(1 - .98 * satunnainen()) * (VALI - 1.6); } else tila.seuraava[i] = .5; }
    }
    for (let i = autoja.length; i--;) if (autoja[i].p > loppuu(autoja[i].d)) autoja.splice(i, 1);
  }
  let paalla = false, viime = t.s;
  return {
    ryhma, autoja, tila, linja, uhka, paikka, k, get rm() { return rm; }, get paalla() { return paalla; }, risteyksessa,
    vapaa: () => !paalla || (tila.valo === 'punainen' && tila.aika > .8 && !risteyksessa()),
    alusta() { paalla = false; autoja.length = 0; },
    askel(dt, kaytossa) {
      const hyppy = abs(t.s - viime) > 30; viime = t.s;
      if (!kaytossa || abs(t.s - rm) > NAKYY) { paalla = false; autoja.length = 0; ryhma.visible = false; return false; }
      if (!valmis) { if (!mittaa()) return false; rakenna(); valmis = true; }
      if (!paalla || hyppy) { paalla = true; tayta(); }
      ryhma.visible = true; for (let j = Math.ceil(dt / .05), h = dt / j; j-- > 0;) { valovuoro(h); liiku(h); }
      const kuva = kuvat[valot.paalla ? tila.valo : 'pois']; for (const n of naamat) if (n.material !== kuva) n.material = kuva;
      return true;
    },
    piirto: a => { const q = TYYPIT[a.tyyppi], c = a.p - q.L / 2; return { tyyppi: a.tyyppi, vari: a.vari, etu: paikka(a.d, c + q.xe), taka: paikka(a.d, c + q.xt), kierto: a.kierto, jarru: a.a < -.5 || a.v < .2 }; },
  };
}

export function teeLiikenne(scene, { rata, ajo, korkeus, siemen }) {
  const satunnainen = arpa(siemen + 77), kuvat = { ...Object.fromEntries(Object.entries(TILAT).map(([n, l]) => [n, valokuva(l)])), pois: valokuva([0, 0, 0]) };
  const sedan = { valmis: false };
  const kadut = KADUT.map(k => teeKatu(k, scene, { rata, ajo, korkeus, satunnainen, kuvat, sedan }));
  let autot = null, kaytossa = true, haettu = false, piirretyt = [];
  const V = new THREE.Vector3();
  ajo.valot.vapaa = i => !kaytossa || (kadut.find(q => q.k.risteys === i)?.vapaa() ?? true);
  return {
    kadut, kytke(x) { kaytossa = x; }, get kaytossa() { return kaytossa; }, alusta() { for (const k of kadut) k.alusta(); },
    askel(dt) { // palauttaa true, kun autoja on näkyvissä
      if (kaytossa && !haettu && kadut.some(k => abs(ajo.t.s - k.rm) < 1500)) { haettu = true; lataaSedan().then(() => { sedan.valmis = true; }).catch(() => {}); }   // malli haetaan hyvissä ajoin ennen risteystä
      let nakyy = false; piirretyt = []; for (const k of kadut) if (k.askel(dt, kaytossa)) { nakyy = true; piirretyt.push(...k.autoja.map(k.piirto)); }
      if (nakyy && !autot) { autot = teeAutot(AUTOJA); scene.add(autot.ryhma); }   // mallit lasketaan vasta, kun niitä tarvitaan
      if (autot) { autot.ryhma.visible = nakyy; if (nakyy) autot.piirra(piirretyt, VALO.uYo.value); }
      return nakyy;
    },
    // lähimpien autojen ääni kuuntelijan korvissa: voima 0..1 ja suunta -1..1
    aani(kamera) {
      let voima = 0, pan = 0; for (const k of kadut) if (k.paalla) for (const a of k.autoja) { const [x, y, z] = k.paikka(a.d, a.p - 2), e = V.set(x, y + .5, z).distanceTo(kamera.position), g = (.12 + .88 * (a.v / 11) ** 1.6) / (1 + (e / 7) ** 1.7); voima += g * g; pan += g * g * max(-1, min(1, V.applyMatrix4(kamera.matrixWorldInverse).x / (e + 1))); }
      return [min(1, sqrt(voima)), voima ? pan / voima : 0];
    },
  };
}
