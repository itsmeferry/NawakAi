import test from 'node:test';
import assert from 'node:assert/strict';
import { guardAttachmentBatch, hasPendingExtraction, MAX_ATTACHMENTS_PER_MESSAGE } from '../services/attachmentText';

test('multi-file: batas jumlah, total, duplikat', () => {
  const many = Array.from({length:12},(_,i)=>({name:`f${i}.txt`,size:100}));
  const r = guardAttachmentBatch([], many);
  assert.equal(r.accepted.length, MAX_ATTACHMENTS_PER_MESSAGE);
  assert.equal(r.rejected.length, 2);
  const dup = guardAttachmentBatch([{name:'a.txt',size:5}],[{name:'A.txt',size:5},{name:'b.txt',size:5}]);
  assert.deepEqual(dup.accepted.map(x=>x.name),['b.txt']);
  const big = guardAttachmentBatch([{name:'x',size:24*1024*1024}],[{name:'y',size:2*1024*1024}]);
  assert.equal(big.accepted.length,0);
});
test('kirim tertahan saat ekstraksi pending', () => {
  assert.equal(hasPendingExtraction([{id:'1',name:'a',type:'doc',sizeLabel:'1 KB',previewSummary:'',extractionStatus:'pending'}]), true);
  assert.equal(hasPendingExtraction([{id:'1',name:'a',type:'doc',sizeLabel:'1 KB',previewSummary:'',extractionStatus:'ready'}]), false);
});
