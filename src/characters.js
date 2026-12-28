import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const UP = new THREE.Vector3(0, 1, 0);
const FORWARD = new THREE.Vector3(0, 0, 1);
const capeChainNames = [
  [
    'Middle_Cape_01_JNT_068',
    'Middle_Cape_02_JNT_069',
    'Middle_Cape_03_JNT_01',
    'Middle_Cape_04_JNT_070',
    'Middle_Cape_05_JNT_END_071'
  ],
  [
    'R_Cape_Front_01_JNT_072',
    'R_Cape_Front_02_JNT_074',
    'R_Cape_Front_03_JNT_073',
    'R_Cape_Front_04_JNT_075',
    'R_Cape_Front_05_JNT_END_076'
  ],
  [
    'L_Cape_Front_01_JNT_082',
    'L_Cape_Front_02_JNT_083',
    'L_Cape_Front_03_JNT_084',
    'L_Cape_Front_04_JNT_085',
    'L_Cape_Front_05_JNT_END_086'
  ],
  [
    'R_Cape_Side_01_JNT_077',
    'R_Cape_Side_02_JNT_078',
    'R_Cape_Side_03_JNT_079',
    'R_Cape_Side_04_JNT_080',
    'R_Cape_Side_05_JNT_END_081'
  ],
  [
    'L_Cape_Side_01_JNT_087',
    'L_Cape_Side_02_JNT_088',
    'L_Cape_Side_03_JNT_089',
    'L_Cape_Side_04_JNT_090',
    'L_Cape_Side_05_JNT_END_091'
  ]
];

const palette = {
  mina: {
    body: 0xd2e3df,
    skin: 0xf4d4bd,
    mask: 0x718b9b,
    hair: 0x293b54,
    cape: 0x5b91a4,
    trim: 0xe6c88f,
    gem: 0xffd88e
  },
  companion: {
    body: 0xd9c8b2,
    skin: 0xe9bd9d,
    mask: 0x536174,
    hair: 0x354056,
    cape1: 0x6d9b9e,
    cape2: 0x8d779f,
    trim: 0xe6c88f,
    rose: 0xd98fa8
  }
};

function colourise(model, style) {
  const colours = palette[style];
  model.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
    object.frustumCulled = true;

    const apply = (source) => {
      const material = source.clone();
      const meshName = object.name.toLowerCase();
      const materialName = (source.name || '').toLowerCase();
      const label = meshName + ' ' + materialName;

      if (style === 'mina') {
        if (label.includes('cape')) {
          material.map = null;
          material.color.setHex(colours.cape);
          material.roughness = 0.88;
          material.metalness = 0.02;
        } else if (label.includes('hair')) {
          material.map = null;
          material.color.setHex(colours.hair);
          material.roughness = 0.92;
        } else if (label.includes('hairtie') || label.includes('hair_tie')) {
          material.map = null;
          material.color.setHex(colours.trim);
          material.metalness = 0.12;
        } else if (label.includes('gem')) {
          material.map = null;
          material.color.setHex(colours.gem);
          material.emissive = new THREE.Color(0x6e421a);
          material.emissiveIntensity = 0.42;
          material.metalness = 0.18;
        } else if (label.includes('head_')) {
          material.color.setHex(colours.skin);
          material.roughness = 0.82;
        } else if (label.includes('body_')) {
          material.color.setHex(colours.body);
          material.roughness = 0.9;
        } else if (label.includes('mask_')) {
          material.color.setHex(colours.mask);
          material.roughness = 0.86;
        }
      } else {
        if (label.includes('cape1')) {
          material.color.setHex(colours.cape1);
          material.roughness = 0.9;
        } else if (label.includes('cape2')) {
          material.color.setHex(colours.cape2);
          material.roughness = 0.9;
        } else if (materialName.includes('body')) {
          material.color.setHex(colours.body);
          material.roughness = 0.9;
        } else if (materialName.includes('head')) {
          material.color.setHex(colours.skin);
          material.roughness = 0.86;
        } else if (materialName.includes('mask')) {
          material.color.setHex(colours.mask);
        } else if (materialName.includes('hair')) {
          material.color.setHex(colours.hair);
          material.roughness = 0.94;
        } else if (materialName.includes('rose')) {
          material.color.setHex(colours.rose);
          material.roughness = 0.8;
        } else if (materialName.includes('neckpiece') || materialName.includes('chestpiece')) {
          material.color.setHex(colours.trim);
          material.metalness = 0.12;
        } else if (materialName.includes('belt')) {
          material.color.setHex(0x685b55);
          material.roughness = 0.92;
        } else if (materialName.includes('eyes')) {
          material.color.setHex(0x202638);
        }
      }
      material.needsUpdate = true;
      return material;
    };

    object.material = Array.isArray(object.material)
      ? object.material.map(apply)
      : apply(object.material);
  });
}

function getBoneAxis(bone) {
  const child = bone.children.find((item) => item.isBone);
  if (!child) return new THREE.Vector3(1, 0, 0);
  const direction = child.position.clone().normalize();
  const axis = direction.clone().cross(FORWARD);
  if (axis.lengthSq() < 0.001) axis.set(1, 0, 0);
  return axis.normalize();
}

function findBone(bones, patterns) {
  return bones.find((bone) => patterns.some((pattern) => pattern.test(bone.name))) || null;
}

function createGait(model) {
  const bones = [];
  model.traverse((object) => {
    if (object.isBone) bones.push(object);
  });

  const makeRecord = (bone) => bone ? {
    bone,
    rest: bone.quaternion.clone(),
    axis: getBoneAxis(bone)
  } : null;

  const leftLeg = makeRecord(findBone(bones, [/^left leg/i, /^l_leg_/i]));
  const rightLeg = makeRecord(findBone(bones, [/^right leg/i, /^r_leg_/i]));
  const leftKnee = makeRecord(findBone(bones, [/^left knee/i, /^l_knee_/i]));
  const rightKnee = makeRecord(findBone(bones, [/^right knee/i, /^r_knee_/i]));
  const leftArm = makeRecord(findBone(bones, [/^left arm/i, /^l_arm_/i]));
  const rightArm = makeRecord(findBone(bones, [/^right arm/i, /^r_arm_/i]));
  const hips = makeRecord(findBone(bones, [/^hips/i, /^root_02$/i]));
  const chest = makeRecord(findBone(bones, [/^chest_35$/i, /^chest_02_jnt_04$/i]));
  const head = makeRecord(findBone(bones, [/^head_5$/i, /^head_jnt_06$/i]));

  const apply = (record, angle) => {
    if (!record) return;
    const swing = new THREE.Quaternion().setFromAxisAngle(record.axis, angle);
    record.bone.quaternion.copy(record.rest).multiply(swing);
  };

  const applySmall = (record, axis, angle) => {
    if (!record) return;
    const swing = new THREE.Quaternion().setFromAxisAngle(axis, angle);
    record.bone.quaternion.copy(record.rest).multiply(swing);
  };

  return (time, moving, intensity = 1) => {
    const phase = time * (moving ? 9.2 : 1.7);
    const amount = moving ? intensity : 0.055;
    const stride = Math.sin(phase) * 0.52 * amount;
    const counterStride = -stride;

    apply(leftLeg, stride);
    apply(rightLeg, counterStride);
    apply(leftKnee, Math.max(0, -stride) * 0.78);
    apply(rightKnee, Math.max(0, stride) * 0.78);
    apply(leftArm, -stride * 0.48);
    apply(rightArm, stride * 0.48);
    applySmall(hips, new THREE.Vector3(0, 0, 1), Math.sin(phase) * 0.025 * amount);
    applySmall(chest, new THREE.Vector3(1, 0, 0), Math.sin(phase * 0.5) * 0.018);
    applySmall(head, new THREE.Vector3(0, 0, 1), Math.sin(time * 1.2) * 0.018);
  };
}

class CapeCloth {
  constructor(model, characterRoot) {
    this.model = model;
    this.characterRoot = characterRoot;
    this.chains = [];
    this.accumulator = 0;
    this.gravity = new THREE.Vector3(0, -3.8, 0);
    this.wind = new THREE.Vector3();
    this.bodyCenter = new THREE.Vector3();
    this.bodyNormal = new THREE.Vector3();
    this.parentQuaternion = new THREE.Quaternion();
    this.restWorldQuaternion = new THREE.Quaternion();
    this.inverseParentQuaternion = new THREE.Quaternion();
    this.alignQuaternion = new THREE.Quaternion();
    this.direction = new THREE.Vector3();
    this.temp = new THREE.Vector3();

    model.updateMatrixWorld(true);
    const byName = new Map();
    model.traverse((object) => {
      if (object.isBone) byName.set(object.name, object);
    });

    for (const names of capeChainNames) {
      const bones = names.map((name) => byName.get(name));
      if (bones.some((bone) => !bone)) continue;

      const points = bones.map((bone) => bone.getWorldPosition(new THREE.Vector3()));
      const lengths = [];
      const segments = [];
      for (let i = 0; i < bones.length - 1; i += 1) {
        const child = bones[i + 1];
        const restDirection = child.position.clone().normalize();
        lengths.push(points[i].distanceTo(points[i + 1]));
        segments.push({
          bone: bones[i],
          child,
          restQuaternion: bones[i].quaternion.clone(),
          restDirection
        });
      }

      this.chains.push({
        bones,
        points,
        previous: points.map((point) => point.clone()),
        lengths,
        segments
      });
    }
  }

  step(dt, time, velocity, groundHeight) {
    const windX = Math.sin(time * 0.73) * 0.7;
    const windZ = Math.cos(time * 0.51) * 0.42;
    this.wind.set(
      windX - velocity.x * 0.34,
      0.16 + Math.sin(time * 1.1) * 0.12,
      windZ - velocity.z * 0.34
    );

    this.model.updateMatrixWorld(true);
    this.bodyCenter.copy(this.characterRoot.position);
    this.bodyCenter.y += 1.12;
    this.characterRoot.localToWorld(this.bodyCenter.set(0, 1.12, 0));

    for (const chain of this.chains) {
      const anchor = chain.bones[0].getWorldPosition(this.temp);
      chain.points[0].copy(anchor);
      chain.previous[0].copy(anchor);

      for (let i = 1; i < chain.points.length; i += 1) {
        const point = chain.points[i];
        const previous = chain.previous[i];
        const vx = (point.x - previous.x) * 0.986;
        const vy = (point.y - previous.y) * 0.986;
        const vz = (point.z - previous.z) * 0.986;
        chain.previous[i].copy(point);
        point.x += vx + (this.gravity.x + this.wind.x * 1.2) * dt * dt;
        point.y += vy + (this.gravity.y + this.wind.y * 0.5) * dt * dt;
        point.z += vz + (this.gravity.z + this.wind.z * 1.2) * dt * dt;
      }

      for (let iteration = 0; iteration < 6; iteration += 1) {
        chain.points[0].copy(anchor);
        for (let i = 0; i < chain.lengths.length; i += 1) {
          const a = chain.points[i];
          const b = chain.points[i + 1];
          this.direction.subVectors(b, a);
          const distance = this.direction.length() || 0.0001;
          const correction = (distance - chain.lengths[i]) / distance;
          if (i === 0) {
            b.addScaledVector(this.direction, -correction);
          } else {
            a.addScaledVector(this.direction, correction * 0.5);
            b.addScaledVector(this.direction, -correction * 0.5);
          }
        }

        for (let i = 1; i < chain.points.length; i += 1) {
          const point = chain.points[i];
          this.bodyNormal.subVectors(point, this.bodyCenter);
          const distance = this.bodyNormal.length();
          const bodyRadius = i < 2 ? 0.32 : 0.24;
          if (distance < bodyRadius && distance > 0.0001) {
            point.copy(this.bodyCenter).addScaledVector(this.bodyNormal, bodyRadius / distance);
          }
          if (groundHeight) {
            const floor = groundHeight(point.x, point.z) + 0.12;
            if (point.y < floor) point.y = floor;
          }
        }
      }

      for (let i = 0; i < chain.segments.length; i += 1) {
        const segment = chain.segments[i];
        const bone = segment.bone;
        bone.parent.getWorldQuaternion(this.parentQuaternion);
        this.restWorldQuaternion.copy(this.parentQuaternion).multiply(segment.restQuaternion);
        this.direction.copy(segment.restDirection).applyQuaternion(this.restWorldQuaternion).normalize();
        const targetDirection = this.temp.subVectors(chain.points[i + 1], chain.points[i]).normalize();
        this.alignQuaternion.setFromUnitVectors(this.direction, targetDirection);
        const desiredWorld = this.alignQuaternion.multiply(this.restWorldQuaternion);
        this.inverseParentQuaternion.copy(this.parentQuaternion).invert();
        bone.quaternion.copy(this.inverseParentQuaternion.multiply(desiredWorld));
        this.model.updateMatrixWorld(true);
      }
    }
  }

  update(delta, time, velocity, groundHeight) {
    this.accumulator += Math.min(delta, 0.05);
    const fixedStep = 1 / 60;
    let steps = 0;
    while (this.accumulator >= fixedStep && steps < 3) {
      this.step(fixedStep, time, velocity, groundHeight);
      this.accumulator -= fixedStep;
      steps += 1;
    }
  }
}

export async function loadCharacter(url, options = {}) {
  const targetHeight = options.targetHeight ?? 2.25;
  const style = options.style ?? 'mina';
  const gltf = await loader.loadAsync(url);
  const root = new THREE.Group();
  const model = gltf.scene;

  model.rotation.y = Math.PI;
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(model);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const safeHeight = Math.max(size.y, 0.001);
  const scale = targetHeight / safeHeight;
  model.scale.setScalar(scale);
  model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);

  colourise(model, style);
  root.add(model);
  root.updateMatrixWorld(true);

  const gait = createGait(model);
  const cloth = style === 'mina' ? new CapeCloth(model, root) : null;
  const velocity = new THREE.Vector3();

  return {
    root,
    model,
    cloth,
    update(delta, time, moving, worldVelocity, groundHeight) {
      velocity.copy(worldVelocity || new THREE.Vector3());
      gait(time, moving, Math.min(1.5, velocity.length() / 5.7));
      model.updateMatrixWorld(true);
      if (cloth) cloth.update(delta, time, velocity, groundHeight);
    }
  };
}
