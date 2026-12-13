import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { SLUG_PATTERN, slugFromTitle, slugify } from '../src/lib/utils/slug.ts';

describe('slugify', () => {
  it('spells out German umlauts and ß', () => {
    assert.equal(slugify('Nilkreuzfahrt für Genießer'), 'nilkreuzfahrt-fuer-geniesser');
    assert.equal(slugify('Ägypten Rundreise'), 'aegypten-rundreise');
  });

  it('produces URL-safe slugs', () => {
    for (const title of ['Kairo & Gizeh!', '  Luxor – Assuan  ', 'Café Ré']) {
      assert.match(slugify(title), SLUG_PATTERN, title);
    }
  });
});

describe('slugFromTitle', () => {
  it('prefers the German title, then English', () => {
    assert.equal(slugFromTitle({ de: 'Kairo', en: 'Cairo' }), 'kairo');
    assert.equal(slugFromTitle({ de: '', en: 'Cairo' }), 'cairo');
  });
});
