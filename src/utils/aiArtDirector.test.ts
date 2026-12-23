import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyModelCategory,
  computeOptimalCameraFraming,
  DEFAULT_SUBJECT_BOUNDS,
} from './sceneFramingEngine';
import {
  analyzeDesignGraphQuality,
  applyArtDirectorConceptToGraph,
  applyVisualCritiqueRefinements,
  BRAND_TONE_NUANCES,
  GEMINI_SELECTABLE_MODELS,
  type ArtDirectorConceptBlueprint,
} from './aiArtDirector';
import {
  createFreeformAgenturShowcase,
  createFreeformArchitekturShowcase,
  createFreeformAutohausShowcase,
  createFreeformLuxusShowcase,
  createFreeformSchreinereiShowcase,
  createFreeformTechShowcase,
} from '../templates/freeformShowcases';

test('sceneFramingEngine classifies industry 3D models and computes telephoto hero framing', () => {
  assert.equal(classifyModelCategory('ferrari-458'), 'automotive');
  assert.equal(classifyModelCategory('architecture-villa'), 'architecture');
  assert.equal(classifyModelCategory('artisan-table'), 'furniture');
  assert.equal(classifyModelCategory('luxury-chronograph'), 'luxury-macro');
  assert.equal(classifyModelCategory('industrial-turbine'), 'industrial');
  assert.equal(classifyModelCategory('kinetic-sculpture'), 'abstract');

  const widePose = computeOptimalCameraFraming({
    modelType: 'ferrari-458',
    bounds: DEFAULT_SUBJECT_BOUNDS.automotive,
    aspect: 1400 / 590,
    preset: 'hero',
    cameraZoom: 1.24,
  });

  assert.equal(widePose.category, 'automotive');
  assert.equal(widePose.fov, 28);
  assert.ok(widePose.fillRatio >= 0.84, `Expected hero fill >= 0.84, got ${widePose.fillRatio}`);
  assert.ok(widePose.distance > 3 && widePose.distance < 8.5, `Unexpected distance ${widePose.distance}`);

  const detailPose = computeOptimalCameraFraming({
    modelType: 'ferrari-458',
    bounds: DEFAULT_SUBJECT_BOUNDS.automotive,
    aspect: 1400 / 590,
    preset: 'detail',
    cameraZoom: 1.15,
  });
  assert.ok(detailPose.distance < widePose.distance, 'Detail camera must move closer than hero camera');
});

test('all 6 upgraded agency showcases pass deterministic quality audit with high scores', () => {
  const showcases = [
    { name: 'Autohaus Kronberg', page: createFreeformAutohausShowcase() },
    { name: 'Schreinerei Bergmann', page: createFreeformSchreinereiShowcase() },
    { name: 'Atelier Valen', page: createFreeformLuxusShowcase() },
    { name: 'Nordlicht Atelier', page: createFreeformAgenturShowcase() },
    { name: 'Keller & Sohn Architektur', page: createFreeformArchitekturShowcase() },
    { name: 'Aether Dynamics', page: createFreeformTechShowcase() },
  ];

  for (const sc of showcases) {
    assert.ok(sc.page.creativeGraph, `${sc.name} must contain a CreativeGraphDocument`);
    const report = analyzeDesignGraphQuality(sc.page.creativeGraph!);
    assert.ok(
      report.overallScore >= 85,
      `${sc.name} scored ${report.overallScore}/100 (< 85). Weaknesses: ${JSON.stringify(report.weaknesses)}`,
    );
    const highIssues = report.weaknesses.filter((w) => w.severity === 'hoch');
    assert.equal(
      highIssues.length,
      0,
      `${sc.name} should have zero high-severity issues, found: ${JSON.stringify(highIssues)}`,
    );
  }
});

test('analyzeDesignGraphQuality detects small 3D hero, dead vertical gap, and low contrast', () => {
  const base = createFreeformAutohausShowcase().creativeGraph!;
  const weakened = {
    ...base,
    artboardHeight: { ...base.artboardHeight, desktop: 2600 },
    nodes: base.nodes.map((n) => {
      if (n.type === 'scene3d' && n.scene3d) {
        return {
          ...n,
          frames: { ...n.frames, desktop: { ...n.frames.desktop, width: 420 } },
          scene3d: { ...n.scene3d, cameraZoom: 0.78 },
        };
      }
      if (n.type === 'text' && n.typography) {
        return {
          ...n,
          typography: {
            ...n.typography,
            fillMode: 'solid' as const,
            color: { ...n.typography.color, hex: '#14151C', alpha: 1 },
          },
        };
      }
      return n;
    }),
  };

  const report = analyzeDesignGraphQuality(weakened);
  assert.ok(report.overallScore < 78, `Weakened graph should score < 78, got ${report.overallScore}`);
  assert.ok(report.weaknesses.some((w) => w.dimension === '3D-Inszenierung'));
  assert.ok(report.weaknesses.some((w) => w.dimension === 'Weißraum'));
  assert.ok(report.weaknesses.some((w) => w.dimension === 'Farbdramaturgie'));

  const refined = applyVisualCritiqueRefinements(weakened, {
    cameraZoom: 1.3,
    reduceVerticalGap: true,
    boostContrast: true,
    simplifyDecorativeNodes: true,
  });

  const afterReport = analyzeDesignGraphQuality(refined);
  assert.ok(
    afterReport.overallScore > report.overallScore + 10,
    `Refined score (${afterReport.overallScore}) should markedly beat weak score (${report.overallScore})`,
  );
  assert.ok(
    refined.artboardHeight.desktop < 2000,
    `Expected trimmed desktop height < 2000, got ${refined.artboardHeight.desktop}`,
  );
});

test('applyArtDirectorConceptToGraph transforms palette, fonts, 3D staging, clutter, and mobile frames', () => {
  const base = createFreeformAutohausShowcase().creativeGraph!;
  const concept: ArtDirectorConceptBlueprint = {
    id: 'concept-minimal-obsidian',
    title: 'Obsidian Monolith',
    tagline: 'Kompromisslose Reduktion auf den V8',
    rationale: 'Maximale Produktpräsenz mit klarer Typografie und hohem Weißraumkontrast.',
    toneNuance: 'minimalistisch',
    layoutArchetype: 'monolith-hero',
    activeStyles: ['minimalism', 'cinematic'],
    palette: {
      background: '#050608',
      backgroundSecondary: '#11131A',
      surface: '#161922',
      text: '#F8FAFC',
      mutedText: '#CBD5E1',
      accent: '#D97706',
    },
    surfaceKind: 'radial',
    typography: {
      displayFont: 'Syne',
      bodyFont: 'DM Sans',
      backdropText: 'V8 ATELIER',
      headline: 'SKULPTUR AUS MARANELLO.',
      subheadline: 'Handverlesen für Sammler.',
      specsLine: '570 PS · 9.000 U/MIN · 4.497 CCM',
      ctaLabel: 'BESICHTIGUNG BUCHEN',
      fillMode: 'gradient',
      extrude3D: false,
    },
    staging3d: {
      cameraPreset: 'low-angle',
      cameraZoom: 1.32,
      envPreset: 'night',
      paintColor: '#1E293B',
      paintFinish: 'matte',
      heroPlacement: 'center-dominant',
    },
    effects: {
      grainOpacity: 0.04,
      vignette: 0.28,
      filmLook: true,
      cursorEffect: 'spotlight',
      particles: 'dust',
    },
    reduceClutter: true,
  };

  const transformed = applyArtDirectorConceptToGraph(base, concept);
  const sceneNode = transformed.nodes.find((n) => n.type === 'scene3d');
  assert.ok(sceneNode?.scene3d);
  assert.equal(sceneNode!.scene3d!.cameraPreset, 'low-angle');
  assert.equal(sceneNode!.scene3d!.cameraZoom, 1.32);
  assert.equal(sceneNode!.scene3d!.material.color, '#1E293B');
  assert.equal(sceneNode!.scene3d!.interactive?.paintFinish, 'matte');
  assert.equal(transformed.nodes.some((n) => n.text === 'V8 ATELIER'), true);
  assert.equal(transformed.nodes.some((n) => n.text === 'SKULPTUR AUS MARANELLO.'), true);

  for (const node of transformed.nodes.filter((n) => n.visible)) {
    assert.ok(
      node.frames.mobile.x + node.frames.mobile.width <= 392,
      `Mobile overflow on ${node.id}: ${node.frames.mobile.x + node.frames.mobile.width}`,
    );
  }
});

test('catalog exposes 8 brand tone nuances and 3 valid selectable Gemini models', () => {
  assert.equal(BRAND_TONE_NUANCES.length, 8);
  assert.equal(GEMINI_SELECTABLE_MODELS.length, 3);
  const ids = GEMINI_SELECTABLE_MODELS.map((m) => m.id);
  assert.deepEqual(ids, ['gemini-3.5-flash-lite', 'gemini-helium', 'gemini-4-hydrogen']);
});
