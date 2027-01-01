// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Uusin versio: selain voi pitää vanhat tiedostot muistissaan. Nappi hakee ne palvelimelta uudelleen ja käynnistää sivun (sama kuin Ctrl + Shift + R).
// Julkaistaessa: sama numero tiedostoon versio.json ja index.html:n kohtaan data-versio.
import { kieli, kunVaihtuu, t } from './kieli.js';
performance.setResourceTimingBufferSize?.(3000);
const $ = id => document.getElementById(id), oma = Number(document.documentElement.dataset.versio), napit = [$('bpaivita'), $('lpaivita')];
const muisti = { lue: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, kirjoita: (k, v) => { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { /* muisti estetty */ } } };
const paiva = s => kieli() === 'en' ? s.replace(/^(\d+)\.(\d+)\.(\d+)$/, (_, p, k, v) => `${p} ${'January February March April May June July August September October November December'.split(' ')[k - 1]} ${v}`) : s, omapvm = $('ptila').textContent.split(', ')[1];
// viesti ja nappien teksti funktioina, jotta ne voi kirjoittaa uudelleen kielen vaihtuessa
let uusin = oma, haussa = false, viesti = () => t('Versio {0}, {1}', oma, paiva(omapvm)), nappi = null;
const kirjoita = () => { $('ptila').textContent = viesti(); if (nappi) for (const b of napit) b.textContent = t(nappi); };
const kerro = (v, n) => { viesti = v; if (n) nappi = n; kirjoita(); };

async function tarkista() {
  try {
    const r = await fetch('versio.json', { cache: 'no-store' }); if (!r.ok || haussa) return;
    const v = await r.json(); uusin = Number(v.versio); if (!(uusin > oma) || muisti.lue('haettu') === String(uusin)) return;
    $('paivitys').classList.add('uusi'); kerro(() => t('Uusi versio on valmis ({0}).', paiva(v.pvm)), 'Päivitä nyt');
  } catch { /* ei verkkoa: peli toimii ilman tarkistusta */ }
}

// Yksi tiedosto: kolme yritystä, koska lyhyt katko tai palvelimen ruuhka menee yleensä heti ohi.
async function hae(u) {
  for (let k = 0; ; k++) {
    try { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error(`${u}: ${r.status}`); await r.arrayBuffer(); return; }
    catch (e) { if (k === 2) throw e; await new Promise(ok => setTimeout(ok, 700 * (k + 1))); }
  }
}

async function paivita() {
  if (haussa) return; haussa = true; for (const b of napit) b.disabled = true; kerro(viesti, 'Ladataan…');
  const omat = performance.getEntriesByType('resource').map(e => e.name.split('#')[0]).filter(u => u.startsWith(location.origin + '/') && !u.includes('versio.json'));
  // Kuusi kerrallaan. Sivu ja koodi on saatava uutena (muuten vanha ja uusi menisivät sekaisin); puuttuva kaupungin ruutu tai kuva haetaan sivun käynnistyessä.
  const jono = [...new Set([location.href.split('#')[0], ...omat])], tarkea = u => /\/$|\.(html|js|css|json)$/.test(u.split('?')[0]); let virhe = null;
  await Promise.all(Array.from({ length: 6 }, async () => { for (let u; !virhe && (u = jono.shift());) try { await hae(u); } catch (e) { console.warn(e); if (tarkea(u)) virhe = e; } }));
  if (!virhe) { muisti.kirjoita('haettu', String(uusin)); muisti.kirjoita('kerro', '1'); location.reload(); return; }
  haussa = false; for (const b of napit) b.disabled = false; const verkko = navigator.onLine;
  kerro(() => t(verkko ? 'Palvelin ei vastannut. Yritä hetken päästä tai paina Ctrl + Shift + R.' : 'Ei verkkoyhteyttä. Yritä uudelleen, kun yhteys toimii.'), 'Yritä uudelleen');
}

for (const b of napit) b.onclick = paivita;
if (muisti.lue('kerro')) { muisti.kirjoita('kerro', null); viesti = () => t('Uusin versio on nyt käytössä.'); }
kunVaihtuu(kirjoita); kirjoita();
tarkista(); setInterval(tarkista, 6e5); addEventListener('visibilitychange', () => { if (!document.hidden) tarkista(); });
