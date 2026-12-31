// De bezorgroute van dak naar dak, gekozen uit de gebouwen in de buurt, en de sterren. Alleen rekenwerk: dak(x, z) komt van buiten.

/** een rij van n daken vanaf (x, z). dak(x, z) geeft { h: hoogte van het dak, op: hoogte boven de straat } voor een vlak stuk dak, anders null */
export function maakRoute(x, z, dak, n = 5, kans = Math.random) {
  const uit = [];
  let koers = kans() * Math.PI * 2,
    px = x,
    pz = z;
  for (let i = 0; i < n; i++) {
    let best = null,
      score = -1e9;
    for (let q = 0; q < 260; q++) {
      const a = koers + (kans() - 0.5) * (q < 130 ? 2.2 : 6.3),
        d = 40 + kans() * (q < 200 ? 70 : 140),
        cx = px + Math.cos(a) * d,
        cz = pz + Math.sin(a) * d;
      if (uit.some(p => Math.hypot(p.x - cx, p.z - cz) < 30)) continue;
      const r = dak(cx, cz);
      if (!r || r.op < 4) continue;
      const s = Math.min(r.op, 30) - Math.abs(d - 75) / 8 - Math.abs(a - koers) * 2;
      if (s > score) {
        score = s;
        best = { x: cx, z: cz, h: r.h, d, a };
      }
    }
    if (!best) break;
    uit.push(best);
    koers = best.a;
    px = best.x;
    pz = best.z;
  }
  return uit;
}

/** de richttijd in seconden: rustig doorbewegen is drie sterren */
export function richttijd(x, z, route) {
  let t = 0;
  for (const p of route) {
    t += Math.hypot(p.x - x, p.z - z) / 7 + 8;
    x = p.x;
    z = p.z;
  }
  return Math.round(t);
}

export const sterren = (tijd, richt) => (tijd <= richt ? 3 : tijd <= richt * 1.5 ? 2 : 1);
