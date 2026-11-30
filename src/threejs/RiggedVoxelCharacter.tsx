import {Block} from './voxel';
import {PhoneGrip, UniformJacket, YuuHeadGeometry} from './YuuGeometry';
import {dimensions, q, type Pose} from './animation/pose';
import type {Performance} from './animation/busPerformance';

/** Fixed, original unnamed classmate design. No head swapping or raster facial layers. */
const ClassmateHead = ({blink, mouth}: {blink: number; mouth: number}) => <group scale={[.89,.91,.9]}>
  <Block at={[0,.005,0]} size={[.14,.095,.14]} surface="skinShade"/>
  <Block at={[0,.19,0]} size={[.39,.36,.34]} surface="skin"/>
  <Block at={[0,.042,.008]} size={[.34,.065,.315]} surface="skin"/>
  <Block at={[0,.13,.174]} size={[.032,.037,.021]} surface="skinLight"/>
  <Block at={[0,.079,.172]} size={[.053,.006+mouth*.022,.005]} surface="skinShade"/>
  <Block at={[0,.375,-.02]} size={[.42,.06,.37]} surface="brownHair"/>
  <Block at={[0,.265,-.173]} size={[.40,.23,.045]} surface="brownHair"/>
  <Block at={[-.08,.405,-.03]} size={[.24,.035,.29]} surface="brownHair"/>
  {[-1,1].map(s => <group key={s}>
    <Block at={[s*.204,.17,-.015]} size={[.04,.079,.085]} surface="skinShade"/>
    <Block at={[s*.184,.28,-.045]} size={[.045,.16,.27]} surface="brownHair"/>
    <Block at={[s*.087,.238,.173]} size={[.08,.011,.005]} surface="brownHair"/>
    <group position={[s*.087,.201,.177]} scale={[1,1-blink*.95,1]}>
      <Block at={[0,0,0]} size={[.073,.026,.003]} surface="white" shadow={false}/>
      <Block at={[-.003,-.002,.004]} size={[.031,.025,.003]} surface="eyes" shadow={false}/>
      <Block at={[-.009,.005,.006]} size={[.005,.005,.002]} surface="white" shadow={false}/>
    </group>
  </group>)}
  {[-.15,-.07,.01,.09,.16].map((x,i) => <Block key={x} at={[x,.326+(i%3)*.012,.174]}
    size={[.076,.075+(i===0?.035:0),.045]} surface="brownHair"/>)}
</group>;

const Hand = () => <>
  <Block at={[0,-.006,0]} size={[.096,.045,.115]} surface="white"/>
  <Block at={[0,-.054,.004]} size={[.085,.075,.081]} surface="skin"/>
  <Block at={[-.04,-.038,.035]} size={[.029,.047,.035]} surface="skinLight"/>
</>;

const Arm = ({side, pose, phone, thumb, narrow}: {side: 'L' | 'R'; pose: Pose; phone: boolean; thumb: number; narrow: boolean}) =>
  <group name={`${side} shoulder`} position={[(side==='L'?-1:1)*(narrow?.205:.235),.37,0]} quaternion={pose.rotations[`shoulder${side}`]}>
    <group name={`${side} upper arm`} quaternion={pose.rotations[`upperArm${side}`]}>
      <Block at={[0,-dimensions.upperArm/2,0]} size={[narrow?.10:.115,dimensions.upperArm+.025,.145]} surface="navy"/>
      <group name={`${side} elbow / forearm`} position={[0,-dimensions.upperArm,0]} quaternion={pose.rotations[`forearm${side}`]}>
        <Block at={[0,-dimensions.forearm/2,0]} size={[.10,dimensions.forearm+.018,.114]} surface="navy"/>
        <group name={`${side} hand / prop socket`} position={[0,-dimensions.forearm,0]} quaternion={pose.rotations[`hand${side}`]}>
          {phone ? <PhoneGrip thumb={thumb}/> : <Hand/>}
        </group>
      </group>
    </group>
  </group>;

const Leg = ({side, pose}: {side: 'L' | 'R'; pose: Pose}) =>
  <group name={`${side} hip / thigh`} position={[side==='L'?-.105:.105,-.012,0]} quaternion={pose.rotations[`thigh${side}`]}>
    <Block at={[0,-dimensions.thigh/2,0]} size={[.16,dimensions.thigh+.025,.15]} surface="trousers"/>
    <group name={`${side} knee / shin`} position={[0,-dimensions.thigh,0]} quaternion={pose.rotations[`shin${side}`]}>
      <Block at={[0,-dimensions.shin/2,0]} size={[.145,dimensions.shin,.15]} surface="trousers"/>
      <group name={`${side} ankle / foot`} position={[0,-dimensions.shin,0]} quaternion={pose.rotations[`foot${side}`]}>
        <Block at={[0,-.043,.036]} size={[.159,.078,.241]} surface="shoes"/>
        <Block at={[0,-.079,.036]} size={[.163,.022,.245]} surface="sole"/>
        <Block at={[0,-.007,.075]} size={[.115,.018,.08]} surface="shoes"/>
      </group>
    </group>
  </group>;

export const RiggedVoxelCharacter = ({character, performance}: {character: 'yuu' | 'classmate'; performance: Performance}) => {
  const {pose, blink, mouth, gaze, thumb} = performance;
  return <group name={character==='yuu'?'Asakura Yuu / articulated rig':'Unnamed male classmate / articulated rig'}
    position={pose.root} quaternion={q([0,pose.yaw,0])}>
    <group name="Hips" position={[0,pose.height,0]} quaternion={pose.rotations.hips}>
      <Block at={[0,0,0]} size={[.36,.14,.25]} surface="trousers"/>
      <Leg side="L" pose={pose}/><Leg side="R" pose={pose}/>
      <group name="Torso" position={[0,.032,-.03]} quaternion={pose.rotations.torso}>
        <UniformJacket/>
        <Block at={[0,.427,.012]} size={[.14,.064,.13]} surface="skinShade"/>
        <Arm side="L" pose={pose} phone={false} thumb={0} narrow={character==='classmate'}/>
        <Arm side="R" pose={pose} phone={character==='yuu'} thumb={thumb} narrow={character==='classmate'}/>
        <group name="Neck" position={[0,.42,.012]} quaternion={pose.rotations.neck}>
          <group name="Head" position={[0,.045,0]} quaternion={pose.rotations.head}>
            {character==='yuu'?<YuuHeadGeometry blink={blink} gaze={gaze} mouth={mouth}/>:<ClassmateHead blink={blink} mouth={mouth}/>}
          </group>
        </group>
      </group>
    </group>
  </group>;
};
