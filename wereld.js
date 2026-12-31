// De stad zoals de slingerkern hem ziet: gevels zijn dunne wanden om aan te hangen, straat en daken zijn samen één hoogtekaart.
// De kern is gemaakt voor torens van honderd meter. Onze huizen zijn laag, dus hij rekent in een stad die SCHAAL keer zo groot is.
import { prepare } from './bron/motion/geometry.js';

export const SCHAAL = 2.5;
const VAK = 16, // m: zo groot zijn de stukken waarin de gevels klaarliggen
  DIK = 0.4; // m: zo dik is een gevel, naar binnen toe

/** stad: { muren(x, z, straal, doe), palen(x, z, straal, doe), binnen(x, z), vloer(x, z, y) }, alles in echte meters */
export function maakWereld(stad, laag = 0) {
  const vakken = new Map(),
    klaar = new WeakMap();
  let nr = 1;
  const op = y => (y - laag) * SCHAAL;
  const maak = raw => prepare({}, { player: true, camera: true, roof: true, grip: true, ...raw }, nr++, false);

  function gevel(s) {
    if (s.dun || s.zacht || s.wie === 'glaslift' || s[5] - s[4] < 0.3) return null;
    const dx = s[2] - s[0],
      dz = s[3] - s[1],
      l = Math.hypot(dx, dz);
    if (l < 0.05) return null;
    const mx = (s[0] + s[2]) / 2,
      mz = (s[1] + s[3]) / 2;
    let nx = -dz / l,
      nz = dx / l; // naar binnen
    const a = stad.binnen(mx + nx * 0.8, mz + nz * 0.8),
      b = stad.binnen(mx - nx * 0.8, mz - nz * 0.8);
    if (b && !a) {
      nx = -nx;
      nz = -nz;
    }
    const huis = a || b,
      dik = huis ? DIK : 0.15,
      schuif = huis ? dik / 2 : 0;
    return maak({
      x: (mx + nx * schuif) * SCHAAL,
      z: (mz + nz * schuif) * SCHAAL,
      y: op((s[4] + s[5]) / 2),
      h: (s[5] - s[4]) * SCHAAL,
      w: (l + (huis ? dik : 0)) * SCHAAL,
      d: dik * SCHAAL,
      yaw: Math.atan2(-dz, dx),
      tag: huis ? 'building' : 'prop',
      grip: s[5] - s[4] > 2,
    });
  }
  function bouwVak(i, j) {
    const L = [],
      x = (i + 0.5) * VAK,
      z = (j + 0.5) * VAK,
      hier = (a, b) => Math.floor(a / VAK) === i && Math.floor(b / VAK) === j;
    stad.muren(x, z, VAK, s => {
      if (!hier((s[0] + s[2]) / 2, (s[1] + s[3]) / 2)) return;
      let v = klaar.get(s);
      if (v === undefined) klaar.set(s, (v = gevel(s)));
      if (v) L.push(v);
    });
    stad.palen(x, z, VAK, p => {
      if (!hier(p.x, p.z)) return;
      L.push(
        maak({
          x: p.x * SCHAAL,
          z: p.z * SCHAAL,
          y: op(p.y + p.h / 2),
          h: p.h * SCHAAL,
          r: p.r * SCHAAL,
          tag: 'prop',
          roof: false,
        })
      );
    });
    return L;
  }
  const vak = (i, j) => {
    const k = i + ',' + j;
    let v = vakken.get(k);
    if (!v) vakken.set(k, (v = bouwVak(i, j)));
    return v;
  };

  const m = VAK * SCHAAL,
    rand = 14 * SCHAAL; // een lange gevel ligt in het vak van zijn midden
  return {
    ctx: {
      shapes: [],
      edges: [],
      level: (x, z, y = 1e5) => op(stad.vloer(x / SCHAAL, z / SCHAAL, y / SCHAAL + laag)),
      streamed: {
        query(x0, z0, x1, z1, collect) {
          for (let j = Math.floor((z0 - rand) / m); j <= Math.floor((z1 + rand) / m); j++)
            for (let i = Math.floor((x0 - rand) / m); i <= Math.floor((x1 + rand) / m); i++) collect(vak(i, j));
        },
      },
    },
    /** gevels die intussen geladen zijn weer opnieuw bekijken */
    vergeet: () => vakken.clear(),
    naar: (p, uit) => ((uit.x = p.x * SCHAAL), (uit.y = op(p.y)), (uit.z = p.z * SCHAAL), uit),
    van: (p, uit) => ((uit.x = p.x / SCHAAL), (uit.y = p.y / SCHAAL + laag), (uit.z = p.z / SCHAAL), uit),
  };
}
