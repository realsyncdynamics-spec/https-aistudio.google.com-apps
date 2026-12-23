import { useEffect, useMemo, useState } from 'react';
import { MeshTransmissionMaterial } from '@react-three/drei';
import * as THREE from 'three';
import type {
  InteractiveProduct3D,
  Material3DConfig,
  Model3DType,
  Supported3DFormat,
} from '../../types/schema';
import { createBrushedMetalTexture, createFallbackScreenTexture } from './webglDetect';
import {
  ArchitectureVillaModel,
  ArtisanTableModel,
  AutomotiveCoupeModel,
  IndustrialTurbineModel,
  LuxuryChronographModel,
} from './RealWorldModels';
import { Ferrari458Model, GtClassicRallyModel } from './RealCarModels';
import { disposeObject3D, loadMultiFormat3DModel } from '../../utils/modelLoader';

interface ModelProps {
  modelType: Model3DType;
  material: Material3DConfig;
  interactive?: InteractiveProduct3D;
  screenImageUrl?: string;
  customModelUrl?: string;
  customModelFormat?: Supported3DFormat;
  overrideImportedMaterial?: boolean;
  isSoftwareGl: boolean;
  maxAnisotropy: number;
  onModelStats?: (stats: { meshCount: number; triangleCount: number }) => void;
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  s.moveTo(x + radius, y);
  s.lineTo(x + width - radius, y);
  s.quadraticCurveTo(x + width, y, x + width, y + radius);
  s.lineTo(x + width, y + height - radius);
  s.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  s.lineTo(x + radius, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - radius);
  s.lineTo(x, y + radius);
  s.quadraticCurveTo(x, y, x + radius, y);
  return s;
}

function useScreenTexture(
  screenImageUrl: string | undefined,
  accentColor: string,
  maxAnisotropy: number,
  targetAspect: number,
  onLoaded?: () => void,
) {
  const fallbackTex = useMemo(
    () => createFallbackScreenTexture(accentColor),
    [accentColor],
  );

  const loadedTex = useMemo(() => {
    if (!screenImageUrl) return null;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    const tex = loader.load(screenImageUrl, (loaded) => {
      const img = loaded.image as { width?: number; height?: number } | undefined;
      if (img && img.width && img.height && targetAspect > 0) {
        const imgAspect = img.width / img.height;
        loaded.wrapS = THREE.ClampToEdgeWrapping;
        loaded.wrapT = THREE.ClampToEdgeWrapping;
        if (imgAspect > targetAspect) {
          // Image is wider than screen plane: crop horizontally
          const scaleX = targetAspect / imgAspect;
          loaded.repeat.set(scaleX, 1);
          loaded.offset.set((1 - scaleX) / 2, 0);
        } else {
          // Image is taller than screen plane: crop vertically
          const scaleY = imgAspect / targetAspect;
          loaded.repeat.set(1, scaleY);
          loaded.offset.set(0, (1 - scaleY) / 2);
        }
        loaded.needsUpdate = true;
      }
      onLoaded?.();
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }, [screenImageUrl, maxAnisotropy, targetAspect, onLoaded]);

  useEffect(() => {
    return () => {
      fallbackTex.dispose();
    };
  }, [fallbackTex]);

  useEffect(() => {
    return () => {
      loadedTex?.dispose();
    };
  }, [loadedTex]);

  return loadedTex ?? fallbackTex;
}

/**
 * 1. Composite 6-Part Optical Glass Torus Sculpture
 */
function GlassTorusSculpture({
  material: m,
  isSoftwareGl,
  brushedTex,
}: {
  material: Material3DConfig;
  isSoftwareGl: boolean;
  brushedTex: THREE.CanvasTexture;
}) {
  const useTransmission = !isSoftwareGl && m.transmission > 0.15;

  return (
    <group name="glass-torus-sculpture">
      {/* Primary silhouette: sculpted torus knot */}
      <mesh castShadow receiveShadow>
        <torusKnotGeometry args={[0.88, 0.27, 112, 24]} />
        {useTransmission ? (
          <MeshTransmissionMaterial
            color={m.color}
            roughness={m.roughness}
            metalness={m.metalness * 0.35}
            transmission={m.transmission}
            ior={m.ior}
            thickness={1.4}
            chromaticAberration={0.04}
            anisotropy={0.2}
            samples={4}
            resolution={256}
          />
        ) : (
          <meshPhysicalMaterial
            color={m.color}
            roughness={Math.max(0.06, m.roughness)}
            metalness={m.metalness}
            ior={m.ior}
            clearcoat={1}
            clearcoatRoughness={0.08}
            transparent={m.transmission > 0.35}
            opacity={m.transmission > 0.35 ? Math.max(0.48, 1 - m.transmission * 0.45) : 1}
            emissive={m.emissive}
            emissiveIntensity={m.emissiveIntensity}
          />
        )}
      </mesh>

      {/* Secondary read: precision machined outer gyroscope ring */}
      <mesh rotation={[Math.PI / 3.2, 0.35, 0.15]} castShadow>
        <torusGeometry args={[1.48, 0.036, 18, 72]} />
        <meshStandardMaterial
          color={m.accentColor}
          roughness={Math.min(0.85, m.roughness + 0.28)}
          metalness={0.92}
          bumpMap={brushedTex}
          bumpScale={0.008}
        />
      </mesh>

      {/* Secondary read: orthogonal stabilizer arc */}
      <mesh rotation={[-Math.PI / 2.6, -0.5, 0.4]}>
        <torusGeometry args={[1.32, 0.02, 14, 64]} />
        <meshStandardMaterial
          color="#d4d4d8"
          roughness={0.35}
          metalness={0.88}
        />
      </mesh>

      {/* Accent detail: inner faceted crystal core */}
      <mesh scale={0.44}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color={m.accentColor}
          roughness={0.18}
          metalness={0.75}
          emissive={m.emissive}
          emissiveIntensity={m.emissiveIntensity + 0.25}
        />
      </mesh>

      {/* Accent detail: 2 orbital counterweight nodes */}
      <mesh position={[1.48, 0.0, 0]} rotation={[Math.PI / 3.2, 0.35, 0.15]}>
        <sphereGeometry args={[0.09, 20, 20]} />
        <meshStandardMaterial color={m.accentColor} roughness={0.22} metalness={0.95} />
      </mesh>
      <mesh position={[-1.3, 0.55, 0.35]}>
        <sphereGeometry args={[0.065, 18, 18]} />
        <meshStandardMaterial
          color="#ffffff"
          roughness={0.15}
          metalness={0.4}
          emissive={m.color}
          emissiveIntensity={0.35}
        />
      </mesh>
    </group>
  );
}

/**
 * 2. Composite 8-Part Chamfered 3D Smartphone Mockup with 3D-Textur-Bridge Screen
 */
function SmartphoneMockup({
  material: m,
  screenTexture,
  brushedTex,
}: {
  material: Material3DConfig;
  screenTexture: THREE.Texture;
  brushedTex: THREE.CanvasTexture;
}) {
  const chassisGeometry = useMemo(() => {
    const shape = createRoundedRectShape(1.42, 2.86, 0.2);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.022,
      bevelSegments: 4,
      curveSegments: 16,
    });
    geo.center();
    return geo;
  }, []);

  const bezelGeometry = useMemo(() => {
    const shape = createRoundedRectShape(1.34, 2.76, 0.16);
    return new THREE.ShapeGeometry(shape, 16);
  }, []);

  useEffect(() => {
    return () => {
      chassisGeometry.dispose();
      bezelGeometry.dispose();
    };
  }, [chassisGeometry, bezelGeometry]);

  return (
    <group name="smartphone-mockup" rotation={[0.06, -0.22, 0.02]}>
      {/* Primary silhouette: beveled titanium frame */}
      <mesh geometry={chassisGeometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={m.color}
          roughness={m.roughness}
          metalness={Math.max(0.55, m.metalness)}
          clearcoat={0.5}
          bumpMap={brushedTex}
          bumpScale={0.005}
        />
      </mesh>

      {/* Secondary read: front obsidian glass bezel */}
      <mesh geometry={bezelGeometry} position={[0, 0, 0.088]}>
        <meshStandardMaterial color="#09090b" roughness={0.12} metalness={0.2} />
      </mesh>

      {/* Active 3D-Textur-Bridge screen surface */}
      <mesh position={[0, 0, 0.092]}>
        <planeGeometry args={[1.22, 2.58]} />
        <meshStandardMaterial
          color="#ffffff"
          map={screenTexture}
          roughness={0.16}
          metalness={0.04}
          emissive="#ffffff"
          emissiveMap={screenTexture}
          emissiveIntensity={0.22}
        />
      </mesh>

      {/* Accent detail: front sensor pill */}
      <mesh position={[0, 1.18, 0.096]} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.032, 0.22, 8, 12]} />
        <meshStandardMaterial color="#050507" roughness={0.1} metalness={0.1} />
      </mesh>

      {/* Secondary read: rear camera plateau */}
      <mesh position={[0.28, 0.88, -0.095]}>
        <boxGeometry args={[0.56, 0.62, 0.05]} />
        <meshStandardMaterial
          color={m.color}
          roughness={Math.min(0.9, m.roughness + 0.3)}
          metalness={0.65}
        />
      </mesh>

      {/* Accent detail: triple lens rings */}
      {[
        [0.14, 1.02],
        [0.42, 0.88],
        [0.14, 0.74],
      ].map(([x, y], i) => (
        <mesh key={i} position={[x, y, -0.128]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.04, 24]} />
          <meshStandardMaterial color={m.accentColor} roughness={0.18} metalness={0.95} />
        </mesh>
      ))}

      {/* Accent detail: side tactile action button */}
      <mesh position={[0.745, 0.42, 0]}>
        <boxGeometry args={[0.03, 0.36, 0.05]} />
        <meshStandardMaterial color={m.accentColor} roughness={0.28} metalness={0.9} />
      </mesh>
    </group>
  );
}

/**
 * 3. Composite 8-Part Machined Unibody 3D Studio Laptop Mockup
 */
function LaptopMockup({
  material: m,
  screenTexture,
  brushedTex,
}: {
  material: Material3DConfig;
  screenTexture: THREE.Texture;
  brushedTex: THREE.CanvasTexture;
}) {
  const baseGeo = useMemo(() => {
    const shape = createRoundedRectShape(2.96, 1.92, 0.12);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 3,
      curveSegments: 12,
    });
    geo.rotateX(Math.PI / 2);
    geo.center();
    return geo;
  }, []);

  const lidGeo = useMemo(() => {
    const shape = createRoundedRectShape(2.94, 1.84, 0.1);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 3,
      curveSegments: 12,
    });
    geo.center();
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      baseGeo.dispose();
      lidGeo.dispose();
    };
  }, [baseGeo, lidGeo]);

  return (
    <group name="laptop-mockup" position={[0, -0.15, 0]} rotation={[0.14, -0.26, 0]}>
      {/* Primary silhouette: machined unibody base */}
      <mesh geometry={baseGeo} position={[0, -0.62, 0.46]} castShadow receiveShadow>
        <meshStandardMaterial
          color={m.color}
          roughness={Math.min(0.85, m.roughness + 0.12)}
          metalness={Math.max(0.65, m.metalness)}
          bumpMap={brushedTex}
          bumpScale={0.006}
        />
      </mesh>

      {/* Secondary read: recessed matte keyboard deck */}
      <mesh position={[0, -0.562, 0.24]}>
        <boxGeometry args={[2.46, 0.018, 0.96]} />
        <meshStandardMaterial color="#18181b" roughness={0.78} metalness={0.12} />
      </mesh>

      {/* Accent detail: glass trackpad inlay */}
      <mesh position={[0, -0.562, 1.04]}>
        <boxGeometry args={[0.92, 0.014, 0.52]} />
        <meshStandardMaterial color="#27272a" roughness={0.22} metalness={0.35} />
      </mesh>

      {/* Secondary read: precision hinge barrel */}
      <mesh position={[0, -0.56, -0.44]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.042, 0.042, 2.2, 20]} />
        <meshStandardMaterial color="#18181b" roughness={0.5} metalness={0.6} />
      </mesh>

      {/* Display Lid Group tilted gracefully at 105° */}
      <group position={[0, 0.34, -0.52]} rotation={[-0.14, 0, 0]}>
        <mesh geometry={lidGeo} castShadow receiveShadow>
          <meshStandardMaterial
            color={m.color}
            roughness={m.roughness}
            metalness={Math.max(0.7, m.metalness)}
            bumpMap={brushedTex}
            bumpScale={0.004}
          />
        </mesh>

        {/* Front glass bezel */}
        <mesh position={[0, 0, 0.041]}>
          <planeGeometry args={[2.82, 1.72]} />
          <meshStandardMaterial color="#09090b" roughness={0.12} metalness={0.2} />
        </mesh>

        {/* Active 16:9 3D-Textur-Bridge screen */}
        <mesh position={[0, 0.02, 0.046]}>
          <planeGeometry args={[2.64, 1.54]} />
          <meshStandardMaterial
            color="#ffffff"
            map={screenTexture}
            roughness={0.16}
            metalness={0.05}
            emissive="#ffffff"
            emissiveMap={screenTexture}
            emissiveIntensity={0.25}
          />
        </mesh>

        {/* Accent stripe along hinge lip */}
        <mesh position={[0, -0.82, 0.046]}>
          <boxGeometry args={[0.64, 0.022, 0.01]} />
          <meshStandardMaterial
            color={m.accentColor}
            roughness={0.25}
            metalness={0.8}
            emissive={m.accentColor}
            emissiveIntensity={0.3}
          />
        </mesh>
      </group>
    </group>
  );
}

/**
 * 4. Composite 6-Part Architectural Floating 3D Display Panel (3D-Textur-Bridge Showcase)
 */
function FloatingPanelMockup({
  material: m,
  screenTexture,
  brushedTex,
}: {
  material: Material3DConfig;
  screenTexture: THREE.Texture;
  brushedTex: THREE.CanvasTexture;
}) {
  const frameGeo = useMemo(() => {
    const shape = createRoundedRectShape(2.96, 1.88, 0.14);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 4,
      curveSegments: 14,
    });
    geo.center();
    return geo;
  }, []);

  useEffect(() => {
    return () => frameGeo.dispose();
  }, [frameGeo]);

  return (
    <group name="floating-panel" rotation={[0.04, -0.18, 0]}>
      {/* Primary silhouette: beveled dark metallic frame */}
      <mesh geometry={frameGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={m.color}
          roughness={m.roughness}
          metalness={Math.max(0.55, m.metalness)}
          clearcoat={0.4}
          bumpMap={brushedTex}
          bumpScale={0.005}
        />
      </mesh>

      {/* Active 3D-Textur-Bridge display screen */}
      <mesh position={[0, 0, 0.074]}>
        <planeGeometry args={[2.72, 1.64]} />
        <meshStandardMaterial
          color="#ffffff"
          map={screenTexture}
          roughness={0.14}
          metalness={0.04}
          emissive="#ffffff"
          emissiveMap={screenTexture}
          emissiveIntensity={0.28}
        />
      </mesh>

      {/* Secondary read: 4 machined corner standoffs */}
      {[
        [-1.38, 0.84],
        [1.38, 0.84],
        [-1.38, -0.84],
        [1.38, -0.84],
      ].map(([x, y], i) => (
        <mesh key={i} position={[x, y, 0.07]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.05, 16]} />
          <meshStandardMaterial color={m.accentColor} roughness={0.2} metalness={0.95} />
        </mesh>
      ))}

      {/* Accent detail: rear architectural mounting spine */}
      <mesh position={[0, 0, -0.11]}>
        <boxGeometry args={[0.42, 1.48, 0.08]} />
        <meshStandardMaterial color="#18181b" roughness={0.62} metalness={0.45} />
      </mesh>
    </group>
  );
}

/**
 * 5. Composite 7-Part Kinetic Sculpture (Lathe monolith + Tube ribbon + orbital counterweights)
 */
function KineticSculpture({
  material: m,
  brushedTex,
}: {
  material: Material3DConfig;
  brushedTex: THREE.CanvasTexture;
}) {
  const { latheGeo, ribbonGeo } = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, -1.1),
      new THREE.Vector2(0.56, -1.06),
      new THREE.Vector2(0.42, -0.65),
      new THREE.Vector2(0.24, -0.1),
      new THREE.Vector2(0.46, 0.42),
      new THREE.Vector2(0.32, 0.88),
      new THREE.Vector2(0.0, 1.08),
    ];
    const lGeo = new THREE.LatheGeometry(pts, 40);

    const curvePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      curvePts.push(
        new THREE.Vector3(
          Math.cos(a) * 1.15,
          Math.sin(a * 2) * 0.58,
          Math.sin(a) * 1.15,
        ),
      );
    }
    const curve = new THREE.CatmullRomCurve3(curvePts, true);
    const rGeo = new THREE.TubeGeometry(curve, 96, 0.068, 16, true);
    return { latheGeo: lGeo, ribbonGeo: rGeo };
  }, []);

  useEffect(() => {
    return () => {
      latheGeo.dispose();
      ribbonGeo.dispose();
    };
  }, [latheGeo, ribbonGeo]);

  return (
    <group name="kinetic-sculpture">
      {/* Primary silhouette: sculpted architectural lathe core */}
      <mesh geometry={latheGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={m.color}
          roughness={m.roughness}
          metalness={m.metalness}
          clearcoat={0.7}
          emissive={m.emissive}
          emissiveIntensity={m.emissiveIntensity}
          bumpMap={brushedTex}
          bumpScale={0.01}
        />
      </mesh>

      {/* Secondary read: continuous twisted orbital tube ribbon */}
      <mesh geometry={ribbonGeo} castShadow>
        <meshStandardMaterial
          color={m.accentColor}
          roughness={Math.min(0.85, m.roughness + 0.25)}
          metalness={0.85}
        />
      </mesh>

      {/* Secondary read: stepped precision base ring */}
      <mesh position={[0, -1.16, 0]}>
        <cylinderGeometry args={[0.88, 0.96, 0.1, 48]} />
        <meshStandardMaterial color="#18181b" roughness={0.65} metalness={0.35} />
      </mesh>

      {/* Accent details: 2 counterweight metallic spheres + tilted halo */}
      <mesh position={[1.15, 0.42, 0.2]}>
        <sphereGeometry args={[0.16, 24, 24]} />
        <meshStandardMaterial color={m.accentColor} roughness={0.14} metalness={0.96} />
      </mesh>
      <mesh position={[-1.08, -0.34, -0.35]}>
        <sphereGeometry args={[0.12, 24, 24]} />
        <meshStandardMaterial
          color={m.color}
          roughness={0.18}
          metalness={0.85}
          emissive={m.emissive}
          emissiveIntensity={m.emissiveIntensity + 0.15}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2.2, 0.25, 0]}>
        <torusGeometry args={[1.42, 0.018, 12, 64]} />
        <meshStandardMaterial color="#a1a1aa" roughness={0.3} metalness={0.9} />
      </mesh>
    </group>
  );
}

/**
 * 6. Dynamic Multi-Format User-Uploaded 3D Model Loader (.GLB/.GLTF/.OBJ/.STL/.FBX)
 */
function MultiFormatImportedModel({
  url,
  format,
  material,
  overrideMaterial,
  onLoaded,
  onModelStats,
}: {
  url: string;
  format: Supported3DFormat;
  material: Material3DConfig;
  overrideMaterial?: boolean;
  onLoaded?: () => void;
  onModelStats?: (stats: { meshCount: number; triangleCount: number }) => void;
}) {
  const [group, setGroup] = useState<THREE.Group | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let loadedGroup: THREE.Group | null = null;
    setFailed(false);

    loadMultiFormat3DModel(url, format, material)
      .then((res) => {
        if (!active) {
          disposeObject3D(res.group);
          return;
        }
        loadedGroup = res.group;
        setGroup(res.group);
        onModelStats?.({ meshCount: res.meshCount, triangleCount: res.triangleCount });
        onLoaded?.();
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      disposeObject3D(loadedGroup);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, format]);

  // Apply optional PBR material override (e.g., car paint re-coloring) when enabled
  useEffect(() => {
    if (!group || !overrideMaterial) return;
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((mat) => {
          if (mat && 'color' in mat) {
            const pbr = mat as THREE.MeshPhysicalMaterial;
            pbr.color?.set(material.color);
            if ('roughness' in pbr) pbr.roughness = material.roughness;
            if ('metalness' in pbr) pbr.metalness = material.metalness;
            if ('clearcoat' in pbr && material.clearcoat !== undefined) {
              pbr.clearcoat = material.clearcoat;
            }
            pbr.needsUpdate = true;
          }
        });
      }
    });
    onLoaded?.();
  }, [group, overrideMaterial, material, onLoaded]);

  if (failed) {
    return (
      <mesh position={[0, 0.7, 0]}>
        <boxGeometry args={[1.2, 1.2, 1.2]} />
        <meshStandardMaterial color="#ef4444" wireframe />
      </mesh>
    );
  }

  if (!group) return null;
  return <primitive object={group} />;
}

export function ProceduralModelSelector({
  modelType,
  material,
  interactive,
  screenImageUrl,
  customModelUrl,
  customModelFormat = 'glb',
  overrideImportedMaterial = false,
  isSoftwareGl,
  maxAnisotropy,
  onTextureReady,
  onModelStats,
}: ModelProps & { onTextureReady?: () => void }) {
  const brushedTex = useMemo(() => createBrushedMetalTexture(), []);
  const targetAspect =
    modelType === 'smartphone-mockup'
      ? 1.22 / 2.58
      : modelType === 'laptop-mockup'
        ? 2.64 / 1.54
        : 2.72 / 1.64;
  const screenTexture = useScreenTexture(
    screenImageUrl,
    material.accentColor,
    maxAnisotropy,
    targetAspect,
    onTextureReady,
  );

  useEffect(() => {
    return () => {
      brushedTex.dispose();
    };
  }, [brushedTex]);

  if (modelType === 'custom-glb' && customModelUrl) {
    return (
      <MultiFormatImportedModel
        url={customModelUrl}
        format={customModelFormat}
        material={material}
        overrideMaterial={overrideImportedMaterial}
        onLoaded={onTextureReady}
        onModelStats={onModelStats}
      />
    );
  }

  switch (modelType) {
    case 'ferrari-458':
      return (
        <Ferrari458Model
          material={material}
          interactive={interactive}
          isSoftwareGl={isSoftwareGl}
          onLoaded={onTextureReady}
          onModelStats={onModelStats}
        />
      );
    case 'gt-classic-rally':
      return (
        <GtClassicRallyModel
          material={material}
          interactive={interactive}
          isSoftwareGl={isSoftwareGl}
          onLoaded={onTextureReady}
          onModelStats={onModelStats}
        />
      );
    case 'automotive-coupe':
      return (
        <AutomotiveCoupeModel
          material={material}
          interactive={interactive}
          isSoftwareGl={isSoftwareGl}
        />
      );
    case 'architecture-villa':
      return <ArchitectureVillaModel material={material} />;
    case 'artisan-table':
      return (
        <ArtisanTableModel
          material={material}
          interactive={interactive}
          maxAnisotropy={maxAnisotropy}
        />
      );
    case 'industrial-turbine':
      return (
        <IndustrialTurbineModel
          material={material}
          interactive={interactive}
          isSoftwareGl={isSoftwareGl}
        />
      );
    case 'luxury-chronograph':
      return (
        <LuxuryChronographModel
          material={material}
          interactive={interactive}
          maxAnisotropy={maxAnisotropy}
          isSoftwareGl={isSoftwareGl}
        />
      );
    case 'smartphone-mockup':
      return (
        <SmartphoneMockup
          material={material}
          screenTexture={screenTexture}
          brushedTex={brushedTex}
        />
      );
    case 'laptop-mockup':
      return (
        <LaptopMockup
          material={material}
          screenTexture={screenTexture}
          brushedTex={brushedTex}
        />
      );
    case 'floating-panel':
      return (
        <FloatingPanelMockup
          material={material}
          screenTexture={screenTexture}
          brushedTex={brushedTex}
        />
      );
    case 'kinetic-sculpture':
      return <KineticSculpture material={material} brushedTex={brushedTex} />;
    case 'glass-torus':
    default:
      return (
        <GlassTorusSculpture
          material={material}
          isSoftwareGl={isSoftwareGl}
          brushedTex={brushedTex}
        />
      );
  }
}
