# Turun raitiotie selaimessa

> Tämä simulaattori on Turun kaupungista, Turun Raitiotie Oy:stä ja Fölistä riippumaton, **epävirallinen** harrasteprojekti. Simulaattorin reitti, pysäkit, kalusto ja ympäristö voivat poiketa toteutuvasta raitiotiestä. Ajantasaiset tiedot hankkeesta löydät [Turun raitiotien virallisilta verkkosivuilta](https://turunraitiotie.fi/).

Aja ratikalla Satamasta Varissuon Kraatarinkadulle tai takaisin: 11,7 km ja 20 pysäkkiä. Voit ajaa itse tai istua kyytiin ja antaa automaatin ajaa. Koko matka kestää automaatilla noin puoli tuntia.

**Pelaa selaimessa: https://finplayer.github.io/TurunRatikka/**

## Käynnistys omalla koneella

```bash
python3 palvele.py
```

Avaa sitten selaimessa http://localhost:8139/. Asennuksia tai kääntämistä ei tarvita.

## Ohjaimet

| Näppäin | Toiminto |
|---|---|
| `W` / `S` | veto / jarru (neljä porrasta, pohjassa pitäminen lisää). Pysäkillä `W` sulkee ovet ja ratikka lähtee |
| `X` | rullaus |
| välilyönti | täysi jarru |
| `A` | automaattiajo päälle ja pois |
| `C` | vaihda kameraa: ohjaamo, matkustamo, ulkoa, ylhäältä, vapaa |
| `K` | soita ratikan kelloa |
| `M` | äänet päälle ja pois |
| `R` | aloita ajo alusta |
| hiiri tai sormi | vedä: käännä kameraa. Rulla tai kaksi sormea: lähennä ja loitonna. Kaksoisnapsautus: palauta |

Pysäytä enintään 3 m:n päähän pysäkin merkistä. Ovet aukeavat, matkustajat vaihtuvat ja ovet sulkeutuvat, kun kaikki ovat päässeet kyytiin.

Selain sallii äänet vasta, kun olet napsauttanut jotain. Pysäkkikuulutus puhutaan, jos laitteessa on oma suomenkielinen ääni; muuten kuuluu pelkkä merkkiääni. Puhelin aloittaa kevyellä grafiikalla, ja peli vaihtaa siihen myös, jos kuva nykii.

Osoitteeseen voi lisätä `?lahto=Kauppatori`, `?suunta=-1` (Varissuolta Satamaan), `?auto=1` ja `?grafiikka=kevyt`.

## Tiedostot

| Tiedosto | Tehtävä |
|---|---|
| `index.html`, `tyyli.css`, `lahteet.html` | sivu, ulkoasu ja aineistojen tiedot |
| `peli.js` | pääohjelma, napit ja kamerat |
| `ajo.js` | radan käyrä, ajaminen, pysähdykset, automaatti |
| `hiiri.js` | kameran ohjaus hiirellä ja sormilla |
| `aanet.js`, `aanilahteet.js` | äänet: ratikka, ovet, matkustajat ja kaupunki, kaikki koodilla laskettuja |
| `matkustajat.js` | matkustajat laitureilla, ovilla ja kyydissä |
| `maisema.js` | kaupunki 500 m:n ruutuina ajon aikana |
| `rakenteet.js` | kiskot, laiturit, sillat, pylväät ja ajolanka |
| `julkisivut.js`, `puut.js`, `kohteet.js`, `taivas.js`, `aineet.js` | talot, puut, tunnetut paikat, taivas ja pinnat |
| `reitti.json`, `kaupunki/` | rata, pysäkit ja kaupunki, tehty avoimista aineistoista |
| `ratikka/` | ratikan malli ja näytöt |
| `lib/` | Three.js |

## Mikä on totta ja mikä arvio

Avoimista aineistoista: linjaus, pysäkkien paikat, talojen paikat, korkeudet ja kattomuodot, kadut, maanpinta, joki ja kaupungin puut.

Arvioita: kiskojen korkeus, laiturit, ajojohto, radan pinta, nopeusrajoitukset, julkisivut, metsien puut, matkustajat ja äänet. Ratikka on oma malli, koska Turun vaunua ei ole vielä valittu.

Aineistot ja lisenssit: [lahteet.html](lahteet.html). Kaupungin ja Maanmittauslaitoksen aineistot ovat [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fi), Three.js MIT ja Archivo-kirjasin SIL OFL 1.1.
