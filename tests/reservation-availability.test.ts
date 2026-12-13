import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  evaluateReservationAvailability,
  parseTime,
  zonedClock,
  type AvailabilityConfig,
} from '../src/modules/settings/reservation-availability.ts';

const WEEKDAYS_9_TO_18: AvailabilityConfig = {
  mode: 'SCHEDULED',
  days: [1, 2, 3, 4, 5],
  startTime: '09:00',
  endTime: '18:00',
  timezone: 'Europe/Berlin',
};

// 2026-06-15 is a Monday. Berlin is UTC+2 in June (CEST).
const at = (iso: string) => new Date(iso);

describe('evaluateReservationAvailability', () => {
  it('is always open in ALWAYS_OPEN mode, whatever the time', () => {
    const config = { ...WEEKDAYS_9_TO_18, mode: 'ALWAYS_OPEN' as const };
    assert.deepEqual(evaluateReservationAvailability(config, at('2026-06-14T03:00:00Z')), {
      open: true,
      reason: 'ALWAYS_OPEN',
    });
  });

  it('is always closed in DISABLED mode, even inside the hours', () => {
    const config = { ...WEEKDAYS_9_TO_18, mode: 'DISABLED' as const };
    assert.deepEqual(evaluateReservationAvailability(config, at('2026-06-15T10:00:00Z')), {
      open: false,
      reason: 'DISABLED',
    });
  });

  it('opens at the start time (inclusive) in the business timezone', () => {
    // 07:00 UTC = 09:00 in Berlin.
    const result = evaluateReservationAvailability(WEEKDAYS_9_TO_18, at('2026-06-15T07:00:00Z'));
    assert.deepEqual(result, { open: true, reason: 'WITHIN_HOURS' });
  });

  it('is closed one minute before opening and reports later today', () => {
    const result = evaluateReservationAvailability(WEEKDAYS_9_TO_18, at('2026-06-15T06:59:00Z'));
    assert.deepEqual(result, {
      open: false,
      reason: 'OUTSIDE_HOURS',
      next: { weekday: 1, time: '09:00', daysAhead: 0 },
    });
  });

  it('closes at the end time (exclusive)', () => {
    // 16:00 UTC = 18:00 in Berlin.
    const result = evaluateReservationAvailability(WEEKDAYS_9_TO_18, at('2026-06-15T16:00:00Z'));
    assert.equal(result.open, false);
    assert.deepEqual(result.open === false && result.reason === 'OUTSIDE_HOURS' && result.next, {
      weekday: 2,
      time: '09:00',
      daysAhead: 1,
    });
  });

  it('uses the business timezone, not UTC, to decide the day', () => {
    // Friday 23:30 UTC is already Saturday 01:30 in Berlin → closed, next Monday.
    const result = evaluateReservationAvailability(
      { ...WEEKDAYS_9_TO_18, startTime: '00:00', endTime: '23:59' },
      at('2026-06-19T23:30:00Z'),
    );
    assert.equal(result.open, false);
    assert.deepEqual(result.open === false && result.reason === 'OUTSIDE_HOURS' && result.next, {
      weekday: 1,
      time: '00:00',
      daysAhead: 2,
    });
  });

  it('skips non-operating days when finding the next opening', () => {
    // Saturday noon → Monday.
    const result = evaluateReservationAvailability(WEEKDAYS_9_TO_18, at('2026-06-20T10:00:00Z'));
    assert.deepEqual(result.open === false && result.reason === 'OUTSIDE_HOURS' && result.next, {
      weekday: 1,
      time: '09:00',
      daysAhead: 2,
    });
  });

  it('handles daylight-saving time: 09:00 Berlin is 08:00 UTC in winter', () => {
    // 2026-12-14 is a Monday; Berlin is UTC+1.
    assert.equal(evaluateReservationAvailability(WEEKDAYS_9_TO_18, at('2026-12-14T07:30:00Z')).open, false);
    assert.equal(evaluateReservationAvailability(WEEKDAYS_9_TO_18, at('2026-12-14T08:00:00Z')).open, true);
  });

  it('fails closed for a schedule that can never open', () => {
    const noDays = { ...WEEKDAYS_9_TO_18, days: [] };
    const backwards = { ...WEEKDAYS_9_TO_18, startTime: '18:00', endTime: '09:00' };
    const malformed = { ...WEEKDAYS_9_TO_18, startTime: '9am' };
    for (const config of [noDays, backwards, malformed]) {
      assert.deepEqual(evaluateReservationAvailability(config, at('2026-06-15T10:00:00Z')), {
        open: false,
        reason: 'OUTSIDE_HOURS',
        next: null,
      });
    }
  });

  it('falls back to UTC for an invalid timezone instead of throwing', () => {
    const config = { ...WEEKDAYS_9_TO_18, timezone: 'Mars/Olympus' };
    assert.equal(evaluateReservationAvailability(config, at('2026-06-15T09:30:00Z')).open, true);
    assert.equal(evaluateReservationAvailability(config, at('2026-06-15T08:30:00Z')).open, false);
  });
});

describe('parseTime', () => {
  it('parses valid 24-hour times', () => {
    assert.equal(parseTime('00:00'), 0);
    assert.equal(parseTime('09:30'), 570);
    assert.equal(parseTime('23:59'), 1439);
  });

  it('rejects malformed times', () => {
    for (const value of ['24:00', '9:00', '12:60', '', 'noon']) assert.equal(parseTime(value), null);
  });
});

describe('zonedClock', () => {
  it('reads the wall clock in the given zone', () => {
    assert.deepEqual(zonedClock(at('2026-06-15T22:15:00Z'), 'Africa/Cairo'), { weekday: 2, minutes: 75 });
  });
});
