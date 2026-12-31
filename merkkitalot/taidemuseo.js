// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
import { Kasa, PINTA } from '../aineet.js';

export const id = '572266', keski = [-208, 417];

/*
 * Turun taidemuseo, Aurakatu 26. Pohja ja kattolinjat Turun kaupunkitietomallista,
 * LOD2, kohde 572266, CC BY 4.0.
 * https://avoindata.suomi.fi/data/fi/dataset/turun-kaupungin-kaupunkitietomalli
 * Julkisivun viitteet: Markus Koljonen, CC BY-SA 3.0, ja Tn.kuvat, CC BY-SA 4.0.
 * https://commons.wikimedia.org/wiki/File:Turku_Museum_of_Art.jpg
 * https://commons.wikimedia.org/wiki/File:Turun_taidemuseo_kirkkaana_talvip%C3%A4iv%C3%A4n%C3%A4.jpg
 */

const ORIGO = [-209.2, 417.2];
const KULMA = Math.atan2(.564, .826);
const C = Math.cos(KULMA), S = Math.sin(KULMA);
const P = (u, v, h) => [ORIGO[0] + C * u + S * v, h, -ORIGO[1] - S * u + C * v];
const GRANIITTI = '#927e74', LISTA = '#aa968a', SAUMA = '#7a6963', PELTI = '#8398a4', LASI = '#344752';
const AINE = [[GRANIITTI, PINTA.kivimuuri], [PELTI, PINTA.pelti], ['#747a7a', PINTA.graniitti]];
const TORNIKIVI = ['#9e8a7f', PINTA.kivimuuri];
const TASANNE = 35.74;

function runko(k) {
  const lue = s => new DataView(Uint8Array.from(atob(s), a => a.charCodeAt(0)).buffer);
  const pisteet = lue(PISTEET), kolmiot = lue(KOLMIOT);
  function piste(i) {
    return [
      ORIGO[0] + pisteet.getInt16(6 * i, true) / 100,
      pisteet.getInt16(6 * i + 4, true) / 100,
      -ORIGO[1] - pisteet.getInt16(6 * i + 2, true) / 100,
    ];
  }
  for (let i = 0; i < kolmiot.byteLength; i += 8) {
    const [a, b, d] = [0, 2, 4].map(o => piste(kolmiot.getUint16(i + o, true)));
    const laji = kolmiot.getUint16(i + 6, true);
    const [x, h, z] = a.map((v, j) => (v + b[j] + d[j]) / 3);
    const eteen = S * (x - ORIGO[0]) + C * (z + ORIGO[1]);
    const graniittihuippu = laji !== 0 && eteen > 10.1 && h > 51.9;
    const [vari, pinta] = graniittihuippu ? TORNIKIVI : AINE[laji];
    const ux = Math.abs(b[0] - a[0]) + Math.abs(d[0] - a[0]);
    const uz = Math.abs(b[2] - a[2]) + Math.abs(d[2] - a[2]);
    const uv = [a, b, d, d].map(([x, h, z]) => {
      if (laji && !graniittihuippu) return [(x - ORIGO[0]) * C - (z + ORIGO[1]) * S, (x - ORIGO[0]) * S + (z + ORIGO[1]) * C];
      return [(ux > uz ? x - ORIGO[0] : z + ORIGO[1]) * .84, h * 1.15];
    });
    k.nelio(a, b, d, d, vari, pinta, uv);
    k.i.length -= 3;
  }
}

function laatikko(k, u, v, h, leveys, syvyys, korkeus, vari, pinta = PINTA.silea) {
  k.laatikko(P(u, v, h),
    [C * leveys / 2, 0, -S * leveys / 2], [0, korkeus / 2, 0],
    [S * syvyys / 2, 0, C * syvyys / 2], vari, pinta);
}

function portaalit(k) {
  const v = 12.63, ala = TASANNE + .04, hartia = 38.55, ovikorkeus = hartia - ala;
  for (const x of [-2.71, 1, 4.72]) {
    const r = 1.28;
    const alaosa = [
      P(x - r, v, ala), P(x + r, v, ala),
      P(x + r, v, hartia), P(x - r, v, hartia),
    ];
    k.nelio(...alaosa, '#584a42');
    for (let i = 0; i < 13; i++) {
      const t = i * Math.PI / 13, w = (i + 1) * Math.PI / 13;
      const kehalla = (a, s, q) => P(x + s * Math.cos(a), v + q, hartia + s * Math.sin(a));
      const p = kehalla(t, r, 0), q = kehalla(w, r, 0);
      k.nelio(P(x, v, hartia), p, q, q, LASI);
      k.i.length -= 3;
      k.nelio(kehalla(t + .017, r, .17), kehalla(t + .017, r + .38, .20),
        kehalla(w - .017, r + .38, .20), kehalla(w - .017, r, .17), i % 2 ? LISTA : GRANIITTI, PINTA.graniitti);
    }
    for (const e of [-1, 1]) {
      laatikko(k, x + e * (r + .16), v + .12, (ala + hartia) / 2, .30, .30, hartia - ala, LISTA, PINTA.graniitti);
      const u = x + e * .56;
      laatikko(k, u, v + .085, ala + ovikorkeus / 2, 1.06, .115, ovikorkeus, '#986d3e', PINTA.puu);
      laatikko(k, u, v + .16, ala + ovikorkeus * .64, .68, .055, ovikorkeus * .63, LASI);
      laatikko(k, u, v + .16, ala + ovikorkeus * .16, .69, .08, ovikorkeus * .23, '#a37848', PINTA.puu);
    }
    for (const t of [-1, 0, 1]) k.putki(P(x + t * .46, v + .038, hartia),
      P(x + t * .46, v + .038, hartia + Math.sqrt(r * r - (t * .46) ** 2)), .026, .026, '#86775e', 0, 5);
  }
  for (const x of [-4.62, -.88, 2.87, 6.61]) {
    for (const [a, b, c, d] of [[37.4, 37.68, .19, .23], [37.68, 40.94, .19, .14], [40.94, 41.24, .20, .26]]) {
      k.putki(P(x, v + .48, a), P(x, v + .48, b), c, d, LISTA, PINTA.graniitti, 10);
    }
    laatikko(k, x, v + .36, 41.38, .61, .65, .25, LISTA, PINTA.graniitti);
  }
  for (const [h, paksuus, esiin] of [[41.55, .28, .59], [42.46, .22, .39], [43.02, .26, .28], [46.51, .28, .42]]) {
    laatikko(k, 1, v + esiin / 2, h, 12.24, esiin + .18, paksuus, LISTA, PINTA.graniitti);
  }
  laatikko(k, 1, v + .23, 42.07, 10.77, .25, .66, SAUMA, PINTA.graniitti);
  for (let i = 0; i < 29; i++) laatikko(k, -4.74 + i * .41, v + .28, 46.14, .21, .22, .44, LISTA, PINTA.graniitti);
}

// Aurakadulle näkyvät atelier-ikkunat ja matalammat kattoikkunat siivissä.
function kattoikkuna(k, u0, u1, v0, v1, taso, ruudut, rivit) {
  const w = .045;
  const Q = (u, v, d = 0) => P(u, v + d * .22, taso(u, v) + w + d);
  k.nelio(Q(u0, v1), Q(u1, v1), Q(u1, v0), Q(u0, v0), '#26363d');
  for (let i = 0; i <= ruudut; i++) {
    const u = u0 + (u1 - u0) * i / ruudut;
    const p = i % 4 === 0 ? .036 : .022;
    k.putki(Q(u, v0, .046), Q(u, v1, .046), p, p, '#bac0bc', 0, 4);
  }
  for (let j = 0; j <= rivit; j++) {
    const v = v0 + (v1 - v0) * j / rivit;
    const p = j === 0 || j === rivit ? .045 : .022;
    k.putki(Q(u0, v, .051), Q(u1, v, .051), p, p, '#bac0bc', 0, 4);
  }
}

function katto(k) {
  const keskus = (u, v) => 48.99 + (12.32 - v) * 1.403 - u * .0049;
  const sivu = (u, v) => 45.57 + (9.38 - v) * .437 - u * .003;
  kattoikkuna(k, -6.68, 8.53, 9.73, 12.03, keskus, 32, 4);
  kattoikkuna(k, -16.4, -10.0, 5.17, 8.76, sivu, 17, 4);
  kattoikkuna(k, 11.92, 18.21, 5.15, 8.74, sivu, 17, 4);
  for (const x of [-3.02, .43, 3.88]) {
    const a = P(x - .38, 8.65, keskus(x - .38, 8.65) + .11);
    const b = P(x + .38, 8.65, keskus(x + .38, 8.65) + .11);
    const c = P(x, 8.39, keskus(x, 8.39) + .38);
    k.nelio(a, b, c, c, '#394751');
    k.i.length -= 3;
    const p = P(x, 7.99, keskus(x, 7.99) + .08);
    k.nelio(a, c, p, p, PELTI, PINTA.pelti);
    k.i.length -= 3;
    k.nelio(c, b, p, p, PELTI, PINTA.pelti);
    k.i.length -= 3;
  }
  const v = 7.59;
  k.putki(P(-5.60, v, 55.76), P(6.56, v, 55.76), .024, .024, '#81929b', 0, 4);
  k.putki(P(-5.60, v, 56.06), P(6.56, v, 56.06), .024, .024, '#81929b', 0, 4);
  for (let i = 0; i <= 31; i++) {
    const x = -5.58 + i * .39;
    k.putki(P(x, v, 55.7), P(x, v, 56.16 + (i % 4 === 0 ? .10 : 0)), .023, .017, '#82959e', 0, 4);
  }
}

function sivuikkunat(k) {
  const ikkuna = (x, v, z, w, h) => {
    laatikko(k, x, v, z, w + .22, .11, h + .19, LISTA, PINTA.graniitti);
    laatikko(k, x, v + .064, z, w, .054, h, LASI);
    laatikko(k, x, v + .101, z, .044, .043, h, '#a6987e');
    laatikko(k, x, v + .101, z, w, .042, .054, '#a6987e');
  };
  for (const [a, b, v] of [[-15.31, -10.48, 9.51], [12.42, 17.45, 9.43]]) {
    for (const x of [a, (a + b) / 2, b]) {
      ikkuna(x, v, 38.84, 1.03, 2.5);
      ikkuna(x, v, 43.16, 1.02, 2.65);
    }
    laatikko(k, (a + b) / 2, v, 41.19, b - a + 1.85, .22, .19, LISTA, PINTA.graniitti);
  }
}

function portaat(k, korkeus) {
  const x = .97, ala = 26.65, yla = 14.42, leveys = 8.8, n = 20;
  const maa = (u, v) => {
    const [px, , pz] = P(x + u, v, 0);
    const z = korkeus(px, -pz);
    return Number.isFinite(z) ? z : 35.44 - (v - yla) * .28;
  };
  laatikko(k, x, 13.53, TASANNE - .2, 12.0, 1.97, .4, '#a39891', PINTA.graniitti);
  let edellinen = maa(0, ala) - .04;
  for (let i = 0; i < n; i++) {
    const etu = ala + (yla - ala) * i / n, taka = ala + (yla - ala) * (i + 1) / n;
    const korkeudet = [-leveys / 2, 0, leveys / 2].flatMap(u => [maa(u, etu), maa(u, taka)]);
    const z = i === n - 1 ? TASANNE : Math.min(TASANNE - .07, Math.max(edellinen + .095, Math.max(...korkeudet) + .09));
    const pohja = Math.min(...korkeudet, edellinen) - .21;
    const v = (etu + taka) / 2, d = etu - taka;
    laatikko(k, x, v, (z + pohja) / 2, leveys, d + .025, z - pohja, i % 3 ? '#a89b93' : '#9d8e85', PINTA.graniitti);
    for (const s of [-1, 1]) {
      laatikko(k, x + (leveys / 2 + .20) * s, v, (z + pohja + .12) / 2, .39, d + .015, z - pohja + .12, GRANIITTI, PINTA.kivimuuri);
      laatikko(k, x + (leveys / 2 + .20) * s, v, z + .14, .47, d + .025, .09, LISTA, PINTA.graniitti);
    }
    edellinen = z;
  }
}

export function rakenna(ryhma, aineet, korkeus) {
  const k = new Kasa();
  runko(k);
  portaalit(k);
  katto(k);
  sivuikkunat(k);
  portaat(k, korkeus);
  const m = k.verkko(aineet.rakenne, P(0, 0, 0));
  m.name = 'Turun taidemuseo';
  ryhma.add(m);
}

// Kaupunkimallin pisteet senttimetreinä (itä, pohjoinen, korkeus, int16 LE).
// Kolmion kolme pisteviitettä ja materiaalin numero (uint16 LE).
const PISTEET =
  'c/q7ATMNpffL/z0Sc/q7AT0SpffL/zMNX/rZATMNc/q7AYsSX/rZAYESRv3jAzMNnPoFAoESRv3jA38SU/xGBTMNQf3rAxURU/xG'
  + 'BRURRv3jAxURwvmGAyoSwvmGAzMNU/xGBSoS7PjBBDMN7PjBBCoSvf67CDMNtP61CCoSvf67CCoS+PjKBCoSk/+BByoSk/+BBzMN'
  + 'Af3BBSoSAf3BBTMNEf3MBSoS+f1VBBUR+f1VBDMNAf3BBRURBv25BRUR3ABRBjMN+f1VBIAS3ABRBoES8QAuBosS8QAuBjMNvgMd'
  + 'CDMN8QAuBj4SvgMdCD4SwQMfCDMNvgMdCDwSwQMfCD0SeQQPBz0SeQQPBzMNegQPBzMNeQQPB3UTegQPB3YTgAQGB4ETgAQGBzMN'
  + 'ewQOB3gTEgXXBjMNAAXdBo0TEgXXBoET9wTgBpMT7QTjBpITgQQGB4ITQgVFBn8TQgVFBjMNLwV+Bp0TMwVzBpcTPAUtBoATPAUt'
  + 'BjMN/gTTBXcT/gTTBTMNJgUMBpITIAUEBo4TAQXOBXETAQXOBTMN2QYfAzkT2QYfAzMNAQXOBVwT3gWNBJwU4gWGBJYU6AYJAyQT'
  + '6AYJAzMN8Qb8AtAR8Qb8AjMN6AYJA9ARMAgsAc4RMAgsATMNLQgxAdARoQVo/80RoQVo/zMN5AUG/yYT5AUG/zMNoQVo/yUTJwak'
  + '/i8UJwak/jMN5AUG/zIU6wX8/jsUEAbF/joUIAau/joURQZ4/iMTRQZ4/jMNJwak/icTQwZ6/icTGQZa/iMTGQZa/jMNtgUV/jMU'
  + 'tgUV/jMNGQZa/jAUDgZS/jsU9gVB/jwUwQUd/j4U/wSW/SET/wSW/TMNtgUV/iITDQWC/UoSDQWC/TMN/wSW/UoSIQHS+koSIQHS'
  + '+jMNYQNd/EoSEgHl+jMNEgHl+koSVgBl+iMTVgBl+jMNEgHl+iET7v8f+jMU7v8f+jMNVgBl+jAUSABc+j4ULQBK+j8U/f8p+kEU'
  + 'zf8I+iQTzf8I+jMN7v8f+iQTtf8p+jMNtf8p+iQTZ/+a+jMNav+W+jwUZ/+a+jgUdf+G+kwUjf9j+kwUp/8/+ksUsv8u+joUtf8p'
  + '+jYUKf/y+jMNZ/+a+iMTKf/y+iITl/wx+c8Rl/wx+TMNKf/y+s4RUvsB+zMNlfwz+dARUvsB+80RSPsP+zMNUvsB+xoTSPsP+ycT'
  + 'Pfsg+zMNPfsg+zcTW/nP/TMNPfqN/JwUW/nP/VkTQvqF/JUUW/nQ/TMNW/nP/XITW/nQ/XMT9fi2/XkT9fi2/TMNJPnC/YgTHfnA'
  + '/YsTe/jv/XUTe/jv/TMNr/jX/Y0Tpvjb/ZATnvje/YsTWfiG/jMNZ/hI/pITWfiG/ngTafg+/pYTbvi2/jMNbvi2/oQTaPi+/jMN'
  + 'avi8/n4TaPi+/nsTZ/jA/jMNZ/jA/noTp/fK/zMNZ/jA/kESp/fK/z4SAQSIBs8S9AM+BncTAQSIBncT8wM6BncT8wM6BuUSH/kF'
  + '/4wS7fgO/3MTH/kF/3MT7fgO/34S7fyyBSoSygSvBXcTygSvBVgT/gTTBWQTHgHsBV4SYQGLBYwSggS8BXcTggS8BS0TxQSwBXcT'
  + 'ZAUfAjkTZAUfAtQS2QYfA9ARgAQGBz0SewQDB4ETFQS9BoETCgS1BncTCgS1BnUSSQRcATkTSQRcAdQShQSFATkTAQSIBoIS9gM2'
  + 'BncTQgTIBXcTQgTIBRsTeQMqBs8SXwMYBs8Sdvq3AYwS5voVAYwSl/n5/VkTl/n5/XMTpPlC/i0TpPlC/nMTVwRIASUTYgQ3ASUT'
  + 'aQQuASUTsPmE/nMTsPmE/hsTYPn5/uMSYPn5/nMTrvmH/nMT3vgE/4ET2fgA/4YTd/i8/oYTcPi4/oYTbvi2/kESjvlR/9ESH/kF'
  + '/9ESsflp/9ESsPmB/nMTkvwK/DcTkvwK/NoS0f3m/NoS0f3m/DcTmf3A/DcTXwUl/jYUXwUl/ngTtgUV/h8TbgUi/jYUGQZa/iAT'
  + 'IQaC/kwTIQaC/i8UJQV5/ggULgVt/jgUJQV5/jkU3/3S/CQT6f3D/CQT7/27/CQTOAXd/h8UNAXH/nQUOAXd/jgUNAXG/jgUNAXG'
  + '/o4UjAUW/4YTRAXl/jgUjAUW/zUU4QUH/zIUKAWH/jgULgWo/jgUPfsg+80RZgC5+i8UZgC5+ngTLAAN+wgULAAN+zEUXQDF+i8U'
  + 'HgAP+zIUAgAV+zMUu/8W+zUUdf/m+jgUgf/u+jgUdf/m+o8TZ/+a+iUTYwCq+i8Uzf8l+jUUzf8l+kgTtf8p+icTJgai/i8UYwMs'
  + 'BsoS6wA4BjoSuQAWBjoSYwEgBa8SaQGaAy0TkgT9BsoS6wQEBi0TIwUrBi0TP/vrAK0Sl/reAToSb/rCAToSlvlu/8oSoPjF/soS'
  + 'Mfnz/S0TmPxKAC0T2/9P/MAV1P9Q+5wU+f8m+iQTFwHf+hcT/AIt/BYTAgWR/RkT4QTJ/pwUzQMF/8AVAgWR/RYTTvnJ/VcTW/nQ'
  + '/VgTdP3D/pwUQf2+AC0TzwAwAy0TgQI8ApwU/gTTBVgTCAXaBVcT4ATJ/pwU4ATI/pwUqAVs/xoTZQRAARoT+gIQASYUWwMgAHkU'
  + 'hAO5/5wU4v3F/BoTgP6x/TsUVf/Y/JwUYP/M/LYU1f9Q+50U1f9Q+5wUzv8r+k0TJf/v+hgT9P6W/JwUAAQPAJwU7wb/AhoTz/+Z'
  + '+vgV2P+L+vgV6P+J+vgV9v+S+vcV+f+i+vcV8P+v+vcV4P+y+vgV0v+p+vgV0f/3+mAUMgAW+yYUxv8q+yoUFgDr+l0UbP/s+i0U'
  + 'l//Q+mIUsv9Q+mEUiv+K+mIUPgCx+lwUMQBr+lwUYgBt+iQUcAC7+iMU9/9D+l4UX/+m+i0Uvv8d+ioU4v8X+igUkgWQ/vgVnAWD'
  + '/vgVrAWA/vgVuQWJ/vcVvAWZ/vcVswWm/vcVowWp/vgVlQWg/vgVTQWB/mIUGwV3/i4UWQUc/isUdQVH/mEUqgUN/igUugU6/l4U'
  + '9QVi/lwUAQao/lwUJQZi/iQUKgZ+/iQULwaY/iMUJwaj/i4U2QXi/l0UiQUh/yoUlAXv/mAU3AUS/yYU4wUH/zAUWgXH/mIULwXj'
  + '/i0UigQ4BvwTrgQyBvwTzARGBvwT0gRqBvwTvgSHBvwTmgSOBvwTfQR5BvwTdgRWBvwT/QTpBogTQQWBBowTAgXiBokTgAQGB4IT'
  + '9QTrBogTcAQcB2QT/APNBmQT4QM2BmQTNwS4BWQTLAUHBokTQAV4BosTzgScBWQTCAXEBWQTJwUCBocTFwRSAdwSiAU6/8MRrgVV'
  + '/8MRTAUnAtwSzQYwA9ARWwMCBtUSowTkBjoSigQIBzoSegQPBz0SPAaF/koSEQKn+0oSxf8S+koSzf8I+koS7v8f+koSVgBl+koS'
  + 'tgUV/koSGQZa/koSRQZ4/koS8QAvBosS4f14BHUSMv0ABHUScvq6AYsSYAHQBXUSEAFEBnUSqfoxAXUSV/qnAXUSzfhU/vwT4vg2'
  + '/vwTBfkv/vwTI/lE/vwTKfln/vwTFfmF/vwT8fiM/vwT1Ph3/vwTV/g7/oQTm/jV/YIToPjQ/YQT0vgh/2QTaPkF/2QTv/mH/mQT'
  + 'W/jQ/mQTZPjE/nQTWPhC/oQTpvjO/YMTHvm5/YQTo/nx/WQTJfm7/YITY/nF/WQTM//l+sYRRf/y+sYR3P3+/OASkfwa/OASSPsP'
  + '+80RNfsr+80RaPi+/kESY/ij/joSePiF/joSwPlm/9USA/3OBRURRfxJBRURQ/3VAxURBv5SBBURV/xABSoSBv24BSoS';

const KOLMIOT =
  'AAABAAIAAAABAAAAAwAAAAQABQAGAAAABQAEAAAAAAAHAAgACQAAAAcABgAIAAAABgAHAAQAAAAKAAsADAAAAAoADQALAAAADQAK'
  + 'AAcAAAAOAA8ACgAAAAoAEAAOAAAAEQAOABIAAAAOABEADwAAABMAFAAVAAAAEwAWABQAAAATABIAFgAAABIAEwARAAAAFwAYABMA'
  + 'AAATABUAFwAAABkAGgAYAAAAGAAXABsAAAAYABsAGQAAABwAHQAaAAAAGgAeAB8AAAAaAB8AHAAAACAAIQAiAAAAIQAgAB0AAAAj'
  + 'ACQAIAAAACAAIgAjAAAAJQAmACcAAAAmACUAJAAAACgAKQAqAAAAKQAoACUAAAArACwAKAAAACgAKgArAAAALQAuAC8AAAAuAC0A'
  + 'LAAAADAAMQAtAAAAMAAtAC8AAAAvADIAMAAAADMANAA1AAAAMwA2ADQAAAAzADcANgAAADMAOAA3AAAAMwAwADgAAAAwADMAMQAA'
  + 'ADkAOgAzAAAAOQAzADUAAAA1ADsAPAAAADUAPAA5AAAAPQA+ADoAAAA6ADkAPQAAAD8AQAA+AAAAPwA+AD0AAAA9AEEAQgAAAD0A'
  + 'QgA/AAAAQwBEAEAAAABAAD8AQwAAAEUARgBEAAAARQBEAEcAAABFAEcASAAAAEgASQBFAAAASgBLAEYAAABGAEUASgAAAEwATQBL'
  + 'AAAASwBOAEwAAABPAFAATQAAAE8ATQBMAAAATABRAE8AAABSAFMAUAAAAFAATwBSAAAAVABVAFMAAABTAFYAVAAAAFcAWABVAAAA'
  + 'VwBVAFkAAABXAFkAWgAAAFcAWgBbAAAAWwBcAFcAAABdAF4AWAAAAF0AWABfAAAAXwBgAF0AAABhAGIAXgAAAF4AXQBhAAAAYwBk'
  + 'AGIAAABjAGIAZQAAAGMAZQBmAAAAYwBmAGcAAABnAGgAYwAAAGkAagBkAAAAZABrAGkAAABsAG0AagAAAGoAbgBsAAAAbwBwAG0A'
  + 'AABtAGwAcQAAAG0AcQBvAAAAcgBvAHMAAABvAHIAcAAAAHQAdQByAAAAcgB2AHQAAAB3AHgAdQAAAHcAdQB5AAAAdwB5AHoAAAB3'
  + 'AHoAewAAAHsAfAB3AAAAfQB+AHgAAAB9AHgAfwAAAIAAfQCBAAAAfQCAAH4AAACCAIMAhAAAAIIAhQCDAAAAggCGAIUAAACCAIcA'
  + 'hgAAAIIAiACHAAAAggCJAIgAAACJAIIAgAAAAIoAiwCMAAAAiwCKAIIAAACNAI4AigAAAIoAjwCNAAAAkACRAJIAAACQAI0AkQAA'
  + 'AI0AkACOAAAAkwCUAJUAAACUAJMAkAAAAJYAlQCXAAAAlQCWAJMAAACYAJkAmgAAAJgAmwCZAAAAmACXAJsAAACXAJgAlgAAAJwA'
  + 'nQCeAAAAnQCcAJgAAACfAKAAnAAAAJ8AnACeAAAAnwCeAKEAAAChAKIAnwAAAKMApACgAAAAowCgAJ8AAACjAJ8ApQAAAKMApQCm'
  + 'AAAApgCjAKcAAACoAKkAqgAAAKgAqwCpAAAAqACjAKsAAACjAKgApAAAAKwAqgCtAAAAqgCsAKgAAACuAK8AsAAAAK4ArQCvAAAA'
  + 'rQCuAKwAAACxALAAsgAAALAAsQCuAAAAswC0ALUAAAC0ALMAsQAAAAEAAwCzAAAAswC1AAEAAAC2ALcAuAAAALYAuQC3AAAAuQC2'
  + 'ALoAAAC7ALwAvQAAALwAuwC+AAAAEAAMAB4AAAAeABkAvwAAAB4AvwAQAAAAwADBAMIAAADCAD8AwAAAAMMAxAAmAAAAxQDGAMEA'
  + 'AADBAMAAxwAAAMEAxwDFAAAAyADJAMoAAADKAEUAyAAAAMsAzAAwAAAAywDNAMwAAADLAM4AzQAAAM4AywDPAAAA0ADRAMkAAADJ'
  + 'AMgA0gAAAMkA0gDQAAAAzwC4AM4AAAC4AM8A0wAAALoA1AC5AAAAugDVANQAAADVALoA1gAAANUA1gDGAAAAxgDFANUAAADTANcA'
  + 'tgAAANcA0wDYAAAAHAAJACEAAAAJABwADQAAAAIA2QAFAAAA2QACANoAAACdAJoA2wAAANsA3ACdAAAA3ADbAN0AAADdAN4A3AAA'
  + 'AFYAUgDRAAAA0QDQAN8AAADRAN8A4AAAANEA4ADhAAAA0QDhAFYAAADiAOMA5AAAAOQA5QDmAAAA5ADmAOIAAAC+AOcAvAAAAL4A'
  + '6ADnAAAAvgDpAOgAAAC+AOoA6QAAAL4ArQDqAAAArQC+AOsAAADsALsA7QAAAOwA7gC7AAAA4wDvAOIAAADjAN4A7wAAAN4A4wDd'
  + 'AAAA8ADxAPIAAADyAPMA9AAAAPIA9ADwAAAA5AC9AOUAAAC9AOQA7QAAAPUA9gD3AAAA9QD3AGMAAABjAPgA9QAAAGUA+QD6AAAA'
  + '+gD7AGUAAAD8AP0A/gAAAPwA9QD9AAAA9QD8APYAAADyAP8A8wAAAPIAAAH/AAAA8gABAQABAADyAIwAAQEAAIwA8gCPAAAAAgED'
  + 'AQQBAAADAQUBBgEAAAMBAgEFAQAABwEIAQkBAAAHAQQBCAEAAAQBBwECAQAAVAAKAVkAAABUAAkBCgEAAAkBVAAHAQAACwH8AP4A'
  + 'AAALAQwB/AAAAJcADQHxAAAA8QDwAJcAAAB2AHMAbgAAAG4AaQB2AAAADgEPARABAAAQAREBEgEAABABEgEOAQAAEAETAREBAAAT'
  + 'ARABFAEAABUBFgEXAQAAFgEVARgBAAAYAYQAFgEAAIQAGAEZAQAAeQB0AA8BAAAPAQ4BGgEAAA8BGgF5AAAAGwEcAX8AAAB/AHcA'
  + 'GwEAAIkAHQEcAQAAHAEbAYkAAAD7APoAXwAAAF8AVwAeAQAAXwAeAfsAAAAfAScAJgABACYAIAEhAQEAHwEmACEBAQAfASEBIgEB'
  + 'AB8BIgEjAQEAJAEfASMBAQAkASMBJQEBACUBJgEkAQEAJwEoASkBAQACAAEAtQABAAIAtQAqAQEAKgErASwBAQACACoBLAEBACwB'
  + 'LQEnAQEAAgAsAScBAQApAQIAJwEBAC4BLwF9AAEAMAF0AHYAAQB2ADEBMgEBAHYAMgEzAQEAMAF2ADMBAQBpAGsAYQABAGEAXQBg'
  + 'AAEAaQBhAGAAAQBpAGAANAEBAGkANAE1AQEANgFpADUBAQA2ATUBLgEBAC4BfQB/AAEALgF/ADABAQAuATABMwEBADMBLgE2AQEA'
  + 'LQEsATcBAQAtATcBOAEBAC0BOAGaAAEALQGaAJkAAQAtAZkAOQEBADkBOgEtAQEAOwE8AUgAAQA7AUgARwABADsBRwA9AQEAOwE9'
  + 'AT4BAQA7AT4BJQEBACUBIwE7AQEAPwFAAWAAAQBgAF8AVAABAGAAVABWAAEAVgBBAUIBAQBWAEIBPAEBAGAAVgA8AQEAYAA8AUMB'
  + 'AQBgAEMBRAEBAGAARAFFAQEARQE1AT8BAQBgAEUBPwEBAEYBRwE5AQEARgFIAUcBAQBGAUkBSAEBAEYBLgFJAQEARgFKAS4BAQBG'
  + 'AUsBSgEBAEYBTAFLAQEATAGBAH0AAQBMAYsAgQABAEwBjACLAAEARgGMAEwBAQCMAEYBTQEBAE4BNQFPAQEANQFOAS4BAQA7AToB'
  + 'TgEBAE4BTwE7AQEAPAFCAVABAQA8AVABSgABADwBSgBFAAEAPAFFAEkAAQBJAEgAPAEBAC0BLAE3AQEALQE3ATgBAQAtATgBmgAB'
  + 'AC0BmgCZAAEALQGZADkBAQA5AToBLQEBAEYBOQGZAAEARgGZAJsAAQBGAZsAlwABAEYBlwCVAAEARgGVAJQAAQBOAToBOQEBADsB'
  + 'TwE8AQEAUQFSAVMBAQBRAVMBVAEBAFEBVAFVAQEAUQFVAVYBAQBRAVYBVwEBAFcBWAFRAQEAWQFaAVsBAQBaAVkBXAEBAFsBXQFe'
  + 'AQEAXgFZAVsBAQBXAVwBWQEBAFwBVwFWAQEAXwFgAYUAAQBfAYUAhgABAIYAhwBfAQEAXAFWAVUBAQBVAWEBXAEBAF4BVwFZAQEA'
  + 'VwFeAVgBAQBgAVgBXgEBAFgBYAFRAQEAYQFiAXoAAQBhAXoAeQABAGEBeQBjAQEAYwFkAWEBAQBgAVIBUQEBAFIBYAFfAQEAUgFf'
  + 'AWUBAQBlAVMBUgEBAFMBZQFiAQEAYgFUAVMBAQBVAVQBYgEBAGIBYQFVAQEAXQFgAV4BAQBdAYUAYAEBAF0BgwCFAAEAXQGEAIMA'
  + 'AQCEAF0BZgEBAGUBXwGHAAEAZQGHAIgAAQBlAYgAiQABAGUBiQBnAQEAZQFnAWgBAQBlAWgBdwABAHcAfABlAQEAYgFlAXwAAQBi'
  + 'AXwAewABAHsAegBiAQEAXAFhAWQBAQBkAVoBXAEBAGkBagFrAQEAaQFrAWwBAQBpAWwBbQEBAGkBbQFuAQEAaQFuAW8BAQBvAXAB'
  + 'aQEBAHEBcgFzAQEAcwF0AXEBAQB0AXMBdQEBAHQBdQFjAAEAdAFjAGgAAQBoAHYBdAEBAHcBdgFoAAEAdwFoAGcAAQBnAGYAdwEB'
  + 'AHgBdwFmAAEAeAFmAGUAAQB4AWUAeQEBAHgBeQF6AQEAeAF6AXsBAQB4AXsBfAEBAHgBfAFXAAEAVwBcAHgBAQB9AXgBXAABAH0B'
  + 'XABbAAEAWwBaAH0BAQB9AX4BfwEBAH0BgAF+AQEAfQGBAYABAQB9AVkAgQEBAFkAfQFaAAEAcgGCAYMBAQCCAXIBcQEBAH4BgwGC'
  + 'AQEAggF/AX4BAQBvAX0BfwEBAH0BbwFuAQEAggFvAX8BAQBvAYIBcAEBAHEBcAGCAQEAcAFxAWkBAQBxAWoBaQEBAGoBcQF0AQEA'
  + 'agF0AXYBAQB2AWsBagEBAH0BbgFtAQEAbQF4AX0BAQBrAXYBdwEBAHcBbAFrAQEAbQFsAXcBAQB3AXgBbQEBAIQBhQGGAQEAhAGG'
  + 'AYcBAQCEAYcBiAEBAIQBiAGJAQEAhAGJAYoBAQCKAYsBhAEBAIwBiAGHAQEAjAGHAY0BAQCNAYwBjgEBAIgBjwGJAQEAiAGQAY8B'
  + 'AQCQAYgBjAEBAIoBiQGPAQEAMAAyAC8AAQAwAC8ALgABAC4AkQGSAQEAMAAuAJIBAQAwAJIBigEBAI8BMACKAQEAkwGKAZIBAQCK'
  + 'AZMBiwEBAIsBkwGUAQEAlAGEAYsBAQCHAYYBlQEBAIcBlQE9AAEAhwE9AJYBAQCWAY0BhwEBAJQBlwGFAQEAhQGEAZQBAQCFAZcB'
  + 'mAEBAIUBmAFDAAEAhQFDAD8AAQCFAT8AmQEBAIUBmQGVAQEAlQGGAYUBAQCaAZsBnAEBAFIATwBRAAEAUgBRAJ0BAQBSAJ0BmgEB'
  + 'AJwBUgCaAQEAngGdAVEAAQBRAEwATgABAJ4BUQBOAAEATgDKAJ4BAQCfAaABoQEBAJ8BoQHLAAEAnwHLAKIBAQCfAaIBKwABAJ8B'
  + 'KwAqAAEAKgApAJ8BAQCjAaQBpQECAKUBpgGnAQIApQGnAagBAgClAagBcwACAHMAbwBxAAIApQFzAHEAAgClAXEAbAACAKUBbABu'
  + 'AAIApQFuAKkBAgClAakBqgECAKUBqgGrAQIApQGrAaMBAgAjAawBIwABAC0BIwEjAAEALQEjACIAAQAtASIAIQABAC0BIQCtAQEA'
  + 'rQGuAQkAAQAtAa0BCQABAC0BCQAIAAEALQEIAAYAAQAtAQYABQABAAUArwEtAQEAIwGwAbEBAQCxAawBIwEBALIBLQGvAQEArwGz'
  + 'AbIBAQC0AbUBtgEBALQBtgG3AQEAtAG3AbgBAQC0AbgBuQEBALQBuQG6AQEAugG7AbQBAQC1AbQBvAEBALUBvAGjAAEAtQGjAL0B'
  + 'AQC9Ab4BtQEBALkBvwG6AQEAvwG5AcABAQDAAbkBuAEBALgBwQHAAQEAugG/AcIBAQC6AcIBwwEBALoBwwGyAAEAugGyALAAAQC6'
  + 'AbAArwABAK8AuwG6AQEAuwG8AbQBAQC7AcQBvAEBALsBrQDEAQEArQC7Aa8AAQC2AbUBvgEBALYBvgHFAQEAtgHFAZ8AAQCfAMYB'
  + 'tgEBALgBtwHHAQEAxwHBAbgBAQC3AbYBxgEBALcBxgHIAQEAtwHIAZ4AAQCeAJ0AyQEBALcBngDJAQEAyQHHAbcBAQCPAMoBywEB'
  + 'AI8AywHMAQEAjQCPAMwBAQCNAMwBzQEBAM0BkQCNAAEAkgCRAM0BAQDOAZIAzQEBAM0BzwENAQEAzQENAc4BAQC0ANAB6wABAOsA'
  + '0QHSAQEA6wDSAdMBAQC0AOsA0wEBALQA0wG1AAEA1AHVAdYBAgDWAdcB1AECABAA2AHZAQIAEADZARkAAgAbABcAFQACABkAGwAV'
  + 'AAIAEAAZABUAAgAQABUAFAACABAAFAAWAAIAEAAWABIAAgASAA4AEAACAA==';
