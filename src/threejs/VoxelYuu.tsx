import {useCurrentFrame, useVideoConfig} from 'remotion';
import {Block, Segment, type V3} from './voxel';
import {PhoneGrip, UniformJacket, YuuHeadGeometry} from './YuuGeometry';

export const ease = (frame: number, from: number, to: number) => {
  const t = Math.max(0, Math.min(1, (frame - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

const Head = ({frame}: {frame: number}) => {
  const glance = ease(frame, 94, 119);
  const eyes = ease(frame, 86, 98);
  const blink = frame >= 77 && frame <= 83 ? Math.sin((frame - 77) / 6 * Math.PI) : 0;
  const settle = ease(frame, 45, 73);
  return <group name="Head pivot" position={[0, .49, .012]}
    rotation={[.38 - settle * .08 + glance * .025, glance * .34, -.025 - glance * .015]}>
    <YuuHeadGeometry blink={blink} gaze={eyes}/>
  </group>;
};

/** One reusable seated rigid puppet. Metres, Y up, face/feet towards +Z. */
export const VoxelYuu = ({position = [-.67, 0, 0]}: {position?: V3}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const breath = Math.sin(frame / fps * Math.PI * 2 / 3.8);
  const lower = ease(frame, 43, 74);
  const swipe = ease(frame, 16, 30) * (1 - ease(frame, 32, 43));
  const wrist: V3 = [.171, .205 - lower * .048, .325 + lower * .024];
  return <group name="Asakura Yuu / school uniform" position={position}>
    <Block at={[0, .548, .055]} size={[.36, .14, .25]} surface="trousers"/>
    {([-1, 1] as const).map(s => <group key={s} name={s === 1 ? 'Right seated leg' : 'Left seated leg'}>
      <Block at={[s * .105, .536, .23]} size={[.16, .13, .39]} surface="trousers"/>
      <Block at={[s * .105, .30, .425]} size={[.145, .39, .15]} surface="trousers" rotate={[-.035, 0, 0]}/>
      <Block at={[s * .105, .10, .44]} size={[.143, .05, .155]} surface="trousers"/>
      <Block at={[s * .105, .052, .476]} size={[.159, .078, .241]} surface="shoes"/>
      <Block at={[s * .105, .016, .476]} size={[.163, .022, .245]} surface="sole"/>
      <Block at={[s * .105, .088, .515]} size={[.115, .018, .08]} surface="shoes"/>
    </group>)}
    <group name="Breathing torso" position={[0, .58 - lower * .004, .025]}
      rotation={[.036 + breath * .005 - lower * .014, ease(frame, 99, 124) * .025, breath * .0015]}>
      <UniformJacket/>
      <Head frame={frame}/>
      <group name="Right arm and phone">
        <Segment a={[.235, .37, 0]} b={[.25, .145, .105]} width={.115} depth={.145} surface="navy"/>
        <Segment a={[.25, .145, .105]} b={wrist} width={.10} depth={.114} surface="navy"/>
        <group name="Wrist / fingers / phone" position={wrist} rotation={[-.31 + lower * .15, -.04, -.08]}>
          <PhoneGrip thumb={swipe}/>
        </group>
      </group>
      <group name="Left resting arm">
        <Segment a={[-.235, .37, 0]} b={[-.25, .126, .10]} width={.115} depth={.145} surface="navy"/>
        <Segment a={[-.25, .126, .10]} b={[-.165, .033, .28]} width={.105} depth={.12} surface="navy"/>
        <Block at={[-.155, .025, .298]} size={[.10, .07, .048]} surface="white" rotate={[.35, 0, -.2]}/>
        <Block at={[-.136, .008, .343]} size={[.10, .075, .10]} surface="skin" rotate={[.13, -.12, -.14]}/>
      </group>
    </group>
  </group>;
};
