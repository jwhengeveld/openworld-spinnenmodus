// De slingerkern van swingverse in onze stad: zet hem neer, reken in vaste stappen en vertel het spel waar de koerier is en wat hij doet.
import { Vector3 } from 'three';
import { createMotor } from '../../bron/motor.js';
import { maakWereld, SCHAAL } from '../../wereld.js';

const STAP = 1 / 60;
const p = new Vector3();
/** wat hij doet, in de woorden van figuur.js */
const fase = a =>
  a.move === 'zip' || a.move === 'point'
    ? 'trek'
    : a.anchor
      ? 'lijn'
      : a.wall || a.runWall
        ? 'muur'
        : a.mode === 'ground' || a.mode === 'land'
          ? 'grond'
          : 'lucht';

export function maakKoerier(stad, x, y, z, yaw) {
  const wereld = maakWereld(stad, y),
    motor = createMotor(wereld.ctx),
    vorig = new Vector3(),
    nu = new Vector3(),
    anker = new Vector3();
  let rest = 0,
    tijd = 0,
    net = {};
  const s = { x, y, z, vx: 0, vy: 0, vz: 0, fase: 'grond', nx: 0, nz: 0, anker, rol: 0, raak: { t: 0, x: 0, z: 0 }, draai: 0, hoek: yaw };
  function zet(x, y, z, yaw) {
    motor.reset(wereld.naar({ x, y, z }, p), yaw);
    wereld.van(motor.position, nu);
    vorig.copy(nu);
    rest = 0;
    lees(0);
  }
  function lees(k) {
    const a = motor.action,
      v = motor.velocity;
    s.x = vorig.x + (nu.x - vorig.x) * k;
    s.y = vorig.y + (nu.y - vorig.y) * k;
    s.z = vorig.z + (nu.z - vorig.z) * k;
    s.vx = v.x / SCHAAL;
    s.vy = v.y / SCHAAL;
    s.vz = v.z / SCHAAL;
    s.fase = fase(a);
    s.hoek = motor.yaw;
    if (a.anchor) wereld.van(a.anchor, anker);
    const m = a.wall || a.runWall?.normal || a.runWall;
    if (s.fase === 'muur' && m && Number.isFinite(m.x)) {
      s.nx = m.x;
      s.nz = m.z;
    }
    s.rol = a.move === 'roll' ? Math.max(0.01, 0.55 * (1 - a.moveAge / 0.66)) : 0;
    s.raak.t = s.fase === 'muur' ? 1 : 0;
    s.raak.x = s.nx;
    s.raak.z = s.nz;
  }
  zet(x, y, z, yaw);
  return {
    s,
    motor,
    zet,
    vergeet: wereld.vergeet,
    /** inv: { x, y, ren, draad, spring, duik }; yaw en pitch van de camera */
    stap(dt, inv, yaw, pitch) {
      s.draai = 0;
      net.draad ||= inv.draad && !net.wasDraad;
      net.los ||= !inv.draad && net.wasDraad;
      net.spring ||= inv.spring && !net.wasSpring;
      net.wasDraad = inv.draad;
      net.wasSpring = inv.spring;
      for (rest = Math.min(rest + dt, 0.1); rest >= STAP; rest -= STAP) {
        vorig.copy(nu);
        motor.step(
          (tijd += STAP),
          STAP,
          {
            x: inv.x,
            y: inv.y,
            run: inv.ren,
            grip: inv.draad,
            gripDown: net.draad,
            gripUp: net.los,
            jump: inv.spring,
            jumpDown: net.spring,
            dive: inv.duik,
          },
          yaw,
          pitch
        );
        net.draad = net.los = net.spring = false;
        s.draai += motor.action.swivel;
        wereld.van(motor.position, nu);
      }
      lees(rest / STAP);
    },
  };
}
