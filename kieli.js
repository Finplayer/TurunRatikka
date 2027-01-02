// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Kielet: suomi on lähdekieli, ja englanti haetaan suomenkielisen tekstin perusteella. Pysäkkien ja katujen nimet ovat erisnimiä eivätkä käänny.
//   t('Jarru {0}', 2)   ·   aseta('en')   ·   kunVaihtuu(f): f ajetaan aina, kun kieli vaihtuu   ·   osoitteessa ?lang=en tai ?lang=fi
const EN = {
  // etusivu
  'Turun raitiotie': 'Turku Tram',
  'Aja Turun raitiovaunua selaimessa Satamasta Varissuolle. Reitillä on 11,7 km rataa ja 20 pysäkkiä. Aja itse tai istu kyytiin ja anna automaatin ajaa.': 'Drive a tram through Turku, Finland, in your browser, from the harbour (Satama) to Varissuo: 11.7 km of track and 20 stops. Drive it yourself, or sit back and let the autopilot drive.',
  'Lataa uusin versio': 'Get latest version', 'Sama kuin Ctrl + Shift + R': 'Same as Ctrl + Shift + R',
  Suunta: 'Direction', Varissuolle: 'To Varissuo', Satamaan: 'To Satama', 'Lähtöpysäkki': 'Start from', Kellonaika: 'Time of day',
  'Tämä simulaattori on Turun kaupungista, Turun Raitiotie Oy:stä ja Fölistä riippumaton,': 'This simulator is an', 'epävirallinen': 'unofficial',
  'harrasteprojekti. Simulaattorin reitti, pysäkit, kalusto ja ympäristö voivat poiketa toteutuvasta raitiotiestä. Ajantasaiset tiedot hankkeesta löydät': 'hobby project, independent of the City of Turku, Turun Raitiotie Oy and Föli. The route, stops, trams and surroundings may differ from the real tramway, which has not been built yet. For up-to-date information, see the',
  'Turun raitiotien virallisilta verkkosivuilta': 'official Turku tramway website',
  'Aja itse': 'Drive', 'Jatka ajoa': 'Continue driving', Automaattiajo: 'Autopilot', 'Katsele ratikkaa': 'View the tram',
  'vetoa lisää, jarrua lisää': 'more power, more brake', 'ovet auki ja kiinni, rullaa': 'open and close doors, coast', automaattiajo: 'autopilot', 'vaihda kameraa, soita kelloa': 'change camera, ring the bell',
  viheltele: 'whistle', 'vuorokaudenaika, äänet pois': 'time of day, sound off', 'piilota tai näytä valikot': 'hide or show menus', 'takaisin tähän valikkoon': 'back to this menu',
  'Kuvaa voi kääntää': 'To turn the view,', 'hiirellä vetämällä ja zoomata rullalla.': 'drag with the mouse. Zoom with the wheel.', 'sormella vetämällä ja zoomata kahdella sormella.': 'drag with one finger. Zoom with two.',
  'Reitti, talot ja puut on tehty avoimista aineistoista:': 'The route, buildings and trees are made from open data:', 'aineistot ja lisenssit': 'sources and licences', '. Ratikat ovat omia malleja.': '. The tram models are my own work.',
  'Turun raitiovaunun reitti ja tietoa pelistä': 'About the route and the game', '© 2026 Jalfrez Factory. Kaikki oikeudet pidätetään.': '© 2026 Jalfrez Factory. All rights reserved.', 'Käyttöehdot': 'Terms of use (in Finnish)',
  Asetukset: 'Settings', Palaute: 'Feedback',
  // ratikan valinta ja katselu (esittely.js)
  Ratikka: 'Tram', Moderni: 'Modern', 'Moderni ratikka': 'Modern tram', 'Oma malli: matala lattia ja ovet molemmilla puolilla.': 'My own design: low floor, doors on both sides.',
  'Peliin suunniteltu oma malli. Se ei ole Turun tuleva ratikka.': 'My own design, made for this game. It is not the tram Turku will get.', 'Baselin vihreä ratikka 1980-luvulta. Ovet ovat vain oikealla.': 'A green tram from Basel, built in the 1980s. Doors on the right only.',
  'Baselin ratikka Sveitsistä: moottorivaunu Be 4/4 499 ja perävaunu B4S 1491. Lempinimi tarkoittaa pientä suolakurkkua, koska vaunu on kapea ja vihreä. Turussa se ei ole koskaan ajanut.': 'A tram from Basel, Switzerland: motor car Be 4/4 499 and trailer B4S 1491. The nickname means gherkin, because the tram is narrow and green. It has never run in Turku.',
  Pituus: 'Length', Leveys: 'Width', 'Vaunun osia': 'Sections', 'Telejä': 'Bogies', Ovia: 'Doors', '4 kummallakin puolella': '4 on each side', Lattia: 'Floor', '36 cm kiskosta': '36 cm above the rail', 'kummassakin päässä': 'at both ends', Istumapaikkoja: 'Seats',
  Moottorivaunu: 'Motor car', Sarja: 'Series', '26 vaunua (477–502)': '26 cars (477–502)', 'Perävaunu': 'Trailer', Teho: 'Power output', Huippunopeus: 'Top speed', '6, kaikki oikealla': '6, all on the right', 'vain edessä': 'at the front only', 'Raideleveys Baselissa': 'Track gauge in Basel', '1 000 mm': '1,000 mm',
  '26,8 m': '26.8 m', '2,65 m': '2.65 m', '27,7 m': '27.7 m', '2,20 m': '2.20 m',
  'Avaa ovet': 'Open doors', 'Sulje ovet': 'Close doors', Vilkut: 'Indicators', 'Laske virroitin': 'Lower pantograph', 'Nosta virroitin': 'Raise pantograph', 'Koko ratikka': 'Whole tram', Keula: 'Front', 'Perä': 'Rear', Ovi: 'Door', Teli: 'Bogie', Virroitin: 'Pantograph',
  Kokeile: 'Try', 'Lähikuvat': 'Close-ups', 'Aja tällä ratikalla': 'Drive this tram', 'Ratikkaa ei voitu ladata. Yritä uudelleen.': 'The tram could not be loaded. Try again.',
  // asetukset
  'Äänenvoimakkuus': 'Volume', Grafiikka: 'Graphics', Tarkka: 'High', Kevyt: 'Light', 'Kevyt sopii puhelimeen ja hitaalle koneelle.': 'Light suits phones and slow computers.',
  Katse: 'Looking around', 'Vedä katsetta': 'Drag to look', 'Vedä kuvaa': 'Drag the view', 'Näin katse kääntyy ohjaamossa ja matkustamossa.': 'How dragging turns your view in the cab and on board.',
  Liikennevalot: 'Tram signals', 'Muu liikenne': 'Other traffic', 'Päällä': 'On', Pois: 'Off', Valmis: 'Done',
  // ajonäkymä
  Valikko: 'Menu', Piilota: 'Hide', valikot: 'menus', 'Näytä valikot': 'Show menus', 'Piilota tai näytä valikot (H)': 'Hide or show menus (H)', 'Katu, jolla ratikka kulkee': 'The street the tram is on', 'Oma rata': 'Tram-only track',
  'Pysäkki': 'Stop', 'Napsauta pysäkkiä, niin siirryt sinne': 'Click a stop to go there', 'Valitse pysäkki, niin siirryt sinne': 'Choose a stop to go there', 'Vaihda ajosuunta': 'Change direction', '{0} (pääte)': '{0} (terminus)',
  Ohjaamo: 'Cab', Matkustamo: 'On board', Ulkoa: 'Outside', 'Ylhäältä': 'Above', Vapaa: 'Free', 'Vedä: pyöritä ·': 'Drag: rotate ·', 'Rulla: lähennä ja loitonna · Kaksoisnapsautus: palauta': 'Wheel: zoom · Double-click: reset', 'Kaksi sormea: lähennä ja loitonna': 'Two fingers: zoom',
  Rajoitus: 'Limit', 'Seuraava pysäkki': 'Next stop', Jarru: 'Brake', Rullaa: 'Coast', Veto: 'Power', Ovet: 'Doors', Kello: 'Bell', 'Vihellä': 'Whistle', Alusta: 'Restart',
  'Raitiotien kolmiulotteinen näkymä': '3D view of the tramway', 'Ajon reitti': 'Route', Kamera: 'Camera', 'Ajomittarit ja ohjaimet': 'Gauges and controls', 'Suomeksi': 'Suomeksi', 'In English': 'In English', 'Kieli · Language': 'Language · Kieli',
  Aamu: 'Morning', 'Päivä': 'Day', Ilta: 'Evening', 'Yö': 'Night',
  // ajon viestit
  Rullaus: 'Coasting', 'Veto {0}': 'Power {0}', 'Jarru {0}': 'Brake {0}', 'Veto {0}/4': 'Power {0}/4', 'Jarru {0}/4': 'Brake {0}/4', 'Päätepysäkki': 'Terminus', 'Pysäkillä': 'At stop',
  'Automaattiajo käynnissä. Ota ohjat: Veto tai Jarru.': 'Autopilot is on. To take control: Power or Brake.', 'Lähde liikkeelle: Veto tai W.': 'To set off: Power or W.', 'Veto {0}/4 · ylämäki, lisää vetoa': 'Power {0}/4 · uphill, add more power',
  'Seis-opastin. Odota nuolta.': 'Stop signal. Wait for the arrow.', '{0} · seis-opastin edessä': '{0} · stop signal ahead', 'Laiturilla. Avaa ovet: Ovet tai O.': 'At the platform. To open the doors: Doors or O.', '{0} · laiturin kohdalla': '{0} · at the platform',
  'Ovet sulkeutuvat': 'Doors closing', 'Ovet auki · matkustajia vielä ovella': 'Doors open · passengers still in the doorway', 'Ovet auki · lähtö, kun matkustajat ovat kyydissä': 'Doors open · leaving when everyone is on board', 'Ovet auki · lähtö {0} s': 'Doors open · leaving in {0} s',
  ' · Ovet (O) sulkee, Veto (W) sulkee ja lähtee': ' · Doors (O) closes, Power (W) closes and leaves', 'Ajo päättyi. {0} jäi väliin.': 'End of the line. You missed {0}.', 'Perillä · {0} onnistunutta pysähdystä.': 'You have arrived · {0} successful stops.', ' Seis-opastimen ohi: {0}.': ' Stop signals passed: {0}.',
  'Pysäytä ratikka ensin, sitten ovet aukeavat.': 'Stop the tram first, then the doors will open.', 'Ovet aukeavat vain pysäkin laiturilla.': 'The doors only open at a stop.', 'Ajoit seis-opastimen ohi.': 'You passed a stop signal.',
  'Kuva nyki, joten grafiikka vaihtui kevyeksi. Voit vaihtaa sen takaisin asetuksista.': 'The picture was stuttering, so graphics were switched to Light. You can change this back in Settings.', 'Äänet päällä': 'Sound on', 'Äänet pois': 'Sound off',
  // vaihteet reitin varrella
  'vaihda raidetta ja suuntaa vaihteen kohdalla': 'switch tracks and turn back at a crossover', 'Vaihda raidetta': 'Switch track', 'Peru vaihde': 'Cancel switch', 'Vaihda suunta': 'Turn back',
  'Vaihde käännetty. Raide vaihtuu {0} m päästä.': 'Switch set. The tram changes track in {0} m.', 'Ratikka vaihtaa raidetta.': 'The tram is changing track.', 'Raide vaihtui. Pysäytä ratikka {0} m matkalla.': 'Track changed. Stop the tram within {0} m.',
  'Vaihda suunta: nappi tai E.': 'Turn back: the button or E.', 'Ajosuunta vaihtui: {0}.': 'Direction changed: {0}.', 'Edessä ei ole vaihdetta.': 'There is no crossover ahead.', 'Vaihde on liian lähellä tähän nopeuteen.': 'The crossover is too close at this speed.',
  'Pysäytä ratikka ensin.': 'Stop the tram first.', 'Odota, että ovet sulkeutuvat.': 'Wait for the doors to close.', 'Vaihde käännetty. Ratikka siirtyy viereiselle raiteelle ja voi palata takaisin.': 'Switch set. The tram moves to the other track and can turn back.',
  'Vaihde palautettu. Matka jatkuu suoraan.': 'Switch cancelled. The tram goes straight on.',
  // lataus ja versio
  'Ladataan ratikkaa': 'Loading the tram', 'Rakennetaan kaupunkia': 'Building the city', 'Peliä ei voitu avata. {0}': 'The game could not be opened. {0}', 'Reittiaineisto ({0})': 'Route data ({0})',
  'Versio {0}, {1}': 'Version {0}, {1}', 'Uusi versio on valmis ({0}).': 'A new version is ready ({0}).', 'Päivitä nyt': 'Update now', 'Ladataan…': 'Loading…', 'Yritä uudelleen': 'Try again', 'Uusin versio on nyt käytössä.': 'You now have the latest version.',
  'Palvelin ei vastannut. Yritä hetken päästä tai paina Ctrl + Shift + R.': 'The server did not respond. Try again in a moment or press Ctrl + Shift + R.', 'Ei verkkoyhteyttä. Yritä uudelleen, kun yhteys toimii.': 'No internet connection. Try again when you are back online.',
  // ratikan omat näytöt
  'Päätepysäkki · Ändhållplats': 'Terminus · Päätepysäkki', 'Pysäkki · Hållplats': 'Stop · Pysäkki', 'Seuraava pysäkki · Nästa hållplats': 'Next stop · Seuraava pysäkki', 'PYSÄHTYY · STANNAR': 'STOPPING · PYSÄHTYY', 'Kiitos matkasta': 'Thank you for travelling', 'Määränpää  {0}': 'Destination  {0}',
  'Raja {0}': 'Limit {0}', Auki: 'Open', Liikkuu: 'Moving', Kiinni: 'Closed', Seis: 'Stopped', Ajo: 'Running', 'Ajolanka 750 V': 'Overhead 750 V',
};
const OTSIKKO = { fi: document.title, en: 'Turku Tram – drive a tram in your browser | Jalfrez Factory' }, SIVUT = { 'lahteet.html': 'sources.html', 'tietoa.html': 'about.html' };
const muisti = { lue() { try { return localStorage.getItem('kieli'); } catch { return null; } }, kirjoita(k) { try { localStorage.setItem('kieli', k); } catch { /* ei tallennusta */ } } };
const kuuntelijat = [], tekstit = [], maareet = [], linkit = [];
let nyt = 'fi';

export const kieli = () => nyt;
export const t = (fi, ...a) => (nyt === 'en' ? EN[fi] ?? fi : fi).replace(/\{(\d)\}/g, (_, i) => a[i]);
export const desimaali = s => nyt === 'en' ? s.replace(',', '.') : s;
export const kunVaihtuu = f => { kuuntelijat.push(f); };

// Sivun kiinteät tekstit poimitaan kerran; välilyönnit sanojen ympärillä säilyvät.
{ const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let e; (e = w.nextNode());) { const fi = e.data.trim(); if (Object.hasOwn(EN, fi)) tekstit.push([e, fi, e.data]); } }
for (const e of document.body.querySelectorAll('[title], [aria-label]')) for (const m of ['title', 'aria-label']) { const fi = e.getAttribute(m); if (fi && Object.hasOwn(EN, fi)) maareet.push([e, m, fi]); }
for (const e of document.body.querySelectorAll('a[href]')) { const fi = e.getAttribute('href'); if (SIVUT[fi]) linkit.push([e, fi]); }

const liput = [...document.querySelectorAll('[data-kieli]')];
export function aseta(uusi) {
  nyt = uusi === 'en' ? 'en' : 'fi'; document.documentElement.lang = nyt; document.title = OTSIKKO[nyt];
  for (const [e, fi, alku] of tekstit) e.data = alku.replace(fi, () => t(fi));
  for (const [e, m, fi] of maareet) e.setAttribute(m, t(fi));
  for (const [e, fi] of linkit) e.setAttribute('href', nyt === 'en' ? SIVUT[fi] : fi);
  for (const b of liput) b.setAttribute('aria-pressed', String(b.dataset.kieli === nyt));
  for (const f of kuuntelijat) f();
}
for (const b of liput) b.onclick = () => { muisti.kirjoita(b.dataset.kieli); aseta(b.dataset.kieli); };
{ const o = new URLSearchParams(location.search).get('lang'); aseta(o === 'en' || o === 'fi' ? o : muisti.lue()); }   // oletus on suomi; linkin kieli ei jää muistiin, vain lipun painallus jää
