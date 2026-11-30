import {Block} from './voxel';
import {CleanHead, CleanJacket, CleanHand, CleanPhoneGrip, CleanShoe} from './CleanVoxelCharacter';
import {dimensions, q, type Pose} from './animation/pose';
import type {Performance} from './animation/busPerformance';

const Arm = ({side, pose, phone, thumb, narrow}: {side: 'L' | 'R'; pose: Pose; phone: boolean; thumb: number; narrow: boolean}) =>
  <group name={`${side} shoulder`} position={[(side==='L'?-1:1)*(narrow?.205:.235),.37,0]} quaternion={pose.rotations[`shoulder${side}`]}>
    <group name={`${side} upper arm`} quaternion={pose.rotations[`upperArm${side}`]}>
      <Block at={[0,-dimensions.upperArm/2,0]} size={[narrow?.10:.115,dimensions.upperArm+.008,.145]} surface="navy"/>
      <group name={`${side} elbow / forearm`} position={[0,-dimensions.upperArm,0]} quaternion={pose.rotations[`forearm${side}`]}>
        <Block at={[0,-dimensions.forearm/2,0]} size={[narrow?.10:.115,dimensions.forearm+.008,.145]} surface="navy"/>
        <group name={`${side} hand / prop socket`} position={[0,-dimensions.forearm,0]} quaternion={pose.rotations[`hand${side}`]}>
          {phone ? <CleanPhoneGrip thumb={thumb}/> : <CleanHand/>}
        </group>
      </group>
    </group>
  </group>;

const Leg = ({side, pose}: {side: 'L' | 'R'; pose: Pose}) =>
  <group name={`${side} hip / thigh`} position={[side==='L'?-.105:.105,-.012,0]} quaternion={pose.rotations[`thigh${side}`]}>
    <Block at={[0,-dimensions.thigh/2,0]} size={[.16,dimensions.thigh+.008,.15]} surface="trousers"/>
    <group name={`${side} knee / shin`} position={[0,-dimensions.thigh,0]} quaternion={pose.rotations[`shin${side}`]}>
      <Block at={[0,-dimensions.shin/2,0]} size={[.16,dimensions.shin+.008,.15]} surface="trousers"/>
      <group name={`${side} ankle / foot`} position={[0,-dimensions.shin,0]} quaternion={pose.rotations[`foot${side}`]}>
        <CleanShoe/>
      </group>
    </group>
  </group>;

export const RiggedVoxelCharacter = ({character, performance}: {character: 'yuu' | 'kairyu' | 'classmate'; performance: Performance}) => {
  const {pose, blink, mouth, gaze, thumb} = performance;
  return <group name={character==='yuu'?'Asakura Yuu / articulated rig':'Tachibana Kairyu / articulated rig'}
    position={pose.root} quaternion={q([0,pose.yaw,0])}>
    <group name="Hips" position={[0,pose.height,0]} quaternion={pose.rotations.hips}>
      <Block at={[0,0,0]} size={[.36,.14,.25]} surface="trousers"/>
      <Leg side="L" pose={pose}/><Leg side="R" pose={pose}/>
      <group name="Torso" position={[0,.032,-.03]} quaternion={pose.rotations.torso}>
        <CleanJacket/>
        <Block at={[0,.411,0]} size={[.14,.045,.13]} surface="skin"/>
        <Arm side="L" pose={pose} phone={false} thumb={0} narrow={character!=='yuu'}/>
        <Arm side="R" pose={pose} phone={character==='yuu'} thumb={thumb} narrow={character!=='yuu'}/>
        <group name="Neck" position={[0,.421,0]} quaternion={pose.rotations.neck}>
          <group name="Head" position={[0,0,0]} quaternion={pose.rotations.head}>
            <CleanHead identity={character==='yuu'?'yuu':'kairyu'} blink={blink} gaze={gaze} mouth={mouth}/>
          </group>
        </group>
      </group>
    </group>
  </group>;
};
