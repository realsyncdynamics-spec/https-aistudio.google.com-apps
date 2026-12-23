import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCssFilterString,
  computeScrollChoreographyTransform,
  duplicateSectionItem,
  normalizePageSchema,
  reorderList,
} from './schemaUtils';
import { buildExportFiles } from './exportProject';
import { computeSpotlightPopoverPosition, computeUnionRect } from './onboardingUtils';
import {
  createAiGovernanceTemplate,
  createProductLaunchTemplate,
  createSaasDarkTemplate,
  DEFAULT_IMAGE_FILTERS,
} from '../templates';
import {
  applyDesignConceptToPage,
  applyGlobalStylePatchToPage,
  DESIGN_CONCEPTS,
  getContrastInk,
  getSurfaceTokens,
  isLightColor,
} from './designConcepts';

test('computeScrollChoreographyTransform interpolates smoothly and clamps progress', () => {
  const cfg = {
    enabled: true,
    rotationX: 0.4,
    rotationY: 2.0,
    rotationZ: -0.2,
    scaleDelta: 0.2,
    zoomDelta: 0.5,
  };

  const start = computeScrollChoreographyTransform(cfg, 1.0, -0.5);
  assert.equal(start.rotationY, 0);
  assert.equal(start.scale, 1);
  assert.equal(start.cameraZ, 5.2);

  const mid = computeScrollChoreographyTransform(cfg, 1.0, 0.5);
  assert.equal(mid.rotationY, 1.0);
  assert.equal(mid.scale, 1.1);

  const end = computeScrollChoreographyTransform(cfg, 1.0, 1.5);
  assert.equal(end.rotationX, 0.4);
  assert.equal(end.rotationY, 2.0);
  assert.equal(end.rotationZ, -0.2);
  assert.ok(Math.abs(end.scale - 1.2) < 1e-6);
  assert.ok(end.cameraZ < start.cameraZ);
});

test('computeScrollChoreographyTransform returns identity when disabled', () => {
  const res = computeScrollChoreographyTransform(
    {
      enabled: false,
      rotationX: 1,
      rotationY: 2,
      rotationZ: 3,
      scaleDelta: 0.5,
      zoomDelta: 0.5,
    },
    1,
    0.8,
  );
  assert.equal(res.rotationX, 0);
  assert.equal(res.rotationY, 0);
  assert.equal(res.scale, 1);
});

test('buildCssFilterString formats canvas filter pipeline accurately', () => {
  assert.equal(
    buildCssFilterString(DEFAULT_IMAGE_FILTERS),
    'brightness(100%) contrast(100%) saturate(100%) blur(0px)',
  );
  assert.equal(
    buildCssFilterString({
      ...DEFAULT_IMAGE_FILTERS,
      brightness: 1.25,
      contrast: 0.9,
      saturation: 1.4,
      blur: 2.5,
    }),
    'brightness(125%) contrast(90%) saturate(140%) blur(2.5px)',
  );
});

test('reorderList and duplicateSectionItem preserve immutability', () => {
  const input = ['a', 'b', 'c', 'd'];
  const reordered = reorderList(input, 0, 2);
  assert.deepEqual(reordered, ['b', 'c', 'a', 'd']);
  assert.deepEqual(input, ['a', 'b', 'c', 'd']);

  const tpl = createSaasDarkTemplate();
  const original = tpl.sections[0];
  const dup = duplicateSectionItem(original);
  assert.notEqual(dup.id, original.id);
  assert.equal(dup.label, `${original.label} (Kopie)`);
  assert.equal(dup.type, original.type);
});

test('normalizePageSchema recovers gracefully from malformed or partial data', () => {
  const fallback = normalizePageSchema(null);
  assert.ok(fallback.sections.length >= 3);

  const partial = normalizePageSchema({
    brandName: 'Helios Robotics',
    theme: { accentColor: '#10B981', backgroundColor: '#0A0C10' },
    sections: [
      {
        id: 'h1',
        type: 'hero3d',
        label: 'Hero',
        content: { headline: 'Autonome Fertigung', subheadline: 'Präzision in Echtzeit.' },
      },
    ],
  });
  assert.equal(partial.brandName, 'Helios Robotics');
  assert.equal(partial.theme.accentColor, '#10B981');
  assert.equal(partial.sections.length, 1);
  assert.ok(partial.sections[0].scene3d?.enabled);
});

test('buildExportFiles produces standalone React + R3F project without builder deps', () => {
  const page = createProductLaunchTemplate();
  const files = buildExportFiles(page);
  const paths = files.map((f) => f.path);

  assert.ok(paths.includes('package.json'));
  assert.ok(paths.includes('src/App.tsx'));
  assert.ok(paths.includes('src/components/Scene3D.tsx'));
  assert.ok(paths.includes('src/schema.json'));

  const pkg = JSON.parse(files.find((f) => f.path === 'package.json')!.content);
  assert.ok(pkg.dependencies['@react-three/fiber']);
  assert.ok(pkg.dependencies['framer-motion']);
  assert.equal(pkg.dependencies['zundo'], undefined);
  assert.equal(pkg.dependencies['@dnd-kit/core'], undefined);

  const exportedSchema = JSON.parse(files.find((f) => f.path === 'src/schema.json')!.content);
  assert.equal(exportedSchema.brandName, page.brandName);
  assert.equal(exportedSchema.sections.length, page.sections.length);

  const exportedApp = files.find((f) => f.path === 'src/App.tsx')!.content;
  assert.ok(exportedApp.includes("section.type === 'testimonials'"));
  assert.ok(exportedApp.includes("section.type === 'ctaFooter'"));
  assert.ok(exportedApp.includes('ScrollTrigger'));

  const readme = files.find((f) => f.path === 'README.md')!.content;
  assert.ok(readme.includes('npm install'));
  assert.ok(readme.includes('npm run dev'));
  assert.ok(readme.includes('Magic Generate'));
  assert.ok(readme.includes('Scroll-Trigger-Choreografie'));
  assert.ok(readme.includes('Speichern & auf 3D-Screen'));
  assert.ok(readme.includes('Schema-JSON laden'));
});

test('computeUnionRect and computeSpotlightPopoverPosition clamp cleanly within viewport', () => {
  const union = computeUnionRect(
    [
      { left: 500, top: 0, width: 200, height: 52 },
      { left: 1100, top: 0, width: 320, height: 52 },
    ],
    6,
  );
  assert.ok(union);
  assert.equal(union.left, 494);
  assert.equal(union.top, 0);
  assert.equal(union.width, 932);

  const posRight = computeSpotlightPopoverPosition(
    { left: 0, top: 52, width: 276, height: 848 },
    1440,
    900,
    388,
    278,
    'right',
  );
  assert.equal(posRight.left, 292);
  assert.ok(posRight.top >= 16 && posRight.top + 278 <= 884);

  const posLeft = computeSpotlightPopoverPosition(
    { left: 1136, top: 52, width: 304, height: 848 },
    1440,
    900,
    388,
    278,
    'left',
  );
  assert.equal(posLeft.left, 732);
  assert.ok(posLeft.left >= 16);
});

test('createAiGovernanceTemplate includes all requested EU AI Act sections, 3D night cyan scene, and clean export', () => {
  const page = createAiGovernanceTemplate();
  assert.equal(page.sections.length, 5);

  const hero = page.sections.find((s) => s.type === 'hero3d')!;
  assert.equal(hero.content.headline, 'KI einsetzen. Compliance behalten.');
  assert.equal(hero.content.primaryCtaLabel, 'Demo anfragen');
  assert.equal(hero.content.secondaryCtaLabel, 'Produkt ansehen');
  assert.equal(hero.scene3d?.modelType, 'glass-torus');
  assert.equal(hero.scene3d?.envPreset, 'night');
  assert.equal(hero.scene3d?.material.emissive, '#06b6d4');

  const bento = page.sections.find((s) => s.type === 'bento')!;
  assert.deepEqual(
    bento.content.bentoItems?.map((i) => i.title),
    ['KI-Inventar', 'Risikoklassifizierung', 'Automatische Dokumentation', 'Audit-Trail'],
  );

  const testimonials = page.sections.find((s) => s.type === 'testimonials')!;
  assert.equal(testimonials.content.testimonials?.length, 3);

  const pricing = page.sections.find((s) => s.type === 'pricing')!;
  assert.deepEqual(
    pricing.content.pricingTiers?.map((t) => t.name),
    ['Starter', 'Business', 'Enterprise'],
  );
  assert.equal(pricing.content.pricingTiers?.[2].price, 'Auf Anfrage');

  const cta = page.sections.find((s) => s.type === 'ctaFooter')!;
  assert.equal(cta.content.headline, 'Jetzt Compliance-Lücken in 15 Minuten finden');
  assert.deepEqual(
    cta.content.footerLinks?.map((l) => l.label),
    ['Impressum', 'Datenschutz', 'Kontakt'],
  );

  const exportFiles = buildExportFiles(page);
  const schemaJson = JSON.parse(exportFiles.find((f) => f.path === 'src/schema.json')!.content);
  assert.equal(schemaJson.sections.length, 5);
});

test('designConcepts light/dark contrast helpers and holistic concept switching work deterministically', () => {
  assert.equal(isLightColor('#FAFAF9'), true);
  assert.equal(isLightColor('#07090F'), false);
  assert.equal(getContrastInk('#C8A26A'), '#0B0C10');
  assert.equal(getContrastInk('#1D4ED8'), '#FFFFFF');

  const base = createAiGovernanceTemplate();
  assert.equal(DESIGN_CONCEPTS.length, 4);

  const whitePremium = applyDesignConceptToPage(base, 'white-premium');
  assert.equal(whitePremium.theme.designConcept, 'white-premium');
  assert.equal(whitePremium.theme.layoutComposition, 'split-balanced');
  assert.equal(isLightColor(whitePremium.theme.backgroundColor), true);
  assert.equal(whitePremium.sections[0].scene3d?.envPreset, 'studio');
  assert.equal(whitePremium.sections[0].content.headline, base.sections[0].content.headline);

  const editorial = applyDesignConceptToPage(base, 'editorial-design');
  assert.equal(editorial.theme.fontDisplay, 'Playfair Display');
  assert.equal(editorial.theme.borderRadius, 'sharp');
  assert.equal(editorial.theme.layoutComposition, 'editorial-asymmetric');
  assert.equal(editorial.sections[0].scene3d?.material.roughness, 0.72);

  const craft = applyDesignConceptToPage(base, 'craft-luxury');
  assert.equal(craft.theme.fontDisplay, 'Fraunces');
  assert.equal(craft.theme.layoutComposition, 'craft-atelier');
  assert.equal(craft.sections[0].scene3d?.envPreset, 'sunset');

  const tokens = getSurfaceTokens('#FAFAF9', '#FFFFFF', '#0F172A', '#1D4ED8', true);
  assert.equal(tokens.isLight, true);
  assert.equal(tokens.ctaText, '#FFFFFF');

  const patched = applyGlobalStylePatchToPage(whitePremium, {
    layoutComposition: 'cinematic-stage',
    materialPreset: 'titanium',
    motionProfile: 'minimal',
  });
  assert.equal(patched.theme.layoutComposition, 'cinematic-stage');
  assert.equal(patched.sections[0].scene3d?.material.metalness, 0.92);
  assert.equal(patched.sections[1].motion.parallaxStrength, 0);
});
