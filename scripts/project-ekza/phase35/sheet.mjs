import fs from 'node:fs';

export async function setupSheets(page,dir){
  const save=async(file,arg)=>fs.writeFileSync(dir+file+'.png',Buffer.from(await page.evaluate(a=>window.sheet(a),arg),'base64'));
  await page.evaluate(()=>{
    const {draw}=window.review;
    window.sheet=({cells,cols,w=230,h=224,labels=true,id='asakura-yuu'})=>{
      const c=document.createElement('canvas'),ctx=c.getContext('2d'),pad=labels?31:0;
      c.width=cols*w;c.height=Math.ceil(cells.length/cols)*(h+pad);
      ctx.fillStyle='#111c29';ctx.fillRect(0,0,c.width,c.height);
      cells.forEach(({name,cues,t,angle,original,actor},i)=>{
        const row=Math.floor(i/cols),count=Math.min(cols,cells.length-row*cols);
        const x=(i%cols+(cols-count)/2)*w,y=row*(h+pad);
        const frame=draw(actor??id,Array.isArray(cues)?window.review.acting:cues,t,angle,w-2,h-2,original);
        ctx.drawImage(frame,x+1,y+1);
        ctx.fillStyle='#e3eff8';ctx.font='bold 14px Arial';
        if(labels)ctx.fillText(name,x+14,y+h+20);
      });
      return c.toDataURL().split(',')[1];
    };
  });
  return save;
}
