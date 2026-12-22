import assert from 'node:assert/strict';
import test from 'node:test';
import { showWhen, toStamp } from '../lib/ai-news/when';

test('shows the time only when the source gives one', () => {
  assert.match(showWhen(toStamp('2026-12-22T12:35:00Z')), /22 Dec 2026, 6:05/);
  for (const raw of ['2026-12-22', '2026-12-22T00:00:00-08:00', 'Tue, 22 Dec 2026 00:00:00 GMT']) {
    assert.equal(showWhen(toStamp(raw)), '22 Dec 2026');
  }
  assert.equal(showWhen(toStamp('not a date')), '');
});
