import {GPUProcessor} from './gpu.js';
const RAMPS={dense:'  .,:;irsXA253hMHGS#9B&@',standard:'  .:-=+*#%@',blocks:'  ░▒▓█',binary:'  01',matrix:'  アイウエオカキクケコサシスセソ012345789',pixel:'  ·░▒▓█'};
const BAYER=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const DEFAULTS={style:'cinematic',color:'original',charset:'dense',columns:150,font:8,brightness:0,contrast:100,aspectRatio:'source',beatSync:true,detailBoost:1.35,saturation:1.3,rotation:0,edgeBoost:45,dither:false};
export class AsciiRenderer{
 constructor(canvas,video){this.canvas=canvas;this.video=video;this.ctx=canvas.getContext('2d',{alpha:false,desynchronized:true});this.sample=document.createElement('canvas');this.sampleCtx=this.sample.getContext('2d',{willReadFrequently:true});this.settings={...DEFAULTS};this.gpu=null;this.gpuActive=false;try{this.gpu=new GPUProcessor();this.gpuActive=true}catch{this.gpu=null;this.gpuActive=false}this.last=-1;this.frame=0;this.analyser=null;this.audioData=null;this.audioLevel=0}
 update(s){Object.assign(this.settings,s);this.last=-1}
 setAnalyser(analyser){this.analyser=analyser;this.audioData=analyser?new Uint8Array(analyser.frequencyBinCount):null;this.audioLevel=0}
 render(force=false){
  const v=this.video;if(v.readyState<2||!v.videoWidth)return;
  if(!force&&Math.abs(v.currentTime-this.last)<.0005)return;this.last=v.currentTime;this.frame++;
  const s=this.settings,style=s.style,cols=Math.max(40,Math.min(320,+s.columns||180)),font=Math.max(5,Math.min(16,+s.font||8)),cw=font*.62,ratio=s.aspectRatio==='9:16'?9/16:s.aspectRatio==='1:1'?1:v.videoWidth/v.videoHeight,rows=Math.max(1,Math.round(cols/ratio*cw/font)),w=Math.round(cols*cw),h=rows*font;
  let px;
  if(this.gpu){try{px=this.gpu.process(v,cols,rows);this.gpuActive=true}catch{this.gpu=null;this.gpuActive=false}}
  if(!px){this.sample.width=cols;this.sample.height=rows;this.sampleCtx.fillStyle='#050609';this.sampleCtx.fillRect(0,0,cols,rows);const scale=Math.min(cols/v.videoWidth,rows/v.videoHeight),dw=v.videoWidth*scale,dh=v.videoHeight*scale,dx=(cols-dw)/2,dy=(rows-dh)/2;this.sampleCtx.imageSmoothingEnabled=true;this.sampleCtx.imageSmoothingQuality='high';this.sampleCtx.drawImage(v,dx,dy,dw,dh);px=this.sampleCtx.getImageData(0,0,cols,rows).data;}
  // Per-frame percentile levels prevent dim footage from collapsing into a few glyphs.
  const histogram=new Uint32Array(256);for(let i=0;i<px.length;i+=4)histogram[Math.round(.299*px[i]+.587*px[i+1]+.114*px[i+2])]++;
  const total=cols*rows, percentile=p=>{let n=0;for(let k=0;k<256;k++){n+=histogram[k];if(n>=total*p)return k}return 255};
  const black=percentile(.035),white=Math.max(black+32,percentile(.965));
  let beat=0;if(this.analyser&&s.beatSync){this.analyser.getByteFrequencyData(this.audioData);let sum=0,n=0;for(let i=2;i<Math.min(36,this.audioData.length);i++){sum+=this.audioData[i];n++}this.audioLevel=this.audioLevel*.78+(n?sum/n/255:0)*.22;beat=this.audioLevel}
  const lumAt=(x,y)=>{const i=(clamp(y,0,rows-1)*cols+clamp(x,0,cols-1))*4;return .299*px[i]+.587*px[i+1]+.114*px[i+2]};
  const meanAt=(x,y)=>{let z=0,n=0;for(let yy=y-1;yy<=y+1;yy++)for(let xx=x-2;xx<=x+2;xx++){z+=lumAt(xx,yy);n++}return z/n};
  const out=this.ctx;this.canvas.width=w;this.canvas.height=h;out.fillStyle=style==='terminal'||style==='matrix'?'#020b05':style==='amber'?'#100a02':style==='neon'?'#080414':'#050609';out.fillRect(0,0,w,h);
  const ramp=RAMPS[s.charset]||RAMPS.dense,max=ramp.length-1,contrast=+s.contrast/100,brightness=+s.brightness*2.55,boost=+s.detailBoost||1.35,sat=+s.saturation||1.3,edgeStrength=(+s.edgeBoost||0)/100;
  const gray=new Float32Array(cols*rows),edge=new Float32Array(cols*rows);
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const p=y*cols+x;gray[p]=lumAt(x,y);const gx=-lumAt(x-1,y-1)-2*lumAt(x-1,y)-lumAt(x-1,y+1)+lumAt(x+1,y-1)+2*lumAt(x+1,y)+lumAt(x+1,y+1);const gy=-lumAt(x-1,y-1)-2*lumAt(x,y-1)-lumAt(x+1,y-1)+lumAt(x-1,y+1)+2*lumAt(x,y+1)+lumAt(x+1,y+1);edge[p]=this.gpuActive?px[p*4+3]/255:Math.min(1,Math.hypot(gx,gy)/720);}
  const errors=s.dither?new Float32Array((cols+2)*(rows+1)):null;
  out.font='600 '+font+'px "DM Mono",monospace';out.textBaseline='top';
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   const i=(y*cols+x)*4,R=px[i],G=px[i+1],B=px[i+2],p=y*cols+x,base=gray[p],detail=(base-meanAt(x,y))*boost;
   const leveled=clamp((base-black)*255/(white-black),0,255);
   let lum=clamp((leveled-128)*contrast+128+detail*1.18+brightness+edge[p]*edgeStrength*105+beat*(style==='neon'||style==='glitch'?55:22),0,255);
   if(style==='dither'||s.charset==='pixel'){lum=lum+(BAYER[y%4][x%4]-7.5)*10;lum=lum>128?255:0}
   const tone=clamp(lum/255,0,1),ch=ramp[clamp(Math.round(Math.pow(tone,.88)*max),0,max)];if(ch===' ')continue;
   const grey=(R+G+B)/3;let rr=grey+(R-grey)*sat,gg=grey+(G-grey)*sat,bb=grey+(B-grey)*sat;
   const value=70+tone*185,peak=Math.max(rr,gg,bb,1);rr=clamp(rr/peak*value,0,255)|0;gg=clamp(gg/peak*value,0,255)|0;bb=clamp(bb/peak*value,0,255)|0;
   if(style==='neon')out.fillStyle=tone>.68?'#ff72d2':tone>.34?'#9b8cff':'#48eaff';
   else if(style==='glitch')out.fillStyle=((x+y+this.frame)%43<2)?'#ff4d8d':`rgb(${rr} ${gg} ${bb})`;
   else if(style==='dither')out.fillStyle=tone>.5?'#f5f2e9':'#090909';
   else if(style==='amber'||s.color==='amber')out.fillStyle='#ffc36b';
   else if(style==='terminal'||style==='matrix'||s.color==='green')out.fillStyle='#8cff9b';
   else if(s.color==='white')out.fillStyle='#f4f5f7';
   else out.fillStyle=`rgb(${rr} ${gg} ${bb})`;
   out.fillText(ch,x*cw,y*font);
  }
  out.save();
  if(style==='glitch'){out.globalAlpha=.15;out.fillStyle='#ff4d8d';for(let y=(this.frame*7)%Math.max(1,h);y<h;y+=Math.max(18,font*5))out.fillRect(0,y,w,1)}
  const vignette=out.createRadialGradient(w/2,h/2,Math.min(w,h)*.25,w/2,h/2,Math.max(w,h)*.72);vignette.addColorStop(0,'rgba(0,0,0,0)');vignette.addColorStop(1,'rgba(0,0,0,.28)');out.globalAlpha=1;out.fillStyle=vignette;out.fillRect(0,0,w,h);
  out.restore();
  const rotation=((Number(s.rotation)||0)%360+360)%360;
  if(rotation){
   const temp=document.createElement('canvas'),tc=temp.getContext('2d');
   if(rotation===90||rotation===270){temp.width=this.canvas.height;temp.height=this.canvas.width}
   else{temp.width=this.canvas.width;temp.height=this.canvas.height}
   tc.translate(temp.width/2,temp.height/2);tc.rotate(rotation*Math.PI/180);tc.drawImage(this.canvas,-this.canvas.width/2,-this.canvas.height/2);
   this.canvas.width=temp.width;this.canvas.height=temp.height;this.ctx.drawImage(temp,0,0);
  }
 }
}