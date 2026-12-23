import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  OrbitControls,
  Float,
  TransformControls,
  OrthographicCamera,
  PerspectiveCamera,
} from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {
  EnvironmentPreset,
  GraphicsQuality,
  Hotspot3D,
  Scene3DConfig,
  Transform3D,
  TransformGizmoMode,
} from '../../types/schema';
import { computeScrollChoreographyTransform } from '../../utils/schemaUtils';
import { evaluateTimelineAtProgress } from '../../utils/studioCore';
import { computeOptimalCameraFraming, type SubjectBounds } from '../../utils/sceneFramingEngine';
import { loadCustomHdriEnvironment } from '../../utils/modelLoader';
import { ProceduralModelSelector } from './ProceduralModels';
import { ShowroomStage } from './ShowroomStage';
import {
  createContactShadowTexture,
  detectSoftwareWebGL,
  isWebGLAvailable,
} from './webglDetect';

interface Scene3DViewportProps {
  config: Scene3DConfig;
  screenImageUrl?: string;
  scrollProgress: number;
  isPreviewMode: boolean;
  studioMode?: boolean;
  gizmoMode?: TransformGizmoMode;
  showGrid?: boolean;
  showAxes?: boolean;
  graphicsQuality?: GraphicsQuality;
  reducedMotion?: boolean;
  activeHotspotId?: string | null;
  onSelectHotspot?: (id: string | null) => void;
  onTransformChange?: (transform: Transform3D) => void;
  onModelStats?: (stats: { meshCount: number; triangleCount: number }) => void;
  onRegisterCapture?: (captureFn: (() => string | null) | null) => void;
  transparentBackground?: boolean;
  className?: string;
}

const ENV_LIGHTING: Record<
  EnvironmentPreset,
  {
    keyColor: string;
    keyIntensity: number;
    rimColor: string;
    rimIntensity: number;
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    fogColor: string;
  }
> = {
  studio: {
    keyColor: '#fff6ea',
    keyIntensity: 1.45,
    rimColor: '#93c5fd',
    rimIntensity: 0.92,
    hemiSky: '#b6cce8',
    hemiGround: '#0d1017',
    hemiIntensity: 0.42,
    fogColor: '#090b10',
  },
  city: {
    keyColor: '#dbeafe',
    keyIntensity: 1.4,
    rimColor: '#38bdf8',
    rimIntensity: 1.05,
    hemiSky: '#93c5fd',
    hemiGround: '#111320',
    hemiIntensity: 0.45,
    fogColor: '#0b0e18',
  },
  sunset: {
    keyColor: '#fdba74',
    keyIntensity: 1.65,
    rimColor: '#f59e0b',
    rimIntensity: 1.0,
    hemiSky: '#fed7aa',
    hemiGround: '#140f12',
    hemiIntensity: 0.44,
    fogColor: '#110c0e',
  },
  night: {
    keyColor: '#e0e7ff',
    keyIntensity: 1.25,
    rimColor: '#f97316',
    rimIntensity: 1.15,
    hemiSky: '#6366f1',
    hemiGround: '#07080b',
    hemiIntensity: 0.34,
    fogColor: '#07080c',
  },
};

const SHOWROOM_BACKDROPS: Record<
  string,
  { bg: string; fogDensity: number; lightBoost: number; isLight: boolean }
> = {
  'photo-studio': { bg: '#e8ecf2', fogDensity: 0.03, lightBoost: 1.16, isLight: true },
  'furniture-atelier': { bg: '#d7cfc2', fogDensity: 0.032, lightBoost: 1.12, isLight: true },
  'architecture-site': { bg: '#cdd8e4', fogDensity: 0.025, lightBoost: 1.15, isLight: true },
  'automotive-pavilion': { bg: '#07090e', fogDensity: 0.048, lightBoost: 1.0, isLight: false },
  'industrial-hall': { bg: '#11151d', fogDensity: 0.044, lightBoost: 1.05, isLight: false },
};

const GROUNDED_MODELS = new Set([
  'ferrari-458',
  'gt-classic-rally',
  'automotive-coupe',
  'architecture-villa',
  'artisan-table',
  'industrial-turbine',
  'luxury-chronograph',
  'custom-glb',
]);

/**
 * Builds an automotive-grade studio lightbox PMREM environment (elongated overhead
 * softbox strips + side contour panels + studio bounce) on top of RoomEnvironment
 * so clearcoat car paint, chrome, and optical glass get crisp photographic reflections
 * with zero external HDRI file dependencies.
 */
function buildStudioLightboxScene(
  preset: EnvironmentPreset,
  isLightShowroom = false,
): THREE.Scene {
  const envScene = new RoomEnvironment();

  const stripColor =
    preset === 'sunset'
      ? '#ffedd5'
      : preset === 'night'
        ? '#dbeafe'
        : preset === 'city'
          ? '#e0f2fe'
          : '#ffffff';
  const stripIntensity = isLightShowroom ? 2.4 : preset === 'night' ? 2.1 : 2.75;

  const stripMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(stripColor).multiplyScalar(stripIntensity),
  });
  const warmSideMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(preset === 'sunset' ? '#fdba74' : '#f1f5f9').multiplyScalar(
      isLightShowroom ? 1.85 : 1.65,
    ),
  });
  const coolSideMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(preset === 'night' ? '#38bdf8' : '#e2e8f0').multiplyScalar(
      isLightShowroom ? 1.75 : 1.45,
    ),
  });

  // 3 long overhead architectural LED softbox strips along car axis
  const overheadGeo = new THREE.PlaneGeometry(1.1, 14);
  [-2.6, 0, 2.6].forEach((x) => {
    const strip = new THREE.Mesh(overheadGeo, stripMat);
    strip.position.set(x, 6.2, 0);
    strip.rotation.x = Math.PI / 2;
    envScene.add(strip);
  });

  // Left and right horizontal studio contour strips (creates the iconic car shoulder reflection line)
  const sideGeo = new THREE.PlaneGeometry(14, 1.35);
  const leftStrip = new THREE.Mesh(sideGeo, warmSideMat);
  leftStrip.position.set(-7.5, 2.2, 0);
  leftStrip.rotation.y = Math.PI / 2;
  envScene.add(leftStrip);

  const rightStrip = new THREE.Mesh(sideGeo, coolSideMat);
  rightStrip.position.set(7.5, 2.4, 0);
  rightStrip.rotation.y = -Math.PI / 2;
  envScene.add(rightStrip);

  // Front softbox key panel for windshield & hood sheen
  const frontGeo = new THREE.PlaneGeometry(8, 2.2);
  const frontPanel = new THREE.Mesh(frontGeo, warmSideMat);
  frontPanel.position.set(0, 3.2, 7.5);
  frontPanel.rotation.y = Math.PI;
  envScene.add(frontPanel);

  // Bright cyclorama bounce floor for light showrooms so metallic & chrome undersides glow naturally
  if (isLightShowroom) {
    const bounceGeo = new THREE.PlaneGeometry(16, 16);
    const bounceMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(preset === 'sunset' ? '#efe7dc' : '#f1f5f9').multiplyScalar(1.15),
    });
    const bounceFloor = new THREE.Mesh(bounceGeo, bounceMat);
    bounceFloor.position.set(0, -3.5, 0);
    bounceFloor.rotation.x = -Math.PI / 2;
    envScene.add(bounceFloor);
  }

  return envScene;
}

function ProceduralStudioEnvironment({
  preset,
  customHdriUrl,
  lightMultiplier = 1,
  showroomBackdrop,
}: {
  preset: EnvironmentPreset;
  customHdriUrl?: string;
  lightMultiplier?: number;
  showroomBackdrop?: { bg: string; fogDensity: number; lightBoost: number; isLight: boolean };
}) {
  const { gl, scene, invalidate } = useThree();
  const isLightShowroom = showroomBackdrop?.isLight ?? false;

  useEffect(() => {
    let active = true;
    let cleanup: (() => void) | null = null;

    const setupRoom = () => {
      const pmrem = new THREE.PMREMGenerator(gl);
      const studioEnv = buildStudioLightboxScene(preset, isLightShowroom);
      const renderTarget = pmrem.fromScene(studioEnv, 0.03);
      if (!active) {
        renderTarget.dispose();
        studioEnv.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) {
            (o as THREE.Mesh).geometry?.dispose();
            const m = (o as THREE.Mesh).material;
            if (Array.isArray(m)) m.forEach((mat) => mat.dispose());
            else m?.dispose();
          }
        });
        pmrem.dispose();
        return;
      }
      scene.environment = renderTarget.texture;
      invalidate();
      cleanup = () => {
        scene.environment = null;
        renderTarget.dispose();
        studioEnv.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) {
            (o as THREE.Mesh).geometry?.dispose();
            const m = (o as THREE.Mesh).material;
            if (Array.isArray(m)) m.forEach((mat) => mat.dispose());
            else m?.dispose();
          }
        });
        pmrem.dispose();
      };
    };

    if (customHdriUrl) {
      loadCustomHdriEnvironment(customHdriUrl, gl)
        .then(({ envMap, dispose }) => {
          if (!active) {
            dispose();
            return;
          }
          scene.environment = envMap;
          invalidate();
          cleanup = () => {
            scene.environment = null;
            dispose();
          };
        })
        .catch(() => {
          setupRoom();
        });
    } else {
      setupRoom();
    }

    return () => {
      active = false;
      cleanup?.();
    };
  }, [gl, scene, invalidate, preset, customHdriUrl, isLightShowroom]);

  const lights = ENV_LIGHTING[preset] ?? ENV_LIGHTING.studio;
  const fogHex = showroomBackdrop?.bg ?? lights.fogColor;
  const fogDensity = showroomBackdrop?.fogDensity ?? 0.056;
  const effectiveMultiplier = lightMultiplier * (showroomBackdrop?.lightBoost ?? 1);

  return (
    <>
      {showroomBackdrop && <color attach="background" args={[showroomBackdrop.bg]} />}
      <fogExp2 attach="fog" args={[fogHex, fogDensity]} />
      <hemisphereLight
        args={[
          isLightShowroom ? '#ffffff' : lights.hemiSky,
          isLightShowroom ? '#cbd5e1' : lights.hemiGround,
          (isLightShowroom ? 0.72 : lights.hemiIntensity) * effectiveMultiplier,
        ]}
      />
      <directionalLight
        position={[4.8, 6.6, 5.4]}
        intensity={lights.keyIntensity * effectiveMultiplier}
        color={lights.keyColor}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />
      <directionalLight
        position={[-5.2, 2.8, -3.8]}
        intensity={lights.rimIntensity * effectiveMultiplier}
        color={lights.rimColor}
      />
      <directionalLight position={[0, -4, 3]} intensity={isLightShowroom ? 0.55 : 0.42} color="#a1a1aa" />
    </>
  );
}

function ContactShadowDisc({ y }: { y: number }) {
  const shadowTex = useMemo(() => createContactShadowTexture(), []);

  useEffect(() => {
    return () => {
      shadowTex.dispose();
    };
  }, [shadowTex]);

  return (
    <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[2.15, 48]} />
      <meshBasicMaterial
        map={shadowTex}
        transparent
        depthWrite={false}
        opacity={0.68}
      />
    </mesh>
  );
}

function HotspotPins({
  hotspots,
  activeHotspotId,
  onSelectHotspot,
}: {
  hotspots: Hotspot3D[];
  activeHotspotId?: string | null;
  onSelectHotspot?: (id: string | null) => void;
}) {
  if (!hotspots.length) return null;
  return (
    <group name="scene-hotspots">
      {hotspots.map((spot) => {
        const isActive = activeHotspotId === spot.id;
        return (
          <group key={spot.id} position={spot.position}>
            <mesh
              onClick={(e) => {
                e.stopPropagation();
                onSelectHotspot?.(isActive ? null : spot.id);
              }}
            >
              <sphereGeometry args={[isActive ? 0.048 : 0.032, 16, 16]} />
              <meshStandardMaterial
                color={isActive ? '#3b82f6' : '#cbd5e1'}
                emissive={isActive ? '#3b82f6' : '#38bdf8'}
                emissiveIntensity={isActive ? 1.3 : 0.45}
                roughness={0.25}
                metalness={0.2}
                transparent
                opacity={isActive ? 0.95 : 0.72}
              />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.052, 0.068, 24]} />
              <meshBasicMaterial
                color={isActive ? '#60a5fa' : '#e2e8f0'}
                side={THREE.DoubleSide}
                transparent
                opacity={isActive ? 0.85 : 0.32}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

const _camTargetPos = new THREE.Vector3();

function SceneRig({
  config,
  screenImageUrl,
  scrollProgress,
  isSoftwareGl,
  studioMode,
  gizmoMode,
  showGrid,
  showAxes,
  graphicsQuality,
  reducedMotion,
  activeHotspotId,
  onSelectHotspot,
  onTransformChange,
  onModelStats,
  onRegisterCapture,
}: {
  config: Scene3DConfig;
  screenImageUrl?: string;
  scrollProgress: number;
  isSoftwareGl: boolean;
  studioMode: boolean;
  gizmoMode: TransformGizmoMode;
  showGrid: boolean;
  showAxes: boolean;
  graphicsQuality: GraphicsQuality;
  reducedMotion: boolean;
  activeHotspotId?: string | null;
  onSelectHotspot?: (id: string | null) => void;
  onTransformChange?: (transform: Transform3D) => void;
  onModelStats?: (stats: { meshCount: number; triangleCount: number }) => void;
  onRegisterCapture?: (captureFn: (() => string | null) | null) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const modelMeasureRef = useRef<THREE.Group>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const orbitRef = useRef<any>(null);
  const spinOffsetRef = useRef(0);
  const manualOrbitRef = useRef(false);
  const framedDistanceRef = useRef(4.2);
  const [measuredBounds, setMeasuredBounds] = useState<SubjectBounds | null>(null);
  const { gl, scene, camera, size, invalidate } = useThree();
  const maxAnisotropy = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);

  const isGroundedModel = GROUNDED_MODELS.has(config.modelType);
  const showroom = config.showroom ?? 'none';
  const isOrtho = config.cameraProjection === 'orthographic';

  const measureSubjectBounds = useMemo(
    () => () => {
      const root = modelMeasureRef.current;
      if (!root) return;
      root.updateWorldMatrix(true, true);
      const box = new THREE.Box3();
      let hasMesh = false;
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh && !obj.userData?.isContactShadow) {
          box.expandByObject(obj);
          hasMesh = true;
        }
      });
      if (!hasMesh || box.isEmpty()) return;
      const bSize = new THREE.Vector3();
      const bCenter = new THREE.Vector3();
      box.getSize(bSize);
      box.getCenter(bCenter);
      if (bSize.x > 0.05 && bSize.y > 0.05 && bSize.z > 0.05) {
        setMeasuredBounds({
          width: Number(bSize.x.toFixed(3)),
          height: Number(bSize.y.toFixed(3)),
          depth: Number(bSize.z.toFixed(3)),
          centerX: Number(bCenter.x.toFixed(3)),
          centerY: Number(bCenter.y.toFixed(3)),
          centerZ: Number(bCenter.z.toFixed(3)),
        });
      }
    },
    [],
  );

  // Reset measured bounds when switching 3D models and re-measure on next frame
  useEffect(() => {
    setMeasuredBounds(null);
    const id = window.requestAnimationFrame(() => measureSubjectBounds());
    return () => window.cancelAnimationFrame(id);
  }, [config.modelType, config.customModelUrl, measureSubjectBounds]);

  // Register synchronous Render-to-Image snapshot capture handler
  useEffect(() => {
    if (!onRegisterCapture) return;
    onRegisterCapture(() => {
      try {
        gl.render(scene, camera);
        return gl.domElement.toDataURL('image/png');
      } catch {
        return null;
      }
    });
    return () => onRegisterCapture(null);
  }, [gl, scene, camera, onRegisterCapture]);

  // Intelligent product-aware telephoto camera framing based on live bounding box & viewport aspect
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const pose = computeOptimalCameraFraming({
      modelType: config.modelType,
      bounds: measuredBounds,
      aspect,
      preset: config.cameraPreset ?? 'hero',
      cameraZoom: config.cameraZoom || 1,
    });
    framedDistanceRef.current = pose.distance;

    if (!isOrtho && 'fov' in camera) {
      const persp = camera as THREE.PerspectiveCamera;
      if (Math.abs(persp.fov - pose.fov) > 0.1) {
        persp.fov = pose.fov;
        persp.updateProjectionMatrix();
      }
    }
    camera.position.set(pose.position[0], pose.position[1], pose.position[2]);
    camera.lookAt(pose.target[0], pose.target[1], pose.target[2]);
    if (orbitRef.current) {
      orbitRef.current.target.set(pose.target[0], pose.target[1], pose.target[2]);
      orbitRef.current.update();
    }
    manualOrbitRef.current = false;
    invalidate();
  }, [
    config.modelType,
    config.cameraPreset,
    config.cameraProjection,
    config.cameraZoom,
    measuredBounds,
    size.width,
    size.height,
    isOrtho,
    camera,
    invalidate,
  ]);

  // Trigger on-demand render whenever props change
  useEffect(() => {
    invalidate();
  }, [config, screenImageUrl, scrollProgress, gizmoMode, showGrid, showAxes, invalidate]);

  // Evaluate keyframe timeline if keyframes exist and scroll/scrub > 0 or studio playing
  const timelineState = useMemo(() => {
    if (!config.keyframes || config.keyframes.length === 0) return null;
    return evaluateTimelineAtProgress(config.keyframes, scrollProgress);
  }, [config.keyframes, scrollProgress]);

  const effectiveInteractive = useMemo(() => {
    const base = config.interactive;
    if (!timelineState || scrollProgress <= 0.001) return base;
    if (!base) return undefined;
    return {
      ...base,
      explodedAmount:
        base.explodedAmount > 0 ? base.explodedAmount : timelineState.explodedAmount,
    };
  }, [config.interactive, timelineState, scrollProgress]);

  const userTransform = config.transform;

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const g = groupRef.current;
    if (!g) return;

    const target = computeScrollChoreographyTransform(
      config.scrollChoreography,
      config.cameraZoom,
      scrollProgress,
    );

    if (config.autoRotate && !isSoftwareGl && !reducedMotion && gizmoMode === 'none') {
      spinOffsetRef.current += dt * config.autoRotateSpeed * 0.55;
    }

    const basePosX = userTransform?.position[0] ?? 0;
    const basePosY = (userTransform?.position[1] ?? 0) + (isGroundedModel ? 0 : 0.72);
    const basePosZ = userTransform?.position[2] ?? 0;

    const baseRotX = userTransform?.rotation[0] ?? 0;
    const baseRotY = userTransform?.rotation[1] ?? 0;
    const baseRotZ = userTransform?.rotation[2] ?? 0;

    const baseScaleX = userTransform?.scale[0] ?? 1;
    const baseScaleY = userTransform?.scale[1] ?? 1;
    const baseScaleZ = userTransform?.scale[2] ?? 1;

    const timelineRotY =
      timelineState && scrollProgress > 0.001 ? timelineState.rotationY : target.rotationY;

    const desiredRotX = baseRotX + (reducedMotion ? 0 : target.rotationX);
    const desiredRotY = baseRotY + (reducedMotion ? 0 : timelineRotY + spinOffsetRef.current);
    const desiredRotZ = baseRotZ + (reducedMotion ? 0 : target.rotationZ);

    if (gizmoMode === 'none') {
      g.position.set(basePosX, basePosY, basePosZ);
      if (isSoftwareGl || reducedMotion) {
        g.rotation.set(desiredRotX, desiredRotY, desiredRotZ);
        g.scale.set(
          baseScaleX * target.scale,
          baseScaleY * target.scale,
          baseScaleZ * target.scale,
        );
      } else {
        g.rotation.x = THREE.MathUtils.damp(g.rotation.x, desiredRotX, 6, dt);
        g.rotation.y = THREE.MathUtils.damp(g.rotation.y, desiredRotY, 6, dt);
        g.rotation.z = THREE.MathUtils.damp(g.rotation.z, desiredRotZ, 6, dt);
        g.scale.set(
          THREE.MathUtils.damp(g.scale.x, baseScaleX * target.scale, 6, dt),
          THREE.MathUtils.damp(g.scale.y, baseScaleY * target.scale, 6, dt),
          THREE.MathUtils.damp(g.scale.z, baseScaleZ * target.scale, 6, dt),
        );
      }
    }

    // Subtle scroll camera distance update relative to framed hero distance (never pulls away at scroll 0)
    if (!studioMode && !manualOrbitRef.current && !isOrtho && scrollProgress > 0.005) {
      const scrollZoomDelta = config.scrollChoreography.enabled
        ? scrollProgress * config.scrollChoreography.zoomDelta
        : 0;
      const targetDist = Math.max(1.85, framedDistanceRef.current - scrollZoomDelta * 0.55);
      const currentDist = camera.position.length();
      if (currentDist > 0.01) {
        if (isSoftwareGl) {
          camera.position.setLength(targetDist);
        } else {
          camera.position.setLength(THREE.MathUtils.damp(currentDist, targetDist, 5, dt));
        }
      }
    }

    // Smoothly focus active hotspot target if selected
    if (activeHotspotId && orbitRef.current && config.hotspots) {
      const spot = config.hotspots.find((h) => h.id === activeHotspotId);
      if (spot) {
        const tgt = spot.cameraTarget ?? spot.position;
        _camTargetPos.set(tgt[0], tgt[1], tgt[2]);
        orbitRef.current.target.lerp(_camTargetPos, isSoftwareGl ? 1 : Math.min(1, dt * 6));
        orbitRef.current.update();
      }
    }
  });

  const showroomBackdrop = SHOWROOM_BACKDROPS[showroom];

  const subjectGroup = (
    <group
      ref={groupRef}
      position={[
        userTransform?.position[0] ?? 0,
        (userTransform?.position[1] ?? 0) + (isGroundedModel ? 0 : 0.72),
        userTransform?.position[2] ?? 0,
      ]}
    >
      <group ref={modelMeasureRef}>
        <ProceduralModelSelector
          modelType={config.modelType}
          material={config.material}
          interactive={effectiveInteractive}
          screenImageUrl={screenImageUrl}
          customModelUrl={config.customModelUrl}
          customModelFormat={config.customModelFormat}
          overrideImportedMaterial={config.importedMeta?.overrideMaterial}
          isSoftwareGl={isSoftwareGl}
          maxAnisotropy={maxAnisotropy}
          onTextureReady={() => {
            measureSubjectBounds();
            invalidate();
          }}
          onModelStats={(stats) => {
            onModelStats?.(stats);
            window.requestAnimationFrame(() => measureSubjectBounds());
          }}
        />
      </group>
      {config.hotspots && config.hotspots.length > 0 && (
        <HotspotPins
          hotspots={config.hotspots}
          activeHotspotId={activeHotspotId}
          onSelectHotspot={onSelectHotspot}
        />
      )}
    </group>
  );

  const allowFloat =
    !isSoftwareGl &&
    !reducedMotion &&
    !isGroundedModel &&
    showroom === 'none' &&
    config.autoRotate &&
    gizmoMode === 'none';

  return (
    <>
      {isOrtho ? (
        <OrthographicCamera makeDefault position={[4.5, 4.2, 4.5]} zoom={85} near={-40} far={80} />
      ) : (
        <PerspectiveCamera makeDefault position={[3.8, 1.85, 4.4]} fov={38} near={0.1} far={120} />
      )}

      <ProceduralStudioEnvironment
        preset={config.envPreset}
        customHdriUrl={config.customHdriUrl}
        lightMultiplier={timelineState && scrollProgress > 0.001 ? timelineState.lightIntensity : 1}
        showroomBackdrop={showroomBackdrop}
      />

      <ShowroomStage showroom={showroom} showGrid={showGrid} showAxes={showAxes} />

      <Suspense fallback={null}>
        {studioMode && gizmoMode !== 'none' ? (
          <TransformControls
            mode={gizmoMode}
            onMouseDown={() => {
              if (orbitRef.current) orbitRef.current.enabled = false;
            }}
            onMouseUp={() => {
              if (orbitRef.current) orbitRef.current.enabled = true;
              const g = groupRef.current;
              if (g && onTransformChange) {
                onTransformChange({
                  position: [
                    Number(g.position.x.toFixed(2)),
                    Number((g.position.y - (isGroundedModel ? 0 : 0.72)).toFixed(2)),
                    Number(g.position.z.toFixed(2)),
                  ],
                  rotation: [
                    Number(g.rotation.x.toFixed(2)),
                    Number(g.rotation.y.toFixed(2)),
                    Number(g.rotation.z.toFixed(2)),
                  ],
                  scale: [
                    Number(g.scale.x.toFixed(2)),
                    Number(g.scale.y.toFixed(2)),
                    Number(g.scale.z.toFixed(2)),
                  ],
                });
              }
            }}
            onChange={() => invalidate()}
          >
            {subjectGroup}
          </TransformControls>
        ) : allowFloat ? (
          <Float speed={1.4} rotationIntensity={0.16} floatIntensity={0.22}>
            {subjectGroup}
          </Float>
        ) : (
          subjectGroup
        )}
      </Suspense>

      {config.modelType !== 'ferrari-458' && (
        <ContactShadowDisc y={showroom === 'none' && !isGroundedModel ? -0.92 : 0.015} />
      )}

      {(config.orbitControls || studioMode) && (
        <OrbitControls
          ref={orbitRef}
          makeDefault
          enableDamping={!isSoftwareGl}
          dampingFactor={0.08}
          enableZoom={studioMode}
          enablePan={studioMode}
          maxPolarAngle={showroom === 'none' ? Math.PI * 0.85 : Math.PI * 0.485}
          minDistance={1.6}
          maxDistance={16}
          onStart={() => {
            manualOrbitRef.current = true;
          }}
          onChange={() => invalidate()}
        />
      )}

      {!isSoftwareGl &&
        graphicsQuality === 'high' &&
        config.bloomIntensity > 0.08 && (
          <EffectComposer multisampling={0}>
            <Bloom
              intensity={config.bloomIntensity}
              luminanceThreshold={0.78}
              luminanceSmoothing={0.35}
              mipmapBlur
            />
          </EffectComposer>
        )}
    </>
  );
}

class Canvas3DErrorBoundary extends Component<
  { children: React.ReactNode; fallbackLabel: string },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; fallbackLabel: string }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center rounded-xl border border-white/10 bg-[#11131B] p-6 text-center text-sm text-zinc-400">
          3D-Vorschau ({this.props.fallbackLabel}) wird zurückgesetzt — wähle ein anderes Modell oder prüfe die importierte Datei.
        </div>
      );
    }
    return this.props.children;
  }
}

export function Scene3DViewport({
  config,
  screenImageUrl,
  scrollProgress,
  isPreviewMode,
  studioMode = false,
  gizmoMode = 'none',
  showGrid = false,
  showAxes = false,
  graphicsQuality = 'high',
  reducedMotion = false,
  activeHotspotId,
  onSelectHotspot,
  onTransformChange,
  onModelStats,
  onRegisterCapture,
  transparentBackground = false,
  className = '',
}: Scene3DViewportProps) {
  const [contextLost, setContextLost] = useState(false);
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const webglReady = useMemo(() => isWebGLAvailable(), []);

  if (graphicsQuality === 'static-fallback' || !webglReady || contextLost) {
    return (
      <div
        data-testid="scene3d-fallback"
        className={`relative flex h-full min-h-[340px] w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-zinc-900 to-zinc-950 p-6 text-center ${className}`}
      >
        {screenImageUrl && (
          <img
            src={screenImageUrl}
            alt={`Statische 3D-Alternative für ${config.modelType}`}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-40"
          />
        )}
        <div className="relative z-10 max-w-sm rounded-xl border border-white/15 bg-zinc-950/85 px-5 py-4">
          <p className="text-sm font-semibold text-zinc-100">
            Statische Produktansicht ({config.customModelName || config.modelType})
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            {graphicsQuality === 'static-fallback'
              ? 'Energiespar- & Smartphone-Fallback aktiv — ohne WebGL-Last.'
              : contextLost
                ? 'WebGL-Kontext wird wiederhergestellt...'
                : 'WebGL ist auf diesem Gerät nicht verfügbar; statischer Fallback wird angezeigt.'}
          </p>
        </div>
      </div>
    );
  }

  // On-demand rendering on software WebGL or when reducedMotion / static
  const frameloop: 'always' | 'demand' =
    !isSoftwareGl &&
    !reducedMotion &&
    (config.autoRotate || isPreviewMode || Boolean(config.interactive?.wheelsSpinning))
      ? 'always'
      : 'demand';

  const dpr: number | [number, number] =
    isSoftwareGl || graphicsQuality === 'balanced' ? 1 : [1, 2];

  return (
    <div
      data-testid="scene3d-viewport"
      data-model={config.modelType}
      data-custom-model={config.customModelName ?? ''}
      data-env={config.envPreset}
      data-showroom={transparentBackground ? 'none' : config.showroom ?? 'none'}
      className={`relative h-full w-full overflow-hidden ${transparentBackground ? '' : 'min-h-[340px] rounded-2xl'} ${className}`}
    >
      <Canvas3DErrorBoundary fallbackLabel={config.modelType}>
        <Canvas
          dpr={dpr}
          frameloop={frameloop}
          shadows={!isSoftwareGl && graphicsQuality === 'high' ? 'percentage' : false}
          gl={{
            antialias: !isSoftwareGl,
            alpha: transparentBackground || (config.showroom ?? 'none') === 'none',
            preserveDrawingBuffer: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
            outputColorSpace: THREE.SRGBColorSpace,
          }}
          onCreated={({ gl }) => {
            if (gl.shadowMap) {
              gl.shadowMap.type = THREE.PCFShadowMap;
            }
            const dom = gl.domElement;
            const handleLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const handleRestored = () => setContextLost(false);
            dom.addEventListener('webglcontextlost', handleLost, false);
            dom.addEventListener('webglcontextrestored', handleRestored, false);
          }}
        >
          <SceneRig
            config={transparentBackground ? { ...config, showroom: 'none' } : config}
            screenImageUrl={screenImageUrl}
            scrollProgress={scrollProgress}
            isSoftwareGl={isSoftwareGl}
            studioMode={studioMode}
            gizmoMode={gizmoMode}
            showGrid={showGrid}
            showAxes={showAxes}
            graphicsQuality={graphicsQuality}
            reducedMotion={reducedMotion}
            activeHotspotId={activeHotspotId}
            onSelectHotspot={onSelectHotspot}
            onTransformChange={onTransformChange}
            onModelStats={onModelStats}
            onRegisterCapture={onRegisterCapture}
          />
        </Canvas>
      </Canvas3DErrorBoundary>

      {/* React-19-safe 3D Hotspot Overlay Bar (zero backdrop-filter over WebGL) */}
      {config.hotspots && config.hotspots.length > 0 && (
        <div
          className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex flex-col items-start gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          {activeHotspotId && (() => {
            const activeSpot = config.hotspots.find((h) => h.id === activeHotspotId);
            if (!activeSpot) return null;
            return (
              <div className="pointer-events-auto max-w-xs rounded-lg border border-white/15 bg-[#10121A]/95 px-3 py-2 text-left text-zinc-100 shadow-xl">
                <p className="text-xs font-semibold text-white">{activeSpot.label}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-300">
                  {activeSpot.description}
                </p>
              </div>
            );
          })()}

          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            {config.hotspots.map((spot, idx) => {
              const isActive = activeHotspotId === spot.id;
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectHotspot?.(isActive ? null : spot.id);
                  }}
                  aria-pressed={isActive}
                  className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'border-blue-400 bg-blue-600 text-white'
                      : 'border-white/15 bg-[#10121A]/90 text-zinc-200 hover:border-blue-400/60 hover:text-white'
                  }`}
                >
                  <span className="font-mono text-[10px] opacity-80">{idx + 1}</span>
                  <span>{spot.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
