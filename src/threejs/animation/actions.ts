import {action, type RotationKey} from './pose';
const keys = (...rows: [number, number, number, number][]): RotationKey[] => rows.map(([time,x,y,z])=>({time,rotation:[x,y,z]}));

/** Coordinated poses: the collar/neck stays quiet; hips and torso carry turns. */
export const actions = {
  idle: action('Quiet supported idle',4.6,{
    torso:keys([0,.012,0,0],[2,.006,0,0],[4.6,.012,0,0]),
  },true),
  sit: action('Phone / supported sitting',1,{
    head:keys([0,.24,0,-.012]),neck:keys([0,0,0,0]),torso:keys([0,.04,0,0]),
  }),
  walk: action('Walk / pelvis-led counter motion',.80,{
    hips:keys([0,.01,.018,-.009],[.4,.01,-.018,.009],[.8,.01,.018,-.009]),
    torso:keys([0,.028,-.025,.009],[.4,.028,.025,-.009],[.8,.028,-.025,.009]),
    shoulderL:keys([0,.012,0,0],[.4,-.018,0,0],[.8,.012,0,0]),
    shoulderR:keys([0,-.018,0,0],[.4,.012,0,0],[.8,-.018,0,0]),
    upperArmL:keys([0,-.24,0,.10],[.4,.09,0,.10],[.8,-.24,0,.10]),
    upperArmR:keys([0,.09,0,-.10],[.4,-.24,0,-.10],[.8,.09,0,-.10]),
    forearmL:keys([0,-.28,0,0],[.4,-.42,0,0],[.8,-.28,0,0]),
    forearmR:keys([0,-.42,0,0],[.4,-.28,0,0],[.8,-.42,0,0]),
  },true),
  stop: action('Brake / arms settle after torso',1.25,{
    hips:keys([0,.012,0,0],[.4,-.008,0,0],[1.25,0,0,0]),
    torso:keys([0,.028,0,0],[.35,-.018,0,0],[.8,.016,0,0],[1.25,.012,0,0]),
    upperArmL:keys([0,-.13,0,.10],[.42,-.19,0,.10],[.82,-.07,0,.10],[1.25,-.10,0,.10]),
    upperArmR:keys([0,-.03,0,-.10],[.48,-.15,0,-.10],[.9,-.08,0,-.10],[1.25,-.10,0,-.10]),
    forearmL:keys([0,-.40,0,0],[1.25,-.32,0,0]),forearmR:keys([0,-.35,0,0],[1.25,-.32,0,0]),
  }),
  turn: action('Step turn / body follows attention',1.8,{
    head:keys([0,0,0,0],[.35,0,-.18,0],[1.15,0,-.09,0],[1.8,0,0,0]),
    torso:keys([0,.012,0,0],[.5,.012,-.09,-.008],[1.3,.012,-.035,0],[1.8,.012,0,0]),
    shoulderL:keys([0,0,0,0],[.7,0,-.025,0],[1.8,0,0,0]),
    shoulderR:keys([0,0,0,0],[.7,0,-.025,0],[1.8,0,0,0]),
  }),
  lookUp: action('Look up / chest supports gaze',1.7,{
    head:keys([0,.24,0,-.012],[.85,-.035,.37,0],[1.7,-.025,.36,0]),
    torso:keys([0,.04,0,0],[1.2,.005,.16,0],[1.7,.008,.15,0]),
  }),
  lookAround: action('Glance / torso anticipates departure',1.6,{
    head:keys([0,.045,-.17,0],[.8,0,-.28,0],[1.6,0,-.26,0]),
    torso:keys([0,.012,-.045,0],[1.1,.012,-.13,0],[1.6,.012,-.12,0]),
  }),
  gesture: action('Ask / small supported hand gesture',2.5,{
    upperArmR:keys([0,-.10,0,-.10],[.35,-.13,0,-.08],[.85,-.36,0,.035],[1.5,-.34,0,.035],[2.5,-.10,0,-.10]),
    forearmR:keys([0,-.32,0,0],[.9,-.66,-.05,0],[1.55,-.61,-.05,0],[2.5,-.32,0,0]),
    handR:keys([0,0,0,0],[1,-.06,0,-.22],[1.6,-.06,0,-.20],[2.5,0,0,0]),
    head:keys([0,.045,-.17,0],[.65,.08,-.19,0],[1.4,.035,-.17,0],[2.5,.045,-.17,0]),
    torso:keys([0,.012,-.045,0],[.85,.035,-.07,0],[2.5,.012,-.045,0]),
  }),
  react: action('Reply / compact nod and shoulder response',1.5,{
    head:keys([0,-.025,.36,0],[.4,.025,.36,0],[.9,-.04,.36,0],[1.5,-.025,.36,0]),
    torso:keys([0,.008,.15,0],[.55,.018,.16,0],[1.5,.008,.15,0]),
    shoulderL:keys([0,0,0,0],[.5,-.025,0,-.015],[1.5,0,0,0]),
  }),
};
