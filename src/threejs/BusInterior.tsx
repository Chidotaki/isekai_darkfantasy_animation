import {useCurrentFrame, useVideoConfig} from 'remotion';
import {Block} from './voxel';
import {CleanHead, CleanJacket} from './CleanVoxelCharacter';
import {MinecraftSkinCharacter} from './MinecraftSkinCharacter';
import {NPC_STUDENT_IDS, type NpcStudentId} from './characterV1';
import {evaluateFaceState, type CharacterSpeechCue, type FacialCue} from './animation/facialExpressions';
import {beat, vectorTrack} from './animation/pose';
import {blinkAt} from './animation/busPerformance';

const Seat = ({
  x,
  z = 0,
  simple = false,
  v1Height = false,
}: {
  x: number;
  z?: number;
  simple?: boolean;
  v1Height?: boolean;
}) => {
  // When v1Height=true, seat cushion top aligns exactly to approved MC_SEAT_TOP_Y = 0.302m (-0.188m)
  // while steel pedestal stays flush on y = 0.000m bus floor.
  const drop = v1Height ? -0.188 : 0;
  const pedH = v1Height ? 0.21 : 0.36;
  const pedY = v1Height ? 0.115 : 0.19;
  return (
    <group name="Upholstered bus seat" position={[x, 0, z]}>
      <Block at={[0, pedY, -.035]} size={[.075, pedH, .10]} surface="steel"/>
      <Block at={[0, .025, -.035]} size={[.32, .045, .23]} surface="steel"/>
      <group position={[0, drop, 0]}>
        <Block at={[0, .395, .1]} size={[.57, .055, .58]} surface="shell"/>
        <Block at={[0, .432, .11]} size={[.56, .09, .55]} surface="seat"/>
        <Block at={[0, .481, .11]} size={[.485, .018, .46]} surface="seatLight"/>
        <group position={[0, .5, -.16]} rotation={[-.07, 0, 0]}>
          <Block at={[0, .33, -.04]} size={[.59, .69, .11]} surface="shell"/>
          <Block at={[0, .33, .024]} size={[.55, .66, .095]} surface="seat"/>
          <Block at={[0, .32, .079]} size={[.44, .55, .025]} surface="seatLight"/>
          <Block at={[0, .652, .024]} size={[.55, .105, .145]} surface="seat"/>
          <Block at={[0, .672, .102]} size={[.36, .108, .018]} surface="white"/>
          {[-.23, .23].map(x => <Block key={x} at={[x, .31, .082]} size={[.008, .57, .008]} surface="piping"/>)}
          {!simple && [-.12, 0, .12].map(x => <Block key={x} at={[x, .30, .094]} size={[.006, .40, .004]} surface="seat" shadow={false}/>)}
        </group>
        {(simple ? [.31] : [-.31, .31]).map(x => <group key={x}>
          <Block at={[x, .53, .09]} size={[.022, .22, .025]} surface="steel"/>
          <Block at={[x, .651, .10]} size={[.055, .042, .32]} surface="shell"/>
          <Block at={[x, .675, .10]} size={[.057, .012, .31]} surface="seat"/>
        </group>)}
      </group>
    </group>
  );
};

const Exterior = ({cinematic = false}: {cinematic?: boolean}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const extra = cinematic ? 8 : 0;
  return <group name="Mountain road / layered morning landscape" position={[0, -1.1, frame / fps * 1.15]}>
    <Block at={[-17, -.12, -2 - extra*2]} size={[30, .24, 65 + extra*4]} surface="field" shadow={false}/>
    <Block at={[-1.5, -.08, -2 - extra*2]} size={[2.4, .15, 65 + extra*4]} surface="road" shadow={false}/>
    <Block at={[-2.6, .51, -2 - extra*2]} size={[.07, .14, 65 + extra*4]} surface="steel" shadow={false}/>
    {Array.from({length: 12 + extra}, (_, i) => <group key={i} position={[0, 0, -24 - extra*4 + i * 4]}>
      <Block at={[-2.6, .26, 0]} size={[.06, .53, .06]} surface="steel" shadow={false}/>
      <group position={[-6.2 - (i % 3) * .85, 0, .5]} rotation={[0, i * .7, 0]}>
        <Block at={[0, .91, 0]} size={[.18, 1.82, .18]} surface="bark" shadow={false}/>
        <Block at={[0, 1.58, 0]} size={[1.32, .50, 1.25]} surface="pine" shadow={false}/>
        <Block at={[.06, 2.0, -.05]} size={[.98, .40, .94]} surface="leaf" shadow={false}/>
        <Block at={[-.05, 2.34, 0]} size={[.59, .30, .62]} surface="pine" shadow={false}/>
        <Block at={[0, 2.60, .04]} size={[.27, .24, .28]} surface="leaf" shadow={false}/>
      </group>
      <Block at={[-13, .8, 0]} size={[5, 1.6, 5]} surface="farPine" shadow={false}/>
      <Block at={[-13.4, 1.9 + (i % 3) * .12, 0]} size={[4, .7, 4]} surface="farPine" shadow={false}/>
      <Block at={[-24, 1.8, 0]} size={[9, 3.6, 6]} surface="mountain" shadow={false}/>
      <Block at={[-24.5, 3.9, 0]} size={[7, .7 + (i % 4) * .4, 5]} surface="mountain" shadow={false}/>
    </group>)}
  </group>;
};

/** Small background puppets share the same block scale and uniform language. */
const Student = ({x, z, variant, cinematic = false}: {x: number; z: number; variant: number; cinematic?: boolean}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const motion = Math.sin(frame / fps * 1.4 + variant * 1.9);
  const t = frame/fps + variant*1.73;
  const phase = t % 7;
  const gesture = cinematic ? beat(phase,2,2.8)*(1-beat(phase,3.5,4.6)) : 0;
  const look = cinematic ? vectorTrack([{time:0,value:[0,0,0]},{time:2.5,value:[.03,.10,-.02]},{time:4,value:[-.02,-.12,.02]},{time:7,value:[0,0,0]}],phase) : [0,0,0];
  const blink = cinematic ? blinkAt(phase,[1.1,5.4]) : 0;
  const hair = variant % 2 ? 'brownHair' : 'darkHair';
  // Paired classmates face each other; the farther reader looks down.
  const yaw = [.68, -.65, -.34, .46, -.55][variant];
  const pitch = [.07, .12, .32, .04, .18][variant];
  return <group name="Background classmate" position={[x, 0, z]}>
    <Block at={[0, .55, .16]} size={[.34, .14, .41]} surface="trousers"/>
    {cinematic ? <group position={[0,.608,0]}><CleanJacket/>
      <Block at={[0,.414,0]} size={[.13,.045,.13]} surface="skin"/>
    </group> : <>
    <Block at={[0, .81, 0]} size={[.38, .43, .22]} surface="navy"/>
    <Block at={[0, .92, .118]} size={[.12, .18, .012]} surface="white"/>
    <Block at={[0, .91, .131]} size={[.032, .15, .012]} surface="tie"/>
    </>}
    <group position={[0, 1.045 - (variant % 3) * .018, 0]} rotation={[pitch + motion * .013 + look[0], yaw + motion * .035 + look[1], motion * .012 + look[2]]}>
      {cinematic ? <CleanHead identity={variant%2?'kairyu':'yuu'} blink={blink} gaze={variant%3-1}/> : <>
      <Block at={[0, 0, 0]} size={[.13, .08, .13]} surface="skinShade"/>
      <Block at={[0, .18, 0]} size={[.35, .33, .30]} surface="skin"/>
      <Block at={[0, .354, -.014]} size={[.38, .06, .33]} surface={hair}/>
      <Block at={[0, .23, -.152]} size={[.36, .23, .04]} surface={hair}/>
      <Block at={[-.09, .299, .15]} size={[.19, .08 + (cinematic ? variant*.009 : 0), .035]} surface={hair}/>
      <Block at={[.09, .319, .15]} size={[.18, .055, .035]} surface={hair}/>
      {[-1, 1].map(s => <group key={s}>
        <Block at={[s * .177, .27, -.025]} size={[.031, .14, .25]} surface={hair}/>
        <Block at={[s * .078, .204, .153]} size={[.065, .023*(1-blink*.94), .004]} surface="white" shadow={false}/>
        <Block at={[s * .078, .203, .156]} size={[.028, .022*(1-blink*.94), .004]} surface="eyes" shadow={false}/>
        <Block at={[s * .078, .235, .153]} size={[.068, .008, .004]} surface={hair} shadow={false}/>
      </group>)}
      <Block at={[0, .149, .155]} size={[.025, .029, .018]} surface="skinLight"/>
      <Block at={[0, .101, .153]} size={[.043, .005, .004]} surface="skinShade" shadow={false}/>
      {variant === 2 && <Block at={[0, .21, -.235]} size={[.16, .22, .14]} surface={hair}/>}</>}

    </group>
    {[-1, 1].map(s => <group key={s} position={[s * .235, .99, 0]} rotation={[.14 + motion * .02 - (s===1 ? gesture*.28 : 0), 0, s * .05]}>
      <Block at={[0, -.18, 0]} size={[.11, .34, .13]} surface="navy"/>
      <Block at={[0, -.35, .025]} size={[.09, .065, .08]} surface="skin"/>
    </group>)}
  </group>;
};

/**
 * V1-consistent background student NPC seated cleanly on a V1-height bus seat.
 * Uses unique NPC Library V1 skins (NEVER reuses Yuu or Kairyu) with deterministic
 * non-synchronized blinking, subtle facial expressions, and restrained seated behavior.
 */
const V1BackgroundStudent = ({
  x,
  z,
  variant,
  npcId,
}: {
  x: number;
  z: number;
  variant: number;
  npcId?: NpcStudentId;
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const character: NpcStudentId = npcId ?? NPC_STUDENT_IDS[variant % NPC_STUDENT_IDS.length];
  const t = frame / fps;

  // Distinct, non-synchronized subtle behaviors per seat using long prime-like periods
  // so 6s and 30s scenes stay naturally alive without repetitive crowd bobbing or synchronized loops.
  let headYaw = 0;
  let headPitch = 0.06;
  let torsoYaw = 0;
  let armR: readonly [number, number, number] = [-0.22, -0.04, 0.08];
  let armL: readonly [number, number, number] = [-0.14, 0.04, -0.08];
  let cues: FacialCue[] = [];
  const speechCues: CharacterSpeechCue[] = [];

  if (variant === 0) {
    // Row 2 window (NPC 01): quietly listening & occasionally nodding toward seatmate (+X), period 13s
    const p = t % 13;
    const listen = beat(p, 1.4, 2.5) * (1 - beat(p, 6.2, 7.6));
    const nod = beat(p, 3.4, 3.85) * (1 - beat(p, 3.85, 4.4));
    headYaw = 0.30 + 0.14 * listen;
    headPitch = 0.05 + 0.07 * nod;
    torsoYaw = 0.10 + 0.03 * listen;
    cues = [
      {fromFrame: 30, toFrame: 180, preset: 'attentive', gaze: 'right'},
      {fromFrame: 180, toFrame: 310, preset: 'subtle_smile', gaze: 'right'},
      {fromFrame: 460, toFrame: 660, preset: 'attentive', gaze: 'right'},
      {fromFrame: 720, toFrame: 860, preset: 'subtle_smile', gaze: 'right'},
    ];
  } else if (variant === 1) {
    // Row 2 aisle (NPC 02): quiet seated conversation toward seatmate (-X) with occasional small hand gesture, period 17s
    const p = t % 17;
    const gesture = beat(p, 1.2, 2.2) * (1 - beat(p, 5.2, 6.6));
    const glanceAisle = beat(p, 10.4, 11.4) * (1 - beat(p, 13.0, 14.2));
    headYaw = -0.36 - 0.08 * gesture + 0.24 * glanceAisle;
    headPitch = 0.05;
    torsoYaw = -0.12;
    armR = [-0.24 - 0.16 * gesture, 0.08, 0.10];
    cues = [
      {fromFrame: 20, toFrame: 210, preset: 'attentive', gaze: 'left'},
      {fromFrame: 210, toFrame: 340, preset: 'subtle_smile', gaze: 'left'},
      {fromFrame: 500, toFrame: 680, preset: 'attentive', gaze: 'left'},
      {fromFrame: 710, toFrame: 840, preset: 'subtle_smile', gaze: 'left'},
    ];
  } else if (variant === 2) {
    // Row 3 aisle (NPC 03): settled idle with occasional calm glance toward aisle, period 19s
    const p = t % 19;
    const glance = beat(p, 2.6, 3.7) * (1 - beat(p, 5.8, 7.0));
    headYaw = -0.08 + 0.36 * glance;
    headPitch = 0.09 - 0.05 * glance;
    torsoYaw = 0.06 * glance;
    cues = [
      {fromFrame: 75, toFrame: 200, preset: 'attentive', gaze: 'right'},
      {fromFrame: 580, toFrame: 710, preset: 'attentive', gaze: 'right'},
    ];
  } else if (variant === 3) {
    // Row 3 right-aisle (NPC 04): calmly looking out right window (+X), period 23s
    const p = t % 23;
    const lookOut = beat(p, 0.8, 2.4) * (1 - beat(p, 13.5, 15.5));
    headYaw = 0.32 + 0.16 * lookOut;
    headPitch = 0.04;
    torsoYaw = 0.07;
    cues = [
      {fromFrame: 20, toFrame: 420, preset: 'neutral', gaze: 'right'},
      {fromFrame: 520, toFrame: 860, preset: 'neutral', gaze: 'right'},
    ];
  } else if (variant === 4) {
    // Row 3 right-window (NPC 05): quiet attentive posture slightly turned toward seatmate, period 11s
    const p = t % 11;
    const adjust = beat(p, 3.2, 4.3) * (1 - beat(p, 6.4, 7.6));
    headYaw = -0.32 - 0.09 * adjust;
    headPitch = 0.07;
    torsoYaw = -0.08;
    cues = [
      {fromFrame: 90, toFrame: 260, preset: 'attentive', gaze: 'left'},
      {fromFrame: 420, toFrame: 600, preset: 'attentive', gaze: 'left'},
    ];
  } else {
    // Row 2 right-window (NPC 06): calm window-gazing female extra, period 29s
    const p = t % 29;
    const windowDrift = beat(p, 1.4, 3.2) * (1 - beat(p, 18.0, 20.5));
    headYaw = 0.36 + 0.14 * windowDrift;
    headPitch = 0.05;
    cues = [
      {fromFrame: 40, toFrame: 280, preset: 'subtle_smile', gaze: 'right'},
      {fromFrame: 540, toFrame: 780, preset: 'subtle_smile', gaze: 'right'},
    ];
  }

  const faceState = evaluateFaceState({
    character,
    frame,
    fps,
    cues,
    speechCues,
  });

  return (
    <MinecraftSkinCharacter
      character={character}
      stance="seated"
      position={[x, 0, z + 0.02]}
      pose={{
        head: [headPitch, headYaw, 0],
        torso: [-0.03, torsoYaw, 0],
        armR,
        armL,
      }}
      faceState={faceState}
    />
  );
};

/** Enclosed cabin with receding rows. The camera stays inside the aisle. */
export const BusInterior = ({cinematic = false, v1Mode = false}: {cinematic?: boolean; v1Mode?: boolean}) => <group name="Occupied school bus cabin">
  <Block at={[.45, -.04, -1.4]} size={[3.15, .08, 8]} surface="floor"/>
  <Block at={[.59, .006, -1.4]} size={[.47, .01, 8]} surface="rubber"/>
  {[.34, .84].map(x => <Block key={x} at={[x, .012, -1.4]} size={[.012, .01, 8]} surface="brass" shadow={false}/>)}
  <Block at={[.45, 2.055, -1.4]} size={[3.2, .11, 8]} surface="ceiling"/>
  <Block at={[.45, .39, -5.35]} size={[3.15, .78, .12]} surface="cream"/>
  <Block at={[.45, 1.86, -5.35]} size={[3.15, .30, .12]} surface="ceiling"/>
  <Block at={[.45, 1.25, -5.35]} size={[.08, 1.0, .12]} surface="cream"/>
  {[-1.06, 1.98].map((x, side) => <group key={x}>
    <Block at={[x, .35, -1.4]} size={[.11, .70, 8]} surface="cream"/>
    <Block at={[x + (side ? -.06 : .06), .43, -1.4]} size={[.025, .23, 8]} surface="trim"/>
    <Block at={[x, 1.86, -1.4]} size={[.13, .29, 8]} surface="cream"/>
    <Block at={[x, .74, -1.4]} size={[.16, .065, 8]} surface="steel"/>
    <Block at={[x, 1.72, -1.4]} size={[.12, .04, 8]} surface="rubber"/>
    <Block at={[x + (side ? -.1 : .1), 1.96, -1.4]} size={[.30, .12, 8]} surface="ceiling" rotate={[0, 0, side ? -.35 : .35]}/>
    {[-5.2, -3.8, -2.4, -1.0, .8, 2.5].map(z => <group key={z}>
      <Block at={[x, 1.23, z]} size={[.11, .98, .065]} surface="rubber"/>
      <Block at={[x + (side ? -.05 : .05), 1.23, z]} size={[.03, 1, .025]} surface="cream"/>
      {[0, 1, 2].map(i => <Block key={i} at={[x + (side ? -.07 : .07), 1.35, z + .065 + i * .035]} size={[.045, .67, .033]} surface={i % 2 ? 'cream' : 'curtain'}/>)}
      <Block at={[x + (side ? -.1 : .1), 1.19, z + .10]} size={[.025, .042, .14]} surface="brass"/>
    </group>)}
  </group>)}
  {[-4.3, -2.4, -.5, 1.4].map(z => <group key={z}>
    <Block at={[.48, 1.99, z]} size={[.32, .025, .43]} surface="light" shadow={false}/>
    <Block at={[-.55, 1.98, z]} size={[.29, .03, .18]} surface="steel"/>
    {[-.08, -.04, 0, .04, .08].map(x => <Block key={x} at={[-.55 + x, 1.961, z]} size={[.012, .008, .13]} surface="rubber" shadow={false}/>)}
  </group>)}
  <Seat x={-.67} v1Height={v1Mode}/>
  <Seat x={.02} v1Height={v1Mode}/>
  {[-1.45, -2.90, -4.35].map(z => <group key={z}>
    {[-.67, .02, 1.05, 1.66].map(x => <Seat key={x} x={x} z={z} simple v1Height={v1Mode}/>)}
  </group>)}
  <Seat x={1.66} z={0} simple v1Height={v1Mode}/>
  <Seat x={-.67} z={1.70} simple v1Height={v1Mode}/>
  {v1Mode ? (
    <>
      <V1BackgroundStudent x={-.67} z={-1.45} variant={0} npcId="npc-student-01"/>
      <V1BackgroundStudent x={.02} z={-1.45} variant={1} npcId="npc-student-02"/>
      <V1BackgroundStudent x={.02} z={-2.90} variant={2} npcId="npc-student-03"/>
      <V1BackgroundStudent x={1.05} z={-2.90} variant={3} npcId="npc-student-04"/>
      <V1BackgroundStudent x={1.66} z={-2.90} variant={4} npcId="npc-student-05"/>
      <V1BackgroundStudent x={1.66} z={-1.45} variant={5} npcId="npc-student-06"/>
    </>
  ) : (
    <>
      <Student x={-.67} z={-1.45} variant={0} cinematic={cinematic}/>
      <Student x={.02} z={-1.45} variant={1} cinematic={cinematic}/>
      <Student x={.02} z={-2.90} variant={2} cinematic={cinematic}/>
      <Student x={1.05} z={-2.90} variant={3} cinematic={cinematic}/>
      <Student x={1.66} z={-2.90} variant={4} cinematic={cinematic}/>
    </>
  )}
  <Exterior cinematic={cinematic}/>
</group>;
