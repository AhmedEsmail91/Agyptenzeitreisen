import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { CANONICAL_ORIGIN } from '../src/config/site.ts';

/** The previous deployment domain; it must never be the canonical one again. */
const RETIRED_HOSTS = ['aegyptenreisen.techengineers.dev'];

function filesUnder(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

describe('canonical domain', () => {
  it('is the official production origin: https, no trailing slash', () => {
    assert.equal(CANONICAL_ORIGIN, 'https://agyptenzeitreisen.de');
    assert.equal(new URL(CANONICAL_ORIGIN).origin, CANONICAL_ORIGIN);
  });

  it('no retired deployment domain appears in the application or its config', () => {
    const files = [...filesUnder('src'), 'next.config.ts'].filter((file) => /\.(ts|tsx|json|mjs)$/.test(file));
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      for (const host of RETIRED_HOSTS) {
        assert.ok(!text.includes(host), `${file} still references ${host}`);
      }
    }
  });
});
