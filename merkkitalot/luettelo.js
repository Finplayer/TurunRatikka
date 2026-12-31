// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Käsin mallinnetut tunnistettavat talot. Talon id on myös tiedostossa koe/merkkitalot.json, jolloin kaupunkimallin versio jää pois ruudusta.
import * as kioski from './kioski.js';
import * as kirkko from './kirkko.js';
import * as taidemuseo from './taidemuseo.js';
import * as thaikioski from './thaikioski.js';
import { taloryhma } from './taloryhma.js';

export const MERKKITALOT = [
  taloryhma('keskusta', [20, 100]),     // Kauppatori ja Eerikinkatu: koe/tee_merkkitalot.py
  taloryhma('asema', [-694, 409]),      // rautatieasema: koe/tee_asema_ja_suurtori.py
  taloryhma('suurtori', [560, 20]),     // vanha raatihuone, Brinkkala, Hjeltin talo, Katedralskolan ja Uudenmaankatu 1
  taloryhma('kupittaa', [1700, -130]),  // Joukahaisenkadun talot: koe/tee_kupittaa.py
  taloryhma('varissuo', [5120, -870]),  // Varissuon ostoskeskus ja tornitalo: koe/tee_varissuo.py
  kirkko, taidemuseo, kioski, thaikioski,
];
