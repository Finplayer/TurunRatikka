// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Linnut: lokki ja naakka kävelevät, nokkivat, levittävät siipensä, lentävät kaarta ja laskeutuvat. Lisäksi Kauppatorin lokit.
import * as THREE from 'three';
import { elainmalli, maavarjo } from './elainmallit.js';
import { LINTUPAIKAT, POLUT } from './elainpolut.js';
import { VALO } from './valot.js';

const { sin, cos, max, min, abs, PI, hypot, atan2 } = Math, kohti = (a, b, k) => a + (b - a) * min(1, k), rajaa = (v, a, b) => max(a, min(b, v));
let siipiaine = null;

// korkeus(x, z) = maan pinta pelin akseleissa
export function teeLintu(laji, aine, korkeus, satu) {
  const M = elainmalli(laji), ryhma = new THREE.Group(), keho = new THREE.Group(), K = M.jalkaPaikka[1], v = new THREE.Vector3(), p = ryhma.position;
  if (!siipiaine) { siipiaine = aine.clone(); siipiaine.side = THREE.DoubleSide; siipiaine.onBeforeCompile = aine.onBeforeCompile; siipiaine.customProgramCacheKey = aine.customProgramCacheKey; }
  const osa = (isa, geo, a, x, y, z) => { const m = new THREE.Mesh(geo, a); m.position.set(x, y, z); m.castShadow = true; isa.add(m); return m; };
  const varjo = maavarjo(M.kork * 1.25, M.kork * .55, .008); ryhma.add(varjo, keho); keho.position.y = K; osa(keho, M.runko, aine, 0, -K, 0);
  const siivet = [1, -1].map(m => { const g = new THREE.Group(); g.position.set(M.hartia[0], M.hartia[1] - K, m * M.hartia[2]); g.scale.z = m; keho.add(g); const s = osa(g, M.sisa, siipiaine, 0, 0, 0), u = osa(s, M.ulko, siipiaine, 0, 0, M.sisa.attributes.position.getZ(M.sisa.attributes.position.count - 1)); return { g, s, u }; });
  const jalat = [1, -1].map(m => osa(ryhma, M.jalka, aine, M.jalkaPaikka[0], K, m * M.jalkaPaikka[2]));
  const L = { laji, ryhma, p, tila: 'maa', kohde: null, vauhti: M.kavely, katso: null, nokkii: 0, levitys: 0, odotus: satu() * 3, paikka: null };
  let kulma = satu() * 6.28, w = satu() * 6, askel = 0, auki = 0, pitch = 0, kallistus = 0, aika = satu() * 9, kaarto = null, liu = 0, nosto = 0;
  Object.assign(L, {
    aseta(x, y, z, vx = 0, vz = 0) { p.set(x, y ?? korkeus(x, z), z); v.set(vx, 0, vz); if (vx || vz) kulma = atan2(-vz, vx); },
    kavele(x, z, vauhti = M.kavely) { L.kohde = [x, z]; L.vauhti = vauhti; },
    lenna(x, z, sade, kork, puoli = 1) { kaarto = { x, z, sade, kork, puoli }; if (L.tila === 'maa') { nosto = 1.1; v.set(cos(kulma) * 1.5, 2.4, -sin(kulma) * 1.5); } L.tila = 'lento'; L.kohde = null; L.nokkii = 0; },
    laskeudu(x, z) { L.tila = 'lasku'; L.paikka = [x, z]; L.kohde = null; },
    maahan(x, z) { L.tila = 'maa'; L.kohde = null; L.aseta(x, null, z); v.set(0, 0, 0); auki = 0; },
    askel(dt) {
      aika += dt; let kaanny = null, vauhti = 0, haluttuPitch = 0, avaa = L.levitys, isku = 0;
      if (L.tila === 'maa') {
        if (L.kohde) {
          const dx = L.kohde[0] - p.x, dz = L.kohde[1] - p.z, m = hypot(dx, dz); vauhti = min(L.vauhti, m / max(dt, .001));
          if (m < .03) { L.kohde = null; vauhti = 0; } else { kaanny = atan2(-dz, dx); p.x += dx / m * vauhti * dt; p.z += dz / m * vauhti * dt; }
        }
        if (!L.kohde && L.katso) kaanny = atan2(-(L.katso[1] - p.z), L.katso[0] - p.x);
        const hyppy = vauhti > 1 || (laji === 'naakka' && vauhti > .7); askel += vauhti * dt / (hyppy ? .34 : .2) * PI;
        p.y = korkeus(p.x, p.z) + (hyppy ? .07 * abs(sin(askel)) : 0); if (hyppy) avaa = max(avaa, .6);
        if (L.nokkii > 0) { L.nokkii -= dt; haluttuPitch = -.95 - .3 * sin(aika * 11); } else haluttuPitch = L.levitys > .3 ? -.25 : .05 * sin(askel * 2) * min(1, vauhti * 3);
        const h = vauhti > .02 ? (hyppy ? .35 : .55) * sin(askel) : 0; jalat[0].rotation.z = h; jalat[1].rotation.z = hyppy ? h : -h; isku = avaa > .3 ? .35 : 0; kallistus = kohti(kallistus, 0, dt * 8);
      } else {
        const V = M.nopeus; let dx, dy, dz, n = V, k = 1.5; nosto = max(0, nosto - dt);
        if (L.tila === 'lento') {
          const a = atan2(p.z - kaarto.z, p.x - kaarto.x) + kaarto.puoli * .7; dx = kaarto.x + cos(a) * kaarto.sade - p.x; dz = kaarto.z + sin(a) * kaarto.sade - p.z; dy = rajaa((kaarto.kork + sin(aika * .5) * 1.2 - p.y) * .8, -2.5, 2.6); const m = hypot(dx, dz) || 1; dx *= n / m; dz *= n / m;
        } else {
          const maa = korkeus(...L.paikka); dx = L.paikka[0] - p.x; dz = L.paikka[1] - p.z; const m = hypot(dx, dz) || .001; n = rajaa(m * .95, min(m * 4, .8), V); dx *= n / m; dz *= n / m; dy = rajaa((maa + min(m * .5, 13) - p.y) * (m < 2 ? 2.2 : 1.1), -4, 2.5); k = m < 9 ? 4 : 2;
          if (m < .3 && p.y - maa < .1) { L.maahan(p.x, p.z); L.odotus = .5 + satu() * 2; auki = 1; }
        }
        if (L.tila !== 'maa') {
          const e = min(1, dt * k); v.x += (dx - v.x) * e; v.y += (dy - v.y) * min(1, dt * 3); v.z += (dz - v.z) * e; p.addScaledVector(v, dt); p.y = max(p.y, korkeus(p.x, p.z) + .02);
          kaanny = atan2(-v.z, v.x); const hidas = 1 - min(1, hypot(v.x, v.z) / (V * .7)); haluttuPitch = .55 * hidas + (nosto > 0 ? .3 : 0) + rajaa(v.y * .06, -.3, .3); avaa = 1;
          liu = kohti(liu, laji === 'lokki' && nosto <= 0 && hidas < .3 && v.y < .8 && sin(aika * .9) > -.25 ? 1 : 0, dt * 3); isku = (.62 + .35 * hidas + (nosto > 0 ? .3 : 0)) * (1 - .88 * liu); jalat.forEach(j => { j.rotation.z = kohti(j.rotation.z, hidas > .4 ? .3 : -1.35, dt * 6); });
        }
      }
      let ero = 0; if (kaanny !== null) { ero = atan2(sin(kaanny - kulma), cos(kaanny - kulma)); kulma += ero * min(1, dt * (L.tila === 'maa' ? 9 : 5)); }
      if (L.tila !== 'maa') kallistus = kohti(kallistus, rajaa(-ero * 1.6, -.7, .7), dt * 4);
      pitch = kohti(pitch, haluttuPitch, dt * (L.nokkii > 0 ? 16 : 7)); auki = kohti(auki, avaa, dt * 9); w += dt * 2 * PI * M.taajuus * (L.tila === 'maa' ? 1.2 : 1 - .5 * liu);
      ryhma.rotation.y = kulma; keho.rotation.set(kallistus, 0, pitch, 'YZX'); varjo.visible = L.tila === 'maa';
      const lepo = L.tila === 'maa' ? .75 : .12;
      for (const { g, s, u } of siivet) { g.visible = auki > .04; s.scale.z = max(.05, auki); s.rotation.x = -(lepo * auki + isku * sin(w)); u.rotation.x = -(L.tila === 'maa' ? -.5 * auki : -.1) - isku * .75 * sin(w - .9); s.rotation.y = (1 - auki) * .9; }
    },
  });
  return L;
}

// Lokkeja ja naakkoja keskustassa. Kauppatorin kulma radan vieressä on mitattu käsin, muut paikat ovat tiedostossa elainpolut.js.
const TORI = { m: 3990, tori: true, keski: [56, 80], lajit: ['lokki', 'naakka'], paikat: [[54.1, 62.8], [60.6, 67.7], [56.3, 74.3], [51.9, 79.7], [58.4, 84], [54.1, 92.7], [60.6, 97]] };
function teeParvi({ scene, satu, aina, aine, aani, korkeus }, T) {
  let linnut = [], arvottu = false; const [kx, kz] = [T.keski[0], -T.keski[1]], pohja = T.paikat[0][2] ?? 5.4;
  const maa = (x, z) => { if (T.tori) return korkeus(x, -z) ?? 5.4; let d = 1e9, h = pohja; for (const p of T.paikat) { const e = hypot(p[0] - x, p[1] + z); if (e < d) { d = e; h = p[2]; } } return h; };
  const h = T.tori ? 1.2 : .5, hajonta = q => q + (satu() * 2 - 1) * h, paikka = () => { const [x, y] = T.paikat[satu() * T.paikat.length | 0]; return [hajonta(x), -hajonta(y)]; };
  const kaarra = L => { L.lenna(kx, kz, T.tori ? 12 + satu() * 9 : 6 + satu() * 3, pohja + 9 + satu() * 6, satu() < .5 ? 1 : -1); L.odotus = 9 + satu() * 14; };
  function poista() { for (const L of linnut) scene.remove(L.ryhma); linnut = []; }
  return {
    get lokit() { return linnut; },
    alusta() { poista(); arvottu = false; },
    askel(dt, s, nopeus = 0) {
      const e = abs(s - T.m); if (e > 270) { if (linnut.length) poista(); arvottu = false; return false; }
      if (e < 210 && !arvottu && korkeus(kx, -kz) !== undefined) {
        arvottu = true; const yo = VALO.uYo.value > .6;
        if (aina || satu() < (yo ? .08 : T.kentta ? .55 : .9)) for (let i = 0, n = 3 + (satu() * 3 | 0); i < n; i++) {
          const laji = T.lajit[i % T.lajit.length], L = teeLintu(laji, aine, maa, satu), q = paikka(); scene.add(L.ryhma); linnut.push(L);
          if (i === 1 || i === 4) { L.aseta(kx + (T.tori ? 16 : 7), pohja + 11, kz, 0, 7); L.tila = 'lento'; kaarra(L); } else { L.maahan(...q); L.odotus = 1 + satu() * 5; }
          L.maassa = 14 + satu() * 26;
        }
      }
      for (const L of linnut) {
        L.odotus -= dt;
        if (T.kentta && L.tila === 'maa' && nopeus > 3 && e < 62 && satu() < dt * .9) { kaarra(L); aani(`${L.laji}${1 + (satu() * 3 | 0)}`, .3, L.p.toArray()); continue; }   // parvi nousee siivilleen ratikan edestä
        if (L.tila === 'lento' && L.odotus < 0) { L.laskeudu(...paikka()); L.maassa = 14 + satu() * 26; }
        if (L.tila === 'maa') {
          L.maassa -= dt;
          if (L.maassa < 0) { kaarra(L); if (satu() < .6) aani(`${L.laji}${1 + (satu() * 3 | 0)}`, .3, L.p.toArray()); }
          else if (!L.kohde && L.odotus < 0) { L.odotus = 1 + satu() * 3; if (satu() < .35) L.nokkii = .5 + satu(); else { const [x, z] = paikka(), m = min(1, 3.5 / max(.1, hypot(x - L.p.x, z - L.p.z))); L.kavele(L.p.x + (x - L.p.x) * m, L.p.z + (z - L.p.z) * m); } }
        }
        L.askel(dt);
      }
      return linnut.length > 0;
    },
  };
}
// Parvia myös keskustan ulkopuolella: eläinreittien pisteet on mitattu vapaiksi, joten linnut käyttävät samoja kohtia.
const KENTAT = [255, 785, 1565, 2634, 5735, 6758, 7773, 8323, 9378, 10038, 10993].map(m => {
  const q = POLUT.find(p => p.m === m).pisteet, k = q.length >> 1, paikat = q.slice(k - 9, k + 10).filter((_, i) => i % 2 === 0);
  return { m, kentta: true, keski: q[k], lajit: m < 1000 ? ['lokki', 'naakka'] : ['naakka'], paikat };
});
export function teeTorilokit(osat) {
  const parvet = [TORI, ...LINTUPAIKAT, ...KENTAT].map(T => teeParvi(osat, T));
  return { parvet, get lokit() { return parvet.flatMap(p => p.lokit); }, alusta() { for (const p of parvet) p.alusta(); }, askel(dt, s, nopeus) { let n = false; for (const p of parvet) if (p.askel(dt, s, nopeus)) n = true; return n; } };
}
