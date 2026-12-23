import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AUTO_TEMPLATE_MIN_SCORE,
  decideLlmPlanner,
  heuristicPlan,
  pickBestAutoTemplate,
  planUserRequest,
  scoreTemplateForQuery,
  shouldRunLlmPlanner,
  type ReasoningPlanInput,
} from '../reasoningEngine.ts';
import { CURATED_SEED_TEMPLATES, getPromptTemplateBySlug } from '../promptEngine.ts';

function decision(input: ReasoningPlanInput) {
  return decideLlmPlanner(input, heuristicPlan(input));
}

describe('NawakAi planner kondisional', () => {
  it('melewati planner LLM untuk sapaan dan chat ringan', () => {
    assert.equal(decision({ prompt: 'Halo, apa kabar hari ini?' }).run, false);
    assert.equal(decision({ prompt: 'Halo nawak, selamat pagi' }).run, false);
    assert.equal(
      decision({ prompt: 'Ide makan siang sehat hari ini apa ya?' }).run,
      false
    );
    assert.equal(
      shouldRunLlmPlanner(
        { prompt: 'Jelaskan fotosintesis secara singkat' },
        heuristicPlan({ prompt: 'Jelaskan fotosintesis secara singkat' })
      ),
      false
    );
  });

  it('melewati planner untuk skill/mention eksplisit dan intent media yang jelas', () => {
    assert.equal(
      decision({ prompt: 'Kucing oranye di taman', activeSkill: 'image' }).run,
      false
    );
    assert.equal(
      decision({ prompt: '@BuatGambar poster kopi susu di meja kayu' }).run,
      false
    );
    assert.equal(
      decision({ prompt: 'Buatkan gambar kucing di taman bunga' }).run,
      false
    );
    assert.equal(
      decision({ prompt: 'Riset tren baterai EV terbaru di Indonesia' }).run,
      false
    );
  });

  it('mempertahankan klarifikasi heuristik tanpa planner LLM', () => {
    const input = { prompt: 'tolong' };
    const heuristic = heuristicPlan(input);
    assert.equal(heuristic.clarificationNeeded, true);
    assert.equal(decideLlmPlanner(input, heuristic).run, false);
  });

  it('menjalankan planner untuk rujukan kabur dan rujukan riwayat', () => {
    assert.equal(decision({ prompt: 'Bantu urus itu dong' }).run, true);
    assert.equal(
      decision({
        prompt: 'Ubah jadi versi yang lebih singkat yang tadi',
        history: [
          { role: 'user', content: 'Buatkan caption kopi' },
          { role: 'assistant', content: 'Caption kopi versi panjang...' },
        ],
      }).run,
      true
    );
  });

  it('menjalankan planner untuk prompt panjang/kompleks dan intent bertumpuk', () => {
    const longPrompt = Array.from({ length: 60 }, (_, i) => `kata${i}`).join(' ');
    assert.equal(decision({ prompt: longPrompt }).run, true);
    assert.equal(
      decision({
        prompt: 'Buatkan gambar poster lalu buatkan website untuk menjualnya',
      }).run,
      true
    );
  });

  it('menjalankan planner untuk lampiran generik, bukan permintaan eksplisit', () => {
    const attachments = [{ name: 'catatan.pdf', type: 'application/pdf' }];
    assert.equal(
      decision({ prompt: 'Tolong lihat ini', attachments }).run,
      true
    );
    assert.equal(
      decision({ prompt: 'Ringkas dokumen lampiran ini', attachments }).run,
      false
    );
  });

  it('menjalankan planner untuk bahasa daerah/Walikan dan typo yang pekat', () => {
    assert.equal(
      decision({ prompt: 'sam nawak, ayas pengen ngerti resep ipok kane' }).run,
      true
    );
    assert.equal(
      decision({ prompt: 'gawekno gambar kera ngalam ngopi' }).run,
      true
    );
    assert.equal(
      decision({ prompt: 'tlg bikinin gmbr kucinh' }).run,
      true
    );
  });

  it('planUserRequest sapaan: heuristik disengaja, tanpa plannerError dan tanpa template', async () => {
    const plan = await planUserRequest({ prompt: 'Halo, apa kabar?' });
    assert.equal(plan.source, 'heuristic');
    assert.equal(plan.plannerSkipped, true);
    assert.equal(plan.plannerError, undefined);
    assert.equal(plan.suggestedTemplateSlug, null);
  });
});

describe('NawakAi ambang template otomatis', () => {
  it('sapaan dan chat ringan tidak dipasangi template', async () => {
    assert.equal(
      await pickBestAutoTemplate({ prompt: 'halo apa kabar hari ini', intent: 'chat' }),
      null
    );
    assert.equal(
      await pickBestAutoTemplate({
        prompt: 'jelaskan fotosintesis secara singkat',
        intent: 'chat',
      }),
      null
    );
  });

  it('template relevan tetap terpilih melewati ambang', async () => {
    const summary = await pickBestAutoTemplate({
      prompt: 'ringkas catatan rapat berikut ini',
      intent: 'summarize',
    });
    assert.equal(summary?.slug, 'nawak-rangkum-cepat');

    const caption = await pickBestAutoTemplate({
      prompt: 'buatkan caption instagram untuk kedai kopi',
      intent: 'chat',
    });
    assert.equal(caption?.slug, 'nawak-tulis-caption');

    const studio = await pickBestAutoTemplate({
      prompt: 'buatkan website toko kopi sederhana',
      intent: 'studio',
    });
    assert.equal(studio?.slug, 'nawak-buat-webapp');
  });

  it('skor sapaan di bawah ambang dan skor relevan di atasnya', () => {
    const scores = CURATED_SEED_TEMPLATES.filter((t) => t.surface === 'NGOBROL').map(
      (t) => scoreTemplateForQuery(t, 'halo apa kabar', 'chat')
    );
    assert.ok(Math.max(...scores) < AUTO_TEMPLATE_MIN_SCORE);
  });

  it('slug template terpilih dapat diresolusi tanpa memilih ulang', async () => {
    const tpl = await getPromptTemplateBySlug('nawak-rangkum-cepat');
    assert.equal(tpl?.slug, 'nawak-rangkum-cepat');
    assert.equal(await getPromptTemplateBySlug('slug-tidak-ada'), null);
    assert.equal(await getPromptTemplateBySlug('../etc/passwd'), null);
  });
});
