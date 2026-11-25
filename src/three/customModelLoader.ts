import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { CustomModelConfig, ModelTarget } from '../services/customModelStorage';
import { createNameplate, CreatureRig } from './models';
import { CreatureType } from '../types/game';

const gltfLoader = new GLTFLoader();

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

      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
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
          customSkinTexture.colorSpace = THREE.SRGBColorSpace;
          customSkinTexture.needsUpdate = true;
        }
        m.needsUpdate = true;
      });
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
  const clampedUserScale = THREE.MathUtils.clamp(configScale || 1.0, 0.05, 8.0);
  const baseScale = targetDim / safeMaxAxis;
  const finalScale = THREE.MathUtils.clamp(baseScale * clampedUserScale, 0.0001, 500);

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

  // Clone scene using SkeletonUtils.clone to properly deep-clone SkinnedMeshes & bones!
  const cloned = SkeletonUtils.clone(modelScene) as THREE.Group;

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

  const cloned = SkeletonUtils.clone(modelScene) as THREE.Group;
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

// Build a custom fish mesh from an uploaded GLB model and optional custom skin texture
export function createCustomFishMesh(
  modelScene: THREE.Group,
  config: CustomModelConfig,
  customSkinTexture?: THREE.Texture | null
): THREE.Group {
  const root = new THREE.Group();

  const cloned = SkeletonUtils.clone(modelScene) as THREE.Group;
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

