// De echte stad voor de slingerkern: gevels, daken, lantaarns en bomen uit de engine. En de hoge plekken om te beginnen.
import { cls, ground, plafond, terrain, muren, rand, CLS, GEB } from 'openworld/engine/kern/core.js';
import { STAD } from 'openworld/engine/kern/stad.js';
import { poles } from 'openworld/engine/wereld/props.js';
import { treeHash, boomHoogte } from 'openworld/engine/wereld/nature.js';
import { top, dakGlad } from 'openworld/spellen/vleugelpak/hoogte.js';

const inHuis = (x, z) => cls(x, z) === CLS.building;
/** een huis of een overdekte straat is hier één dicht blok: je komt er nooit in */
const dicht = (x, z) => inHuis(x, z) || (!!STAD.hal?.bereik?.(x, z) && plafond(x, z, terrain(x, z) + 1) !== null);
const RAND = 0.2; // m: zo ver kan een vakje van de grondkaart buiten de gevel uitsteken
const diep = (x, z) => dicht(x, z) && dicht(x + RAND, z) && dicht(x - RAND, z) && dicht(x, z + RAND) && dicht(x, z - RAND);

export const stad = {
  binnen: dicht,
  /** de vloer onder voeten op hoogte y: het dak zodra je binnen de gevel bent, anders de straat of een brugdek */
  vloer(x, z, y) {
    const g = Math.max(ground(x, z, Math.min(y, 1e4) + 0.6).h, terrain(x, z));
    return diep(x, z) ? Math.max(g, dakGlad(x, z)) : g;
  },
  muren,
  palen(x, z, straal, doe) {
    poles.near(x, z, straal, o => {
      if (o.breek?.soort === 'lamp') doe({ x: o.x, z: o.z, y: o.breek.item[1], h: 4.8, r: 0.12 });
    });
    treeHash.near(x, z, straal, b => {
      if (b.kapot || b.i === undefined || !b.h || b.h < 5) return;
      doe({ x: b.x, z: b.z, y: boomHoogte(b.i), h: b.h * 0.75, r: 0.25 });
    });
  },
  water: (x, z, y) => cls(x, z) === CLS.water && y < terrain(x, z) + 0.6,
  /** voor de camera: zit dit punt in een huis of onder een dak? */
  dicht: (x, y, z) => dicht(x, z) && y < dakGlad(x, z) + 0.2,
};

/** een vlak stuk dak op (x, z): { h, op } of null */
export function vlakDak(x, z) {
  if (!inHuis(x, z) || rand(x, z) < 10) return null;
  const h = top(x, z);
  for (const [a, b] of [[2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]])
    if (!inHuis(x + a, z + b) || Math.abs(top(x + a, z + b) - h) > 1.2) return null;
  return { h, op: h - terrain(x, z) };
}

/** de hoogste daken rond (cx, cz), uit elkaar */
export function hogePlekken(cx, cz, straal = 1400, aantal = 4) {
  const L = [],
    uit = [];
  for (let x = Math.max(cx - straal, GEB.x + 20); x <= Math.min(cx + straal, GEB.x + GEB.w - 20); x += 7)
    for (let z = Math.max(cz - straal, GEB.z + 20); z <= Math.min(cz + straal, GEB.z + GEB.h - 20); z += 7) {
      if (!inHuis(x, z)) continue;
      const op = top(x, z) - terrain(x, z);
      if (op > 6) L.push([op, x, z]);
    }
  L.sort((a, b) => b[0] - a[0]);
  for (const [, x, z] of L) {
    if (uit.length >= aantal) break;
    if (uit.every(p => Math.hypot(p.x - x, p.z - z) > 220) && vlakDak(x, z)) uit.push({ x, z });
  }
  return uit;
}
