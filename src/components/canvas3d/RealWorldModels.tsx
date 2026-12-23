import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { InteractiveProduct3D, Material3DConfig } from '../../types/schema';
import { DEFAULT_INTERACTIVE_3D } from '../../utils/studioCore';

function createWoodGrainTexture(
  finish: InteractiveProduct3D['woodFinish'],
  maxAnisotropy: number,
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const palette =
    finish === 'walnut'
      ? { base: '#4a3122', grain: '#2e1c13', light: '#634330' }
      : finish === 'smoked-oak'
        ? { base: '#342c26', grain: '#1f1a16', light: '#4a4038' }
        : { base: '#b98f61', grain: '#8c653e', light: '#cea87b' };

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  const b = document.createElement('canvas');
  b.width = 512;
  b.height = 512;
  const bctx = b.getContext('2d');

  if (ctx && bctx) {
    ctx.fillStyle = palette.base;
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 512, 512);

    for (let y = 0; y < 512; y += 3) {
      const wave = Math.sin(y * 0.045) * 14 + Math.cos(y * 0.12) * 5;
      ctx.strokeStyle = y % 9 === 0 ? palette.grain : palette.light;
      ctx.globalAlpha = y % 9 === 0 ? 0.42 : 0.18;
      ctx.lineWidth = y % 15 === 0 ? 2.4 : 1.2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(170, y + wave, 340, y - wave * 0.7, 512, y + wave * 0.4);
      ctx.stroke();

      bctx.strokeStyle = y % 9 === 0 ? '#525252' : '#9c9c9c';
      bctx.globalAlpha = 0.35;
      bctx.lineWidth = 1.4;
      bctx.beginPath();
      bctx.moveTo(0, y);
      bctx.bezierCurveTo(170, y + wave, 340, y - wave * 0.7, 512, y + wave * 0.4);
      bctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));

  const bump = new THREE.CanvasTexture(b);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;

  return { map, bump };
}

function createWatchDialTexture(accentColor: string, maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 250);
    grad.addColorStop(0, '#1e2430');
    grad.addColorStop(1, '#0b0e14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(256, 256, 224, 0, Math.PI * 2);
    ctx.stroke();

    // Hour indices
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const isHour = i % 5 === 0;
      const r1 = isHour ? 186 : 206;
      const r2 = 220;
      ctx.strokeStyle = isHour ? '#f8fafc' : 'rgba(255,255,255,0.35)';
      ctx.lineWidth = isHour ? 5 : 1.8;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(a) * r1, 256 + Math.sin(a) * r1);
      ctx.lineTo(256 + Math.cos(a) * r2, 256 + Math.sin(a) * r2);
      ctx.stroke();
    }

    // Chronograph subdials
    [
      [182, 256],
      [330, 256],
      [256, 332],
    ].forEach(([cx, cy]) => {
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx, cy - 28);
      ctx.stroke();
    });

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CHRONOGRAPH', 256, 176);
    ctx.fillStyle = accentColor;
    ctx.font = '500 12px monospace';
    ctx.fillText('AUTOMATIC · 300M', 256, 198);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  return tex;
}

/**
 * 1. Composite 12-Part Automotive GT-E Coupé Study (grounded at y = 0)
 * Supports clearcoat metallic paint, rim finish, door/hood animation & LED lighting.
 */
export function AutomotiveCoupeModel({
  material: m,
  interactive,
  isSoftwareGl,
}: {
  material: Material3DConfig;
  interactive?: InteractiveProduct3D;
  isSoftwareGl: boolean;
}) {
  const cfg = { ...DEFAULT_INTERACTIVE_3D, ...(interactive ?? {}) };
  const leftDoorRef = useRef<THREE.Group>(null);
  const rightDoorRef = useRef<THREE.Group>(null);
  const hoodRef = useRef<THREE.Group>(null);

  const bodyGeometry = useMemo(() => {
    // Sleek sculpted fastback coupé silhouette in XY plane, extruded along Z (width)
    const shape = new THREE.Shape();
    shape.moveTo(-1.82, 0.24);
    shape.lineTo(1.76, 0.24);
    shape.quadraticCurveTo(1.94, 0.28, 1.94, 0.44);
    shape.quadraticCurveTo(1.88, 0.66, 1.24, 0.76);
    shape.lineTo(0.86, 0.8);
    shape.quadraticCurveTo(0.32, 1.22, -0.44, 1.22);
    shape.quadraticCurveTo(-1.18, 1.18, -1.68, 0.82);
    shape.lineTo(-1.88, 0.72);
    shape.quadraticCurveTo(-1.95, 0.48, -1.82, 0.24);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 1.44,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.08,
      bevelSegments: 5,
      curveSegments: 20,
    });
    geo.translate(0, 0, -0.72);
    return geo;
  }, []);

  const cabinGlassGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-1.18, 0.8);
    shape.quadraticCurveTo(-0.56, 1.19, 0.24, 1.18);
    shape.quadraticCurveTo(0.62, 1.06, 0.82, 0.8);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 1.22,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.03,
      bevelSegments: 3,
    });
    geo.translate(0, 0, -0.61);
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      bodyGeometry.dispose();
      cabinGlassGeo.dispose();
    };
  }, [bodyGeometry, cabinGlassGeo]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const doorTarget = cfg.doorsOpen ? 0.78 : 0;
    const hoodTarget = cfg.hoodOpen ? -0.46 : 0;
    if (leftDoorRef.current) {
      leftDoorRef.current.rotation.y = isSoftwareGl
        ? doorTarget
        : THREE.MathUtils.damp(leftDoorRef.current.rotation.y, doorTarget, 7, dt);
    }
    if (rightDoorRef.current) {
      rightDoorRef.current.rotation.y = isSoftwareGl
        ? -doorTarget
        : THREE.MathUtils.damp(rightDoorRef.current.rotation.y, -doorTarget, 7, dt);
    }
    if (hoodRef.current) {
      hoodRef.current.rotation.z = isSoftwareGl
        ? hoodTarget
        : THREE.MathUtils.damp(hoodRef.current.rotation.z, hoodTarget, 7, dt);
    }
  });

  const rimColor =
    cfg.wheelFinish === 'bronze'
      ? '#b08b57'
      : cfg.wheelFinish === 'anthracite'
        ? '#3f444e'
        : '#d4d8df';

  const wheelPositions: [number, number, number][] = [
    [1.14, 0.34, 0.76],
    [1.14, 0.34, -0.76],
    [-1.16, 0.34, 0.76],
    [-1.16, 0.34, -0.76],
  ];

  return (
    <group name="automotive-coupe-study" scale={0.78}>
      {/* 1. Primary sculpted clearcoat metallic body */}
      <mesh geometry={bodyGeometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={m.color}
          metalness={Math.max(0.55, m.metalness)}
          roughness={Math.min(0.45, Math.max(0.08, m.roughness))}
          clearcoat={m.clearcoat ?? 1.0}
          clearcoatRoughness={m.clearcoatRoughness ?? 0.08}
        />
      </mesh>

      {/* 2. Tinted panoramic cabin greenhouse */}
      <mesh geometry={cabinGlassGeo} position={[0, 0.02, 0]} castShadow>
        <meshPhysicalMaterial
          color="#0f172a"
          roughness={0.06}
          metalness={0.18}
          clearcoat={1}
          transparent
          opacity={0.76}
        />
      </mesh>

      {/* 3. Interior cockpit silhouette (visible through cabin glass / open doors) */}
      <group position={[-0.12, 0.56, 0]}>
        <mesh position={[-0.1, 0.05, 0.32]}>
          <boxGeometry args={[0.52, 0.42, 0.38]} />
          <meshStandardMaterial color={cfg.interiorColor} roughness={0.78} metalness={0.05} />
        </mesh>
        <mesh position={[-0.1, 0.05, -0.32]}>
          <boxGeometry args={[0.52, 0.42, 0.38]} />
          <meshStandardMaterial color={cfg.interiorColor} roughness={0.78} metalness={0.05} />
        </mesh>
        <mesh position={[0.45, 0.14, 0]}>
          <boxGeometry args={[0.35, 0.22, 1.12]} />
          <meshStandardMaterial color="#18181b" roughness={0.62} metalness={0.15} />
        </mesh>
      </group>

      {/* 4. Hinged Left & Right Doors */}
      <group ref={leftDoorRef} position={[0.62, 0.54, 0.85]}>
        <mesh position={[-0.48, 0, 0]} castShadow>
          <boxGeometry args={[1.02, 0.42, 0.06]} />
          <meshPhysicalMaterial
            color={m.color}
            metalness={Math.max(0.55, m.metalness)}
            roughness={Math.min(0.45, Math.max(0.08, m.roughness))}
            clearcoat={1}
          />
        </mesh>
        <mesh position={[-0.78, 0.08, 0.04]}>
          <boxGeometry args={[0.16, 0.03, 0.03]} />
          <meshStandardMaterial color="#e4e4e7" metalness={0.95} roughness={0.18} />
        </mesh>
      </group>
      <group ref={rightDoorRef} position={[0.62, 0.54, -0.85]}>
        <mesh position={[-0.48, 0, 0]} castShadow>
          <boxGeometry args={[1.02, 0.42, 0.06]} />
          <meshPhysicalMaterial
            color={m.color}
            metalness={Math.max(0.55, m.metalness)}
            roughness={Math.min(0.45, Math.max(0.08, m.roughness))}
            clearcoat={1}
          />
        </mesh>
      </group>

      {/* 5. Articulated Front Hood */}
      <group ref={hoodRef} position={[0.92, 0.77, 0]}>
        <mesh position={[0.46, -0.04, 0]} rotation={[0, 0, -0.11]} castShadow>
          <boxGeometry args={[0.94, 0.06, 1.32]} />
          <meshPhysicalMaterial
            color={m.color}
            metalness={Math.max(0.55, m.metalness)}
            roughness={Math.min(0.45, Math.max(0.08, m.roughness))}
            clearcoat={1}
          />
        </mesh>
      </group>

      {/* 6. Carbon-fiber lower splitter, side skirts & rear diffuser */}
      <mesh position={[0.04, 0.21, 0]}>
        <boxGeometry args={[3.72, 0.07, 1.62]} />
        <meshStandardMaterial color="#14161a" roughness={0.62} metalness={0.28} />
      </mesh>
      <mesh position={[-1.88, 0.32, 0]}>
        <boxGeometry args={[0.16, 0.18, 1.48]} />
        <meshStandardMaterial color="#111318" roughness={0.52} metalness={0.35} />
      </mesh>

      {/* 7. Front LED Matrix Headlights */}
      {[-0.56, 0.56].map((z, idx) => (
        <mesh key={idx} position={[1.95, 0.52, z]} rotation={[0, 0, -0.18]}>
          <boxGeometry args={[0.12, 0.075, 0.34]} />
          <meshStandardMaterial
            color={cfg.headlightsOn ? '#f8fafc' : '#475569'}
            emissive={cfg.headlightsOn ? '#e0f2fe' : '#000000'}
            emissiveIntensity={cfg.headlightsOn ? 2.2 : 0}
            roughness={0.12}
          />
        </mesh>
      ))}

      {/* 8. Continuous Rear LED Taillight Bar */}
      <mesh position={[-1.94, 0.68, 0]}>
        <boxGeometry args={[0.06, 0.065, 1.44]} />
        <meshStandardMaterial
          color={cfg.headlightsOn ? '#ef4444' : '#450a0a'}
          emissive={cfg.headlightsOn ? '#ef4444' : '#000000'}
          emissiveIntensity={cfg.headlightsOn ? 1.9 : 0}
          roughness={0.15}
        />
      </mesh>

      {/* 9-12. 4 Multi-Part Wheels (Rubber Tire + Alloy Rim + Brake Caliper) */}
      {wheelPositions.map(([x, y, z], idx) => (
        <group key={idx} position={[x, y, z]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.34, 0.34, 0.26, 32]} />
            <meshStandardMaterial color="#15171b" roughness={0.85} metalness={0.05} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.24, 0.24, 0.275, 24]} />
            <meshStandardMaterial color={rimColor} roughness={0.18} metalness={0.94} />
          </mesh>
          <mesh position={[0, 0, z > 0 ? 0.142 : -0.142]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.065, 0.065, 0.02, 16]} />
            <meshStandardMaterial color={m.accentColor} roughness={0.22} metalness={0.9} />
          </mesh>
          {/* Brake caliper accent */}
          <mesh position={[-0.08, 0.06, z > 0 ? 0.05 : -0.05]}>
            <boxGeometry args={[0.12, 0.14, 0.1]} />
            <meshStandardMaterial color={m.accentColor} roughness={0.32} metalness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * 2. Composite 10-Part Contemporary Cantilevered Architectural Villa (grounded at y = 0)
 */
export function ArchitectureVillaModel({
  material: m,
}: {
  material: Material3DConfig;
}) {
  return (
    <group name="architecture-villa-study" scale={0.78}>
      {/* 1. Travertine architectural plinth foundation */}
      <mesh position={[0, 0.09, 0]} receiveShadow castShadow>
        <boxGeometry args={[3.8, 0.18, 2.7]} />
        <meshStandardMaterial color="#cfc8bc" roughness={0.82} metalness={0.04} />
      </mesh>

      {/* 2. Infinity reflecting pool recessed beside terrace */}
      <mesh position={[0.78, 0.19, 0.78]}>
        <boxGeometry args={[1.92, 0.03, 0.88]} />
        <meshPhysicalMaterial
          color="#38bdf8"
          roughness={0.06}
          metalness={0.12}
          clearcoat={1}
          transparent
          opacity={0.78}
        />
      </mesh>

      {/* 3. Ground floor stone core volume */}
      <mesh position={[-0.78, 0.66, -0.34]} castShadow receiveShadow>
        <boxGeometry args={[1.95, 0.96, 1.65]} />
        <meshStandardMaterial color="#e5e0d8" roughness={0.78} metalness={0.03} />
      </mesh>

      {/* 4. Ground floor panoramic glass living room */}
      <mesh position={[0.68, 0.64, -0.45]}>
        <boxGeometry args={[1.18, 0.9, 1.38]} />
        <meshPhysicalMaterial
          color="#94a3b8"
          roughness={0.08}
          metalness={0.12}
          clearcoat={1}
          transparent
          opacity={0.46}
        />
      </mesh>

      {/* 5. Warm illuminated interior lounge core */}
      <mesh position={[0.62, 0.56, -0.5]}>
        <boxGeometry args={[0.92, 0.68, 0.96]} />
        <meshStandardMaterial
          color="#fef3c7"
          emissive="#f59e0b"
          emissiveIntensity={0.45}
          roughness={0.9}
        />
      </mesh>

      {/* 6. Cantilevered upper architectural volume */}
      <mesh position={[0.18, 1.48, -0.22]} castShadow receiveShadow>
        <boxGeometry args={[3.24, 0.78, 1.88]} />
        <meshStandardMaterial
          color={m.color === '#0e7490' ? '#f3f2ee' : m.color}
          roughness={Math.max(0.55, m.roughness)}
          metalness={Math.min(0.18, m.metalness)}
        />
      </mesh>

      {/* 7. Recessed upper window strip */}
      <mesh position={[0.38, 1.48, 0.73]}>
        <boxGeometry args={[2.56, 0.52, 0.04]} />
        <meshPhysicalMaterial color="#1e293b" roughness={0.06} metalness={0.35} clearcoat={1} />
      </mesh>

      {/* 8. Roof overhang fascia & parapet */}
      <mesh position={[0.18, 1.9, -0.22]} castShadow>
        <boxGeometry args={[3.44, 0.08, 2.06]} />
        <meshStandardMaterial color="#27272a" roughness={0.45} metalness={0.55} />
      </mesh>

      {/* 9. Vertical architectural cedar/oak sun louvers */}
      {[-1.24, -1.04, -0.84, -0.64].map((x, idx) => (
        <mesh key={idx} position={[x, 1.48, 0.75]} castShadow>
          <boxGeometry args={[0.05, 0.68, 0.08]} />
          <meshStandardMaterial color="#8f633e" roughness={0.68} metalness={0.05} />
        </mesh>
      ))}

      {/* 10. Structural steel support column under cantilever */}
      <mesh position={[1.52, 0.64, 0.45]} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 0.94, 18]} />
        <meshStandardMaterial color="#27272a" roughness={0.35} metalness={0.82} />
      </mesh>
    </group>
  );
}

/**
 * 3. Composite 8-Part Handcrafted Solid Wood Dining Table (grounded at y = 0)
 */
export function ArtisanTableModel({
  material: m,
  interactive,
  maxAnisotropy,
}: {
  material: Material3DConfig;
  interactive?: InteractiveProduct3D;
  maxAnisotropy: number;
}) {
  const finish = interactive?.woodFinish ?? 'oak';
  const { map: woodMap, bump: woodBump } = useMemo(
    () => createWoodGrainTexture(finish, maxAnisotropy),
    [finish, maxAnisotropy],
  );

  useEffect(() => {
    return () => {
      woodMap.dispose();
      woodBump.dispose();
    };
  }, [woodMap, woodBump]);

  const tabletopGeo = useMemo(() => {
    const shape = new THREE.Shape();
    const w = 2.9;
    const d = 1.28;
    const r = 0.08;
    shape.moveTo(-w / 2 + r, -d / 2);
    shape.lineTo(w / 2 - r, -d / 2);
    shape.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);
    shape.lineTo(w / 2, d / 2 - r);
    shape.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2);
    shape.lineTo(-w / 2 + r, d / 2);
    shape.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r);
    shape.lineTo(-w / 2, -d / 2 + r);
    shape.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.014,
      bevelSegments: 3,
    });
    geo.rotateX(Math.PI / 2);
    return geo;
  }, []);

  useEffect(() => {
    return () => tabletopGeo.dispose();
  }, [tabletopGeo]);

  return (
    <group name="artisan-dining-table" scale={0.92}>
      {/* 1. Hand-planed beveled solid wood tabletop slab */}
      <mesh geometry={tabletopGeo} position={[0, 0.96, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          color="#ffffff"
          map={woodMap}
          bumpMap={woodBump}
          bumpScale={0.012}
          roughness={0.56}
          metalness={0.04}
        />
      </mesh>

      {/* 2. Flush brushed brass center inlay bar */}
      <mesh position={[0, 0.978, 0]}>
        <boxGeometry args={[2.72, 0.008, 0.024]} />
        <meshStandardMaterial color={m.accentColor || '#c8a26a'} roughness={0.22} metalness={0.92} />
      </mesh>

      {/* 3-6. Sculpted angled architectural trestle legs (left & right A-frames) */}
      {[-0.96, 0.96].map((xPos, idx) => (
        <group key={idx} position={[xPos, 0, 0]}>
          <mesh position={[0, 0.45, 0.34]} rotation={[0.18, 0, 0]} castShadow>
            <boxGeometry args={[0.12, 0.92, 0.1]} />
            <meshStandardMaterial
              color="#ffffff"
              map={woodMap}
              bumpMap={woodBump}
              bumpScale={0.01}
              roughness={0.62}
            />
          </mesh>
          <mesh position={[0, 0.45, -0.34]} rotation={[-0.18, 0, 0]} castShadow>
            <boxGeometry args={[0.12, 0.92, 0.1]} />
            <meshStandardMaterial
              color="#ffffff"
              map={woodMap}
              bumpMap={woodBump}
              bumpScale={0.01}
              roughness={0.62}
            />
          </mesh>
          {/* Brass leveling feet */}
          <mesh position={[0, 0.02, 0.42]}>
            <boxGeometry args={[0.13, 0.04, 0.11]} />
            <meshStandardMaterial color="#c8a26a" roughness={0.26} metalness={0.9} />
          </mesh>
          <mesh position={[0, 0.02, -0.42]}>
            <boxGeometry args={[0.13, 0.04, 0.11]} />
            <meshStandardMaterial color="#c8a26a" roughness={0.26} metalness={0.9} />
          </mesh>
        </group>
      ))}

      {/* 7. Central structural mortise stretcher beam */}
      <mesh position={[0, 0.32, 0]} castShadow>
        <boxGeometry args={[2.12, 0.085, 0.085]} />
        <meshStandardMaterial color="#272421" roughness={0.48} metalness={0.65} />
      </mesh>

      {/* 8. Under-table steel reinforcement apron */}
      <mesh position={[0, 0.85, 0]}>
        <boxGeometry args={[2.3, 0.04, 0.66]} />
        <meshStandardMaterial color="#1f1e1d" roughness={0.5} metalness={0.7} />
      </mesh>
    </group>
  );
}

/**
 * 4. Composite 9-Part Industrial Turbine Assembly with Interactive Exploded View
 */
export function IndustrialTurbineModel({
  material: m,
  interactive,
  isSoftwareGl,
}: {
  material: Material3DConfig;
  interactive?: InteractiveProduct3D;
  isSoftwareGl: boolean;
}) {
  const explodeTarget = interactive?.explodedAmount ?? 0;
  const frontRingRef = useRef<THREE.Group>(null);
  const rotorRef = useRef<THREE.Group>(null);
  const statorRef = useRef<THREE.Group>(null);
  const rearCapRef = useRef<THREE.Group>(null);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const apply = (obj: THREE.Group | null, targetX: number) => {
      if (!obj) return;
      obj.position.x = isSoftwareGl
        ? targetX
        : THREE.MathUtils.damp(obj.position.x, targetX, 6, dt);
    };
    apply(frontRingRef.current, explodeTarget * 1.15);
    apply(rotorRef.current, explodeTarget * 0.45);
    apply(statorRef.current, -explodeTarget * 0.35);
    apply(rearCapRef.current, -explodeTarget * 1.05);
  });

  const bladeAngles = useMemo(
    () => Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2),
    [],
  );

  return (
    <group name="industrial-turbine-assembly" position={[0, 0.92, 0]} scale={0.86}>
      {/* Grounded steel mounting skid */}
      <mesh position={[0, -0.86, 0]} receiveShadow castShadow>
        <boxGeometry args={[2.45, 0.14, 1.5]} />
        <meshStandardMaterial color="#1f242d" roughness={0.62} metalness={0.65} />
      </mesh>

      {/* Main precision outer casing */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.74, 0.74, 1.55, 36]} />
        <meshPhysicalMaterial
          color={m.color}
          roughness={Math.max(0.18, m.roughness)}
          metalness={Math.max(0.75, m.metalness)}
          clearcoat={0.4}
        />
      </mesh>

      {/* Front intake flange ring (explodes forward) */}
      <group ref={frontRingRef}>
        <mesh position={[0.84, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
          <torusGeometry args={[0.72, 0.1, 18, 42]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.22} metalness={0.94} />
        </mesh>
      </group>

      {/* Rotor hub & 12 radial impeller blades */}
      <group ref={rotorRef}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.24, 0.24, 1.9, 24]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.15} metalness={0.96} />
        </mesh>
        {bladeAngles.map((angle, i) => (
          <mesh
            key={i}
            position={[0.52, Math.cos(angle) * 0.42, Math.sin(angle) * 0.42]}
            rotation={[angle, 0.35, 0]}
          >
            <boxGeometry args={[0.16, 0.36, 0.04]} />
            <meshStandardMaterial color={m.accentColor} roughness={0.24} metalness={0.9} />
          </mesh>
        ))}
      </group>

      {/* Copper electromagnetic stator core */}
      <group ref={statorRef}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.56, 0.56, 0.95, 28]} />
          <meshStandardMaterial color="#b45309" roughness={0.34} metalness={0.86} />
        </mesh>
      </group>

      {/* Rear exhaust manifold cap */}
      <group ref={rearCapRef}>
        <mesh position={[-0.92, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.48, 0.72, 0.42, 32]} />
          <meshStandardMaterial color="#334155" roughness={0.32} metalness={0.85} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * 5. Composite 8-Part Luxury Chronograph Watch (grounded at y = 0)
 */
export function LuxuryChronographModel({
  material: m,
  interactive,
  maxAnisotropy,
  isSoftwareGl,
}: {
  material: Material3DConfig;
  interactive?: InteractiveProduct3D;
  maxAnisotropy: number;
  isSoftwareGl: boolean;
}) {
  const dialTex = useMemo(
    () => createWatchDialTexture(m.accentColor || '#c8a26a', maxAnisotropy),
    [m.accentColor, maxAnisotropy],
  );
  const explodeTarget = interactive?.explodedAmount ?? 0;
  const crystalRef = useRef<THREE.Mesh>(null);
  const bezelRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    return () => dialTex.dispose();
  }, [dialTex]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (crystalRef.current) {
      const targetZ = 0.2 + explodeTarget * 0.75;
      crystalRef.current.position.z = isSoftwareGl
        ? targetZ
        : THREE.MathUtils.damp(crystalRef.current.position.z, targetZ, 6, dt);
    }
    if (bezelRef.current) {
      const targetZ = 0.14 + explodeTarget * 0.38;
      bezelRef.current.position.z = isSoftwareGl
        ? targetZ
        : THREE.MathUtils.damp(bezelRef.current.position.z, targetZ, 6, dt);
    }
  });

  return (
    <group name="luxury-chronograph" position={[0, 1.05, 0]} rotation={[-0.18, -0.22, 0]}>
      {/* Main brushed titanium case */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.88, 0.84, 0.28, 48]} />
        <meshPhysicalMaterial
          color={m.color}
          roughness={Math.max(0.14, m.roughness)}
          metalness={Math.max(0.85, m.metalness)}
          clearcoat={0.5}
        />
      </mesh>

      {/* Bezel ring */}
      <mesh ref={bezelRef} position={[0, 0, 0.14]} castShadow>
        <torusGeometry args={[0.8, 0.085, 20, 48]} />
        <meshStandardMaterial color={m.accentColor || '#c8a26a'} roughness={0.16} metalness={0.96} />
      </mesh>

      {/* High-resolution procedural watch dial */}
      <mesh position={[0, 0, 0.145]}>
        <circleGeometry args={[0.74, 48]} />
        <meshStandardMaterial color="#ffffff" map={dialTex} roughness={0.28} metalness={0.12} />
      </mesh>

      {/* Hour & minute hands */}
      <mesh position={[0.14, 0.16, 0.165]} rotation={[0, 0, -0.7]}>
        <boxGeometry args={[0.04, 0.44, 0.015]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.14} metalness={0.95} />
      </mesh>
      <mesh position={[-0.12, 0.08, 0.175]} rotation={[0, 0, 0.95]}>
        <boxGeometry args={[0.032, 0.34, 0.015]} />
        <meshStandardMaterial color={m.accentColor || '#c8a26a'} roughness={0.16} metalness={0.92} />
      </mesh>

      {/* Domed sapphire crystal */}
      <mesh ref={crystalRef} position={[0, 0, 0.2]}>
        <circleGeometry args={[0.75, 42]} />
        <meshPhysicalMaterial
          color="#ffffff"
          roughness={0.04}
          metalness={0.05}
          clearcoat={1}
          transparent
          opacity={0.24}
          depthWrite={false}
        />
      </mesh>

      {/* Knurled crown & pushers */}
      <mesh position={[0.96, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.1, 0.1, 0.16, 20]} />
        <meshStandardMaterial color={m.accentColor || '#c8a26a'} roughness={0.2} metalness={0.95} />
      </mesh>
      <mesh position={[0.84, 0.44, 0]} rotation={[0, 0, 1.1]}>
        <cylinderGeometry args={[0.055, 0.055, 0.14, 16]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.22} metalness={0.92} />
      </mesh>
      <mesh position={[0.84, -0.44, 0]} rotation={[0, 0, -1.1]}>
        <cylinderGeometry args={[0.055, 0.055, 0.14, 16]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.22} metalness={0.92} />
      </mesh>

      {/* Top & bottom leather/steel lugs & strap */}
      <mesh position={[0, 0.96, -0.04]} castShadow>
        <boxGeometry args={[0.68, 0.64, 0.12]} />
        <meshStandardMaterial color="#1f1c1a" roughness={0.78} metalness={0.08} />
      </mesh>
      <mesh position={[0, -0.96, -0.04]} castShadow>
        <boxGeometry args={[0.68, 0.64, 0.12]} />
        <meshStandardMaterial color="#1f1c1a" roughness={0.78} metalness={0.08} />
      </mesh>
    </group>
  );
}
