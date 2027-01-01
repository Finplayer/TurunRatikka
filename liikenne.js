// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Muu liikenne: autot kulkevat valoristeysten kaduilla, odottavat omaa valoaan ja väistävät aina ratikkaa. Kadut ja suojatiet: OpenStreetMap
import * as THREE from 'three';
import { arpa } from './aineet.js';
import { SEDAN, TYYPIT, lataaSedan, teeAutot } from './autot.js';
import { RISTEYKSET } from './opastimet.js';
import { VALO, valaise } from './valot.js';

// liikenne.json (koe/liikenne/tee_kadut.py): jokainen kaista on oma viiva ajosuuntaan. portti = valoristeys kaistalla: viiva = pysäytysviiva, ulos = risteyksen loppu, v = autojen vuoro,
// rata = kaistan osa, jolla ratikka voi osua autoon, ja ikkuna = samat kohdat radan metreinä
const NAKYY = 430, AUTOJA = 90, PIIRTO = 400, KEVYT = [26, 260];   // m: kauempana risteyksestä liikennettä ei ole; enintään näin monta autoa piirretään, tätä lähempänä kameraa; samat kevyellä grafiikalla
const yovali = () => VALO.uYo.value > .6 ? 3.2 : 1 + .6 * VALO.uYo.value;   // yöllä autoja on noin kolmasosa päivästä, illalla vähän vähemmän
const KEULA = 13.4;                      // m ratikan keskeltä keulaan
const VALI = [5.5, 8];                   // s keskimäärin autojen välillä: kaksi kaistaa, useampi kaista
const KELTAINEN = 3, PUNAKELTA = 1, VIHREA = 6, VUORO = 15;   // s
const KIIHDYTYS = 1.6, JARRUTUS = 2.2, SEURANTA = 1.3, RAKO = 2, KAARRE = 2.2;   // älykkään kuljettajan malli (IDM): m/s², m/s², s, m; sivukiihtyvyys kaarteessa m/s²
const VARIT = ['#dfe0de', '#dfe0de', '#9fa4a8', '#9fa4a8', '#4a4f54', '#4a4f54', '#15171a', '#15171a', '#1f3557', '#6d1216', '#2c4a3d', '#8a7c66', '#3f6f93'];
const { min, max, abs, sqrt, hypot } = Math;

function teePolku({ p: d, portit }, vali) { // pisteet erotuksina senttimetreinä: itä, pohjoinen, korkeus
  const n = d.length / 3, q = [[], [], []]; for (let i = 0, s = [0, 0, 0]; i < n; i++) for (let k = 0; k < 3; k++) q[k].push((s[k] += d[i * 3 + k]) / 100);
  const pituus = vali * (n - 1), v = Array(n).fill(99);
  for (let i = 2; i < n - 2; i++) { const a = Math.atan2(q[1][i] - q[1][i - 2], q[0][i] - q[0][i - 2]), b = Math.atan2(q[1][i + 2] - q[1][i], q[0][i + 2] - q[0][i]), k = abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) / (2 * vali); v[i] = sqrt(KAARRE / max(k, 1e-4)); }
  for (let i = n - 2; i >= 0; i--) v[i] = min(v[i], sqrt(v[i + 1] ** 2 + 2 * 1.3 * vali));   // kaarteeseen hidastetaan ajoissa
  const osa = x => { const s = max(0, min(n - 1.001, x / vali)), i = Math.floor(s); return [i, s - i]; };
  return {
    pituus, portit, vauhti: x => { const [i, f] = osa(x); return v[i] + (v[i + 1] - v[i]) * f; },
    paikka(x) { // Catmull–Rom, korkeus suoraan
      const [i, f] = osa(x), a = max(0, i - 1), b = min(n - 1, i + 2), c = k => { const [p0, p1, p2, p3] = [q[k][a], q[k][i], q[k][i + 1], q[k][b]]; return p1 + .5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0))); };
      return [c(0), q[2][i] + (q[2][i + 1] - q[2][i]) * f, -c(1)];
    },
  };
}

function valokuva(palaa) { // punainen, keltainen ja vihreä; palaa = [0|1, 0|1, 0|1]
  const c = document.createElement('canvas'); c.width = 96; c.height = 288; const x = c.getContext('2d'); x.fillStyle = '#0b0c0d'; x.fillRect(0, 0, 96, 288);
  [['#ff2a17', '#2b0b08'], ['#ffb01c', '#2b2009'], ['#17f59a', '#07281b']].forEach(([p, s], i) => { const y = 48 + i * 96; x.shadowColor = p; x.shadowBlur = palaa[i] ? 14 : 0; x.fillStyle = palaa[i] ? p : s; x.beginPath(); x.arc(48, y, 37, 0, 7); x.fill(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshBasicMaterial({ map: t, toneMapped: false });
}
const TILAT = { vihrea: [0, 0, 1], keltainen: [0, 1, 0], punainen: [1, 0, 0], punakelta: [1, 1, 0] };

function teeAlue(d, vali, scene, { ajo, satunnainen, kuvat, sedan }) {
  const { t, valot } = ajo, polut = d.polut.map(p => ({ ...teePolku(p, vali), autoja: [], seuraava: 0 })), vuorovali = VALI[+(polut.length > 2)];
  const valit = d.r.map(i => [RISTEYKSET[i].a, RISTEYKSET[i].b]), etaisyys = () => max(0, min(...valit.map(([a]) => a)) - t.s, t.s - max(...valit.map(([, b]) => b)));
  const risteykset = new Map(d.r.map(i => [i, { i, valo: 'vihrea', vaihe: 0, aika: 99, rauha: 0, vuoroja: 1 + max(...polut.flatMap(p => p.portit.filter(g => g.i === i).map(g => g.v))) }]));
  let ryhma = null, naamat = [];

  // suojatiet, viivat ja autojen valot
  function rakenna() {
    ryhma = new THREE.Group(); const p = [], ind = [], v = d.viivat;
    for (let i = 0; i < v.length; i += 7) { const [x0, y0, z0, x1, y1, z1, w] = v.slice(i, i + 7).map(x => x / 100), l = hypot(x1 - x0, y1 - y0), a = (y1 - y0) / l * w / 2, b = -(x1 - x0) / l * w / 2, o = p.length / 3; p.push(x0 - a, z0 + .02, -(y0 - b), x1 - a, z1 + .02, -(y1 - b), x1 + a, z1 + .02, -(y1 + b), x0 + a, z0 + .02, -(y0 + b)); ind.push(o, o + 2, o + 1, o, o + 3, o + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => +(i % 3 === 1)), 3)); g.setIndex(ind);
    const viivat = new THREE.Mesh(g, valaise(new THREE.MeshStandardMaterial({ color: '#c9c8c2', roughness: .9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))); viivat.receiveShadow = true; ryhma.add(viivat);
    const harmaa = valaise(new THREE.MeshStandardMaterial({ color: '#7d8486', roughness: .5, metalness: .3 })), musta = valaise(new THREE.MeshStandardMaterial({ color: '#121415', roughness: .6, side: THREE.DoubleSide })), n = d.tolpat.length;
    const osat = [[new THREE.CylinderGeometry(.05, .05, 3.5, 12), harmaa, [[0, 1.7, -.15]]], [new THREE.BoxGeometry(.34, 1, .2), musta, [[0, 2.95, 0]]], [new THREE.CylinderGeometry(.14, .14, .2, 16, 1, true, Math.PI * .5, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), musta, [-1, 0, 1].map(i => [0, 2.95 + i * .31, .19])]].map(([g, m, k]) => { const o = new THREE.InstancedMesh(g, m, n * k.length); o.castShadow = true; ryhma.add(o); return [o, k]; });
    const O = new THREE.Object3D(), M = new THREE.Matrix4(), naama = new THREE.PlaneGeometry(.31, .93);
    d.tolpat.forEach(([x, y, z, h, i, vuoro], j) => { // h = suunta, johon valo näyttää
      O.position.set(x, z, -y); O.rotation.y = h + Math.PI / 2; O.updateMatrix(); for (const [o, k] of osat) k.forEach((q, e) => o.setMatrixAt(j * k.length + e, M.makeTranslation(...q).premultiply(O.matrix)));
      const f = new THREE.Mesh(naama, kuvat.vihrea); f.position.set(0, 2.95, .101).applyMatrix4(O.matrix); f.rotation.y = O.rotation.y; ryhma.add(f); naamat.push([f, risteykset.get(i), vuoro]);
    });
    for (const [o] of osat) o.computeBoundingSphere(); scene.add(ryhma);
  }

  const pituus = a => TYYPIT[a.tyyppi].L, perat = a => a.p - pituus(a), arvo = l => l[satunnainen() * l.length | 0], kaikki = () => polut.flatMap(p => p.autoja);
  const uusi = (p, v) => { const x = satunnainen(), tyyppi = sedan.valmis && satunnainen() < .14 && !kaikki().some(a => a.tyyppi === SEDAN) ? SEDAN : x < .36 ? 0 : x < .64 ? 1 : x < .88 ? 2 : 3; return { p, v, tyyppi, vari: tyyppi === 3 && satunnainen() < .6 ? '#e4e4e1' : arvo(VARIT), v0: 9.6 + 1.8 * satunnainen(), kierto: 0, a: 0, lapi: -1 }; };
  const ohjattu = r => valot.paalla || r.vuoroja > 1, valo = (r, v) => v === r.vaihe ? r.valo : 'punainen';   // kahden vuoron risteyksessä valot toimivat aina
  function tayta() { // risteykseen tultaessa autoja on jo matkalla; risteyksiin ei synny yhtään
    for (const r of risteykset.values()) Object.assign(r, { valo: 'vihrea', vaihe: satunnainen() * r.vuoroja | 0, aika: VUORO * .6 * satunnainen() });
    for (const q of polut) {
      q.autoja.length = 0; let p = q.pituus - 20 * satunnainen();
      while (p > 8) { const a = uusi(p, 0); if (q.portit.every(g => p < g.viiva - 2 || perat(a) > g.ulos + 1)) { a.v = min(a.v0, q.vauhti(p), ...q.portit.filter(g => p < g.viiva && g.v !== risteykset.get(g.i).vaihe).map(g => sqrt(3 * (g.viiva - 1 - p)))); q.autoja.push(a); } p -= 18 * yovali() - Math.log(1 - .97 * satunnainen()) * vuorovali * yovali() * 8; }
      q.seuraava = 2 + 4 * satunnainen();
    }
  }

  // ratikan uhka portissa g: aika sekunteina, jolloin keula voi olla kaistan kohdalla; 0 = ratikka on sen päällä
  function uhka(g) {
    const s = t.suunta, [m0, m1] = g.ikkuna, d = s > 0 ? m0 - t.s - KEULA : t.s - KEULA - m1; if (s > 0 ? t.s - KEULA > m1 : t.s + KEULA < m0) return Infinity; if (d <= 0) return 0;
    if (t.paate || t.seis > 0) return Infinity; const q = valot.paalla ? valot.seuraava() : null;
    if (q && q.i === g.i && q.tila !== 'nuoli' && t.nopeus ** 2 / 2.6 < q.matka + .5) return Infinity;   // pysähtyy vielä opastimelle
    return (sqrt(t.nopeus ** 2 + 2.4 * d) - t.nopeus) / 1.2;   // voi kiihdyttää 1,2 m/s²
  }
  const varattu = i => polut.some(p => p.portit.some(g => g.i === i && p.autoja.some(a => a.p > g.viiva + .5 && perat(a) < g.ulos)));
  function valovuoro(r, dt) {
    const tarve = valot.paalla && valot.pyytaa(r.i); r.aika += dt; r.rauha = tarve ? 0 : r.rauha + dt;
    const vaihda = v => { r.valo = v; r.aika = 0; };
    if (r.valo === 'vihrea' && (tarve ? r.aika > VIHREA : r.vuoroja > 1 && r.aika > VUORO)) vaihda('keltainen'); else if (r.valo === 'keltainen' && r.aika > KELTAINEN) vaihda('punainen');
    else if (r.valo === 'punainen' && r.rauha > 1.5 && r.aika > (r.vuoroja > 1 ? 1.5 : 3) && (r.vuoroja < 2 || !varattu(r.i))) { r.vaihe = (r.vaihe + 1) % r.vuoroja; vaihda('punakelta'); } else if (r.valo === 'punakelta' && r.aika > PUNAKELTA) vaihda('vihrea');
  }
  const idm = (v, v0, rako, dv) => { const s = RAKO + max(0, v * SEURANTA + v * dv / (2 * sqrt(KIIHDYTYS * JARRUTUS))); return KIIHDYTYS * (1 - (v / v0) ** 4 - (s / max(.1, rako)) ** 2); };
  function liiku(dt) {
    for (const q of polut) {
      let edella = null; const uhat = q.portit.map(g => g.rata ? uhka(g) : Infinity);
      for (const a of q.autoja) {
        const v0 = min(a.v0, q.vauhti(a.p)); let k1 = max(-3, idm(a.v, v0, 1e6, 0)); if (edella) k1 = min(k1, idm(a.v, v0, perat(edella) - a.p, a.v - edella.v));
        const pysahdy = kohta => { const m = max(.02, kohta - a.p), tarve = a.v ** 2 / (2 * m); if (tarve > 1.5 || m < .25) k1 = min(k1, -max(tarve, .4)); else if (m < 6) k1 = min(k1, .9); };   // tasainen jarrutus tasan viivalle
        q.portit.forEach((g, i) => {
          if (perat(a) > g.ulos) return; const matka = g.viiva - a.p, r = risteykset.get(g.i);
          if (matka > -.8) { // ennen pysäytysviivaa
            const v = valo(r, g.v), seis = ohjattu(r) && v !== 'vihrea', ehtii = a.v ** 2 / (2 * max(.1, matka + .4)) < 3.4;
            if (!seis) { if (a.lapi === g.i) a.lapi = -1; } else if (!ehtii && v === 'keltainen') a.lapi = g.i;
            const taynna = edella && perat(edella) < g.ulos + pituus(a) + 2.5 && edella.v < 3;   // risteykseen ei jäädä jonoon
            if ((seis && a.lapi !== g.i) || (taynna && ehtii)) pysahdy(g.viiva - .3);
          }
          if (g.rata && a.p < g.rata[0] - .2) { // ratikka kulkee aina ensin
            const e = g.rata[1] - a.p + pituus(a), aika = (sqrt(a.v ** 2 + 2 * 1.3 * e) - a.v) / 1.3;
            if (uhat[i] < max(aika, e / max(min(a.v, v0), 4)) + 1.2) { const kohta = matka > -.8 && a.v ** 2 / (2 * max(.1, matka + .4)) < 5 ? g.viiva : g.rata[0] - .8; if (a.v ** 2 / (2 * max(.05, kohta + .5 - a.p)) < 9) pysahdy(kohta - .3); }
          }
        });
        a.a = max(-8.5, k1); const v = max(0, a.v + a.a * dt), ds = (a.v + v) / 2 * dt; a.v = v; a.p += ds; a.kierto += ds; edella = a;
      }
      if ((q.seuraava -= dt) < 0) { const viime = q.autoja.at(-1); if (!viime || perat(viime) > 9) { q.autoja.push(uusi(0, min(9, viime?.v ?? 9))); q.seuraava = 1.6 - Math.log(1 - .98 * satunnainen()) * (vuorovali * yovali() - 1.6); } else q.seuraava = .5; }
      while (q.autoja.length && q.autoja[0].p > q.pituus) q.autoja.shift();
    }
  }
  let paalla = false, viime = t.s;
  return {
    d, polut, risteykset, uhka, varattu, etaisyys, get paalla() { return paalla; }, get autoja() { return kaikki(); },
    vapaa(i) { const r = risteykset.get(i); return !paalla || (r.valo === 'punainen' && r.aika > .8 && !varattu(i)); },
    alusta() { paalla = false; for (const q of polut) q.autoja.length = 0; },
    askel(dt, kaytossa) {
      const hyppy = abs(t.s - viime) > 30; viime = t.s;
      if (!kaytossa || etaisyys() > NAKYY) { if (paalla) this.alusta(); if (ryhma) ryhma.visible = false; return false; }
      if (!ryhma) rakenna(); if (!paalla || hyppy) { paalla = true; tayta(); }
      ryhma.visible = true; for (let j = Math.ceil(dt / .05), h = dt / j; j-- > 0;) { for (const r of risteykset.values()) valovuoro(r, h); liiku(h); }
      for (const [f, r, v] of naamat) { const kuva = kuvat[ohjattu(r) ? valo(r, v) : 'pois']; if (f.material !== kuva) f.material = kuva; }
      return true;
    },
    piirto(q, a) { const k = TYYPIT[a.tyyppi], c = a.p - k.L / 2; return { tyyppi: a.tyyppi, vari: a.vari, etu: q.paikka(c + k.xe), taka: q.paikka(c + k.xt), kierto: a.kierto, jarru: a.a < -.5 || a.v < .2 }; },
  };
}

export function teeLiikenne(scene, { ajo, siemen }) {
  const satunnainen = arpa(siemen + 77), kuvat = { ...Object.fromEntries(Object.entries(TILAT).map(([n, l]) => [n, valokuva(l)])), pois: valokuva([0, 0, 0]) }, sedan = { valmis: false }, V = new THREE.Vector3();
  let alueet = [], autot = null, kaytossa = true, haettu = false, kevyt = false;
  function hae() { // kaistat ja sedan haetaan vasta, kun pelin muu lataus on ohi
    haettu = true; fetch(new URL('liikenne.json', import.meta.url)).then(v => { if (!v.ok) throw new Error(`liikenne.json ${v.status}`); return v.json(); }).then(d => { alueet = d.alueet.map(a => teeAlue(a, d.vali, scene, { ajo, satunnainen, kuvat, sedan })); }).catch(e => { console.warn('Muu liikenne ei latautunut', e); });
    lataaSedan().then(() => { sedan.valmis = true; }).catch(() => {});
  }
  ajo.valot.vapaa = i => !kaytossa || (alueet.find(q => q.risteykset.has(i))?.vapaa(i) ?? true);
  return {
    get alueet() { return alueet; }, kytke(x) { kaytossa = x; }, kevenna(x) { kevyt = x; }, get kaytossa() { return kaytossa; }, alusta() { for (const k of alueet) k.alusta(); },
    askel(dt, kamera) { // palauttaa true, kun autoja on näkyvissä
      if (kaytossa && !haettu) hae();
      let nakyy = false, lista = []; for (const k of alueet) if (k.askel(dt, kaytossa)) { nakyy = true; for (const q of k.polut) for (const a of q.autoja) { const [x, y, z] = q.paikka(a.p), e = V.set(x, y, z).distanceTo(kamera.position); if (e < (kevyt ? KEVYT[1] : PIIRTO)) lista.push([e, k, q, a]); } }
      const raja = kevyt ? KEVYT[0] : AUTOJA; if (lista.length > raja) lista = lista.sort((a, b) => a[0] - b[0]).slice(0, raja);
      if (nakyy && !autot) { autot = teeAutot(AUTOJA); scene.add(autot.ryhma); }   // mallit lasketaan vasta, kun niitä tarvitaan
      if (autot) { autot.ryhma.visible = nakyy; if (nakyy) autot.piirra(lista.map(([, k, q, a]) => k.piirto(q, a)), VALO.uYo.value); }
      return nakyy;
    },
    // lähimpien autojen ääni kuuntelijan korvissa: voima 0..1 ja suunta -1..1
    aani(kamera) {
      let voima = 0, pan = 0; for (const k of alueet) if (k.paalla) for (const q of k.polut) for (const a of q.autoja) { const [x, y, z] = q.paikka(a.p - 2), e = V.set(x, y + .5, z).distanceTo(kamera.position); if (e > 150) continue; const g = (.12 + .88 * (a.v / 11) ** 1.6) / (1 + (e / 7) ** 1.7); voima += g * g; pan += g * g * max(-1, min(1, V.applyMatrix4(kamera.matrixWorldInverse).x / (e + 1))); }
      return [min(1, sqrt(voima)), voima ? pan / voima : 0];
    },
  };
}
