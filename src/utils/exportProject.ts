import JSZip from 'jszip';
import type { PageSchema } from '../types/schema';
import { get3DModelRecord } from './modelAssetLibrary';

export interface ExportFileEntry {
  path: string;
  content: string;
}

/**
 * Generates a clean, standalone React + Tailwind + React-Three-Fiber project
 * directly from the current PageSchema with zero builder dependencies.
 */
export function buildExportFiles(page: PageSchema): ExportFileEntry[] {
  const safeSlug =
    page.brandName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'forma3d-site';

  const packageJson = JSON.stringify(
    {
      name: safeSlug,
      private: true,
      version: '1.0.0',
      type: 'module',
      scripts: {
        dev: 'vite',
        build: 'tsc -b && vite build',
        preview: 'vite preview',
      },
      dependencies: {
        react: '^19.0.1',
        'react-dom': '^19.0.1',
        three: '0.182.0',
        '@react-three/fiber': '^9.0.0',
        '@react-three/drei': '^10.0.0',
        'framer-motion': '^12.0.0',
        gsap: '^3.12.5',
        'lucide-react': '^0.546.0',
      },
      devDependencies: {
        '@tailwindcss/vite': '^4.1.0',
        '@types/react': '^19.0.1',
        '@types/react-dom': '^19.0.1',
        '@types/three': '0.182.0',
        '@vitejs/plugin-react': '^4.3.4',
        tailwindcss: '^4.1.0',
        typescript: '^5.7.2',
        vite: '^6.2.0',
      },
    },
    null,
    2,
  );

  const indexHtml = `<!doctype html>
<html lang="de" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(page.brandName)} — ${escapeHtml(page.name)}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Antonio:wght@400;600;700&family=Archivo+Black&family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..900;1,6..96,400..700&family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Cormorant+Garamond:ital,wght@0,300;0,500;0,600;0,700;1,400;1,600&family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&family=Fraunces:opsz,wght@9..144,300..900&family=JetBrains+Mono:wght@400;500;700&family=Outfit:wght@300..900&family=Playfair+Display:ital,wght@0,400..900;1,400..700&family=Plus+Jakarta+Sans:wght@400..800&family=Space+Mono:wght@400;700&family=Syne:wght@400..800&display=swap" rel="stylesheet" />
  </head>
  <body style="background:${page.theme.backgroundColor};color:${page.theme.textColor};">
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`;

  const viteConfig = `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
});
`;

  const tsconfig = JSON.stringify(
    {
      compilerOptions: {
        target: 'ES2022',
        lib: ['ES2022', 'DOM', 'DOM.Iterable'],
        module: 'ESNext',
        skipLibCheck: true,
        moduleResolution: 'bundler',
        jsx: 'react-jsx',
        strict: true,
        noEmit: true,
      },
      include: ['src'],
    },
    null,
    2,
  );

  const indexCss = `@import "tailwindcss";

@layer base {
  body {
    font-family: '${page.theme.fontBody}', system-ui, sans-serif;
    background-color: ${page.theme.backgroundColor};
    color: ${page.theme.textColor};
  }
  h1, h2, h3 {
    font-family: '${page.theme.fontDisplay}', system-ui, sans-serif;
  }
}
`;

  const mainTsx = `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`;

  const scene3dTsx = `import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Float } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

export interface ExportedSceneProps {
  config: {
    modelType: string;
    customModelUrl?: string;
    material: {
      color: string;
      accentColor: string;
      roughness: number;
      metalness: number;
      transmission: number;
      ior: number;
      emissive: string;
      emissiveIntensity: number;
    };
    envPreset: string;
    autoRotate: boolean;
    autoRotateSpeed: number;
    orbitControls: boolean;
    cameraZoom: number;
    scrollChoreography: {
      enabled: boolean;
      rotationX: number;
      rotationY: number;
      rotationZ: number;
      scaleDelta: number;
      zoomDelta: number;
    };
  };
  screenImageUrl?: string;
  scrollProgress?: number;
}

const GROUNDED_TYPES = new Set([
  'ferrari-458',
  'gt-classic-rally',
  'custom-glb',
  'automotive-coupe',
  'architecture-villa',
  'artisan-table',
]);

function StudioEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envScene = new RoomEnvironment();
    const stripGeo = new THREE.PlaneGeometry(14, 1.3);
    const stripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.45, 2.55), side: THREE.DoubleSide });
    for (const z of [-2.4, 0, 2.4]) {
      const m = new THREE.Mesh(stripGeo, stripMat);
      m.position.set(0, 5.2, z);
      m.rotation.x = Math.PI / 2;
      envScene.add(m);
    }
    const rt = pmrem.fromScene(envScene, 0.035);
    scene.environment = rt.texture;
    return () => {
      scene.environment = null;
      rt.dispose();
      stripGeo.dispose();
      stripMat.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

function RealCarGlbModel({ config, scrollProgress = 0 }: ExportedSceneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [root, setRoot] = useState<THREE.Group | null>(null);
  const modelType = config.modelType;

  useEffect(() => {
    let active = true;
    const loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('/draco/');
    loader.setDRACOLoader(draco);

    const url =
      modelType === 'custom-glb' && config.customModelUrl
        ? config.customModelUrl
        : modelType === 'ferrari-458'
          ? '/models/ferrari-458.glb'
          : '/models/gt-rally-chassis.glb';
    loader.load(url, (gltf) => {
      if (!active) return;
      const obj = gltf.scene;
      obj.traverse((c) => {
        if (c instanceof THREE.Mesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });
      if (modelType === 'ferrari-458') {
        const aoTex = new THREE.TextureLoader().load('/models/ferrari_ao.png');
        const aoPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(0.655 * 4, 1.3 * 4),
          new THREE.MeshBasicMaterial({ map: aoTex, blending: THREE.MultiplyBlending, premultipliedAlpha: true, transparent: true, depthWrite: false }),
        );
        aoPlane.rotation.x = -Math.PI / 2;
        aoPlane.position.y = 0.008;
        obj.add(aoPlane);
      }
      const box = new THREE.Box3().setFromObject(obj);
      const size = box.getSize(new THREE.Vector3());
      const scale = 4.35 / Math.max(size.x, size.y, size.z, 0.001);
      obj.scale.setScalar(scale);
      const nb = new THREE.Box3().setFromObject(obj);
      const center = nb.getCenter(new THREE.Vector3());
      obj.position.set(-center.x, -nb.min.y, -center.z);
      const wrap = new THREE.Group();
      wrap.add(obj);
      setRoot(wrap);
    });

    return () => {
      active = false;
      draco.dispose();
    };
  }, [modelType]);

  useEffect(() => {
    if (!root) return;
    const paint = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(config.material.color),
      metalness: Math.max(0.6, config.material.metalness),
      roughness: Math.min(0.28, Math.max(0.08, config.material.roughness)),
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.5,
    });
    root.traverse((c) => {
      if (!(c instanceof THREE.Mesh)) return;
      const matName = Array.isArray(c.material) ? c.material[0]?.name ?? '' : c.material?.name ?? '';
      if (matName === 'Body_Color' || matName === 'BodyPaint' || c.name === 'body') {
        c.material = paint;
      }
    });
    return () => {
      paint.dispose();
    };
  }, [root, config.material.color, config.material.metalness, config.material.roughness]);

  useFrame((_, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const t = Math.max(0, Math.min(1, scrollProgress));
    const eased = t * t * (3 - 2 * t);
    const ch = config.scrollChoreography;
    if (config.autoRotate) {
      g.rotation.y += delta * config.autoRotateSpeed * 0.45;
    } else if (ch.enabled) {
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, ch.rotationY * eased, 5, delta);
    }
  });

  return (
    <group ref={groupRef} position={[0, -0.78, 0]}>
      {root && <primitive object={root} />}
    </group>
  );
}

function CompositeModel({ config, screenImageUrl, scrollProgress = 0 }: ExportedSceneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const texture = useMemo(() => {
    if (!screenImageUrl) return null;
    const loader = new THREE.TextureLoader();
    const tex = loader.load(screenImageUrl);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [screenImageUrl]);

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  useFrame((_, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const t = Math.max(0, Math.min(1, scrollProgress));
    const eased = t * t * (3 - 2 * t);
    const ch = config.scrollChoreography;
    if (config.autoRotate) {
      g.rotation.y += delta * config.autoRotateSpeed * 0.65;
    } else if (ch.enabled) {
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, ch.rotationY * eased, 5, delta);
    }
    if (ch.enabled) {
      g.rotation.x = THREE.MathUtils.damp(g.rotation.x, ch.rotationX * eased, 5, delta);
      g.rotation.z = THREE.MathUtils.damp(g.rotation.z, ch.rotationZ * eased, 5, delta);
      const s = 1 + ch.scaleDelta * eased;
      g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, s, 5, delta));
    }
  });

  const { material: m, modelType } = config;

  if (modelType === 'smartphone-mockup') {
    return (
      <group ref={groupRef}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.38, 2.74, 0.14]} />
          <meshPhysicalMaterial color={m.color} roughness={m.roughness} metalness={m.metalness} clearcoat={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.075]}>
          <planeGeometry args={[1.24, 2.56]} />
          <meshStandardMaterial color={texture ? '#ffffff' : '#18181b'} map={texture ?? undefined} roughness={0.18} metalness={0.05} />
        </mesh>
        <mesh position={[0.32, 0.88, -0.09]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.05, 24]} />
          <meshStandardMaterial color={m.accentColor} metalness={0.9} roughness={0.2} />
        </mesh>
      </group>
    );
  }

  if (modelType === 'laptop-mockup' || modelType === 'floating-panel') {
    return (
      <group ref={groupRef}>
        <mesh position={[0, 0.2, 0]} castShadow>
          <boxGeometry args={[2.8, 1.72, 0.1]} />
          <meshPhysicalMaterial color={m.color} roughness={m.roughness} metalness={m.metalness} />
        </mesh>
        <mesh position={[0, 0.2, 0.055]}>
          <planeGeometry args={[2.6, 1.54]} />
          <meshStandardMaterial color={texture ? '#ffffff' : '#18181b'} map={texture ?? undefined} roughness={0.2} metalness={0.05} />
        </mesh>
        {modelType === 'laptop-mockup' && (
          <mesh position={[0, -0.72, 0.68]} rotation={[0.08, 0, 0]} castShadow>
            <boxGeometry args={[2.82, 0.08, 1.68]} />
            <meshStandardMaterial color={m.color} roughness={Math.min(1, m.roughness + 0.15)} metalness={m.metalness} />
          </mesh>
        )}
      </group>
    );
  }

  if (modelType === 'ferrari-458' || modelType === 'gt-classic-rally' || modelType === 'custom-glb') {
    return <RealCarGlbModel config={config} scrollProgress={scrollProgress} />;
  }

  if (modelType === 'automotive-coupe') {
    return (
      <group ref={groupRef} position={[0, -0.5, 0]}>
        <mesh position={[0, 0.42, 0]} castShadow>
          <boxGeometry args={[3.4, 0.48, 1.55]} />
          <meshPhysicalMaterial color={m.color} roughness={m.roughness} metalness={m.metalness} clearcoat={0.95} />
        </mesh>
        <mesh position={[-0.12, 0.86, 0]} castShadow>
          <boxGeometry args={[1.8, 0.44, 1.32]} />
          <meshPhysicalMaterial color="#111827" roughness={0.08} metalness={0.2} clearcoat={1} />
        </mesh>
        {[[1.08, 0.34, 0.78], [1.08, 0.34, -0.78], [-1.08, 0.34, 0.78], [-1.08, 0.34, -0.78]].map(([x, y, z], idx) => (
          <mesh key={idx} position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.34, 0.34, 0.22, 24]} />
            <meshStandardMaterial color="#18181b" roughness={0.75} />
          </mesh>
        ))}
      </group>
    );
  }

  if (modelType === 'architecture-villa') {
    return (
      <group ref={groupRef} position={[0, -0.75, 0]}>
        <mesh position={[0, 0.55, 0]} castShadow>
          <boxGeometry args={[2.5, 1.1, 1.65]} />
          <meshStandardMaterial color={m.color} roughness={0.65} />
        </mesh>
        <mesh position={[0.3, 1.48, -0.05]} castShadow>
          <boxGeometry args={[2.3, 0.92, 1.75]} />
          <meshStandardMaterial color="#f5f5f4" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.55, 0.84]}>
          <planeGeometry args={[1.8, 0.88]} />
          <meshPhysicalMaterial color="#93c5fd" roughness={0.08} metalness={0.15} />
        </mesh>
      </group>
    );
  }

  if (modelType === 'artisan-table') {
    return (
      <group ref={groupRef} position={[0, -0.45, 0]}>
        <mesh position={[0, 0.82, 0]} castShadow>
          <boxGeometry args={[2.7, 0.1, 1.15]} />
          <meshPhysicalMaterial color={m.color} roughness={0.44} clearcoat={0.2} />
        </mesh>
        {[-0.95, 0.95].map((x, idx) => (
          <mesh key={idx} position={[x, 0.4, 0]} castShadow>
            <boxGeometry args={[0.09, 0.76, 0.96]} />
            <meshStandardMaterial color="#27272a" roughness={0.42} metalness={0.75} />
          </mesh>
        ))}
      </group>
    );
  }

  if (modelType === 'industrial-turbine' || modelType === 'luxury-chronograph') {
    return (
      <group ref={groupRef}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.92, 0.92, 0.65, 36]} />
          <meshPhysicalMaterial color={m.color} roughness={m.roughness} metalness={Math.max(0.7, m.metalness)} />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[1.06, 0.08, 16, 48]} />
          <meshStandardMaterial color={m.accentColor} roughness={0.2} metalness={0.9} />
        </mesh>
      </group>
    );
  }

  return (
    <group ref={groupRef}>
      <mesh castShadow receiveShadow>
        <torusKnotGeometry args={[0.92, 0.28, 128, 28]} />
        <meshPhysicalMaterial
          color={m.color}
          roughness={m.roughness}
          metalness={m.metalness}
          transmission={m.transmission}
          ior={m.ior}
          thickness={1.2}
          emissive={m.emissive}
          emissiveIntensity={m.emissiveIntensity}
        />
      </mesh>
      <mesh rotation={[Math.PI / 3, 0.4, 0]}>
        <torusGeometry args={[1.45, 0.035, 16, 64]} />
        <meshStandardMaterial color={m.accentColor} roughness={0.22} metalness={0.92} />
      </mesh>
    </group>
  );
}

export function Scene3D(props: ExportedSceneProps) {
  const grounded = GROUNDED_TYPES.has(props.config.modelType);
  return (
    <div className="w-full h-full min-h-[360px]">
      <Canvas
        dpr={[1, 2]}
        shadows="percentage"
        camera={{ position: grounded ? [3.9, 1.32, 4.1] : [0, 0.2, 5.2 / (props.config.cameraZoom || 1)], fov: grounded ? 36 : 42 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace }}
      >
        <StudioEnvironment />
        <hemisphereLight args={['#b8d0ff', '#1f2937', 0.85]} />
        <directionalLight position={[5, 7, 5]} intensity={1.9} color="#fff4e0" castShadow />
        <directionalLight position={[-5, 2, -4]} intensity={0.95} color="#93c5fd" />
        <Suspense fallback={null}>
          {grounded ? (
            <CompositeModel {...props} />
          ) : (
            <Float speed={1.5} rotationIntensity={0.25} floatIntensity={0.35}>
              <CompositeModel {...props} />
            </Float>
          )}
        </Suspense>
        {props.config.orbitControls && <OrbitControls enableDamping enableZoom={false} />}
      </Canvas>
    </div>
  );
}
`;

  const appTsx =
    page.canvasMode === 'freeform' && page.creativeGraph
      ? `import { useEffect, useMemo, useState } from 'react';
import schema from './schema.json';
import { Scene3D } from './components/Scene3D';

function formatColor(c: any): string {
  if (!c) return '#FFFFFF';
  if (c.space === 'oklch' && c.oklch) {
    return c.alpha < 0.999
      ? \`oklch(\${(c.oklch.l * 100).toFixed(1)}% \${c.oklch.c} \${c.oklch.h} / \${c.alpha})\`
      : \`oklch(\${(c.oklch.l * 100).toFixed(1)}% \${c.oklch.c} \${c.oklch.h})\`;
  }
  if (c.space === 'display-p3' && c.displayP3) {
    return c.alpha < 0.999
      ? \`color(display-p3 \${c.displayP3.r} \${c.displayP3.g} \${c.displayP3.b} / \${c.alpha})\`
      : \`color(display-p3 \${c.displayP3.r} \${c.displayP3.g} \${c.displayP3.b})\`;
  }
  return c.hex || '#FFFFFF';
}

function buildSurface(s: any): string {
  if (!s || !s.stops?.length) return '#08090C';
  const list = s.stops.map((st: any) => \`\${formatColor(st.color)} \${st.position}%\`).join(', ');
  if (s.kind === 'solid') return formatColor(s.stops[0].color);
  if (s.kind === 'radial') return \`radial-gradient(circle at 50% 45%, \${list})\`;
  if (s.kind === 'conic') return \`conic-gradient(from \${s.angle || 0}deg, \${list})\`;
  if (s.kind === 'mesh' || s.kind === 'liquid' || s.kind === 'shader-field') {
    const base = formatColor(s.stops[0].color);
    const blobs = s.stops.map((st: any, i: number) =>
      \`radial-gradient(circle at \${st.x ?? (20 + i * 25)}% \${st.y ?? (25 + i * 20)}%, \${formatColor(st.color)} 0%, transparent 62%)\`
    );
    return \`\${blobs.join(', ')}, \${base}\`;
  }
  return \`linear-gradient(\${s.angle || 135}deg, \${list})\`;
}

export default function App() {
  const [vw, setVw] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 1440));
  const [nodes, setNodes] = useState<any[]>(() => (schema as any).creativeGraph?.nodes ?? []);

  useEffect(() => {
    const onResize = () => setVw(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const graph: any = (schema as any).creativeGraph;
  const bp = vw < 640 ? 'mobile' : vw < 1024 ? 'tablet' : 'desktop';
  const artW = bp === 'mobile' ? 390 : bp === 'tablet' ? 768 : 1440;
  const artH = graph?.artboardHeight?.[bp] ?? 1600;
  const scale = Math.min(1, vw / artW);
  const bg = useMemo(() => buildSurface(graph?.background), [graph]);

  const runAction = (act: any) => {
    if (!act || act.type === 'none') return;
    if (act.type === 'scroll-to') {
      window.scrollTo({ top: act.targetY * scale, behavior: 'smooth' });
      return;
    }
    setNodes((prev) =>
      prev.map((n) => {
        if (n.id !== act.targetNodeId || !n.scene3d) return n;
        if (act.type === 'set-3d-paint') {
          return { ...n, scene3d: { ...n.scene3d, material: { ...n.scene3d.material, color: act.color } } };
        }
        if (act.type === 'toggle-3d-explode') {
          return { ...n, scene3d: { ...n.scene3d, interactive: { ...(n.scene3d.interactive ?? {}), explodedAmount: act.amount } } };
        }
        return n;
      }),
    );
  };

  return (
    <div style={{ background: bg, minHeight: '100vh', overflowX: 'hidden' }}>
      <div style={{ width: artW * scale, height: artH * scale, margin: '0 auto', position: 'relative' }}>
        <div style={{ width: artW, height: artH, transform: \`scale(\${scale})\`, transformOrigin: 'top left', position: 'relative' }}>
          {nodes.slice().sort((a, b) => a.zIndex - b.zIndex).map((node) => {
            if (!node.visible) return null;
            const f = node.frames[bp];
            return (
              <div
                key={node.id}
                style={{
                  position: 'absolute',
                  left: f.x,
                  top: f.y,
                  width: f.width,
                  height: f.height,
                  zIndex: node.zIndex,
                  opacity: node.effects?.opacity ?? 1,
                  transform: f.rotation ? \`rotate(\${f.rotation}deg)\` : undefined,
                }}
              >
                {node.type === 'text' && (
                  <div
                    style={{
                      fontFamily: \`'\${node.typography?.fontFamily || 'DM Sans'}', sans-serif\`,
                      fontSize: (node.typography?.fontSize || 18) * (bp === 'mobile' ? 0.56 : bp === 'tablet' ? 0.72 : 1),
                      fontWeight: node.typography?.fontWeight || 500,
                      lineHeight: node.typography?.lineHeight || 1.2,
                      color: formatColor(node.typography?.color),
                      writingMode: node.typography?.writingMode || 'horizontal-tb',
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {node.text}
                  </div>
                )}
                {node.type === 'image' && node.imageUrl && (
                  <img src={node.imageUrl} alt={node.imageAlt || node.name} className="h-full w-full object-cover" />
                )}
                {node.type === 'shape' && (
                  <div className="h-full w-full" style={{ background: buildSurface(node.surface), borderRadius: node.effects?.borderRadius }} />
                )}
                {node.type === 'button' && (
                  <button
                    type="button"
                    onClick={() => runAction(node.interaction)}
                    className="flex h-full w-full items-center justify-center cursor-pointer"
                    style={{
                      background: buildSurface(node.surface),
                      color: formatColor(node.typography?.color),
                      fontFamily: \`'\${node.typography?.fontFamily || 'DM Sans'}', sans-serif\`,
                      fontSize: node.typography?.fontSize || 13,
                      fontWeight: node.typography?.fontWeight || 600,
                      borderRadius: node.effects?.borderRadius,
                    }}
                  >
                    {node.text}
                  </button>
                )}
                {node.type === 'scene3d' && node.scene3d && (
                  <Scene3D config={node.scene3d} scrollProgress={0} />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
`
      : `import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Check } from 'lucide-react';
import schema from './schema.json';
import { Scene3D } from './components/Scene3D';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const trigger = ScrollTrigger.create({
      trigger: document.documentElement,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => setScrollProgress(Number(self.progress.toFixed(3))),
    });
    return () => {
      trigger.kill();
    };
  }, []);

  const assetMap = new Map(schema.assets.map((a) => [a.id, a.src]));

  return (
    <div style={{ backgroundColor: schema.theme.backgroundColor, color: schema.theme.textColor }} className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-black/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <a href="#" className="text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
            {schema.brandName}
          </a>
          <nav className="hidden md:flex items-center gap-6 text-sm text-zinc-300">
            {schema.navLinks.map((link) => (
              <a key={link.label} href={link.href} className="hover:text-white transition-colors whitespace-nowrap shrink-0">
                {link.label}
              </a>
            ))}
          </nav>
          <a
            href="#cta"
            style={{ backgroundColor: schema.theme.accentColor }}
            className="rounded-lg px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0"
          >
            {schema.navCtaLabel}
          </a>
        </div>
      </header>

      <main>
        {schema.sections.map((section) => {
          const screenUrl = section.scene3d?.screenAssetId
            ? assetMap.get(section.scene3d.screenAssetId)
            : undefined;

          return (
            <motion.section
              key={section.id}
              id={section.type === 'ctaFooter' ? 'cta' : section.type}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: section.motion.duration, delay: section.motion.delay }}
              style={{ backgroundColor: section.style.backgroundColor, color: section.style.textColor }}
              className="border-b border-white/5 px-6 py-20"
            >
              <div className="mx-auto max-w-6xl">
                {(section.type === 'hero3d' || section.type === 'showcase3d') && section.scene3d ? (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                    <div className={\`lg:col-span-6 space-y-5 \${section.type === 'showcase3d' ? 'lg:order-2' : ''}\`}>
                      {section.content.kicker && (
                        <p className="text-sm font-medium text-zinc-400">{section.content.kicker}</p>
                      )}
                      {section.type === 'hero3d' ? (
                        <h1 className="text-4xl lg:text-5xl font-bold tracking-tight [text-wrap:balance]">
                          {section.content.headline}
                        </h1>
                      ) : (
                        <h2 className="text-3xl lg:text-4xl font-bold tracking-tight [text-wrap:balance]">
                          {section.content.headline}
                        </h2>
                      )}
                      <p className="text-base leading-relaxed text-zinc-400">{section.content.subheadline}</p>
                      <div className="flex flex-wrap gap-3 pt-2">
                        {section.content.primaryCtaLabel && (
                          <a
                            href={section.content.primaryCtaHref || '#'}
                            style={{ backgroundColor: section.style.accentColor }}
                            className="rounded-lg px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap"
                          >
                            {section.content.primaryCtaLabel}
                          </a>
                        )}
                        {section.content.secondaryCtaLabel && (
                          <a
                            href={section.content.secondaryCtaHref || '#'}
                            className="rounded-lg border border-white/15 px-5 py-2.5 text-sm font-medium text-zinc-200 hover:bg-white/5 whitespace-nowrap"
                          >
                            {section.content.secondaryCtaLabel}
                          </a>
                        )}
                      </div>
                      {section.content.highlights && section.content.highlights.length > 0 && (
                        <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-5">
                          {section.content.highlights.map((h, i) => (
                            <div key={i}>
                              <p className="font-mono text-base font-semibold tabular-nums text-white">{h.value}</p>
                              <p className="mt-0.5 text-xs text-zinc-400">{h.label}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className={\`lg:col-span-6 h-[420px] rounded-2xl border border-white/10 bg-black/30 overflow-hidden \${section.type === 'showcase3d' ? 'lg:order-1' : ''}\`}>
                      <Scene3D
                        config={section.scene3d}
                        screenImageUrl={screenUrl}
                        scrollProgress={scrollProgress}
                      />
                    </div>
                  </div>
                ) : section.type === 'ctaFooter' ? (
                  <div className="space-y-12">
                    <div
                      style={{ backgroundColor: section.style.surfaceColor }}
                      className="rounded-2xl border border-white/10 p-8 md:flex md:items-center md:justify-between md:gap-10 md:p-12"
                    >
                      <div className="max-w-xl space-y-3">
                        {section.content.kicker && (
                          <p className="text-sm font-medium text-zinc-400">{section.content.kicker}</p>
                        )}
                        <h2 className="text-2xl md:text-3xl font-bold tracking-tight [text-wrap:balance]">
                          {section.content.headline}
                        </h2>
                        <p className="text-sm leading-relaxed text-zinc-400">{section.content.subheadline}</p>
                      </div>
                      {section.content.primaryCtaLabel && (
                        <div className="mt-6 shrink-0 md:mt-0">
                          <a
                            href={section.content.primaryCtaHref || '#'}
                            style={{ backgroundColor: section.style.accentColor }}
                            className="inline-block rounded-lg px-6 py-3 text-sm font-semibold text-white whitespace-nowrap"
                          >
                            {section.content.primaryCtaLabel}
                          </a>
                        </div>
                      )}
                    </div>
                    <footer className="flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-zinc-400 md:flex-row md:items-center">
                      <p>{section.content.copyright || '© 2026 Studio'}</p>
                      <nav className="flex flex-wrap items-center gap-6">
                        {(section.content.footerLinks ?? []).map((link) => (
                          <a key={link.label} href={link.href} className="hover:text-zinc-200 whitespace-nowrap">
                            {link.label}
                          </a>
                        ))}
                      </nav>
                    </footer>
                  </div>
                ) : (
                  <div className="space-y-10">
                    <div className="max-w-2xl space-y-3">
                      {section.content.kicker && (
                        <p className="text-sm font-medium text-zinc-400">{section.content.kicker}</p>
                      )}
                      <h2 className="text-3xl font-bold tracking-tight [text-wrap:balance]">
                        {section.content.headline}
                      </h2>
                      <p className="text-base text-zinc-400">{section.content.subheadline}</p>
                    </div>

                    {section.type === 'bento' && section.content.bentoItems && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                        {section.content.bentoItems.map((item) => {
                          const imgSrc = item.assetId ? assetMap.get(item.assetId) : undefined;
                          return (
                            <div
                              key={item.id}
                              className={\`rounded-xl border border-white/10 overflow-hidden flex flex-col justify-between \${item.span === 2 ? 'md:col-span-2' : ''}\`}
                              style={{ backgroundColor: section.style.surfaceColor }}
                            >
                              {imgSrc && (
                                <img
                                  src={imgSrc}
                                  alt={item.title}
                                  className="h-48 w-full object-cover border-b border-white/10"
                                />
                              )}
                              <div className="p-6">
                                <p className="text-xs text-zinc-400">{item.kicker}</p>
                                <h3 className="mt-2 text-lg font-semibold">{item.title}</h3>
                                <p className="mt-2 text-sm text-zinc-400">{item.description}</p>
                                {item.metric && (
                                  <p className="mt-4 font-mono text-sm font-medium tabular-nums" style={{ color: section.style.accentColor }}>
                                    {item.metric}
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {section.type === 'testimonials' && section.content.testimonials && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {section.content.testimonials.map((item) => (
                          <blockquote
                            key={item.id}
                            className="rounded-xl border border-white/10 p-6 flex flex-col justify-between"
                            style={{ backgroundColor: section.style.surfaceColor }}
                          >
                            <p className="text-sm leading-relaxed text-zinc-200">„{item.quote}“</p>
                            <footer className="mt-6 border-t border-white/10 pt-4">
                              <p className="font-mono text-xs font-medium tabular-nums" style={{ color: section.style.accentColor }}>
                                {item.outcome}
                              </p>
                              <p className="mt-2 text-sm font-semibold text-zinc-100">{item.author}</p>
                              <p className="text-xs text-zinc-400">
                                {item.role} · {item.company}
                              </p>
                            </footer>
                          </blockquote>
                        ))}
                      </div>
                    )}

                    {section.type === 'pricing' && section.content.pricingTiers && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {section.content.pricingTiers.map((tier) => (
                          <div
                            key={tier.id}
                            className="rounded-xl border border-white/10 p-6 flex flex-col justify-between"
                            style={{
                              backgroundColor: section.style.surfaceColor,
                              borderColor: tier.highlighted ? section.style.accentColor : undefined,
                            }}
                          >
                            <div>
                              <div className="flex items-baseline justify-between gap-2">
                                <h3 className="text-lg font-semibold">{tier.name}</h3>
                                {tier.highlighted && (
                                  <span className="text-xs font-medium" style={{ color: section.style.accentColor }}>
                                    Empfohlen
                                  </span>
                                )}
                              </div>
                              <p className="mt-3 text-3xl font-bold tabular-nums">{tier.price}</p>
                              <p className="text-xs text-zinc-400">{tier.period}</p>
                              <p className="mt-3 text-sm text-zinc-400">{tier.description}</p>
                              <ul className="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm text-zinc-300">
                                {tier.features.map((f) => (
                                  <li key={f} className="flex items-start gap-2">
                                    <Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: section.style.accentColor }} />
                                    <span>{f}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                            <button
                              type="button"
                              style={{ backgroundColor: tier.highlighted ? section.style.accentColor : 'rgba(255,255,255,0.08)' }}
                              className="mt-6 w-full rounded-lg py-2.5 text-sm font-semibold text-white"
                            >
                              {tier.ctaLabel}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.section>
          );
        })}
      </main>
    </div>
  );
}
`;

  const readme = `# ${page.brandName}

Exportiert mit **SYNC Studio — 3D · DESIGN · AI · MOTION · WEB · by RealSync Dynamics & AI**.
Eigenständiges React 19 + Tailwind CSS v4 + React Three Fiber Projekt ohne Builder-Abhängigkeiten.

## Schnellstart

\`\`\`bash
npm install
npm run dev
\`\`\`

## Produktions-Build & Deployment (Cloudflare Pages / Vercel / Netlify)

\`\`\`bash
npm run build
\`\`\`

Das fertige statische Bundle liegt in \`dist/\` und lässt sich direkt auf **Cloudflare Pages**, **Vercel** oder jedem statischen Webhost veröffentlichen (Build Command: \`npm run build\`, Output Directory: \`dist\`).

## So funktioniert SYNC Studio (5 Schritte)

1. **Vorlage wählen, Projekt verwalten oder per Magic Generate starten (Top-Bar & Sidebar „Projekte“ / „Briefing“)**
   Wähle eine Branchenvorlage (*Autohaus 3D-Konfigurator*, *Schreinerei & Möbel-Manufaktur*, *Architektur-Showroom*, *KI-Governance & Compliance*, *SaaS Dark Glassmorphism*, *3D Product Launch*, *Creative Studio Kinetic*) oder erzeuge über **Magic Generate** eine Landingpage samt 3D-Szene.
2. **Globales Design, Sektionen & Inhalte bearbeiten (Sidebar „Design“ & „Website“)**
   Steuere globale Designkonzepte (*White Premium*, *Cinematic 3D*, *Editorial*, *Craft & Luxury*), sortiere Abschnitte per Drag-and-Drop und bearbeite Texte direkt auf dem Canvas oder im Inspector **Inhalt**.
3. **3D Studio, echte 3D-Modelle, Showroom & Motion Timeline (Top-Bar „3D Studio“ & „Timeline“)**
   Importiere eigene \`.glb\`, \`.gltf\`, \`.obj\`, \`.stl\` oder \`.fbx\` Modelle sowie \`.hdr\`-Beleuchtung, wähle virtuelle Showrooms, setze 3D-Hotspots, steuere Kamera-Presets und konfiguriere **Scroll-Trigger-Choreografie** sowie Keyframes in der **Motion Timeline**.
4. **Medien, Render-to-Image & 3D-Textur-Bridge (Sidebar „Medien“)**
   Lade Bilder hoch oder rendere direkt aus dem 3D Studio, bearbeite sie (Zuschnitt, Filter-Presets, Tints) und projiziere sie mit **Speichern & auf 3D-Screen** als WebP auf 3D-Displays.
5. **Vorschau, Grafikqualität, Export ZIP & Schema-Import (Top-Bar)**
   Prüfe Desktop, Tablet, Mobil, die **Grafikqualität** (*3D Hoch*, *3D Mobil*, *Statisch*) und die **Vorschau**, exportiere das Projekt mit **Export ZIP** oder lade Entwürfe per **Schema-JSON laden**.

## Hinweis zu Musterinhalten
Prüfe vor der Veröffentlichung alle Texte, rechtlichen Angaben (Impressum/Datenschutz) sowie 3D-Modelle und ersetze prozedurale Konzeptmodelle bei Bedarf durch deine freigegebenen Hersteller- oder CAD-Dateien.
`;

  return [
    { path: 'package.json', content: packageJson },
    { path: 'index.html', content: indexHtml },
    { path: 'vite.config.ts', content: viteConfig },
    { path: 'tsconfig.json', content: tsconfig },
    { path: 'src/index.css', content: indexCss },
    { path: 'src/main.tsx', content: mainTsx },
    { path: 'src/schema.json', content: JSON.stringify(page, null, 2) },
    { path: 'src/components/Scene3D.tsx', content: scene3dTsx },
    { path: 'src/App.tsx', content: appTsx },
    { path: 'README.md', content: readme },
  ];
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function downloadProjectZip(page: PageSchema): Promise<void> {
  const zip = new JSZip();

  // Bundle local built-in or blob image assets into public/assets/ so the exported project runs fully offline
  const rewrittenAssets = await Promise.all(
    page.assets.map(async (asset) => {
      if (asset.src.startsWith('data:')) {
        return asset;
      }
      try {
        const res = await fetch(asset.src);
        if (!res.ok) return asset;
        const blob = await res.blob();
        const ext = blob.type.includes('webp')
          ? 'webp'
          : blob.type.includes('png')
            ? 'png'
            : 'jpg';
        const safeId = asset.id.replace(/[^a-z0-9_-]/gi, '');
        const fileName = `${safeId || 'asset'}.${ext}`;
        zip.file(`public/assets/${fileName}`, blob);
        return {
          ...asset,
          src: `/assets/${fileName}`,
          originalSrc: `/assets/${fileName}`,
        };
      } catch {
        return asset;
      }
    }),
  );

  // Bundle uploaded custom GLB/GLTF/OBJ/STL/FBX models from IndexedDB or blob URLs into public/models/
  let usesCustomGlb = false;
  const rewrittenSections = await Promise.all(
    page.sections.map(async (sec) => {
      if (sec.scene3d?.modelType !== 'custom-glb') return sec;
      const assetId = sec.scene3d.customModelAssetId;
      const ext = sec.scene3d.customModelFormat || 'glb';
      const safeName = (sec.scene3d.customModelName || `model-${sec.id}.${ext}`)
        .toLowerCase()
        .replace(/[^a-z0-9._-]+/g, '-');
      const targetPublicPath = `/models/${safeName}`;

      if (assetId) {
        const rec = await get3DModelRecord(assetId);
        if (rec) {
          zip.file(`public${targetPublicPath}`, rec.bytes);
          usesCustomGlb = true;
          return {
            ...sec,
            scene3d: {
              ...sec.scene3d,
              customModelUrl: targetPublicPath,
            },
          };
        }
      }

      if (sec.scene3d.customModelUrl && sec.scene3d.customModelUrl.startsWith('blob:')) {
        try {
          const res = await fetch(sec.scene3d.customModelUrl);
          if (res.ok) {
            const buf = await res.arrayBuffer();
            zip.file(`public${targetPublicPath}`, buf);
            usesCustomGlb = true;
            return {
              ...sec,
              scene3d: {
                ...sec.scene3d,
                customModelUrl: targetPublicPath,
              },
            };
          }
        } catch {
          // Blob unavailable
        }
      }
      return sec;
    }),
  );

  const exportPage: PageSchema = {
    ...page,
    assets: rewrittenAssets,
    sections: rewrittenSections,
  };

  // Bundle local real 3D GLB car assets + Draco decoder + freeform studio images if used
  const usedModelTypes = new Set<string>([
    ...exportPage.sections
      .map((s) => s.scene3d?.modelType)
      .filter((v): v is NonNullable<typeof v> => Boolean(v)),
    ...(exportPage.creativeGraph?.nodes
      .map((n) => n.scene3d?.modelType)
      .filter((v): v is NonNullable<typeof v> => Boolean(v)) ?? []),
  ]);
  const extraPublicFiles: string[] = [];
  if (usedModelTypes.has('ferrari-458')) {
    extraPublicFiles.push('/models/ferrari-458.glb', '/models/ferrari_ao.png');
  }
  if (usedModelTypes.has('gt-classic-rally')) {
    extraPublicFiles.push('/models/gt-rally-chassis.glb', '/models/gt-rally-wheel.glb');
  }
  for (const node of exportPage.creativeGraph?.nodes ?? []) {
    if (node.imageUrl && node.imageUrl.startsWith('/images/')) {
      extraPublicFiles.push(node.imageUrl);
    }
  }
  if (extraPublicFiles.some((p) => p.startsWith('/models/')) || usesCustomGlb) {
    extraPublicFiles.push(
      '/draco/draco_decoder.js',
      '/draco/draco_decoder.wasm',
      '/draco/draco_wasm_wrapper.js',
    );
  }
  await Promise.all(
    extraPublicFiles.map(async (publicPath) => {
      try {
        const res = await fetch(publicPath);
        if (!res.ok) return;
        const buf = await res.arrayBuffer();
        zip.file(`public${publicPath}`, buf);
      } catch {
        // Optional bundle file unavailable
      }
    }),
  );

  const files = buildExportFiles(exportPage);
  for (const file of files) {
    zip.file(file.path, file.content);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  const slug =
    page.brandName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'forma3d-project';

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slug}-react-3d.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
