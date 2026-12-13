import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { checkReviewPlatformUrl, visibleReviewPlatforms } from '../src/modules/settings/review-platforms.ts';

describe('checkReviewPlatformUrl', () => {
  it('accepts the platform’s own https domains', () => {
    for (const url of [
      'https://www.tripadvisor.de/Attraction_Review-g1-d2',
      'https://tripadvisor.com/x',
      'https://www.tripadvisor.co.uk/x',
    ]) {
      assert.equal(checkReviewPlatformUrl('tripadvisor', url), null, url);
    }
    assert.equal(checkReviewPlatformUrl('holidaycheck', 'https://www.holidaycheck.de/pi/agentur/abc'), null);
    assert.equal(checkReviewPlatformUrl('holidaycheck', 'https://www.holidaycheck.at/x'), null);
  });

  it('rejects plain http', () => {
    assert.equal(checkReviewPlatformUrl('tripadvisor', 'http://www.tripadvisor.de/x'), 'notHttps');
  });

  it('rejects other domains, including look-alikes', () => {
    for (const url of [
      'https://www.holidaycheck.de/x',
      'https://tripadvisor.de.evil.example/x',
      'https://evil-tripadvisor.de/x',
      'https://example.com/tripadvisor.de',
    ]) {
      assert.equal(checkReviewPlatformUrl('tripadvisor', url), 'wrongDomain', url);
    }
  });

  it('rejects malformed URLs, other schemes and embedded credentials', () => {
    assert.equal(checkReviewPlatformUrl('tripadvisor', 'not a url'), 'invalid');
    assert.equal(checkReviewPlatformUrl('tripadvisor', 'javascript:alert(1)'), 'notHttps');
    assert.equal(checkReviewPlatformUrl('tripadvisor', 'https://user:pw@www.tripadvisor.de/x'), 'invalid');
  });
});

describe('visibleReviewPlatforms', () => {
  it('shows only enabled platforms with a valid URL', () => {
    const result = visibleReviewPlatforms({
      tripadvisor: { enabled: true, url: 'https://www.tripadvisor.de/x' },
      holidaycheck: { enabled: false, url: 'https://www.holidaycheck.de/x' },
    });
    assert.deepEqual(result, [{ platform: 'tripadvisor', name: 'Tripadvisor', url: 'https://www.tripadvisor.de/x' }]);
  });

  it('hides enabled platforms without a usable URL', () => {
    const result = visibleReviewPlatforms({
      tripadvisor: { enabled: true, url: '' },
      holidaycheck: { enabled: true, url: 'https://evil.example/x' },
    });
    assert.deepEqual(result, []);
  });
});
