import * as THREE from 'three';
import './style.css';
import { createTraveller, createWorld, terrainHeight } from './world.js';
import { loadCharacter } from './characters.js';

const canvasHost = document.querySelector('#game-canvas');
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: false,
  powerPreference: 'low-power'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
canvasHost.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x10162f);
scene.fog = new THREE.FogExp2(0x18233d, 0.0062);

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 900);
camera.position.set(0, 9, 43);

const world = createWorld(scene);
let player = createTraveller(0x71959a, 0x26334a, 0xe7c58c);
player.position.set(0, terrainHeight(0, 27) + 0.1, 27);
scene.add(player);

let companion = createTraveller(0xb58c9e, 0x382f48, 0xd6d4a4);
companion.scale.setScalar(0.9);
companion.position.set(3.1, terrainHeight(3.1, 26) + 0.1, 26);
scene.add(companion);

const ui = {
  welcome: document.querySelector('#welcome-screen'),
  start: document.querySelector('#start-button'),
  hud: document.querySelector('#game-hud'),
  quest: document.querySelector('#quest-text'),
  count: document.querySelector('#quest-count'),
  location: document.querySelector('#location-label'),
  toast: document.querySelector('#toast'),
  prompt: document.querySelector('#interaction-prompt'),
  controls: document.querySelector('#desktop-controls'),
  ending: document.querySelector('#ending-screen'),
  replay: document.querySelector('#play-again-button'),
  jump: document.querySelector('#jump-button'),
  interact: document.querySelector('#interact-button'),
  joystick: document.querySelector('#joystick'),
  knob: document.querySelector('#joystick-knob')
};

const keys = new Set();
const clock = new THREE.Clock();
const moveVector = new THREE.Vector3();
const cameraTarget = new THREE.Vector3();
const cameraOffset = new THREE.Vector3();
const worldVelocity = new THREE.Vector3();
const companionVelocity = new THREE.Vector3();
const previousCompanionPosition = new THREE.Vector3();
let playerRig = null;
let companionRig = null;
let started = false;
let ended = false;
let collectedCount = 0;
let cameraYaw = 0;
let cameraPitch = 0.22;
let dragging = false;
let lastPointerX = 0;
let lastPointerY = 0;
let jumpVelocity = 0;
let jumpHeight = 0;
let toastTimer = 0;
let joystickPointer = null;
let joystickX = 0;
let joystickY = 0;
let interactNear = false;

function showToast(message) {
  ui.toast.textContent = message;
  ui.toast.classList.add('is-visible');
  toastTimer = 2.5;
}

async function loadTravellerModels() {
  try {
    const [mainCharacter, companionCharacter] = await Promise.all([
      loadCharacter('/models/sky-cotl-sky-kid.glb', { style: 'mina', targetHeight: 2.25 }),
      loadCharacter('/models/skykid-unity.glb', { style: 'companion', targetHeight: 2.05 })
    ]);

    mainCharacter.root.position.copy(player.position);
    mainCharacter.root.rotation.copy(player.rotation);
    companionCharacter.root.position.copy(companion.position);
    companionCharacter.root.rotation.copy(companion.rotation);
    previousCompanionPosition.copy(companion.position);

    scene.remove(player);
    scene.remove(companion);
    player = mainCharacter.root;
    companion = companionCharacter.root;
    playerRig = mainCharacter;
    companionRig = companionCharacter;
    scene.add(player);
    scene.add(companion);

    showToast('Both little travellers are ready ✦');
  } catch (error) {
    console.error('Could not load the custom GLB travellers. Check public/models/.', error);
    showToast('Add the two GLB files to public/models to use the custom travellers.');
  }
}

function setHudVisible(visible) {
  for (const element of [ui.hud, ui.location, ui.controls]) {
    element.classList.toggle('is-visible', visible);
  }
}

function updateProgress() {
  ui.count.textContent = collectedCount + ' / ' + world.collectibles.length;
  if (collectedCount === world.collectibles.length) {
    ui.quest.textContent = 'The lighthouse is waiting for you';
    showToast('All five little lights are with you ✦');
  } else {
    ui.quest.textContent = 'Find the five scattered lights';
  }
}

loadTravellerModels();

function startGame() {
  if (started) return;
  started = true;
  ui.welcome.classList.add('is-hidden');
  setHudVisible(true);
  showToast('The island is yours to explore.');
}

function resetGame() {
  ended = false;
  collectedCount = 0;
  jumpHeight = 0;
  jumpVelocity = 0;
  player.position.set(0, terrainHeight(0, 27) + 0.1, 27);
  companion.position.set(3.1, terrainHeight(3.1, 26) + 0.1, 26);
  for (const item of world.collectibles) {
    item.collected = false;
    item.group.visible = true;
  }
  ui.ending.classList.add('is-hidden');
  updateProgress();
  showToast('A fresh little adventure.');
}

function finishGame() {
  ended = true;
  ui.ending.classList.remove('is-hidden');
}

function interact() {
  if (!started || ended) return;
  const distance = player.position.distanceTo(world.lighthouse.position);
  if (collectedCount === world.collectibles.length && distance < 7.5) {
    finishGame();
  } else if (distance < 7.5) {
    showToast('The lighthouse needs all five little lights.');
  }
}

function setJump() {
  if (jumpHeight <= 0.02 && started && !ended) jumpVelocity = 8.2;
}

ui.start.addEventListener('click', startGame);
ui.replay.addEventListener('click', resetGame);
ui.jump.addEventListener('pointerdown', (event) => { event.preventDefault(); setJump(); });
ui.interact.addEventListener('pointerdown', (event) => { event.preventDefault(); interact(); });

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  keys.add(key);
  if (key === ' ' && !event.repeat) setJump();
  if (key === 'e' && !event.repeat) interact();
  if (key === 'enter' && !started) startGame();
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());

renderer.domElement.addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'mouse' && event.button === 0) {
    dragging = true;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    renderer.domElement.setPointerCapture(event.pointerId);
  }
});
renderer.domElement.addEventListener('pointermove', (event) => {
  if (!dragging || !started) return;
  const dx = event.clientX - lastPointerX;
  const dy = event.clientY - lastPointerY;
  lastPointerX = event.clientX;
  lastPointerY = event.clientY;
  cameraYaw -= dx * 0.004;
  cameraPitch = THREE.MathUtils.clamp(cameraPitch + dy * 0.002, -0.05, 0.55);
});
renderer.domElement.addEventListener('pointerup', () => { dragging = false; });
renderer.domElement.addEventListener('pointercancel', () => { dragging = false; });

function updateJoystick(event) {
  const rect = ui.joystick.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const limit = rect.width * 0.32;
  const dx = event.clientX - centerX;
  const dy = event.clientY - centerY;
  const length = Math.max(1, Math.hypot(dx, dy));
  joystickX = THREE.MathUtils.clamp(dx / limit, -1, 1);
  joystickY = THREE.MathUtils.clamp(dy / limit, -1, 1);
  const knobX = dx / length * Math.min(length, limit);
  const knobY = dy / length * Math.min(length, limit);
  ui.knob.style.transform = 'translate(' + knobX + 'px, ' + knobY + 'px)';
}
ui.joystick.addEventListener('pointerdown', (event) => {
  joystickPointer = event.pointerId;
  ui.joystick.setPointerCapture(event.pointerId);
  updateJoystick(event);
});
ui.joystick.addEventListener('pointermove', (event) => {
  if (event.pointerId === joystickPointer) updateJoystick(event);
});
function releaseJoystick(event) {
  if (event.pointerId !== joystickPointer) return;
  joystickPointer = null;
  joystickX = 0;
  joystickY = 0;
  ui.knob.style.transform = 'translate(0, 0)';
}
ui.joystick.addEventListener('pointerup', releaseJoystick);
ui.joystick.addEventListener('pointercancel', releaseJoystick);

function getInput() {
  const x = (keys.has('d') || keys.has('arrowright') ? 1 : 0)
    - (keys.has('a') || keys.has('arrowleft') ? 1 : 0) + joystickX;
  const z = (keys.has('s') || keys.has('arrowdown') ? 1 : 0)
    - (keys.has('w') || keys.has('arrowup') ? 1 : 0) + joystickY;
  return { x, z, running: keys.has('shift') };
}

function updatePlayer(delta, time) {
  if (!started || ended) return false;
  const input = getInput();
  moveVector.set(input.x, 0, input.z);
  const moving = moveVector.lengthSq() > 0.02;
  if (moving) {
    moveVector.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), cameraYaw);
    const speed = input.running ? 9.2 : 5.7;
    worldVelocity.copy(moveVector).multiplyScalar(speed);
    const nextX = player.position.x + moveVector.x * speed * delta;
    const nextZ = player.position.z + moveVector.z * speed * delta;
    if (Math.hypot(nextX, nextZ) < 38.2) {
      player.position.x = nextX;
      player.position.z = nextZ;
    }
    player.rotation.y = Math.atan2(-moveVector.x, -moveVector.z);
  } else {
    worldVelocity.set(0, 0, 0);
  }

  jumpVelocity -= 19 * delta;
  jumpHeight = Math.max(0, jumpHeight + jumpVelocity * delta);
  if (jumpHeight === 0) jumpVelocity = 0;
  player.position.y = terrainHeight(player.position.x, player.position.z) + 0.1 + jumpHeight;
  if (playerRig) playerRig.update(delta, time, moving, worldVelocity, terrainHeight);
  else if (player.userData.animate) player.userData.animate(time, moving);

  const companionTarget = new THREE.Vector3(player.position.x + 2.4, 0, player.position.z + 1.5);
  previousCompanionPosition.copy(companion.position);
  companion.position.x = THREE.MathUtils.damp(companion.position.x, companionTarget.x, 1.7, delta);
  companion.position.z = THREE.MathUtils.damp(companion.position.z, companionTarget.z, 1.7, delta);
  companion.position.y = terrainHeight(companion.position.x, companion.position.z) + 0.1;
  companionVelocity.subVectors(companion.position, previousCompanionPosition);
  companionVelocity.y = 0;
  companionVelocity.divideScalar(Math.max(delta, 0.001));
  const companionMoving = companionVelocity.lengthSq() > 0.12;
  if (companionMoving) {
    companion.rotation.y = Math.atan2(-companionVelocity.x, -companionVelocity.z);
  }
  if (companionRig) companionRig.update(delta, time + 1, companionMoving, companionVelocity, terrainHeight);
  else if (companion.userData.animate) companion.userData.animate(time + 1, companionMoving, true);

  for (const item of world.collectibles) {
    if (item.collected) continue;
    item.group.rotation.y += delta * 0.65;
    item.group.position.y = item.baseY + Math.sin(time * 1.8 + item.baseY) * 0.22;
    item.core.rotation.x += delta * 0.35;
    item.ring.rotation.z += delta * 0.55;
    if (player.position.distanceTo(item.group.position) < 2.35) {
      item.collected = true;
      item.group.visible = false;
      collectedCount += 1;
      updateProgress();
      if (collectedCount < world.collectibles.length) showToast('A little light found its way home ✦');
    }
  }

  const lighthouseDistance = player.position.distanceTo(world.lighthouse.position);
  interactNear = lighthouseDistance < 7.5;
  ui.prompt.classList.toggle('is-visible', interactNear && started && !ended);
  if (interactNear) {
    ui.prompt.textContent = collectedCount === world.collectibles.length
      ? 'Press E to open the lighthouse'
      : 'The lighthouse is waiting for ' + (world.collectibles.length - collectedCount) + ' more lights';
  }

  const z = player.position.z;
  const x = player.position.x;
  let label = 'THE QUIET SHORE';
  if (z > 17) label = 'THE OLD DOCK';
  else if (x < -7 && z > -2 && z < 18) label = 'THE LITTLE VILLAGE';
  else if (x > 5 && z > -4 && z < 17) label = 'THE FLOWER MEADOW';
  else if (z < -17) label = 'THE LIGHTHOUSE PATH';
  ui.location.textContent = label;

  cameraOffset.set(Math.sin(cameraYaw) * 12, 5.8 + cameraPitch * 8, Math.cos(cameraYaw) * 12);
  cameraTarget.set(player.position.x, player.position.y + 1.0, player.position.z);
  const desiredCamera = cameraTarget.clone().add(cameraOffset);
  camera.position.lerp(desiredCamera, 1 - Math.exp(-5 * delta));
  camera.lookAt(cameraTarget.x, cameraTarget.y + 1.0, cameraTarget.z);

  return moving;
}

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.045);
  const time = clock.elapsedTime;

  if (world.waterMaterial.userData.shader) {
    world.waterMaterial.userData.shader.uniforms.uTime.value = time;
  }
  world.lighthouse.beam.rotation.y += delta * 0.22;
  world.lighthouse.lamp.intensity = 15 + Math.sin(time * 2.2) * 2.5;
  updatePlayer(delta, time);

  if (toastTimer > 0) {
    toastTimer -= delta;
    if (toastTimer <= 0) ui.toast.classList.remove('is-visible');
  }
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
});

camera.lookAt(0, 2, 27);
animate();
