import {useCurrentFrame, useVideoConfig} from 'remotion';
import {Block, Segment, type V3} from './voxel';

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
    <group scale={[.89, .91, .9]}>
    <Block at={[0, .005, 0]} size={[.14, .095, .14]} surface="skinShade"/>
    <Block at={[0, .19, 0]} size={[.39, .36, .34]} surface="skin"/>
    <Block at={[0, .042, .008]} size={[.34, .065, .315]} surface="skin"/>
    <Block at={[0, .13, .174]} size={[.032, .037, .021]} surface="skinLight"/>
    <Block at={[.003, .079, .172]} size={[.056, .006, .005]} surface="skinShade"/>
    {([-1, 1] as const).map(s => <group key={s}>
      <Block at={[s * .204, .17, -.015]} size={[.04, .079, .085]} surface="skinShade"/>
      <Block at={[s * .213, .18, .018]} size={[.022, .042, .024]} surface="skin"/>
      <Block at={[s * .087, .239, .173]} size={[.083, .012, .005]} surface="hair" rotate={[0, 0, s * .035]}/>
      <Block at={[s * .087, .202, .173]} size={[.08, .037, .004]} surface="skinShade" shadow={false}/>
      <group position={[s * .087, .201, .177]} scale={[1, 1 - blink * .95, 1]}>
        <Block at={[0, 0, 0]} size={[.073, .026, .003]} surface="white" shadow={false}/>
        <Block at={[-.005 + eyes * .014, -.002, .003]} size={[.035, .025, .003]} surface="eyes" shadow={false}/>
        <Block at={[-.005 + eyes * .014, -.002, .005]} size={[.019, .023, .002]} surface="hair" shadow={false}/>
        <Block at={[-.011 + eyes * .014, .005, .007]} size={[.005, .005, .001]} surface="white" shadow={false}/>
      </group>
      <Block at={[s * .087, .217, .178]} size={[.078, .007, .004]} surface="hair" shadow={false}/>
      <Block at={[s * .184, .29, -.044]} size={[.045, .15, .27]} surface="hair"/>
      <Block at={[s * .177, .218, -.064]} size={[.041, .08, .13]} surface="hair"/>
    </group>)}
    <Block at={[0, .367, -.02]} size={[.414, .063, .36]} surface="hair"/>
    <Block at={[0, .266, -.173]} size={[.395, .22, .045]} surface="hair"/>
    {[
      [-.161, .327, .067, .095], [-.094, .326, .073, .115], [-.025, .311, .062, .135],
      [.034, .335, .056, .091], [.093, .349, .064, .070], [.154, .342, .064, .09],
    ].map(([x, y, w, h], i) => <Block key={i} at={[x, y, .172]} size={[w, h, .045]} surface="hair" rotate={[0, 0, -.10]}/>)}
    <Block at={[-.08, .405, -.025]} size={[.24, .035, .29]} surface="hair" rotate={[0, 0, -.045]}/>
    <Block at={[-.13, .424, -.06]} size={[.10, .025, .18]} surface="hairEdge" rotate={[0, 0, -.10]}/>
    <Block at={[.078, .405, -.045]} size={[.11, .032, .27]} surface="hair" rotate={[0, 0, -.06]}/>
    <Block at={[.112, .426, -.095]} size={[.045, .032, .09]} surface="hair" rotate={[0, 0, .16]}/>
    </group>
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
        <Segment a={[.25, .145, .105]} b={wrist} width={.10} depth={.114} surface="navy"/>
        <group name="Wrist / fingers / phone" position={wrist} rotation={[-.31 + lower * .15, -.04, -.08]}>
          <Block at={[0, 0, -.012]} size={[.092, .068, .038]} surface="white"/>
          <Block at={[0, .012, .023]} size={[.061, .067, .052]} surface="skin"/>
          <Block at={[-.045, .065, .002]} size={[.104, .185, .019]} surface="phone"/>
          <Block at={[-.045, .065, -.010]} size={[.091, .158, .004]} surface="screen" shadow={false}/>
          <Block at={[-.076, .131, .014]} size={[.022, .026, .008]} surface="rubber"/>
          <Block at={[-.076, .133, .020]} size={[.012, .012, .003]} surface="steel"/>
          {[0, .022, .044].map(y => <Block key={y} at={[-.013, y, .018]} size={[.052, .017, .022]} surface="skin"/>)}
          <Block at={[-.020 - swipe * .008, .049 + swipe * .017, -.020]} size={[.022, .043, .021]} surface="skinLight" rotate={[0, 0, -.2]}/>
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
