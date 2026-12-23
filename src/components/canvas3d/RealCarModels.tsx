import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { InteractiveProduct3D, Material3DConfig } from '../../types/schema';
import { disposeObject3D, getSharedDracoLoader } from '../../utils/modelLoader';

interface RealCarProps {
  material: Material3DConfig;
  interactive?: InteractiveProduct3D;
  isSoftwareGl: boolean;
  onLoaded?: () => void;
  onModelStats?: (stats: { meshCount: number; triangleCount: number }) => void;
}

const RIM_FINISH_SPECS = {
  silver: { color: '#9aa3b2', metalness: 0.86, roughness: 0.24 },
  anthracite: { color: '#2b313d', metalness: 0.84, roughness: 0.26 },
  bronze: { color: '#9c7848', metalness: 0.86, roughness: 0.22 },
  'black-gloss': { color: '#11141c', metalness: 0.82, roughness: 0.14 },
} as const;

function createSoftOvalShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 512);
    ctx.save();
    ctx.translate(128, 256);
    ctx.scale(1, 2);
    const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, 118);
    grad.addColorStop(0, 'rgba(2, 3, 6, 0.92)');
    grad.addColorStop(0.52, 'rgba(2, 3, 6, 0.65)');
    grad.addColorStop(0.8, 'rgba(2, 3, 6, 0.2)');
    grad.addColorStop(1, 'rgba(2, 3, 6, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function countGeometryStats(root: THREE.Object3D): { meshCount: number; triangleCount: number } {
  let meshCount = 0;
  let triangleCount = 0;
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      meshCount += 1;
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
  return { meshCount, triangleCount };
}

function getPaintPbrParams(material: Material3DConfig, interactive?: InteractiveProduct3D) {
  const finish = interactive?.paintFinish ?? 'metallic';
  if (finish === 'matte') {
    return {
      metalness: 0.36,
      roughness: 0.46,
      clearcoat: 0.16,
      clearcoatRoughness: 0.4,
      envMapIntensity: 1.05,
    };
  }
  if (finish === 'chrome') {
    return {
      metalness: 0.98,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.1,
    };
  }
  return {
    metalness: Math.max(0.54, Math.min(0.76, (material.metalness || 0.82) * 0.78)),
    roughness: Math.max(0.14, Math.min(0.28, material.roughness || 0.18)),
    clearcoat: 1.0,
    clearcoatRoughness: 0.045,
    envMapIntensity: 1.38,
  };
}

/**
 * Real high-polygon Ferrari 458 Italia GLB (Draco-compressed Three.js MIT open sample)
 * hosted locally at /models/ferrari-458.glb with baked ambient occlusion contact shadow
 * (/models/ferrari_ao.png) and live multi-material automotive PBR configuration.
 */
export function Ferrari458Model({
  material,
  interactive,
  isSoftwareGl,
  onLoaded,
  onModelStats,
}: RealCarProps) {
  const [sceneRoot, setSceneRoot] = useState<THREE.Group | null>(null);
  const [aoTexture, setAoTexture] = useState<THREE.Texture | null>(null);
  const softShadowTex = useMemo(() => createSoftOvalShadowTexture(), []);

  useEffect(() => {
    return () => {
      softShadowTex.dispose();
    };
  }, [softShadowTex]);

  const bodyMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const glassMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const rimMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const caliperMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const leatherMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const headlightMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const taillightMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const wheelsRef = useRef<THREE.Object3D[]>([]);
  const steeringRef = useRef<THREE.Object3D | null>(null);
  const frontSteerPivotsRef = useRef<THREE.Group[]>([]);

  useEffect(() => {
    let active = true;
    const loader = new GLTFLoader();
    loader.setDRACOLoader(getSharedDracoLoader());

    const texLoader = new THREE.TextureLoader();
    const shadowTex = texLoader.load('/models/ferrari_ao.png', () => {
      if (active) onLoaded?.();
    });
    shadowTex.colorSpace = THREE.SRGBColorSpace;
    setAoTexture(shadowTex);

    loader
      .loadAsync('/models/ferrari-458.glb')
      .then((gltf) => {
        if (!active) {
          disposeObject3D(gltf.scene);
          return;
        }

        const car = gltf.scene;
        const wrapper = new THREE.Group();
        wrapper.name = 'ferrari-458-real-glb';

        // Create dedicated physical automotive materials
        const bodyMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#b91c1c'),
          metalness: 0.86,
          roughness: 0.2,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          envMapIntensity: 1.75,
        });

        const glassMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#18202c'),
          metalness: 0.12,
          roughness: 0.05,
          transmission: isSoftwareGl ? 0 : 0.65,
          transparent: true,
          opacity: isSoftwareGl ? 0.56 : 0.88,
          ior: 1.52,
          thickness: 0.12,
          envMapIntensity: 1.35,
        });

        const rimMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color('#9aa3b2'),
          metalness: 0.86,
          roughness: 0.24,
          envMapIntensity: 1.15,
        });

        const caliperMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color('#eab308'),
          metalness: 0.45,
          roughness: 0.28,
          envMapIntensity: 1.2,
        });

        const leatherMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color('#1f2128'),
          metalness: 0.04,
          roughness: 0.62,
          envMapIntensity: 0.6,
        });

        const headlightMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color('#f8fafc'),
          emissive: new THREE.Color('#eef6ff'),
          emissiveIntensity: 2.2,
          roughness: 0.1,
          metalness: 0.2,
        });

        const taillightMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color('#991b1b'),
          emissive: new THREE.Color('#ef4444'),
          emissiveIntensity: 1.9,
          roughness: 0.15,
          metalness: 0.1,
        });

        bodyMatRef.current = bodyMat;
        glassMatRef.current = glassMat;
        rimMatRef.current = rimMat;
        caliperMatRef.current = caliperMat;
        leatherMatRef.current = leatherMat;
        headlightMatRef.current = headlightMat;
        taillightMatRef.current = taillightMat;

        const wheels: THREE.Object3D[] = [];
        const wheelNames = new Set(['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr']);
        const rimNames = new Set(['rim_fl', 'rim_fr', 'rim_rl', 'rim_rr']);

        car.traverse((obj) => {
          if (wheelNames.has(obj.name)) {
            wheels.push(obj);
          }
          if (obj.name === 'steering_wheel') {
            steeringRef.current = obj;
          }

          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;

            const matName = !Array.isArray(mesh.material) ? mesh.material?.name ?? '' : '';
            const nodeName = mesh.name.toLowerCase();

            if (nodeName === 'body' || matName === 'Body_Color') {
              mesh.material = bodyMat;
            } else if (nodeName === 'glass' || matName === 'Glass_Gray') {
              mesh.material = glassMat;
            } else if (rimNames.has(nodeName) || nodeName.startsWith('rim_') || matName === 'metal_gray') {
              mesh.material = rimMat;
            } else if (nodeName === 'brakes' || nodeName === 'brake' || matName === 'Ferrari_Yellow') {
              mesh.material = caliperMat;
            } else if (matName === 'Leather' || matName === 'Leather_red' || nodeName === 'leather') {
              mesh.material = leatherMat;
            } else if (nodeName === 'lights' || nodeName === 'leds' || matName === 'Projector_Glass') {
              mesh.material = headlightMat;
            } else if (nodeName === 'lights_red' || matName === 'Taillight_Glass') {
              mesh.material = taillightMat;
            } else if (!Array.isArray(mesh.material) && mesh.material) {
              const std = mesh.material as THREE.MeshStandardMaterial;
              if ('envMapIntensity' in std) {
                std.envMapIntensity = 1.35;
              }
            }
          }
        });

        wheelsRef.current = wheels;
        frontSteerPivotsRef.current = [];

        // Normalize car scale (~4.35m studio hero envelope), rotate front toward +Z for hero 3/4 camera, flush at y=0
        car.rotation.y = Math.PI;
        wrapper.add(car);

        const box = new THREE.Box3().setFromObject(car);
        const size = new THREE.Vector3();
        box.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const scale = 4.35 / maxDim;
        car.scale.multiplyScalar(scale);

        const scaledBox = new THREE.Box3().setFromObject(car);
        const scaledCenter = new THREE.Vector3();
        scaledBox.getCenter(scaledCenter);
        car.position.x -= scaledCenter.x;
        car.position.z -= scaledCenter.z;
        car.position.y -= scaledBox.min.y;

        const stats = countGeometryStats(car);
        onModelStats?.(stats);
        setSceneRoot(wrapper);
        onLoaded?.();
      })
      .catch(() => {
        // Silent fallback handled by parent
      });

    return () => {
      active = false;
      shadowTex.dispose();
      bodyMatRef.current?.dispose();
      glassMatRef.current?.dispose();
      rimMatRef.current?.dispose();
      caliperMatRef.current?.dispose();
      leatherMatRef.current?.dispose();
      headlightMatRef.current?.dispose();
      taillightMatRef.current?.dispose();
    };
  }, [isSoftwareGl, onLoaded, onModelStats]);

  // Clean up loaded GLB scene when unmounting
  useEffect(() => {
    return () => {
      disposeObject3D(sceneRoot);
    };
  }, [sceneRoot]);

  // Live reactive material & finish updates without reloading the GLB
  useEffect(() => {
    const paint = getPaintPbrParams(material, interactive);
    if (bodyMatRef.current) {
      bodyMatRef.current.color.set(material.color || '#b91c1c');
      bodyMatRef.current.metalness = paint.metalness;
      bodyMatRef.current.roughness = paint.roughness;
      bodyMatRef.current.clearcoat = paint.clearcoat;
      bodyMatRef.current.clearcoatRoughness = paint.clearcoatRoughness;
      bodyMatRef.current.envMapIntensity = paint.envMapIntensity;
      bodyMatRef.current.needsUpdate = true;
    }

    const rimKey = interactive?.wheelFinish ?? 'silver';
    const rimSpec = RIM_FINISH_SPECS[rimKey] ?? RIM_FINISH_SPECS.silver;
    if (rimMatRef.current) {
      rimMatRef.current.color.set(rimSpec.color);
      rimMatRef.current.metalness = rimSpec.metalness;
      rimMatRef.current.roughness = rimSpec.roughness;
      rimMatRef.current.needsUpdate = true;
    }

    if (caliperMatRef.current) {
      caliperMatRef.current.color.set(interactive?.caliperColor || '#eab308');
      caliperMatRef.current.needsUpdate = true;
    }

    if (leatherMatRef.current) {
      leatherMatRef.current.color.set(interactive?.interiorColor || '#1f2128');
      leatherMatRef.current.needsUpdate = true;
    }

    const lightsOn = interactive?.headlightsOn ?? true;
    if (headlightMatRef.current) {
      headlightMatRef.current.emissiveIntensity = lightsOn ? 2.4 : 0.05;
      headlightMatRef.current.needsUpdate = true;
    }
    if (taillightMatRef.current) {
      taillightMatRef.current.emissiveIntensity = lightsOn ? 2.1 : 0.1;
      taillightMatRef.current.needsUpdate = true;
    }

    // Apply steering angle to cockpit steering wheel
    const steer = interactive?.steerAngle ?? 0;
    if (steeringRef.current) {
      steeringRef.current.rotation.z = steer * 1.8;
    }

    onLoaded?.();
  }, [sceneRoot, material, interactive, onLoaded]);

  // Smooth wheel rotation in drive/spin mode
  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const spinning = interactive?.wheelsSpinning ?? false;
    const steer = interactive?.steerAngle ?? 0;

    for (const wheel of wheelsRef.current) {
      if (spinning && !isSoftwareGl) {
        wheel.rotation.x -= dt * 6.5;
      }
      if (wheel.name === 'wheel_fl' || wheel.name === 'wheel_fr') {
        wheel.rotation.y = THREE.MathUtils.damp(wheel.rotation.y, steer, 8, dt);
      }
    }
  });

  if (!sceneRoot) return null;

  return (
    <group name="ferrari-458-stage-assembly">
      <primitive object={sceneRoot} />
      {/* Soft feathered oval contact shadow + official Ferrari baked AO map */}
      <mesh
        position={[0, 0.004, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={1}
        userData={{ isContactShadow: true }}
      >
        <planeGeometry args={[2.86, 5.68]} />
        <meshBasicMaterial map={softShadowTex} transparent opacity={0.88} depthWrite={false} />
      </mesh>
      {aoTexture && (
        <mesh
          position={[0, 0.007, 0]}
          rotation={[-Math.PI / 2, 0, Math.PI]}
          renderOrder={2}
          userData={{ isContactShadow: true }}
        >
          <planeGeometry args={[2.62, 5.38]} />
          <meshBasicMaterial
            map={aoTexture}
            blending={THREE.MultiplyBlending}
            premultipliedAlpha
            transparent
            opacity={0.94}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}

/**
 * Real GT Classic Rally Coupé GLB (Draco-compressed chassis + 4 alloy wheels, MIT)
 * hosted locally at /models/gt-rally-chassis.glb & /models/gt-rally-wheel.glb.
 */
export function GtClassicRallyModel({
  material,
  interactive,
  isSoftwareGl,
  onLoaded,
  onModelStats,
}: RealCarProps) {
  const [sceneRoot, setSceneRoot] = useState<THREE.Group | null>(null);
  const bodyMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const accentMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const headlightMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const brakeLightMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const wheelGroupsRef = useRef<THREE.Object3D[]>([]);

  const wheelPositions = useMemo<[number, number, number, boolean][]>(
    () => [
      [-0.86, 0.36, 1.24, false],
      [0.86, 0.36, 1.24, true],
      [-0.86, 0.36, -1.2, false],
      [0.86, 0.36, -1.2, true],
    ],
    [],
  );
  const softShadowTex = useMemo(() => createSoftOvalShadowTexture(), []);

  useEffect(() => {
    return () => {
      softShadowTex.dispose();
    };
  }, [softShadowTex]);

  useEffect(() => {
    let active = true;
    const loader = new GLTFLoader();
    loader.setDRACOLoader(getSharedDracoLoader());

    Promise.all([
      loader.loadAsync('/models/gt-rally-chassis.glb'),
      loader.loadAsync('/models/gt-rally-wheel.glb'),
    ])
      .then(([chassisGltf, wheelGltf]) => {
        if (!active) {
          disposeObject3D(chassisGltf.scene);
          disposeObject3D(wheelGltf.scene);
          return;
        }

        const assembly = new THREE.Group();
        assembly.name = 'gt-classic-rally-assembly';

        const bodyMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#1e3a8a'),
          metalness: 0.84,
          roughness: 0.22,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
          envMapIntensity: 1.7,
        });

        const accentMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#f8fafc'),
          metalness: 0.35,
          roughness: 0.22,
          clearcoat: 1.0,
          clearcoatRoughness: 0.06,
          envMapIntensity: 1.4,
        });

        const glassMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#cbd5e1'),
          metalness: 0.15,
          roughness: 0.05,
          transmission: isSoftwareGl ? 0 : 0.82,
          transparent: true,
          opacity: isSoftwareGl ? 0.48 : 1.0,
          ior: 1.5,
          envMapIntensity: 1.85,
        });

        const headlightMat = new THREE.MeshStandardMaterial({
          color: '#ffffff',
          emissive: '#fef3c7',
          emissiveIntensity: 2.3,
          roughness: 0.12,
        });

        const brakeLightMat = new THREE.MeshStandardMaterial({
          color: '#991b1b',
          emissive: '#ef4444',
          emissiveIntensity: 1.9,
          roughness: 0.18,
        });

        bodyMatRef.current = bodyMat;
        accentMatRef.current = accentMat;
        headlightMatRef.current = headlightMat;
        brakeLightMatRef.current = brakeLightMat;

        const chassis = chassisGltf.scene;
        chassis.position.set(0, 0.62, 0);

        chassis.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            const matName = !Array.isArray(mesh.material) ? mesh.material?.name ?? '' : '';
            if (matName === 'BodyPaint') {
              mesh.material = bodyMat;
            } else if (matName === 'BodyPaint_Accent') {
              mesh.material = accentMat;
            } else if (matName === 'Glass') {
              mesh.material = glassMat;
            } else if (matName === 'HeadLight') {
              mesh.material = headlightMat;
            } else if (matName.startsWith('BrakeLight')) {
              mesh.material = brakeLightMat;
            } else if (!Array.isArray(mesh.material) && mesh.material) {
              const std = mesh.material as THREE.MeshStandardMaterial;
              if ('envMapIntensity' in std) std.envMapIntensity = 1.4;
            }
          }
        });
        assembly.add(chassis);

        // Mount 4 wheels from gt-rally-wheel.glb
        const mountedWheels: THREE.Object3D[] = [];
        wheelPositions.forEach(([x, y, z, flip], i) => {
          const wPivot = new THREE.Group();
          wPivot.name = `gt-wheel-${i}`;
          wPivot.position.set(x, y, z);
          const wClone = wheelGltf.scene.clone(true);
          if (flip) wClone.rotation.y = Math.PI;
          wClone.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const m = child as THREE.Mesh;
              m.castShadow = true;
              m.receiveShadow = true;
            }
          });
          wPivot.add(wClone);
          assembly.add(wPivot);
          mountedWheels.push(wPivot);
        });
        wheelGroupsRef.current = mountedWheels;
        disposeObject3D(wheelGltf.scene);

        // Normalize scale & ground cleanly at y = 0
        const wrapper = new THREE.Group();
        wrapper.name = 'gt-classic-rally-root';
        wrapper.add(assembly);

        const box = new THREE.Box3().setFromObject(assembly);
        const size = new THREE.Vector3();
        box.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const scale = 3.65 / maxDim;
        assembly.scale.multiplyScalar(scale);

        const scaledBox = new THREE.Box3().setFromObject(assembly);
        const scaledCenter = new THREE.Vector3();
        scaledBox.getCenter(scaledCenter);
        assembly.position.x -= scaledCenter.x;
        assembly.position.z -= scaledCenter.z;
        assembly.position.y -= scaledBox.min.y;

        onModelStats?.(countGeometryStats(assembly));
        setSceneRoot(wrapper);
        onLoaded?.();
      })
      .catch(() => {
        // Handled cleanly
      });

    return () => {
      active = false;
      bodyMatRef.current?.dispose();
      accentMatRef.current?.dispose();
      headlightMatRef.current?.dispose();
      brakeLightMatRef.current?.dispose();
    };
  }, [isSoftwareGl, onLoaded, onModelStats, wheelPositions]);

  useEffect(() => {
    return () => {
      disposeObject3D(sceneRoot);
    };
  }, [sceneRoot]);

  useEffect(() => {
    const paint = getPaintPbrParams(material, interactive);
    if (bodyMatRef.current) {
      bodyMatRef.current.color.set(material.color || '#1e3a8a');
      bodyMatRef.current.metalness = paint.metalness;
      bodyMatRef.current.roughness = paint.roughness;
      bodyMatRef.current.clearcoat = paint.clearcoat;
      bodyMatRef.current.clearcoatRoughness = paint.clearcoatRoughness;
      bodyMatRef.current.envMapIntensity = paint.envMapIntensity;
      bodyMatRef.current.needsUpdate = true;
    }
    if (accentMatRef.current) {
      accentMatRef.current.color.set(material.accentColor || '#f8fafc');
      accentMatRef.current.needsUpdate = true;
    }
    const lightsOn = interactive?.headlightsOn ?? true;
    if (headlightMatRef.current) {
      headlightMatRef.current.emissiveIntensity = lightsOn ? 2.4 : 0.08;
      headlightMatRef.current.needsUpdate = true;
    }
    if (brakeLightMatRef.current) {
      brakeLightMatRef.current.emissiveIntensity = lightsOn ? 2.0 : 0.1;
      brakeLightMatRef.current.needsUpdate = true;
    }
    onLoaded?.();
  }, [sceneRoot, material, interactive, onLoaded]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const spinning = interactive?.wheelsSpinning ?? false;
    const steer = interactive?.steerAngle ?? 0;

    wheelGroupsRef.current.forEach((w, idx) => {
      if (spinning && !isSoftwareGl) {
        w.rotation.x += dt * 6.5;
      }
      if (idx === 0 || idx === 1) {
        w.rotation.y = THREE.MathUtils.damp(w.rotation.y, steer, 8, dt);
      }
    });
  });

  if (!sceneRoot) return null;
  return (
    <group name="gt-classic-stage-assembly" rotation={[0, -0.58, 0]}>
      <primitive object={sceneRoot} />
      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <planeGeometry args={[2.4, 4.6]} />
        <meshBasicMaterial map={softShadowTex} transparent opacity={0.82} depthWrite={false} />
      </mesh>
    </group>
  );
}
