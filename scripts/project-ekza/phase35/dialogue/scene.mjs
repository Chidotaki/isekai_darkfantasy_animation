import * as T from 'three';
import {createSpeaker} from '../../../../src/threejs/animation/ekzaFace/dialogue.mjs';
import {yuu,kairyu} from './score.mjs';

// Static, stepped skyline. The three lenses sample the same distant ridges.
function skyline(angle,half,focus){
  const c=document.createElement('canvas');c.width=480;c.height=270;
  const g=c.getContext('2d'),scale=135/half;
  const x0=Math.round(angle*scale*2.2),horizon=135+Math.round((focus-1.43)*scale);
  const sky=g.createLinearGradient(0,horizon-.47*scale,0,horizon+.06*scale);
  for(const [t,col] of [[0,'#38516e'],[.42,'#a5909c'],[.76,'#efa582'],[1,'#ffda9c']])sky.addColorStop(t,col);
  g.fillStyle=sky;g.fillRect(0,0,480,270);
  const sun=240+x0;
  g.fillStyle='#ffeabe';g.fillRect(sun-.068*scale,horizon-.165*scale,.136*scale,.136*scale);
  for(let k=-30;k<30;k++){
    const x=240+x0+k*.19*scale,y=horizon-scale*(.12+.2*(.5+.5*Math.sin(k*23.4)));
    g.fillStyle=k%2?'#fed3ac55':'#ffd2b345';
    g.fillRect(Math.floor(x),Math.floor(y),Math.floor((.09+.09*Math.cos(k*7))*scale)+8,3);
  }
  for(const [j,color] of ['#a57d80','#735f72','#494861','#30364b'].entries()){
    const step=Math.round(scale*(.043-.006*j));
    const shift=240+Math.round(x0*(1+j*.089));
    for(let k=-125;k<=125;k++){
      const x=shift+k*step;
      if(x>480||x+step<0)continue;
      const y=horizon+Math.round((.054+j*.098+.065*Math.sin(k*.22+j*13)+.018*Math.cos(2*k)+.035*Math.sin(k*.49))/ .016)*Math.round(.016*scale);
      g.fillStyle=color;g.fillRect(x,y,step,400);
      if(j>=2&&k%3===0){
        const n=3+Math.round(2*Math.sin(k*4));
        for(let r=0;r<n;r++)g.fillRect(x-Math.floor(r/2)*step,y-(n-r)*step,(1+2*Math.floor(r/2))*step,step);
      }
    }
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.magFilter=T.NearestFilter;
  return map;
}

export function stage({scene,camera,renderer,models},speech){
  const actors=[['asakura-yuu',yuu],['tachibana-kairyu',kairyu]].map(([id,score],i)=>{
    const model=models[id],sign=i?-1:1;
    model.root.visible=true;model.root.position.x=-sign*.59;
    model.root.rotation.y=sign*T.MathUtils.degToRad(37);
    return {...createSpeaker(id,model,score,speech),bind:model.bind};
  });
  // Keep the same key on both sides of the conversation axis.
  for(const light of scene.children.filter(o=>o.isLight))scene.remove(light);
  scene.add(new T.HemisphereLight(0xfff8f0,0xadbdda,1.72));
  function light(color,power,x,y,z){
    const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);
  }
  light(0xffe0c5,2.02,-.3,1,3);light(0xffbc83,3.65,0,2,-3);
  light(0xcadfff,.72,2,1,1);
  const block=new T.BoxGeometry();
  function course(y,h,z,d,colors){
    const mats=colors.map(color=>new T.MeshStandardMaterial({color}));
    for(let i=-6;i<=6;i++){
      const stone=new T.Mesh(block,mats[(i+6)%mats.length]);
      stone.position.set(i*.47,y,z);stone.scale.set(.468,h,d);scene.add(stone);
    }
  }
  course(.75,.36,-.68,.23,[0x465267,0x3f4c5f,0x445061]);
  course(.966,.075,-.68,.31,[0x687488,0x5f687e,0x647082]);
  const views=[[0,0,1.17,.71],[.46,-.31,1.36,.482],[-.46,.31,1.38,.482]]
    .map(([a,x,y,h])=>({a,x,y,h,sky:skyline(a,h,y)}));
  return function frame(t,w,h){
    const [a,b]=actors;
    const one=a.turn(t,a.bind),two=b.turn(t,b.bind);
    a.perform(t,two);b.perform(t,one);
    const v=views[t<2.8||t>=12.9?0:t<7.1?1:2];
    const focus=new T.Vector3(v.x,v.y,0);
    camera.position.copy(focus).add(new T.Vector3(Math.sin(v.a)*4,.1,Math.cos(v.a)*4));
    camera.lookAt(focus);
    Object.assign(camera,{left:-v.h*w/h,right:v.h*w/h,top:v.h,bottom:-v.h});
    camera.updateProjectionMatrix();scene.background=v.sky;
    if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false);
    renderer.render(scene,camera);
    return renderer.domElement;
  };
}
