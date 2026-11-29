import test from 'node:test';
import assert from 'node:assert/strict';
import { getLegalSectionCopy, LEGAL_TABS, type LegalSection } from './copy-legal.ts';

test('getLegalSectionCopy covers all 3 legal tabs in ES and EN cleanly', () => {
  const sections: LegalSection[] = ['copyright', 'privacy', 'legal'];
  assert.equal(LEGAL_TABS.length, 3);
  for (const section of sections) {
    const es = getLegalSectionCopy(section, 'es');
    const en = getLegalSectionCopy(section, 'en');
    assert.ok(es.title && en.title);
    assert.equal(es.blocks.length, en.blocks.length);
  }
  const privacyEn = JSON.stringify(getLegalSectionCopy('privacy', 'en'));
  assert.ok(privacyEn.includes('amatohtli_atlas_last_row'));
  assert.ok(privacyEn.includes('thumb.wikimedia.org'));
  assert.ok(privacyEn.includes('res.cloudinary.com'));
});
