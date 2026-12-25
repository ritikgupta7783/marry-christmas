import * as THREE from 'three';
import { gsap } from 'gsap';

const $ = (id) => document.getElementById(id);
const isMobile = () => matchMedia('(max-width: 700px)').matches;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x071522);
scene.fog = new THREE.FogExp2(0x071522, 0.0125);
const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, .1, 180);
camera.position.set(0, 24, 29);
const renderer = new THREE.WebGLRenderer({ canvas: $('world'), antialias: !isMobile(), powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile() ? 1.35 : 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.22;
renderer.shadowMap.enabled = !isMobile();
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const clock = new THREE.Clock();
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const interactables = [];
const snow = [];
const bursts = [];
const lanternMeshes = [];
let worldData, centralTree, centralStar, centralLights = [], lakeMesh, audioContext, audioOn = false;
let journeyStarted = false, userMoved = false, cameraTimeline;\nlet explorationEnabled = false, activeDrag = null, lastPointer = null, pinchDistance = 0;\nconst cameraTarget = new THREE.Vector3(0, 3, 0), activePointers = new Map(), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);\nconst giftGroups = [];\nconst spherical = new THREE.Spherical();
const palette = { gold:0xf4d78e, mint:0x7bd8bc, ice:0x9bdde8, red:0xb94b58 };
const mat = (color, roughness=.8, metalness=.05, extra={}) => new THREE.MeshStandardMaterial({color,roughness,metalness,...extra});
const add = (obj,parent=scene) => { parent.add(obj); return obj; };
const sphereGeo = new THREE.SphereGeometry(1,16,12);
const dummy = new THREE.Object3D();

function lights(){
 add(new THREE.HemisphereLight(0xa7d7e2,0x17252b,1.6));
 const moon = new THREE.DirectionalLight(0xc3e2f0,2.1); moon.position.set(-12,22,-16); moon.castShadow=!isMobile(); moon.shadow.mapSize.set(1024,1024); add(moon);
 const warm = new THREE.PointLight(0xffc879,95,42,2); warm.position.set(0,8,1); add(warm);
 const cyan = new THREE.PointLight(0x5ac6c2,75,38,2); cyan.position.set(-11,6,-9); add(cyan);
 const fill = new THREE.PointLight(0x7299df,55,35,2); fill.position.set(12,7,-12); add(fill);
 const moonBall = new THREE.Mesh(new THREE.SphereGeometry(1.55,32,24),new THREE.MeshBasicMaterial({color:0xffedc8}));
 moonBall.position.set(-20,20,-34); add(moonBall);
 const halo = new THREE.Mesh(new THREE.SphereGeometry(2.1,24,18),new THREE.MeshBasicMaterial({color:0xe4d6b0,transparent:true,opacity:.08,side:THREE.BackSide})); halo.position.copy(moonBall.position); add(halo);
}
function makeStars(){
 const count=isMobile()?450:950, arr=new Float32Array(count*3);
 for(let i=0;i<count;i++){arr[i*3]=(Math.random()-.5)*105;arr[i*3+1]=10+Math.random()*42;arr[i*3+2]=-48+Math.random()*75;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(arr,3));
 add(new THREE.Points(g,new THREE.PointsMaterial({color:0xd8e8eb,size:.12,transparent:true,opacity:.85,depthWrite:false})));
}
function makeAurora(){
 for(let j=0;j<4;j++){
  const pts=[];for(let i=0;i<=90;i++){const t=i/90;pts.push(new THREE.Vector3(-34+t*68,16+Math.sin(t*Math.PI*2+j*.85)*3.5+j*1.5,-36-j*2));}
  const curve=new THREE.CatmullRomCurve3(pts);const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,100,.19+j*.035,7,false),new THREE.MeshBasicMaterial({color:[0x3ac8a6,0x4d9bd1,0x7b78c8,0x9bd6c0][j],transparent:true,opacity:.13,blending:THREE.AdditiveBlending,depthWrite:false}));mesh.userData.aurora=j;add(mesh);
 }
}
function makeMountains(){
 for(const m of worldData.mountains){
  const rock=new THREE.Mesh(new THREE.ConeGeometry(4.3,m.height,5),mat(0x183342,1,0,{flatShading:true}));rock.position.set(m.x,m.height/2-1,m.z);rock.rotation.y=Math.random();add(rock);
  const snowCap=new THREE.Mesh(new THREE.ConeGeometry(1.18,m.height*.31,5),mat(0xb7d2d1,1));snowCap.position.set(m.x,m.height*.77-1,m.z+.04);add(snowCap);
 }
}
function makeGround(){
 const ground=new THREE.Mesh(new THREE.CircleGeometry(48,100),mat(0xdce8e3,.98));ground.rotation.x=-Math.PI/2;ground.position.y=-.24;ground.receiveShadow=true;add(ground);
 const under=new THREE.Mesh(new THREE.CircleGeometry(49,100),mat(0x102c32,1));under.rotation.x=-Math.PI/2;under.position.y=-.38;add(under);
 // Soft rolling snow mounds break the horizon.
 for(let i=0;i<28;i++){const r=1.8+Math.random()*3.5,m=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),mat(0xe7efeb,1));m.scale.set(r*.9,.45+Math.random()*.55,r*.7);m.position.set((Math.random()-.5)*42,.0,(Math.random()-.5)*39);add(m);}
}
function makePath(){
 const points=worldData.path.points.map(([x,z])=>new THREE.Vector3(x,.025,z));
 const curve=new THREE.CatmullRomCurve3(points),vertices=[],indices=[],segments=120;
 for(let i=0;i<=segments;i++){const t=i/segments,p=curve.getPoint(t),tangent=curve.getTangent(t).normalize(),side=new THREE.Vector3(tangent.z,0,-tangent.x).normalize().multiplyScalar(worldData.path.width*.5);vertices.push(p.x+side.x,p.y,p.z+side.z,p.x-side.x,p.y,p.z-side.z);if(i<segments){const a=i*2,b=a+1,c=a+2,d=a+3;indices.push(a,c,b,b,c,d);}}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();
 const road=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0xc8d8d2,roughness:.98,side:THREE.DoubleSide}));road.receiveShadow=true;add(road);
 // Fine warm glints along the snowy path edges.
 for(let i=0;i<80;i++){const t=i/79,p=curve.getPoint(t),side=curve.getTangent(t).normalize(),normal=new THREE.Vector3(side.z,0,-side.x);for(const s of [-1,1]){const dot=new THREE.Mesh(sphereGeo,new THREE.MeshBasicMaterial({color:0xe5c985}));dot.scale.setScalar(.025+Math.random()*.025);dot.position.set(p.x+normal.x*s*(worldData.path.width*.57),.045,p.z+normal.z*s*(worldData.path.width*.57));add(dot);}}
}
function makeTree(x,z,height,radius,central=false){
 const group=new THREE.Group();group.position.set(x,0,z);add(group);
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.19,.31,height*.17,9),mat(0x68472f));trunk.position.y=height*.085;group.add(trunk);
 const layers=central?5:4;
 for(let k=0;k<layers;k++){
  const h=height*(central?.29:.28), base=height*(.24+k*.145), rad=radius*(1-k*.145);
  const cone=new THREE.Mesh(new THREE.ConeGeometry(rad,h,central?13:9,5),mat(k%2?0x0d5947:0x0a493d,.92));cone.position.y=base+h*.43;cone.castShadow=true;cone.receiveShadow=true;group.add(cone);
  // Powdered snow rim on each bough.
  const rim=new THREE.Mesh(new THREE.TorusGeometry(rad*.78,.035,5,32),mat(0xc9ded8,.9));rim.rotation.x=Math.PI/2;rim.position.y=base+h*.13;group.add(rim);
 }
 if(central){
  const garlandPts=[];for(let i=0;i<260;i++){const t=i/259,y=height*.27+t*height*.62,a=t*Math.PI*2*5.7,rr=radius*(1-t*.86);garlandPts.push(new THREE.Vector3(Math.cos(a)*rr,y,Math.sin(a)*rr));}
  const garland=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(garlandPts),280,.035,5,false),new THREE.MeshStandardMaterial({color:0xe3c16f,emissive:0x9d6e24,emissiveIntensity:.55}));group.add(garland);
  for(let i=0;i<125;i++){const t=Math.random(),y=height*(.28+t*.61),a=t*Math.PI*2*5.7+(Math.random()-.5)*.22,rr=radius*(1-t*.86)*(0.9+Math.random()*.1);const bulb=new THREE.Mesh(sphereGeo,new THREE.MeshStandardMaterial({color:[0xffd47c,0x8ce4cf,0xe58b91,0xa6d7ec][i%4],emissive:[0xffb94d,0x40c9a0,0xc84d63,0x63b8d8][i%4],emissiveIntensity:2.2,roughness:.2}));bulb.scale.setScalar(.055+Math.random()*.035);bulb.position.set(Math.cos(a)*rr,y,Math.sin(a)*rr);group.add(bulb);centralLights.push(bulb);}
  centralStar=new THREE.Group();centralStar.position.y=height*1.02;
  const starShape=new THREE.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2===0?.62:.27,px=Math.cos(a)*r,py=Math.sin(a)*r;if(!i)starShape.moveTo(px,py);else starShape.lineTo(px,py);}starShape.closePath();
  const star=new THREE.Mesh(new THREE.ExtrudeGeometry(starShape,{depth:.12,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.035,bevelThickness:.04}),new THREE.MeshStandardMaterial({color:0xffe5a0,emissive:0xffbd4e,emissiveIntensity:2.7,metalness:.35,roughness:.2}));centralStar.add(star);
  const starLight=new THREE.PointLight(0xffd17c,38,12,2);centralStar.add(starLight);group.add(centralStar);
  const hit=new THREE.Mesh(new THREE.SphereGeometry(1.05,12,8),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hit.position.copy(centralStar.position);hit.userData.kind='star';group.add(hit);interactables.push(hit);
  const hitTree=new THREE.Mesh(new THREE.CylinderGeometry(radius*.92,radius*.92,height*.8,12),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hitTree.position.y=height*.46;hitTree.userData.kind='tree';group.add(hitTree);interactables.push(hitTree);
 } else if(worldData.trees.length && Math.random()<.08){
  const sparkle=new THREE.PointLight(0xffd58d,2,4);sparkle.position.y=height*.75;group.add(sparkle);
 }
 return group;
}
function makeForest(){for(const t of worldData.trees)makeTree(t.x,t.z,t.height,t.radius,false);}
function makeLanterns(){
 for(const l of worldData.lanterns){
  const g=new THREE.Group();g.position.set(l.x,0,l.z);add(g);
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.045,.07,l.height,8),mat(0x3c4b45,.65,.35));pole.position.y=l.height/2;g.add(pole);
  const cage=new THREE.Mesh(new THREE.BoxGeometry(.34,.48,.34),new THREE.MeshStandardMaterial({color:0x344c47,metalness:.65,roughness:.35}));cage.position.y=l.height+.18;g.add(cage);
  const glow=new THREE.Mesh(new THREE.SphereGeometry(.13,14,12),new THREE.MeshBasicMaterial({color:0xffd78d}));glow.position.y=l.height+.18;g.add(glow);
  const bulb=new THREE.PointLight(0xffc976,4.2,5,2);bulb.position.y=l.height+.18;g.add(bulb);
  const hit=new THREE.Mesh(new THREE.SphereGeometry(.65,10,8),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hit.position.y=l.height+.1;hit.userData={kind:'lantern',light:bulb,glow};g.add(hit);interactables.push(hit);lanternMeshes.push({bulb,glow,phase:Math.random()*6});
 }
}
function makeGift(data,index){
 const group=new THREE.Group();group.position.set(data.x,.22,data.z);group.scale.setScalar(data.scale);add(group);
 const color=new THREE.Color(data.color);
 const box=new THREE.Mesh(new THREE.BoxGeometry(.85,.65,.75),mat(color,.35,.18));box.castShadow=true;group.add(box);
 const ribbon=new THREE.Mesh(new THREE.BoxGeometry(.13,.68,.78),mat(0xf2d995,.32,.3));group.add(ribbon);
 const cross=new THREE.Mesh(new THREE.BoxGeometry(.88,.68,.13),mat(0xf2d995,.32,.3));group.add(cross);
 const bow=new THREE.Mesh(new THREE.TorusGeometry(.17,.045,8,18),mat(0xffe5a6,.25,.3));bow.position.y=.39;bow.rotation.x=Math.PI/2;group.add(bow);
 const hit=new THREE.Mesh(new THREE.BoxGeometry(1.2,1.1,1.15),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hit.userData={kind:'gift',wish:data.wish,index};group.add(hit);interactables.push(hit);
}
function makeGifts(){worldData.gifts.forEach(makeGift);}
function makeCottage(data){
 const g=new THREE.Group();g.position.set(data.x,0,data.z);g.scale.setScalar(data.scale);add(g);
 const body=new THREE.Mesh(new THREE.BoxGeometry(3.4,2.2,2.8),mat(0x493a32));body.position.y=1.1;body.castShadow=true;g.add(body);
 const roof=new THREE.Mesh(new THREE.ConeGeometry(2.65,1.8,4),mat(0x253b3d));roof.rotation.y=Math.PI/4;roof.position.y=2.85;roof.castShadow=true;g.add(roof);
 const door=new THREE.Mesh(new THREE.BoxGeometry(.72,1.3,.12),mat(0x30251f));door.position.set(.45,.65,1.43);g.add(door);
 for(const x of [-.95,.95]){const w=new THREE.Mesh(new THREE.BoxGeometry(.5,.62,.09),new THREE.MeshBasicMaterial({color:0xffd58a}));w.position.set(x,1.35,1.45);g.add(w);const glow=new THREE.PointLight(0xffbd70,3,5);glow.position.set(x,1.5,2);g.add(glow);}
 const snowCap=new THREE.Mesh(new THREE.ConeGeometry(2.75,1.9,4),mat(0xdce8e2));snowCap.rotation.y=Math.PI/4;snowCap.position.y=3.15;g.add(snowCap);
}
function makeLake(){
 const l=worldData.lake;const water=new THREE.Mesh(new THREE.CircleGeometry(l.radius,64),new THREE.MeshPhysicalMaterial({color:0x477f91,metalness:.48,roughness:.12,clearcoat:1,clearcoatRoughness:.08,transparent:true,opacity:.82}));water.rotation.x=-Math.PI/2;water.position.set(l.x,.035,l.z);add(water);lakeMesh=water;
 const rim=new THREE.Mesh(new THREE.TorusGeometry(l.radius,.16,8,80),mat(0xe5f0ea,.5));rim.rotation.x=Math.PI/2;rim.position.set(l.x,.07,l.z);add(rim);
 const hit=new THREE.Mesh(new THREE.CircleGeometry(l.radius,32),new THREE.MeshBasicMaterial({transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));hit.rotation.x=-Math.PI/2;hit.position.set(l.x,.08,l.z);hit.userData.kind='lake';add(hit);interactables.push(hit);
}
function makeFireflyLights(){for(let i=0;i<38;i++){const p=new THREE.Mesh(sphereGeo,new THREE.MeshBasicMaterial({color:i%2?0xf4d18a:0x8de5ce}));p.scale.setScalar(.025+Math.random()*.025);p.position.set((Math.random()-.5)*24,.3+Math.random()*3,(Math.random()-.5)*22);p.userData={phase:Math.random()*7,base:p.position.y,kind:'particle'};add(p);snow.push({mesh:p,firefly:true});if(i%3===0)interactables.push(p);}}
function makeSnow(){
 const count=isMobile()?420:worldData.world.snowCount,arr=new Float32Array(count*3),speed=new Float32Array(count);
 for(let i=0;i<count;i++){arr.set([(Math.random()-.5)*55,Math.random()*27-2,(Math.random()-.5)*50],i*3);speed[i]=.35+Math.random()*.9;}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(arr,3));const points=new THREE.Points(geo,new THREE.PointsMaterial({color:0xf1f7f4,size:isMobile()?.065:.075,transparent:true,opacity:.8,depthWrite:false}));add(points);snow.push({mesh:points,speed});
}
function makeWorld(){
 lights();makeStars();makeAurora();makeMountains();makeGround();makePath();makeForest();
 centralTree=makeTree(0,0,10.2,3.25,true);makeLanterns();makeGifts();worldData.cottages.forEach(makeCottage);makeLake();makeFireflyLights();makeSnow();
}
function cameraPose(position,target,duration,ease='sine.inOut',label=''){
 const proxy={x:position[0],y:position[1],z:position[2],tx:target[0],ty:target[1],tz:target[2]};
 return {duration,ease,proxy,onUpdate:()=>{camera.position.set(proxy.x,proxy.y,proxy.z);camera.lookAt(proxy.tx,proxy.ty,proxy.tz);},onStart:()=>{if(label)$('journey-label').textContent=label;}};
}
function playJourney(){
 if(journeyStarted)return;journeyStarted=true;
 const stages=[
  cameraPose([0,30,35],[0,0,0],3.4,'power2.inOut','A WINTER WORLD, WAITING TO BE FOUND'),
  cameraPose([-13,13,17],[0,2,-3],3.6,'sine.inOut','FOLLOW THE LIGHTS THROUGH THE SNOW'),
  cameraPose([7,5,12],[0,3,0],3.1,'sine.inOut','A PATH OF LITTLE WONDERS'),
  cameraPose([9,7,8],[8,1,5],2.8,'sine.inOut','A QUIET MOMENT BESIDE THE FROZEN LAKE'),
  cameraPose([-8,6,10],[0,4,0],3.8,'power2.inOut','AND THEN, A LITTLE MORE MAGIC'),
  cameraPose([0,7,13],[0,4.5,0],3.2,'sine.inOut','THE HEART OF THE CHRISTMAS GARDEN'),
  cameraPose([0,11,3],[0,8.8,0],2.8,'power2.inOut','A STAR FOR EVERY WISH'),
  cameraPose([0,19,28],[0,3,0],3.5,'power2.inOut','LET THE WHOLE WORLD GLOW')
 ];
 const tl=gsap.timeline({onComplete:()=>{
  $('journey-label').style.opacity='0';$('interaction-hint').classList.add('show');$('finale').classList.add('show');explorationEnabled=true;$('world').classList.add('explore-ready');
  for(let i=0;i<4;i++)setTimeout(()=>firework(new THREE.Vector3((Math.random()-.5)*15,5+Math.random()*7,-5-Math.random()*5)),i*650);
 }});
 const cameraState={x:camera.position.x,y:camera.position.y,z:camera.position.z,tx:0,ty:0,tz:0};
 stages.forEach(s=>tl.to(cameraState,{...s.proxy,duration:s.duration,ease:s.ease,onUpdate:()=>{camera.position.set(cameraState.x,cameraState.y,cameraState.z);camera.lookAt(cameraState.tx,cameraState.ty,cameraState.tz);},onStart:s.onStart},'>'));
 cameraTimeline=tl;
}
function begin(){
 setTimeout(()=>{$('boot').classList.add('out');playJourney();},reduceMotion?150:2450);
}
function burstAt(point,color=0xf5d28a,count=90){
 const n=isMobile()?Math.floor(count*.55):count,positions=new Float32Array(n*3),vel=[];
 for(let i=0;i<n;i++){positions.set([point.x,point.y,point.z],i*3);const v=new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize().multiplyScalar(.7+Math.random()*2.4);vel.push(v);}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));
 const pts=new THREE.Points(geo,new THREE.PointsMaterial({color,size:.105,transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false}));add(pts);bursts.push({pts,vel,age:0,life:1.5});
}
function firework(point=new THREE.Vector3((Math.random()-.5)*15,5+Math.random()*7,-5-Math.random()*8)){
 const colors=[0xffd58a,0x8ce4cf,0xf5a0a8,0x9edff1];burstAt(point,colors[Math.floor(Math.random()*colors.length)],150);
 const flash=new THREE.PointLight(0xffd58a,25,12);flash.position.copy(point);add(flash);gsap.to(flash,{intensity:0,duration:1.1,onComplete:()=>{scene.remove(flash);flash.dispose?.();}});
}
function pulseTree(){
 centralLights.forEach((light,i)=>gsap.to(light.material,{emissiveIntensity:5,duration:.22,repeat:1,yoyo:true,delay:(i%18)*.012}));
 centralTree.scale.setScalar(1);gsap.fromTo(centralTree.scale,{x:1,y:.97,z:1},{x:1.025,y:1.025,z:1.025,duration:.6,yoyo:true,repeat:1,ease:'sine.inOut'});
 firework(new THREE.Vector3(0,9,0));
}
function openWish(message,icon='✦'){
 $('wish-message').textContent=message;$('wish-icon').textContent=icon;$('wish-reveal').classList.add('show');
}
function closeWish(){$('wish-reveal').classList.remove('show');}
function setPointerFromEvent(e){pointer.x=(e.clientX/innerWidth)*2-1;pointer.y=-(e.clientY/innerHeight)*2+1;raycaster.setFromCamera(pointer,camera);}
function hitAt(e){setPointerFromEvent(e);return raycaster.intersectObjects(interactables,false)[0]||null;}
function pointOnGround(e,y=0){setPointerFromEvent(e);const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-y),point=new THREE.Vector3();return raycaster.ray.intersectPlane(plane,point)?point:null;}
function stopCinematicForInput(){if(cameraTimeline?.isActive()){cameraTimeline.kill();explorationEnabled=true;$('journey-label').style.opacity='0';$('interaction-hint').classList.add('show');$('world').classList.add('explore-ready');}}
function updateCameraFromSpherical(){spherical.radius=THREE.MathUtils.clamp(spherical.radius,8,46);spherical.phi=THREE.MathUtils.clamp(spherical.phi,.22,Math.PI*.47);camera.position.setFromSpherical(spherical).add(cameraTarget);camera.lookAt(cameraTarget);}
function beginCameraControl(e){const dx=e.clientX-lastPointer.x,dy=e.clientY-lastPointer.y;
 if(activeDrag?.kind==='gift'){const p=pointOnGround(e,.22);if(p){activeDrag.group.position.x=p.x;activeDrag.group.position.z=p.z;}return;}
 if(activeDrag?.kind==='particle'){const p=pointOnGround(e,activeDrag.mesh.position.y);if(p){activeDrag.mesh.position.x=p.x;activeDrag.mesh.position.z=p.z;burstAt(activeDrag.mesh.position,0xf2d18a,5);}return;}
 if(activeDrag?.kind==='treeHold')return;
 if(activePointers.size>=2)return;
 if(activeDrag?.mode==='pan'){
  const right=new THREE.Vector3().setFromMatrixColumn(camera.matrix,0),up=new THREE.Vector3().setFromMatrixColumn(camera.matrix,1);
  const scale=spherical.radius*.0018;cameraTarget.addScaledVector(right,-dx*scale);cameraTarget.addScaledVector(up,dy*scale);cameraTarget.y=THREE.MathUtils.clamp(cameraTarget.y,-1,12);updateCameraFromSpherical();
 }else{
  spherical.theta-=dx*.005;spherical.phi-=dy*.004;updateCameraFromSpherical();
 }
}
function onPointerDown(e){
 activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});$('world').setPointerCapture?.(e.pointerId);
 stopCinematicForInput();lastPointer={x:e.clientX,y:e.clientY};setPointerFromEvent(e);
 const hit=raycaster.intersectObjects(interactables,false)[0];
 if(hit&&hit.object.userData.kind==='gift'){
  const p=pointOnGround(e,.22);activeDrag={kind:'gift',group:hit.object.parent,startX:e.clientX,startY:e.clientY,origin:hit.object.parent.position.clone(),moved:false,hit};
 }else if(hit&&hit.object.userData.kind==='particle'){
  activeDrag={kind:'particle',mesh:hit.object,startX:e.clientX,startY:e.clientY,moved:false,hit};
 }else if(hit&&hit.object.userData.kind==='tree'){
  activeDrag={kind:'treeHold',startX:e.clientX,startY:e.clientY,hit,held:false};
  activeDrag.holdTimer=setTimeout(()=>{if(activeDrag?.kind==='treeHold'){activeDrag.held=true;pulseTree();openWish('May your home be filled with warmth, wonder and light.','✦');}},550);
 }else{
  activeDrag={kind:'camera',mode:e.button===2?'pan':'rotate',startX:e.clientX,startY:e.clientY,moved:false};
  camera.getWorldDirection(new THREE.Vector3());spherical.setFromVector3(camera.position.clone().sub(cameraTarget));
 }
 if(activePointers.size===2){const pts=[...activePointers.values()];pinchDistance=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);activeDrag={kind:'gesture',moved:false};}
}
function onPointerMove(e){
 if(!activePointers.has(e.pointerId))return;
 const before=[...activePointers.values()];
 activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(activePointers.size>=2){
  const after=[...activePointers.values()],prevMid={x:(before[0].x+before[1].x)/2,y:(before[0].y+before[1].y)/2},nextMid={x:(after[0].x+after[1].x)/2,y:(after[0].y+after[1].y)/2};
  const next=Math.hypot(after[0].x-after[1].x,after[0].y-after[1].y);
  if(pinchDistance>0){spherical.radius=THREE.MathUtils.clamp(spherical.radius*(pinchDistance/Math.max(next,1)),8,46);const right=new THREE.Vector3().setFromMatrixColumn(camera.matrix,0),up=new THREE.Vector3().setFromMatrixColumn(camera.matrix,1),scale=spherical.radius*.0015;cameraTarget.addScaledVector(right,-(nextMid.x-prevMid.x)*scale);cameraTarget.addScaledVector(up,(nextMid.y-prevMid.y)*scale);cameraTarget.y=THREE.MathUtils.clamp(cameraTarget.y,-1,12);updateCameraFromSpherical();}
  pinchDistance=next;return;
 }
 if(!lastPointer){lastPointer={x:e.clientX,y:e.clientY};return;}
 const distance=activeDrag?Math.hypot(e.clientX-activeDrag.startX,e.clientY-activeDrag.startY):0;
 if(activeDrag&&distance>6)activeDrag.moved=true;
 beginCameraControl(e);lastPointer={x:e.clientX,y:e.clientY};
}
function onPointerUp(e){
 if(!activePointers.has(e.pointerId))return;
 activePointers.delete(e.pointerId);if(activePointers.size<2)pinchDistance=0;
 const drag=activeDrag;activeDrag=null;lastPointer=null;
 if(!drag)return;
 if(drag.holdTimer)clearTimeout(drag.holdTimer);
 if(drag.kind==='gift'){
  if(drag.moved){gsap.fromTo(drag.group.position,{y:.22},{y:.48,duration:.22,yoyo:true,repeat:1,ease:'sine.inOut'});burstAt(drag.group.position.clone().add(new THREE.Vector3(0,.5,0)),0xffd58a,35);}
  else{gsap.to(drag.group.rotation,{y:drag.group.rotation.y+Math.PI*2,duration:1.2,ease:'back.out(1.4)'});gsap.fromTo(drag.group.position,{y:drag.group.position.y},{y:drag.group.position.y+.55,duration:.55,yoyo:true,repeat:1,ease:'sine.inOut'});burstAt(drag.hit.point,0xffd58a,65);openWish(drag.hit.object.userData.wish,'🎁');}
  return;
 }
 if(drag.kind==='particle'){if(drag.moved)burstAt(drag.mesh.position,0xffd58a,55);return;}
 if(drag.kind==='treeHold'){if(!drag.held&&!drag.moved){pulseTree();}return;}
 if(drag.kind==='camera'&&!drag.moved){
  const hit=hitAt(e);
  if(hit){const obj=hit.object,d=obj.userData;
   if(d.kind==='star'){pulseTree();openWish('May every little hope find its way into the light.','✧');}
   else if(d.kind==='tree'){pulseTree();}
   else if(d.kind==='lantern'){d.light.intensity=11;gsap.to(d.light,{intensity:4.2,duration:2});d.glow.material.color.setHex(0xfff0b7);burstAt(hit.point,0xffd58a,45);}
   else if(d.kind==='lake'){burstAt(hit.point,0x9ce7ee,100);openWish('May you find peace in the moments you usually rush past.','❄');}
   else burstAt(hit.point,0xd6e9df,35);
  }else burstAt(new THREE.Vector3((Math.random()-.5)*9,2+Math.random()*4,(Math.random()-.5)*9),0xd6e9df,25);
 }
}
function onWheel(e){if(!explorationEnabled)return;e.preventDefault();spherical.setFromVector3(camera.position.clone().sub(cameraTarget));spherical.radius=THREE.MathUtils.clamp(spherical.radius+e.deltaY*.018,8,46);updateCameraFromSpherical();}
function onDoubleClick(e){if(!explorationEnabled)return;const hit=hitAt(e);if(hit?.object.userData.kind==='tree'||hit?.object.userData.kind==='star'){gsap.to(cameraTarget,{x:0,y:4,z:0,duration:1.1,ease:'power2.inOut',onUpdate:()=>{spherical.setFromVector3(camera.position.clone().sub(cameraTarget));updateCameraFromSpherical();}});}}
function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04),t=clock.elapsedTime;
 for(const item of snow){
  if(item.firefly){item.mesh.position.y=item.mesh.userData.base+Math.sin(t*1.2+item.mesh.userData.phase)*.3;item.mesh.material.opacity=.45+Math.sin(t*2+item.mesh.userData.phase)*.25;continue;}
  const a=item.mesh.geometry.attributes.position;
  for(let i=0;i<a.count;i++){let y=a.getY(i)-dt*item.speed[i];let x=a.getX(i)+Math.sin(t*.4+i)*dt*.12;if(y<-.8){y=25+Math.random()*4;x=(Math.random()-.5)*55;}a.setXYZ(i,x,y,a.getZ(i));}
  a.needsUpdate=true;
 }
 lanternMeshes.forEach(l=>{l.bulb.intensity=4.2+Math.sin(t*2+l.phase)*.65;});
 scene.children.forEach(o=>{if(o.userData?.aurora!==undefined)o.material.opacity=.105+Math.sin(t*.25+o.userData.aurora)*.045;});
 centralStar.rotation.y=Math.sin(t*.7)*.14;centralStar.rotation.z=Math.sin(t*.9)*.035;
 for(let i=bursts.length-1;i>=0;i--){const b=bursts[i];b.age+=dt;const a=b.pts.geometry.attributes.position;for(let j=0;j<a.count;j++){const v=b.vel[j];a.array[j*3]+=v.x*dt;a.array[j*3+1]+=v.y*dt-1.15*dt*dt;a.array[j*3+2]+=v.z*dt;v.multiplyScalar(.987);}a.needsUpdate=true;b.pts.material.opacity=Math.max(0,1-b.age/b.life);if(b.age>b.life){scene.remove(b.pts);b.pts.geometry.dispose();b.pts.material.dispose();bursts.splice(i,1);}}
 renderer.render(scene,camera);
}
function toggleSound(){
 if(!audioContext)audioContext=new (window.AudioContext||window.webkitAudioContext)();
 if(audioContext.state==='suspended')audioContext.resume();audioOn=!audioOn;$('sound-toggle').classList.toggle('on',audioOn);
 if(audioOn){const notes=[523.25,659.25,783.99,1046.5];let index=0;const chime=()=>{if(!audioOn)return;const osc=audioContext.createOscillator(),gain=audioContext.createGain();osc.type='sine';osc.frequency.value=notes[index++%notes.length];gain.gain.setValueAtTime(.0001,audioContext.currentTime);gain.gain.exponentialRampToValueAtTime(.022,audioContext.currentTime+.08);gain.gain.exponentialRampToValueAtTime(.0001,audioContext.currentTime+1.25);osc.connect(gain);gain.connect(audioContext.destination);osc.start();osc.stop(audioContext.currentTime+1.3);soundTimer=setTimeout(chime,1550);};chime();}
 else clearTimeout(soundTimer);
}
let soundTimer;
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,isMobile()?1.35:1.8));renderer.setSize(innerWidth,innerHeight);}
async function start(){
 try{const response=await fetch('./world.json');if(!response.ok)throw new Error('world manifest missing');worldData=await response.json();}
 catch(error){console.warn('Using compact fallback world manifest.',error);worldData={world:{snowCount:500},trees:Array.from({length:42},(_,i)=>({x:Math.sin(i*2.4)*(8+i%7),z:Math.cos(i*2.4)*(8+i%7),height:3.2,radius:1})),lanterns:Array.from({length:12},(_,i)=>({x:i%2?2.2:-2.2,z:8-i*1.4,height:1.8})),gifts:Array.from({length:8},(_,i)=>({x:Math.sin(i*2.4)*3,z:Math.cos(i*2.4)*3,scale:.8,color:['#a83f50','#176e68'][i%2],wish:'May your days be full of wonder and warmth.'})),cottages:[{x:-10,z:-4,scale:1},{x:11,z:-7,scale:1}],mountains:Array.from({length:7},(_,i)=>({x:-18+i*6,z:-20,height:7})),path:{width:2.3,points:[[0,11],[0,7],[0,3],[0,-2],[0,-8]]},lake:{x:8,z:5,radius:4}};}
 makeWorld();camera.lookAt(0,0,0);animate();begin();
 $('world').addEventListener('pointerdown',onPointerDown);$('world').addEventListener('pointermove',onPointerMove);$('world').addEventListener('pointerup',onPointerUp);$('world').addEventListener('pointercancel',onPointerUp);$('world').addEventListener('wheel',onWheel,{passive:false});$('world').addEventListener('dblclick',onDoubleClick);$('world').addEventListener('contextmenu',e=>e.preventDefault());
 $('wish-close').addEventListener('click',closeWish);$('wish-reveal').addEventListener('click',e=>{if(e.target===$('wish-reveal'))closeWish();});
 $('replay').addEventListener('click',()=>{closeWish();$('finale').classList.remove('show');$('journey-label').style.opacity='1';$('interaction-hint').classList.remove('show');cameraTimeline?.kill();journeyStarted=false;explorationEnabled=false;cameraTarget.set(0,3,0);camera.position.set(0,30,35);camera.lookAt(0,0,0);$('world').classList.remove('explore-ready');playJourney();});
 $('sound-toggle').addEventListener('click',toggleSound);
 addEventListener('resize',resize);addEventListener('keydown',e=>{if(e.key==='Escape')closeWish();if(e.key.toLowerCase()==='r')$('replay').click();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)clock.getDelta();});
}
start();
