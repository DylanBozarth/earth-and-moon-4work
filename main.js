import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 0.4, 5.2);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 1.8;
controls.maxDistance = 8;
controls.target.set(0, 0, 0);

const ambient = new THREE.AmbientLight(0x6e7bbd, 0.26);
scene.add(ambient);

const key = new THREE.DirectionalLight(0xf3f4ff, 1.35);
key.position.set(3.5, 1.8, 2.6);
scene.add(key);

const rim = new THREE.DirectionalLight(0x7fa4ff, 0.3);
rim.position.set(-2.5, -1.2, -2.5);
scene.add(rim);

const moonMaterial = new THREE.MeshStandardMaterial({
  color: 0xbfc4ce,
  roughness: 0.96,
  metalness: 0.02,
  bumpScale: 0.03,
});

const moon = new THREE.Mesh(new THREE.SphereGeometry(0.3, 55, 55), moonMaterial);
moon.position.set(1.6, 0, 0);
scene.add(moon);

const textureLoader = new THREE.TextureLoader();
textureLoader.load('./assets/moon_1024.jpg', (moonTexture) => {
  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  moonTexture.colorSpace = THREE.SRGBColorSpace;
  moonTexture.anisotropy = Math.min(16, maxAnisotropy);
  moonTexture.minFilter = THREE.LinearMipmapLinearFilter;
  moonTexture.magFilter = THREE.LinearFilter;

  moonMaterial.map = moonTexture;
  moonMaterial.bumpMap = moonTexture;
  moonMaterial.needsUpdate = true;
});

const earthMaterial = new THREE.MeshStandardMaterial({
  color: 0x8aa7d8,
  roughness: 0.85,
  metalness: 0.02,
  bumpScale: 0.01,
});

const earth = new THREE.Mesh(new THREE.SphereGeometry(1.5, 300, 300), earthMaterial);
earth.position.set(-1.6, 0, 0);
scene.add(earth);

textureLoader.load('./assets/earth_atmos_2048.jpg', (earthTexture) => {
  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  earthTexture.colorSpace = THREE.SRGBColorSpace;
  earthTexture.anisotropy = Math.min(16, maxAnisotropy);
  earthTexture.minFilter = THREE.LinearMipmapLinearFilter;
  earthTexture.magFilter = THREE.LinearFilter;

  earthMaterial.map = earthTexture;
  earthMaterial.bumpMap = earthTexture;
  earthMaterial.needsUpdate = true;
});



const starCount = 6000;
const starPositions = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i += 1) {
  const i3 = i * 3;
  const r = 40 + Math.random() * 160;
  const u = Math.random() * 2 - 1;
  const t = Math.random() * Math.PI * 2;
  const s = Math.sqrt(1 - u * u);

  starPositions[i3] = r * s * Math.cos(t);
  starPositions[i3 + 1] = r * u;
  starPositions[i3 + 2] = r * s * Math.sin(t);
}

const starGeometry = new THREE.BufferGeometry();
starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
const stars = new THREE.Points(
  starGeometry,
  new THREE.PointsMaterial({
    color: 0xeaf1ff,
    size: 0.13,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.8,
  })
);
scene.add(stars);

const clock = new THREE.Clock();

function animate() {
  const elapsed = clock.getElapsedTime();
  earth.rotation.y += 0.0032;

  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

animate();

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
});
