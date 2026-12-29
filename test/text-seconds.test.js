import test from 'node:test';
import assert from 'node:assert/strict';
import { Recurrence } from '@rrulenet/recurrence';
import { EventSchedule, EventSet } from '../dist/index.mjs';

test('a restored event schedule describes both seconds before filtering by the event window', () => {
  const recurrence = Recurrence.parse({
    rruleString: 'DTSTART:20260414T000000Z\nRRULE:FREQ=HOURLY;BYMINUTE=15;BYSECOND=10,40;COUNT=2',
  });
  const events = EventSet.fromJSON({ kind: 'event-set', id: 'events', version: '1', members: [
    { kind: 'interval', id: 'slot', start: '2026-04-14T00:15:30Z', end: '2026-04-14T00:16:00Z' },
  ] });
  const schedule = new EventSchedule({ recurrence, events, timezone: 'UTC', transform: { kind: 'during' } });
  const restored = EventSchedule.fromJSON(JSON.parse(JSON.stringify(schedule)));
  assert.deepEqual(restored.occurrences().map(value => value.toInstant().toString()), ['2026-04-14T00:15:40Z']);
  assert.match(restored.recurrence.toText(), /at minute 15 and at second 10 and 40/);
  assert.equal(restored.recurrence.isFullyConvertibleToText(), true);
});
