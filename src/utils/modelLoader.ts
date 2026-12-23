import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import type { Material3DConfig, Supported3DFormat } from '../types/schema';

export interface Loaded3DModelResult {
  group: THREE.Group;
  meshCount: number;
  triangleCount: number;
}

let sharedDracoLoader: DRACOLoader | null = null;

export function getSharedDracoLoader(): DRACOLoader {
  if (!sharedDracoLoader) {
    sharedDracoLoader = new DRACOLoader();
    sharedDracoLoader.setDecoderPath('/draco/');
  }
  return sharedDracoLoader;
}

function getDracoLoader(): DRACOLoader {
  return getSharedDracoLoader();
}

/**
 * Normalizes any imported Three.js Object3D so it sits centered horizontally
 * with its bottom resting cleanly at y = 0 inside a ~2.7m studio envelope.
 */
function normalizeImportedObject(
  root: THREE.Object3D,
  targetSpan = 2.75,
): Loaded3DModelResult {
  const wrapper = new THREE.Group();
  wrapper.name = 'imported-model-root';
  wrapper.add(root);

  let meshCount = 0;
  let triangleCount = 0;

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      meshCount += 1;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const geo = mesh.geometry;
      if (geo) {
        if (geo.index) {
          triangleCount += Math.floor(geo.index.count / 3);
        } else if (geo.attributes.position) {
          triangleCount += Math.floor(geo.attributes.position.count / 3);
        }
      }
    }
  });

  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scale = targetSpan / maxDim;
  root.scale.multiplyScalar(scale);

  // Recompute bounds after scaling to sit flush on y = 0 (ground plane)
  const scaledBox = new THREE.Box3().setFromObject(root);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);
  root.position.x -= scaledCenter.x;
  root.position.z -= scaledCenter.z;
  root.position.y -= scaledBox.min.y;

  return { group: wrapper, meshCount, triangleCount };
}

/**
 * Loads a user-provided local ObjectURL in GLB, GLTF, OBJ, STL, or FBX format.
 */
export async function loadMultiFormat3DModel(
  url: string,
  format: Supported3DFormat,
  fallbackMaterial?: Material3DConfig,
): Promise<Loaded3DModelResult> {
  if (format === 'glb' || format === 'gltf') {
    const loader = new GLTFLoader();
    loader.setDRACOLoader(getDracoLoader());
    const gltf = await loader.loadAsync(url);
    return normalizeImportedObject(gltf.scene);
  }

  if (format === 'obj') {
    const loader = new OBJLoader();
    const obj = await loader.loadAsync(url);
    const defaultMat = new THREE.MeshPhysicalMaterial({
      color: fallbackMaterial?.color ?? '#cbd5e1',
      roughness: fallbackMaterial?.roughness ?? 0.3,
      metalness: fallbackMaterial?.metalness ?? 0.5,
      clearcoat: fallbackMaterial?.clearcoat ?? 0.4,
    });
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        if (!mesh.material) {
          mesh.material = defaultMat;
        }
      }
    });
    return normalizeImportedObject(obj);
  }

  if (format === 'stl') {
    const loader = new STLLoader();
    const geometry = await loader.loadAsync(url);
    geometry.computeVertexNormals();
    const material = new THREE.MeshPhysicalMaterial({
      color: fallbackMaterial?.color ?? '#94a3b8',
      roughness: fallbackMaterial?.roughness ?? 0.28,
      metalness: fallbackMaterial?.metalness ?? 0.65,
      clearcoat: fallbackMaterial?.clearcoat ?? 0.35,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'stl-mesh';
    return normalizeImportedObject(mesh);
  }

  if (format === 'fbx') {
    const loader = new FBXLoader();
    const fbx = await loader.loadAsync(url);
    return normalizeImportedObject(fbx);
  }

  throw new Error(`Unbekanntes 3D-Format: ${format}`);
}

/**
 * Loads a user-uploaded .HDR equirectangular HDRI map and converts it via PMREM.
 */
export async function loadCustomHdriEnvironment(
  url: string,
  renderer: THREE.WebGLRenderer,
): Promise<{ envMap: THREE.Texture; dispose: () => void }> {
  const rgbeLoader = new RGBELoader();
  const texture = await rgbeLoader.loadAsync(url);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const renderTarget = pmrem.fromEquirectangular(texture);
  texture.dispose();
  pmrem.dispose();

  return {
    envMap: renderTarget.texture,
    dispose: () => {
      renderTarget.dispose();
    },
  };
}

/**
 * Disposes every geometry and material inside a loaded 3D group cleanly.
 */
export function disposeObject3D(root: THREE.Object3D | null | undefined): void {
  if (!root) return;
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material?.dispose();
      }
    }
  });
}
