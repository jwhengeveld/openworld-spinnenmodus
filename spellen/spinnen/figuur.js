// De koerier en zijn spullen: helm, rugzak, klosje om zijn pols, de draad met grijper en het mikpunt. Alles wordt één keer gemaakt.
import * as T from 'three';
import { botM } from 'openworld/engine/leven/mensen.js';
import { pl } from 'openworld/engine/speler/player.js';

const stof = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.55, ...o });
const deel = (geo, mat) => {
  const g = new T.Group(),
    m = new T.Mesh(geo, mat);
  m.castShadow = true;
  g.add(m);
  g.matrixAutoUpdate = false;
  return g;
};
let helm, tas, klos, lijn, grijper, mik, groep;
const hand = new T.Vector3(),
  doel = new T.Vector3(),
  X = new T.Vector3(),
  Y = new T.Vector3(),
  Z = new T.Vector3(),
  P = new T.Vector3(),
  M = new T.Matrix4(),
  Q = new T.Quaternion(),
  E = new T.Euler();

export function bouw(scene) {
  groep = new T.Group();
  groep.visible = false;
  const oranje = stof(0xf07c1f),
    donker = stof(0x14382a),
    staal = stof(0x9aa3a8, { metalness: 0.7, roughness: 0.35 });
  helm = deel(new T.SphereGeometry(0.15, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), oranje);
  tas = deel(new T.BoxGeometry(0.22, 0.4, 0.32), oranje);
  klos = deel(new T.BoxGeometry(0.11, 0.08, 0.11), donker);
  lijn = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 1, 6).translate(0, 0.5, 0), stof(0xeef1f2));
  grijper = new T.Mesh(new T.OctahedronGeometry(0.2), staal);
  lijn.frustumCulled = false;
  mik = new T.Mesh(
    new T.TorusGeometry(0.34, 0.07, 6, 20),
    new T.MeshBasicMaterial({ color: 0xff8a1f, depthTest: false, transparent: true, opacity: 0.9 })
  );
  mik.renderOrder = 20;
  lijn.visible = grijper.visible = mik.visible = false;
  groep.add(helm, tas, klos, lijn, grijper, mik);
  scene.add(groep);
}
export function toon(aan) {
  groep.visible = aan;
  if (!aan) lijn.visible = grijper.visible = mik.visible = false;
}
/** het ringetje op het punt waar de lijn heen zou gaan */
export function mikpunt(a, camera) {
  mik.visible = !!a;
  if (!a) return;
  mik.position.set(a.x, a.y, a.z);
  mik.quaternion.copy(camera.quaternion);
  const d = mik.position.distanceTo(camera.position);
  mik.scale.setScalar(Math.max(0.6, d / 18));
}

const arm = (p, f, g) => ({ p, f, d: [1, 0, 0], g });
const HANG = {
    mik: 0,
    pitch: 0,
    R: arm([0.22, 1.95, 0.16], [0.2, 1, 0], 1),
    L: arm([0.2, 1.05, -0.42], [0, -1, -0.3], 0.3),
  },
  ZWEEF = {
    mik: 0,
    pitch: 0,
    R: arm([0.15, 1.2, 0.62], [0, -0.3, 1], 0.3),
    L: arm([0.15, 1.2, -0.62], [0, -0.3, -1], 0.3),
  },
  MUUR = {
    mik: 0,
    pitch: 0,
    R: arm([0.34, 1.75, 0.3], [0.5, 1, 0], 0.4),
    L: arm([0.34, 1.35, -0.3], [0.5, 1, 0], 0.4),
  };
export const handen = fase =>
  fase === 'lijn' || fase === 'trek'
    ? HANG
    : fase === 'lucht'
      ? ZWEEF
      : fase === 'muur' || fase === 'klim'
        ? MUUR
        : null;

/** tekent de koerier in zijn houding op m, en daarna alles wat aan zijn lijf en lijn zit. uitgeschoten: 0..1 */
export function teken(zetMens, s, m, uitgeschoten) {
  const v = Math.hypot(s.vx, s.vz);
  let koers = pl.h,
    pose = 0,
    loop = 0;
  const c = Math.cos(koers),
    z = -Math.sin(koers);
  Y.set(0, 1, 0);
  X.set(c, 0, z);
  if (s.fase === 'lijn' || s.fase === 'trek') {
    Y.set(s.anker.x - m.x, s.anker.y - m.y - 1.1, s.anker.z - m.z).normalize();
    if (s.fase === 'trek') Y.lerp(P.set(0, 1, 0), 0.25).normalize();
  } else if (s.fase === 'muur') {
    X.set(-s.nx, 0, -s.nz);
    const lang = s.vx * -s.nz + s.vz * s.nx;
    if (Math.abs(lang) > 3) {
      // erlangs rennen: kijk vooruit en leun van de muur af
      X.set(-s.nz * Math.sign(lang), 0, s.nx * Math.sign(lang));
      Y.set(s.nx * 0.55, 0.83, s.nz * 0.55);
    }
    loop = Math.max(Math.abs(lang), Math.abs(s.vy));
  } else if (s.fase === 'lucht') Y.set(X.x * 0.22, 1, X.z * 0.22).normalize();
  else loop = v;
  // X vooruit, Y langs het lijf, Z naar rechts
  Z.crossVectors(X, Y).normalize();
  X.crossVectors(Y, Z);
  M.makeBasis(X, Y, Z);
  Q.setFromRotationMatrix(M);
  if (s.rol > 0 && s.fase === 'grond') Q.multiply(new_.setFromAxisAngle(ZAS, -(1 - s.rol / 0.55) * Math.PI * 2));
  E.setFromQuaternion(Q, 'YZX');
  const midden = 1;
  P.set(0, midden, 0).applyQuaternion(Q);
  zetMens(pl, m.x - P.x, m.y + midden - P.y, m.z - P.z, E.y, pose, loop, 1, { pitch: E.z, helling: E.x });
  zet(helm, 5, 0.01, 0.1, 0);
  zet(tas, 3, -0.17, 0.02, 0);
  zet(klos, 16, 0, 0, 0);
  const vast = s.fase === 'lijn' || s.fase === 'trek';
  lijn.visible = grijper.visible = vast;
  if (!vast) return;
  if (botM(pl, 16, M)) hand.setFromMatrixPosition(M);
  else hand.set(m.x, m.y + 1.6, m.z);
  doel.set(s.anker.x, s.anker.y, s.anker.z).sub(hand).multiplyScalar(uitgeschoten);
  lijn.position.copy(hand);
  const l = doel.length() || 0.01;
  lijn.scale.set(1, l, 1);
  lijn.quaternion.setFromUnitVectors(P.set(0, 1, 0), X.copy(doel).divideScalar(l));
  grijper.position.copy(hand).add(doel);
}
const new_ = new T.Quaternion(),
  ZAS = new T.Vector3(0, 0, 1);
function zet(ding, bot, x, y, z) {
  if (botM(pl, bot, ding.matrix, x, y, z)) ding.matrixWorldNeedsUpdate = true;
}
