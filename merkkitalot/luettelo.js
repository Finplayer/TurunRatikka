// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Käsin mallinnetut tunnistettavat talot. Talon id on myös tiedostossa koe/merkkitalot.json, jolloin kaupunkimallin versio jää pois ruudusta.
import * as kioski from './kioski.js';
import * as kirkko from './kirkko.js';
import * as satamakentta from './satamakentta.js';
import * as satamalaiva from './satamalaiva.js';
import * as taitokampus from './taitokampus.js';
import * as taidemuseo from './taidemuseo.js';
import * as terminaali from './terminaali.js';
import * as thaikioski from './thaikioski.js';
import * as vipusenaukio from './vipusenaukio.js';
import { satamapiha } from './satamapiha.js';
import { satamaviivat } from './satamaviivat.js';
import { taloryhma } from './taloryhma.js';

export const MERKKITALOT = [
  taloryhma('keskusta', [20, 100]),     // Kauppatori ja Eerikinkatu: koe/tee_merkkitalot.py
  taloryhma('asema', [-694, 409]),      // rautatieasema: koe/tee_asema_ja_suurtori.py
  taloryhma('humalisto', [-340, 45]),  // Humalistonkadun talot radan vieressä: koe/tee_lahitalot.py
  taloryhma('eerikinkatu', [60, 60]),   // kauppahalli, KOP-kolmio ja muut Kauppatorin seudun talot: koe/tee_lahitalot.py
  taloryhma('itaranta', [390, 290]),    // Eerikinkadun itäpää: koe/tee_lahitalot.py
  taloryhma('suurtori', [560, 20]),     // vanha raatihuone, Brinkkala, Hjeltin talo, Katedralskolan ja Uudenmaankatu 1
  taloryhma('kupittaa', [1700, -130]),  // Joukahaisenkadun talot: koe/tee_kupittaa.py
  taloryhma('tyks', [1390, 200]),        // TYKSin sairaalat ja Medisiina: koe/tee_tyks.py
  taloryhma('varissuo', [5120, -870]),  // Varissuon ostoskeskus ja tornitalo: koe/tee_varissuo.py
  taloryhma('linna', [-2054, -1646]),   // Turun linna: koe/tee_linna.py
  taloryhma('satamatalot', [-2405, -1730]),   // hotelli Seaport, vanhat terminaalit ja Linnankadun pään talot: koe/tee_satamatalot.py
  // radan viereiset talot itään päin: koe/tee_lahitalot_ita.py
  taloryhma('ita_tuomiokirkko', [597, 119]),
  taloryhma('ita_hameenkatu', [1202, 216]),
  taloryhma('ita_varissuo_ita', [4805, -309]),
  // satamapään radan viereiset talot: koe/tee_lahitalot_lansi.py
  taloryhma('lansi_herttuankulma', [-2041, -862]),
  taloryhma('lansi_kirstinpuisto', [-1488, -102]),
  taloryhma('lansi_vanha_asema', [-789, 320]),
  kirkko, taidemuseo, kioski, thaikioski,
  taitokampus, vipusenaukio,            // Taitokampuksen pysäkki: talo, aukio ja portaat
  terminaali, satamalaiva, satamakentta, ...[[-2250, -1250], [-2750, -1250], [-2750, -1750], [-2250, -1750]].map(satamaviivat), ...[[-2250, -1250], [-2250, -1750]].map(satamapiha),
];
