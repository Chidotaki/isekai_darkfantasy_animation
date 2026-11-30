import {action, type RotationKey} from './pose';

const keys = (...rows: [number, number, number, number][]): RotationKey[] => rows.map(([time, x, y, z]) => ({time, rotation: [x, y, z]}));

/** Small authored action library. Contact/root tracks are sampled separately before leg IK. */
export const actions = {
  idle: action('Idle / asymmetrical breath', 4.6, {
    torso: keys([0,.025,0,0], [1.8,.012,.008,-.005], [2.5,.012,.008,-.005], [4.6,.025,0,0]),
    shoulderL: keys([0,0,0,0], [1.9,-.012,0,-.012], [4.6,0,0,0]),
    shoulderR: keys([0,0,0,0], [2.1,-.012,0,.012], [4.6,0,0,0]),
  }, true),
  sit: action('Sitting / phone', 1, {
    head: keys([0,.38,0,-.025]), neck: keys([0,0,0,0]), torso: keys([0,.035,0,0]),
  }),
  walk: action('Walk / counter-swing', .88, {
    torso: keys([0,.035,-.025,.012],[.22,.025,0,0],[.44,.035,.025,-.012],[.66,.025,0,0],[.88,.035,-.025,.012]),
    upperArmL: keys([0,-.28,0,.28],[.44,.23,0,.28],[.88,-.28,0,.28]),
    upperArmR: keys([0,.23,0,-.28],[.44,-.28,0,-.28],[.88,.23,0,-.28]),
    forearmL: keys([0,-.50,0,0],[.44,-1.05,0,0],[.88,-.50,0,0]),
    forearmR: keys([0,-1.05,0,0],[.44,-.50,0,0],[.88,-1.05,0,0]),
    neck: keys([0,-.02,.012,0],[.44,-.02,-.012,0],[.88,-.02,.012,0]),
  }, true),
  stop: action('Stop / settle and follow through', 1.1, {
    torso: keys([0,.035,0,0],[.28,-.022,0,0],[.7,.025,0,0],[1.1,.012,0,0]),
    upperArmL: keys([0,-.16,0,.28],[.36,-.05,0,.28],[1.1,-.12,0,.28]),
    upperArmR: keys([0,.12,0,-.28],[.42,-.18,0,-.28],[1.1,-.12,0,-.28]),
    forearmL: keys([0,-.65,0,0],[1.1,-.50,0,0]), forearmR: keys([0,-.85,0,0],[1.1,-.50,0,0]),
  }),
  turn: action('Turn / eyes-head-shoulders lead feet', 1.8, {
    head: keys([0,0,0,0],[.45,-.03,-.55,0],[1.4,0,-.15,0],[1.8,0,0,0]),
    torso: keys([0,.01,0,0],[.7,.02,-.15,-.015],[1.8,.025,0,0]),
  }),
  lookUp: action('Look up from phone', 1.7, {
    neck: keys([0,0,0,0],[.5,-.08,.08,0],[1.7,-.06,.12,0]),
    head: keys([0,.38,0,-.025],[.8,-.12,.76,-.015],[1.25,-.10,.79,-.015],[1.7,-.12,.76,-.015]),
    torso: keys([0,.035,0,0],[1.1,-.015,.035,0],[1.7,-.007,.03,0]),
  }),
  lookAround: action('Glance toward classmates', 1.6, {
    head: keys([0,.04,-.16,0],[.65,-.02,-.72,.025],[1.6,-.01,-.66,.015]),
    neck: keys([0,0,0,0],[.9,0,-.13,0],[1.6,0,-.13,0]),
  }),
  gesture: action('Ask / open hand toward seat', 2.5, {
    upperArmR: keys([0,-.12,0,-.28],[.3,-.08,0,-.15],[.85,-.42,0,.08],[1.6,-.40,0,.08],[2.5,-.12,0,-.28]),
    forearmR: keys([0,-.50,0,0],[.9,-.83,-.10,0],[1.65,-.75,-.10,0],[2.5,-.50,0,0]),
    handR: keys([0,0,0,0],[1,-.10,0,-.45],[1.65,-.10,0,-.40],[2.5,0,0,0]),
    head: keys([0,.06,-.17,0],[.6,.11,-.21,-.025],[1.25,.04,-.17,-.02],[2.5,.06,-.17,0]),
    torso: keys([0,.012,0,0],[.9,.045,-.02,0],[2.5,.012,0,0]),
  }),
  react: action('Brief reply / nod and shoulder response', 1.5, {
    head: keys([0,-.12,.76,-.015],[.35,-.035,.78,-.015],[.8,-.145,.76,-.015],[1.5,-.12,.76,-.015]),
    torso: keys([0,-.007,.03,0],[.5,.012,.04,0],[1.5,-.007,.03,0]),
    shoulderL: keys([0,0,0,0],[.45,-.04,0,-.025],[1.5,0,0,0]),
  }),
};
