import test from 'node:test';
import assert from 'node:assert/strict';
import { Recurrence } from '@rrulenet/recurrence';
import { EventSchedule, EventSet } from '../dist/index.mjs';

test('fixed-offset event windows survive JSON across a UTC day boundary', () => {
  const recurrence = Recurrence.parse({
    rruleString: 'DTSTART;TZID="+05:45":20260307T001500\nRRULE:FREQ=DAILY;COUNT=3\nEXDATE;TZID="+05:45":20260308T001500',
  });
  const events = EventSet.fromJSON({ kind: 'event-set', id: 'events', version: '1', members: [
    { kind: 'interval', id: 'slot', start: '2026-03-06T18:30:00Z', end: '2026-03-08T18:30:00Z' },
  ] });
  const schedule = new EventSchedule({ recurrence, events, timezone: '+05:45', transform: { kind: 'during' } });
  const restored = EventSchedule.fromJSON(JSON.parse(JSON.stringify(schedule)));
  assert.equal(restored.timezone, '+05:45');
  assert.equal(restored.recurrence.tzid, '+05:45');
  assert.deepEqual(restored.occurrences().map(value => value.toInstant().toString()), ['2026-03-06T18:30:00Z']);
});
