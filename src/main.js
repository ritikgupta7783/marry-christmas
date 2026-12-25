import * as THREE from 'three';
import { gsap } from 'gsap';

const canvas = document.querySelector('#world');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#030914');
scene.fog = new THREE.FogExp2('#030914', 0.018);
const frameWidth = canvas.clientWidth || innerWidth, frameHeight = canvas.clientHeight || innerHeight;
const camera = new THREE.PerspectiveCamera(38, frameWidth / frameHeight, .1, 120);
camera.position.set(0, 5.8, 19.5);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(frameWidth, frameHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.35;

const ambient = new THREE.AmbientLight(0x8da9c9, 1.25); scene.add(ambient);
const key = new THREE.DirectionalLight(0xffe7bf, 3.2); key.position.set(-7, 12, 8); scene.add(key);
const rim = new THREE.PointLight(0x35d9c4, 100, 35); rim.position.set(7, 5, -5); scene.add(rim);
const warm = new THREE.PointLight(0xffa83d, 85, 28); warm.position.set(-6, 3, 5); scene.add(warm);
const treeGlow = new THREE.PointLight(0xffc96b, 65, 22); treeGlow.position.set(0, 5, 0); scene.add(treeGlow);

const tree = new THREE.Group(); scene.add(tree);
const green = [0x073d32, 0x07503d, 0x0a5a43, 0x0b4638];
const layers = 9;
for (let i = 0; i < layers; i++) {
  const y = .45 + i * .83, radius = 3.55 * (1 - i / 10.1), height = 2.5;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 48, 5), new THREE.MeshStandardMaterial({ color: green[i % green.length], roughness: .78, metalness: .08 }));
  cone.position.y = y + .55; cone.rotation.y = i * .31; tree.add(cone);
  // Dense, individual branch tips create a richer silhouette than a plain cone.
  const count = 125;
  const tips = new THREE.InstancedMesh(new THREE.ConeGeometry(.105, .62, 5), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x0c6248 : 0x0a513e, roughness: .86 }), count);
  const dummy = new THREE.Object3D();
  for (let j = 0; j < count; j++) {
    const a = j * 2.39996 + i * .73, rr = radius * Math.sqrt((j + .5) / count) * .96;
    dummy.position.set(Math.cos(a) * rr, y + .12 + (Math.random() - .5) * .25, Math.sin(a) * rr);
    dummy.rotation.set(.45 + Math.random() * .4, -a, (Math.random() - .5) * .45);
    const s = .72 + Math.random() * .65; dummy.scale.set(s, s, s); dummy.updateMatrix(); tips.setMatrixAt(j, dummy.matrix);
  }
  tree.add(tips);
}
const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.25, .42, 2.5, 16), new THREE.MeshStandardMaterial({ color: 0x573522, roughness: 1 }));
trunk.position.y = .4; tree.add(trunk);

// A continuous, glowing spiral wraps the full tree.
const spiralPoints = [];
for (let i = 0; i <= 1100; i++) {
  const t = i / 1100, y = .55 + t * 8.1, a = t * Math.PI * 2 * 10.2, r = 3.45 * (1 - t * .91);
  spiralPoints.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
}
const spiral = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPoints), 1200, .045, 8, false), new THREE.MeshStandardMaterial({ color: 0xf3c76f, emissive: 0xb87524, emissiveIntensity: 1.3, metalness: .7, roughness: .25 }));
tree.add(spiral);

// Hundreds of animated bulbs, arranged along the spiral and scattered through the boughs.
const bulbs = [];
const bulbGeo = new THREE.SphereGeometry(.075, 12, 10);
const bulbColors = [0xffd27a, 0x70ffe0, 0xff6383, 0x7ecbff, 0xfff0c1];
for (let i = 0; i < 260; i++) {
  const t = i / 260, a = t * Math.PI * 2 * 10.2, r = 3.48 * (1 - t * .91);
  const bulb = new THREE.Mesh(bulbGeo, new THREE.MeshStandardMaterial({ color: bulbColors[i % bulbColors.length], emissive: bulbColors[i % bulbColors.length], emissiveIntensity: 2.5, roughness: .18, metalness: .12 }));
  bulb.position.set(Math.cos(a) * r, .58 + t * 8.1, Math.sin(a) * r);
  bulb.userData = { phase: Math.random() * Math.PI * 2, base: 1.2 + Math.random() * 2.5 };
  tree.add(bulb); bulbs.push(bulb);
}

// Jewel-like ornaments at varied depths and heights.
const ornaments = [];
const ornamentGeo = new THREE.SphereGeometry(1, 24, 18);
const ornamentMats = [0xb51f3b, 0xe9bd63, 0x1b9d89, 0xc7d9e8].map(color => new THREE.MeshPhysicalMaterial({ color, metalness: .72, roughness: .16, clearcoat: 1, clearcoatRoughness: .08 }));
for (let i = 0; i < 76; i++) {
  const t = .08 + Math.random() * .86, a = Math.random() * Math.PI * 2, r = 3.25 * (1 - t * .9) * (.78 + Math.random() * .18);
  const ball = new THREE.Mesh(ornamentGeo, ornamentMats[i % ornamentMats.length]);
  const size = .12 + Math.random() * .13; ball.scale.setScalar(size);
  ball.position.set(Math.cos(a) * r, .6 + t * 8, Math.sin(a) * r); tree.add(ball); ornaments.push(ball);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.035, .045, .08, 8), new THREE.MeshStandardMaterial({ color: 0xe7c477, metalness: .8 }));
  cap.position.copy(ball.position).y += size * 1.05; tree.add(cap);
}

// Star with a bright core, rays and a soft halo.
const star = new THREE.Group(); star.position.y = 9.15; tree.add(star);
const shape = new THREE.Shape();
for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .34 : .78; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? shape.lineTo(x, y) : shape.moveTo(x, y); }
shape.closePath();
const starMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .2, bevelEnabled: true, bevelSegments: 4, bevelSize: .06, bevelThickness: .08 }), new THREE.MeshStandardMaterial({ color: 0xffedb0, emissive: 0xffb82e, emissiveIntensity: 4, metalness: .35, roughness: .15 }));
star.add(starMesh);
const starHalo = new THREE.Mesh(new THREE.SphereGeometry(1.1, 24, 18), new THREE.MeshBasicMaterial({ color: 0xffcf72, transparent: true, opacity: .12, blending: THREE.AdditiveBlending, depthWrite: false }));
star.add(starHalo);
const starLight = new THREE.PointLight(0xffd27b, 95, 18); star.add(starLight);

// Floating snow and magical dust.
const snowCount = innerWidth < 700 ? 900 : 1800;
const snowPositions = new Float32Array(snowCount * 3), snowSpeeds = new Float32Array(snowCount), snowPhases = new Float32Array(snowCount);
for (let i = 0; i < snowCount; i++) {
  snowPositions[i * 3] = (Math.random() - .5) * 25;
  snowPositions[i * 3 + 1] = Math.random() * 17 - 2;
  snowPositions[i * 3 + 2] = (Math.random() - .5) * 20;
  snowSpeeds[i] = .35 + Math.random() * 1.25; snowPhases[i] = Math.random() * 6.28;
}
const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xe6f7ff, size: .055, transparent: true, opacity: .8, depthWrite: false }));
scene.add(snow);
const dustCount = 520, dustPositions = new Float32Array(dustCount * 3);
for (let i = 0; i < dustCount; i++) { const a = Math.random() * Math.PI * 2, r = 3.8 + Math.random() * 5; dustPositions.set([Math.cos(a) * r, Math.random() * 11, Math.sin(a) * r], i * 3); }
const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xffd78a, size: .035, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false }));
scene.add(dust);

// A subtle reflective stage and pools of colored light.
const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 96), new THREE.MeshPhysicalMaterial({ color: 0x071723, metalness: .38, roughness: .28, clearcoat: 1, transparent: true, opacity: .9 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -.9; scene.add(floor);
const ring = new THREE.Mesh(new THREE.TorusGeometry(4.3, .018, 8, 180), new THREE.MeshBasicMaterial({ color: 0x4ce4c8, transparent: true, opacity: .42 }));
ring.rotation.x = Math.PI / 2; ring.position.y = -.86; scene.add(ring);

const clock = new THREE.Clock();
const pointer = new THREE.Vector2();
let targetX = 0, targetY = 0, zoom = 19.5, burst = 0;
const revealState = { value: 1 };
const magicPulse = { value: 0 };
const raycaster = new THREE.Raycaster();
const flashLights = [];
function magicBurst() {
  burst = 1;
  gsap.to(magicPulse, { value: 1, duration: .18, yoyo: true, repeat: 1, ease: 'power2.out' });
  gsap.to(tree.scale, { x: 1.055, y: 1.055, z: 1.055, duration: .32, yoyo: true, repeat: 1, ease: 'power2.out' });
  bulbs.forEach((b, i) => gsap.fromTo(b.material, { emissiveIntensity: 5.5 }, { emissiveIntensity: 1.7, duration: .8, delay: (i % 30) * .012 }));
  const flash = new THREE.PointLight(0xffd27b, 150, 25); flash.position.set(0, 5, 1); scene.add(flash); flashLights.push(flash);
  gsap.to(flash, { intensity: 0, duration: 1.4, onComplete: () => { scene.remove(flash); flash.dispose(); } });
}
window.addEventListener('pointermove', e => { targetX = (e.clientX / innerWidth - .5) * .65; targetY = (e.clientY / innerHeight - .5) * .24; });
canvas.addEventListener('click', magicBurst);
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom = THREE.MathUtils.clamp(zoom + e.deltaY * .012, 13, 27); }, { passive: false });
window.addEventListener('keydown', e => { if (e.code === 'Space') magicBurst(); });
const clockStart = performance.now();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), .04), t = clock.elapsedTime;
  tree.rotation.y = t * .105;
  tree.rotation.x += (targetY - tree.rotation.x) * .018;
  tree.position.x += (targetX - tree.position.x) * .018;
  star.rotation.y = Math.sin(t * .8) * .28;
  star.rotation.z = Math.sin(t * 1.2) * .08;
  star.scale.setScalar(revealState.value * (1 + Math.sin(t * 2.1) * .055));
  ambient.intensity = .12 + revealState.value * 1.13;
  key.intensity = .12 + revealState.value * 3.08;
  rim.intensity = revealState.value * 100;
  warm.intensity = revealState.value * 85;
  treeGlow.intensity = revealState.value * (58 + Math.sin(t * 1.8) * 12);
  starLight.intensity = revealState.value * 95;
  tree.scale.setScalar(Math.max(.001, revealState.value * (1 + magicPulse.value * .055)));
  bulbs.forEach((b, i) => { b.material.emissiveIntensity = revealState.value * (1 + magicPulse.value * .8) * (b.userData.base + (Math.sin(t * 3.1 + b.userData.phase) + 1) * 1.3); });
  ornaments.forEach((o, i) => { o.rotation.y = t * (.35 + i % 5 * .08); });
  const p = snow.geometry.attributes.position;
  for (let i = 0; i < snowCount; i++) {
    let y = p.getY(i) - snowSpeeds[i] * dt;
    if (y < -2) y = 16 + Math.random() * 3;
    p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t * .6 + snowPhases[i]) * dt * .22);
  }
  p.needsUpdate = true;
  dust.rotation.y = t * .035;
  ring.material.opacity = .3 + Math.sin(t * 1.6) * .12;
  // Tree glow is driven by the cinematic reveal above.
  camera.position.z += (zoom - camera.position.z) * .035;
  camera.lookAt(0, 4.4, 0);
  renderer.render(scene, camera);
}
function resize() { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false); }
window.addEventListener('resize', resize);
// A repeatable 10-second vertical-film sequence. Start recording, then let it loop.
revealState.value = 0;
tree.scale.setScalar(.001);
star.scale.setScalar(.001);
camera.position.set(0, 5.4, 22.5);
const reel = gsap.timeline({ repeat: -1, repeatDelay: .15 });
reel.set('.hook', { autoAlpha: 1, y: 0 }, 0);
reel.set('.outro', { autoAlpha: 0, y: 12 }, 0);
reel.to('.hook', { autoAlpha: 0, y: -12, duration: .45, ease: 'power2.in' }, 1.35);
reel.to(revealState, { value: 1, duration: 2.25, ease: 'power3.out' }, 1.05);
reel.to(camera.position, { y: 4.9, z: 18.2, duration: 3.8, ease: 'power2.inOut' }, 1.2);
reel.to('.outro', { autoAlpha: 1, y: 0, duration: .55, ease: 'power2.out' }, 7.7);
reel.call(magicBurst, [], 7.35);
reel.to('.outro', { autoAlpha: 0, y: -8, duration: .35 }, 9.15);
reel.to(revealState, { value: 0, duration: .65, ease: 'power2.in' }, 9.35);
reel.to(camera.position, { y: 5.4, z: 22.5, duration: .65, ease: 'power2.in' }, 9.35);
animate();
