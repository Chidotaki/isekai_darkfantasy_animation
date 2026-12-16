import {describe, expect, it} from 'vitest';
import {createYuuVoxelRig,createKairyuVoxelRig,PoseBuffer,MC_PX,quatFromEuler,
  evaluateFootSoleGeometry,evaluateWeaponGripDiagnostics,buildWeaponGripContract,
  retargetSeamless,seamlessRig,rail,getWeaponSegmentWorld,detectFootContactsFromPoses} from '../src/index.js';

describe('Seamless V2 control contract',()=>{
  it('keeps the palm, floor and original character definition fixed at bind',()=>{
    for(const old of [createYuuVoxelRig(),createKairyuVoxelRig()]){
      const before=JSON.stringify(old);
      const target=seamlessRig(old);
      const source=new PoseBuffer(old),converted=retargetSeamless(source,target);
      expect(JSON.stringify(old)).toEqual(before);
      expect(target.metadata.id).toEqual(old.metadata.id);
      for(const side of ['L','R'] as const){
        expect(evaluateFootSoleGeometry(converted,side).minCornerY).toBeCloseTo(0,8);
        expect(converted.getWorldPos(('Weapon_'+side) as 'Weapon_R'|'Weapon_L')[1])
          .toBeCloseTo(source.getWorldPos(('Weapon_'+side) as 'Weapon_R'|'Weapon_L')[1],8);
      }
      expect(detectFootContactsFromPoses([converted,converted],[0,.2])).toHaveLength(2);
    }
  });
  it('moves the sole and palm independently of the parent shafts',()=>{
    const rig=seamlessRig(createYuuVoxelRig()),p=new PoseBuffer(rig);
    const calf=p.getWorldPos('Calf_R').slice();
    const hand=p.getWorldPos('Weapon_R').slice();
    p.setLocalQuat(p.indexOf('Foot_R'),quatFromEuler(.35,0,.18,'ZYX'));
    p.setLocalQuat(p.indexOf('Hand_R'),quatFromEuler(.27,.42,-.16,'ZYX'));
    p.evaluateFK(true);
    expect(p.getWorldPos('Calf_R')).toEqual(calf);
    expect(p.getWorldPos('Weapon_R')).not.toEqual(hand);
    expect(evaluateFootSoleGeometry(p,'R').verticalSpanCm).toBeGreaterThan(5);
    const contract=buildWeaponGripContract(rig);
    const diag=evaluateWeaponGripDiagnostics(p,contract);
    expect(diag.gripPosErrorM).toBeLessThan(1e-8);
    expect(diag.bladeBaseWorld).toEqual(getWeaponSegmentWorld(p).a);
    expect(contract.crossguardBoundsLocal.min[2]).toBeGreaterThan(2.8*MC_PX);
  });
  it('relieves both inner tangencies without changing the default profile',()=>{
    const source=createYuuVoxelRig();
    expect(seamlessRig(source).visual.seamless).toBe('bevel');
    expect(seamlessRig(source,'studio').bones).toEqual(seamlessRig(source).bones);
    for(const sign of [-1,1]){
      const a=sign*2*Math.PI/3,z=-sign*2;
      const tangent=(mode:'studio'|'bevel')=>{
        const [y0,z0]=rail(a,z,0,mode),[y1,z1]=rail(a,z,1,mode);
        return Math.hypot(y0-y1,z0-z1);
      };
      expect(tangent('studio')).toBeGreaterThan(tangent('bevel'));
      expect(rail(0,z,.5,'studio')).toEqual(rail(0,z,.5,'bevel'));
    }
  });
  it('keeps ordered inner and outer rails with positive cross-section through 120 degrees',()=>{
    for(const mode of ['sharp','bevel','smooth','studio'] as const)for(let d=-120;d<=120;d+=2){
      const a=d*Math.PI/180;
      for(let i=0;i<=14;i++){
        const p=rail(a,-2,i/14,mode),q=rail(a,2,i/14,mode);
        const dy=q[0]-p[0],dz=q[1]-p[1];
        expect(Math.hypot(dy,dz)).toBeGreaterThan(2.5);
        if(i===14)continue;
        for(const z of [-2,2]){
          const v=z<0?p:q,w=rail(a,z,(i+1)/14,mode);
          expect((w[1]-v[1])*dy-(w[0]-v[0])*dz).toBeGreaterThan(0);
        }
      }
    }
  });
});
