import {useCurrentFrame, useVideoConfig} from 'remotion';
import {Block} from './voxel';

const Seat = ({x}: {x: number}) => <group name="Upholstered bus seat" position={[x, 0, 0]}>
  <Block at={[0, .19, -.035]} size={[.075, .36, .10]} surface="steel"/>
  <Block at={[0, .025, -.035]} size={[.32, .045, .23]} surface="steel"/>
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
    {[-.12, 0, .12].map(x => <Block key={x} at={[x, .30, .094]} size={[.006, .40, .004]} surface="seat" shadow={false}/>)}
  </group>
  {[-.31, .31].map(x => <group key={x}>
    <Block at={[x, .53, .09]} size={[.022, .22, .025]} surface="steel"/>
    <Block at={[x, .651, .10]} size={[.055, .042, .32]} surface="shell"/>
    <Block at={[x, .675, .10]} size={[.057, .012, .31]} surface="seat"/>
  </group>)}
</group>;

const Exterior = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return <group name="Moving voxel countryside" position={[0, -.95, 0]}>
    <Block at={[-10, -.24, -4]} size={[18, .3, 50]} surface="leaf" shadow={false}/>
    {[0, 1, 2].map(layer => <group key={layer} position={[0, 0, frame / fps * (.18 + layer * .1)]}>
      {Array.from({length: 12}, (_, i) => <group key={i} position={[-5 - layer * 3, 0, -18 + i * 3.2]}>
        <Block at={[0, layer === 0 ? -.02 : .25 + (i % 3) * .12, 0]}
          size={[3, layer === 0 ? .12 : .7 + (i % 3) * .3, 4]} surface={layer === 2 ? 'hill' : 'distant'} shadow={false}/>
        {layer === 0 && <>
          <Block at={[1.1, .74, .3]} size={[.13, 1.45, .13]} surface="bark" shadow={false}/>
          <Block at={[1.1, 1.42, .3]} size={[.64, .45, .63]} surface="pine" shadow={false}/>
          <Block at={[1.11, 1.76, .3]} size={[.41, .27, .42]} surface="leaf" shadow={false}/>
          <Block at={[1.36, 1.35, .25]} size={[.25, .23, .36]} surface="pine" shadow={false}/>
          <Block at={[.85, 1.52, .40]} size={[.23, .23, .31]} surface="leaf" shadow={false}/>
        </>}
      </group>)}
    </group>)}
  </group>;
};

/** A two-seat set, not a whole bus. Open camera side and roof admit the fill light. */
export const BusInterior = () => <group name="Two-seat bus set">
  <Block at={[0, -.04, -.1]} size={[2.8, .08, 4.2]} surface="floor"/>
  {[-.98, -.34, .30, .94].map(x => <Block key={x} at={[x, .004, -.1]} size={[.008, .005, 4.1]} surface="rubber" shadow={false}/>)}
  <Block at={[.64, .007, -.05]} size={[.48, .009, 4]} surface="rubber"/>
  <Block at={[.36, .011, -.05]} size={[.022, .01, 4]} surface="brass"/>
  <Block at={[-1.06, .35, -.1]} size={[.105, .70, 4.2]} surface="cream"/>
  <Block at={[-.998, .43, -.1]} size={[.024, .23, 4.15]} surface="trim"/>
  <Block at={[-1.06, 1.91, -.1]} size={[.12, .24, 4.2]} surface="cream"/>
  <Block at={[.10, .39, -2.14]} size={[2.4, .78, .08]} surface="cream"/>
  <Block at={[.10, 1.9, -2.14]} size={[2.4, .25, .08]} surface="cream"/>
  <Block at={[1.27, 1.2, -2.14]} size={[.12, 1.5, .08]} surface="cream"/>
  <Block at={[.10, .80, -2.13]} size={[2.4, .04, .10]} surface="steel"/>
  <Block at={[-1.01, .742, -.1]} size={[.16, .07, 4.2]} surface="steel"/>
  <Block at={[-1.045, 1.773, -.1]} size={[.12, .046, 4.2]} surface="rubber"/>
  {[-1.95, -.83, 1.20, 1.95].map(z => <group key={z}>
    <Block at={[-1.055, 1.255, z]} size={[.095, 1.08, .06]} surface="rubber"/>
    <Block at={[-1.005, 1.255, z]} size={[.035, 1.08, .025]} surface="cream"/>
  </group>)}
  <Block at={[-1.0, 1.70, -.1]} size={[.10, .12, 4.15]} surface="curtain"/>
  {[-1.81, 1.72].map(z => <group key={z}>
    {[0, 1, 2, 3].map(i => <Block key={i} at={[-.965 + (i % 2) * .018, 1.23, z + i * .044]} size={[.055, .88, .041]} surface={i % 2 ? 'cream' : 'curtain'}/>)}
    <Block at={[-.927, 1.05, z + .07]} size={[.025, .055, .20]} surface="brass"/>
  </group>)}
  <Seat x={-.67}/>
  <Seat x={.02}/>
  <Exterior/>
</group>;
