import test from 'node:test';
import assert from 'node:assert/strict';
import { Recurrence } from '@rrulenet/recurrence';
import { EventSchedule, EventSet } from '../dist/index.mjs';

test('dense annual recurrence stays bounded by the event window after JSON restoration', () => {
  const recurrence = Recurrence.parse({ rruleString: [
    'DTSTART;VALUE=DATE-TIME;TZID="UTC":20250101T000000',
    `RRULE:FREQ=YEARLY;BYMONTH=1,2,3,4,5,6,7,8,9,10,11,12;BYMONTHDAY=${Array.from({ length: 31 }, (_, i) => i + 1)};BYHOUR=${Array.from({ length: 24 }, (_, i) => i)};BYMINUTE=${Array.from({ length: 60 }, (_, i) => i)};BYSECOND=${Array.from({ length: 60 }, (_, i) => i)}`,
  ].join('\n') });
  const events = EventSet.fromJSON({ kind: 'event-set', id: 'dense', version: '1', members: [
    { id: 'window', kind: 'interval', start: '2025-06-15T12:00:00Z', end: '2025-06-15T12:00:03Z' },
  ] });
  const schedule = new EventSchedule({ events, recurrence, timezone: 'UTC', transform: { kind: 'during' } });
  for (const value of [schedule, EventSchedule.fromJSON(schedule.toJSON())]) {
    assert.deepEqual(value.occurrences().map(date => date.toInstant().toString()), [
      '2025-06-15T12:00:00Z', '2025-06-15T12:00:01Z', '2025-06-15T12:00:02Z',
    ]);
  }
});

test('event schedule JSON retains calendar dates in its recurrence', () => {
  const recurrence = Recurrence.rule({ freq: 'DAILY', start: '2025-01-01', tzid: 'UTC', count: 3 })
    .excludingDates(['2025-01-02']);
  const events = EventSet.fromJSON({ kind: 'event-set', id: 'dates', version: '1', members: [
    { id: 'window', kind: 'interval', start: '2025-01-01T00:00:00Z', end: '2025-01-04T00:00:00Z' },
  ] });
  const schedule = new EventSchedule({ events, recurrence, timezone: 'UTC', transform: { kind: 'during' } });
  const restored = EventSchedule.fromJSON(JSON.parse(JSON.stringify(schedule)));
  assert.equal(restored.toJSON().recurrence.start, '2025-01-01');
  assert.deepEqual(restored.toJSON().recurrence.exclude, [{ dates: ['2025-01-02'] }]);
  assert.deepEqual(restored.occurrences().map(value => value.toPlainDate().toString()), ['2025-01-01', '2025-01-03']);
});

test('event windows retain week-year spillover and Gregorian SKIP dates after JSON restoration', () => {
  for (const [rruleString, day] of [
    ['DTSTART:20270101T090000Z\nRRULE:FREQ=YEARLY;BYWEEKNO=53;COUNT=1', '2027-01-01'],
    ['DTSTART:20260131T090000Z\nRRULE:RSCALE=GREGORIAN;FREQ=MONTHLY;BYMONTHDAY=31;SKIP=BACKWARD;COUNT=6', '2026-02-28'],
    ['DTSTART:20260101T090000Z\nRRULE:RSCALE=GREGORIAN;FREQ=MONTHLY;BYMONTH=4;BYMONTHDAY=-31;SKIP=BACKWARD', '2026-03-31'],
  ]) {
    const recurrence = Recurrence.parse({ rruleString });
    const start = day + 'T09:00:00Z';
    const events = EventSet.fromJSON({ kind: 'event-set', id: 'bounds', version: '1', members: [
      { id: 'window', kind: 'interval', start, end: day + 'T09:00:01Z' },
    ] });
    const schedule = new EventSchedule({ events, recurrence, timezone: 'UTC', transform: { kind: 'during' } });
    for (const value of [schedule, EventSchedule.fromJSON(JSON.parse(JSON.stringify(schedule)))]) {
      assert.deepEqual(value.occurrences().map(date => date.toInstant().toString()), [start], rruleString);
    }
  }
});

test('event windows select Indian calendar Tuesdays after month-day filtering', () => {
  const recurrence = Recurrence.parse({
    rruleString: 'DTSTART:20250101T091523Z\nRRULE:FREQ=MONTHLY;RSCALE=INDIAN;BYMONTHDAY=1,2,3;BYDAY=TU;BYSECOND=23',
  });
  const events = EventSet.fromJSON({ kind: 'event-set', id: 'dates', version: '1', members: [
    { id: 'april', kind: 'interval', start: '2025-04-01T00:00:00Z', end: '2025-05-01T00:00:00Z' },
  ] });
  const schedule = new EventSchedule({ events, recurrence, timezone: 'UTC', transform: { kind: 'during' } });
  for (const value of [schedule, EventSchedule.fromJSON(schedule.toJSON())]) {
    assert.deepEqual(value.occurrences().map(date => date.toInstant().toString()), ['2025-04-22T09:15:23Z']);
  }
});
