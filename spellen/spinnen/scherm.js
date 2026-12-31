// De knoppen op een aanraakscherm: draad, spring en duik. Eén keer gemaakt.
import { tekst } from 'openworld';

/** wat er op het aanraakscherm ingedrukt is */
export const tik = { draad: false, spring: false, duik: false };
const NAMEN = ['duik', 'spring', 'draad'];
let vak;
export const laatLos = () => NAMEN.forEach(n => (tik[n] = false));
function maak() {
  vak = document.createElement('div');
  vak.id = 'sp-knoppen';
  for (const naam of NAMEN) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sp-' + naam;
    const zet = aan => e => {
      e.preventDefault();
      e.stopPropagation();
      b.classList.toggle('on', aan);
      tik[naam] = aan;
      if (aan)
        try {
          b.setPointerCapture(e.pointerId);
        } catch {}
    };
    b.addEventListener('pointerdown', zet(true));
    for (const soort of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(soort, zet(false));
    b.addEventListener('touchend', e => e.cancelable && e.preventDefault());
    vak.append(b);
  }
  document.body.append(vak);
}
export function toonScherm(aan) {
  document.body.classList.toggle('spinnenmodus', aan);
  laatLos();
  if (!vak) {
    if (!aan) return;
    maak();
  }
  vak.hidden = !aan;
  if (aan) NAMEN.forEach((n, i) => (vak.children[i].textContent = tekst(n)));
}
