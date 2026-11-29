import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getChannelLabel,
  LANG_STORAGE_KEY,
  normalizeLang,
  TRANSLATIONS,
  translateMaterialCategory,
  translateRegionLabel,
} from './i18n.ts';

test('i18n normalizes language codes safely defaulting to Spanish', () => {
  assert.equal(LANG_STORAGE_KEY, 'amatohtli-lang');
  assert.equal(normalizeLang('en'), 'en');
  assert.equal(normalizeLang('es'), 'es');
  assert.equal(normalizeLang(null), 'es');
  assert.equal(normalizeLang('fr'), 'es');
});

test('ES and EN dictionaries define matching top-level and guide keys using local verified copy only', () => {
  assert.deepEqual(Object.keys(TRANSLATIONS.es), Object.keys(TRANSLATIONS.en));
  assert.deepEqual(Object.keys(TRANSLATIONS.es.nav), Object.keys(TRANSLATIONS.en.nav));
  assert.equal(TRANSLATIONS.es.guide.modeBadge, 'Guía del archivo · 100% local');
  assert.equal(TRANSLATIONS.en.guide.modeBadge, 'Archive guide · 100% local');

  const serialized = JSON.stringify(TRANSLATIONS).toLowerCase();
  assert.equal(serialized.includes('100% local'), true);
});

test('channel, region, and material translators cover ES and EN labels cleanly', () => {
  assert.equal(getChannelLabel('catalog_api', 'en'), 'Pathway 1 · Museum Open API');
  assert.equal(translateRegionLabel('Mesoamérica', 'en'), 'Mesoamerica');
  assert.equal(translateMaterialCategory('Oro y metalurgia', 'en'), 'Gold & Metallurgy');
  assert.equal(translateRegionLabel('Andes', 'es'), 'Andes');
});
