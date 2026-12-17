import '../viewer.mjs';
import {stage} from './scene.mjs';

window.dialogue=async speech=>{
  await window.ready;
  const frame=stage(window.review,speech);
  return (t,w,h)=>frame(t,w,h).toDataURL('image/jpeg',.98).split(',')[1];
};
