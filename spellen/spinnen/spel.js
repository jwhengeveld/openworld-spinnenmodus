// Spinnenmodus: een koerier van de daken. Slingeren aan een draad, tegen gevels op en pakjes bezorgen van dak naar dak.
// De beweging is die van swingverse (map bron, MIT); dit bestand is het spel eromheen.
import * as T from 'three';
import { haak, G, ground, STAD, pl, input, sfx, ui, streetAt, toonUitslag, sluitUitslag, klok, ver, LAAG, tekst as t, spelId, bewaar, haal } from 'openworld';
import { terrain, terug } from 'openworld/engine/kern/core.js';
import { kleed } from 'openworld/engine/leven/mensen.js';
import { ingedrukt } from 'openworld/engine/kern/input.js';
import { zetLive } from 'openworld/engine/kern/live.js';
import { setView } from 'openworld/engine/beeld/view.js';
import { stroomKlaar } from 'openworld/engine/wereld/world.js';
import { vakKlaar } from 'openworld/engine/wereld/vakken.js';
import { laadKaart } from 'openworld/spellen/vleugelpak/hoogte.js';
import { maakKoerier } from './koerier.js';
import { stad, vlakDak, hogePlekken } from './stad.js';
import { maakRoute, richttijd, sterren } from './route.js';
import * as F from './figuur.js';
import { volg, opnieuw } from './camera.js';
import { tik, toonScherm, laatLos } from './scherm.js';

const NAAM = 'spinnen';
let zuil,
  pakje,
  st = null, // de stand van de ronde zolang het spel loopt
  plekken = [],
  ronde = 0;
const inv = { x: 0, y: 0, ren: false, draad: false, spring: false, duik: false },
  m = { x: 0, y: 0, z: 0 }; // waar de koerier getekend wordt
/* het klimpak: groen, met een oranje helm en rugzak */
const JAS = [0.02, 0.2, 0.05, 0.93],
  BROEK = [0.015, 0.14, 0.035, 0.92];

/** de hoge daken rond het begin van de stad; een stad mag ze zelf noemen in stad.json onder "daklijn" */
async function zoekPlekken() {
  await laadKaart();
  const [cx, cz] = STAD.start || STAD.startWeg || [0, 0];
  plekken = (STAD.daklijn?.length ? STAD.daklijn : hogePlekken(cx, cz)).map((p, i) => {
    const straat = p.naam || streetAt(p.x, p.z);
    return { id: 'dak' + i, x: p.x, z: p.z, straat, n: i + 1 };
  });
}
const plekNaam = p => (p.straat ? t('dakStraat', { straat: p.straat }) : t('dak', { n: p.n }));

function bouw(scene) {
  F.bouw(scene);
  zuil = new T.Mesh(
    new T.CylinderGeometry(1.1, 1.1, 40, 18, 1, true).translate(0, 20, 0),
    new T.MeshBasicMaterial({
      color: 0xff8a1f,
      transparent: true,
      opacity: 0.34,
      side: T.DoubleSide,
      depthWrite: false,
    })
  );
  pakje = new T.Mesh(
    new T.BoxGeometry(0.7, 0.5, 0.55),
    new T.MeshStandardMaterial({ color: 0xb98a52, roughness: 0.8 })
  );
  zuil.visible = pakje.visible = false;
  scene.add(zuil, pakje);
  haak('figuren', (human, zetMens) => {
    if (st && st.klaar) F.teken(zetMens, st.s, m, st.uit);
  });
  haak('handen', () => (st && st.klaar ? F.handen(st.s.fase) : null), true);
  addEventListener('blur', laatLos); // een knop die je loslaat terwijl het venster wegvalt mag niet blijven hangen
}

function start({ stand = 'route', plek = '' } = {}) {
  zetLive(false);
  setView('3d', true);
  const nr = ++ronde,
    p = plekken.find(q => q.id === plek),
    x = p ? p.x : pl.x,
    z = p ? p.z : pl.z;
  st = {
    soort: stand,
    plek: p,
    k: null, // de koerier zelf (koerier.js)
    s: null,
    kleren: [pl.t1, pl.t2],
    klaar: false,
    route: [],
    nu: 0,
    tijd: 0,
    richt: 0,
    uit: 0,
    laatste: 'grond',
    vergeetT: 0,
    veilig: { x, y: ground(x, z).h, z },
    yaw: pl.yaw,
    pitch: pl.pitch,
  };
  kleed(pl, pl.fig, JAS, BROEK);
  Object.assign(pl, { mode: 'plane', show: false, fp: false, nitroOn: false, air: 0, pitch: -0.18, x, z });
  F.toon(true);
  toonScherm(true);
  opnieuw();
  document.getElementById('fade')?.classList.add('on');
  G.eye.set(x, st.veilig.y + 20, z);
  vakKlaar(x, z)
    .then(() => Promise.race([Promise.all([laadKaart(), stroomKlaar(x, z)]), new Promise(r => setTimeout(r, 15000))]))
    .then(() => {
      if (!st || nr !== ronde) return;
      zetNeer(x, z, !!p);
      document.getElementById('fade')?.classList.remove('on');
    });
}

function zetNeer(x, z, opDak) {
  const y = stad.vloer(x, z, opDak ? 1e4 : ground(x, z).h);
  st.k = maakKoerier(stad, x, y, z, pl.yaw);
  const s = (st.s = st.k.s);
  st.veilig = { x, y: ground(x, z).h, z };
  Object.assign(m, { x, y: s.y, z });
  Object.assign(pl, { x, y: s.y, z });
  st.klaar = true;
  st.route = st.soort === 'route' ? maakRoute(x, z, vlakDak) : [];
  st.richt = richttijd(x, z, st.route);
  if (st.route.length) {
    wijs();
    pl.yaw = Math.atan2(-(st.route[0].x - x), -(st.route[0].z - z));
    ui.toast(t('start', { n: st.route.length }), NAAM);
  } else if (st.soort === 'route') ui.toast(t('geenRoute'), NAAM);
}

/** de paal en het pakje op het volgende dak */
function wijs() {
  const q = st.route[st.nu];
  zuil.visible = pakje.visible = !!q;
  if (!q) return;
  zuil.position.set(q.x, q.h, q.z);
  pakje.position.set(q.x, q.h + 0.6, q.z);
}

function stop() {
  if (!st) return;
  ronde++;
  const { kleren, veilig, yaw } = st;
  st = null;
  F.toon(false);
  toonScherm(false);
  zuil.visible = pakje.visible = false;
  sluitUitslag();
  document.getElementById('fade')?.classList.remove('on');
  kleed(pl, pl.fig, ...kleren);
  if (pl.mode === 'plane')
    Object.assign(pl, {
      mode: 'walk',
      show: true,
      fp: false,
      x: veilig.x,
      z: veilig.z,
      y: ground(veilig.x, veilig.z, veilig.y + 1).h,
      yaw,
      pitch: -0.06,
      vx: 0,
      vz: 0,
      vy: 0,
      v: 0,
    });
}

function stap(dt) {
  if (!st?.klaar) return;
  const { s, k } = st,
    aan = input.enabled;
  inv.x = aan ? input.x : 0;
  inv.y = aan ? input.y : 0;
  inv.draad = aan && !!(input.fire || input.mouseHeld || tik.draad);
  inv.spring = aan && !!(ingedrukt('Space') || tik.spring);
  inv.duik = aan && !!(ingedrukt('KeyE') || tik.duik);
  inv.ren = aan && (input.run || s.fase !== 'grond' || document.body.classList.contains('touch'));
  // gevels en lantaarns komen pas als hun stuk kaart geladen is
  if ((st.vergeetT -= dt) <= 0) {
    st.vergeetT = 1.5;
    k.vergeet();
  }
  k.stap(dt, inv, pl.yaw, pl.pitch);
  pl.yaw += s.draai;
  if (s.fase !== st.laatste) {
    if (s.fase === 'lijn' || s.fase === 'trek') {
      st.uit = 0;
      sfx.ok?.();
    }
    st.laatste = s.fase;
  }
  const hier = { x: s.x, z: s.z };
  terug(hier, 4);
  if (hier.x !== s.x || hier.z !== s.z) k.zet(hier.x, stad.vloer(hier.x, hier.z, s.y), hier.z, pl.yaw); // de rand van de kaart
  if (stad.water(s.x, s.z, s.y)) {
    const v = st.veilig;
    k.zet(v.x, v.y, v.z, pl.yaw);
    ui.toast(t('nat'), NAAM);
  } else if (s.fase === 'grond' && Math.abs(s.y - terrain(s.x, s.z)) < 1.5) Object.assign(st.veilig, { x: s.x, y: s.y, z: s.z });
  st.uit = Math.min(1, st.uit + dt / 0.12);
  // de kern rekent met een smal lijf: tegen een gevel tekenen we hem er een stukje vanaf
  const af = s.fase === 'muur' ? 0.22 : 0;
  m.x = s.x + s.nx * af;
  m.y = s.y;
  m.z = s.z + s.nz * af;
  const v = Math.hypot(s.vx, s.vz);
  Object.assign(pl, { x: m.x, y: m.y, z: m.z, v });
  pl.ph += (s.fase === 'muur' ? Math.max(v, Math.abs(s.vy)) : v) * dt;
  if (s.fase !== 'muur' && v > 1) pl.h = Math.atan2(-s.vz, s.vx);
  else if (s.fase === 'muur') pl.h = Math.atan2(s.nz, -s.nx);
  if (st.route.length && st.nu < st.route.length) bezorg(dt);
}

function bezorg(dt) {
  st.tijd += dt;
  pakje.rotation.y += dt;
  const q = st.route[st.nu];
  if (Math.hypot(q.x - st.s.x, q.z - st.s.z) > 3.5 || Math.abs(st.s.y - q.h) > 3) return;
  st.nu++;
  wijs();
  if (st.nu < st.route.length) {
    sfx.ok?.();
    ui.toast(t('bezorgd', { n: st.route.length - st.nu }), NAAM);
  } else klaar();
}

const recordNaam = plek => 'tijd-' + (plek || 'hier');
function klaar() {
  const { tijd, richt, soort, plek } = st,
    n = sterren(tijd, richt);
  const oud = haal(recordNaam(plek?.id))?.tijd;
  if (!oud || tijd < oud) bewaar(recordNaam(plek?.id), { tijd });
  sfx.win?.();
  const w = { stand: soort, plek: plek?.id || '' };
  toonUitslag({
    kop: t('klaar'),
    baan: t('naam'),
    meta: { gewonnen: true },
    rijen: [
      { naam: t('tijd'), tijd: klok(tijd, true), ik: true },
      { naam: t('sterren'), tijd: '★'.repeat(n) + '☆'.repeat(3 - n) },
      { naam: t('richt'), tijd: klok(richt) },
    ],
    knoppen: [
      [t('nieuweRoute'), () => G.naarSpel(spelId(NAAM), w)],
      [t('rondlopen'), () => G.switchMode('vrij')],
    ],
  });
}

function stand() {
  if (!st?.klaar) return null;
  const s = st.s,
    q = st.route[st.nu];
  if (q) {
    const d = Math.round(q.h - s.y);
    return {
      groot: st.nu,
      eenheid: t('vanPakjes', { n: st.route.length }),
      t: klok(st.tijd),
      s: t('dakInfo', {
        afstand: ver(Math.hypot(q.x - s.x, q.z - s.z)),
        hoogte: d >= 0 ? t('hoger', { m: d }) : t('lager', { m: -d }),
      }),
    };
  }
  return {
    groot: Math.round(Math.hypot(s.vx, s.vy, s.vz) * 3.6),
    eenheid: t('kmu'),
    s: t('boven', { m: Math.max(0, Math.round(s.y - terrain(s.x, s.z))) }),
  };
}

const KNOPPEN = {
  vliegen: {
    id: NAAM,
    get naam() {
      return t('naam');
    },
    stick: 'loop',
    get k() {
      const ren = ['ShiftLeft', t('hulpRen')],
        draad = ['KeyF', t('draad')];
      return { ja: ['Space', t('spring')], nee: ['KeyE', t('duik')], R: draad, ZR: draad, ZL: ren, L: ren, LS: ren, links: null };
    },
  },
};

export default {
  id: NAAM,
  get naam() {
    return t('naam');
  },
  get desc() {
    return t('desc');
  },
  get knoppen() {
    return KNOPPEN;
  },
  regels: {
    toestel: {
      stap: () => {},
      // de speler is al verplaatst in stap() hieronder; hier alleen de camera
      camera: (dt, cam, zetFov) => {
        if (!st?.klaar) return;
        const keek = st.yaw !== pl.yaw || st.pitch !== pl.pitch;
        volg(dt, cam, m, st.s, keek, stad);
        zetFov(cam, 66, dt);
        st.yaw = pl.yaw;
        st.pitch = pl.pitch;
      },
      actie: () => {}, // E is duiken, zie stap()
    },
    deuren: false,
    spul: false,
  },
  tekening: 'M4 3h9M13 3l-4 10M9 13.5a1.8 1.8 0 1 0 .1 0M9 17v3M9 17l-3 4M9 17l4 3',
  instellingen: [
    {
      sleutel: 'stand',
      get naam() {
        return t('stand');
      },
      std: 'route',
      opties: () => [
        { w: 'route', t: t('route') },
        { w: 'vrij', t: t('vrij') },
      ],
    },
    {
      sleutel: 'plek',
      get naam() {
        return t('plek');
      },
      std: 'dak0',
      opties: () => [
        ...plekken.map(p => ({ w: p.id, t: plekNaam(p), kaart: { punten: [[p.x, p.z]] } })),
        { w: '', t: t('hier') },
      ],
    },
  ],
  laad: zoekPlekken,
  record: w => {
    const v = haal(recordNaam(w.plek))?.tijd;
    return w.stand === 'route' && v ? t('record', { tijd: klok(v, true) }) : '';
  },
  bouw,
  start,
  stop,
  stap,
  stand,
  markers: () => {
    const q = st?.route[st.nu];
    return q ? [{ x: q.x, z: q.z, r: 8, c: '#ff8a1f', s: '#7a3a00', tx: '' }] : [];
  },
  hulp: mode =>
    mode !== 'plane'
      ? null
      : [
          [t('hulpDraad'), t('muisOfF')],
          [t('hulpSpring'), t('spatie')],
          [t('hulpDuik'), 'E'],
          [t('hulpRen'), 'Shift'],
          [t('hulpLopen'), 'W A S D'],
        ],
  muziek: () => ({ naam: 'vlucht', lagen: LAAG(0.6, st?.s?.fase === 'lijn' ? 0.6 : 0) }),
  fase: () => st?.s?.fase || '',
  /* voor de proef */ proef: () => ({ st, plekken }),
};
