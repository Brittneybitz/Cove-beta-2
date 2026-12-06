import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { CustomModelConfig, ModelTarget } from '../services/customModelStorage';
import { createNameplate, CreatureRig, ExplorerBattleCue, ExplorerDiverRig } from './models';
import { CreatureType } from '../types/game';

const gltfLoader = new GLTFLoader();
const gltfAnimationsMap = new WeakMap<THREE.Object3D, THREE.AnimationClip[]>();

function safeCloneModelScene(modelScene: THREE.Group): THREE.Group {
  try {
    return SkeletonUtils.clone(modelScene) as THREE.Group;
  } catch (err) {
    console.warn('[customModelLoader] SkeletonUtils.clone failed, using Object3D.clone fallback:', err);
    return modelScene.clone(true) as THREE.Group;
  }
}

export interface LoadedCustomRig extends CreatureRig {
  mixer?: THREE.AnimationMixer;
  isCustomModel: boolean;
}

export function sanitizeAndFixModelMaterials(root: THREE.Object3D, customSkinTexture?: THREE.Texture | null) {
  root.visible = true;
  root.traverse((child) => {
    // Ensure all meshes are visible and never frustum-culled
    child.visible = true;
    child.frustumCulled = false;

    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;

      if (mesh.geometry) {
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
      }

      if (mesh.material) {
        // Clone materials per instance so per-fish / per-creature skins never bleed across clones
        const clonedMaterials = Array.isArray(mesh.material)
          ? mesh.material.map((mat) => (mat ? mat.clone() : mat))
          : mesh.material.clone();
        mesh.material = clonedMaterials as any;

        const materials = Array.isArray(clonedMaterials) ? clonedMaterials : [clonedMaterials];
        materials.forEach((mat) => {
          if (!mat) return;
          const m = mat as any;
          m.visible = true;
          // Fix exported 0-opacity glitches on custom GLBs
          if (m.transparent && typeof m.opacity === 'number' && m.opacity <= 0.05) {
            m.opacity = 1.0;
            m.transparent = false;
          }
          // Keep thin/single-sided custom fins visible from all camera angles
          m.side = THREE.DoubleSide;
          // Prevent completely pitch-black metallic silhouettes if an untextured dark mesh has metalness=1
          if (typeof m.metalness === 'number' && m.metalness > 0.85 && m.color && m.color.getHex() === 0 && !m.map) {
            m.metalness = 0.35;
          }

          // Only apply custom skin texture if explicitly provided by the user
          if (customSkinTexture) {
            m.map = customSkinTexture;
            // Reset tint to white so custom texture renders in true colors instead of being tinted
            if (m.color && typeof m.color.setHex === 'function') {
              m.color.setHex(0xffffff);
            }
            customSkinTexture.colorSpace = THREE.SRGBColorSpace;
            customSkinTexture.needsUpdate = true;
          }
          m.needsUpdate = true;
        });
      }
    }
  });
}

export function loadTextureFromBuffer(buffer: ArrayBuffer, mimeType: string = 'image/png'): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([buffer], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.needsUpdate = true;
        URL.revokeObjectURL(url);
        resolve(texture);
      },
      undefined,
      (err) => {
        URL.revokeObjectURL(url);
        reject(err);
      }
    );
  });
}

export function loadTextureFromBase64(base64: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const dataUrl = base64.startsWith('data:') ? base64 : `data:image/png;base64,${base64}`;
    const loader = new THREE.TextureLoader();
    loader.load(
      dataUrl,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.needsUpdate = true;
        resolve(texture);
      },
      undefined,
      (err) => reject(err)
    );
  });
}

export async function parseGLTFBuffer(buffer: ArrayBuffer): Promise<THREE.Group> {
  return new Promise((resolve, reject) => {
    gltfLoader.parse(
      buffer,
      '',
      (gltf) => {
        sanitizeAndFixModelMaterials(gltf.scene);
        if (gltf.animations && gltf.animations.length > 0) {
          gltfAnimationsMap.set(gltf.scene, gltf.animations);
        }
        resolve(gltf.scene);
      },
      (error) => {
        reject(error);
      }
    );
  });
}

export async function loadGLTFUrl(url: string): Promise<THREE.Group> {
  return new Promise((resolve, reject) => {
    gltfLoader.load(
      url,
      (gltf) => {
        sanitizeAndFixModelMaterials(gltf.scene);
        if (gltf.animations && gltf.animations.length > 0) {
          gltfAnimationsMap.set(gltf.scene, gltf.animations);
        }
        resolve(gltf.scene);
      },
      undefined,
      (error) => {
        reject(error);
      }
    );
  });
}

function measureObjectBounds(root: THREE.Object3D): THREE.Box3 {
  root.updateMatrixWorld(true);
  root.traverse((obj) => {
    if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
      const skinned = obj as THREE.SkinnedMesh;
      skinned.skeleton?.update();
    }
  });
  root.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const maxAxis = Math.max(size.x, size.y, size.z);

  if (!box.isEmpty() && Number.isFinite(maxAxis) && maxAxis >= 0.0005) {
    return box;
  }

  // Fallback: compute bounds from raw mesh geometries transformed by matrixWorld
  const fallbackBox = new THREE.Box3();
  const tempBox = new THREE.Box3();
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      if (!mesh.geometry.boundingBox) {
        mesh.geometry.computeBoundingBox();
      }
      if (mesh.geometry.boundingBox) {
        tempBox.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld);
        fallbackBox.union(tempBox);
      }
    }
  });

  return fallbackBox;
}

function normalizeModelIntoWrapper(
  cloned: THREE.Group,
  targetDim: number,
  configScale: number | undefined,
  offsetY: number | undefined,
  rotationYDeg: number | undefined,
  groundBase: boolean
): {
  modelWrapper: THREE.Group;
  scaleGroup: THREE.Group;
  scaledSize: THREE.Vector3;
} {
  const bbox = measureObjectBounds(cloned);
  const size = bbox.getSize(new THREE.Vector3());
  const center = bbox.getCenter(new THREE.Vector3());

  const maxAxis = Math.max(size.x, size.y, size.z);
  const safeMaxAxis = Number.isFinite(maxAxis) && maxAxis > 0.0005 ? maxAxis : targetDim;
  const clampedUserScale = THREE.MathUtils.clamp(configScale || 1.0, 0.05, 12.0);
  const baseScale = targetDim / safeMaxAxis;
  const finalScale = THREE.MathUtils.clamp(baseScale * clampedUserScale, 0.0001, 1000);

  // Wrap cloned inside scaleGroup so we NEVER overwrite embedded GLTF root scale (e.g. 0.01 cm->m)
  const scaleGroup = new THREE.Group();
  scaleGroup.add(cloned);
  scaleGroup.scale.setScalar(finalScale);

  const yOffset = offsetY || 0;
  scaleGroup.position.set(
    -center.x * finalScale,
    (groundBase ? -bbox.min.y : -center.y) * finalScale + yOffset,
    -center.z * finalScale
  );

  const modelWrapper = new THREE.Group();
  modelWrapper.add(scaleGroup);

  // Post-scale safety verification: prevent SkinnedMesh/root-transform quirks from blowing up or shrinking into a speck
  modelWrapper.updateMatrixWorld(true);
  const verifiedBox = new THREE.Box3().setFromObject(scaleGroup);
  const verifiedSize = verifiedBox.getSize(new THREE.Vector3());
  const verifiedMax = Math.max(verifiedSize.x, verifiedSize.y, verifiedSize.z);
  const expectedMax = targetDim * clampedUserScale;

  if (
    Number.isFinite(verifiedMax) &&
    verifiedMax > 0.0001 &&
    (verifiedMax > expectedMax * 1.15 || verifiedMax < expectedMax * 0.72)
  ) {
    const correction = THREE.MathUtils.clamp(expectedMax / verifiedMax, 0.001, 1000);
    scaleGroup.scale.multiplyScalar(correction);
    scaleGroup.updateMatrixWorld(true);

    const correctedBox = new THREE.Box3().setFromObject(scaleGroup);
    const correctedCenter = correctedBox.getCenter(new THREE.Vector3());
    scaleGroup.position.x -= correctedCenter.x;
    scaleGroup.position.z -= correctedCenter.z;
    if (groundBase) {
      scaleGroup.position.y -= correctedBox.min.y - yOffset;
    } else {
      scaleGroup.position.y -= correctedCenter.y - yOffset;
    }
  }

  modelWrapper.updateMatrixWorld(true);
  const finalBox = new THREE.Box3().setFromObject(scaleGroup);
  const scaledSize = finalBox.getSize(new THREE.Vector3());

  if (rotationYDeg) {
    modelWrapper.rotation.y = (rotationYDeg * Math.PI) / 180;
  }

  return { modelWrapper, scaleGroup, scaledSize };
}

export function buildRigFromCustomModel(
  modelScene: THREE.Group,
  target: ModelTarget,
  config: CustomModelConfig,
  displayName: string,
  badgeText: string,
  customSkinTexture?: THREE.Texture | null
): LoadedCustomRig {
  const root = new THREE.Group();

  // Clone scene using SkeletonUtils.clone (with Object3D.clone fallback for non-standard rigs)
  const cloned = safeCloneModelScene(modelScene);

  // Apply materials sanitization and optional skin texture to cloned instance
  sanitizeAndFixModelMaterials(cloned, customSkinTexture);

  const targetDimensionMap: Record<ModelTarget, number> = {
    orca: 4.8,
    humpback: 5.8,
    beluga: 4.0,
    blueWhale: 7.2,
    narwhal: 4.5,
    shark: 4.2,
    dolphin: 3.6,
    hammerhead: 4.5,
    manta: 4.6,
    turtle: 3.2,
    fish: 2.0,
    player: 2.2,
    house: 5.5,
    kelp: 8.0,
    coral: 4.5,
    memorial: 5.5,
    shipwreck: 7.5,
    gem: 2.5,
    sandFloor: 10.0,
  };

  const targetDim = targetDimensionMap[target] || 4.0;
  const { modelWrapper, scaleGroup, scaledSize } = normalizeModelIntoWrapper(
    cloned,
    targetDim,
    config.scale,
    config.offsetY,
    config.rotationY,
    false
  );

  root.userData.bakedUserScale = THREE.MathUtils.clamp(config.scale || 1.0, 0.05, 12.0);
  root.userData.bakedOffsetY = config.offsetY || 0;
  root.add(modelWrapper);

  // Add Nameplate
  const nameSprite = createNameplate(displayName, badgeText);
  nameSprite.position.set(0, scaledSize.y / 2 + 1.8 + (config.offsetY || 0), 0);
  root.add(nameSprite);

  const validCreatureTypes: CreatureType[] = [
    'orca',
    'humpback',
    'beluga',
    'blueWhale',
    'narwhal',
    'shark',
    'dolphin',
    'hammerhead',
    'manta',
    'turtle',
  ];
  const creatureType: CreatureType = validCreatureTypes.includes(target as CreatureType)
    ? (target as CreatureType)
    : 'orca';

  return {
    root,
    modelWrapper,
    innerMesh: scaleGroup,
    nameSprite,
    creatureType,
    isCustomModel: true,
    setRotationYOffset: (deg: number) => {
      modelWrapper.rotation.y = (deg * Math.PI) / 180;
    },
    updateAnimation: (time: number, speedMultiplier: number) => {
      const freq = time * 4.5 * speedMultiplier;
      modelWrapper.rotation.z = Math.sin(freq * 0.5) * 0.06;
      modelWrapper.position.y = Math.sin(freq * 0.8) * 0.25;
    },
  };
}

// Universal helper to build any custom seabed world mesh from an uploaded GLB model and optional custom skin
export function createCustomWorldMesh(
  modelScene: THREE.Group,
  target: ModelTarget,
  config: CustomModelConfig,
  displayName?: string,
  badgeText: string = '',
  customSkinTexture?: THREE.Texture | null
): THREE.Group {
  const root = new THREE.Group();

  const cloned = safeCloneModelScene(modelScene);
  sanitizeAndFixModelMaterials(cloned, customSkinTexture);

  const targetDimensionMap: Partial<Record<ModelTarget, number>> = {
    house: 5.5,
    kelp: 8.0,
    coral: 4.5,
    memorial: 5.5,
    shipwreck: 7.5,
    gem: 2.5,
  };

  const targetDim = targetDimensionMap[target] || 5.0;
  const { modelWrapper, scaledSize } = normalizeModelIntoWrapper(
    cloned,
    targetDim,
    config.scale,
    config.offsetY,
    config.rotationY,
    true
  );

  root.add(modelWrapper);

  if (displayName) {
    const nameSprite = createNameplate(displayName, badgeText);
    nameSprite.position.set(0, scaledSize.y + 2.0 + (config.offsetY || 0), 0);
    nameSprite.scale.set(3.0, 0.85, 1);
    root.add(nameSprite);
  }

  root.userData = { isWorldItem: true, targetType: target };
  return root;
}

// Build a custom seabed house mesh from an uploaded GLB model and optional custom skin
export function createCustomHouseMesh(
  modelScene: THREE.Group,
  config: CustomModelConfig,
  displayName: string,
  badgeText: string = 'Whale Residence',
  customSkinTexture?: THREE.Texture | null
): THREE.Group {
  const houseMesh = createCustomWorldMesh(modelScene, 'house', config, displayName, badgeText, customSkinTexture);
  houseMesh.userData = { isHouse: true };
  return houseMesh;
}

export interface FishMeshTransformConfig {
  scale?: number;
  offsetY?: number;
  rotationY?: number;
}

// Build a custom fish mesh from an uploaded GLB model and optional custom skin texture
export function createCustomFishMesh(
  modelScene: THREE.Group,
  config: FishMeshTransformConfig,
  customSkinTexture?: THREE.Texture | null
): THREE.Group {
  const root = new THREE.Group();

  const cloned = safeCloneModelScene(modelScene);
  sanitizeAndFixModelMaterials(cloned, customSkinTexture);

  const { modelWrapper } = normalizeModelIntoWrapper(
    cloned,
    2.0,
    config.scale,
    config.offsetY,
    config.rotationY,
    false
  );

  root.visible = true;
  modelWrapper.visible = true;
  root.add(modelWrapper);

  root.userData = { isFish: true, targetType: 'fish' };
  root.traverse((c) => {
    c.userData = { isFish: true };
  });

  return root;
}

// Build a custom Third-Person Seafloor Explorer Player Rig (grounded at y = 0, supports GLTF animations + procedural stride fallback)
export function buildCustomExplorerRig(
  modelScene: THREE.Group,
  config: CustomModelConfig,
  customSkinTexture?: THREE.Texture | null
): ExplorerDiverRig {
  const root = new THREE.Group();
  root.userData = { isPlayerExplorer: true };

  const cloned = safeCloneModelScene(modelScene);
  sanitizeAndFixModelMaterials(cloned, customSkinTexture);

  const { modelWrapper, scaledSize } = normalizeModelIntoWrapper(
    cloned,
    2.2,
    config.scale,
    config.offsetY,
    config.rotationY,
    true
  );

  // Pivot around waist/center height so prone swimming pitches cleanly without sinking under floor
  const swimCenterY = Math.max(0.45, scaledSize.y * 0.48);
  modelWrapper.position.y -= swimCenterY;
  const animPivot = new THREE.Group();
  animPivot.position.y = swimCenterY;
  animPivot.add(modelWrapper);
  root.add(animPivot);

  root.traverse((obj) => {
    obj.userData.isPlayerExplorer = true;
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  const clips = gltfAnimationsMap.get(modelScene) || [];
  let mixer: THREE.AnimationMixer | null = null;
  let idleAction: THREE.AnimationAction | null = null;
  let walkAction: THREE.AnimationAction | null = null;
  let runAction: THREE.AnimationAction | null = null;
  let jumpAction: THREE.AnimationAction | null = null;
  let swimAction: THREE.AnimationAction | null = null;

  if (clips.length > 0) {
    try {
      mixer = new THREE.AnimationMixer(cloned);
      const findClip = (re: RegExp) => clips.find((c) => re.test(c.name));
      const idleClip = findClip(/idle|stand|breath|tpose/i) || clips[0];
      const walkClip = findClip(/walk|move|stride/i) || clips[0];
      const runClip = findClip(/run|sprint|dash/i) || walkClip;
      const jumpClip = findClip(/jump|leap|air|fall|hop/i) || null;
      const swimClip = findClip(/swim|float|tread|glide|fly|dive/i) || null;

      idleAction = mixer.clipAction(idleClip);
      walkAction = walkClip === idleClip ? idleAction : mixer.clipAction(walkClip);
      runAction = runClip === walkClip ? walkAction : runClip === idleClip ? idleAction : mixer.clipAction(runClip);
      jumpAction = jumpClip ? mixer.clipAction(jumpClip) : null;
      swimAction = swimClip ? mixer.clipAction(swimClip) : null;

      idleAction.play();
      idleAction.setEffectiveWeight(1);
      if (walkAction !== idleAction) {
        walkAction.play();
        walkAction.setEffectiveWeight(0);
      }
      if (runAction !== walkAction && runAction !== idleAction) {
        runAction.play();
        runAction.setEffectiveWeight(0);
      }
      if (jumpAction && jumpAction !== idleAction && jumpAction !== walkAction && jumpAction !== runAction) {
        jumpAction.play();
        jumpAction.setEffectiveWeight(0);
      }
      if (
        swimAction &&
        swimAction !== idleAction &&
        swimAction !== walkAction &&
        swimAction !== runAction &&
        swimAction !== jumpAction
      ) {
        swimAction.play();
        swimAction.setEffectiveWeight(0);
      }
    } catch {
      mixer = null;
      idleAction = null;
      walkAction = null;
      runAction = null;
      jumpAction = null;
      swimAction = null;
    }
  }

  let prevTime = -1;
  let swimBlend = 0;
  let swimPhase = 0;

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
      swimBlend = THREE.MathUtils.lerp(swimBlend, isSwimming ? 1 : 0, Math.min(1, dt * 7.5));
      if (isSwimming || swimBlend > 0.04) {
        swimPhase += dt * (isSprinting ? 9.5 : moveIntensity > 0.05 ? 6.5 : 3.0);
      }

      if (battleCue !== 'none') {
        if (mixer && idleAction && walkAction && runAction) {
          const activeCueAction = battleCue === 'summon' || battleCue === 'cheer' ? walkAction : idleAction;
          const uniqueActions = new Set<THREE.AnimationAction>([
            idleAction,
            walkAction,
            runAction,
            ...(jumpAction ? [jumpAction] : []),
            ...(swimAction ? [swimAction] : []),
          ]);
          uniqueActions.forEach((act) => {
            const desired = act === activeCueAction ? 1 : 0;
            act.setEffectiveWeight(THREE.MathUtils.lerp(act.getEffectiveWeight(), desired, Math.min(1, dt * 10)));
          });
          activeCueAction.timeScale = battleCue === 'summon' ? 1.35 : battleCue === 'cheer' ? 1.5 : 0.85;
          try {
            mixer.update(dt);
          } catch {
            mixer = null;
          }
        }
        if (battleCue === 'summon') {
          animPivot.rotation.x = THREE.MathUtils.lerp(animPivot.rotation.x, 0.16 + Math.sin(time * 8) * 0.04, 0.22);
          animPivot.rotation.z = THREE.MathUtils.lerp(animPivot.rotation.z, -0.06, 0.2);
          animPivot.position.y = swimCenterY + 0.08 + Math.sin(time * 6) * 0.04;
        } else if (battleCue === 'cheer') {
          animPivot.rotation.x = THREE.MathUtils.lerp(animPivot.rotation.x, -0.06, 0.2);
          animPivot.rotation.z = Math.sin(time * 7) * 0.08;
          animPivot.position.y = swimCenterY + Math.abs(Math.sin(time * 6.5)) * 0.22;
        } else {
          animPivot.rotation.x = THREE.MathUtils.lerp(animPivot.rotation.x, 0.05, 0.18);
          animPivot.rotation.z = THREE.MathUtils.lerp(animPivot.rotation.z, Math.sin(time * 2.2) * 0.025, 0.15);
          animPivot.position.y = swimCenterY + Math.sin(time * 2.6) * 0.05;
        }
        return;
      }

      if (mixer && idleAction && walkAction && runAction) {
        const targetSwimW = isSwimming ? 1 : 0;
        const targetJumpW = !isSwimming && !isGrounded && jumpAction ? 1 : 0;
        const moving = !isSwimming && (isGrounded || !jumpAction) ? THREE.MathUtils.clamp(moveIntensity, 0, 1) : 0;
        const targetRunW = targetSwimW > 0 || targetJumpW > 0 ? 0 : isSprinting ? moving : 0;
        const targetWalkW = targetSwimW > 0 || targetJumpW > 0 ? 0 : isSprinting ? 0 : moving;
        const targetIdleW = targetSwimW > 0 || targetJumpW > 0 ? 0 : Math.max(0, 1 - moving);

        // If custom GLB lacks a dedicated swim clip, gently blend walk/idle animation at swim rhythm while pitching prone
        const swimFallbackAction = moveIntensity > 0.05 ? walkAction : idleAction;
        const uniqueActions = new Set<THREE.AnimationAction>([
          idleAction,
          walkAction,
          runAction,
          ...(jumpAction ? [jumpAction] : []),
          ...(swimAction ? [swimAction] : []),
        ]);

        uniqueActions.forEach((act) => {
          let desired = 0;
          if (act === idleAction) desired = Math.max(desired, targetIdleW);
          if (act === walkAction) desired = Math.max(desired, targetWalkW);
          if (act === runAction) desired = Math.max(desired, targetRunW);
          if (act === jumpAction) desired = Math.max(desired, targetJumpW);
          if (swimAction && act === swimAction) desired = Math.max(desired, targetSwimW);
          if (!swimAction && act === swimFallbackAction) desired = Math.max(desired, targetSwimW);
          const cur = act.getEffectiveWeight();
          act.setEffectiveWeight(THREE.MathUtils.lerp(cur, desired, Math.min(1, dt * 12)));
        });

        if (swimAction && isSwimming) {
          swimAction.timeScale = isSprinting ? 1.45 : moveIntensity > 0.05 ? 1.1 : 0.72;
        } else if (!swimAction && isSwimming) {
          swimFallbackAction.timeScale = isSprinting ? 1.25 : moveIntensity > 0.05 ? 0.88 : 0.45;
        } else if (walkAction === idleAction && moving > 0.05) {
          walkAction.timeScale = isSprinting ? 1.55 : 1.05;
        } else {
          idleAction.timeScale = 1.0;
          walkAction.timeScale = 1.1;
          runAction.timeScale = runAction === walkAction ? 1.55 : 1.15;
        }

        try {
          mixer.update(dt);
        } catch {
          mixer = null;
        }

        if (isSwimming) {
          const diveTilt = THREE.MathUtils.clamp(-velY * 0.04, -0.38, 0.38);
          const basePronePitch = swimAction ? 0 : moveIntensity > 0.05 ? 1.15 : 0.78;
          animPivot.rotation.x = THREE.MathUtils.lerp(
            animPivot.rotation.x,
            (basePronePitch + diveTilt) * swimBlend,
            Math.min(1, dt * 8)
          );
          animPivot.rotation.z = THREE.MathUtils.lerp(
            animPivot.rotation.z,
            Math.sin(swimPhase * 0.5) * (0.04 + moveIntensity * 0.1),
            Math.min(1, dt * 8)
          );
          animPivot.position.y = swimCenterY + Math.sin(time * 2.3) * 0.07;
        } else {
          const airTilt = !isGrounded ? THREE.MathUtils.clamp(velY * 0.015, -0.14, 0.14) : 0;
          animPivot.rotation.x = THREE.MathUtils.lerp(animPivot.rotation.x, airTilt, 0.15);
          animPivot.position.y = THREE.MathUtils.lerp(animPivot.position.y, swimCenterY, 0.2);
          animPivot.rotation.z = THREE.MathUtils.lerp(animPivot.rotation.z, 0, 0.2);
        }
      } else {
        // Procedural swim / walk / run / jump motion for static .glb models
        if (isSwimming) {
          const diveTilt = THREE.MathUtils.clamp(-velY * 0.042, -0.4, 0.4);
          const pronePitch = (moveIntensity > 0.05 ? 1.18 : 0.8) + diveTilt;
          animPivot.rotation.x = THREE.MathUtils.lerp(animPivot.rotation.x, pronePitch * swimBlend, Math.min(1, dt * 8));
          animPivot.rotation.z = THREE.MathUtils.lerp(
            animPivot.rotation.z,
            Math.sin(swimPhase * 0.5) * (0.06 + moveIntensity * 0.12),
            Math.min(1, dt * 8)
          );
          animPivot.position.y = swimCenterY + Math.sin(time * 2.4) * 0.08 + Math.sin(swimPhase) * 0.03 * moveIntensity;
        } else if (!isGrounded) {
          const jumpPitch = THREE.MathUtils.clamp(velY * 0.025, -0.22, 0.22);
          animPivot.rotation.x = THREE.MathUtils.lerp(animPivot.rotation.x, jumpPitch + 0.12, 0.2);
          animPivot.rotation.z = THREE.MathUtils.lerp(animPivot.rotation.z, 0, 0.2);
          animPivot.position.y = THREE.MathUtils.lerp(animPivot.position.y, swimCenterY + 0.06, 0.2);
        } else if (moveIntensity > 0.05) {
          const bounceAmp = isSprinting ? 0.11 : 0.06;
          const swayAmp = isSprinting ? 0.08 : 0.045;
          const leanTarget = (isSprinting ? 0.16 : 0.07) * moveIntensity;
          animPivot.position.y = swimCenterY + Math.abs(Math.sin(walkPhase)) * bounceAmp * moveIntensity;
          animPivot.rotation.z = Math.cos(walkPhase) * swayAmp * moveIntensity;
          animPivot.rotation.x = THREE.MathUtils.lerp(animPivot.rotation.x, leanTarget, 0.2);
        } else {
          const idleBob = (Math.sin(time * 2.2) + 1) * 0.018;
          animPivot.position.y = THREE.MathUtils.lerp(animPivot.position.y, swimCenterY + idleBob, 0.15);
          animPivot.rotation.z = THREE.MathUtils.lerp(animPivot.rotation.z, Math.sin(time * 1.4) * 0.015, 0.12);
          animPivot.rotation.x = THREE.MathUtils.lerp(animPivot.rotation.x, 0, 0.15);
        }
      }
    },
  };
}


