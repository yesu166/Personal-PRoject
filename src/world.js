import * as THREE from 'three';

const clamp = THREE.MathUtils.clamp;

export function terrainHeight(x, z) {
  const distance = Math.hypot(x, z);
  let edge = clamp((40 - distance) / 7, 0, 1);
  edge = edge * edge * (3 - 2 * edge);
  const hills = Math.sin(x * 0.105 + 0.8) * Math.cos(z * 0.09) * 0.55
    + Math.sin((x + z) * 0.075) * 0.38;
  const ridge = Math.exp(-(((x + 15) ** 2) / 190 + ((z + 10) ** 2) / 160)) * 2.2;
  const lighthouseRise = Math.exp(-(((x - 5) ** 2) / 100 + ((z + 27) ** 2) / 80)) * 1.0;
  return -1.55 + edge * (2.5 + hills + ridge + lighthouseRise);
}

function seededRandom(seed = 1) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function addSky(scene) {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(520, 32, 20),
    new THREE.MeshBasicMaterial({ color: 0x10162f, side: THREE.BackSide })
  );
  scene.add(sky);

  const random = seededRandom(27);
  const points = [];
  for (let i = 0; i < 1600; i += 1) {
    const y = random() * 2 - 1;
    const angle = random() * Math.PI * 2;
    const radius = Math.sqrt(1 - y * y);
    const distance = 420;
    points.push(
      Math.cos(angle) * radius * distance,
      y * distance,
      Math.sin(angle) * radius * distance
    );
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const stars = new THREE.Points(
    starGeometry,
    new THREE.PointsMaterial({ color: 0xd8e4ff, size: 1.15, sizeAttenuation: false, transparent: true, opacity: 0.82 })
  );
  scene.add(stars);

  const nebula = new THREE.Group();
  nebula.position.set(-120, 110, -280);
  const cloudMaterial = new THREE.MeshBasicMaterial({ color: 0x5b58a8, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false });
  for (let i = 0; i < 6; i += 1) {
    const cloud = new THREE.Mesh(new THREE.CircleGeometry(25 + i * 7, 48), cloudMaterial);
    cloud.position.set((i - 2.5) * 17, Math.sin(i) * 12, -i * 1.4);
    cloud.scale.set(1.9, 0.75 + i * 0.05, 1);
    nebula.add(cloud);
  }
  scene.add(nebula);

  const blackHole = new THREE.Group();
  blackHole.position.set(18, 93, -255);
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(43, 32, 24),
    new THREE.MeshBasicMaterial({ color: 0x8e70d8, transparent: true, opacity: 0.07, side: THREE.BackSide, depthWrite: false })
  );
  halo.scale.set(1.4, 0.62, 0.4);
  blackHole.add(halo);
  const hole = new THREE.Mesh(
    new THREE.SphereGeometry(19, 40, 32),
    new THREE.MeshBasicMaterial({ color: 0x02030a })
  );
  blackHole.add(hole);

  const disk = new THREE.Mesh(
    new THREE.TorusGeometry(30, 4.3, 14, 128),
    new THREE.MeshBasicMaterial({ color: 0xf0b56d, transparent: true, opacity: 0.9 })
  );
  disk.rotation.x = 1.23;
  disk.scale.set(1.35, 0.72, 1);
  blackHole.add(disk);

  const thinDisk = new THREE.Mesh(
    new THREE.TorusGeometry(36, 0.75, 8, 128),
    new THREE.MeshBasicMaterial({ color: 0x8ed7f3, transparent: true, opacity: 0.65 })
  );
  thinDisk.rotation.x = 1.23;
  thinDisk.scale.set(1.35, 0.72, 1);
  blackHole.add(thinDisk);
  scene.add(blackHole);
  return { stars, disk, thinDisk };
}

function createWater(scene) {
  const geometry = new THREE.PlaneGeometry(1200, 1200, 100, 100);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshPhysicalMaterial({
    color: 0x163e5d,
    roughness: 0.24,
    metalness: 0.23,
    clearcoat: 0.65,
    clearcoatRoughness: 0.24
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      '#include <common>\nuniform float uTime;'
    );
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.y += sin(position.x * 0.12 + uTime) * 0.09 + cos(position.z * 0.16 + uTime * 0.7) * 0.065;'
    );
    material.userData.shader = shader;
  };
  const water = new THREE.Mesh(geometry, material);
  water.position.y = -1.35;
  water.receiveShadow = true;
  scene.add(water);
  return material;
}

function createTerrain(scene) {
  const geometry = new THREE.PlaneGeometry(84, 84, 128, 128);
  const position = geometry.attributes.position;
  const colors = [];
  const grass = new THREE.Color(0x496f65);
  const lightGrass = new THREE.Color(0x78947a);
  const sand = new THREE.Color(0xc6a982);
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const z = -position.getY(i);
    const y = terrainHeight(x, z);
    position.setZ(i, y);
    const distance = Math.hypot(x, z);
    const beach = clamp((distance - 28) / 9, 0, 1);
    const slope = clamp((y + 1.3) / 4.5, 0, 1);
    const color = grass.clone().lerp(lightGrass, slope * 0.55);
    color.lerp(sand, beach * 0.8);
    const variation = 0.96 + 0.07 * Math.sin(x * 0.55 + z * 0.24);
    colors.push(color.r * variation, color.g * variation, color.b * variation);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.rotateX(-Math.PI / 2);
  const terrain = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 })
  );
  terrain.receiveShadow = true;
  scene.add(terrain);

  const shore = new THREE.Mesh(
    new THREE.TorusGeometry(38.7, 0.55, 8, 160),
    new THREE.MeshStandardMaterial({ color: 0xcab38d, roughness: 1 })
  );
  shore.rotation.x = Math.PI / 2;
  shore.position.y = -1.32;
  scene.add(shore);
}

function createPath(scene) {
  const points = [
    [0, 0, 31], [-4, 0, 23], [-12, 0, 16], [-15, 0, 7],
    [-10, 0, -1], [-1, 0, -7], [9, 0, -13], [12, 0, -22], [6, 0, -29]
  ].map(([x, , z]) => new THREE.Vector3(x, terrainHeight(x, z) + 0.09, z));
  const curve = new THREE.CatmullRomCurve3(points);
  const path = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 100, 1.05, 7, false),
    new THREE.MeshStandardMaterial({ color: 0xb9a17f, roughness: 1 })
  );
  path.receiveShadow = true;
  scene.add(path);
}

function createHouse(scene, x, z, wallColor, roofColor, scale = 1) {
  const baseY = terrainHeight(x, z);
  const house = new THREE.Group();
  house.position.set(x, baseY, z);
  house.scale.setScalar(scale);
  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 3.2, 3.8),
    new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.9 })
  );
  walls.position.y = 1.6;
  walls.castShadow = true;
  walls.receiveShadow = true;
  house.add(walls);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(3.25, 2.1, 4),
    new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.9 })
  );
  roof.position.y = 4.15;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  house.add(roof);

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 1.8, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x493a43, roughness: 0.85 })
  );
  door.position.set(0.55, 0.9, 1.96);
  house.add(door);
  const windowMaterial = new THREE.MeshBasicMaterial({ color: 0xffdca0 });
  for (const wx of [-1.25, 1.25]) {
    const window = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.65), windowMaterial);
    window.position.set(wx, 2.0, 1.97);
    house.add(window);
  }
  scene.add(house);
  return house;
}

function createLighthouse(scene) {
  const x = 5;
  const z = -28;
  const y = terrainHeight(x, z);
  const tower = new THREE.Group();
  tower.position.set(x, y, z);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(2.15, 2.75, 10.5, 12),
    new THREE.MeshStandardMaterial({ color: 0xe8dfca, roughness: 0.82 })
  );
  base.position.y = 5.25;
  base.castShadow = true;
  base.receiveShadow = true;
  tower.add(base);

  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(2.22, 2.5, 1.5, 12),
    new THREE.MeshStandardMaterial({ color: 0xb96b60, roughness: 0.82 })
  );
  stripe.position.y = 3.1;
  tower.add(stripe);

  const balcony = new THREE.Mesh(
    new THREE.CylinderGeometry(2.9, 2.9, 0.32, 16),
    new THREE.MeshStandardMaterial({ color: 0x453e50, roughness: 0.7 })
  );
  balcony.position.y = 10.25;
  tower.add(balcony);

  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 1.5, 2.2, 12),
    new THREE.MeshBasicMaterial({ color: 0xffe7a4, transparent: true, opacity: 0.78 })
  );
  glass.position.y = 11.45;
  tower.add(glass);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(2.0, 1.7, 12),
    new THREE.MeshStandardMaterial({ color: 0x36465a, roughness: 0.8 })
  );
  roof.position.y = 13.4;
  tower.add(roof);

  const lamp = new THREE.PointLight(0xffd78e, 18, 48, 2);
  lamp.position.y = 11.5;
  tower.add(lamp);

  const beam = new THREE.Group();
  beam.position.y = 11.6;
  const beamMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 55, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffe6b1, transparent: true, opacity: 0.055, side: THREE.DoubleSide, depthWrite: false })
  );
  beamMesh.rotation.z = Math.PI / 2;
  beamMesh.position.x = 27;
  beam.add(beamMesh);
  tower.add(beam);

  scene.add(tower);
  return { position: new THREE.Vector3(x, y, z), beam, lamp, tower };
}

function createDock(scene) {
  const dock = new THREE.Group();
  dock.position.set(0, -1.05, 37.5);
  const wood = new THREE.MeshStandardMaterial({ color: 0x80644f, roughness: 0.9 });
  const plankGeo = new THREE.BoxGeometry(7, 0.32, 1.1);
  for (let i = 0; i < 8; i += 1) {
    const plank = new THREE.Mesh(plankGeo, wood);
    plank.position.set(0, 0, i * 1.15);
    plank.castShadow = true;
    dock.add(plank);
  }
  const postGeo = new THREE.CylinderGeometry(0.22, 0.26, 2.0, 7);
  for (const x of [-3.2, 3.2]) {
    for (const z of [0.2, 4.2, 8.2]) {
      const post = new THREE.Mesh(postGeo, wood);
      post.position.set(x, -0.7, z);
      dock.add(post);
    }
  }
  scene.add(dock);
}

function createTree(scene, x, z, scale, color) {
  const y = terrainHeight(x, z);
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.scale.setScalar(scale);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.23, 2.2, 6),
    new THREE.MeshStandardMaterial({ color: 0x6e5947, roughness: 1 })
  );
  trunk.position.y = 1.0;
  trunk.castShadow = true;
  group.add(trunk);
  const foliage = new THREE.Mesh(
    new THREE.ConeGeometry(1.45, 3.5, 7),
    new THREE.MeshStandardMaterial({ color, roughness: 0.96 })
  );
  foliage.position.y = 3.1;
  foliage.castShadow = true;
  group.add(foliage);
  const top = new THREE.Mesh(
    new THREE.ConeGeometry(1.08, 2.8, 7),
    new THREE.MeshStandardMaterial({ color: 0x638779, roughness: 0.96 })
  );
  top.position.y = 4.5;
  top.castShadow = true;
  group.add(top);
  scene.add(group);
}

function createFlowers(scene) {
  const random = seededRandom(81);
  const geometry = new THREE.SphereGeometry(0.14, 6, 5);
  const material = new THREE.MeshStandardMaterial({ color: 0xf1d69b, emissive: 0x4e3213, emissiveIntensity: 0.15 });
  const flowers = new THREE.InstancedMesh(geometry, material, 120);
  const matrix = new THREE.Object3D();
  for (let i = 0; i < 120; i += 1) {
    const x = 7 + (random() - 0.5) * 17;
    const z = 2 + (random() - 0.5) * 18;
    matrix.position.set(x, terrainHeight(x, z) + 0.45 + random() * 0.2, z);
    matrix.scale.setScalar(0.65 + random() * 0.75);
    matrix.rotation.set(random(), random() * Math.PI, random());
    matrix.updateMatrix();
    flowers.setMatrixAt(i, matrix.matrix);
    const tint = new THREE.Color().setHSL(0.08 + random() * 0.12, 0.45 + random() * 0.4, 0.66 + random() * 0.2);
    flowers.setColorAt(i, tint);
  }
  flowers.instanceMatrix.needsUpdate = true;
  if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
  scene.add(flowers);
}

function createCollectible(scene, x, z, index) {
  const group = new THREE.Group();
  group.position.set(x, terrainHeight(x, z) + 1.7, z);
  const glow = new THREE.PointLight(0xffd995, 2.6, 8, 2);
  group.add(glow);
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.62, 1),
    new THREE.MeshBasicMaterial({ color: index % 2 ? 0xa9e5ed : 0xffd58e })
  );
  group.add(core);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.9, 0.045, 6, 36),
    new THREE.MeshBasicMaterial({ color: 0xffe4aa, transparent: true, opacity: 0.88 })
  );
  ring.rotation.x = 1.0;
  group.add(ring);
  const particle = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  particle.position.set(0.9, 0.9, 0);
  group.add(particle);
  scene.add(group);
  return { group, core, ring, collected: false, baseY: group.position.y };
}

export function createTraveller(coat = 0x6f8b91, hair = 0x273347, scarf = 0xe5c58d) {
  const root = new THREE.Group();
  const coatMaterial = new THREE.MeshStandardMaterial({ color: coat, roughness: 0.8 });
  const skinMaterial = new THREE.MeshStandardMaterial({ color: 0xe7bd9c, roughness: 0.85 });
  const hairMaterial = new THREE.MeshStandardMaterial({ color: hair, roughness: 0.92 });
  const scarfMaterial = new THREE.MeshStandardMaterial({ color: scarf, roughness: 0.78 });
  const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x323648, roughness: 0.9 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.61, 12, 10), coatMaterial);
  body.scale.set(0.76, 1.12, 0.62);
  body.position.y = 1.42;
  body.castShadow = true;
  root.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 12), skinMaterial);
  head.position.y = 2.35;
  head.castShadow = true;
  root.add(head);

  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.49, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMaterial);
  hairCap.position.set(0, 2.48, -0.035);
  root.add(hairCap);
  const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), hairMaterial);
  fringe.scale.set(1.3, 0.55, 0.75);
  fringe.position.set(-0.18, 2.43, 0.34);
  root.add(fringe);

  const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0x25293b });
  for (const x of [-0.16, 0.16]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), eyeMaterial);
    eye.position.set(x, 2.34, 0.445);
    root.add(eye);
  }

  const cape = new THREE.Mesh(
    new THREE.ConeGeometry(0.72, 1.55, 6, 1, true),
    new THREE.MeshStandardMaterial({ color: coat, roughness: 0.9, side: THREE.DoubleSide })
  );
  cape.position.set(0, 1.35, -0.45);
  cape.rotation.x = -0.08;
  root.add(cape);

  const scarfMesh = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.1, 6, 16), scarfMaterial);
  scarfMesh.position.set(0, 2.0, 0.02);
  scarfMesh.rotation.x = Math.PI / 2;
  root.add(scarfMesh);

  const legs = [];
  const arms = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.45, 3, 6), darkMaterial);
    leg.position.set(side * 0.22, 0.48, 0);
    leg.castShadow = true;
    root.add(leg);
    legs.push(leg);

    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.43, 3, 6), coatMaterial);
    arm.position.set(side * 0.52, 1.5, 0.02);
    arm.rotation.z = side * -0.28;
    root.add(arm);
    arms.push(arm);
  }

  const pendant = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.13, 0),
    new THREE.MeshBasicMaterial({ color: 0xffe7ad })
  );
  pendant.position.set(0, 1.88, 0.43);
  root.add(pendant);

  root.userData.animate = (time, moving, companion = false) => {
    const stride = moving ? Math.sin(time * 10) * 0.48 : 0;
    legs[0].rotation.x = stride;
    legs[1].rotation.x = -stride;
    arms[0].rotation.x = -stride * 0.55;
    arms[1].rotation.x = stride * 0.55;
    body.position.y = 1.42 + Math.sin(time * (moving ? 20 : 2.5)) * (moving ? 0.045 : 0.025);
    cape.rotation.x = -0.08 + Math.sin(time * 2.2) * 0.07 + (moving ? -0.14 : 0);
    if (companion) arms[1].rotation.z = -0.85 + Math.sin(time * 2.7) * 0.18;
  };
  return root;
}

export function createWorld(scene) {
  addSky(scene);
  const waterMaterial = createWater(scene);
  createTerrain(scene);
  createPath(scene);
  createDock(scene);

  createHouse(scene, -13, 5, 0xc8b99d, 0x9d7065, 1.05);
  createHouse(scene, -20, 11, 0xb7c4b4, 0x526577, 0.82);
  createHouse(scene, -8, 14, 0xd7c8ad, 0x657f78, 0.78);

  const random = seededRandom(12);
  for (let i = 0; i < 22; i += 1) {
    const angle = random() * Math.PI * 2;
    const radius = 19 + random() * 11;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (Math.hypot(x + 13, z - 5) < 7 || Math.hypot(x - 5, z + 28) < 7) continue;
    const colors = [0x416e65, 0x587e6c, 0x718b71];
    createTree(scene, x, z, 0.72 + random() * 0.65, colors[Math.floor(random() * colors.length)]);
  }
  createFlowers(scene);
  const lighthouse = createLighthouse(scene);

  const collectiblePositions = [
    [-15, -2], [16, 5], [-23, -16], [15, -20], [-3, 27]
  ];
  const collectibles = collectiblePositions.map(([x, z], index) => createCollectible(scene, x, z, index));

  const ambient = new THREE.HemisphereLight(0x9fb4df, 0x465b57, 1.25);
  scene.add(ambient);
  const moon = new THREE.DirectionalLight(0xc4d6ff, 1.75);
  moon.position.set(-45, 70, 25);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  moon.shadow.camera.left = -55;
  moon.shadow.camera.right = 55;
  moon.shadow.camera.top = 55;
  moon.shadow.camera.bottom = -55;
  moon.shadow.bias = -0.0003;
  scene.add(moon);

  const warmFill = new THREE.PointLight(0xffbf82, 18, 48, 2);
  warmFill.position.set(-14, 8, 7);
  scene.add(warmFill);

  return { waterMaterial, collectibles, lighthouse, warmFill };
}
