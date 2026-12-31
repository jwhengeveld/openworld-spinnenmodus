// Een verzonnen stadje om de slingerkern zonder browser te proberen: rechte straten met rijtjeshuizen.
const BLOK = 60,
  STRAAT = 16;
export function stadje({ hoog = 9, extra = 3 } = {}) {
  const inBlok = v => {
    const m = ((v % BLOK) + BLOK) % BLOK;
    return m > STRAAT / 2 && m < BLOK - STRAAT / 2;
  };
  const top = (i, j) => hoog + ((((i * 7 + j * 13) % 5) + 5) % 5) * (extra / 4);
  const binnen = (x, z) => inBlok(x) && inBlok(z);
  const vloer = (x, z) => (binnen(x, z) ? top(Math.floor(x / BLOK), Math.floor(z / BLOK)) : 0);
  const gemaakt = new Map();
  const blok = (i, j) => {
    const k = i + ',' + j;
    if (!gemaakt.has(k)) {
      const L = [],
        a = i * BLOK + STRAAT / 2,
        b = (i + 1) * BLOK - STRAAT / 2,
        c = j * BLOK + STRAAT / 2,
        d = (j + 1) * BLOK - STRAAT / 2,
        h = top(i, j),
        n = 6;
      for (let q = 0; q < n; q++) {
        const s = a + ((b - a) * q) / n,
          t = a + ((b - a) * (q + 1)) / n,
          u = c + ((d - c) * q) / n,
          v = c + ((d - c) * (q + 1)) / n;
        L.push([s, c, t, c, 0, h], [s, d, t, d, 0, h], [a, u, a, v, 0, h], [b, u, b, v, 0, h]);
      }
      gemaakt.set(k, L);
    }
    return gemaakt.get(k);
  };
  return {
    binnen,
    vloer,
    muren(x, z, straal, doe) {
      for (let i = Math.floor((x - straal) / BLOK); i <= Math.floor((x + straal) / BLOK); i++)
        for (let j = Math.floor((z - straal) / BLOK); j <= Math.floor((z + straal) / BLOK); j++) blok(i, j).forEach(doe);
    },
    palen(x, z, straal, doe) {
      for (let i = Math.floor((x - straal) / 20); i <= Math.floor((x + straal) / 20); i++)
        for (let j = Math.floor((z - straal) / BLOK); j <= Math.floor((z + straal) / BLOK) + 1; j++)
          if (!inBlok(j * BLOK + 5.5)) doe({ x: i * 20, z: j * BLOK + 5.5, y: 0, h: 5, r: 0.12 });
    },
  };
}
