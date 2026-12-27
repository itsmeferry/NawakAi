import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyAgentTaskEvent,
  createAgentTask,
  isApprovalBlocked,
  reconcileStaleTasks,
  sanitizeStoredTasks,
  shouldTrackAgentTask,
  visibleTasksForOwner,
} from '../services/agentTasks';
import { routeIntent } from '../services/intentRouter';

const base = () =>
  createAgentTask({
    id: 'task-1',
    title: 'Riset harga',
    prompt: '@RisetWeb harga kopi',
    originSurface: 'Ngobrol',
    destination: 'NGOBROL',
    ownerUid: 'uid-a',
  });

test('sapaan Tier 0 tidak dibuatkan tugas, tool/@skill selalu', () => {
  assert.equal(shouldTrackAgentTask({ tier: 0, prompt: 'halo' }), false);
  assert.equal(
    shouldTrackAgentTask({ tier: 2, prompt: '@RisetWeb x', hasSkillMention: true }),
    true
  );
  assert.equal(shouldTrackAgentTask({ tier: 1, prompt: 'pendek' }), false);
  assert.equal(
    shouldTrackAgentTask({ tier: 1, prompt: 'x'.repeat(48) }),
    true
  );
});

test('lifecycle antre -> rencana -> berjalan -> selesai dari event', () => {
  let t = base();
  assert.equal(t.status, 'Queued');
  t = applyAgentTaskEvent(t, { status: 'Planning', stage: 'Planner', action: 'Rencana' });
  t = applyAgentTaskEvent(t, { status: 'Running', stage: 'Research Agent', action: 'Mencari' });
  t = applyAgentTaskEvent(t, { status: 'Completed', stage: 'QA Reviewer', action: 'Selesai' });
  assert.equal(t.status, 'Completed');
  assert.equal(t.currentStage, 'QA Reviewer');
  // Event telat tidak menghidupkan tugas terminal.
  t = applyAgentTaskEvent(t, { status: 'Running', action: 'telat' });
  assert.equal(t.status, 'Completed');
  // Retry eksplisit boleh membuka lagi.
  t = applyAgentTaskEvent(t, { status: 'Queued', reopen: true, action: 'Ulang' });
  assert.equal(t.status, 'Queued');
});

test('tugas contoh lama dibuang dan isolasi per-UID', () => {
  const mine = base();
  const other = { ...base(), id: 'task-2', ownerUid: 'uid-b' };
  const sample = { ...base(), id: 'task-voice-caption' };
  assert.deepEqual(
    sanitizeStoredTasks([mine, sample]).map((t) => t.id),
    ['task-1']
  );
  assert.deepEqual(
    visibleTasksForOwner([mine, other], 'uid-a').map((t) => t.id),
    ['task-1']
  );
  assert.deepEqual(visibleTasksForOwner([mine, other], null), []);
});


test('gerbang approval: Waiting tidak bisa maju tanpa approved eksplisit', () => {
  const waiting = createAgentTask({
    id: 'task-wait', title: 'Publish', prompt: 'publish ke production',
    originSurface: 'Studio', destination: 'STUDIO', ownerUid: 'uid-a', requiresApproval: true,
  });
  assert.equal(waiting.status, 'Waiting for approval');
  assert.equal(isApprovalBlocked(waiting), true);
  assert.equal(applyAgentTaskEvent(waiting, { status: 'Planning', action: 'autorun' }).status, 'Waiting for approval');
  const approved = applyAgentTaskEvent(waiting, { status: 'Queued', approved: true, requiresApproval: false, action: 'disetujui' });
  assert.equal(approved.status, 'Queued');
  assert.equal(isApprovalBlocked(approved), false);
});

test('approval universal: aksi berdampak tinggi wajib approval di Ngobrol, Voice, Studio', () => {
  for (const originSurface of ['Ngobrol', 'Voice', 'Studio'] as const) {
    const route = routeIntent({ text: 'tolong publish dan deploy aplikasi ini', originSurface });
    assert.equal(route.requiresApproval, true, originSurface);
    assert.ok(route.approvalReason);
  }
  assert.equal(
    routeIntent({ text: 'jelaskan cara publish aplikasi', originSurface: 'Ngobrol' }).requiresApproval,
    true
  );
  assert.equal(
    routeIntent({ text: 'buatkan caption instagram', originSurface: 'Ngobrol' }).requiresApproval,
    false
  );
});

test('retryPayload tersimpan utuh di tugas', () => {
  const task = createAgentTask({
    id: 't-retry', title: 'x', prompt: 'buat gambar', originSurface: 'Ngobrol',
    destination: 'NGOBROL', ownerUid: null, toolMode: 'image',
    retryPayload: {
      attachments: [{ id: 'a1', name: 'ref.png', type: 'image' } as never],
      history: [{ role: 'user', content: 'sebelumnya' }],
      activeSkillId: 'skill-x', aspectRatio: '9:16', outputFormat: 'webp_anim',
    },
  });
  assert.equal(task.retryPayload?.attachments?.[0]?.name, 'ref.png');
  assert.equal(task.retryPayload?.history?.[0]?.content, 'sebelumnya');
  assert.equal(task.retryPayload?.activeSkillId, 'skill-x');
  assert.equal(task.retryPayload?.aspectRatio, '9:16');
  assert.equal(task.retryPayload?.outputFormat, 'webp_anim');
});

test('rekonsiliasi: tugas basi terminal, waiting approval tetap hidup', () => {
  const mk = (id: string, status: string) => ({ ...createAgentTask({
    id, title: 'x', prompt: 'p', originSurface: 'Ngobrol', destination: 'NGOBROL', ownerUid: null,
  }), status }) as never;
  const out = reconcileStaleTasks([mk('a', 'Running'), mk('b', 'Planning'), mk('c', 'Queued'), mk('d', 'Waiting for approval'), mk('e', 'Completed')]);
  assert.deepEqual(out.map((t) => t.status), ['Failed', 'Failed', 'Failed', 'Waiting for approval', 'Completed']);
  assert.match(out[0].errorMessage ?? '', /Jalankan ulang/);
});
