// Käsin mallinnetut tunnistettavat talot. Talon id on myös tiedostossa koe/merkkitalot.json, jolloin kaupunkimallin versio jää pois ruudusta.
import * as keskusta from './keskusta.js';
import * as kirkko from './kirkko.js';
import * as taidemuseo from './taidemuseo.js';

export const MERKKITALOT = [keskusta, kirkko, taidemuseo];
