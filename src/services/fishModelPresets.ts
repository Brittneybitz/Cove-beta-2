import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

export interface FishPresetResult {
  id: string;
  name: string;
  fileName: string;
  buffer: ArrayBuffer;
  scale: number;
  rotationY: number;
  description: string;
}

/**
 * Builds a multi-part 3D tropical clownfish model with baked materials
 * (Streamlined orange body, 3 distinct white bands with black borders, dorsal fin, caudal tail, pectoral fins, glossy eyes)
 */
function buildClownfishScene(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Clownfish_GLB';

  const orangeMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.25,
    metalness: 0.1,
  });

  const whiteBandMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.35,
    metalness: 0.05,
  });

  const blackTrimMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.4,
  });

  const translucentFinMat = new THREE.MeshStandardMaterial({
    color: 0xfdba74,
    roughness: 0.3,
    transparent: true,
    opacity: 0.88,
  });

  // 1. Primary silhouette - Main Fish Body
  const bodyGeo = new THREE.SphereGeometry(0.35, 16, 12);
  bodyGeo.scale(0.38, 0.75, 1.5);
  const body = new THREE.Mesh(bodyGeo, orangeMat);
  body.name = 'Body';
  group.add(body);

  // 2. White band 1 (Head band)
  const band1Geo = new THREE.CylinderGeometry(0.24, 0.26, 0.12, 16);
  band1Geo.rotateX(Math.PI / 2);
  band1Geo.scale(0.42, 0.72, 1.0);
  const band1 = new THREE.Mesh(band1Geo, whiteBandMat);
  band1.position.set(0, 0, 0.18);
  group.add(band1);

  // 3. White band 2 (Mid-body band with characteristic dorsal curve)
  const band2Geo = new THREE.CylinderGeometry(0.26, 0.25, 0.14, 16);
  band2Geo.rotateX(Math.PI / 2);
  band2Geo.scale(0.4, 0.74, 1.0);
  const band2 = new THREE.Mesh(band2Geo, whiteBandMat);
  band2.position.set(0, 0, -0.15);
  group.add(band2);

  // 4. White band 3 (Tail peduncle band)
  const band3Geo = new THREE.CylinderGeometry(0.14, 0.12, 0.09, 16);
  band3Geo.rotateX(Math.PI / 2);
  band3Geo.scale(0.35, 0.6, 1.0);
  const band3 = new THREE.Mesh(band3Geo, whiteBandMat);
  band3.position.set(0, 0, -0.42);
  group.add(band3);

  // 5. Caudal Tail
  const tailGeo = new THREE.ConeGeometry(0.22, 0.42, 8);
  tailGeo.scale(0.18, 1.1, 1.0);
  tailGeo.rotateX(-Math.PI / 2);
  const tail = new THREE.Mesh(tailGeo, translucentFinMat);
  tail.position.set(0, 0, -0.65);
  group.add(tail);

  // Tail black outline ring
  const tailTrimGeo = new THREE.TorusGeometry(0.16, 0.015, 6, 16);
  tailTrimGeo.scale(0.3, 1.2, 1.0);
  const tailTrim = new THREE.Mesh(tailTrimGeo, blackTrimMat);
  tailTrim.position.set(0, 0, -0.8);
  group.add(tailTrim);

  // 6. Dorsal Fin
  const dorsalGeo = new THREE.ConeGeometry(0.14, 0.45, 6);
  dorsalGeo.scale(0.18, 1.0, 1.6);
  dorsalGeo.rotateZ(0.15);
  const dorsal = new THREE.Mesh(dorsalGeo, orangeMat);
  dorsal.position.set(0, 0.32, -0.05);
  group.add(dorsal);

  // 7. Pectoral Fins (Left & Right)
  const finGeo = new THREE.ConeGeometry(0.12, 0.32, 6);
  finGeo.scale(0.12, 1.0, 1.2);
  finGeo.rotateX(-Math.PI / 4);

  const leftPectoral = new THREE.Mesh(finGeo, translucentFinMat);
  leftPectoral.position.set(0.16, -0.06, 0.12);
  leftPectoral.rotation.z = -0.55;
  group.add(leftPectoral);

  const rightPectoral = new THREE.Mesh(finGeo, translucentFinMat);
  rightPectoral.position.set(-0.16, -0.06, 0.12);
  rightPectoral.rotation.z = 0.55;
  group.add(rightPectoral);

  // 8. Eyes (Glossy black pupils with subtle white sclera ring)
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1 });
  const eyePupilMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.05, metalness: 0.2 });

  const eyeLWhite = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), eyeWhiteMat);
  eyeLWhite.position.set(0.13, 0.08, 0.35);
  const eyeLPupil = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyePupilMat);
  eyeLPupil.position.set(0.15, 0.08, 0.37);
  group.add(eyeLWhite);
  group.add(eyeLPupil);

  const eyeRWhite = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), eyeWhiteMat);
  eyeRWhite.position.set(-0.13, 0.08, 0.35);
  const eyeRPupil = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyePupilMat);
  eyeRPupil.position.set(-0.15, 0.08, 0.37);
  group.add(eyeRWhite);
  group.add(eyeRPupil);

  return group;
}

/**
 * Builds a multi-part 3D Regal Blue Tang (Dory) with baked materials
 * (Deep royal blue body, bright yellow caudal fin, black flank swoosh)
 */
function buildBlueTangScene(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'BlueTang_GLB';

  const royalBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8, // Vibrant deep ocean blue
    roughness: 0.22,
    metalness: 0.15,
  });

  const canaryYellowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15, // Bright yellow
    roughness: 0.3,
    metalness: 0.05,
  });

  const darkNavyMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a, // Deep midnight swoosh
    roughness: 0.35,
  });

  // Disc-like flattened oval body
  const bodyGeo = new THREE.SphereGeometry(0.38, 16, 12);
  bodyGeo.scale(0.32, 0.9, 1.45);
  const body = new THREE.Mesh(bodyGeo, royalBlueMat);
  group.add(body);

  // Black flank stripe curve
  const flankGeo = new THREE.TorusGeometry(0.25, 0.035, 6, 16, Math.PI);
  flankGeo.scale(0.3, 0.9, 1.1);
  const flankL = new THREE.Mesh(flankGeo, darkNavyMat);
  flankL.position.set(0.11, 0.05, -0.05);
  flankL.rotation.y = Math.PI / 2;
  group.add(flankL);

  const flankR = new THREE.Mesh(flankGeo, darkNavyMat);
  flankR.position.set(-0.11, 0.05, -0.05);
  flankR.rotation.y = -Math.PI / 2;
  group.add(flankR);

  // Yellow triangular tail fin
  const tailGeo = new THREE.ConeGeometry(0.28, 0.5, 6);
  tailGeo.scale(0.15, 1.2, 1.0);
  tailGeo.rotateX(-Math.PI / 2);
  const tail = new THREE.Mesh(tailGeo, canaryYellowMat);
  tail.position.set(0, 0, -0.68);
  group.add(tail);

  // Long flowing dorsal crest
  const dorsalGeo = new THREE.BoxGeometry(0.04, 0.22, 0.85);
  dorsalGeo.scale(1.0, 1.0, 1.0);
  const dorsal = new THREE.Mesh(dorsalGeo, royalBlueMat);
  dorsal.position.set(0, 0.38, -0.15);
  group.add(dorsal);

  // Pectoral fins (Yellow)
  const finGeo = new THREE.ConeGeometry(0.1, 0.3, 6);
  finGeo.scale(0.15, 1.0, 1.2);
  finGeo.rotateX(-Math.PI / 4);

  const leftFin = new THREE.Mesh(finGeo, canaryYellowMat);
  leftFin.position.set(0.15, -0.08, 0.1);
  leftFin.rotation.z = -0.6;
  group.add(leftFin);

  const rightFin = new THREE.Mesh(finGeo, canaryYellowMat);
  rightFin.position.set(-0.15, -0.08, 0.1);
  rightFin.rotation.z = 0.6;
  group.add(rightFin);

  // Glossy Eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.1 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeMat);
  eyeL.position.set(0.12, 0.1, 0.35);
  group.add(eyeL);

  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeMat);
  eyeR.position.set(-0.12, 0.1, 0.35);
  group.add(eyeR);

  return group;
}

/**
 * Builds a multi-part 3D Imperial Golden Koi / Carp with baked materials
 * (Elongated torpedo body, golden-amber pearl shimmer, flowing tail)
 */
function buildGoldenKoiScene(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'GoldenKoi_GLB';

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b, // Amber gold
    roughness: 0.18,
    metalness: 0.35,
  });

  const pearlBellyMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a, // Soft pearl gold
    roughness: 0.25,
    metalness: 0.15,
  });

  const flowingFinMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    roughness: 0.2,
    transparent: true,
    opacity: 0.85,
  });

  // Elongated streamlined body
  const bodyGeo = new THREE.CylinderGeometry(0.16, 0.24, 1.3, 14);
  bodyGeo.rotateX(Math.PI / 2);
  bodyGeo.scale(0.7, 0.85, 1.0);
  const body = new THREE.Mesh(bodyGeo, goldMat);
  group.add(body);

  // Pearl belly patch
  const bellyGeo = new THREE.CylinderGeometry(0.14, 0.21, 1.1, 12);
  bellyGeo.rotateX(Math.PI / 2);
  bellyGeo.scale(0.65, 0.5, 0.95);
  const belly = new THREE.Mesh(bellyGeo, pearlBellyMat);
  belly.position.y = -0.06;
  group.add(belly);

  // Flowing Caudal Fin (two graceful lobes)
  const tailGeo = new THREE.ConeGeometry(0.24, 0.6, 6);
  tailGeo.scale(0.12, 1.3, 1.0);
  tailGeo.rotateX(-Math.PI / 2);
  const tail = new THREE.Mesh(tailGeo, flowingFinMat);
  tail.position.set(0, 0, -0.85);
  group.add(tail);

  // Dorsal wavy crest
  const dorsalGeo = new THREE.BoxGeometry(0.03, 0.18, 0.65);
  const dorsal = new THREE.Mesh(dorsalGeo, flowingFinMat);
  dorsal.position.set(0, 0.22, -0.1);
  group.add(dorsal);

  // Whisker barbels near mouth
  const barbelMat = new THREE.MeshBasicMaterial({ color: 0xd97706 });
  const barbelGeo = new THREE.CylinderGeometry(0.015, 0.008, 0.2, 4);
  barbelGeo.rotateZ(0.6);

  const barbelL = new THREE.Mesh(barbelGeo, barbelMat);
  barbelL.position.set(0.11, -0.08, 0.55);
  group.add(barbelL);

  const barbelR = new THREE.Mesh(barbelGeo, barbelMat);
  barbelR.position.set(-0.11, -0.08, 0.55);
  barbelR.rotation.y = Math.PI;
  group.add(barbelR);

  // Pectoral fins
  const finGeo = new THREE.ConeGeometry(0.12, 0.35, 6);
  finGeo.scale(0.12, 1.0, 1.2);
  finGeo.rotateX(-Math.PI / 4);

  const leftFin = new THREE.Mesh(finGeo, flowingFinMat);
  leftFin.position.set(0.16, -0.06, 0.2);
  leftFin.rotation.z = -0.65;
  group.add(leftFin);

  const rightFin = new THREE.Mesh(finGeo, flowingFinMat);
  rightFin.position.set(-0.16, -0.06, 0.2);
  rightFin.rotation.z = 0.65;
  group.add(rightFin);

  return group;
}

/**
 * Exports a THREE.Group scene to a binary .GLB ArrayBuffer using GLTFExporter
 */
function exportSceneToGLB(scene: THREE.Group): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    exporter.parse(
      scene,
      (result) => {
        if (result instanceof ArrayBuffer) {
          resolve(result);
        } else {
          // If returned as object or string, convert
          const str = JSON.stringify(result);
          const encoder = new TextEncoder();
          resolve(encoder.encode(str).buffer);
        }
      },
      (error) => {
        reject(error);
      },
      { binary: true }
    );
  });
}

/**
 * Generates built-in Fish GLB presets ready to be saved into customModelStorage
 */
export async function generateFishGLBPreset(presetId: 'clownfish' | 'blueTang' | 'goldenKoi'): Promise<FishPresetResult> {
  let scene: THREE.Group;
  let name = '';
  let fileName = '';
  let description = '';

  if (presetId === 'clownfish') {
    scene = buildClownfishScene();
    name = 'Tropical Clownfish';
    fileName = 'tropical_clownfish_baked.glb';
    description = 'Vibrant orange anemonefish with 3 white and black stripe bands';
  } else if (presetId === 'blueTang') {
    scene = buildBlueTangScene();
    name = 'Azure Regal Tang';
    fileName = 'azure_regal_tang_baked.glb';
    description = 'Deep royal blue ocean grazer with bright yellow caudal fin';
  } else {
    scene = buildGoldenKoiScene();
    name = 'Imperial Golden Koi';
    fileName = 'imperial_golden_koi_baked.glb';
    description = 'Shimmering amber-gold scales with graceful translucent flowing fins';
  }

  const buffer = await exportSceneToGLB(scene);

  return {
    id: presetId,
    name,
    fileName,
    buffer,
    scale: 1.0,
    rotationY: 0,
    description,
  };
}
