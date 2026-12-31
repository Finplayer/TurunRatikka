// © 2026 Jalfrez Factory. Kaikki oikeudet pidätetään, ks. LICENSE.
// Kameran ohjaus hiirellä ja sormilla: vapaa kamera kiertää ratikkaa, sisällä käännetään katsetta.
const ALKU = { kierto: 2.62, nousu: .24, matka: 34, katse: 0, kallistus: 0, tarkennus: 1 };
const rajaa = (v, a, b) => Math.max(a, Math.min(b, v));

// katsesuunta(tyyppi): 1 = katse kääntyy vedon suuntaan, -1 = kuva seuraa vetoa
export function teeHiiri(canvas, { nakyma, vapaaksi, muuttui, katsesuunta }) {
  const t = { ...ALKU }, sormet = new Map(), sisalla = () => ['ohjaamo', 'matkustamo'].includes(nakyma());
  let vali = 0;
  function kaanna(dx, dy, tyyppi) {
    if (!sisalla()) {
      vapaaksi();
      t.kierto -= dx * .0055; t.nousu = rajaa(t.nousu + dy * .0045, -.12, 1.55);
    } else {
      const k = -katsesuunta(tyyppi) * .0032 / t.tarkennus;
      t.katse = rajaa(t.katse + dx * k, -2.7, 2.7); t.kallistus = rajaa(t.kallistus + dy * k, -1, 1);
    }
    muuttui();
  }
  function zoomaa(k) { // yli 1 = lähemmäs
    if (sisalla()) t.tarkennus = rajaa(t.tarkennus * k, .75, 4);
    else { vapaaksi(); t.matka = rajaa(t.matka / k, 5, 420); }
    muuttui();
  }
  const leveys = () => { const [a, b] = [...sormet.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button > 2) return;
    canvas.setPointerCapture(e.pointerId);
    sormet.set(e.pointerId, [e.clientX, e.clientY]);
    if (sormet.size === 2) vali = leveys();
    canvas.dataset.veto = '1';
  });
  canvas.addEventListener('pointermove', e => {
    const p = sormet.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    p[0] = e.clientX; p[1] = e.clientY;
    if (sormet.size === 1) { if (dx || dy) kaanna(dx, dy, e.pointerType); } else if (sormet.size === 2) { const uusi = leveys(); if (vali > 0 && uusi > 0) zoomaa(uusi / vali); vali = uusi; }
  });
  const irti = e => { sormet.delete(e.pointerId); if (!sormet.size) delete canvas.dataset.veto; };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, irti);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('dblclick', () => { Object.assign(t, ALKU); muuttui(); });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    if (e.ctrlKey && !e.deltaY) return;
    zoomaa(Math.exp(-rajaa(e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1), -240, 240) * (e.ctrlKey ? .008 : .0013)));
  }, { passive: false });
  return t;
}
