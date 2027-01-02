// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Taitokampuksen istutukset. Jokainen pensas käyttää sijaintien arvonnasta yhden luvun.
import { arpa, PINTA } from './aineet.js';

const VIHREAT = ['#566948', '#697951', '#687e48', '#586e49', '#738057'];
const TAU = Math.PI * 2, SIVUJA = 5;

export function pensas(k, [x, y, z], r, h, satu) {
  const arvo = arpa(satu() * 4294967296), kierto = arvo() * TAU;
  const korkeus = Math.min(h, r * 1.75);
  const lajike = arvo() * VIHREAT.length | 0;

  // Kolme toisiaan peittävää kumpua. Alin rengas jää kasvualustaan.
  for (let n = 0; n < 3; n++) {
    const a = kierto + n * TAU / 3;
    const sivuun = r * (.19 + arvo() * .14);
    const X = x + Math.cos(a) * sivuun, Z = z + Math.sin(a) * sivuun;
    const sade = r * (.54 + arvo() * .19);
    const H = korkeus * (.68 + arvo() * .28);
    const vari = VIHREAT[(lajike + Number(arvo() < .33)) % VIHREAT.length];
    const ala = [], olka = [], alaN = [], olkaN = [];
    for (let i = 0; i < SIVUJA; i++) {
      const t = a + TAU * i / SIVUJA, c = Math.cos(t), s = Math.sin(t);
      const leveys = sade * (.85 + .26 * arvo());
      ala.push([X + c * leveys * .74, y - .06, Z + s * leveys * .74]);
      olka.push([X + c * leveys, y + H * (.43 + .19 * arvo()), Z + s * leveys]);
      alaN.push([c * .97, .24, s * .97]);
      olkaN.push([c * .80, .60, s * .80]);
    }
    const laki = [X + Math.cos(a) * sade * .14, y + H, Z + Math.sin(a) * sade * .14], ylos = [0, 1, 0];
    for (let i = 0; i < SIVUJA; i++) {
      const j = (i + 1) % SIVUJA;
      k.nelio(ala[j], ala[i], olka[i], olka[j], vari, PINTA.nurmi, null, [alaN[j], alaN[i], olkaN[i], olkaN[j]]);
      k.nelio(olka[j], olka[i], laki, laki, vari, PINTA.nurmi, null, [olkaN[j], olkaN[i], ylos, ylos]);
      k.i.length -= 3;   // Nelikulmion toinen kolmio on huipun nollapintainen kolmio.
    }
  }
}
