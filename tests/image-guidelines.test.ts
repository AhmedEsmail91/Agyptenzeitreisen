import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  RECOMMENDED_IMAGE_SIZE,
  assessImageSize,
  meetsMinimumImageSize,
} from '../src/modules/media/image-guidelines.ts';

describe('meetsMinimumImageSize', () => {
  it('accepts the recommended size and the exact minimum', () => {
    assert.equal(meetsMinimumImageSize(RECOMMENDED_IMAGE_SIZE.width, RECOMMENDED_IMAGE_SIZE.height), true);
    assert.equal(meetsMinimumImageSize(1200, 800), true);
  });

  it('judges the long and the short side, whatever the orientation', () => {
    assert.equal(meetsMinimumImageSize(800, 1200), true);
    assert.equal(meetsMinimumImageSize(3000, 4000), true);
  });

  it('refuses images below the minimum', () => {
    assert.equal(meetsMinimumImageSize(1199, 800), false);
    assert.equal(meetsMinimumImageSize(1200, 799), false);
    assert.equal(meetsMinimumImageSize(640, 480), false);
  });
});

describe('assessImageSize', () => {
  it('has no advice for a sharp landscape photo', () => {
    assert.deepEqual(assessImageSize(2400, 1600), []);
    assert.deepEqual(assessImageSize(4000, 3000), []);
    assert.deepEqual(assessImageSize(1920, 1080), []);
  });

  it('flags portrait photos', () => {
    assert.deepEqual(assessImageSize(3000, 4000), ['PORTRAIT']);
  });

  it('flags square and panoramic photos as an unusual ratio', () => {
    assert.deepEqual(assessImageSize(2400, 2400), ['UNUSUAL_RATIO']);
    assert.deepEqual(assessImageSize(4000, 1200), ['UNUSUAL_RATIO']);
  });

  it('flags photos too narrow for the full-width galleries', () => {
    assert.deepEqual(assessImageSize(1600, 1067), ['LOW_RESOLUTION']);
    assert.deepEqual(assessImageSize(900, 1200), ['PORTRAIT', 'LOW_RESOLUTION']);
  });

  it('ignores unknown dimensions', () => {
    assert.deepEqual(assessImageSize(0, 0), []);
  });
});
