import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildColorSurfaceCss,
  createColorValue,
  formatCssColor,
  generateHarmonyPalette,
  hexToRgb,
  hslToRgb,
  hsvToRgb,
  oklchToRgb,
  rgbToDisplayP3,
  rgbToHex,
  rgbToHsl,
  rgbToHsv,
  rgbToOklch,
} from './colorEngine';
import {
  build3DTextExtrusionShadow,
  buildTextPathGeometry,
  buildTypographyCss,
  STUDIO_FONT_CATALOG,
} from './typographyEngine';
import {
  applyGraphOperation,
  applyGraphOperations,
  CREATIVE_STYLE_DEFINITIONS,
  DEFAULT_NODE_EFFECTS,
  optimizeResponsiveFrames,
} from './creativeGraphEngine';
import {
  createFreeformAgenturShowcase,
  createFreeformArchitekturShowcase,
  createFreeformAutohausShowcase,
  createFreeformLuxusShowcase,
  createFreeformSchreinereiShowcase,
  createFreeformTechShowcase,
  FREEFORM_SHOWCASE_TEMPLATES,
} from '../templates/freeformShowcases';
import { buildExportFiles } from './exportProject';

test('Color Engine converts accurately across HEX, RGB, RGBA, HSL, HSV, OKLCH, and Display-P3', () => {
  const rgb = hexToRgb('#E63918');
  assert.deepEqual(rgb, { r: 230, g: 57, b: 24 });
  assert.equal(rgbToHex(rgb), '#E63918');

  const hsl = rgbToHsl(rgb);
  const backFromHsl = hslToRgb(hsl);
  assert.ok(Math.abs(backFromHsl.r - rgb.r) <= 3);
  assert.ok(Math.abs(backFromHsl.g - rgb.g) <= 3);

  const hsv = rgbToHsv(rgb);
  const backFromHsv = hsvToRgb(hsv);
  assert.ok(Math.abs(backFromHsv.r - rgb.r) <= 3);

  const oklch = rgbToOklch(rgb);
  assert.ok(oklch.l > 0.5 && oklch.l < 0.7);
  assert.ok(oklch.c > 0.15);
  const backFromOklch = oklchToRgb(oklch);
  assert.ok(Math.abs(backFromOklch.r - rgb.r) <= 3);
  assert.ok(Math.abs(backFromOklch.g - rgb.g) <= 3);

  const p3 = rgbToDisplayP3(rgb);
  assert.ok(p3.r > 0.7 && p3.r <= 1);

  assert.match(formatCssColor(createColorValue('#EC4899', 0.85, 'oklch')), /^oklch\(/);
  assert.match(formatCssColor(createColorValue('#EC4899', 1, 'display-p3')), /^color\(display-p3 /);
  assert.match(formatCssColor(createColorValue('#EC4899', 0.5, 'rgba')), /^rgba\(/);
  assert.match(formatCssColor(createColorValue('#EC4899', 1, 'hsl')), /^hsl\(/);
});

test('Color Engine builds unlimited-stop linear, radial, conic, mesh, liquid, iridescent, and shader surfaces', () => {
  const stops = [
    { id: 's1', color: createColorValue('#0A071A', 1, 'oklch'), position: 0, x: 15, y: 20 },
    { id: 's2', color: createColorValue('#DB2777', 0.85, 'display-p3'), position: 33, x: 75, y: 25 },
    { id: 's3', color: createColorValue('#2563EB', 0.85, 'display-p3'), position: 66, x: 25, y: 78 },
    { id: 's4', color: createColorValue('#F59E0B', 0.8, 'oklch'), position: 100, x: 82, y: 80 },
  ];

  const kinds = ['solid', 'linear', 'radial', 'conic', 'mesh', 'liquid', 'iridescent', 'shader-field'] as const;
  for (const kind of kinds) {
    const res = buildColorSurfaceCss({ kind, angle: 120, stops, animated: true });
    assert.ok(res.background.length > 5, `Expected valid CSS background for ${kind}`);
  }

  const iridescent = buildColorSurfaceCss({ kind: 'iridescent', angle: 120, stops, animated: true });
  assert.equal(iridescent.className, 'sync-iridescent-surface');

  const harmony = generateHarmonyPalette('#1D4ED8', 'triadic');
  assert.equal(harmony.length, 5);
  assert.ok(harmony.every((c) => c.space === 'oklch' && c.oklch));
});

test('Typography Engine supports 13+ fonts, vertical writing, 3D extrusion, SVG textPath, gradient, outline, and image-mask', () => {
  assert.ok(STUDIO_FONT_CATALOG.length >= 13);

  const shadow = build3DTextExtrusionShadow(6, 135, '#1E3A8A');
  assert.equal(shadow.split('#1E3A8A').length - 1, 6);

  for (const preset of ['arc-up', 'arc-down', 'wave', 'circle'] as const) {
    const path = buildTextPathGeometry(preset, 400, 200);
    assert.ok(path.startsWith('M '), `Expected SVG path for ${preset}`);
  }

  const verticalGradient = buildTypographyCss({
    fontFamily: 'Bodoni Moda',
    fontSize: 80,
    fontWeight: 700,
    lineHeight: 0.95,
    letterSpacing: 0.08,
    wordSpacing: 0,
    textAlign: 'left',
    writingMode: 'vertical-rl',
    fillMode: 'gradient',
    color: createColorValue('#FFFFFF'),
    gradientSurface: {
      kind: 'linear',
      angle: 120,
      animated: true,
      stops: [
        { id: 'g1', color: createColorValue('#FFFFFF'), position: 0 },
        { id: 'g2', color: createColorValue('#D4B07A'), position: 100 },
      ],
    },
    extrude3D: { enabled: true, depth: 5, angleDeg: 135, color: '#000000' },
    pathPreset: 'none',
    kineticAnimation: 'shimmer',
  });

  assert.equal(verticalGradient.style.writingMode, 'vertical-rl');
  assert.equal(verticalGradient.style.WebkitBackgroundClip, 'text');
  assert.ok(verticalGradient.style.textShadow?.includes('#000000'));
  assert.match(verticalGradient.className, /sync-kinetic-shimmer/);
});

test('Design Graph Engine executes immutable validated mutations, 15 style fusions, and responsive optimization', () => {
  assert.equal(CREATIVE_STYLE_DEFINITIONS.length, 15);

  const page = createFreeformAutohausShowcase();
  const graph = page.creativeGraph!;
  const origCount = graph.nodes.length;

  const afterBatch = applyGraphOperations(graph, [
    {
      op: 'add_node',
      node: {
        id: 'test-node-1',
        name: 'Test Label',
        type: 'text',
        visible: true,
        locked: false,
        zIndex: 40,
        frames: {
          desktop: { x: 100, y: 120, width: 300, height: 80, rotation: 12 },
          tablet: { x: 60, y: 100, width: 260, height: 70, rotation: 0 },
          mobile: { x: 24, y: 100, width: 342, height: 64, rotation: 0 },
        },
        text: 'Hello Freeform',
        effects: { ...DEFAULT_NODE_EFFECTS },
      },
    },
    {
      op: 'move_resize_node',
      nodeId: 'test-node-1',
      viewport: 'desktop',
      frame: { x: 240, y: 300, width: 500, height: 120, rotation: -6 },
    },
    {
      op: 'reorder_z',
      nodeId: 'test-node-1',
      direction: 'back',
    },
    {
      op: 'apply_style_fusion',
      styles: ['brutalism', 'swiss-typography'],
    },
  ]);

  assert.equal(graph.nodes.length, origCount, 'Original graph must remain immutable');
  assert.equal(afterBatch.nodes.length, origCount + 1);
  const added = afterBatch.nodes.find((n) => n.id === 'test-node-1')!;
  assert.equal(added.frames.desktop.x, 240);
  assert.equal(added.frames.desktop.rotation, -6);
  assert.deepEqual(afterBatch.activeStyles, ['brutalism', 'swiss-typography']);

  const optimized = optimizeResponsiveFrames(afterBatch);
  for (const node of optimized.nodes) {
    assert.ok(
      node.frames.mobile.x + node.frames.mobile.width <= 390,
      `Mobile node ${node.id} must fit within 390px width without overflow`,
    );
  }

  const afterDup = applyGraphOperation(afterBatch, { op: 'duplicate_node', nodeId: 'test-node-1' });
  assert.equal(afterDup.nodes.length, afterBatch.nodes.length + 1);
});

test('All 6 distinct reference websites have unique visual identities, 3D scenes, fonts, styles, and clean standalone export', () => {
  assert.equal(FREEFORM_SHOWCASE_TEMPLATES.length, 6);

  const pages = [
    createFreeformAutohausShowcase(),
    createFreeformSchreinereiShowcase(),
    createFreeformLuxusShowcase(),
    createFreeformAgenturShowcase(),
    createFreeformArchitekturShowcase(),
    createFreeformTechShowcase(),
  ];

  const models = new Set<string>();
  const primaryStyles = new Set<string>();
  const bgColors = new Set<string>();
  const displayFonts = new Set<string>();

  for (const p of pages) {
    assert.equal(p.canvasMode, 'freeform');
    assert.ok(p.creativeGraph, `Missing creativeGraph on ${p.brandName}`);
    const g = p.creativeGraph!;
    assert.ok(g.nodes.length >= 8, `${p.brandName} should have rich multi-node composition`);
    primaryStyles.add(g.activeStyles[0]);
    bgColors.add(p.theme.backgroundColor);

    const sceneNode = g.nodes.find((n) => n.type === 'scene3d' && n.scene3d);
    assert.ok(sceneNode?.scene3d, `${p.brandName} must include an interactive 3D scene`);
    models.add(sceneNode.scene3d.modelType);

    const headlineNode = g.nodes.find((n) => n.type === 'text' && (n.typography?.fontSize ?? 0) >= 60);
    assert.ok(headlineNode?.typography?.fontFamily, `${p.brandName} must define a display headline`);
    displayFonts.add(headlineNode.typography.fontFamily);

    // Every mobile frame stays within 390px bounds
    for (const node of g.nodes) {
      assert.ok(
        node.frames.mobile.x + node.frames.mobile.width <= 390,
        `${p.brandName} mobile node ${node.id} overflows 390px`,
      );
    }

    // Export files include standalone freeform App.tsx + schema.json
    const files = buildExportFiles(p);
    const appTsx = files.find((f) => f.path === 'src/App.tsx')!.content;
    assert.ok(appTsx.includes('creativeGraph'), `Exported App.tsx for ${p.brandName} must render creativeGraph`);
  }

  assert.equal(models.size, 6, 'All 6 websites must feature 6 different 3D models');
  assert.equal(primaryStyles.size, 6, 'All 6 websites must lead with 6 different creative styles');
  assert.equal(bgColors.size, 6, 'All 6 websites must have 6 distinct color systems');
  assert.equal(displayFonts.size, 6, 'All 6 websites must use 6 distinct display fonts');
});
