import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validate3DModelFile,
  evaluateTimelineAtProgress,
  DEFAULT_TIMELINE_KEYFRAMES,
  createProjectRecord,
  duplicateProjectRecord,
  FEATURE_STATUS_MATRIX,
  isRealCarModel,
  CAR_PAINT_SWATCHES,
} from './studioCore';
import {
  createAutomotiveTemplate,
  createCraftFurnitureTemplate,
  createArchitectureTemplate,
  STARTER_TEMPLATES,
} from '../templates';
import { normalizePageSchema } from './schemaUtils';
import { buildExportFiles } from './exportProject';
import { createStored3DModelMeta, formatFileSizeLabel } from './modelAssetLibrary';
import { applyDesignConceptToPage } from './designConcepts';

test('validate3DModelFile accepts GLB, GLTF, OBJ, STL, FBX and rejects USDZ with conversion guidance', () => {
  for (const ext of ['glb', 'gltf', 'obj', 'stl', 'fbx']) {
    const res = validate3DModelFile(`fahrzeug.${ext}`, 2 * 1024 * 1024);
    assert.equal(res.valid, true, `Expected ${ext} to be valid`);
    assert.equal(res.format, ext);
  }

  const usdz = validate3DModelFile('sofa.usdz', 3 * 1024 * 1024);
  assert.equal(usdz.valid, false);
  assert.match(usdz.error ?? '', /USDZ.*GLB/i);

  const tooBig = validate3DModelFile('factory.glb', 80 * 1024 * 1024);
  assert.equal(tooBig.valid, false);
  assert.match(tooBig.error ?? '', /50 MB/);

  const warnBig = validate3DModelFile('villa.glb', 25 * 1024 * 1024);
  assert.equal(warnBig.valid, true);
  assert.ok(warnBig.warning && warnBig.warning.length > 0);
});

test('evaluateTimelineAtProgress smoothly interpolates keyframes across [0, 1]', () => {
  const start = evaluateTimelineAtProgress(DEFAULT_TIMELINE_KEYFRAMES, 0);
  const mid = evaluateTimelineAtProgress(DEFAULT_TIMELINE_KEYFRAMES, 0.5);
  const end = evaluateTimelineAtProgress(DEFAULT_TIMELINE_KEYFRAMES, 1);

  assert.equal(start.rotationY, DEFAULT_TIMELINE_KEYFRAMES[0].rotationY);
  assert.ok(mid.rotationY > start.rotationY && mid.rotationY < end.rotationY);
  assert.ok(mid.cameraZoom > start.cameraZoom);
  assert.equal(end.cameraZoom, DEFAULT_TIMELINE_KEYFRAMES[2].cameraZoom);
});

test('createProjectRecord and duplicateProjectRecord create isolated deep clones', () => {
  const page = createAutomotiveTemplate();
  const rec = createProjectRecord(page);
  const copy = duplicateProjectRecord(rec);

  assert.notEqual(copy.id, rec.id);
  assert.notEqual(copy.page.id, rec.page.id);
  assert.match(copy.name, /\(Kopie\)/);

  copy.page.brandName = 'Geänderte Marke';
  assert.equal(rec.page.brandName, 'Autohaus Kronberg');
});

test('new real-world industry templates include real 3D subjects, showrooms, hotspots, and zero fabricated testimonials', () => {
  const templates = [
    createAutomotiveTemplate(),
    createCraftFurnitureTemplate(),
    createArchitectureTemplate(),
  ];

  assert.ok(STARTER_TEMPLATES.length >= 7);

  for (const tpl of templates) {
    assert.ok(tpl.brief, `Template ${tpl.templateId} must include a client brief`);
    const hasTestimonials = tpl.sections.some((s) => s.type === 'testimonials');
    assert.equal(
      hasTestimonials,
      false,
      `Template ${tpl.templateId} must not fabricate fake testimonials`,
    );
    const hero3d = tpl.sections.find((s) => s.type === 'hero3d');
    assert.ok(hero3d?.scene3d, `Template ${tpl.templateId} must have a hero3d scene`);
    assert.ok(
      hero3d.scene3d.hotspots && hero3d.scene3d.hotspots.length >= 2,
      `Template ${tpl.templateId} should include interactive 3D hotspots`,
    );
  }
});

test('normalizePageSchema preserves real 3D GLB car models, bento photography, and brief metadata', () => {
  const auto = createAutomotiveTemplate();
  const normalized = normalizePageSchema(auto);
  const hero = normalized.sections.find((s) => s.type === 'hero3d');
  const showcase = normalized.sections.find((s) => s.type === 'showcase3d');
  const bento = normalized.sections.find((s) => s.type === 'bento');

  assert.equal(hero?.scene3d?.modelType, 'ferrari-458');
  assert.equal(showcase?.scene3d?.modelType, 'gt-classic-rally');
  assert.equal(isRealCarModel('ferrari-458'), true);
  assert.equal(isRealCarModel('gt-classic-rally'), true);
  assert.equal(isRealCarModel('glass-torus'), false);
  assert.ok(CAR_PAINT_SWATCHES.length >= 8);
  assert.equal(normalized.brief?.industry, 'automotive');
  assert.ok(
    bento?.content.bentoItems?.every((item) => Boolean(item.assetId)),
    'Automotive Bento gallery should attach bespoke studio photography to every card',
  );
});

test('buildExportFiles includes SYNC Studio README, Cloudflare/Vercel deployment guidance, and real GLB car export', () => {
  const files = buildExportFiles(createAutomotiveTemplate());
  const readme = files.find((f) => f.path === 'README.md');
  const scene = files.find((f) => f.path === 'src/components/Scene3D.tsx');

  assert.ok(readme);
  assert.match(readme.content, /SYNC Studio/);
  assert.match(readme.content, /Cloudflare Pages/);
  assert.ok(scene);
  assert.match(scene.content, /ferrari-458/);
  assert.match(scene.content, /GLTFLoader/);
  assert.match(scene.content, /DRACOLoader/);
  assert.match(scene.content, /shadows="percentage"/);
  assert.doesNotMatch(scene.content, /PCFSoftShadowMap/);
  assert.ok(FEATURE_STATUS_MATRIX.length >= 8);
});

test('modelAssetLibrary creates normalized metadata and formats file sizes cleanly', () => {
  const meta = createStored3DModelMeta({
    name: 'porsche-taycan.glb',
    format: 'glb',
    fileSizeBytes: 2_621_440,
    provenance: 'oem-cad',
    licenseNote: 'Hersteller-Freigabe 2026',
  });
  assert.ok(meta.id.startsWith('m3d-'));
  assert.equal(meta.name, 'porsche-taycan.glb');
  assert.equal(meta.format, 'glb');
  assert.equal(formatFileSizeLabel(meta.fileSizeBytes), '2.50 MB');
  assert.equal(formatFileSizeLabel(512 * 1024), '512 KB');
});

test('applyDesignConceptToPage couples Website Layout, 3D Showroom, Camera Preset, Car PBR, and Motion Timeline together', () => {
  const base = createAutomotiveTemplate();

  const white = applyDesignConceptToPage(base, 'white-premium');
  const whiteHero = white.sections.find((s) => s.type === 'hero3d');
  assert.equal(white.theme.layoutComposition, 'split-balanced');
  assert.equal(whiteHero?.scene3d?.showroom, 'photo-studio');
  assert.equal(whiteHero?.scene3d?.cameraPreset, 'hero');
  assert.equal(whiteHero?.scene3d?.interactive?.paintFinish, 'metallic');
  assert.equal(whiteHero?.scene3d?.keyframes?.[0]?.label, 'Studio Front');

  const craft = applyDesignConceptToPage(base, 'craft-luxury');
  const craftHero = craft.sections.find((s) => s.type === 'hero3d');
  assert.equal(craft.theme.layoutComposition, 'craft-atelier');
  assert.equal(craftHero?.scene3d?.showroom, 'furniture-atelier');
  assert.equal(craftHero?.scene3d?.cameraPreset, 'low-angle');
  assert.equal(craftHero?.scene3d?.envPreset, 'sunset');
  assert.equal(craftHero?.scene3d?.interactive?.wheelFinish, 'bronze');
  assert.equal(craftHero?.scene3d?.keyframes?.[0]?.label, 'Atelier Low-Angle');

  const editorial = applyDesignConceptToPage(base, 'editorial-design');
  const edHero = editorial.sections.find((s) => s.type === 'hero3d');
  assert.equal(editorial.theme.layoutComposition, 'editorial-asymmetric');
  assert.equal(edHero?.scene3d?.cameraPreset, 'side');
  assert.equal(edHero?.scene3d?.interactive?.paintFinish, 'matte');
});
