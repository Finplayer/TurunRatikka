# Turun raitiotie selaimessa

> Tämä simulaattori on Turun kaupungista, Turun Raitiotie Oy:stä ja Fölistä riippumaton, **epävirallinen** harrasteprojekti. Simulaattorin reitti, pysäkit, kalusto ja ympäristö voivat poiketa toteutuvasta raitiotiestä. Ajantasaiset tiedot hankkeesta löydät [Turun raitiotien virallisilta verkkosivuilta](https://turunraitiotie.fi/).

Aja ratikalla Satamasta Varissuon Kraatarinkadulle tai takaisin: 11,8 km ja 20 pysäkkiä. Voit ajaa itse tai istua kyytiin ja antaa automaatin ajaa. Koko matka kestää automaatilla noin puoli tuntia.

**Pelaa selaimessa: https://finplayer.github.io/TurunRatikka/**

Tekijä: **Jalfrez Factory**. © 2026, kaikki oikeudet pidätetään ([LICENSE](LICENSE)).

## Käynnistys omalla koneella

```bash
python3 palvele.py
```

Avaa sitten selaimessa http://localhost:8139/. Asennuksia tai kääntämistä ei tarvita.

## Ohjaimet

| Näppäin | Toiminto |
|---|---|
| `W` / `S` | veto / jarru (neljä porrasta, pohjassa pitäminen lisää). Pysäkillä `W` sulkee ovet ja ratikka lähtee |
| `O` | ovet auki ja kiinni, kun ratikka seisoo laiturilla |
| `X` | rullaus |
| välilyönti | täysi jarru |
| `A` | automaattiajo päälle ja pois |
| `C` | vaihda kameraa: ohjaamo, matkustamo, ulkoa, ylhäältä, vapaa |
| `K` | soita ratikan kelloa |
| `M` | äänet päälle ja pois |
| `H` | piilota tai näytä valikot |
| `T` | vuorokaudenaika: aamu, päivä, ilta, yö |
| `Esc` | etusivun valikko; ajo jää odottamaan |
| `R` | aloita ajo alusta |
| hiiri tai sormi | vedä: käännä kameraa. Rulla tai kaksi sormea: lähennä ja loitonna. Kaksoisnapsautus: palauta |

Pysäytä laiturin kohdalle (enintään 8,5 m merkistä) ja avaa ovet näppäimellä `O`. Automaattiajo avaa ovet itse. Matkustajat vaihtuvat ja ovet sulkeutuvat, kun kaikki ovat päässeet kyytiin.

Selain sallii äänet vasta, kun olet napsauttanut jotain. Pysäkkikuulutus puhutaan, jos laitteessa on oma suomenkielinen ääni; muuten kuuluu pelkkä merkkiääni. Puhelin aloittaa kevyellä grafiikalla, ja peli vaihtaa siihen myös, jos kuva nykii.

Ajon aikana pysäkkiä voi vaihtaa kartan alta valikosta tai napsauttamalla kartan pistettä.

Etusivulla valitaan ratikka, suunta, lähtöpysäkki, kellonaika ja grafiikka. Illalla ja yöllä syttyvät katuvalot, ikkunat, pysäkit ja ratikan valot. Ratikka, kellonaika ja grafiikka jäävät selaimen muistiin.

Etusivun katselunappi näyttää valitun ratikan tiedot. Siinä voi avata ovet, katsella ratikkaa läheltä, liikuttaa virroitinta ja kokeilla vilkkuja.

Osoitteeseen voi lisätä `?lahto=Kauppatori`, `?suunta=-1` (Varissuolta Satamaan), `?aika=yo` (tai `aamu`, `paiva`, `ilta`), `?auto=1`, `?grafiikka=kevyt`, `?ratikka=cornichon` (tai `moderni`) ja `?elaimet=1` (kaikki eläimet näkyvät aina).

## Kieli

Etusivun lipuista valitaan suomi tai englanti, ja valinta muistetaan. Oletus on suomi. Osoite `?lang=en` avaa pelin suoraan englanniksi. Pysäkkien ja katujen nimet ovat aina suomeksi.

## Versio

Etusivulla lukee version numero. Peli tarkistaa kymmenen minuutin välein, onko uudempi julkaistu, ja "Lataa uusin versio" hakee tiedostot palvelimelta uudelleen. Julkaistaessa sama numero ja päivä kirjoitetaan tiedostoon `versio.json` ja `index.html`:ään (`data-versio` ja versiorivi).

## Tiedostot

| Tiedosto | Tehtävä |
|---|---|
| `index.html`, `tyyli.css`, `lahteet.html`, `tietoa.html` | sivu, ulkoasu, aineistojen tiedot ja tietoa pelistä |
| `versio.js`, `versio.json` | version numero ja uusimman version lataus |
| `kieli.js` | suomi ja englanti: sanasto ja liput; uusi teksti kirjoitetaan koodiin muodossa `T('…')` ja lisätään sanastoon |
| `about.html`, `sources.html` | tieto- ja lähdesivu englanniksi |
| `peli.js` | pääohjelma, etusivu, napit ja kamerat |
| `valot.js` | yövalot: katuvalot, pysäkit, ajovalot ja valaistut rakennukset |
| `ajo.js` | radan käyrä, ajaminen, pysähdykset, automaatti |
| `hiiri.js` | kameran ohjaus hiirellä ja sormilla |
| `aanet.js`, `aanilahteet.js` | äänet: ratikka, ovet, matkustajat ja kaupunki, kaikki koodilla laskettuja |
| `elaimet.js`, `elainmallit.js`, `elainpolut.js` | kettu, rusakko ja rotta: käytös, mallit ja kulkureitit |
| `jalankulkijat.js`, `jalankulkijat.json` | jalankulkijat 56 suojatiellä: odottavat ratikkaa ja autoja, ylittävät kadun ja jatkavat matkaa |
| `liikenne.js`, `liikenne.json`, `autot.js`, `autot/` | autot ja bussit: kaistat, valot, väistäminen, mallit ja bussien linjakyltit (Fölin avoin aikatauluaineisto, CC BY 4.0) |
| `opastimet.js` | ratikan liikennevalot 13 risteyksessä; toiminta on tiedostossa `ajo.js` |
| `linnut.js`, `rottakohtaus.js` | Kauppatorin lokit sekä rotta raiteella ja siitä riitelevät lokit ja naakat |
| `merkkitalot/` | käsin tehdyt tunnistettavat rakennukset, myös grillikioski ja thairuokakioski |
| `matkustajat.js` | matkustajat laitureilla, ovilla ja kyydissä; suuttuvat, kun pysäkki ajetaan ohi |
| `hahmo.js` | ihmisen muoto, vaatteet, kasvot ja asennot (tarkka läheltä, kevyt kaukaa) |
| `huudot.js` | huudot ja viheltely, koodilla laskettuja |
| `tahdet.js` | oikeat tähdet Tycho-2-luettelosta |
| `maisema.js` | kaupunki 500 m:n ruutuina ajon aikana |
| `rakenteet.js` | kiskot, laiturit, sillat, pylväät ja ajolanka |
| `julkisivut.js`, `puut.js`, `kohteet.js`, `taivas.js`, `aineet.js` | talot, puut, tunnetut paikat, taivas ja pinnat |
| `reitti.json`, `kaupunki/` | rata, pysäkit ja kaupunki, tehty avoimista aineistoista |
| `ratikka/` | modernin ratikan malli ja näytöt |
| `cornichon/` | Baselin Cornichon (Be 4/4) ja perävaunu; ladataan vasta, kun se valitaan |
| `esittely.js` | ratikoiden tiedot ja tarkastelu etusivulla |
| `piiput.js`, `pensaat.js` | savupiiput ja Taitokampuksen pensaat |
| `sorsat.js` | sinisorsat Aurajoessa |
| `kampussilta.js`, `portaat.js` | Joukahaisensilta, Taitokampuksen pysäkki ja portaat |
| `lib/` | Three.js |

## Mikä on totta ja mikä arvio

Avoimista aineistoista: linjaus, pysäkkien paikat, talojen paikat, korkeudet ja kattomuodot, kadut, maanpinta, joki ja kaupungin puut.

Arvioita: kiskojen korkeus, laiturit, ajojohto, radan pinta, nopeusrajoitukset, julkisivut, metsien puut, matkustajat, äänet ja yövalaistus (katuvalojen paikat ovat kaupungin aineistosta, ikkunat ja Kauppatorin valo arvioita). Moderni ratikka on oma malli, koska Turun vaunua ei ole vielä valittu. Cornichon on mallinnettu Baselin oikeasta ratikasta valokuvien ja piirrosten mukaan; se ei ole koskaan ajanut Turussa.

## Tekijä ja käyttöehdot

© 2026 Jalfrez Factory. Kaikki oikeudet pidätetään. Peliä saa pelata ilmaiseksi ja siihen saa linkittää. Koodia, malleja tai peliä ei saa julkaista uudelleen eikä esittää omana työnään ilman lupaa. Koko teksti: [LICENSE](LICENSE).

Muiden aineistoilla on omat lisenssinsä: [lahteet.html](lahteet.html). Kaupungin, Maanmittauslaitoksen ja Fölin aineistot ovat [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fi), Three.js MIT ja Archivo-kirjasin SIL OFL 1.1.
