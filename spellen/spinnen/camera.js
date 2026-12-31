// De camera: ruim achter de koerier, rustig, nooit door een gebouw, en zonder te zoomen met de vaart.
import { G, rayWalls, collide, lerp, clamp, ground } from 'openworld/engine/kern/core.js';
import { pl } from 'openworld/engine/speler/player.js';

const stil = matchMedia('(prefers-reduced-motion: reduce)'),
  punt = { x: 0, z: 0 };
export const minder = () => stil.matches || !!(G.set?.rust ?? document.getElementById('s-rust')?.checked);

let ver = 8,
  fy = 0,
  rust = 0,
  snap = true,
  opzij = 0; // hoe ver de camera van een gevel af schuift
export const opnieuw = () => {
  snap = true;
};

const draai = (van, naar, k) => van + Math.atan2(Math.sin(naar - van), Math.cos(naar - van)) * k;

/** s: de stand van de beweging, m: waar hij nu getekend wordt, keek: heeft de speler zelf rondgekeken? */
export function volg(dt, cam, m, s, keek, w) {
  rust = keek ? 1.4 : rust - dt;
  const v = Math.hypot(s.vx, s.vz);
  // vanzelf meedraaien, maar pas als je zelf even niet kijkt
  if (rust <= 0 && !minder()) {
    if (s.fase === 'muur') pl.yaw = draai(pl.yaw, Math.atan2(s.nx, s.nz), 1 - Math.exp(-dt * 1.2));
    else if (v > 6 && s.fase !== 'grond') pl.yaw = draai(pl.yaw, Math.atan2(-s.vx, -s.vz), 1 - Math.exp(-dt * 0.8));
  }
  pl.pitch = clamp(pl.pitch, -1.1, 0.8);
  const p = pl.pitch,
    cp = Math.cos(p),
    dx = -Math.sin(pl.yaw) * cp,
    dy = Math.sin(p),
    dz = -Math.cos(pl.yaw) * cp,
    mik = m.y + 1.9;
  fy = snap ? mik : lerp(fy, mik, 1 - Math.exp(-dt * 14));
  const lang = 8.5,
    r = s.raak;
  // vlak langs een gevel hangt de camera er een stuk vanaf, anders kijk je tegen de stenen
  opzij = lerp(opzij, r.t > 0 ? 1 : 0, snap ? 1 : 1 - Math.exp(-dt * 2.5));
  const ox = m.x + r.x * 0.6 * opzij,
    oz = m.z + r.z * 0.6 * opzij,
    ax = m.x - dx * lang + r.x * 3.5 * opzij,
    ay = fy - dy * lang + 0.8,
    az = m.z - dz * lang + r.z * 3.5 * opzij,
    t = rayWalls(ox, fy, oz, ax, ay, az),
    wil = t < 1 ? Math.max(0.12, t - 0.45 / lang) : 1;
  // ook een schuin dak mag er niet tussen: tot waar je vrij zicht hebt
  let vrij = wil;
  for (let i = 1; i <= 10; i++) {
    const f = (wil * i) / 10;
    if (w.dicht(lerp(ox, ax, f), lerp(fy, ay, f), lerp(oz, az, f))) {
      vrij = Math.max(0.2, (wil * (i - 1)) / 10);
      break;
    }
  }
  // naar binnen meteen, weer naar buiten rustig
  ver = snap || vrij < ver ? vrij : lerp(ver, vrij, 1 - Math.exp(-dt * 1.5));
  snap = false;
  punt.x = lerp(ox, ax, ver);
  punt.z = lerp(oz, az, ver);
  let y = lerp(fy, ay, ver) + (1 - ver) * 1.2; // dichtbij kijkt hij er iets bovenuit
  collide(punt, 0.5, y - 0.5, 1); // nooit met de lens in een muur
  const { x, z } = punt;
  y = Math.max(y, w.vloer(x, z, y + 1) + 0.4, ground(x, z).h + 0.4);
  cam.position.set(x, y, z);
  // kijk een stukje boven de koerier langs, dan zie je waar je heen gaat
  cam.rotation.set(p, pl.yaw, 0, 'YXZ');
}
