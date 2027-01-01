import assert from 'node:assert/strict';
import test from 'node:test';
import type { ScheduledTaskRecord } from '../services/bffClient';
import {
  defaultScheduleInput, formatSchedule, isDue, notificationIdFor,
} from '../services/scheduledTasks';

const base: ScheduledTaskRecord = {
  id: 'scheduled-task-1', title: 'Pagi', prompt: 'Ringkas.',
  recurrence: 'daily', timezone: 'Asia/Jakarta',
  nextRunAt: '2027-01-02T01:00:00.000Z', enabled: true,
  lastRunAt: null, lastStatus: 'never', lastResult: '', runCount: 0,
  createdAt: '2027-01-01T00:00:00.000Z', updatedAt: '2027-01-01T00:00:00.000Z',
};

test('P4 klien: jatuh tempo hanya aktif dan tidak sedang berjalan', () => {
  assert.equal(isDue(base, new Date('2027-01-02T01:00:01.000Z')), true);
  assert.equal(isDue({ ...base, enabled: false }, new Date('2027-01-03T00:00:00.000Z')), false);
  assert.equal(isDue({ ...base, lastStatus: 'running' }, new Date('2027-01-03T00:00:00.000Z')), false);
  assert.match(formatSchedule(base), /Harian/);
  assert.match(defaultScheduleInput(new Date(2027, 0, 1, 20, 0)), /2027-01-02T08:00/);
  assert.equal(notificationIdFor(base.id), notificationIdFor(base.id));
});
