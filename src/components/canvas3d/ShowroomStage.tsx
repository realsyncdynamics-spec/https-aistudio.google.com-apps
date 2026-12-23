import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { ShowroomEnvironment } from '../../types/schema';

interface ShowroomStageProps {
  showroom: ShowroomEnvironment;
  showGrid?: boolean;
  showAxes?: boolean;
}

function createHonedConcreteTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  if (cCtx && rCtx) {
    cCtx.fillStyle = '#090b10';
    cCtx.fillRect(0, 0, size, size);

    rCtx.fillStyle = '#8e8e8e';
    rCtx.fillRect(0, 0, size, size);

    // Subtle mineral dark basalt concrete grain & tonal clouds
    for (let i = 0; i < 420; i++) {
      const x = (i * 97) % size;
      const y = (i * 173) % size;
      const r = 12 + (i % 38);
      const shade = 8 + (i % 10);
      const grad = cCtx.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, `rgba(${shade + 8}, ${shade + 10}, ${shade + 15}, 0.22)`);
      grad.addColorStop(1, 'rgba(9, 11, 16, 0)');
      cCtx.fillStyle = grad;
      cCtx.fillRect(x - r, y - r, r * 2, r * 2);

      const rVal = 110 + (i % 75);
      rCtx.fillStyle = `rgba(${rVal}, ${rVal}, ${rVal}, 0.16)`;
      rCtx.beginPath();
      rCtx.arc(x, y, r * 0.7, 0, Math.PI * 2);
      rCtx.fill();
    }

    // Subtle architectural expansion joints
    cCtx.strokeStyle = 'rgba(255,255,255,0.024)';
    cCtx.lineWidth = 1.5;
    cCtx.strokeRect(1, 1, size - 2, size - 2);
    cCtx.beginPath();
    cCtx.moveTo(size / 2, 0);
    cCtx.lineTo(size / 2, size);
    cCtx.moveTo(0, size / 2);
    cCtx.lineTo(size, size / 2);
    cCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(9, 9);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(9, 9);

  return { map, roughnessMap };
}

function createTravertineTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ddd5c9';
    ctx.fillRect(0, 0, size, size);

    // Subtle horizontal limestone & travertine veining
    for (let i = 0; i < 160; i++) {
      const y = (i * 19) % size;
      const h = 2 + (i % 6);
      const tone = 205 + (i % 24);
      ctx.fillStyle = `rgba(${tone}, ${tone - 8}, ${tone - 18}, 0.24)`;
      ctx.fillRect(0, y, size, h);
    }

    // Large architectural limestone tile seams
    ctx.strokeStyle = 'rgba(120, 108, 92, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(1, 1, size - 2, size - 2);
    ctx.beginPath();
    ctx.moveTo(size / 2, 0);
    ctx.lineTo(size / 2, size);
    ctx.moveTo(0, size / 2);
    ctx.lineTo(size, size / 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  return tex;
}

/**
 * Renders photorealistic architectural showroom stages grounded at y = 0 so vehicles,
 * furniture, buildings, and imported CAD/GLB models stand seamlessly without void cutoffs.
 */
export function ShowroomStage({
  showroom,
  showGrid = false,
  showAxes = false,
}: ShowroomStageProps) {
  const concrete = useMemo(() => createHonedConcreteTextures(), []);
  const travertine = useMemo(() => createTravertineTexture(), []);

  useEffect(() => {
    return () => {
      concrete.map.dispose();
      concrete.roughnessMap.dispose();
      travertine.dispose();
    };
  }, [concrete, travertine]);

  const atelierSlatAngles = useMemo(() => {
    const arr: number[] = [];
    for (let i = -9; i <= 9; i++) {
      arr.push(Math.PI + i * 0.11);
    }
    return arr;
  }, []);

  return (
    <group name={`showroom-${showroom}`}>
      {showGrid && (
        <gridHelper
          args={[
            16,
            16,
            showroom === 'photo-studio' || showroom === 'furniture-atelier' ? '#64748b' : '#3b82f6',
            showroom === 'photo-studio' || showroom === 'furniture-atelier' ? '#cbd5e1' : '#272a36',
          ]}
          position={[0, 0.015, 0]}
        />
      )}
      {showAxes && <axesHelper args={[2.2]} position={[0, 0.02, 0]} />}

      {/* 1. PHOTO STUDIO INFINITY CYCLORAMA (White Premium / Studio Photography) */}
      {showroom === 'photo-studio' && (
        <group>
          {/* Seamless photographic infinity floor blending into #e8ecf2 fog & backdrop */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.012, 0]} receiveShadow>
            <planeGeometry args={[64, 64]} />
            <meshPhysicalMaterial
              color="#eef1f6"
              roughness={0.56}
              metalness={0.02}
              clearcoat={0.18}
              clearcoatRoughness={0.48}
              envMapIntensity={0.35}
            />
          </mesh>

          {/* Flush satin-white photography turntable */}
          <mesh position={[0, -0.014, 0]} receiveShadow>
            <cylinderGeometry args={[2.72, 2.8, 0.024, 72]} />
            <meshPhysicalMaterial
              color="#f6f8fb"
              roughness={0.42}
              metalness={0.04}
              clearcoat={0.28}
              clearcoatRoughness={0.36}
              envMapIntensity={0.42}
            />
          </mesh>

          {/* Precision brushed-aluminum hairline turntable ring */}
          <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[2.71, 2.745, 72]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.78} />
          </mesh>

          {/* Suspended studio overhead softbox light banks */}
          {[-2.2, 2.2].map((x, idx) => (
            <mesh key={idx} position={[x, 4.9, 0]}>
              <boxGeometry args={[1.25, 0.04, 6.8]} />
              <meshStandardMaterial
                color="#ffffff"
                emissive="#f8fafc"
                emissiveIntensity={1.15}
                roughness={0.15}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* 2. AUTOMOTIVE PAVILION (Cinematic 3D / Dark Basalt Exhibition Hall) */}
      {showroom === 'automotive-pavilion' && (
        <group>
          {/* Honed dark architectural basalt concrete floor */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.012, 0]} receiveShadow>
            <planeGeometry args={[56, 56]} />
            <meshPhysicalMaterial
              map={concrete.map}
              roughnessMap={concrete.roughnessMap}
              color="#788090"
              roughness={0.62}
              metalness={0.08}
              clearcoat={0.28}
              clearcoatRoughness={0.42}
              envMapIntensity={0.42}
            />
          </mesh>

          {/* Flush brushed-slate showroom turntable */}
          <mesh position={[0, -0.015, 0]} receiveShadow>
            <cylinderGeometry args={[2.75, 2.86, 0.028, 72]} />
            <meshPhysicalMaterial
              color="#0d1016"
              roughness={0.46}
              metalness={0.14}
              clearcoat={0.35}
              clearcoatRoughness={0.36}
              envMapIntensity={0.48}
            />
          </mesh>

          {/* Architectural recessed hairline LED ring */}
          <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[2.73, 2.755, 72]} />
            <meshStandardMaterial
              color="#94a3b8"
              emissive="#64748b"
              emissiveIntensity={0.48}
              roughness={0.25}
            />
          </mesh>

          {/* Architectural studio overhead light-tunnel ceiling ribs */}
          {[-4.2, -1.4, 1.4, 4.2].map((z, i) => (
            <group key={i} position={[0, 0, z]}>
              <mesh position={[0, 4.6, 0]}>
                <boxGeometry args={[7.2, 0.045, 0.14]} />
                <meshStandardMaterial
                  color="#f8fafc"
                  emissive="#e2e8f0"
                  emissiveIntensity={1.35}
                  roughness={0.12}
                />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* 3. FURNITURE & CRAFT ATELIER (Craft & Luxury / Warm Travertine & Walnut Gallery) */}
      {showroom === 'furniture-atelier' && (
        <group>
          {/* Seamless panoramic warm travertine gallery floor */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.012, 0]} receiveShadow>
            <planeGeometry args={[64, 64]} />
            <meshStandardMaterial
              map={travertine}
              color="#e4dcd0"
              roughness={0.76}
              metalness={0.02}
              envMapIntensity={0.35}
            />
          </mesh>

          {/* Sculptural brushed-limestone circular gallery plinth */}
          <mesh position={[0, -0.014, 0]} receiveShadow>
            <cylinderGeometry args={[2.8, 2.92, 0.028, 72]} />
            <meshStandardMaterial
              color="#ebe4d9"
              roughness={0.68}
              metalness={0.03}
              envMapIntensity={0.32}
            />
          </mesh>

          {/* Warm brushed-brass recessed gallery perimeter inlay */}
          <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[2.78, 2.815, 72]} />
            <meshStandardMaterial color="#b08d57" roughness={0.28} metalness={0.82} />
          </mesh>

          {/* Curved panoramic acoustic walnut slat colonnade in background (smooth from every orbit angle) */}
          {atelierSlatAngles.map((angle, idx) => {
            const radius = 8.4;
            const x = Math.sin(angle) * radius;
            const z = Math.cos(angle) * radius;
            return (
              <mesh
                key={idx}
                position={[x, 2.35, z]}
                rotation={[0, angle, 0]}
                receiveShadow
              >
                <boxGeometry args={[0.14, 4.7, 0.24]} />
                <meshStandardMaterial color="#6e543e" roughness={0.68} metalness={0.05} />
              </mesh>
            );
          })}

          {/* Warm architectural overhead diffuser */}
          <mesh position={[0, 4.85, 0]}>
            <boxGeometry args={[5.8, 0.04, 3.6]} />
            <meshStandardMaterial
              color="#fff7ed"
              emissive="#ffedd5"
              emissiveIntensity={0.95}
              roughness={0.2}
            />
          </mesh>
        </group>
      )}

      {/* 4. INDUSTRIAL HALL (Machinery / Precision Engineering Bay) */}
      {showroom === 'industrial-hall' && (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.012, 0]} receiveShadow>
            <planeGeometry args={[56, 56]} />
            <meshStandardMaterial
              map={concrete.map}
              color="#4b5563"
              roughness={0.58}
              metalness={0.22}
              envMapIntensity={0.45}
            />
          </mesh>
          <gridHelper args={[14, 14, '#f59e0b', '#2b3240']} position={[0, 0.012, 0]} />
          {[-3.4, 3.4].map((x, idx) => (
            <mesh key={idx} position={[x, 2.1, -3.6]}>
              <boxGeometry args={[0.18, 4.2, 0.18]} />
              <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.78} />
            </mesh>
          ))}
          <mesh position={[0, 4.15, -3.6]}>
            <boxGeometry args={[7.0, 0.18, 0.18]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.38} metalness={0.55} />
          </mesh>
        </group>
      )}

      {/* 5. ARCHITECTURE SITE (Natural Daylight Site & Stone Plinth) */}
      {showroom === 'architecture-site' && (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
            <circleGeometry args={[48, 64]} />
            <meshStandardMaterial color="#9aa697" roughness={0.92} metalness={0.0} />
          </mesh>
          <mesh position={[0, 0.005, 2.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[1.8, 4.2]} />
            <meshStandardMaterial color="#dcd6cc" roughness={0.82} metalness={0.02} />
          </mesh>
        </group>
      )}
    </group>
  );
}
