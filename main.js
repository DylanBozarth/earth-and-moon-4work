import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(window.innerWidth, window.innerHeight);
labelRenderer.domElement.className = 'label-layer';
document.body.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
const earthCenter = new THREE.Vector3(-1.6, 0, 0);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(earthCenter.x, 0.45, 4.9);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 1.8;
controls.maxDistance = 8;
controls.target.copy(earthCenter);

const ambient = new THREE.AmbientLight(0x8a9de0, 0.8);
scene.add(ambient);

const key = new THREE.DirectionalLight(0xffffff, 3.6);
key.position.set(3.5, 1.8, 2.6);
scene.add(key);

const rim = new THREE.DirectionalLight(0x9bb8ff, 1.1);
rim.position.set(-2.5, -1.2, -2.5);
scene.add(rim);

const fill = new THREE.PointLight(0xbfd1ff, 1.2, 45);
fill.position.set(0, 5, 5);
scene.add(fill);

const moonMaterial = new THREE.MeshStandardMaterial({
  color: 0xbfc4ce,
  roughness: 0.96,
  metalness: 0.02,
  bumpScale: 0.03,
});

const moon = new THREE.Mesh(new THREE.SphereGeometry(0.3, 55, 55), moonMaterial);
moon.position.set(1.6, 0, 0);
scene.add(moon);
const moonPinsGroup = new THREE.Group();
moon.add(moonPinsGroup);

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
earth.position.copy(earthCenter);
scene.add(earth);

const earthRadius = 1.5;
const pinsGroup = new THREE.Group();
earth.add(pinsGroup);
const pinParts = [];
const lockerIconTexture = textureLoader.load('./assets/locker.png');
lockerIconTexture.colorSpace = THREE.SRGBColorSpace;
lockerIconTexture.minFilter = THREE.LinearMipmapLinearFilter;
lockerIconTexture.magFilter = THREE.LinearFilter;

function latLonToEarthPosition(lat, lon, radius) {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function addEarthPin({ lat, lon, name }) {
  const surfacePos = latLonToEarthPosition(lat, lon, earthRadius);
  const dir = surfacePos.clone().normalize();

  const icon = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: lockerIconTexture,
      transparent: true,
      depthWrite: false,
    })
  );
  icon.position.copy(surfacePos).addScaledVector(dir, 0.15);
  icon.scale.set(0.12, 0.12, 0.12);
  pinsGroup.add(icon);

  const bubble = document.createElement('a');
  bubble.className = 'pin-bubble';
  bubble.textContent = name || 'Location';
  bubble.href = `https://www.google.com/maps?q=${lat},${lon}`;
  bubble.target = '_blank';
  bubble.rel = 'noopener noreferrer';

  const label = new CSS2DObject(bubble);
  label.position.copy(surfacePos).addScaledVector(dir, 0.32);
  pinsGroup.add(label);

  pinParts.push({ icon, label });
}

function addMoonPin() {
  const moonRadius = 0.3;
  const dir = new THREE.Vector3(0.42, 0.55, 0.72).normalize();
  const surfacePos = dir.clone().multiplyScalar(moonRadius);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0035, 0.0035, 0.055, 10),
    new THREE.MeshStandardMaterial({
      color: 0x7ec8ff,
      emissive: 0x7ec8ff,
      emissiveIntensity: 0.55,
    })
  );
  stem.position.copy(surfacePos).addScaledVector(dir, 0.03);
  stem.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  moonPinsGroup.add(stem);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.011, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x7ec8ff,
      emissiveIntensity: 1.2,
    })
  );
  head.position.copy(surfacePos).addScaledVector(dir, 0.058);
  moonPinsGroup.add(head);

  const bubble = document.createElement('button');
  bubble.type = 'button';
  bubble.className = 'pin-bubble moon-bubble';
  bubble.textContent = 'We plan to expand to the moon in 2027';
  bubble.addEventListener('click', () => {
    // Keep behavior simple: clicking confirms the moon expansion message.
    window.alert('We plan to expand to the moon in 2027');
  });

  const label = new CSS2DObject(bubble);
  label.position.copy(surfacePos).addScaledVector(dir, 0.12);
  moonPinsGroup.add(label);
}

async function loadPinsFromJson() {
  try {
    const response = await fetch('./prod-locations.json');
    if (!response.ok) {
      throw new Error(`Failed to load locations JSON: ${response.status}`);
    }

    const locations = await response.json();
    if (!Array.isArray(locations)) {
      throw new Error('Locations JSON is not an array');
    }

    locations.forEach((location) => {
      const lat = Number(location.lat);
      const lon = Number(location.lon);
      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        addEarthPin({ lat, lon, name: location.name });
      }
    });
  } catch (error) {
    console.error(error);
  }
}

loadPinsFromJson();
addMoonPin();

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

function animate() {
  earth.rotation.y += 0.0001;
  const cameraDistance = camera.position.distanceTo(earthCenter);
  const zoomT = THREE.MathUtils.clamp(
    (cameraDistance - controls.minDistance) / (controls.maxDistance - controls.minDistance),
    0,
    1
  );
  const pinScale = THREE.MathUtils.lerp(0.45, 1.15, zoomT);
  const labelScale = THREE.MathUtils.lerp(0.65, 1.1, zoomT);

  pinParts.forEach(({ icon, label }) => {
    icon.scale.setScalar(0.12 * pinScale);
    label.scale.setScalar(labelScale);
  });

  controls.update();
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
  requestAnimationFrame(animate);
}

animate();

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  labelRenderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
});
