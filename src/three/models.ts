import * as THREE from 'three';
import { CreatureType } from '../types/game';

export interface CreatureRig {
  root: THREE.Group;
  modelWrapper?: THREE.Group;
  innerMesh?: THREE.Object3D;
  tail?: THREE.Group;
  flukes?: THREE.Object3D;
  leftFin?: THREE.Object3D;
  rightFin?: THREE.Object3D;
  wings?: { left: THREE.Object3D; right: THREE.Object3D };
  nameSprite?: THREE.Sprite;
  creatureType: CreatureType;
  updateAnimation: (time: number, speedMultiplier: number) => void;
  setRotationYOffset?: (deg: number) => void;
  isCustomModel?: boolean;
}

// Helper to generate procedural canvas texture for countershading or markings
function createOrcaSkinTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Base deep glossy black
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 256);

  // White belly pattern (bottom half)
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(256, 210, 210, 42, 0, 0, Math.PI * 2);
  ctx.fill();

  // White eye patch marking
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(380, 85, 45, 18, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(132, 85, 45, 18, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Grey saddle patch
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.ellipse(256, 110, 60, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createNameplate(text: string, subtext: string = ''): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 140;
  const ctx = canvas.getContext('2d')!;

  // Unreal Engine Dark Slate Panel
  ctx.fillStyle = 'rgba(13, 16, 22, 0.92)';
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(16, 18, 480, 104, 10);
    ctx.fill();
  } else {
    ctx.fillRect(16, 18, 480, 104);
  }

  // Hairline graphite outer border
  ctx.strokeStyle = 'rgba(64, 78, 99, 0.95)';
  ctx.lineWidth = 3;
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(16, 18, 480, 104, 10);
    ctx.stroke();
  } else {
    ctx.strokeRect(16, 18, 480, 104);
  }

  // Crisp Unreal Blue top accent bar inside label
  ctx.fillStyle = '#0e86ff';
  ctx.fillRect(28, 22, 456, 4);

  // Actor Name
  ctx.font = '700 40px "Chakra Petch", system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#f1f5f9';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, subtext ? 56 : 72);

  // Actor Class / Role Subtext
  if (subtext) {
    ctx.font = '600 22px "JetBrains Mono", system-ui, -apple-system, monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(subtext, 256, 95);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const spriteMat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(3.2, 0.88, 1);
  return sprite;
}

export function createOrcaRig(
  nameText: string = 'Oreo 🌟',
  customSkinTexture?: THREE.Texture | null,
  rotationYDeg: number = 0
): CreatureRig {
  const root = new THREE.Group();
  const modelWrapper = new THREE.Group();
  root.add(modelWrapper);

  let currentRotYDeg = rotationYDeg;
  if (currentRotYDeg) {
    modelWrapper.rotation.y = (currentRotYDeg * Math.PI) / 180;
  }

  // Materials: Retain MeshStandardMaterial physical properties, pure white base with map, black emissive
  const blackSkinMat = new THREE.MeshStandardMaterial({
    color: customSkinTexture ? 0xffffff : 0x0c1222,
    map: customSkinTexture || null,
    roughness: 0.35,
    metalness: 0.05,
    side: THREE.FrontSide,
  });
  blackSkinMat.emissive.setHex(0x000000);

  if (customSkinTexture) {
    customSkinTexture.colorSpace = THREE.SRGBColorSpace;
    customSkinTexture.wrapS = THREE.RepeatWrapping;
    customSkinTexture.wrapT = THREE.RepeatWrapping;
    customSkinTexture.needsUpdate = true;
  }

  const whitePatchMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.3,
    metalness: 0.05,
    side: THREE.FrontSide,
  });
  whitePatchMat.emissive.setHex(0x000000);

  const darkFinMat = new THREE.MeshStandardMaterial({
    color: customSkinTexture ? 0xffffff : 0x090d18,
    map: customSkinTexture || null,
    roughness: 0.35,
    metalness: 0.05,
    side: THREE.FrontSide,
  });
  darkFinMat.emissive.setHex(0x000000);

  // 1. Torso
  const bodyGeo = new THREE.ConeGeometry(1.3, 4.4, 20, 4);
  bodyGeo.rotateX(Math.PI / 2);
  bodyGeo.scale(1.15, 0.95, 1.0);
  const bodyMesh = new THREE.Mesh(bodyGeo, blackSkinMat);
  bodyMesh.position.set(0, 0, 0.5);
  bodyMesh.frustumCulled = false;
  modelWrapper.add(bodyMesh);

  // Snout/Head dome
  const headGeo = new THREE.SphereGeometry(1.2, 18, 14);
  headGeo.scale(0.95, 0.8, 1.4);
  const headMesh = new THREE.Mesh(headGeo, blackSkinMat);
  headMesh.position.set(0, -0.05, 2.2);
  modelWrapper.add(headMesh);

  // White belly slab
  const bellyGeo = new THREE.SphereGeometry(1.1, 16, 12);
  bellyGeo.scale(0.85, 0.35, 1.8);
  const bellyMesh = new THREE.Mesh(bellyGeo, whitePatchMat);
  bellyMesh.position.set(0, -0.65, 1.1);
  modelWrapper.add(bellyMesh);

  // White eye markings (left & right)
  const patchGeo = new THREE.SphereGeometry(0.35, 12, 8);
  patchGeo.scale(0.2, 0.5, 1.2);
  const leftPatch = new THREE.Mesh(patchGeo, whitePatchMat);
  leftPatch.position.set(0.95, 0.25, 2.3);
  leftPatch.rotation.set(-0.2, 0.3, -0.15);
  modelWrapper.add(leftPatch);

  const rightPatch = new THREE.Mesh(patchGeo, whitePatchMat);
  rightPatch.position.set(-0.95, 0.25, 2.3);
  rightPatch.rotation.set(-0.2, -0.3, 0.15);
  modelWrapper.add(rightPatch);

  // Tall Dorsal fin
  const dorsalGeo = new THREE.ConeGeometry(0.3, 2.2, 8);
  dorsalGeo.scale(0.35, 1.0, 1.2);
  dorsalGeo.rotateX(-0.3);
  const dorsalMesh = new THREE.Mesh(dorsalGeo, darkFinMat);
  dorsalMesh.position.set(0, 1.7, 0.3);
  modelWrapper.add(dorsalMesh);

  // Pectoral flippers (Left & Right)
  const finGeo = new THREE.BoxGeometry(0.12, 0.35, 1.5);
  finGeo.scale(1.0, 0.2, 1.0);
  
  const leftFin = new THREE.Group();
  const leftFinMesh = new THREE.Mesh(finGeo, darkFinMat);
  leftFinMesh.position.set(0.7, 0, -0.2);
  leftFin.position.set(1.1, -0.3, 1.4);
  leftFin.rotation.set(0.1, 0.4, -0.4);
  leftFin.add(leftFinMesh);
  modelWrapper.add(leftFin);

  const rightFin = new THREE.Group();
  const rightFinMesh = new THREE.Mesh(finGeo, darkFinMat);
  rightFinMesh.position.set(-0.7, 0, -0.2);
  rightFin.position.set(-1.1, -0.3, 1.4);
  rightFin.rotation.set(0.1, -0.4, 0.4);
  rightFin.add(rightFinMesh);
  modelWrapper.add(rightFin);

  // Tail peduncle joint
  const tail = new THREE.Group();
  tail.position.set(0, 0, -1.8);

  const tailGeo = new THREE.ConeGeometry(0.85, 2.6, 16);
  tailGeo.rotateX(-Math.PI / 2);
  const tailMesh = new THREE.Mesh(tailGeo, blackSkinMat);
  tailMesh.position.set(0, 0, -1.3);
  tail.add(tailMesh);

  // Flukes (Tail fins)
  const flukeGeo = new THREE.BoxGeometry(2.4, 0.12, 0.7);
  flukeGeo.scale(1.0, 1.0, 0.9);
  const flukes = new THREE.Mesh(flukeGeo, darkFinMat);
  flukes.position.set(0, 0, -2.6);
  flukes.rotation.x = 0.1;
  tail.add(flukes);

  modelWrapper.add(tail);

  // Nameplate Sprite
  const nameSprite = createNameplate(nameText, 'Companion Orca');
  nameSprite.position.set(0, 3.4, 0.5);
  root.add(nameSprite);

  root.traverse((c) => {
    c.frustumCulled = false;
  });

  return {
    root,
    modelWrapper,
    tail,
    flukes,
    leftFin,
    rightFin,
    nameSprite,
    creatureType: 'orca',
    setRotationYOffset: (deg: number) => {
      currentRotYDeg = deg;
      modelWrapper.rotation.y = (deg * Math.PI) / 180;
    },
    updateAnimation: (time: number, speedMultiplier: number) => {
      const freq = time * 4.5 * speedMultiplier;
      // Tail sway & pitch
      tail.rotation.y = Math.sin(freq) * 0.28;
      flukes.rotation.x = Math.sin(freq + 0.8) * 0.35;
      // Body undulating pitch & roll inside wrapper
      modelWrapper.rotation.y = ((currentRotYDeg || 0) * Math.PI) / 180;
      modelWrapper.rotation.z = Math.sin(freq * 0.5) * 0.08;
      // Flippers gentle balancing
      leftFin.rotation.z = -0.4 + Math.sin(freq) * 0.12;
      rightFin.rotation.z = 0.4 - Math.sin(freq) * 0.12;
    },
  };
}

export function createSharkRig(
  type: CreatureType = 'shark',
  name: string = 'Wild Shark',
  customSkinTexture?: THREE.Texture | null
): CreatureRig {
  const root = new THREE.Group();
  const modelWrapper = new THREE.Group();
  root.add(modelWrapper);

  const isHammerhead = type === 'hammerhead';
  const bodyColor = isHammerhead ? 0x475569 : 0x334155;
  const bellyColor = 0xe2e8f0;

  const skinMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.3,
    metalness: 0.15,
  });

  if (customSkinTexture) {
    skinMat.map = customSkinTexture;
    skinMat.color.setHex(0xffffff);
    customSkinTexture.colorSpace = THREE.SRGBColorSpace;
    skinMat.needsUpdate = true;
  }
  const bellyMat = new THREE.MeshStandardMaterial({
    color: bellyColor,
    roughness: 0.4,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x020617,
    roughness: 0.1,
  });

  // Torpedo Body
  const bodyGeo = new THREE.CylinderGeometry(0.85, 0.3, 3.8, 16);
  bodyGeo.rotateX(Math.PI / 2);
  const bodyMesh = new THREE.Mesh(bodyGeo, skinMat);
  bodyMesh.position.set(0, 0, 0);
  modelWrapper.add(bodyMesh);

  // Underside belly
  const bellyGeo = new THREE.BoxGeometry(1.2, 0.25, 3.6);
  const bellyMesh = new THREE.Mesh(bellyGeo, bellyMat);
  bellyMesh.position.set(0, -0.45, 0);
  modelWrapper.add(bellyMesh);

  // Snout
  if (isHammerhead) {
    // T-shaped Cephalofoil head
    const hammerGeo = new THREE.BoxGeometry(3.2, 0.4, 0.8);
    const hammerMesh = new THREE.Mesh(hammerGeo, skinMat);
    hammerMesh.position.set(0, 0, 2.1);
    modelWrapper.add(hammerMesh);

    // Eyes on edges
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), eyeMat);
    leftEye.position.set(1.58, 0, 2.1);
    modelWrapper.add(leftEye);
    const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), eyeMat);
    rightEye.position.set(-1.58, 0, 2.1);
    modelWrapper.add(rightEye);
  } else {
    // Sharp conical snout
    const snoutGeo = new THREE.ConeGeometry(0.85, 1.8, 16);
    snoutGeo.rotateX(Math.PI / 2);
    const snoutMesh = new THREE.Mesh(snoutGeo, skinMat);
    snoutMesh.position.set(0, 0, 2.6);
    modelWrapper.add(snoutMesh);

    // Eyes
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), eyeMat);
    leftEye.position.set(0.65, 0.15, 2.2);
    modelWrapper.add(leftEye);
    const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), eyeMat);
    rightEye.position.set(-0.65, 0.15, 2.2);
    modelWrapper.add(rightEye);
  }

  // Sharp Dorsal Fin
  const dorsalGeo = new THREE.ConeGeometry(0.22, 1.8, 8);
  dorsalGeo.scale(0.3, 1.0, 1.3);
  dorsalGeo.rotateX(-0.4);
  const dorsalMesh = new THREE.Mesh(dorsalGeo, skinMat);
  dorsalMesh.position.set(0, 1.3, 0.2);
  modelWrapper.add(dorsalMesh);

  // Pectoral Fins
  const pecGeo = new THREE.BoxGeometry(1.6, 0.08, 0.7);
  pecGeo.rotateY(0.3);
  const leftFin = new THREE.Mesh(pecGeo, skinMat);
  leftFin.position.set(1.2, -0.3, 0.8);
  leftFin.rotation.set(0.1, 0, -0.3);
  modelWrapper.add(leftFin);

  const rightFin = new THREE.Mesh(pecGeo, skinMat);
  rightFin.position.set(-1.2, -0.3, 0.8);
  rightFin.rotation.set(0.1, 0, 0.3);
  modelWrapper.add(rightFin);

  // Tail & Caudal fin
  const tail = new THREE.Group();
  tail.position.set(0, 0, -1.9);

  const tailGeo = new THREE.ConeGeometry(0.45, 2.0, 12);
  tailGeo.rotateX(-Math.PI / 2);
  const tailMesh = new THREE.Mesh(tailGeo, skinMat);
  tailMesh.position.set(0, 0, -1.0);
  tail.add(tailMesh);

  // Heterocercal caudal fin (shark tail is vertical, taller top)
  const caudalTopGeo = new THREE.ConeGeometry(0.18, 1.6, 6);
  caudalTopGeo.scale(0.3, 1.0, 0.8);
  caudalTopGeo.rotateX(0.5);
  const caudalTop = new THREE.Mesh(caudalTopGeo, skinMat);
  caudalTop.position.set(0, 0.7, -2.2);
  tail.add(caudalTop);

  const caudalBottomGeo = new THREE.ConeGeometry(0.14, 1.0, 6);
  caudalBottomGeo.scale(0.3, 1.0, 0.7);
  caudalBottomGeo.rotateX(-0.6);
  const caudalBottom = new THREE.Mesh(caudalBottomGeo, skinMat);
  caudalBottom.position.set(0, -0.4, -2.1);
  tail.add(caudalBottom);

  modelWrapper.add(tail);

  const nameSprite = createNameplate(name, isHammerhead ? 'Titan Predator' : 'Apex Hunter');
  nameSprite.position.set(0, 2.6, 0.2);
  root.add(nameSprite);

  return {
    root,
    modelWrapper,
    tail,
    nameSprite,
    creatureType: type,
    updateAnimation: (time: number, speedMultiplier: number) => {
      const freq = time * 5.0 * speedMultiplier;
      tail.rotation.y = Math.sin(freq) * 0.45;
      modelWrapper.rotation.y = Math.sin(freq - 1.0) * 0.08;
    },
  };
}

export function createDolphinRig(
  name: string = 'Wild Dolphin',
  customSkinTexture?: THREE.Texture | null
): CreatureRig {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.2,
    metalness: 0.1,
  });

  if (customSkinTexture) {
    skinMat.map = customSkinTexture;
    skinMat.color.setHex(0xffffff);
    customSkinTexture.colorSpace = THREE.SRGBColorSpace;
    skinMat.needsUpdate = true;
  }
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.3,
  });

  // Body
  const bodyGeo = new THREE.SphereGeometry(1.0, 16, 12);
  bodyGeo.scale(0.7, 0.65, 2.2);
  const bodyMesh = new THREE.Mesh(bodyGeo, skinMat);
  root.add(bodyMesh);

  // Belly
  const bellyGeo = new THREE.SphereGeometry(0.85, 14, 10);
  bellyGeo.scale(0.6, 0.3, 1.8);
  const bellyMesh = new THREE.Mesh(bellyGeo, bellyMat);
  bellyMesh.position.set(0, -0.4, 0);
  root.add(bellyMesh);

  // Beak / Rostrum
  const beakGeo = new THREE.ConeGeometry(0.35, 1.0, 12);
  beakGeo.rotateX(Math.PI / 2);
  const beak = new THREE.Mesh(beakGeo, skinMat);
  beak.position.set(0, -0.1, 2.5);
  root.add(beak);

  // Curved Dorsal Fin
  const dorsalGeo = new THREE.ConeGeometry(0.2, 1.1, 8);
  dorsalGeo.scale(0.3, 1.0, 1.2);
  dorsalGeo.rotateX(-0.5);
  const dorsal = new THREE.Mesh(dorsalGeo, skinMat);
  dorsal.position.set(0, 0.9, -0.1);
  root.add(dorsal);

  // Flippers
  const finGeo = new THREE.BoxGeometry(0.9, 0.08, 0.45);
  const leftFin = new THREE.Mesh(finGeo, skinMat);
  leftFin.position.set(0.8, -0.2, 0.6);
  leftFin.rotation.set(0.1, 0.3, -0.3);
  root.add(leftFin);

  const rightFin = new THREE.Mesh(finGeo, skinMat);
  rightFin.position.set(-0.8, -0.2, 0.6);
  rightFin.rotation.set(0.1, -0.3, 0.3);
  root.add(rightFin);

  // Tail
  const tail = new THREE.Group();
  tail.position.set(0, 0, -1.8);

  const tailGeo = new THREE.ConeGeometry(0.4, 1.8, 12);
  tailGeo.rotateX(-Math.PI / 2);
  const tailMesh = new THREE.Mesh(tailGeo, skinMat);
  tailMesh.position.set(0, 0, -0.9);
  tail.add(tailMesh);

  // Flukes
  const flukesGeo = new THREE.BoxGeometry(1.8, 0.08, 0.5);
  const flukes = new THREE.Mesh(flukesGeo, skinMat);
  flukes.position.set(0, 0, -1.8);
  tail.add(flukes);

  root.add(tail);

  const nameSprite = createNameplate(name, 'Playful Ocean Friend');
  nameSprite.position.set(0, 2.2, 0.2);
  root.add(nameSprite);

  return {
    root,
    tail,
    flukes,
    nameSprite,
    creatureType: 'dolphin',
    updateAnimation: (time: number, speedMultiplier: number) => {
      const freq = time * 6.0 * speedMultiplier;
      tail.rotation.x = Math.sin(freq) * 0.35;
      bodyMesh.position.y = Math.sin(freq * 0.5) * 0.15;
    },
  };
}

export function createMantaRig(
  name: string = 'Wild Manta Ray',
  customSkinTexture?: THREE.Texture | null
): CreatureRig {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.25,
    metalness: 0.1,
  });

  if (customSkinTexture) {
    skinMat.map = customSkinTexture;
    skinMat.color.setHex(0xffffff);
    customSkinTexture.colorSpace = THREE.SRGBColorSpace;
    skinMat.needsUpdate = true;
  }
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.3,
  });

  // Central Disc
  const bodyGeo = new THREE.CylinderGeometry(1.2, 1.2, 0.35, 16);
  bodyGeo.scale(1.2, 1.0, 1.6);
  const bodyMesh = new THREE.Mesh(bodyGeo, skinMat);
  root.add(bodyMesh);

  // White Belly
  const bellyMesh = new THREE.Mesh(bodyGeo, bellyMat);
  bellyMesh.position.set(0, -0.05, 0);
  bellyMesh.scale.set(1.15, 0.8, 1.55);
  root.add(bellyMesh);

  // Cephalic fins (horns)
  const hornGeo = new THREE.ConeGeometry(0.2, 0.8, 8);
  hornGeo.rotateX(Math.PI / 2);
  const leftHorn = new THREE.Mesh(hornGeo, skinMat);
  leftHorn.position.set(0.6, 0.05, 2.0);
  root.add(leftHorn);

  const rightHorn = new THREE.Mesh(hornGeo, skinMat);
  rightHorn.position.set(-0.6, 0.05, 2.0);
  root.add(rightHorn);

  // Large Pectoral Wings
  const wingGeo = new THREE.BoxGeometry(2.5, 0.1, 2.0);
  
  const leftWing = new THREE.Group();
  const leftWingMesh = new THREE.Mesh(wingGeo, skinMat);
  leftWingMesh.position.set(1.25, 0, 0);
  leftWing.position.set(1.1, 0, 0);
  leftWing.add(leftWingMesh);
  root.add(leftWing);

  const rightWing = new THREE.Group();
  const rightWingMesh = new THREE.Mesh(wingGeo, skinMat);
  rightWingMesh.position.set(-1.25, 0, 0);
  rightWing.position.set(-1.1, 0, 0);
  rightWing.add(rightWingMesh);
  root.add(rightWing);

  // Whip-like tail
  const tailGeo = new THREE.CylinderGeometry(0.04, 0.02, 3.5, 6);
  tailGeo.rotateX(Math.PI / 2);
  const tailMesh = new THREE.Mesh(tailGeo, skinMat);
  tailMesh.position.set(0, 0.05, -3.0);
  root.add(tailMesh);

  const nameSprite = createNameplate(name, 'Gentle Cove Glider');
  nameSprite.position.set(0, 2.0, 0);
  root.add(nameSprite);

  return {
    root,
    wings: { left: leftWing, right: rightWing },
    nameSprite,
    creatureType: 'manta',
    updateAnimation: (time: number, speedMultiplier: number) => {
      const freq = time * 3.5 * speedMultiplier;
      const wingFlap = Math.sin(freq) * 0.35;
      leftWing.rotation.z = wingFlap;
      rightWing.rotation.z = -wingFlap;
      bodyMesh.position.y = Math.sin(freq * 0.5) * 0.2;
    },
  };
}

export function createFishMesh(customSkinTexture?: THREE.Texture | null): THREE.Group {
  const group = new THREE.Group();
  const bodyGeo = new THREE.SphereGeometry(0.35, 14, 10);
  bodyGeo.scale(0.38, 0.75, 1.5);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: customSkinTexture ? 0xffffff : 0xf97316,
    map: customSkinTexture || null,
    roughness: 0.25,
    metalness: 0.1,
  });
  if (customSkinTexture) {
    customSkinTexture.colorSpace = THREE.SRGBColorSpace;
    bodyMat.needsUpdate = true;
  }
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  group.add(body);

  // Caudal tail
  const tailGeo = new THREE.ConeGeometry(0.2, 0.5, 6);
  tailGeo.scale(0.2, 1.0, 1.0);
  tailGeo.rotateX(-Math.PI / 2);
  const tailMat = new THREE.MeshStandardMaterial({
    color: customSkinTexture ? 0xffffff : 0xfdba74,
    map: customSkinTexture || null,
    roughness: 0.3,
    side: THREE.DoubleSide,
  });
  const tail = new THREE.Mesh(tailGeo, tailMat);
  tail.position.set(0, 0, -0.68);
  group.add(tail);

  // Dorsal fin
  const dorsalGeo = new THREE.ConeGeometry(0.12, 0.35, 4);
  dorsalGeo.scale(0.2, 1.0, 1.5);
  dorsalGeo.rotateZ(0.2);
  const finMat = new THREE.MeshStandardMaterial({
    color: customSkinTexture ? 0xffffff : 0xfb923c,
    map: customSkinTexture || null,
    roughness: 0.3,
    side: THREE.DoubleSide,
  });
  const dorsalFin = new THREE.Mesh(dorsalGeo, finMat);
  dorsalFin.position.set(0, 0.32, -0.05);
  group.add(dorsalFin);

  // Little eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), eyeMat);
  leftEye.position.set(0.14, 0.08, 0.36);
  group.add(leftEye);
  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), eyeMat);
  rightEye.position.set(-0.14, 0.08, 0.36);
  group.add(rightEye);

  group.scale.setScalar(1.45);
  group.userData = { isFish: true, targetType: 'fish' };
  group.traverse((c) => {
    c.userData = { isFish: true };
  });

  return group;
}

export function createKelpCluster(baseX: number, baseZ: number, height: number = 8): {
  group: THREE.Group;
  stalks: { mesh: THREE.Mesh; initialRotation: number }[];
} {
  const group = new THREE.Group();
  group.position.set(baseX, -6.0, baseZ);

  const kelpGreen = 0x15803d;
  const darkGreen = 0x166534;
  const stalkMat = new THREE.MeshStandardMaterial({
    color: kelpGreen,
    roughness: 0.6,
  });
  const frondMat = new THREE.MeshStandardMaterial({
    color: darkGreen,
    roughness: 0.5,
    side: THREE.DoubleSide,
  });

  const stalks: { mesh: THREE.Mesh; initialRotation: number }[] = [];

  // Generate 3-5 stalks per cluster
  const count = 3 + Math.floor(Math.random() * 3);
  for (let s = 0; s < count; s++) {
    const offsetX = (Math.random() - 0.5) * 1.2;
    const offsetZ = (Math.random() - 0.5) * 1.2;
    const stalkHeight = height * (0.8 + Math.random() * 0.4);

    const stalkGeo = new THREE.CylinderGeometry(0.08, 0.12, stalkHeight, 6);
    stalkGeo.translate(0, stalkHeight / 2, 0);
    const stalkMesh = new THREE.Mesh(stalkGeo, stalkMat);
    stalkMesh.position.set(offsetX, 0, offsetZ);

    // Add leafy fronds along the stalk
    const frondCount = 4 + Math.floor(Math.random() * 4);
    for (let f = 0; f < frondCount; f++) {
      const fHeight = (stalkHeight * (f + 1)) / (frondCount + 1.5);
      const frondGeo = new THREE.BoxGeometry(0.04, 0.4, 1.2);
      frondGeo.scale(1.0, 0.8, 1.4);
      const frond = new THREE.Mesh(frondGeo, frondMat);
      const angle = (f * Math.PI) / 2 + Math.random() * 0.4;
      frond.position.set(Math.cos(angle) * 0.3, fHeight, Math.sin(angle) * 0.3);
      frond.rotation.set(0.3, angle, 0.5);
      stalkMesh.add(frond);
    }

    group.add(stalkMesh);
    stalks.push({ mesh: stalkMesh, initialRotation: Math.random() * Math.PI * 2 });
  }

  return { group, stalks };
}

// Procedural Gem Node
export function createGemNode(type: 'topaz' | 'quartz' | 'ruby' | 'sapphire' | 'amethyst'): THREE.Group {
  const group = new THREE.Group();

  const colorMap = {
    topaz: 0xf59e0b, // amber/gold
    quartz: 0xf8fafc, // clear/white
    ruby: 0xef4444, // crimson
    sapphire: 0x3b82f6, // deep ocean blue
    amethyst: 0xa855f7, // purple
  };

  const col = colorMap[type] || 0x38bdf8;

  // Base stone outcrop
  const stoneGeo = new THREE.DodecahedronGeometry(0.9, 1);
  stoneGeo.scale(1.2, 0.6, 1.2);
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.9,
  });
  const stone = new THREE.Mesh(stoneGeo, stoneMat);
  stone.position.y = 0.3;
  group.add(stone);

  // Crystal cluster (3-5 faceted shards)
  const gemMat = new THREE.MeshStandardMaterial({
    color: col,
    emissive: col,
    emissiveIntensity: 0.45,
    roughness: 0.1,
    metalness: 0.3,
    transparent: true,
    opacity: 0.92,
  });

  const shardConfigs = [
    { x: 0, y: 0.8, z: 0, h: 1.4, r: 0.35, rotX: 0.1, rotZ: -0.1 },
    { x: 0.35, y: 0.6, z: 0.2, h: 1.0, r: 0.25, rotX: 0.3, rotZ: 0.2 },
    { x: -0.3, y: 0.55, z: -0.2, h: 0.9, r: 0.22, rotX: -0.2, rotZ: -0.3 },
    { x: 0.2, y: 0.5, z: -0.35, h: 0.8, r: 0.2, rotX: -0.3, rotZ: 0.15 },
  ];

  shardConfigs.forEach((c) => {
    const shardGeo = new THREE.ConeGeometry(c.r, c.h, 6);
    shardGeo.translate(0, c.h / 2, 0);
    const shard = new THREE.Mesh(shardGeo, gemMat);
    shard.position.set(c.x, 0.3, c.z);
    shard.rotation.set(c.rotX, 0, c.rotZ);
    group.add(shard);
  });

  group.userData = { isGem: true, gemType: type };
  return group;
}

// Procedural Shell House (for Whale housing snap-grid)
export function createShellHouseMesh(
  name: string = 'Shell Cottage',
  customSkinTexture?: THREE.Texture | null
): THREE.Group {
  const group = new THREE.Group();

  // Nautilus / Spiral shell dome
  const shellMat = new THREE.MeshStandardMaterial({
    color: customSkinTexture ? 0xffffff : 0xfde047, // warm golden pearlescent shell if no custom skin
    map: customSkinTexture || null,
    roughness: 0.4,
    metalness: 0.1,
  });
  if (customSkinTexture) {
    customSkinTexture.colorSpace = THREE.SRGBColorSpace;
    customSkinTexture.wrapS = THREE.RepeatWrapping;
    customSkinTexture.wrapT = THREE.RepeatWrapping;
    customSkinTexture.needsUpdate = true;
  }

  const shellBody = new THREE.Mesh(
    new THREE.TorusGeometry(1.6, 0.9, 12, 16, Math.PI * 1.6),
    shellMat
  );
  shellBody.rotation.x = Math.PI / 2;
  shellBody.rotation.z = 0.4;
  shellBody.position.set(0, 1.2, 0);
  group.add(shellBody);

  // Entrance door / portal
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.4,
    roughness: 0.3,
  });
  const door = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.2, 12), doorMat);
  door.rotation.x = Math.PI / 2;
  door.position.set(0, 0.7, 1.8);
  group.add(door);

  // Warm glowing coral lantern
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.8,
  });
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 8), lanternMat);
  lantern.position.set(0.8, 1.6, 1.6);
  group.add(lantern);

  const namePlate = createNameplate(name, 'Whale Residence');
  namePlate.position.set(0, 3.2, 0);
  namePlate.scale.set(3.2, 0.8, 1);
  group.add(namePlate);

  group.userData = { isHouse: true };
  return group;
}

// Procedural Memorial Shrine & Spirit Orb
export function createMemorialShrine(): THREE.Group {
  const group = new THREE.Group();

  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.8,
  });

  // Ancient stone ring
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.8, 0.6), pillarMat);
    pillar.position.set(Math.cos(angle) * 3.2, 1.9, Math.sin(angle) * 3.2);
    group.add(pillar);
  }

  // Floating ethereal spirit orb
  const spiritMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.9,
    transparent: true,
    opacity: 0.75,
  });
  const spirit = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 16), spiritMat);
  spirit.position.set(0, 2.5, 0);
  group.add(spirit);

  const plate = createNameplate('The Memorial 🕊️', 'Honoring Fallen Whales');
  plate.position.set(0, 4.4, 0);
  group.add(plate);

  group.userData = { isMemorial: true };
  return group;
}

// Procedural Vibrant Coral Reef Formations
export function createCoralReefMesh(
  name: string = 'Coral Reef',
  customSkinTexture?: THREE.Texture | null
): THREE.Group {
  const group = new THREE.Group();

  const coralMatPink = new THREE.MeshStandardMaterial({
    color: customSkinTexture ? 0xffffff : 0xf43f5e,
    map: customSkinTexture || null,
    roughness: 0.5,
    metalness: 0.1,
  });
  const coralMatOrange = new THREE.MeshStandardMaterial({
    color: customSkinTexture ? 0xffffff : 0xf97316,
    map: customSkinTexture || null,
    roughness: 0.5,
  });
  const coralMatCyan = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    roughness: 0.3,
    emissive: 0x0891b2,
    emissiveIntensity: 0.3,
  });
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.9,
  });

  // Base reef rock mound
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6, 1), rockMat);
  rock.scale.set(1.5, 0.6, 1.4);
  rock.position.set(0, 0.5, 0);
  group.add(rock);

  // Branching Staghorn Antlers (Pink & Orange)
  const branchConfigs = [
    { x: -0.6, z: -0.4, h: 2.2, r: 0.22, rotZ: 0.25, rotX: -0.2, mat: coralMatPink },
    { x: 0.5, z: 0.3, h: 2.6, r: 0.25, rotZ: -0.2, rotX: 0.15, mat: coralMatPink },
    { x: -0.2, z: 0.5, h: 1.8, r: 0.2, rotZ: 0.1, rotX: 0.3, mat: coralMatOrange },
    { x: 0.7, z: -0.5, h: 1.9, r: 0.2, rotZ: -0.3, rotX: -0.1, mat: coralMatOrange },
  ];

  branchConfigs.forEach((c) => {
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(c.r * 0.6, c.r, c.h, 7), c.mat);
    branch.position.set(c.x, c.h / 2 + 0.3, c.z);
    branch.rotation.set(c.rotX, 0, c.rotZ);
    group.add(branch);

    // Tip bulb
    const tip = new THREE.Mesh(new THREE.SphereGeometry(c.r * 0.9, 6, 6), c.mat);
    tip.position.set(c.x, c.h + 0.3, c.z);
    group.add(tip);
  });

  // Glowing Sea Anemones & Brain Coral dome
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), coralMatCyan);
  dome.position.set(-0.8, 0.6, 0.6);
  group.add(dome);

  // Add nameplate
  const namePlate = createNameplate(name, 'Seabed Coral Nursery');
  namePlate.position.set(0, 3.4, 0);
  namePlate.scale.set(3.2, 0.88, 1);
  group.add(namePlate);

  group.userData = { isCoral: true };
  return group;
}

// Procedural Sunken Pirate Shipwreck
export function createShipwreckMesh(
  name: string = 'Sunken Galleon',
  customSkinTexture?: THREE.Texture | null
): THREE.Group {
  const group = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({
    color: customSkinTexture ? 0xffffff : 0x78350f,
    map: customSkinTexture || null,
    roughness: 0.85,
    metalness: 0.05,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.4,
    metalness: 0.7,
  });

  // Broken Keel & Ribs (Half Hull)
  const hullLength = 7.0;
  const ribCount = 6;
  for (let i = 0; i < ribCount; i++) {
    const z = (i / (ribCount - 1) - 0.5) * hullLength;
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(1.8 - Math.abs(z) * 0.15, 0.22, 6, 12, Math.PI * 0.9),
      woodMat
    );
    arch.rotation.x = Math.PI / 2;
    arch.rotation.y = 0.35; // tilted sunken angle
    arch.position.set(0, 1.2, z);
    group.add(arch);
  }

  // Heavy Sunken Anchor
  const anchorShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.4, 8), ironMat);
  anchorShaft.position.set(2.4, 0.6, 1.5);
  anchorShaft.rotation.z = 0.6;
  group.add(anchorShaft);

  const anchorFluke = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.12, 6, 12, Math.PI), ironMat);
  anchorFluke.position.set(3.1, 0.3, 1.5);
  anchorFluke.rotation.x = Math.PI / 2;
  group.add(anchorFluke);

  // Mast Stump
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 3.6, 8), woodMat);
  mast.position.set(-0.6, 1.8, -1.0);
  mast.rotation.z = -0.4;
  mast.rotation.x = 0.2;
  group.add(mast);

  const namePlate = createNameplate(name, 'Historic Ocean Relic');
  namePlate.position.set(0, 4.2, 0);
  namePlate.scale.set(3.2, 0.88, 1);
  group.add(namePlate);

  group.userData = { isShipwreck: true };
  return group;
}

// -------------------------------------------------------------
// New Whale & Marine Animal Procedural Rig Creators
// -------------------------------------------------------------

// Humpback Whale Rig
export function createHumpbackRig(
  name: string = 'Humpback Whale',
  customSkinTexture?: THREE.Texture | null,
  rotYOffset: number = 0
): CreatureRig {
  const root = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({
    color: customSkinTexture ? 0xffffff : 0x1e293b,
    map: customSkinTexture || null,
    roughness: 0.35,
    metalness: 0.15,
  });
  if (customSkinTexture) {
    customSkinTexture.colorSpace = THREE.SRGBColorSpace;
    skinMat.needsUpdate = true;
  }

  // Broad rostrum & knobby body
  const bodyGeo = new THREE.SphereGeometry(1.4, 16, 14);
  bodyGeo.scale(0.9, 0.85, 2.5);
  const bodyMesh = new THREE.Mesh(bodyGeo, skinMat);
  root.add(bodyMesh);

  // Long knobby pectoral flippers
  const finGeo = new THREE.BoxGeometry(0.2, 1.8, 0.5);
  finGeo.translate(0, -0.8, 0);
  const leftFin = new THREE.Mesh(finGeo, skinMat);
  leftFin.position.set(1.1, -0.2, 0.5);
  leftFin.rotation.z = -0.6;
  root.add(leftFin);

  const rightFin = new THREE.Mesh(finGeo, skinMat);
  rightFin.position.set(-1.1, -0.2, 0.5);
  rightFin.rotation.z = 0.6;
  root.add(rightFin);

  // Tail & Flukes
  const tail = new THREE.Group();
  tail.position.set(0, 0, -2.4);
  const tailGeo = new THREE.ConeGeometry(0.7, 2.0, 10);
  tailGeo.rotateX(-Math.PI / 2);
  const tailMesh = new THREE.Mesh(tailGeo, skinMat);
  tail.add(tailMesh);

  const flukes = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.15, 0.7), skinMat);
  flukes.position.set(0, 0, -1.8);
  tail.add(flukes);
  root.add(tail);

  const nameSprite = createNameplate(name, 'Gentle Cove Titan');
  nameSprite.position.set(0, 3.2, 0);
  root.add(nameSprite);

  return {
    root,
    innerMesh: bodyMesh,
    modelWrapper: root,
    tail,
    leftFin,
    rightFin,
    flukes,
    nameSprite,
    creatureType: 'humpback',
    updateAnimation: (time: number, speedMultiplier: number) => {
      const f = time * 3.5 * speedMultiplier;
      tail.rotation.y = Math.sin(f) * 0.22;
      leftFin.rotation.x = Math.sin(f * 0.8) * 0.18;
      rightFin.rotation.x = Math.sin(f * 0.8) * 0.18;
    },
  };
}

// Beluga Whale Rig (White Arctic Melon Whale)
export function createBelugaRig(
  name: string = 'Beluga Whale',
  customSkinTexture?: THREE.Texture | null
): CreatureRig {
  const root = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({
    color: customSkinTexture ? 0xffffff : 0xf8fafc,
    map: customSkinTexture || null,
    roughness: 0.2,
    metalness: 0.05,
  });
  if (customSkinTexture) {
    customSkinTexture.colorSpace = THREE.SRGBColorSpace;
    skinMat.needsUpdate = true;
  }

  // Rounded body
  const bodyGeo = new THREE.SphereGeometry(1.0, 16, 12);
  bodyGeo.scale(0.8, 0.75, 2.0);
  const bodyMesh = new THREE.Mesh(bodyGeo, skinMat);
  root.add(bodyMesh);

  // Bulbous Melon Forehead
  const melonGeo = new THREE.SphereGeometry(0.65, 12, 10);
  const melon = new THREE.Mesh(melonGeo, skinMat);
  melon.position.set(0, 0.35, 1.4);
  root.add(melon);

  // Tail
  const tail = new THREE.Group();
  tail.position.set(0, 0, -1.9);
  const tailGeo = new THREE.ConeGeometry(0.5, 1.6, 8);
  tailGeo.rotateX(-Math.PI / 2);
  const tailMesh = new THREE.Mesh(tailGeo, skinMat);
  tail.add(tailMesh);

  const flukes = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.5), skinMat);
  flukes.position.set(0, 0, -1.4);
  tail.add(flukes);
  root.add(tail);

  const nameSprite = createNameplate(name, 'Arctic Canaries');
  nameSprite.position.set(0, 2.6, 0);
  root.add(nameSprite);

  return {
    root,
    innerMesh: bodyMesh,
    modelWrapper: root,
    tail,
    flukes,
    nameSprite,
    creatureType: 'beluga',
    updateAnimation: (time: number, speedMultiplier: number) => {
      const f = time * 4.2 * speedMultiplier;
      tail.rotation.y = Math.sin(f) * 0.25;
      root.rotation.z = Math.sin(f * 0.5) * 0.06;
    },
  };
}

// Blue Whale Rig (Abyssal Titan)
export function createBlueWhaleRig(
  name: string = 'Titan Blue Whale',
  customSkinTexture?: THREE.Texture | null
): CreatureRig {
  const root = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({
    color: customSkinTexture ? 0xffffff : 0x2563eb,
    map: customSkinTexture || null,
    roughness: 0.3,
    metalness: 0.15,
  });
  if (customSkinTexture) {
    customSkinTexture.colorSpace = THREE.SRGBColorSpace;
    skinMat.needsUpdate = true;
  }

  // Colossal streamlined body
  const bodyGeo = new THREE.SphereGeometry(1.6, 18, 14);
  bodyGeo.scale(0.85, 0.75, 3.4);
  const bodyMesh = new THREE.Mesh(bodyGeo, skinMat);
  root.add(bodyMesh);

  const tail = new THREE.Group();
  tail.position.set(0, 0, -3.2);
  const tailGeo = new THREE.ConeGeometry(0.8, 2.6, 10);
  tailGeo.rotateX(-Math.PI / 2);
  tail.add(new THREE.Mesh(tailGeo, skinMat));

  const flukes = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 0.9), skinMat);
  flukes.position.set(0, 0, -2.4);
  tail.add(flukes);
  root.add(tail);

  const nameSprite = createNameplate(name, 'Abyssal Colossus');
  nameSprite.position.set(0, 3.8, 0);
  root.add(nameSprite);

  return {
    root,
    innerMesh: bodyMesh,
    modelWrapper: root,
    tail,
    flukes,
    nameSprite,
    creatureType: 'blueWhale',
    updateAnimation: (time: number, speedMultiplier: number) => {
      const f = time * 2.8 * speedMultiplier;
      tail.rotation.y = Math.sin(f) * 0.18;
    },
  };
}

// Narwhal Rig (Unicorn Whale with spiraled tusk)
export function createNarwhalRig(
  name: string = 'Arctic Narwhal',
  customSkinTexture?: THREE.Texture | null
): CreatureRig {
  const root = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({
    color: customSkinTexture ? 0xffffff : 0x475569,
    map: customSkinTexture || null,
    roughness: 0.35,
    metalness: 0.1,
  });
  const hornMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfef08a,
    emissiveIntensity: 0.3,
    roughness: 0.15,
  });

  const bodyGeo = new THREE.SphereGeometry(1.0, 16, 12);
  bodyGeo.scale(0.75, 0.7, 2.2);
  const bodyMesh = new THREE.Mesh(bodyGeo, skinMat);
  root.add(bodyMesh);

  // Long spiral unicorn tusk
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 2.4, 8), hornMat);
  horn.rotation.x = Math.PI / 2;
  horn.position.set(0, 0.15, 3.2);
  root.add(horn);

  const tail = new THREE.Group();
  tail.position.set(0, 0, -2.1);
  const tailGeo = new THREE.ConeGeometry(0.5, 1.8, 8);
  tailGeo.rotateX(-Math.PI / 2);
  tail.add(new THREE.Mesh(tailGeo, skinMat));

  const flukes = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.55), skinMat);
  flukes.position.set(0, 0, -1.6);
  tail.add(flukes);
  root.add(tail);

  const nameSprite = createNameplate(name, 'Legendary Unicorn Whale');
  nameSprite.position.set(0, 2.8, 0);
  root.add(nameSprite);

  return {
    root,
    innerMesh: bodyMesh,
    modelWrapper: root,
    tail,
    flukes,
    nameSprite,
    creatureType: 'narwhal',
    updateAnimation: (time: number, speedMultiplier: number) => {
      const f = time * 4.0 * speedMultiplier;
      tail.rotation.y = Math.sin(f) * 0.24;
    },
  };
}

// Sea Turtle Rig (Graceful glider with shell & flippers)
export function createTurtleRig(
  name: string = 'Ancient Sea Turtle',
  customSkinTexture?: THREE.Texture | null
): CreatureRig {
  const root = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({
    color: customSkinTexture ? 0xffffff : 0x065f46,
    map: customSkinTexture || null,
    roughness: 0.5,
    metalness: 0.1,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    roughness: 0.4,
  });

  // Carapace Shell Dome
  const shellGeo = new THREE.SphereGeometry(1.1, 14, 10);
  shellGeo.scale(1.0, 0.45, 1.3);
  const shellMesh = new THREE.Mesh(shellGeo, shellMat);
  root.add(shellMesh);

  // Turtle Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), skinMat);
  head.position.set(0, 0.05, 1.45);
  root.add(head);

  // Big Front Swimming Flippers
  const flipperGeo = new THREE.BoxGeometry(1.2, 0.08, 0.45);
  flipperGeo.translate(0.5, 0, 0);
  const leftFlipper = new THREE.Mesh(flipperGeo, skinMat);
  leftFlipper.position.set(0.7, -0.1, 0.6);
  leftFlipper.rotation.y = 0.4;
  root.add(leftFlipper);

  const rightFlipper = new THREE.Mesh(flipperGeo, skinMat);
  rightFlipper.position.set(-0.7, -0.1, 0.6);
  rightFlipper.rotation.y = Math.PI - 0.4;
  root.add(rightFlipper);

  const nameSprite = createNameplate(name, 'Cove Glider');
  nameSprite.position.set(0, 2.2, 0);
  root.add(nameSprite);

  return {
    root,
    innerMesh: shellMesh,
    modelWrapper: root,
    nameSprite,
    creatureType: 'turtle',
    updateAnimation: (time: number, speedMultiplier: number) => {
      const f = time * 3.0 * speedMultiplier;
      leftFlipper.rotation.z = Math.sin(f) * 0.4;
      rightFlipper.rotation.z = -Math.sin(f) * 0.4;
    },
  };
}

export type ExplorerBattleCue = 'none' | 'summon' | 'command' | 'cheer';

export interface ExplorerDiverRig {
  root: THREE.Group;
  updatePose: (
    walkPhase: number,
    moveIntensity: number,
    isSprinting: boolean,
    isGrounded: boolean,
    velY: number,
    time: number,
    isSwimming?: boolean,
    battleCue?: ExplorerBattleCue
  ) => void;
}

// Articulated Third-Person Seabed Explorer Character (Feet rest at local y = 0, full swim + walk rig)
export function createExplorerDiverRig(
  customSkinTexture?: THREE.Texture | null,
  transform?: { scale?: number; offsetY?: number; rotationY?: number }
): ExplorerDiverRig {
  const root = new THREE.Group();
  root.userData = { isPlayerExplorer: true };

  const bodyGroup = new THREE.Group();
  const s = THREE.MathUtils.clamp(transform?.scale || 1.0, 0.2, 6.0);
  bodyGroup.scale.setScalar(s);
  bodyGroup.position.y = transform?.offsetY || 0;
  if (transform?.rotationY) {
    bodyGroup.rotation.y = (transform.rotationY * Math.PI) / 180;
  }
  root.add(bodyGroup);

  // Full-body swim pivot centered at waist (y = 0.92) so swimmer tilts horizontally in water
  const swimPivot = new THREE.Group();
  swimPivot.position.set(0, 0.92, 0);
  bodyGroup.add(swimPivot);

  const suitMat = new THREE.MeshStandardMaterial({
    color: customSkinTexture ? 0xffffff : 0x1e293b,
    map: customSkinTexture || null,
    roughness: 0.42,
    metalness: customSkinTexture ? 0.12 : 0.28,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x0e86ff,
    emissive: 0x063970,
    emissiveIntensity: 0.35,
    roughness: 0.3,
    metalness: 0.45,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x0c4a6e,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    roughness: 0.08,
    metalness: 0.85,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.4,
    metalness: 0.3,
  });

  // Upper body rig (relative to swimPivot y = 0.92 -> world hip y = 0.88)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, -0.04, 0);
  swimPivot.add(torsoPivot);

  // Pelvis / Belt
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.34), trimMat);
  pelvis.position.set(0, 0.08, 0);
  torsoPivot.add(pelvis);

  // Chest Torso
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.36), suitMat);
  chest.position.set(0, 0.42, 0);
  torsoPivot.add(chest);

  // Glowing chest light bar
  const chestCore = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.05), glowMat);
  chestCore.position.set(0, 0.48, 0.19);
  torsoPivot.add(chestCore);

  // Dive Oxygen Tank & Thruster Pack on back (-Z)
  const tankGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.5, 10);
  const leftTank = new THREE.Mesh(tankGeo, trimMat);
  leftTank.position.set(-0.13, 0.44, -0.24);
  torsoPivot.add(leftTank);

  const rightTank = new THREE.Mesh(tankGeo, trimMat);
  rightTank.position.set(0.13, 0.44, -0.24);
  torsoPivot.add(rightTank);

  const tankCap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.16), bootMat);
  tankCap.position.set(0, 0.72, -0.24);
  torsoPivot.add(tankCap);

  // Head & Diving Helmet
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.82, 0);
  torsoPivot.add(headGroup);

  const neckCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.1, 12), trimMat);
  neckCollar.position.set(0, -0.05, 0);
  headGroup.add(neckCollar);

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), suitMat);
  helmet.position.set(0, 0.16, 0);
  headGroup.add(helmet);

  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), visorMat);
  visor.scale.set(0.95, 0.75, 0.7);
  visor.position.set(0, 0.17, 0.13);
  headGroup.add(visor);

  const headlamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.08), glowMat);
  headlamp.position.set(0, 0.39, 0.16);
  headGroup.add(headlamp);

  // Articulated Arms (Shoulder -> Upper Arm -> Elbow -> Forearm + Glove)
  const createArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.42, 0.64, 0);
    const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.3, 0.18), suitMat);
    upperArm.position.set(0, -0.14, 0);
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.28, 0);
    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.16), suitMat);
    forearm.position.set(0, -0.13, 0);
    elbow.add(forearm);
    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.14, 0.2), trimMat);
    glove.position.set(0, -0.24, 0.02);
    elbow.add(glove);

    shoulder.add(elbow);
    torsoPivot.add(shoulder);
    return { shoulder, elbow };
  };
  const leftArm = createArm(-1);
  const rightArm = createArm(1);

  // Articulated Legs (Hip -> Thigh -> Knee -> Shin + Boot/Swim Fin; sole rests at local y = 0 when upright)
  const createLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.17, -0.04, 0); // 0.92 - 0.04 = 0.88 above floor
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.22), suitMat);
    thigh.position.set(0, -0.21, 0);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.32, 0.19), suitMat);
    shin.position.set(0, -0.16, 0);
    knee.add(shin);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.38), bootMat);
    boot.position.set(0, -0.38, 0.08);
    knee.add(boot);

    hip.add(knee);
    swimPivot.add(hip);
    return { hip, knee };
  };
  const leftLeg = createLeg(-1);
  const rightLeg = createLeg(1);

  // Tag all child meshes as explorer so click raycasts pass through cleanly
  root.traverse((obj) => {
    obj.userData.isPlayerExplorer = true;
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
    }
  });

  let swimBlend = 0;
  let swimPhase = 0;
  let prevTime = -1;

  return {
    root,
    updatePose: (
      walkPhase,
      moveIntensity,
      isSprinting,
      isGrounded,
      velY,
      time,
      isSwimming = false,
      battleCue: ExplorerBattleCue = 'none'
    ) => {
      const dt = prevTime < 0 ? 0.016 : THREE.MathUtils.clamp(time - prevTime, 0.0001, 0.05);
      prevTime = time;

      if (battleCue !== 'none') {
        swimBlend = THREE.MathUtils.lerp(swimBlend, 0, Math.min(1, dt * 10));
        swimPivot.rotation.x = THREE.MathUtils.lerp(swimPivot.rotation.x, 0, Math.min(1, dt * 10));
        swimPivot.rotation.z = THREE.MathUtils.lerp(swimPivot.rotation.z, 0, Math.min(1, dt * 10));
        headGroup.rotation.x = THREE.MathUtils.lerp(headGroup.rotation.x, -0.05, Math.min(1, dt * 10));

        const pulse = Math.sin(time * 5.2);
        const treadKick = Math.sin(time * 4.2);

        if (battleCue === 'summon') {
          // Dramatic heroic summon stance: right arm thrust forward pointing to summon whale
          swimPivot.position.y = 0.92 + Math.sin(time * 3.2) * 0.05;
          torsoPivot.rotation.x = THREE.MathUtils.lerp(torsoPivot.rotation.x, 0.16, 0.2);
          torsoPivot.position.y = -0.04;
          rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(rightArm.shoulder.rotation.x, -1.62 + pulse * 0.08, 0.28);
          rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(rightArm.shoulder.rotation.z, 0.12, 0.25);
          rightArm.elbow.rotation.x = THREE.MathUtils.lerp(rightArm.elbow.rotation.x, -0.1, 0.25);
          leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(leftArm.shoulder.rotation.x, 0.42, 0.25);
          leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(leftArm.shoulder.rotation.z, -0.38, 0.25);
          leftArm.elbow.rotation.x = THREE.MathUtils.lerp(leftArm.elbow.rotation.x, -0.55, 0.25);
          leftLeg.hip.rotation.x = THREE.MathUtils.lerp(leftLeg.hip.rotation.x, -0.22 + treadKick * 0.12, 0.2);
          rightLeg.hip.rotation.x = THREE.MathUtils.lerp(rightLeg.hip.rotation.x, 0.24 - treadKick * 0.12, 0.2);
          leftLeg.knee.rotation.x = THREE.MathUtils.lerp(leftLeg.knee.rotation.x, 0.32, 0.2);
          rightLeg.knee.rotation.x = THREE.MathUtils.lerp(rightLeg.knee.rotation.x, 0.22, 0.2);
        } else if (battleCue === 'cheer') {
          // Joyful victory celebration with both arms raised high
          swimPivot.position.y = 0.92 + Math.abs(Math.sin(time * 6.5)) * 0.2;
          torsoPivot.rotation.x = THREE.MathUtils.lerp(torsoPivot.rotation.x, -0.08, 0.2);
          torsoPivot.position.y = -0.04;
          leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(leftArm.shoulder.rotation.x, -2.35 + Math.sin(time * 9) * 0.2, 0.25);
          rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(rightArm.shoulder.rotation.x, -2.35 - Math.sin(time * 9) * 0.2, 0.25);
          leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(leftArm.shoulder.rotation.z, -0.42, 0.25);
          rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(rightArm.shoulder.rotation.z, 0.42, 0.25);
          leftArm.elbow.rotation.x = THREE.MathUtils.lerp(leftArm.elbow.rotation.x, -0.2, 0.25);
          rightArm.elbow.rotation.x = THREE.MathUtils.lerp(rightArm.elbow.rotation.x, -0.2, 0.25);
          leftLeg.hip.rotation.x = Math.sin(time * 6.5) * 0.18;
          rightLeg.hip.rotation.x = -Math.sin(time * 6.5) * 0.18;
          leftLeg.knee.rotation.x = 0.2;
          rightLeg.knee.rotation.x = 0.2;
        } else {
          // Battle command ready stance hovering underwater
          swimPivot.position.y = 0.92 + Math.sin(time * 2.5) * 0.06;
          torsoPivot.rotation.x = THREE.MathUtils.lerp(torsoPivot.rotation.x, 0.08, 0.2);
          torsoPivot.position.y = -0.04;
          leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(leftArm.shoulder.rotation.x, -0.35 + pulse * 0.05, 0.2);
          rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(rightArm.shoulder.rotation.x, -0.65 - pulse * 0.05, 0.2);
          leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(leftArm.shoulder.rotation.z, -0.22, 0.2);
          rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(rightArm.shoulder.rotation.z, 0.22, 0.2);
          leftArm.elbow.rotation.x = THREE.MathUtils.lerp(leftArm.elbow.rotation.x, -0.55, 0.2);
          rightArm.elbow.rotation.x = THREE.MathUtils.lerp(rightArm.elbow.rotation.x, -0.55, 0.2);
          leftLeg.hip.rotation.x = THREE.MathUtils.lerp(leftLeg.hip.rotation.x, treadKick * 0.18, 0.2);
          rightLeg.hip.rotation.x = THREE.MathUtils.lerp(rightLeg.hip.rotation.x, -treadKick * 0.18, 0.2);
          leftLeg.knee.rotation.x = THREE.MathUtils.lerp(leftLeg.knee.rotation.x, Math.max(0, -treadKick) * 0.28, 0.2);
          rightLeg.knee.rotation.x = THREE.MathUtils.lerp(rightLeg.knee.rotation.x, Math.max(0, treadKick) * 0.28, 0.2);
        }
        return;
      }

      const targetSwim = isSwimming ? 1 : 0;
      swimBlend = THREE.MathUtils.lerp(swimBlend, targetSwim, Math.min(1, dt * 7.5));

      if (isSwimming || swimBlend > 0.04) {
        const swimCadence = isSprinting ? 10.5 : moveIntensity > 0.05 ? 7.2 : 3.2;
        swimPhase += dt * swimCadence;
      }

      if (isSwimming) {
        // Streamlined Prone Underwater Swimming Rig Animation
        const divePitch = THREE.MathUtils.clamp(-velY * 0.048, -0.42, 0.42);
        const targetBodyPitch = (moveIntensity > 0.08 ? 1.28 : 0.85) + divePitch;
        swimPivot.rotation.x = THREE.MathUtils.lerp(swimPivot.rotation.x, targetBodyPitch * swimBlend, Math.min(1, dt * 8));
        swimPivot.rotation.z = THREE.MathUtils.lerp(
          swimPivot.rotation.z,
          Math.sin(swimPhase * 0.5) * (0.06 + moveIntensity * 0.1),
          Math.min(1, dt * 8)
        );
        swimPivot.position.y = 0.92 + Math.sin(time * 2.4) * 0.08;

        // Look forward through diving visor while body is horizontal
        headGroup.rotation.x = THREE.MathUtils.lerp(headGroup.rotation.x, -0.78 * swimBlend, Math.min(1, dt * 9));
        torsoPivot.rotation.x = THREE.MathUtils.lerp(torsoPivot.rotation.x, 0.08 * Math.sin(swimPhase * 0.5), 0.15);
        torsoPivot.position.y = -0.04;

        // Smooth Flutter Kick (Hips + delayed Knees)
        const kickAmp = moveIntensity > 0.05 ? (isSprinting ? 0.52 : 0.38) : 0.2;
        const leftKick = Math.sin(swimPhase);
        const rightKick = Math.sin(swimPhase + Math.PI);
        leftLeg.hip.rotation.x = THREE.MathUtils.lerp(leftLeg.hip.rotation.x, leftKick * kickAmp, 0.25);
        rightLeg.hip.rotation.x = THREE.MathUtils.lerp(rightLeg.hip.rotation.x, rightKick * kickAmp, 0.25);
        leftLeg.knee.rotation.x = THREE.MathUtils.lerp(leftLeg.knee.rotation.x, Math.max(0, Math.sin(swimPhase - 0.8)) * kickAmp * 0.95, 0.25);
        rightLeg.knee.rotation.x = THREE.MathUtils.lerp(rightLeg.knee.rotation.x, Math.max(0, Math.sin(swimPhase + Math.PI - 0.8)) * kickAmp * 0.95, 0.25);

        // Smooth Breaststroke / Freestyle Arm Strokes
        if (moveIntensity > 0.05) {
          const strokeL = swimPhase * 0.65;
          const strokeR = strokeL + Math.PI;
          leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(leftArm.shoulder.rotation.x, -1.35 + Math.cos(strokeL) * 0.65, 0.22);
          rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(rightArm.shoulder.rotation.x, -1.35 + Math.cos(strokeR) * 0.65, 0.22);
          leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(leftArm.shoulder.rotation.z, -0.35 - Math.sin(strokeL) * 0.28, 0.22);
          rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(rightArm.shoulder.rotation.z, 0.35 + Math.sin(strokeR) * 0.28, 0.22);
          leftArm.elbow.rotation.x = THREE.MathUtils.lerp(leftArm.elbow.rotation.x, -0.45 - Math.max(0, -Math.sin(strokeL)) * 0.5, 0.22);
          rightArm.elbow.rotation.x = THREE.MathUtils.lerp(rightArm.elbow.rotation.x, -0.45 - Math.max(0, -Math.sin(strokeR)) * 0.5, 0.22);
        } else {
          // Gentle underwater treading sweep
          const tread = Math.sin(time * 2.4);
          leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(leftArm.shoulder.rotation.x, -0.55 + tread * 0.25, 0.15);
          rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(rightArm.shoulder.rotation.x, -0.55 - tread * 0.25, 0.15);
          leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(leftArm.shoulder.rotation.z, -0.55 - Math.cos(time * 2.4) * 0.22, 0.15);
          rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(rightArm.shoulder.rotation.z, 0.55 + Math.cos(time * 2.4) * 0.22, 0.15);
          leftArm.elbow.rotation.x = THREE.MathUtils.lerp(leftArm.elbow.rotation.x, -0.45, 0.15);
          rightArm.elbow.rotation.x = THREE.MathUtils.lerp(rightArm.elbow.rotation.x, -0.45, 0.15);
        }
        return;
      }

      // Return smoothly back to upright Walk / Jump / Idle orientation
      swimPivot.rotation.x = THREE.MathUtils.lerp(swimPivot.rotation.x, 0, Math.min(1, dt * 10));
      swimPivot.rotation.z = THREE.MathUtils.lerp(swimPivot.rotation.z, 0, Math.min(1, dt * 10));
      swimPivot.position.y = THREE.MathUtils.lerp(swimPivot.position.y, 0.92, Math.min(1, dt * 10));
      headGroup.rotation.x = THREE.MathUtils.lerp(headGroup.rotation.x, 0, Math.min(1, dt * 10));

      if (!isGrounded) {
        // Airborne jump pose
        const jumpDir = THREE.MathUtils.clamp(velY * 0.08, -0.55, 0.55);
        leftLeg.hip.rotation.x = -0.35 + jumpDir * 0.4;
        rightLeg.hip.rotation.x = 0.45 - jumpDir * 0.4;
        leftLeg.knee.rotation.x = 0.25;
        rightLeg.knee.rotation.x = 0.35;
        leftArm.shoulder.rotation.x = -0.75;
        rightArm.shoulder.rotation.x = -0.65;
        leftArm.shoulder.rotation.z = -0.28;
        rightArm.shoulder.rotation.z = 0.28;
        leftArm.elbow.rotation.x = -0.3;
        rightArm.elbow.rotation.x = -0.3;
        torsoPivot.rotation.x = 0.14;
        torsoPivot.position.y = -0.04;
      } else if (moveIntensity > 0.05) {
        const legSwing = isSprinting ? 0.88 : 0.58;
        const armSwing = isSprinting ? 0.82 : 0.48;
        const stride = Math.sin(walkPhase);
        leftLeg.hip.rotation.x = stride * legSwing * moveIntensity;
        rightLeg.hip.rotation.x = -stride * legSwing * moveIntensity;
        leftLeg.knee.rotation.x = Math.max(0, -stride) * (isSprinting ? 0.55 : 0.32) * moveIntensity;
        rightLeg.knee.rotation.x = Math.max(0, stride) * (isSprinting ? 0.55 : 0.32) * moveIntensity;
        leftArm.shoulder.rotation.x = -stride * armSwing * moveIntensity;
        rightArm.shoulder.rotation.x = stride * armSwing * moveIntensity;
        leftArm.shoulder.rotation.z = -0.08;
        rightArm.shoulder.rotation.z = 0.08;
        leftArm.elbow.rotation.x = -0.25 - Math.max(0, stride) * 0.25;
        rightArm.elbow.rotation.x = -0.25 - Math.max(0, -stride) * 0.25;
        // Subtle forward lean and bounce while walking/running
        torsoPivot.rotation.x = THREE.MathUtils.lerp(
          torsoPivot.rotation.x,
          (isSprinting ? 0.22 : 0.09) * moveIntensity,
          0.2
        );
        torsoPivot.position.y = -0.04 + Math.abs(Math.cos(walkPhase)) * (isSprinting ? 0.08 : 0.04);
      } else {
        // Calm idle breathing stance
        const idle = Math.sin(time * 2.2);
        leftLeg.hip.rotation.x = THREE.MathUtils.lerp(leftLeg.hip.rotation.x, 0, 0.2);
        rightLeg.hip.rotation.x = THREE.MathUtils.lerp(rightLeg.hip.rotation.x, 0, 0.2);
        leftLeg.knee.rotation.x = THREE.MathUtils.lerp(leftLeg.knee.rotation.x, 0, 0.2);
        rightLeg.knee.rotation.x = THREE.MathUtils.lerp(rightLeg.knee.rotation.x, 0, 0.2);
        leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(leftArm.shoulder.rotation.x, idle * 0.04, 0.15);
        rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(rightArm.shoulder.rotation.x, -idle * 0.04, 0.15);
        leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(leftArm.shoulder.rotation.z, -0.06 - idle * 0.015, 0.15);
        rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(rightArm.shoulder.rotation.z, 0.06 + idle * 0.015, 0.15);
        leftArm.elbow.rotation.x = THREE.MathUtils.lerp(leftArm.elbow.rotation.x, -0.1, 0.15);
        rightArm.elbow.rotation.x = THREE.MathUtils.lerp(rightArm.elbow.rotation.x, -0.1, 0.15);
        torsoPivot.rotation.x = THREE.MathUtils.lerp(torsoPivot.rotation.x, 0, 0.15);
        torsoPivot.position.y = -0.04 + idle * 0.015;
      }
    },
  };
}

