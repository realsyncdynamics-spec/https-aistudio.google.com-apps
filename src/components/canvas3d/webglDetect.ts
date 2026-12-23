import * as THREE from 'three';

let cachedIsSoftwareGl: boolean | null = null;
let cachedHasWebGL: boolean | null = null;

/**
 * Detects software WebGL renderers (SwiftShader, llvmpipe, softpipe, WARP)
 * strictly from the GPU renderer string so we can keep rendering cost smooth
 * on headless/CPU environments without altering scene content or layout.
 */
export function detectSoftwareWebGL(): boolean {
  if (cachedIsSoftwareGl !== null) return cachedIsSoftwareGl;
  if (typeof document === 'undefined') {
    cachedIsSoftwareGl = true;
    return true;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedHasWebGL = false;
      cachedIsSoftwareGl = true;
      return true;
    }
    cachedHasWebGL = true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedIsSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedIsSoftwareGl;
  } catch {
    cachedHasWebGL = false;
    cachedIsSoftwareGl = true;
    return true;
  }
}

export function isWebGLAvailable(): boolean {
  if (cachedHasWebGL === null) {
    detectSoftwareWebGL();
  }
  return Boolean(cachedHasWebGL);
}

/**
 * Generates a tileable grayscale brushed-metal micro-relief bump/roughness
 * CanvasTexture procedurally (zero external texture files).
 */
export function createBrushedMetalTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y++) {
      const shade = 112 + Math.floor(Math.sin(y * 1.7) * 14 + ((y * 37) % 28));
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, size, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a soft radial contact-shadow CanvasTexture for grounding 3D objects
 * cleanly without multi-pass shadow map overhead.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.05,
      size / 2,
      size / 2,
      size * 0.5,
    );
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a crisp fallback 16:9 dark studio UI screen texture when no
 * custom screen image asset is bound yet.
 */
export function createFallbackScreenTexture(accentHex = '#3B82F6'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0c0e14';
    ctx.fillRect(0, 0, 1024, 640);

    // Subtle grid
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 1024; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 640);
      ctx.stroke();
    }
    for (let y = 0; y < 640; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }

    // Accent spline curve
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(80, 460);
    ctx.bezierCurveTo(280, 420, 420, 210, 620, 260);
    ctx.bezierCurveTo(780, 300, 860, 150, 950, 130);
    ctx.stroke();

    // Header label
    ctx.fillStyle = '#f4f4f5';
    ctx.font = '600 28px sans-serif';
    ctx.fillText('Forma3D Live Screen', 80, 96);
    ctx.fillStyle = '#a1a1aa';
    ctx.font = '400 18px monospace';
    ctx.fillText('3D-Textur-Bridge bereit · Bild aus Medien-Manager projizieren', 80, 132);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
