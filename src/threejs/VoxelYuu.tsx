import {useCurrentFrame, useVideoConfig} from 'remotion';
import {Block, Segment, type V3} from './voxel';

export const ease = (frame: number, from: number, to: number) => {
  const t = Math.max(0, Math.min(1, (frame - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

const Head = ({frame}: {frame: number}) => {
  const glance = ease(frame, 103, 125);
  const blink = frame >= 109 && frame <= 114 ? Math.sin((frame - 109) / 5 * Math.PI) : 0;
  return <group name="Head pivot" position={[0, .48, .012]} rotation={[.34 - glance * .09, -glance * .09, -.018]}>
    <Block at={[0, .005, 0]} size={[.14, .095, .14]} surface="skinShade"/>
    <Block at={[0, .19, 0]} size={[.39, .36, .34]} surface="skin"/>
    <Block at={[0, .042, .008]} size={[.34, .065, .315]} surface="skin"/>
    <Block at={[0, .123, .181]} size={[.036, .045, .037]} surface="skinShade"/>
    <Block at={[.003, .079, .176]} size={[.066, .009, .012]} surface="skinShade"/>
    {([-1, 1] as const).map(s => <group key={s}>
      <Block at={[s * .204, .17, -.015]} size={[.04, .079, .085]} surface="skinShade"/>
      <Block at={[s * .213, .18, .018]} size={[.022, .042, .024]} surface="skin"/>
      <Block at={[s * .09, .245, .178]} size={[.09, .016, .015]} surface="hair" rotate={[0, 0, s * .025]}/>
      <group position={[s * .089, .205, .178]} scale={[1, 1 - blink * .91, 1]}>
        <Block at={[0, 0, 0]} size={[.084, .036, .012]} surface="white"/>
        <Block at={[-.007 - glance * .008, -.002, .009]} size={[.037, .034, .01]} surface="eyes"/>
        <Block at={[-.007 - glance * .008, -.002, .015]} size={[.019, .028, .006]} surface="hair"/>
        <Block at={[-.015 - glance * .008, .007, .019]} size={[.008, .008, .004]} surface="white" shadow={false}/>
      </group>
      <Block at={[s * .184, .27, -.018]} size={[.05, .19, .32]} surface="hair"/>
      <Block at={[s * .176, .192, -.054]} size={[.048, .08, .17]} surface="hair"/>
    </group>)}
    <Block at={[0, .376, -.006]} size={[.43, .082, .38]} surface="hair"/>
    <Block at={[0, .258, -.174]} size={[.409, .24, .054]} surface="hair"/>
    {[
      [-.165, .327, .073, .11], [-.09, .315, .083, .15], [-.008, .343, .075, .1],
      [.065, .32, .08, .135], [.146, .342, .09, .105],
    ].map(([x, y, w, h], i) => <Block key={i} at={[x, y, .176]} size={[w, h, .065]} surface={i === 2 ? 'hairEdge' : 'hair'} rotate={[0, 0, (i % 2 ? -.06 : .04)]}/>)}
    <Block at={[-.092, .426, -.024]} size={[.15, .042, .24]} surface="hair" rotate={[0, 0, -.05]}/>
    <Block at={[.034, .443, -.065]} size={[.055, .052, .11]} surface="hairEdge" rotate={[0, 0, .18]}/>
    <Block at={[.13, .412, -.05]} size={[.095, .032, .23]} surface="hair"/>
  </group>;
};

/** One reusable seated rigid puppet. Metres, Y up, face/feet towards +Z. */
export const VoxelYuu = ({position = [-.67, 0, 0]}: {position?: V3}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const breath = Math.sin(frame / fps * Math.PI * 2 / 3.8);
  return <group name="Asakura Yuu / school uniform" position={position}>
    <Block at={[0, .548, .055]} size={[.36, .14, .25]} surface="trousers"/>
    {([-1, 1] as const).map(s => <group key={s} name={s === 1 ? 'Right seated leg' : 'Left seated leg'}>
      <Block at={[s * .105, .536, .23]} size={[.16, .13, .39]} surface="trousers"/>
      <Block at={[s * .105, .30, .425]} size={[.145, .39, .15]} surface="trousers" rotate={[-.035, 0, 0]}/>
      <Block at={[s * .105, .10, .44]} size={[.143, .05, .155]} surface="trousers"/>
      <Block at={[s * .105, .052, .49]} size={[.17, .085, .27]} surface="shoes"/>
      <Block at={[s * .105, .016, .49]} size={[.177, .026, .277]} surface="sole"/>
      <Block at={[s * .105, .088, .515]} size={[.115, .018, .08]} surface="shoes"/>
    </group>)}
    <group name="Breathing torso" position={[0, .58, .025]} rotation={[.026 + breath * .004, 0, breath * .0015]}>
      <Block at={[0, .202, 0]} size={[.405, .421, .222]} surface="navy"/>
      <Block at={[0, .004, .012]} size={[.42, .065, .23]} surface="navy"/>
      <Block at={[0, .302, .116]} size={[.132, .205, .012]} surface="white"/>
      <Block at={[0, .362, .133]} size={[.036, .042, .014]} surface="tie" rotate={[0, 0, .08]}/>
      <Block at={[0, .278, .134]} size={[.032, .13, .014]} surface="tie"/>
      {([-1, 1] as const).map(s => <group key={s}>
        <Block at={[s * .073, .317, .132]} size={[.045, .19, .025]} surface="lapel" rotate={[0, 0, -s * .18]}/>
        <Block at={[s * .044, .401, .126]} size={[.055, .05, .025]} surface="white" rotate={[0, 0, s * .22]}/>
        <Block at={[s * .135, .077, .122]} size={[.092, .018, .016]} surface="lapel"/>
      </group>)}
      <Block at={[.136, .281, .126]} size={[.048, .05, .018]} surface="brass"/>
      <Block at={[.136, .283, .138]} size={[.025, .028, .007]} surface="navy"/>
      {[.17, .089].map(y => <Block key={y} at={[.012, y, .129]} size={[.014, .014, .012]} surface="brass"/>)}
      <Head frame={frame}/>
      <group name="Right arm and phone">
        <Segment a={[.235, .37, 0]} b={[.25, .145, .105]} width={.115} depth={.145} surface="navy"/>
        <Segment a={[.25, .145, .105]} b={[.188, .17, .315]} width={.106} depth={.126} surface="navy"/>
        <Segment a={[.188, .17, .30]} b={[.181, .174, .345]} width={.105} depth={.124} surface="white"/>
        <Block at={[.176, .18, .371]} size={[.085, .075, .102]} surface="skin" rotate={[-.22, 0, 0]}/>
        <group name="Phone held against palm" position={[.112, .217, .386]} rotation={[-.42, 0, -.04]}>
          <Block at={[0, 0, 0]} size={[.124, .218, .023]} surface="phone"/>
          <Block at={[0, .002, -.014]} size={[.106, .18, .006]} surface="screen" shadow={false}/>
          <Block at={[-.038, .075, .015]} size={[.032, .042, .012]} surface="rubber"/>
          <Block at={[-.038, .078, .023]} size={[.014, .014, .005]} surface="steel"/>
          <Block at={[.057, -.032, -.013]} size={[.032, .059, .034]} surface="skin"/>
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
