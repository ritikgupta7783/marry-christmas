const RAMPS={dense:'@%#*+=-:. ',standard:'@#S%?*+;:,. ',blocks:'█▓▒░ ',binary:'10',matrix:'アイウエオカキクケコサシスセソ012345789',pixel:'█▓▒░· '};
const TINTS={white:'#f4f5f7',green:'#8cff9b',amber:'#ffc36b'};
const BAYER=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
export const DEFAULTS={style:'cinematic',color:'original',charset:'dense',columns:150,font:8,brightness:0,contrast:100,aspectRatio:'source',beatSync:true};
export class AsciiRenderer{
 constructor(canvas,video){this.canvas=canvas;this.video=video;this.ctx=canvas.getContext('2d',{alpha:false,desynchronized:true});this.sample=document.createElement('canvas');this.sampleCtx=this.sample.getContext('2d',{willReadFrequently:true});this.settings={...DEFAULTS};this.last=-1;this.frame=0;this.analyser=null;this.audioData=null;this.audioLevel=0}
 update(s){Object.assign(this.settings,s);this.last=-1}
 setAnalyser(analyser){this.analyser=analyser;this.audioData=analyser?new Uint8Array(analyser.frequencyBinCount):null;this.audioLevel=0}
 render(force=false){
  const v=this.video;if(v.readyState<2||!v.videoWidth)return;
  if(!force&&Math.abs(v.currentTime-this.last)<.0005)return;this.last=v.currentTime;this.frame++;
  const s=this.settings,style=s.style,cols=Math.max(40,Math.min(240,+s.columns||150)),font=Math.max(5,Math.min(16,+s.font||8)),cw=font*.62,ratio=s.aspectRatio==='9:16'?9/16:s.aspectRatio==='1:1'?1:v.videoWidth/v.videoHeight,rows=Math.max(1,Math.round(cols/ratio*cw/font)),w=Math.round(cols*cw),h=rows*font;
  this.sample.width=cols;this.sample.height=rows;
  const sourceRatio=v.videoWidth/v.videoHeight;
  // Always preserve the complete source frame: fit inside the output canvas, never crop.
  this.sampleCtx.fillStyle='#050609';this.sampleCtx.fillRect(0,0,cols,rows);
  const scale=Math.min(cols/v.videoWidth,rows/v.videoHeight);
  const drawW=v.videoWidth*scale,drawH=v.videoHeight*scale;
  const dx=(cols-drawW)/2,dy=(rows-drawH)/2;
  this.sampleCtx.drawImage(v,dx,dy,drawW,drawH);
  let beat=0;if(this.analyser&&s.beatSync){this.analyser.getByteFrequencyData(this.audioData);let sum=0,count=0;for(let i=2;i<Math.min(36,this.audioData.length);i++){sum+=this.audioData[i];count++}const raw=count?sum/count/255:0;this.audioLevel=this.audioLevel*.78+raw*.22;beat=this.audioLevel}
  const px=this.sampleCtx.getImageData(0,0,cols,rows).data;this.canvas.width=w;this.canvas.height=h;
  const c=this.ctx,bg=style==='terminal'||style==='matrix'?'#020b05':style==='amber'?'#100a02':style==='neon'?'#080414':style==='dither'?'#050505':'#050609';c.fillStyle=bg;c.fillRect(0,0,w,h);c.font='600 '+font+'px "DM Mono",monospace';c.textBaseline='top';
  const ramp=RAMPS[s.charset]||RAMPS.dense,max=ramp.length-1,contrast=+s.contrast/100,brightness=+s.brightness*2.55;
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   let sx=x;if(style==='glitch'&&((y+this.frame*3+Math.round(beat*22))%37<2))sx=Math.max(0,Math.min(cols-1,x+((y%2)?3:-3)));
   const i=(y*cols+sx)*4,r=px[i],g=px[i+1],b=px[i+2];let lum=(.2126*r+.7152*g+.0722*b-128)*contrast+128+brightness+beat*(style==='neon'||style==='glitch'?65:32);lum=Math.max(0,Math.min(255,lum));
   if(style==='dither'){const threshold=(BAYER[y%4][x%4]-7.5)*15;lum=lum+threshold>128?255:0}
   if(style==='pixel'){const threshold=(BAYER[y%4][x%4]-7.5)*9;lum=Math.max(0,Math.min(255,lum+threshold))}
   const ch=ramp[Math.round((1-lum/255)*max)];if(ch===' ')continue;
   if(style==='neon')c.fillStyle=lum>165?'#ff72d2':lum>90?'#9b8cff':'#48eaff';
   else if(style==='glitch')c.fillStyle=((x+y+this.frame)%47<2)?'#ff4d8d':(lum>150?'#72fff0':'#9b8cff');
   else if(style==='dither')c.fillStyle=lum>128?'#f5f2e9':'#090909';
   else if(style==='amber'||s.color==='amber')c.fillStyle=TINTS.amber;
   else if(style==='terminal'||style==='matrix'||s.color==='green')c.fillStyle=TINTS.green;
   else if(s.color==='white')c.fillStyle=TINTS.white;
   else c.fillStyle='rgb('+r+' '+g+' '+b+')';
   c.fillText(ch,x*cw,y*font);
  }
  if(style==='glitch'){c.fillStyle='#ff4d8d';c.globalAlpha=.16;for(let y=(this.frame*7)%Math.max(1,h);y<h;y+=Math.max(18,font*5))c.fillRect(0,y,w,1);c.globalAlpha=1}
  if(style==='neon'){const grad=c.createLinearGradient(0,0,w,h);grad.addColorStop(0,'#ff63c8');grad.addColorStop(.5,'#8b7cff');grad.addColorStop(1,'#39eaff');c.globalCompositeOperation='screen';c.globalAlpha=.08;c.fillStyle=grad;c.fillRect(0,0,w,h);c.globalAlpha=1;c.globalCompositeOperation='source-over'}
 }
}