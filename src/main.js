import * as THREE from 'three';
import { gsap } from 'gsap';

const canvas = document.querySelector('#world');
const frame = document.querySelector('#reel-frame');
const W = () => frame.clientWidth || innerWidth;
const H = () => frame.clientHeight || innerHeight;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x02030b);
scene.fog = new THREE.FogExp2(0x050817, 0.022);
const camera = new THREE.PerspectiveCamera(37, W()/H(), .1, 100);
camera.position.set(0, 4.5, 19);
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:false, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(W(), H(), false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.35;

scene.add(new THREE.AmbientLight(0x5e719b, .45));
const goldLight = new THREE.PointLight(0xffc46a, 0, 30); goldLight.position.set(0,7,3); scene.add(goldLight);
const tealLight = new THREE.PointLight(0x29d9d0, 0, 25); tealLight.position.set(-6,3,-3); scene.add(tealLight);
const violetLight = new THREE.PointLight(0x7665ff, 0, 25); violetLight.position.set(6,2,-4); scene.add(violetLight);

const world = new THREE.Group(); scene.add(world);
const TREE_H = 9.2, TREE_R = 3.45;
const count = innerWidth < 700 ? 5200 : 9000;
const targets = new Float32Array(count*3), origins = new Float32Array(count*3), positions = new Float32Array(count*3);
const colors = new Float32Array(count*3);
const palette = [new THREE.Color(0xffd58a), new THREE.Color(0xffb94d), new THREE.Color(0x7fffe0), new THREE.Color(0xb8a6ff), new THREE.Color(0xffffff)];
for(let i=0;i<count;i++){
  const u = Math.random(), y = .25 + u*TREE_H;
  const radius = TREE_R*(1-u)*(.25+Math.random()*.78);
  const a = Math.random()*Math.PI*2 + u* Math.PI*13;
  targets[i*3] = Math.cos(a)*radius;
  targets[i*3+1] = y;
  targets[i*3+2] = Math.sin(a)*radius;
  const spread = 8 + Math.random()*13, ang = Math.random()*Math.PI*2;
  origins[i*3] = Math.cos(ang)*spread;
  origins[i*3+1] = (Math.random()-.5)*17;
  origins[i*3+2] = Math.sin(ang)*spread - 8;
  positions.set(origins.subarray(i*3,i*3+3),i*3);
  const col = palette[Math.floor(Math.random()*palette.length)];
  colors[i*3]=col.r; colors[i*3+1]=col.g; colors[i*3+2]=col.b;
}
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('color',new THREE.BufferAttribute(colors,3));
const particles = new THREE.Points(pGeo,new THREE.PointsMaterial({size:.047,vertexColors:true,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:true}));
world.add(particles);

// Fine luminous garland winding up the tree.
const garlandPts=[];
for(let i=0;i<=1400;i++){const u=i/1400,a=u*Math.PI*2*12.5,r=TREE_R*(1-u*.94);garlandPts.push(new THREE.Vector3(Math.cos(a)*r,.35+u*TREE_H,Math.sin(a)*r));}
const garland=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(garlandPts),1500,.027,7,false),new THREE.MeshStandardMaterial({color:0xffd27b,emissive:0xffa82e,emissiveIntensity:0,metalness:.55,roughness:.25}));
world.add(garland);

// Tiny warm bulbs on the garland.
const bulbGroup=new THREE.Group(); world.add(bulbGroup);
const bulbGeo=new THREE.SphereGeometry(.065,10,8);
const bulbMat=new THREE.MeshBasicMaterial({color:0xffd88b});
for(let i=0;i<210;i++){const u=i/210,a=u*Math.PI*2*12.5,r=TREE_R*(1-u*.94);const b=new THREE.Mesh(bulbGeo,bulbMat);b.position.set(Math.cos(a)*r,.4+u*TREE_H,Math.sin(a)*r);b.scale.setScalar(.001);bulbGroup.add(b);}

// Star built from a glowing five-point silhouette and a radiant halo.
const starGroup=new THREE.Group();starGroup.position.set(0,TREE_H+.6,0);world.add(starGroup);
const starShape=new THREE.Shape();
for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.34:.82,x=Math.cos(a)*r,y=Math.sin(a)*r;i?starShape.lineTo(x,y):starShape.moveTo(x,y);}
starShape.closePath();
const star=new THREE.Mesh(new THREE.ExtrudeGeometry(starShape,{depth:.18,bevelEnabled:true,bevelSegments:3,bevelSize:.055,bevelThickness:.07}),new THREE.MeshStandardMaterial({color:0xffefbd,emissive:0xffb83d,emissiveIntensity:0,metalness:.3,roughness:.18}));
starGroup.add(star);
const halo=new THREE.Mesh(new THREE.SphereGeometry(1.3,24,20),new THREE.MeshBasicMaterial({color:0xffc86c,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));
starGroup.add(halo);
const starLamp=new THREE.PointLight(0xffc56a,0,22);starGroup.add(starLamp);

// Expanding magical rings at the base.
const rings=[];
for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(3.9+i*.55,.018,8,160),new THREE.MeshBasicMaterial({color:i===1?0x73f6e2:0xffc56a,transparent:true,opacity:0}));ring.rotation.x=Math.PI/2;ring.position.y=.05+i*.015;world.add(ring);rings.push(ring);}

// A cloud of distant stars.
const starCount=1200, starPos=new Float32Array(starCount*3);
for(let i=0;i<starCount;i++){const a=Math.random()*Math.PI*2,r=12+Math.random()*22;starPos.set([Math.cos(a)*r,(Math.random()-.5)*24,Math.sin(a)*r-7],i*3);}
const skyGeo=new THREE.BufferGeometry();skyGeo.setAttribute('position',new THREE.BufferAttribute(starPos,3));
const sky=new THREE.Points(skyGeo,new THREE.PointsMaterial({color:0x9da9ff,size:.025,transparent:true,opacity:.5,depthWrite:false}));scene.add(sky);

// Foreground snow.
const snowN=innerWidth<700?550:1100,snowPos=new Float32Array(snowN*3),snowVel=new Float32Array(snowN);
for(let i=0;i<snowN;i++){snowPos.set([(Math.random()-.5)*15,Math.random()*16-2,(Math.random()-.5)*12],i*3);snowVel[i]=.3+Math.random()*.9;}
const snowGeo=new THREE.BufferGeometry();snowGeo.setAttribute('position',new THREE.BufferAttribute(snowPos,3));
const snow=new THREE.Points(snowGeo,new THREE.PointsMaterial({color:0xeaf7ff,size:.045,transparent:true,opacity:0,depthWrite:false}));scene.add(snow);

// Soft reflective floor and a subtle pool of light.
const floor=new THREE.Mesh(new THREE.CircleGeometry(10,80),new THREE.MeshStandardMaterial({color:0x071020,metalness:.55,roughness:.24,transparent:true,opacity:.75}));
floor.rotation.x=-Math.PI/2;floor.position.y=-.08;scene.add(floor);

const state={build:0,glow:0,burst:0,fade:0};
const timeline=gsap.timeline({repeat:-1,repeatDelay:.35});
timeline.set(state,{build:0,glow:0,burst:0,fade:0},0);
timeline.set(particles.material,{opacity:0},0);
timeline.set('.opening',{autoAlpha:1},0);
timeline.set('.closing',{autoAlpha:0},0);
timeline.set('.wish',{autoAlpha:0,y:14},0);
timeline.to('.opening',{autoAlpha:0,duration:.45},1.05);
timeline.to(state,{build:1,duration:2.45,ease:'power3.inOut'},1.0);
timeline.to(particles.material,{opacity:1,duration:1.1},1.1);
timeline.to(state,{glow:1,duration:1.6,ease:'power2.out'},2.7);
timeline.to(camera.position,{z:14.7,y:4.4,duration:4.5,ease:'power2.inOut'},1.3);
timeline.to('.wish-1',{autoAlpha:1,y:0,duration:.55,ease:'power2.out'},3.35);
timeline.to('.wish-1',{autoAlpha:0,y:-10,duration:.4},4.55);
timeline.to('.wish-2',{autoAlpha:1,y:0,duration:.55,ease:'power2.out'},4.85);
timeline.to('.wish-2',{autoAlpha:0,y:-10,duration:.4},6.05);
timeline.to('.wish-3',{autoAlpha:1,y:0,duration:.55,ease:'power2.out'},6.3);
timeline.to('.wish-3',{autoAlpha:0,y:-10,duration:.4},7.45);
timeline.to(state,{burst:1,duration:.35,yoyo:true,repeat:1,ease:'power2.out'},6.65);
timeline.to('.closing',{autoAlpha:1,duration:.65},7.4);
timeline.to(state,{fade:1,duration:.7,ease:'power2.in'},9.15);
timeline.to(camera.position,{z:19,y:4.5,duration:.7,ease:'power2.in'},9.15);
timeline.set('.opening',{autoAlpha:1},9.85);
timeline.set('.closing',{autoAlpha:0},9.85);
timeline.set('.wish',{autoAlpha:0,y:14},9.85);

const clock=new THREE.Clock();
function animate(){
 requestAnimationFrame(animate);
 const dt=Math.min(clock.getDelta(),.04),t=clock.elapsedTime;
 const build=THREE.MathUtils.clamp(state.build,0,1);
 const attr=pGeo.attributes.position;
 for(let i=0;i<count;i++){
   const k=i*3, eased=THREE.MathUtils.smoothstep(build,Math.max(0,(targets[k+1]/TREE_H)-.22),Math.min(1,(targets[k+1]/TREE_H)+.18));
   const mix=Math.min(1,eased*1.15);
   const swirl=t*.32+targets[k+1]*.8;
   const ox=origins[k],oz=origins[k+2];
   attr.array[k]=THREE.MathUtils.lerp(ox,targets[k],mix)+Math.sin(swirl)*.08*(1-mix);
   attr.array[k+1]=THREE.MathUtils.lerp(origins[k+1],targets[k+1],mix);
   attr.array[k+2]=THREE.MathUtils.lerp(oz,targets[k+2],mix)+Math.cos(swirl)*.08*(1-mix);
 }
 attr.needsUpdate=true;
 particles.material.opacity=Math.max(0,Math.min(1,state.glow+state.build*.12))*(1-state.fade);
 garland.material.emissiveIntensity=state.glow*2.3;
 bulbGroup.scale.setScalar(Math.max(.001,state.glow));
 star.scale.setScalar(Math.max(.001,state.glow)*(1+Math.sin(t*2.8)*.07));
 star.rotation.y=Math.sin(t*.7)*.25;
 star.material.emissiveIntensity=state.glow*4.5;
 halo.material.opacity=state.glow*(.13+Math.sin(t*2)*.06);
 starLamp.intensity=state.glow*120;
 goldLight.intensity=state.glow*115;
 tealLight.intensity=state.glow*48;
 violetLight.intensity=state.glow*34;
 world.rotation.y=t*.075;
 world.rotation.x=Math.sin(t*.4)*.018;
 rings.forEach((r,i)=>{r.material.opacity=state.glow*(.25+Math.sin(t*2+i)*.1);r.rotation.z=t*(i%2?-.12:.12);});
 const sp=snow.geometry.attributes.position;
 for(let i=0;i<snowN;i++){let y=sp.getY(i)-snowVel[i]*dt;if(y<-.5)y=14;sp.setY(i,y);sp.setX(i,sp.getX(i)+Math.sin(t+i)*dt*.12);}
 sp.needsUpdate=true;snow.material.opacity=.75*state.glow;
 sky.rotation.y=t*.004;
 camera.lookAt(0,4.6,0);
 renderer.render(scene,camera);
}
function resize(){camera.aspect=W()/H();camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setSize(W(),H(),false);}
window.addEventListener('resize',resize);
animate();
