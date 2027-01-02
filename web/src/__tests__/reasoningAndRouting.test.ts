import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { deriveSmartTitle, upsertLibraryItems } from '../state/AppContext';
import { generateLocalAssistantPayload, lightChatMemoryOptions } from '../services/intentRouter';
import { classifyWorkflow } from '../services/workflowRouter';
import {
  NGOBROL_TEXT_TRANSPORT,
  scrubClientInternalTerms,
  stripMediaMentionPrefix,
} from '../services/omnirouteService';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { AttachmentItem, LibraryItem } from '../types/nawakai';
import {
  buildAttachmentPromptContext,
  capExtractedText,
  classifyAttachment,
  collectVisionImages,
  MAX_VISION_IMAGES,
  MAX_EXTRACTED_CHARS_PER_FILE,
  MAX_EXTRACTED_CHARS_TOTAL,
} from '../services/attachmentText';
import { computeCoverCropRect } from '../utils/mediaIntent';
import { DEFAULT_IMAGE_SUBJECT_OPTIONS } from '../data/creativeTemplates';
import { dedupeConsecutiveCodeBlocks } from '../utils/markdownDedupe';
import { resolveComposerToolMode } from '../services/ngobrolRoute';
import { INTENT_EYE_MAP, NAWAK_EYE_ASSETS, STATE_EYE_MAP, VOICE_PALETTES, VOICE_THINKING_SCALES, chunkSubtitle, deriveVoiceThemeVars, detectVoiceIntent, nawakEyeUrl, resolveNawakEyeFile, resolveVoicePalette, subtitleChunkIndexForWord, subtitleHeadlineSizeClass, thinkingChain, voiceGreeting } from '../services/voiceExpression';
import { MATERIAL_YOU_WALLPAPER_SEEDS, OFFICIAL_NAWAKAI_COLOR_THEMES, OFFICIAL_V4_COLOR_THEMES, resolvePaletteTheme } from '../theme/tokens';
import { VOICE_COMBOS_CLIENT, voiceAudioCacheKey, voiceCombo } from '../services/voiceCharacters';
import { detectVoiceTask } from '../services/voiceTaskEngine';

describe('NawakAi @mention pill & smart auto-title cleanup', () => {
  it('strips @ skill mentions and conversational prefixes for clean thread titles', () => {
    assert.equal(
      deriveSmartTitle('@BuatGambar poster kopi susu minimalist di meja kayu'),
      'Poster kopi susu minimalist di meja'
    );
    assert.equal(
      deriveSmartTitle('Tolong buatkan @RisetWeb perbandingan baterai solid state 2026'),
      'Perbandingan baterai solid state 2026'
    );
    assert.equal(
      deriveSmartTitle('@BuatVideo animasi kota futuristik malam hari'),
      'Animasi kota futuristik malam hari'
    );
    assert.equal(
      deriveSmartTitle('@BuatPDF laporan penjualan kuartal pertama'),
      'Laporan penjualan kuartal pertama'
    );
    assert.equal(
      deriveSmartTitle('@RingkasDokumen catatan rapat evaluasi sprint'),
      'Catatan rapat evaluasi sprint'
    );
    assert.equal(
      deriveSmartTitle('@StudioBuilder dashboard kasir kafe modern'),
      'Dashboard kasir kafe modern'
    );
    assert.equal(
      deriveSmartTitle('@RencanaTugas jadwal rilis aplikasi minggu ini'),
      'Jadwal rilis aplikasi minggu ini'
    );
  });

  it('strips unified 7 @ skill tokens cleanly from displayed chat prompts', () => {
    assert.equal(
      stripMediaMentionPrefix('@BuatGambar kucing oranye memakai kacamata hitam'),
      'kucing oranye memakai kacamata hitam'
    );
    assert.equal(
      stripMediaMentionPrefix('Mohon bantu @RencanaTugas persiapan pindahan'),
      'Mohon bantu persiapan pindahan'
    );
  });
});

describe('NawakAi workflow routing classification', () => {
  it('routes casual conversation to casual_chat', () => {
    const decision = classifyWorkflow('Halo, ide makan siang sehat hari ini apa ya?', {
      language: 'id',
      routingStrategy: 'auto-combo',
    });
    assert.equal(decision.workflow, 'casual_chat');
    assert.equal(decision.comboTier, 'combo-fast');
  });

  it('routes structured checklist, summary, and pdf tasks to light_task', () => {
    const todo = classifyWorkflow('Buat daftar tugas persiapan launch aplikasi besok', {
      toolMode: 'task_plan',
      language: 'id',
    });
    assert.equal(todo.workflow, 'light_task');
    assert.equal(todo.lightTaskSubtype, 'todo_list');

    const pdf = classifyWorkflow('Buat laporan PDF penjualan bulanan', {
      toolMode: 'pdf',
      language: 'id',
    });
    assert.equal(pdf.workflow, 'light_task');
    assert.equal(pdf.lightTaskSubtype, 'summarize');
  });

  it('routes studio builder and web app requests to studio_handoff', () => {
    const studioExplicit = classifyWorkflow('Buatkan kalkulator pajak', {
      toolMode: 'studio',
      language: 'id',
    });
    assert.equal(studioExplicit.workflow, 'studio_handoff');
    assert.equal(studioExplicit.comboTier, 'combo-builder');

    const studioDetected = classifyWorkflow('Bangun website landing page toko roti dengan Tailwind', {
      language: 'id',
    });
    assert.equal(studioDetected.workflow, 'studio_handoff');
  });
});

describe('NawakAi internal term scrubber', () => {
  it('removes internal env keys, routing jargon, and SQL filenames from user-facing output', () => {
    const raw =
      'Cek OMNIROUTE_API_KEY dan GEMINI_API_KEY di .env pada server agent-itsmefsw via /a2a MCP serta 002_prompt_templates.sql.';
    const clientCleaned = scrubClientInternalTerms(raw);
    assert.equal(clientCleaned.includes('OMNIROUTE_API_KEY'), false);
    assert.equal(clientCleaned.includes('GEMINI_API_KEY'), false);
    assert.equal(clientCleaned.includes('agent-itsmefsw'), false);
    assert.equal(clientCleaned.includes('/a2a'), false);
    assert.equal(/\bMCP\b/.test(clientCleaned), false);
    assert.equal(clientCleaned.includes('.env'), false);
    assert.equal(clientCleaned.includes('002_prompt_templates.sql'), false);
  });
});

describe('NawakAi Pustaka Library deduplication', () => {
  it('deduplicates library items by id, projectId, downloadUrl, and title+kind', () => {
    const initial: LibraryItem[] = [
      {
        id: 'lib-1',
        title: 'Poster Kopi',
        kind: 'image',
        sourceSurface: 'Ngobrol',
        createdAt: 'Kemarin',
        sizeLabel: '120 KB',
        content: 'Poster kopi susu',
        downloadUrl: 'https://cdn.example.com/poster.png',
      },
      {
        id: 'lib-proj-1',
        title: 'Kasir Kafe',
        kind: 'code',
        sourceSurface: 'Studio',
        createdAt: 'Kemarin',
        sizeLabel: '2 berkas',
        content: 'Proyek studio',
        projectId: 'proj-1',
      },
    ];

    const updated = upsertLibraryItems(initial, [
      {
        title: 'Poster Kopi Baru',
        kind: 'image',
        sourceSurface: 'Ngobrol',
        sizeLabel: '140 KB',
        content: 'Versi terbaru',
        downloadUrl: 'https://cdn.example.com/poster.png',
      },
      {
        title: 'Kasir Kafe v2',
        kind: 'code',
        sourceSurface: 'Studio',
        sizeLabel: '3 berkas',
        content: '3 berkas · React',
        projectId: 'proj-1',
      },
      {
        title: 'kasir kafe v2',
        kind: 'code',
        sourceSurface: 'Studio',
        sizeLabel: '3 berkas',
        content: 'Duplikat title + kind',
      },
      {
        title: 'Video Kota',
        kind: 'video',
        sourceSurface: 'Ngobrol',
        sizeLabel: '2.4 MB',
        content: 'Animasi 4 detik',
        downloadUrl: 'https://cdn.example.com/video.mp4',
      },
    ]);

    assert.equal(updated.length, 3);
    assert.equal(updated.some((item) => item.kind === 'video' && item.title === 'Video Kota'), true);
    const studioItem = updated.find((item) => item.projectId === 'proj-1');
    assert.equal(studioItem?.id, 'lib-proj-1');
    assert.equal(studioItem?.title, 'kasir kafe v2');
  });
});

describe('NawakAi honest offline fallback', () => {
  it('never generates fake static boilerplate replies when AI services are unreachable', () => {
    const reply = generateLocalAssistantPayload({
      prompt: 'Buat laporan penjualan bulan Maret dan rekomendasi promo',
      toolMode: 'research',
    });
    assert.equal(reply.artifact, undefined);
    assert.equal(reply.content.includes('Laporan Deep Research'), false);
    assert.equal(reply.content.includes('Berikut rangkuman terstruktur'), false);
    assert.equal(/server AI NawakAi/i.test(reply.content), true);
  });
});

import {
  buildBffDispatchPayload,
  decideNgobrolDispatch,
  hasThinkingCues,
  routeIntent,
  normalizeClientRegionalPrompt,
} from '../services/intentRouter';
import {
  SKILLS_CATALOG,
  SKILL_EXECUTION_MODES,
  SKILL_REASONING_INTENTS,
  SKILL_REGISTRY,
  SKILL_REGISTRY_METADATA,
  getSkillById,
  resolveActiveSkillDispatch,
} from '../data/skillRegistry';
import { refineNgobrolRoute, resolveNgobrolRoute } from '../services/ngobrolRoute';
import { agentStageLabel } from '../types/nawakai';

describe('NawakAi Bahasa Walikan Malangan & Bahasa Daerah routing', () => {
  it('normalizes Walikan Malangan, Javanese, Sundanese, Betawi, and daily typos accurately', () => {
    const walikanImg = normalizeClientRegionalPrompt('gawekno gambar kera ngalam ngopi');
    assert.equal(walikanImg.toLowerCase().includes('buatkan'), true);
    assert.equal(walikanImg.toLowerCase().includes('malang'), true);

    const walikanBatu = normalizeClientRegionalPrompt('tulung golekno info wisata utab');
    assert.equal(walikanBatu.toLowerCase().includes('batu'), true);

    const sunda = normalizeClientRegionalPrompt('pangneangankeun tempat wisata bandung');
    assert.equal(sunda.toLowerCase().includes('carikan'), true);
  });

  it('routes regional studio and task prompts to accurate workflows and destinations', () => {
    const jawaTask = classifyWorkflow('gawekno rencana sinau 7 dino buat belajar typescript', {
      language: 'id',
    });
    assert.equal(jawaTask.workflow, 'light_task');
    assert.equal(jawaTask.lightTaskSubtype, 'todo_list');

    const betawiStudio = routeIntent({
      text: 'bikinin apk kasir dong',
      originSurface: 'Ngobrol',
    });
    assert.equal(betawiStudio.destination, 'STUDIO');

    const walikanChat = routeIntent({
      text: 'sam nawak, ayas pengen ngerti resep ipok kane',
      originSurface: 'Ngobrol',
    });
    assert.equal(walikanChat.destination, 'NGOBROL');
  });

  it('includes Bahasa Daerah & Walikan in SKILLS_CATALOG', () => {
    const skill = SKILLS_CATALOG.find((s) => s.id === 'skill-bahasa-daerah-walikan');
    assert.ok(skill);
    assert.equal(skill?.name, 'Bahasa Daerah & Walikan');
    assert.equal(skill?.iconName, 'Languages');
  });
});

import {
  APP_CURRENT_VERSION,
  APP_VERSION_CODE,
  compareSemVer,
} from '../services/intentRouter';
import {
  NAWAKAI_BUILD_CODE,
  NAWAKAI_THEME_VERSION,
} from '../theme/tokens';
import {
  decideVoiceRoute,
  detectVoiceMcpAction,
  extractSpeakableChunks,
  getVoicePersonaConfig,
  getVoicePresetConfig,
  summarizeForSpeech,
  voiceAutoCommitSilenceMs,
  voiceWaitingOpener,
  VOICE_ORCHESTRATOR_OPENER_DELAY_MS,
} from '../services/voiceStreamEngine';
import type { RouteId, SettingsState } from '../types/nawakai';

describe('NawakAi v0.11.42-beta Verbatim Reformat, History & Share OG Parity', () => {
  it('exposes bumped v0.13.6-rc release metadata consistently across router and theme tokens', () => {
    assert.equal(APP_CURRENT_VERSION, '0.13.6-rc');
    assert.equal(APP_VERSION_CODE, 147);
    assert.equal(NAWAKAI_THEME_VERSION, APP_CURRENT_VERSION);
    assert.equal(NAWAKAI_BUILD_CODE, APP_VERSION_CODE);
  });

  it('updater: stable satu siklus lebih baru dari RC terakhirnya', () => {
    // Regresi screenshot Ferry: terpasang v0.12.4-rc (Build 137),
    // rilis v0.12.0 stable (Build 138) tampil "Up to Date".
    assert.ok(compareSemVer('0.12.0', '0.12.4-rc') > 0);
    assert.ok(compareSemVer('v0.12.0', '0.12.0-rc') > 0);
    assert.ok(compareSemVer('0.12.4-rc', '0.12.0') < 0);
    assert.ok(compareSemVer('0.12.4-rc', '0.12.3-rc') > 0);
    assert.ok(compareSemVer('0.12.1', '0.12.0') > 0);
    assert.ok(compareSemVer('0.13.0-rc', '0.12.0') > 0);
    assert.ok(compareSemVer('0.12.0-rc', '0.11.99-beta') > 0);
    assert.equal(compareSemVer('0.12.0', '0.12.0'), 0);
  });

  it('updater: suffix -stable adalah tahap stable internal', () => {
    // Suffix resmi mulai bump stable/hotfix berikutnya (v0.12.2-stable).
    assert.ok(compareSemVer('0.12.0-stable', '0.12.4-rc') > 0);
    assert.ok(compareSemVer('0.12.2-stable', '0.12.1') > 0);
    assert.ok(compareSemVer('0.12.2-stable', '0.12.1-stable') > 0);
    assert.ok(compareSemVer('0.12.1-stable', '0.12.2-stable') < 0);
    assert.ok(compareSemVer('0.12.4-rc', '0.12.0-stable') < 0);
    assert.ok(compareSemVer('0.13.0-rc', '0.12.2-stable') > 0);
    assert.ok(compareSemVer('0.13.6-rc', '0.13.5-rc') > 0);
    assert.ok(compareSemVer('0.12.0-stable', '0.11.99-beta') > 0);
    assert.equal(compareSemVer('0.12.1-stable', '0.12.1'), 0);
  });

  it('supports images, videos, and voice routes alongside live voice settings types', () => {
    const creativeRoutes: RouteId[] = ['images', 'videos', 'voice'];
    assert.deepEqual(creativeRoutes, ['images', 'videos', 'voice']);

    const voiceConfigSample: Partial<SettingsState> = {
      voiceModelEngine: 'auto',
      voiceThinkingLevel: 'minimal',
      voiceToolsFunctionCalling: true,
      voiceToolsAutoResponse: true,
      voiceToolsWebSearch: false,
      voiceSystemInstructions: '',
      voiceTtsVoiceUri: '',
    };
    assert.equal(voiceConfigSample.voiceModelEngine, 'auto');
    assert.equal(voiceConfigSample.voiceThinkingLevel, 'minimal');
  });

  it('provides valid voice personas, presets, chunk extraction, and voice action matching', () => {
    const santai = getVoicePersonaConfig('santai');
    assert.equal(santai.id, 'santai');
    const nadia = getVoicePresetConfig('nadia');
    assert.equal(nadia.id, 'nadia');

    const { chunks, remainder } = extractSpeakableChunks(
      'Halo teman Nawak! Bagaimana kabarmu hari ini? Lanjut kalimat berikutnya',
      false
    );
    assert.equal(chunks.length >= 2, true);
    assert.equal(remainder, 'Lanjut kalimat berikutnya');

    // Chunk pertama lebih kecil: klausa koma pendek langsung jadi chunk
    // agar TTS mulai sebelum kalimat selesai; tanpa firstChunk menunggu.
    const early = extractSpeakableChunks('Baik Ferry siap bantu, saya siapkan sekarang', false, { firstChunk: true });
    assert.equal(early.chunks[0], 'Baik Ferry siap bantu');
    const patient = extractSpeakableChunks('Baik Ferry siap bantu, saya siapkan sekarang', false);
    assert.equal(patient.chunks.length, 0);

    // Tahap 3 latensi: klausa pertama pendek (>=12) langsung chunk,
    // dan kalimat pembuka panjang tanpa koma dipotong di batas kata.
    const shortClause = extractSpeakableChunks('Oke siap Ferry, aku cek dulu sekarang ya', false, { firstChunk: true });
    assert.equal(shortClause.chunks[0], 'Oke siap Ferry');
    const longOpening = extractSpeakableChunks(
      'Baik aku bantu carikan informasi harga beras terbaru untuk wilayahmu hari ini juga',
      false,
      { firstChunk: true }
    );
    assert.equal(longOpening.chunks.length, 1);
    assert.ok(longOpening.chunks[0].length <= 40);
    assert.ok(longOpening.remainder.length > 0);
    // Tanpa firstChunk kalimat tanpa tanda akhir tetap ditunggu.
    const patientLong = extractSpeakableChunks(
      'Baik aku bantu carikan informasi harga beras terbaru untuk wilayahmu hari ini juga',
      false
    );
    assert.equal(patientLong.chunks.length, 0);

    // Endpointing lebih singkat + pembuka orchestrator cacheable.
    assert.equal(voiceAutoCommitSilenceMs('isolation'), 450);
    assert.equal(voiceAutoCommitSilenceMs('default'), 550);
    assert.equal(voiceAutoCommitSilenceMs(undefined), 550);
    assert.equal(VOICE_ORCHESTRATOR_OPENER_DELAY_MS, 1200);
    assert.match(voiceWaitingOpener('bff_research', 'id') ?? '', /carikan/);
    assert.match(voiceWaitingOpener('bff_thinking', 'id') ?? '', /pikirkan/);
    assert.equal(voiceWaitingOpener('direct_fast', 'id'), null);

    const themeAction = detectVoiceMcpAction('Tolong ubah ke dark mode sekarang', 'id');
    assert.equal(themeAction?.themeModeSwitch, 'dark');
  });
});

import {
  IMAGE_CATEGORIES,
  IMAGE_TEMPLATES,
  VIDEO_CATEGORIES,
  VIDEO_TEMPLATES,
  STYLE_PRESET_OPTIONS,
  buildOrderedImageCarousel,
  formatTemplateBadge,
  buildStructuredTemplatePrompt,
  formatPinCoordinateInstruction,
  buildFallbackCinematicPrompt,
  getImageCategoryProgress,
  stepCategoryBySwipe,
} from '../data/creativeTemplates';

describe('NawakAi Creative Hub templates, pin coordinates & fallback cinematic prompt', () => {
  it('formats template badges and structured prompts consistently', () => {
    assert.equal(formatTemplateBadge('Ubah gaya foto', '@wrappedup'), 'Ubah gaya foto dengan @wrappedup');
    assert.equal(formatTemplateBadge('Buat', 'bebas'), 'Buat');

    const prompt = buildStructuredTemplatePrompt({
      actionVerb: 'Ubah gaya foto',
      subjectType: 'potret',
      styleTag: 'wrappedup',
      detailText: 'latar kafe sore',
    });
    assert.equal(prompt.includes('@wrappedup'), true);
    assert.equal(prompt.includes('potret'), true);
    assert.equal(prompt.includes('latar kafe sore'), true);
  });

  it('maps every template and style preset skillId to a real skill in SKILLS_CATALOG', () => {
    const validIds = new Set(SKILLS_CATALOG.map((s) => s.id));
    for (const preset of STYLE_PRESET_OPTIONS) {
      assert.equal(validIds.has(preset.skillId), true, `Missing skillId: ${preset.skillId}`);
    }
    for (const tmpl of [...IMAGE_TEMPLATES, ...VIDEO_TEMPLATES]) {
      assert.equal(validIds.has(tmpl.skillId), true, `Missing skillId: ${tmpl.skillId}`);
    }
  });

  it('appends clamped pin coordinates and builds 9:16 60fps fallback cinematic prompts', () => {
    const withPins = formatPinCoordinateInstruction('Hapus objek di belakang', [
      { id: 'p1', xPct: 42.4, yPct: 108 },
    ]);
    assert.equal(withPins.includes('Titik #1 (X:42%, Y:100%)'), true);

    const fallback = buildFallbackCinematicPrompt('Kopi tubruk mengepul di meja kayu', '9:16', 'mp4');
    assert.equal(fallback.includes('9:16'), true);
    assert.equal(fallback.includes('60fps'), true);
  });

  it('orders Koleksi Desain templates cleanly by category and syncs progress + swipe transitions', () => {
    const carousel = buildOrderedImageCarousel();
    assert.equal(carousel.items.length, IMAGE_TEMPLATES.length);

    const uniqueIds = new Set(carousel.items.map((item) => item.id));
    assert.equal(uniqueIds.size, IMAGE_TEMPLATES.length);

    const startUnggulan = getImageCategoryProgress(carousel, 0);
    assert.equal(startUnggulan.category, 'Unggulan');
    assert.equal(startUnggulan.indexInCategory, 0);

    const desainStart = carousel.categoryStartIndices['Desain'];
    const desainFirst = getImageCategoryProgress(carousel, desainStart);
    assert.equal(desainFirst.category, 'Desain');
    assert.equal(desainFirst.indexInCategory, 0);
    assert.equal(desainFirst.categoryTotal, carousel.categoryCounts['Desain']);

    assert.equal(stepCategoryBySwipe(IMAGE_CATEGORIES, 'Unggulan', 'next'), 'Ubah Gaya');
    assert.equal(stepCategoryBySwipe(IMAGE_CATEGORIES, 'Unggulan', 'prev'), 'Unggulan');
    assert.equal(stepCategoryBySwipe(VIDEO_CATEGORIES, 'Semua', 'next'), 'Gaya');
    assert.equal(stepCategoryBySwipe(VIDEO_CATEGORIES, 'Kreator', 'next'), 'Kreator');
    assert.equal(stepCategoryBySwipe(VIDEO_CATEGORIES, 'Gaya', 'prev'), 'Semua');
  });
});

import {
  computeEffectiveKeyboardInset,
  computeSplashCssVars,
  shouldComposerSendOnEnter,
  shouldHandleDrawerOpenSwipe,
} from '../utils/android17Stabilization';

describe('NawakAi Android 17 stabilization pure helpers', () => {
  it('computes --nawak-end-scale and --nawak-center-dx cleanly from DOM box metrics', () => {
    const vars = computeSplashCssVars({
      slotWidth: 74,
      hdWidth: 1061,
      wordmarkWidth: 138,
      marginLeft: 12,
    });
    assert.equal(vars.endScale, '0.0697');
    assert.equal(vars.centerDx, '75.00px');

    const fallbackVars = computeSplashCssVars({
      slotWidth: 0,
      hdWidth: 0,
      wordmarkWidth: 0,
      marginLeft: Number.NaN,
    });
    assert.equal(fallbackVars.endScale, '0.0697');
    assert.equal(fallbackVars.centerDx, '75.00px');
  });

  it('computes keyboard inset without double-jump on native adjustResize and handles edge-to-edge overlap', () => {
    // When native adjustResize already resized window by 300px matching 300px IME, residual must be 0
    assert.equal(
      computeEffectiveKeyboardInset({
        isNative: true,
        reportedNativeKbHeight: 300,
        baselineLayoutHeight: 800,
        windowInnerHeight: 500,
        visualViewportHeight: 500,
        visualViewportOffsetTop: 0,
      }),
      0
    );

    // When edge-to-edge WebView did not resize innerHeight while IME is 310px, residual compensates cleanly
    assert.equal(
      computeEffectiveKeyboardInset({
        isNative: true,
        reportedNativeKbHeight: 310,
        baselineLayoutHeight: 800,
        windowInnerHeight: 800,
        visualViewportHeight: 800,
        visualViewportOffsetTop: 0,
      }),
      310
    );

    // Web/PWA fallback via visualViewport
    assert.equal(
      computeEffectiveKeyboardInset({
        isNative: false,
        reportedNativeKbHeight: 0,
        baselineLayoutHeight: 800,
        windowInnerHeight: 800,
        visualViewportHeight: 520,
        visualViewportOffsetTop: 0,
      }),
      280
    );
  });

  it('supports full-area drawer open swipe outside Predictive Back right-edge and ignored targets', () => {
    assert.equal(
      shouldHandleDrawerOpenSwipe({ clientX: 18, viewportWidth: 390, inIgnoredTarget: false }),
      true
    );
    assert.equal(
      shouldHandleDrawerOpenSwipe({ clientX: 120, viewportWidth: 390, inIgnoredTarget: false }),
      true
    );
    assert.equal(
      shouldHandleDrawerOpenSwipe({ clientX: 120, viewportWidth: 390, maxEdgePx: 28, inIgnoredTarget: false }),
      false
    );
    assert.equal(
      shouldHandleDrawerOpenSwipe({ clientX: 14, viewportWidth: 390, inIgnoredTarget: true }),
      false
    );
    assert.equal(
      shouldHandleDrawerOpenSwipe({ clientX: 375, viewportWidth: 390, inIgnoredTarget: false }),
      false
    );
  });

  it('keeps Enter inserting newline on mobile/Capacitor & during IME composition while allowing Ctrl/Cmd+Enter and desktop Enter', () => {
    // IME composition (Android Gboard / CJK) must NEVER submit even on desktop
    assert.equal(
      shouldComposerSendOnEnter({
        key: 'Enter',
        isComposing: true,
        isMobileOrTouch: false,
        enterToSend: true,
      }),
      false
    );
    assert.equal(
      shouldComposerSendOnEnter({
        key: 'Enter',
        keyCode: 229,
        isMobileOrTouch: false,
        enterToSend: true,
      }),
      false
    );

    // Mobile / Touch / Capacitor: regular Enter ALWAYS inserts newline even if enterToSend=true
    assert.equal(
      shouldComposerSendOnEnter({
        key: 'Enter',
        isMobileOrTouch: true,
        enterToSend: true,
      }),
      false
    );

    // Hardware keyboard Ctrl+Enter / Cmd+Enter submits anywhere
    assert.equal(
      shouldComposerSendOnEnter({
        key: 'Enter',
        ctrlKey: true,
        isMobileOrTouch: true,
        enterToSend: false,
      }),
      true
    );
    assert.equal(
      shouldComposerSendOnEnter({
        key: 'Enter',
        metaKey: true,
        isMobileOrTouch: false,
        enterToSend: false,
      }),
      true
    );

    // Desktop fine pointer: Enter submits when enabled, Shift+Enter makes newline, disabled enterToSend inserts newline
    assert.equal(
      shouldComposerSendOnEnter({
        key: 'Enter',
        isMobileOrTouch: false,
        enterToSend: true,
      }),
      true
    );
    assert.equal(
      shouldComposerSendOnEnter({
        key: 'Enter',
        shiftKey: true,
        isMobileOrTouch: false,
        enterToSend: true,
      }),
      false
    );
    assert.equal(
      shouldComposerSendOnEnter({
        key: 'Enter',
        isMobileOrTouch: false,
        enterToSend: false,
      }),
      false
    );
  });
});




import {
  COMPOSER_TEXTAREA_MAX_HEIGHT,
  COMPOSER_TEXTAREA_MIN_HEIGHT,
  autoResizeComposerTextarea,
  handleComposerKeyDown,
  resetComposerTextareaHeight,
} from '../utils/composerKeyHandler';
import { OLED_DARK_SURFACE_OVERRIDES, applyGlobalOledDarkTokens } from '../theme/tokens';

describe('NawakAi v0.11.32-beta Global OLED Tokens & Composer Key Helpers', () => {
  it('forces pure OLED black surfaces in dark mode while preserving accent tokens', () => {
    const sample = {
      primary: '#7CB3FF',
      onPrimary: '#06214F',
      background: '#0F1522',
      surface: '#111827',
      onBackground: '#DBEafe',
      onSurface: '#DBEafe',
      onSurfaceVariant: '#94A3B8',
      surfaceContainerLowest: '#090D16',
      surfaceContainerLow: '#141B29',
      surfaceContainer: '#1A2233',
      surfaceContainerHigh: '#222C42',
      surfaceContainerHighest: '#2B3752',
      chatAssistantSurface: '#111827',
      composerSurface: '#1D2638',
      navigationContainer: '#0F1522',
      divider: 'rgba(148,163,184,0.2)',
      outlineVariant: 'rgba(148,163,184,0.2)',
    } as Parameters<typeof applyGlobalOledDarkTokens>[0];

    const oled = applyGlobalOledDarkTokens(sample);
    assert.equal(oled.background, OLED_DARK_SURFACE_OVERRIDES.background);
    assert.equal(oled.background, '#000000');
    assert.equal(oled.surface, '#000000');
    assert.equal(oled.chatAssistantSurface, '#000000');
    assert.equal(oled.onBackground, '#E6E8EC');
    assert.equal(oled.surfaceContainerLow, '#121417');
    assert.equal(oled.surfaceContainerHigh, '#1E1F20');
    assert.equal(oled.chatUserBubble, '#1E1F20');
    assert.equal(oled.onChatUserBubble, '#E6E8EC');
    assert.equal(oled.composerSurface, 'rgba(30, 31, 32, 0.96)');
    assert.equal(oled.navigationContainer, '#0B0C0F');
    assert.equal(oled.primary, '#7CB3FF');
  });

  it('auto-grows composer textarea up to 148px and resets cleanly back to 42px', () => {
    const fakeEl = {
      scrollHeight: 96,
      style: { transition: 'height 100ms', height: '42px' },
    } as unknown as HTMLTextAreaElement;

    const measured = autoResizeComposerTextarea(fakeEl);
    assert.equal(measured, 96);
    assert.equal(fakeEl.style.height, '96px');
    assert.equal(fakeEl.style.transition, 'none');

    (fakeEl as unknown as { scrollHeight: number }).scrollHeight = 320;
    autoResizeComposerTextarea(fakeEl);
    assert.equal(fakeEl.style.height, `${COMPOSER_TEXTAREA_MAX_HEIGHT}px`);

    resetComposerTextareaHeight(fakeEl);
    assert.equal(fakeEl.style.height, `${COMPOSER_TEXTAREA_MIN_HEIGHT}px`);
  });

  it('keeps Enter inserting newline during Shift+Enter or IME composition and sends on Ctrl/Cmd+Enter', () => {
    let sent = 0;
    let prevented = 0;
    const makeEvent = (overrides: Record<string, unknown>) =>
      ({
        key: 'Enter',
        shiftKey: false,
        ctrlKey: false,
        metaKey: false,
        nativeEvent: { isComposing: false, keyCode: 13 },
        preventDefault: () => {
          prevented += 1;
        },
        ...overrides,
      }) as unknown as Parameters<typeof handleComposerKeyDown>[0];

    handleComposerKeyDown(makeEvent({ shiftKey: true }), () => { sent += 1; }, true);
    handleComposerKeyDown(makeEvent({ nativeEvent: { isComposing: true, keyCode: 229 } }), () => { sent += 1; }, true);
    assert.equal(sent, 0);
    assert.equal(prevented, 0);

    handleComposerKeyDown(makeEvent({ ctrlKey: true }), () => { sent += 1; }, false);
    assert.equal(sent, 1);
    assert.equal(prevented, 1);
  });
});

import {
  classifyMediaIntent,
  extractRequestedAspectRatio,
  mapAspectRatioToDimensions,
} from '../utils/mediaIntent';
import {
  filterHistoryConversations,
  filterHistoryStudioProjects,
} from '../utils/historyFilter';

describe('NawakAi v0.11.34-beta Media Intent, Dimensions & History Filter', () => {
  it('maps aspect ratios to exact Cloudflare-compatible pixel dimensions', () => {
    assert.deepEqual(mapAspectRatioToDimensions('1:1'), { width: 1024, height: 1024, size: '1024x1024' });
    assert.deepEqual(mapAspectRatioToDimensions('9:16'), { width: 576, height: 1024, size: '576x1024' });
    assert.deepEqual(mapAspectRatioToDimensions('16:9'), { width: 1024, height: 576, size: '1024x576' });
    assert.deepEqual(mapAspectRatioToDimensions('3:4'), { width: 768, height: 1024, size: '768x1024' });
    assert.deepEqual(mapAspectRatioToDimensions('4:3'), { width: 1024, height: 768, size: '1024x768' });
  });

  it('classifies 4-way media intents accurately without confusing reframe and edit', () => {
    assert.equal(
      classifyMediaIntent({ prompt: 'Buat poster kopi minimalis 9:16', hasReferenceImage: false }),
      'generate'
    );
    assert.equal(
      classifyMediaIntent({ prompt: 'Ubah rasio ke 9:16', hasReferenceImage: true }),
      'reframe_aspect_ratio'
    );
    assert.equal(
      classifyMediaIntent({ prompt: 'jadi 16:9', hasReferenceImage: true }),
      'reframe_aspect_ratio'
    );
    assert.equal(
      classifyMediaIntent({ prompt: 'crop 3:4', hasReferenceImage: true }),
      'reframe_aspect_ratio'
    );
    assert.equal(
      classifyMediaIntent({ prompt: 'Ganti warna baju jadi merah dan ubah rasio ke 9:16', hasReferenceImage: true }),
      'edit_image'
    );
    assert.equal(
      classifyMediaIntent({ prompt: 'Hapus objek di sebelah kiri', hasReferenceImage: true }),
      'edit_image'
    );
    assert.equal(
      classifyMediaIntent({ prompt: 'Buat video sinematik pantai saat senja', hasReferenceImage: false }),
      'generate_video'
    );
    assert.equal(extractRequestedAspectRatio('ubah jadi rasio 9:16 untuk story'), '9:16');
    assert.equal(extractRequestedAspectRatio('jadikan horizontal 16/9'), '16:9');
  });

  it('filters Obrolan and Studio history excluding archived items and sorting pinned first', () => {
    const convs = [
      { id: 'c1', title: 'Diskusi Kopi', preview: 'Espresso', updatedAtLabel: '1m', pinned: false, archived: false },
      { id: 'c2', title: 'Arsip Rahasia', preview: 'Hidden', updatedAtLabel: '2m', pinned: true, archived: true },
      { id: 'c3', title: 'Rencana Kopi', preview: 'Arabika', updatedAtLabel: '3m', pinned: true, archived: false },
    ] as any;
    const outConvs = filterHistoryConversations(convs, 'kopi');
    assert.deepEqual(outConvs.map((c: any) => c.id), ['c3', 'c1']);

    const studios = [
      { id: 's1', name: 'Web Portofolio', goal: 'Landing page', template: 'web', updatedAt: '1m', pinned: false, archived: false },
      { id: 's2', name: 'Arsip Studio', goal: 'Web lama', template: 'web', updatedAt: '2m', pinned: true, archived: true },
      { id: 's3', name: 'Dashboard Web', goal: 'Analytics', template: 'app', updatedAt: '3m', pinned: true, archived: false },
    ] as any;
    const outStudios = filterHistoryStudioProjects(studios, 'web');
    assert.deepEqual(outStudios.map((p: any) => p.id), ['s3', 's1']);
  });
});

import {
  buildActiveProjectContext,
  buildIncrementalStudioPrompt,
  buildStudioHistoryTurns,
  classifyStudioEditIntent,
} from '../utils/studioContext';

describe('NawakAi v0.11.35-beta Studio Incremental Edit Intent & History Context', () => {
  const warkopCode = '<!doctype html><html><head><title>Warkop Paijo</title></head><body style="background:#1a1410;color:#f5e6d3"><nav><a>Menu</a></nav><h1>Warkop Paijo</h1><p>Kopi Tubruk Rp 8.000</p></body></html>';
  const warkopCtx = {
    projectTitle: 'Warkop Paijo',
    activeFilePath: 'index.html',
    existingCode: warkopCode,
    fileList: ['index.html'],
  };

  it('classifies revision prompts as MODIFY_EXISTING and explicit start-over prompts as CREATE_NEW', () => {
    assert.equal(classifyStudioEditIntent('Buatkan website Warkop Paijo', null), 'CREATE_NEW');
    assert.equal(
      classifyStudioEditIntent('Tambahkan menu contact us pada website tersebut', warkopCtx),
      'MODIFY_EXISTING'
    );
    assert.equal(
      classifyStudioEditIntent('Ubah warna tombol menjadi lebih hangat', warkopCtx),
      'MODIFY_EXISTING'
    );
    assert.equal(
      classifyStudioEditIntent('Buat baru dari awal website toko bunga', warkopCtx),
      'CREATE_NEW'
    );
    assert.equal(
      classifyStudioEditIntent('Ganti total konsep jadi landing page studio musik', warkopCtx),
      'CREATE_NEW'
    );
  });

  it('builds multi-turn history up to 14 turns, skips errors, and compacts old huge code blocks', () => {
    const hugeCode = '<div>'.repeat(250);
    const msgs = Array.from({ length: 18 }, (_, i) => ({
      role: (i % 2 === 0 ? 'user' : 'assistant') as 'user' | 'assistant',
      text: i === 5 ? `Berikut kodenya:\n\`\`\`html\n${hugeCode}\n\`\`\`` : `Pesan #${i + 1}`,
      isError: i === 2,
    }));
    const turns = buildStudioHistoryTurns(msgs, 'Pesan #18', 14);
    assert.equal(turns.length, 14);
    assert.equal(turns.some((t) => t.content.includes('Pesan #3')), false);
    assert.equal(turns.some((t) => t.content.includes('activeProjectContext.existingCode')), true);
  });

  it('extracts active HTML project context and locks existingCode inside MODIFY_EXISTING prompt', () => {
    const ctx = buildActiveProjectContext(
      {
        name: 'Warkop Paijo',
        files: [
          { path: 'README.md', language: 'markdown', content: '# Docs' },
          { path: 'index.html', language: 'html', content: warkopCode },
        ],
      },
      null
    );
    assert.equal(ctx?.activeFilePath, 'index.html');
    assert.equal(ctx?.projectTitle, 'Warkop Paijo');
    assert.deepEqual(ctx?.fileList, ['README.md', 'index.html']);

    const lockedPrompt = buildIncrementalStudioPrompt(
      'Tambahkan menu contact us pada website tersebut',
      ctx,
      'MODIFY_EXISTING'
    );
    assert.equal(lockedPrompt.includes('MODIFY_EXISTING'), true);
    assert.equal(lockedPrompt.includes('Warkop Paijo'), true);
    assert.equal(lockedPrompt.includes('Kopi Tubruk Rp 8.000'), true);
    assert.equal(lockedPrompt.includes('DILARANG keras'), true);
  });
});

import {
  buildReactPreviewHtml,
  isCompleteHtmlDocument,
  isReactComponentCode,
  isStubPlaceholderHtml,
  resolveStudioPreviewHtml,
  transformReactSourceForPreview,
} from '../utils/reactPreviewRunner';

describe('NawakAi v0.11.36-beta Live React JSX/TSX Preview Runner', () => {
  const sampleWarkopReact = [
    "import React, { useState } from 'react';",
    "import { Coffee, ShoppingCart } from 'lucide-react';",
    "import './styles.css';",
    "",
    "export default function App() {",
    "  const [count, setCount] = useState(0);",
    "  return (",
    '    <div className="min-h-screen bg-amber-950 text-amber-50 p-6">',
    '      <Coffee className="w-6 h-6" />',
    "      <h1>Warkop Paijo</h1>",
    "      <button onClick={() => setCount(count + 1)}>",
    '        <ShoppingCart className="w-4 h-4" /> Pesan ({count})',
    "      </button>",
    "    </div>",
    "  );",
    "}",
  ].join('\n');

  it('detects complete HTML documents vs React JSX/TSX components accurately', () => {
    assert.equal(isCompleteHtmlDocument('<!doctype html><html><body>Hi</body></html>'), true);
    assert.equal(isCompleteHtmlDocument('<html><head></head><body>OK</body></html>'), true);
    assert.equal(isCompleteHtmlDocument(sampleWarkopReact), false);
    assert.equal(isCompleteHtmlDocument('const x = 1;'), false);

    assert.equal(isReactComponentCode(sampleWarkopReact), true);
    assert.equal(
      isReactComponentCode('export default function SampleApp() { return (<div>Halo</div>); }'),
      true
    );
    assert.equal(isReactComponentCode('<!doctype html><html><body>Full</body></html>'), false);
    assert.equal(isReactComponentCode('SELECT * FROM users;'), false);
  });

  it('transforms imports, lucide-react shim, CSS ignores, and export default safely', () => {
    const out = transformReactSourceForPreview(sampleWarkopReact);
    assert.equal(out.defaultExportName, 'App');
    assert.deepEqual(out.shimmedIconLibraries, ['lucide-react']);
    assert.equal(out.transformedCode.includes('const Coffee = window.__NAWAK_ICON_PROXY__["Coffee"];'), true);
    assert.equal(out.transformedCode.includes('const ShoppingCart = window.__NAWAK_ICON_PROXY__["ShoppingCart"];'), true);
    assert.equal(out.transformedCode.includes('export default function App'), false);
    assert.equal(out.transformedCode.includes('function App()'), true);
    assert.equal(out.transformedCode.includes('window.__NAWAK_PREVIEW_APP__'), true);
    assert.equal(out.transformedCode.includes("import './styles.css'"), false);
  });

  it('wraps React code into sandboxed srcDoc HTML with Tailwind, React 18, Babel, and ErrorBoundary', () => {
    const html = buildReactPreviewHtml(sampleWarkopReact, 'Warkop Paijo');
    assert.equal(html.includes('https://cdn.tailwindcss.com'), true);
    assert.equal(html.includes('react@18/umd/react.production.min.js'), true);
    assert.equal(html.includes('react-dom@18/umd/react-dom.production.min.js'), true);
    assert.equal(html.includes('@babel/standalone/babel.min.js'), true);
    assert.equal(html.includes('class ErrorBoundary'), true);
    assert.equal(html.includes('background: #ffffff;'), true);
    assert.equal(html.includes('color: #0f172a;'), true);
    assert.equal(html.includes('Memuat pratinjau React...'), true);
    assert.equal(html.includes("presets: [['react', { runtime: 'classic' }], 'typescript']"), true);
    assert.equal(html.includes('allExtensions'), false);
    assert.equal(html.includes('isTSX'), false);
    assert.equal(html.includes('bg-amber-950'), true);
    assert.equal(html.includes('KOMPONEN AKTIF'), false);
    assert.equal(html.includes('Warkop Paijo'), true);
  });

  it('compiles React TSX stored inside a mislabelled .html file including interface and generic useState', () => {
    const tsxInHtml = [
      "import React, { useState } from 'react';",
      "import { Coffee } from 'lucide-react';",
      "",
      "// Catatan template: jangan pakai <html> manual atau <body> di sini",
      "interface Product {",
      "  id: number;",
      "  name: string;",
      "  price: number;",
      "}",
      "",
      "export default function App() {",
      "  const [items, setItems] = useState<Product[]>([",
      "    { id: 1, name: 'Kopi Tubruk', price: 8000 },",
      "  ]);",
      "  return (",
      '    <div className="min-h-screen bg-amber-950 text-amber-50 p-4">',
      '      <Coffee className="w-5 h-5" />',
      "      <button onClick={() => setItems([...items, { id: items.length + 1, name: 'Es Kopi', price: 12000 }])}>",
      "        Tambah ({items.length})",
      "      </button>",
      "    </div>",
      "  );",
      "}",
    ].join('\n');

    assert.equal(isCompleteHtmlDocument(tsxInHtml), false);
    assert.equal(isReactComponentCode(tsxInHtml), true);

    const transformed = transformReactSourceForPreview(tsxInHtml);
    assert.equal(transformed.transformedCode.includes('interface Product'), true);
    assert.equal(transformed.transformedCode.includes('useState<Product[]>'), true);
    assert.equal(transformed.defaultExportName, 'App');

    const resolved = resolveStudioPreviewHtml(
      [{ path: 'index.html', language: 'html', content: tsxInHtml }],
      'Warkop Paijo'
    );
    assert.equal(resolved.kind, 'react');
    assert.equal(Boolean(resolved.html && resolved.html.includes('ErrorBoundary')), true);
    assert.equal(Boolean(resolved.html && resolved.html.includes("presets: [['react', { runtime: 'classic' }], 'typescript']")), true);
    assert.equal(Boolean(resolved.html && resolved.html.includes('allExtensions')), false);
    assert.equal(Boolean(resolved.html && resolved.html.includes('isTSX')), false);
    assert.equal(Boolean(resolved.html && resolved.html.includes('Memuat pratinjau React...')), true);
    assert.equal(Boolean(resolved.html && resolved.html.includes('background: #ffffff;')), true);
  });

  it('ignores stub placeholder index.html at index 0 and prioritizes activeFilePath or newest React/HTML files', () => {
    const stubIndexHtml = [
      '<!doctype html>',
      '<html>',
      '<head><title>Kopi Pangku</title></head>',
      '<body>',
      '<h1>Web App React + Tailwind responsif</h1>',
      '<p>Buatkan Web App React + Tailwind responsif untuk kedai kopi pangku</p>',
      '</body>',
      '</html>',
    ].join('\n');

    const kopiPangkuApp = [
      "import React, { useState } from 'react';",
      "export default function App() {",
      "  const [qty, setQty] = useState(1);",
      '  return <div className="min-h-screen bg-amber-950 text-amber-50 p-6"><h1>Kopi Pangku Susu Aren</h1><button onClick={() => setQty(qty + 1)}>Pesan ({qty})</button></div>;',
      "}",
    ].join('\n');

    const realHtmlPage = [
      '<!doctype html>',
      '<html lang="id">',
      '<head><meta charset="UTF-8" /><title>Landing Kopi</title><script src="https://cdn.tailwindcss.com"></script></head>',
      '<body class="bg-white text-slate-900"><main class="p-8"><h1>Landing Page Resmi</h1><button class="px-4 py-2 bg-amber-700 text-white">Pesan Sekarang</button></main></body>',
      '</html>',
    ].join('\n');

    assert.equal(isStubPlaceholderHtml(stubIndexHtml), true);
    assert.equal(isStubPlaceholderHtml(kopiPangkuApp), false);
    assert.equal(isStubPlaceholderHtml(realHtmlPage), false);

    // Even when stub index.html is at index 0 (and selected as activeFilePath), newest React TSX wins
    const stubVsReact = resolveStudioPreviewHtml(
      [
        { path: 'index.html', language: 'html', content: stubIndexHtml },
        { path: 'src/App.tsx', language: 'tsx', content: kopiPangkuApp },
      ],
      'Kopi Pangku',
      'index.html'
    );
    assert.equal(stubVsReact.kind, 'react');
    assert.equal(Boolean(stubVsReact.html && stubVsReact.html.includes('Kopi Pangku Susu Aren')), true);

    // Works when new React TSX code was saved inside a newer .html file at the end
    const stubVsNewHtmlTsx = resolveStudioPreviewHtml(
      [
        { path: 'index.html', language: 'html', content: stubIndexHtml },
        { path: 'preview-new.html', language: 'html', content: kopiPangkuApp },
      ],
      'Kopi Pangku'
    );
    assert.equal(stubVsNewHtmlTsx.kind, 'react');
    assert.equal(Boolean(stubVsNewHtmlTsx.html && stubVsNewHtmlTsx.html.includes('Kopi Pangku Susu Aren')), true);

    // Valid activeFilePath (complete non-stub HTML) is prioritized over another React file
    const activeHtmlWins = resolveStudioPreviewHtml(
      [
        { path: 'src/App.tsx', language: 'tsx', content: kopiPangkuApp },
        { path: 'landing.html', language: 'html', content: realHtmlPage },
      ],
      'Kopi Pangku',
      'landing.html'
    );
    assert.equal(activeHtmlWins.kind, 'html');
    assert.equal(Boolean(activeHtmlWins.html && activeHtmlWins.html.includes('Landing Page Resmi')), true);

    // Fragment HTML without stub text still wraps with Tailwind CDN
    const fragment = resolveStudioPreviewHtml(
      [{ path: 'index.html', language: 'html', content: '<section class="p-6"><h1>Halo Fragment</h1></section>' }],
      'Fragment Test'
    );
    assert.equal(fragment.kind, 'html');
    assert.equal(Boolean(fragment.html && fragment.html.includes('<!DOCTYPE html>')), true);
    assert.equal(Boolean(fragment.html && fragment.html.includes('https://cdn.tailwindcss.com')), true);
    assert.equal(Boolean(fragment.html && fragment.html.includes('bg-white text-slate-900')), true);

    // Stub-only project returns null so StudioPreviewStage can fall back cleanly
    const stubOnly = resolveStudioPreviewHtml(
      [{ path: 'index.html', language: 'html', content: stubIndexHtml }],
      'Kopi Pangku'
    );
    assert.equal(stubOnly.kind, 'none');
    assert.equal(stubOnly.html, null);

    // Non-code project returns null
    const none = resolveStudioPreviewHtml(
      [{ path: 'schema.sql', language: 'sql', content: 'CREATE TABLE users(id INT);' }],
      'DB'
    );
    assert.equal(none.kind, 'none');
    assert.equal(none.html, null);
  });
});

describe('NawakAi v0.11.39-beta @style Tag Preservation & edit_image Detection', () => {
  const EIGHT_STYLE_TAGS = [
    '@wrappedup',
    '@evergreenfable',
    '@batik-neon',
    '@clay-3d',
    '@editorial-glass',
    '@arsitektur-tropis',
    '@studio-produk',
    '@anime-sinematik',
  ];

  const SKILL_ONLY_STRIP_RE =
    /(?:^|\s)@(?:risetweb|buatgambar|buatvideo|buatpdf|ringkasdokumen|studiobuilder|rencanatugas)\b\s*/gi;

  it('preserves all 8 visual @style tags while stripping only the 7 system skills', () => {
    for (const tag of EIGHT_STYLE_TAGS) {
      const input = `@BuatGambar Buat potret kopi bergaya ${tag} dengan cahaya hangat`;
      const strippedByAppRegex = input.replace(SKILL_ONLY_STRIP_RE, ' ').replace(/\s+/g, ' ').trim();
      const strippedByOmni = stripMediaMentionPrefix(input);

      assert.equal(strippedByAppRegex.includes(tag), true, `App regex stripped ${tag}`);
      assert.equal(strippedByOmni.includes(tag), true, `Omni regex stripped ${tag}`);
      assert.equal(strippedByAppRegex.includes('@BuatGambar'), false);
      assert.equal(strippedByOmni.includes('@BuatGambar'), false);
    }
  });

  it('classifies all 8 @style tags (including hyphenated) as edit_image when reference image exists even with 9:16 cue', () => {
    for (const tag of EIGHT_STYLE_TAGS) {
      assert.equal(
        classifyMediaIntent({
          prompt: `Jadikan foto ini rasio 9:16 bergaya ${tag}`,
          hasReferenceImage: true,
        }),
        'edit_image',
        `Expected edit_image for ${tag} with 9:16 cue`
      );
      assert.equal(
        classifyMediaIntent({
          prompt: `${tag} untuk story 9:16`,
          hasReferenceImage: true,
        }),
        'edit_image',
        `Expected edit_image for leading ${tag}`
      );
    }

    // Without @style tag or semantic edit cue, 9:16 still reframes safely
    assert.equal(
      classifyMediaIntent({
        prompt: 'Jadikan foto ini rasio 9:16',
        hasReferenceImage: true,
      }),
      'reframe_aspect_ratio'
    );
  });

  it('builds structured prompt and badge on Bebas starter card when a non-bebas style tag is active', () => {
    const promptWithRef = buildStructuredTemplatePrompt({
      actionVerb: 'Ubah gaya foto',
      subjectType: 'gambar',
      styleTag: 'batik-neon',
      detailText: 'latar malam kota Malang',
    });
    assert.equal(promptWithRef.includes('Ubah gaya foto'), true);
    assert.equal(promptWithRef.includes('@batik-neon'), true);
    assert.equal(promptWithRef.includes('latar malam kota Malang'), true);
    assert.equal(formatTemplateBadge('Ubah gaya foto', 'batik-neon'), 'Ubah gaya foto dengan @batik-neon');

    const promptNoRef = buildStructuredTemplatePrompt({
      actionVerb: 'Buat',
      subjectType: 'gambar',
      styleTag: 'clay-3d',
      detailText: 'maskot kucing lucu',
    });
    assert.equal(promptNoRef.includes('Buat gambar bergaya @clay-3d'), true);
    assert.equal(formatTemplateBadge('Buat', 'clay-3d'), 'Buat dengan @clay-3d');
  });
});

import {
  formatReadableTranscript,
  isClientSensitiveFilePath,
} from '../utils/shareHelpers';

describe('NawakAi v0.11.41-beta Public Share Link client helpers', () => {
  it('filters sensitive Studio file paths and path traversal attempts', () => {
    assert.equal(isClientSensitiveFilePath('.env'), true);
    assert.equal(isClientSensitiveFilePath('server/.env.production'), true);
    assert.equal(isClientSensitiveFilePath('android/release.keystore'), true);
    assert.equal(isClientSensitiveFilePath('certs/server.pem'), true);
    assert.equal(isClientSensitiveFilePath('../secrets.json'), true);
    assert.equal(isClientSensitiveFilePath('local.properties'), true);
    assert.equal(isClientSensitiveFilePath('config/api_key.ts'), true);
    assert.equal(isClientSensitiveFilePath('src/App.tsx'), false);
    assert.equal(isClientSensitiveFilePath('index.html'), false);
    assert.equal(isClientSensitiveFilePath('src/styles/main.css'), false);
  });

  it('formats readable offline fallback transcript without raw JSON or nawakai://handoff', () => {
    const out = formatReadableTranscript('Resep Kopi Aren', [
      { role: 'user', content: 'Bagi resep kopi susu gula aren.' },
      { role: 'assistant', content: 'Siapkan espresso, susu segar, dan gula aren cair.' },
    ]);
    assert.equal(out.startsWith('Judul: Resep Kopi Aren'), true);
    assert.equal(out.includes('User:\nBagi resep kopi susu gula aren.'), true);
    assert.equal(out.includes('NawakAi:\nSiapkan espresso, susu segar, dan gula aren cair.'), true);
    assert.equal(out.includes('nawakai://handoff'), false);
    assert.equal(out.includes('{'), false);
  });
});
describe('NawakAi v0.11.42-beta Studio multi-turn history & reformat lock helpers', () => {
  it('preserves the full last assistant turn including code fences while compacting older turns', () => {
    const oldCode = '<div>'.repeat(250);
    const latestCode = '<h1>Versi 1</h1>\n'.repeat(120);
    const msgs = [
      { role: 'user' as const, text: 'Buat draf pertama' },
      { role: 'assistant' as const, text: `Draf lama:\n\`\`\`html\n${oldCode}\n\`\`\`` },
      { role: 'user' as const, text: 'Revisi versi 1' },
      { role: 'assistant' as const, text: `Hasil terbaru:\n\`\`\`markdown\n${latestCode}\n\`\`\`` },
    ];
    const turns = buildStudioHistoryTurns(msgs, 'copad dalam 1 markdown', 12);
    assert.equal(turns.length, 4);
    assert.equal(turns[1].content.includes('activeProjectContext.existingCode'), true);
    assert.equal(turns[3].content.includes('<h1>Versi 1</h1>'), true);
    assert.equal(turns[3].content.includes('activeProjectContext.existingCode'), false);
  });

  it('classifies casual Indonesian reformat cues against an active project as MODIFY_EXISTING', () => {
    const ctx = {
      projectTitle: 'Kopi Aren',
      activeFilePath: 'index.html',
      existingCode: '<!doctype html><html><body><h1>Kopi Aren</h1></body></html>',
      fileList: ['index.html'],
    };
    assert.equal(classifyStudioEditIntent('copad biar gampang disalin', ctx), 'MODIFY_EXISTING');
    assert.equal(classifyStudioEditIntent('format ulang dalam markdown', ctx), 'MODIFY_EXISTING');
  });
});


describe('NawakAi skill registry', () => {
  it('keeps built-in skill ids unique and fully registered', () => {
    const ids = SKILLS_CATALOG.map((skill) => skill.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(SKILL_REGISTRY.length, SKILLS_CATALOG.length);
    for (const skill of SKILLS_CATALOG) {
      assert.ok(
        SKILL_REGISTRY_METADATA[skill.id],
        `Metadata registry hilang untuk ${skill.id}`
      );
      assert.equal(getSkillById(skill.id)?.id, skill.id);
    }
  });

  it('uses only server reasoning intents and known execution modes', () => {
    const allowedIntents = new Set<string>(SKILL_REASONING_INTENTS);
    const allowedModes = new Set<string>(SKILL_EXECUTION_MODES);
    assert.equal(allowedIntents.size, 10);
    for (const entry of SKILL_REGISTRY) {
      assert.equal(
        allowedIntents.has(entry.reasoningIntent),
        true,
        `Intent tidak dikenal untuk ${entry.id}: ${entry.reasoningIntent}`
      );
      assert.equal(
        allowedModes.has(entry.defaultExecutionMode),
        true,
        `Mode tidak dikenal untuk ${entry.id}: ${entry.defaultExecutionMode}`
      );
      assert.equal(
        entry.templateSlug === null || entry.templateSlug.length > 0,
        true
      );
    }
  });

  it('keeps Bahasa Daerah & Walikan registered for NawakNgobrol', () => {
    const entry = getSkillById('skill-bahasa-daerah-walikan');
    assert.ok(entry);
    assert.equal(entry?.name, 'Bahasa Daerah & Walikan');
    assert.equal(entry?.targetSurface, 'ngobrol');
    assert.equal(entry?.reasoningIntent, 'chat');
    assert.equal(entry?.defaultExecutionMode, 'fast_agent');
    assert.equal(entry?.templateSlug, 'nawak-bahasa-daerah-walikan');
  });
});

describe('NawakAi Mode Berpikir (thinking_agent)', () => {
  it('keeps light chat on fast_agent', () => {
    const route = routeIntent({
      text: 'Halo nawak, apa kabar hari ini?',
      originSurface: 'Ngobrol',
    });
    assert.equal(route.executionMode, 'fast_agent');
  });

  it('routes comparison and decision prompts to thinking_agent', () => {
    const route = routeIntent({
      text: 'Bandingkan kelebihan dan kekurangan sewa atau beli rumah, mana yang lebih baik untuk 5 tahun ke depan?',
      originSurface: 'Ngobrol',
    });
    assert.equal(route.destination, 'NGOBROL');
    assert.equal(route.executionMode, 'thinking_agent');
    assert.equal(route.activeAgents.includes('Planner'), true);
    assert.equal(route.activeAgents.includes('QA Reviewer'), true);
  });

  it('routes explicit @Berpikir mention and math prompts to thinking_agent', () => {
    const mention = routeIntent({
      text: '@Berpikir apakah membuka kedai kopi kedua layak dilakukan tahun ini?',
      originSurface: 'Ngobrol',
    });
    assert.equal(mention.executionMode, 'thinking_agent');

    const math = routeIntent({
      text: 'Hitungkan bunga majemuk tabungan 10 juta selama 3 tahun',
      originSurface: 'Ngobrol',
    });
    assert.equal(math.executionMode, 'thinking_agent');
  });

  it('keeps deep research and studio work on agentic_full', () => {
    const research = routeIntent({
      text: 'Lakukan riset mendalam dan bandingkan tren baterai EV 2026',
      originSurface: 'Ngobrol',
      toolMode: 'research',
    });
    assert.equal(research.executionMode, 'agentic_full');

    const studio = routeIntent({
      text: 'Buatkan aplikasi kasir Android untuk toko saya',
      originSurface: 'Ngobrol',
    });
    assert.equal(studio.destination, 'STUDIO');
    assert.equal(studio.executionMode, 'agentic_full');
  });

  it('dispatches thinking_agent to the BFF with a 3-loop budget', () => {
    const input = {
      text: 'Pertimbangkan dengan matang risiko dan manfaat pindah kerja tahun ini',
      originSurface: 'Ngobrol' as const,
    };
    const route = routeIntent(input);
    const payload = buildBffDispatchPayload(input, route);
    assert.equal(payload.executionMode, 'thinking_agent');
    assert.equal(payload.options.maxAgentLoops, 3);
  });

  it('keeps trivial comparison/math/choice prompts on fast_agent (S3 guard)', () => {
    for (const text of [
      'Hitung 2+2 berapa?',
      'Bandingkan warna biru dan hijau, mana yang lucu?',
      'sebaiknya makan nasi atau mie malam ini?',
    ]) {
      assert.equal(hasThinkingCues(text), false, text);
      const route = routeIntent({ text, originSurface: 'Ngobrol' });
      assert.equal(route.executionMode, 'fast_agent', text);
      assert.equal(decideNgobrolDispatch({ prompt: text }).route, 'chat', text);
    }
  });

  it('still routes genuine stakes/complex prompts to thinking_agent (S3 guard)', () => {
    for (const text of [
      'Bandingkan KPR bank A dan bank B',
      'Hitung cicilan rumah 500 juta tenor 15 tahun bunga 6 persen',
      'sebaiknya resign atau bertahan di kerjaan sekarang?',
      '@Berpikir nasi atau mie?',
    ]) {
      assert.equal(hasThinkingCues(text), true, text);
    }
  });

  it('dispatches thinking-cued Ngobrol prompts to the orchestrator (B1)', () => {
    const decision = decideNgobrolDispatch({
      prompt: 'Bandingkan kelebihan dan kekurangan sewa atau beli rumah, mana yang lebih baik untuk 5 tahun ke depan?',
    });
    assert.equal(decision.route, 'orchestrator_thinking');
    assert.equal(decision.executionMode, 'thinking_agent');
    assert.equal(decision.payload?.executionMode, 'thinking_agent');
    assert.equal(decision.payload?.options.maxAgentLoops, 3);
    assert.equal(decision.payload?.activeAgents.includes('QA Reviewer'), true);

    const mention = decideNgobrolDispatch({
      prompt: '@Berpikir apakah membuka kedai kopi kedua layak dilakukan tahun ini?',
    });
    assert.equal(mention.route, 'orchestrator_thinking');
  });

  it('keeps light chat, tool modes, media, and code attachments off the orchestrator (B1)', () => {
    assert.equal(
      decideNgobrolDispatch({ prompt: 'Halo nawak, apa kabar hari ini?' }).route,
      'chat'
    );
    assert.equal(
      decideNgobrolDispatch({
        prompt: 'Bandingkan kelebihan dan kekurangan sewa atau beli rumah',
        toolMode: 'research',
      }).route,
      'chat'
    );
    assert.equal(
      decideNgobrolDispatch({ prompt: '@Berpikir buatkan gambar poster kopi' }).route,
      'chat'
    );
    assert.equal(
      decideNgobrolDispatch({
        prompt: 'Bandingkan kelebihan dan kekurangan sewa atau beli rumah',
        attachments: [
          {
            id: 'att-1',
            name: 'main.ts',
            type: 'code',
            sizeLabel: '1 KB',
            previewSummary: 'kode',
          },
        ],
      }).route,
      'chat'
    );
  });
});

describe('presedensi intent canvas/learning klien', () => {
  it('canvas/learning kuat naik ke orchestrator dengan intent terbawa', () => {
    const canvas = decideNgobrolDispatch({ prompt: 'Tulis draf surat undangan resmi' });
    assert.equal(canvas.route, 'orchestrator_thinking');
    assert.equal(canvas.payload?.intent, 'canvas');
    const learning = decideNgobrolDispatch({ prompt: 'Ajarkan dasar pecahan untuk pemula' });
    assert.equal(learning.route, 'orchestrator_thinking');
    assert.equal(learning.payload?.intent, 'learning');
    const tool = decideNgobrolDispatch({ prompt: 'Topik bebas', toolMode: 'canvas' });
    assert.equal(tool.payload?.intent, 'canvas');
  });

  it('media eksplisit dan chat ringan tidak tertangkap canvas/learning', () => {
    assert.equal(
      decideNgobrolDispatch({ prompt: 'Buatkan gambar poster surat undangan' }).route,
      'chat'
    );
    assert.equal(decideNgobrolDispatch({ prompt: 'Halo nawak, apa kabar?' }).route, 'chat');
  });

  it('intent planner canvas/learning diteruskan ke tool mode efektif', () => {
    const light = resolveNgobrolRoute({ prompt: 'Halo nawak, apa kabar?' });
    assert.equal(refineNgobrolRoute(light, { intent: 'canvas' }).effectiveToolMode, 'canvas');
    assert.equal(refineNgobrolRoute(light, { intent: 'learning' }).effectiveToolMode, 'learning');
    assert.equal(refineNgobrolRoute(light, { intent: 'canvas' }).dispatch.route, 'orchestrator_thinking');
    const studioRefined = refineNgobrolRoute(light, { intent: 'studio' });
    assert.equal(studioRefined.destination, 'STUDIO');
    assert.equal(studioRefined.executionMode, 'agentic_full');
    const studioRoute = resolveNgobrolRoute({ prompt: 'Buatkan aplikasi kasir Android untuk toko saya' });
    assert.equal(studioRoute.destination, 'STUDIO');
    assert.equal(studioRoute.executionMode, 'agentic_full');
  });
});

describe('NawakNgobrol single text transport', () => {
  it('routes ordinary text chat only through BFF chat completions', () => {
    assert.equal(NGOBROL_TEXT_TRANSPORT, 'bff-chat-completions');
    const source = readFileSync(
      fileURLToPath(new URL('../services/omnirouteService.ts', import.meta.url)),
      'utf8'
    );
    const sendChat = source.slice(source.indexOf('export async function sendChatViaOmniRoute'));
    assert.ok(sendChat.includes('bffClient.chatCompletion({'));
    assert.ok(sendChat.includes('bffClient.runOrchestrator('));
    assert.equal(sendChat.includes('requestOmniRouteChatCompletions('), false);
    assert.equal(sendChat.includes('/api/gemini/generate'), false);
    assert.equal(sendChat.includes('tryDirectOmniRoute'), false);
    assert.equal(source.includes('railway.app'), false);
    assert.equal(source.includes('testOmniRouteConnection'), false);
  });
});


describe('NawakAi registry runtime, label tahap, router tunggal', () => {
  it('resolves active built-in skill metadata for dispatch', () => {
    assert.deepEqual(resolveActiveSkillDispatch('skill-research'), {
      skillId: 'skill-research',
      reasoningIntent: 'research',
      defaultExecutionMode: 'agentic_full',
      templateSlug: 'nawak-cek-fakta',
      targetSurface: 'ngobrol',
    });
    assert.equal(
      resolveActiveSkillDispatch('skill-bahasa-daerah-walikan')?.templateSlug,
      'nawak-bahasa-daerah-walikan'
    );
    assert.equal(resolveActiveSkillDispatch('custom-skill-1'), null);
    assert.equal(resolveActiveSkillDispatch('skill-brainstorm'), null);
    assert.equal(resolveActiveSkillDispatch(null), null);
  });

  it('active skill influences route; explicit toolMode wins', () => {
    const research = resolveNgobrolRoute({
      prompt: 'Tren baterai EV tahun ini',
      activeSkillId: 'skill-research',
    });
    assert.equal(research.effectiveToolMode, 'research');
    assert.equal(research.executionMode, 'agentic_full');
    assert.equal(research.skillDispatch?.templateSlug, 'nawak-cek-fakta');

    const explicit = resolveNgobrolRoute({
      prompt: 'Buatkan gambar poster kopi',
      toolMode: 'image',
      activeSkillId: 'skill-research',
    });
    assert.equal(explicit.effectiveToolMode, 'image');
  });

  it('single route decision for light chat, thinking, studio handoff', () => {
    const light = resolveNgobrolRoute({ prompt: 'Halo nawak, apa kabar?' });
    assert.equal(light.decision.workflow, 'casual_chat');
    assert.equal(light.decision.comboTier, 'combo-fast');
    assert.equal(light.dispatch.route, 'chat');
    assert.equal(light.executionMode, 'fast_agent');
    // Planner tanpa perubahan material: keputusan yang sama dipakai ulang.
    assert.equal(refineNgobrolRoute(light, { intent: 'chat' }), light);

    const thinking = resolveNgobrolRoute({
      prompt: 'Bandingkan kelebihan dan kekurangan sewa atau beli rumah, mana yang lebih baik untuk 5 tahun ke depan?',
    });
    assert.equal(thinking.dispatch.route, 'orchestrator_thinking');
    assert.equal(thinking.executionMode, 'thinking_agent');

    const studio = resolveNgobrolRoute({
      prompt: 'Buatkan website toko online kopi lokal',
    });
    assert.equal(studio.decision.workflow, 'studio_handoff');
    assert.equal(studio.decision.comboTier, 'combo-builder');

    const refined = refineNgobrolRoute(light, { intent: 'research' });
    assert.notEqual(refined, light);
    assert.equal(refined.effectiveToolMode, 'research');
  });

  it('honest stage labels and no dangling suggested skills', () => {
    assert.equal(agentStageLabel('Intent Analyst'), 'Analisis maksud');
    assert.equal(agentStageLabel('Ngobrol Specialist'), 'Eksekusi jawaban');
    assert.equal(agentStageLabel('Studio Engineer'), 'Eksekusi kode');
    assert.equal(agentStageLabel('Research Agent'), 'Pencarian web');
    assert.equal(agentStageLabel('QA Reviewer'), 'Pemeriksaan hasil');
    for (const text of ['halo', 'bantu', 'cek']) {
      const route = routeIntent({ text, originSurface: 'Ngobrol' });
      for (const id of route.suggestedSkills) {
        assert.ok(getSkillById(id), `suggested skill menggantung: ${id}`);
      }
    }
  });
});

import { isMemoryEligibleSession } from '../services/bffClient';

describe('NawakAi memori pribadi opt-in', () => {
  const thinkingPrompt =
    'Bandingkan kelebihan dan kekurangan sewa atau beli rumah, mana yang lebih baik untuk 5 tahun ke depan?';

  it('Ngobrol thinking dispatch carries useMemory only with opt-in', () => {
    const on = decideNgobrolDispatch({ prompt: thinkingPrompt, memoryOptIn: true, personalIntelligence: true });
    assert.equal(on.route, 'orchestrator_thinking');
    assert.equal(on.payload?.options.useMemory, true);
    assert.equal(on.payload?.activeAgents.includes('Memory & Context Agent'), true);

    const off = decideNgobrolDispatch({ prompt: thinkingPrompt });
    assert.equal(off.payload?.options.useMemory, false);
    assert.equal(off.payload?.activeAgents.includes('Memory & Context Agent'), false);
  });

  it('Studio dispatch payload reflects memoryOptIn', () => {
    const base = {
      text: 'Buatkan aplikasi kasir untuk toko saya',
      originSurface: 'Studio' as const,
      forcedMode: 'STUDIO' as const,
      channel: 'studio' as const,
    };
    const onInput = { ...base, memoryOptIn: true, personalIntelligence: true };
    const on = buildBffDispatchPayload(onInput, routeIntent(onInput));
    assert.equal(on.options.useMemory, true);
    assert.equal(on.activeAgents.includes('Memory & Context Agent'), true);

    const off = buildBffDispatchPayload(base, routeIntent(base));
    assert.equal(off.options.useMemory, false);
    assert.equal(off.activeAgents.includes('Memory & Context Agent'), false);
  });

  it('light fast_agent chat carries useMemory only with opt-in', () => {
    assert.deepEqual(lightChatMemoryOptions(true, true), { useMemory: true, smartAgent: true });
    assert.deepEqual(lightChatMemoryOptions(true, false), { useMemory: false, smartAgent: true });
    assert.deepEqual(lightChatMemoryOptions(false, true), { useMemory: false, smartAgent: false });
    assert.deepEqual(lightChatMemoryOptions(undefined, undefined), { useMemory: false, smartAgent: false });
  });

  it('guest sessions are not eligible for personal memory', () => {
    const user = (role: 'member' | 'guest' | 'admin', isGuest: boolean) => ({
      user: { id: 'u1', email: null, displayName: 'U', role, isGuest },
    });
    assert.equal(isMemoryEligibleSession(user('member', false)), true);
    assert.equal(isMemoryEligibleSession(user('admin', false)), true);
    assert.equal(isMemoryEligibleSession(user('guest', true)), false);
    assert.equal(isMemoryEligibleSession(user('guest', false)), false);
    assert.equal(isMemoryEligibleSession(null), false);
    assert.equal(isMemoryEligibleSession(undefined), false);
  });
});


describe('NawakVoice penyatuan sebagian router/BFF', () => {
  it('keeps greetings and light questions on the fast direct voice path', () => {
    for (const text of [
      'Halo nawak, apa kabar hari ini?',
      'Jam berapa sekarang?',
      'Hitung 2+2 berapa?',
      'sebaiknya makan nasi atau mie malam ini?',
    ]) {
      const route = decideVoiceRoute(text);
      assert.equal(route.path, 'direct_fast', text);
      assert.equal(route.executionMode, 'fast_agent', text);
    }
  });

  it('routes comparison/decision voice prompts to BFF thinking_agent', () => {
    const route = decideVoiceRoute(
      'Bandingkan kelebihan dan kekurangan sewa atau beli rumah, mana yang lebih baik untuk 5 tahun ke depan?'
    );
    assert.equal(route.path, 'bff_thinking');
    assert.equal(route.executionMode, 'thinking_agent');
    assert.match(route.label, /NawakAgent · Tier 2 Berpikir/);
  });

  it('routes research voice prompts to the BFF research path', () => {
    for (const text of [
      'Riset berita terbaru soal harga beras minggu ini',
      '@RisetWeb carikan info terbaru subsidi motor listrik',
      'Cari di web sumber terbaru tentang baterai solid state',
    ]) {
      const route = decideVoiceRoute(text);
      assert.equal(route.path, 'bff_research', text);
      assert.equal(route.executionMode, 'agentic_full', text);
    }
  });

  it('honors explicit spoken/text thinking cues', () => {
    for (const text of [
      '@Berpikir nasi atau mie?',
      'Mode berpikir, apakah membuka kedai kopi kedua layak?',
      'Pikirkan dulu, resign sekarang atau bertahan?',
    ]) {
      const route = decideVoiceRoute(text);
      assert.equal(route.path, 'bff_thinking', text);
      assert.equal(route.executionMode, 'thinking_agent', text);
    }
  });

  it('honors voice engine and web-search toggles', () => {
    assert.equal(decideVoiceRoute('Bandingkan A dan B', { engine: 'combo-fast' }).path, 'direct_fast');
    assert.equal(decideVoiceRoute('Halo', { engine: 'combo-structured' }).path, 'bff_thinking');
    assert.notEqual(decideVoiceRoute('Riset berita terbaru', { webSearch: false }).path, 'bff_research');
    assert.equal(decideVoiceRoute('Harga beras hari ini berapa?', { webSearch: true }).path, 'bff_research');
  });

  it('summarizes long BFF output for speech while keeping it bounded', () => {
    const long = Array.from({ length: 12 }, (_, i) =>
      `Kalimat analisis nomor ${i + 1} menjelaskan pertimbangan biaya, risiko, dan manfaat jangka panjang secara cukup rinci.`
    ).join(' ');
    const spoken = summarizeForSpeech(long);
    assert.equal(spoken.length < long.length, true);
    assert.match(spoken, /Detail lengkapnya ada di transkrip\./);
    assert.equal(summarizeForSpeech('Jawaban singkat.'), 'Jawaban singkat.');
  });
});


describe('attachment content extraction (step 1)', () => {
  it('classifies readable formats', () => {
    assert.equal(classifyAttachment('catatan.md'), 'text');
    assert.equal(classifyAttachment('data.csv'), 'text');
    assert.equal(classifyAttachment('main.kt'), 'text');
    assert.equal(classifyAttachment('laporan.pdf'), 'pdf');
    assert.equal(classifyAttachment('surat.docx'), 'docx');
    assert.equal(classifyAttachment('tabel.xlsx'), 'xlsx');
    assert.equal(classifyAttachment('foto.png'), 'image');
    assert.equal(classifyAttachment('arsip.zip'), 'unsupported');
  });

  it('caps extracted text per file', () => {
    const { text, truncated } = capExtractedText('a'.repeat(MAX_EXTRACTED_CHARS_PER_FILE + 500));
    assert.equal(text.length, MAX_EXTRACTED_CHARS_PER_FILE);
    assert.equal(truncated, true);
  });

  it('includes readable content in a delimited prompt block with total cap', () => {
    const mk = (id: string, ch: string): AttachmentItem => ({
      id, name: `${id}.txt`, type: 'doc', sizeLabel: '1 KB', previewSummary: 'text/plain',
      extractedText: ch.repeat(MAX_EXTRACTED_CHARS_PER_FILE), extractionStatus: 'ready',
    });
    const ctx = buildAttachmentPromptContext([mk('a', 'a'), mk('b', 'b'), mk('c', 'c')]);
    assert.match(ctx, /MULAI ISI Lampiran: a\.txt/);
    assert.equal((ctx.match(/a/g) || []).length >= MAX_EXTRACTED_CHARS_PER_FILE, true);
    // total cap: third file content does not fit, falls to unavailable note
    assert.match(ctx, /c\.txt[\s\S]*TIDAK tersedia/);
    assert.equal(ctx.length < MAX_EXTRACTED_CHARS_TOTAL + 2000, true);
  });

  it('tells the model not to invent unreadable document content', () => {
    const ctx = buildAttachmentPromptContext([{
      id: 'x', name: 'rahasia.pdf', type: 'pdf', sizeLabel: '2 MB',
      previewSummary: 'application/pdf', extractionStatus: 'unavailable',
      extractionNote: 'PDF hasil pindai.',
    }]);
    assert.match(ctx, /TIDAK tersedia dan TIDAK terbaca/);
    assert.match(ctx, /Jangan mengarang/);
    assert.doesNotMatch(ctx, /MULAI ISI/);
  });
});

describe('photo vision payload (step 3)', () => {
  const img = (id: string, dataUrl: string): AttachmentItem => ({
    id, name: `${id}.png`, type: 'image', sizeLabel: '1 MB',
    previewSummary: 'image/png', previewDataUrl: dataUrl,
    extractionStatus: 'not_applicable',
  });
  const tiny = 'data:image/png;base64,iVBORw==';

  it('collects valid images, caps at 4, skips unsupported/oversize honestly', () => {
    const atts = [
      ...Array.from({ length: MAX_VISION_IMAGES + 1 }, (_, i) => img(`f${i}`, tiny)),
      img('heic', 'data:image/heic;base64,iVBORw=='),
      img('big', `data:image/png;base64,${'A'.repeat(6_000_000)}`),
      { id: 'd', name: 'a.txt', type: 'doc' as const, sizeLabel: '1 KB', previewSummary: 'text/plain' },
    ];
    const { images, skipped } = collectVisionImages(atts);
    assert.equal(images.length, MAX_VISION_IMAGES);
    assert.equal(images[0].mimeType, 'image/png');
    assert.equal(skipped.length, 3);
    assert.match(skipped[0].reason, /batas 4 gambar/);
  });

  it('prompt context says included image can be seen, skipped cannot', () => {
    const atts = [img('kucing', tiny), img('besar', tiny)];
    const ctx = buildAttachmentPromptContext(atts, {
      visionIncludedNames: new Set(['kucing.png']),
      visionSkipped: [{ name: 'besar.png', reason: 'ukuran gambar melebihi 4 MB' }],
    });
    assert.match(ctx, /kucing\.png[\s\S]*DISERTAKAN dan dapat kamu lihat/);
    assert.match(ctx, /besar\.png[\s\S]*TIDAK disertakan[\s\S]*melebihi 4 MB/);
    assert.match(ctx, /Jangan mengarang isinya/);
  });

  it('downscaled override wins over original preview', () => {
    const { images } = collectVisionImages(
      [img('asli', `data:image/png;base64,${'A'.repeat(6_000_000)}`)],
      new Map([['asli', 'data:image/jpeg;base64,/9j/']])
    );
    assert.equal(images.length, 1);
    assert.equal(images[0].mimeType, 'image/jpeg');
  });
});

import {
  applySmartHistoryWindow,
  buildPersonalizationContext,
  smartMemoryEnabled,
} from '../services/smartAgent';

describe('Smart Nawak Agent · Labs efek nyata', () => {
  it('personalisasi hanya saat ON', () => {
    const on = buildPersonalizationContext({
      enabled: true, nickname: 'Ferry', language: 'id', timezone: 'Asia/Jakarta', routingStrategy: 'quality',
    });
    assert.ok(on.includes('Ferry'));
    assert.ok(on.includes('Asia/Jakarta'));
    assert.ok(on.includes('kualitas'));
    assert.equal(buildPersonalizationContext({ enabled: false, nickname: 'Ferry' }), '');
    const wfOn = classifyWorkflow('Halo, apa kabar?', { personalIntelligence: true, nickname: 'Ferry', language: 'id' });
    assert.ok(wfOn.systemPrompt.includes('[Personalisasi Smart Nawak Agent]'));
    const wfOff = classifyWorkflow('Halo, apa kabar?', { personalIntelligence: false, nickname: 'Ferry', language: 'id' });
    assert.ok(!wfOff.systemPrompt.includes('Personalisasi Smart'));
    assert.ok(!wfOff.systemPrompt.includes('Ferry'));
  });

  it('memori butuh Smart DAN opt-in', () => {
    assert.equal(smartMemoryEnabled(true, true), true);
    assert.equal(smartMemoryEnabled(true, false), false);
    assert.equal(smartMemoryEnabled(false, true), false);
    assert.equal(smartMemoryEnabled(false, false), false);
  });

  it('routing ambigu naik Berpikir hanya saat Smart ON, sepele tetap fast', () => {
    const ambiguous = 'Menurutmu gimana kalau rencana itu diubah total?';
    assert.equal(hasThinkingCues(ambiguous, true), true);
    assert.equal(hasThinkingCues(ambiguous, false), false);
    assert.equal(hasThinkingCues('Hitung 2+2 berapa?', true), false);
    assert.equal(hasThinkingCues('sebaiknya makan nasi atau mie malam ini?', true), false);
    const dispatch = decideNgobrolDispatch({ prompt: ambiguous, personalIntelligence: true });
    assert.equal(dispatch.route, 'orchestrator_thinking');
    assert.equal(dispatch.payload?.options.smartAgent, true);
    const off = decideNgobrolDispatch({ prompt: ambiguous, personalIntelligence: false });
    assert.equal(off.route, 'chat');
  });

  it('histori penuh saat ON, minimal saat OFF', () => {
    const history = Array.from({ length: 20 }, (_, i) => i);
    assert.equal(applySmartHistoryWindow(history, true).length, 14);
    assert.equal(applySmartHistoryWindow(history, false).length, 4);
  });
});

describe('phone-test fixes 2026-12-24', () => {
  it('cover crop rect fills 9:16 from landscape, centered', () => {
    assert.deepEqual(computeCoverCropRect(1024, 576, 576, 1024), { sx: 350, sy: 0, sw: 324, sh: 576 });
    assert.deepEqual(computeCoverCropRect(576, 1024, 1024, 576), { sx: 0, sy: 350, sw: 576, sh: 324 });
    assert.deepEqual(computeCoverCropRect(800, 800, 1024, 1024), { sx: 0, sy: 0, sw: 800, sh: 800 });
    const r = computeCoverCropRect(1200, 900, 576, 1024);
    assert.ok(Math.abs(r.sw / r.sh - 576 / 1024) < 0.01);
  });

  it('dedupes identical consecutive fenced blocks only', () => {
    const block = '```markdown\nLaporan RT\n```';
    assert.equal(dedupeConsecutiveCodeBlocks(`Siap!\n\n${block}\n\n${block}`), `Siap!\n\n${block}`);
    const other = '```markdown\nLain\n```';
    assert.equal(dedupeConsecutiveCodeBlocks(`${block}\n\n${other}`), `${block}\n\n${other}`);
    assert.equal(
      dedupeConsecutiveCodeBlocks(`${block}\n\nteks\n\n${block}`),
      `${block}\n\nteks\n\n${block}`
    );
    assert.equal(dedupeConsecutiveCodeBlocks('halo'), 'halo');
  });

  it('tool mode: mention wins, document cancels stale media mode', () => {
    const doc = [{ type: 'pdf' }] as AttachmentItem[];
    const img = [{ type: 'image' }] as AttachmentItem[];
    assert.equal(resolveComposerToolMode({ activeToolMode: 'video', detectedMode: 'summarize', attachments: doc }), 'summarize');
    assert.equal(resolveComposerToolMode({ activeToolMode: 'video', detectedMode: null, attachments: doc }), null);
    assert.equal(resolveComposerToolMode({ activeToolMode: 'image', detectedMode: null, attachments: doc }), null);
    assert.equal(resolveComposerToolMode({ activeToolMode: 'video', detectedMode: null, attachments: img }), 'video');
    assert.equal(resolveComposerToolMode({ activeToolMode: 'research', detectedMode: null, attachments: doc }), 'research');
    assert.equal(resolveComposerToolMode({ activeToolMode: null, detectedMode: null }), null);
  });
});

describe('NawakVoice v12 expression & thinking', () => {
  it('icon berpikir mengikuti perintah user', () => {
    assert.equal(detectVoiceIntent('kasih ide konten').icon, 'ide');
    assert.equal(detectVoiceIntent('putar lagu santai').icon, 'musik');
    assert.equal(detectVoiceIntent('cuaca hari ini bagaimana').icon, 'cuaca');
    assert.equal(detectVoiceIntent('tolong ringkas dokumen ini').icon, 'dokumen');
    assert.equal(detectVoiceIntent('hitung 15 persen dari 200').icon, 'hitung');
  });
  it('thinking level mengubah rantai berpikir', () => {
    const intent = detectVoiceIntent('kasih ide');
    assert.equal(thinkingChain('minimal', intent).length, 1);
    assert.equal(thinkingChain('low', intent).length, 1);
    assert.equal(thinkingChain('medium', intent).length, 2);
    assert.equal(thinkingChain('high', intent).length, 4);
    assert.equal(thinkingChain('high', intent)[3].expression, 'excited');
    const chunks = chunkSubtitle('Halo Ferry, senang bisa ngobrol lagi denganmu hari ini. Mau kita beresin apa dulu sekarang?');
    assert.ok(chunks.length >= 2 && chunks.every((c) => c.split(/\s+/).length <= 9));
    assert.deepEqual(chunkSubtitle('Halo saja.'), ['Halo saja.']);
    assert.deepEqual(chunkSubtitle('   '), []);
    const syncChunks = chunkSubtitle('Satu dua tiga empat lima enam tujuh delapan sembilan');
    assert.equal(subtitleChunkIndexForWord(syncChunks, 0), 0);
    assert.equal(subtitleChunkIndexForWord(syncChunks, 8), syncChunks.length - 1);
    assert.equal(subtitleChunkIndexForWord([], 3), 0);
  });
  it('ukuran headline subtitle turun untuk chunk panjang agar tidak bertumpuk', () => {
    assert.equal(subtitleHeadlineSizeClass('Halo Ferry'), 'size-xl');
    assert.equal(subtitleHeadlineSizeClass('Senang bisa ngobrol lagi denganmu'), 'size-l');
    assert.equal(subtitleHeadlineSizeClass('visual di sini, keterbatasanku cuma bisa bantu'), 'size-m');
    assert.equal(subtitleHeadlineSizeClass('satu dua tiga empat lima enam tujuh'), 'size-m');
    assert.equal(subtitleHeadlineSizeClass('   '), 'size-xl');
  });
  it('greeting mengikuti waktu', () => {
    assert.match(voiceGreeting('Ferry', new Date(2026, 11, 24, 8)).headline, /Selamat pagi, Ferry/);
    assert.match(voiceGreeting('Ferry', new Date(2026, 11, 24, 20)).headline, /Selamat malam, Ferry/);
  });
});

describe('karakter suara NawakVoice', () => {
  it('9 kombinasi tempo/pitch/volume sesuai panduan', () => {
    assert.equal(voiceCombo('nadia', 'santai').rate, 0.98);
    assert.equal(voiceCombo('arga', 'fokus').pitch, 0.95);
    assert.equal(voiceCombo('sena', 'malam').volume, 0.78);
    assert.match(voiceCombo('sena', 'malam').greeting, /Sudah malam/);
  });
  it('kunci cache audio stabil dan membedakan suara/gaya', () => {
    assert.equal(
      voiceAudioCacheKey('Halo... apa kabar?', 'nadia', 'santai'),
      voiceAudioCacheKey('  halo...   apa kabar? ', 'nadia', 'santai')
    );
    assert.notEqual(
      voiceAudioCacheKey('Halo', 'nadia', 'santai'),
      voiceAudioCacheKey('Halo', 'arga', 'santai')
    );
  });
});

describe('NawakVoice Mockup v14 parity', () => {
  it('exposes exact v14 palettes, thinking scales, and expression baseline shapes', () => {
    assert.deepEqual([...VOICE_PALETTES], ['ungu', 'samudra', 'hijau', 'terracotta', 'burgundy']);
    assert.equal(resolveVoicePalette(undefined, 'sky'), 'samudra');
    assert.equal(resolveVoicePalette('terracotta', 'sky'), 'samudra');
    assert.equal(resolveVoicePalette('ungu', 'burgundy'), 'burgundy');
    assert.deepEqual(VOICE_THINKING_SCALES, { minimal: 0.82, low: 0.92, medium: 1.0, high: 1.08 });
  });

  it('chunks subtitles max 7 words with orphan rebalancing', () => {
    const chunks = chunkSubtitle('Satu dua tiga empat lima enam tujuh delapan');
    assert.equal(chunks.length, 2);
    assert.ok(chunks.every((c) => c.split(/\s+/).length <= 7));
    assert.equal(chunks[1].split(/\s+/).length >= 3, true);
  });

  it('provides all 9 character profiles with anti-AI spoken prompts and responses', () => {
    for (const v of ['nadia', 'arga', 'sena'] as const) {
      for (const s of ['santai', 'fokus', 'malam'] as const) {
        const combo = VOICE_COMBOS_CLIENT[v][s];
        assert.ok(combo.greeting.length > 10);
        assert.ok(combo.response.length > 10);
        assert.ok(combo.personaPrompt.length > 10);
        assert.ok(combo.stylePrompt.length > 10);
      }
    }
  });
});

describe('NawakVoice v14 Patched (27 WebP Eyes & Pitch Semitones)', () => {
  it('ships all 27 transparent WebP eye assets in web/public/assets/nawakai/eyes/webp-white/', () => {
    assert.equal(NAWAK_EYE_ASSETS.length, 27);
    assert.equal(new Set(NAWAK_EYE_ASSETS).size, 27);
    for (const file of NAWAK_EYE_ASSETS) {
      const url = new URL(`../../public/assets/nawakai/eyes/webp-white/${file}`, import.meta.url);
      assert.equal(existsSync(fileURLToPath(url)), true, `Missing WebP eye asset: ${file}`);
      assert.equal(nawakEyeUrl(file), `/assets/nawakai/eyes/webp-white/${file}`);
    }
  });

  it('maps all 10 thought bubble intents and state/poke variations to valid WebP files', () => {
    const assetSet = new Set<string>(NAWAK_EYE_ASSETS);
    const expectedIntents = ['ide', 'tanya', 'riset', 'musik', 'cuaca', 'kode', 'gambar', 'dokumen', 'cerita', 'hitung'] as const;
    assert.equal(expectedIntents.length, 10);
    for (const intent of expectedIntents) {
      assert.ok(assetSet.has(INTENT_EYE_MAP[intent]), `Invalid asset for intent ${intent}`);
    }
    assert.equal(resolveNawakEyeFile({ v14State: 'idle', gaya: 'santai' }), '15_proud_steady.webp');
    assert.equal(resolveNawakEyeFile({ v14State: 'idle', gaya: 'fokus' }), '06_focused_squint.webp');
    assert.equal(resolveNawakEyeFile({ v14State: 'idle', gaya: 'malam' }), '09_cozy_half_lidded.webp');
    assert.equal(resolveNawakEyeFile({ v14State: 'idle', gaya: 'santai', idleRelaxed: true }), '12_relaxed_puddle.webp');
    assert.equal(resolveNawakEyeFile({ v14State: 'listening', gaya: 'santai', variantIdx: 0 }), '02_curious_lean.webp');
    assert.equal(resolveNawakEyeFile({ v14State: 'listening', gaya: 'santai', variantIdx: 1 }), '08_alert_peek.webp');
    assert.equal(resolveNawakEyeFile({ v14State: 'listening', gaya: 'santai', variantIdx: 2 }), '25_sneaky_side_peek.webp');
    assert.equal(resolveNawakEyeFile({ v14State: 'speaking', gaya: 'santai', variantIdx: 0 }), '01_happy_squish.webp');
    assert.equal(resolveNawakEyeFile({ v14State: 'speaking', gaya: 'fokus' }), '20_speedy_determined.webp');
    assert.equal(resolveNawakEyeFile({ v14State: 'speaking', gaya: 'malam' }), '27_blissful_smile.webp');
    assert.equal(resolveNawakEyeFile({ v14State: 'thinking', gaya: 'santai', thoughtIcon: 'cuaca' }), '12_relaxed_puddle.webp');
    assert.equal(resolveNawakEyeFile({ v14State: 'thinking', gaya: 'santai', thoughtIcon: 'cerita' }), '27_blissful_smile.webp');
    assert.equal(resolveNawakEyeFile({ v14State: 'idle', gaya: 'santai', pokePhase: 1 }), STATE_EYE_MAP.poke[0]);
    assert.equal(resolveNawakEyeFile({ v14State: 'idle', gaya: 'santai', pokePhase: 2, variantIdx: 0 }), '04_cheeky_wink.webp');
    assert.equal(resolveNawakEyeFile({ v14State: 'idle', gaya: 'santai', pokePhase: 2, variantIdx: 1 }), '11_playful_wink_tilt.webp');
    assert.equal(resolveNawakEyeFile({ v14State: 'idle', gaya: 'santai', pokePhase: 3 }), '16_laughing_out_loud.webp');
    assert.equal(resolveNawakEyeFile({ v14State: 'idle', gaya: 'santai', isError: true, variantIdx: 0 }), '05_goofy_cross_eyes.webp');
    assert.equal(resolveNawakEyeFile({ v14State: 'idle', gaya: 'santai', isError: true, variantIdx: 1 }), '21_goofy_mismatched.webp');
  });

  it('exposes exact pitchSemitones metadata for all 9 character combos', () => {
    assert.equal(VOICE_COMBOS_CLIENT.nadia.santai.pitchSemitones, 0.3);
    assert.equal(VOICE_COMBOS_CLIENT.nadia.fokus.pitchSemitones, 0.0);
    assert.equal(VOICE_COMBOS_CLIENT.nadia.malam.pitchSemitones, -0.2);
    assert.equal(VOICE_COMBOS_CLIENT.arga.santai.pitchSemitones, -0.7);
    assert.equal(VOICE_COMBOS_CLIENT.arga.fokus.pitchSemitones, -0.8);
    assert.equal(VOICE_COMBOS_CLIENT.arga.malam.pitchSemitones, -1.2);
    assert.equal(VOICE_COMBOS_CLIENT.sena.santai.pitchSemitones, -0.2);
    assert.equal(VOICE_COMBOS_CLIENT.sena.fokus.pitchSemitones, -0.3);
    assert.equal(VOICE_COMBOS_CLIENT.sena.malam.pitchSemitones, -0.5);
  });
});

describe('Images hub prompt wiring', () => {
  it('subject options match hub sheet', () => {
    assert.deepEqual(DEFAULT_IMAGE_SUBJECT_OPTIONS.slice(0,5), ['kartu','undangan','poster','sampul buku','ilustrasi']);
  });
  it('subject+style survive with detail', () => {
    const p = buildStructuredTemplatePrompt({subjectType:'kartu', styleTag:'evergreenfable', detailText:'lebaran'});
    assert.match(p, /kartu/); assert.match(p, /@evergreenfable/); assert.match(p, /lebaran/);
  });
  it('subject survives without style', () => {
    assert.match(buildStructuredTemplatePrompt({subjectType:'poster', styleTag:'bebas', detailText:'konser'}), /poster/);
  });
});

describe('Unified Theme Sync, Burgundy Palette & Mascot Accent Tokens (v0.11.57-beta)', () => {
  it('adds Burgundy theme to OFFICIAL_V4_COLOR_THEMES and MATERIAL_YOU_WALLPAPER_SEEDS', () => {
    const burgundy = OFFICIAL_V4_COLOR_THEMES.find((t) => t.id === 'burgundy');
    assert.ok(burgundy, 'Missing burgundy theme');
    assert.equal(burgundy.light.primary, '#7B1E3A');
    assert.equal(burgundy.dark.primary, '#F2B6C6');
    assert.ok(MATERIAL_YOU_WALLPAPER_SEEDS.some((seed) => seed.hex === '#7B1E3A'));
  });

  it('always derives NawakVoice CSS vars from active general theme including Burgundy', () => {
    const burgundy = resolvePaletteTheme('burgundy');
    const lightVars = deriveVoiceThemeVars(burgundy, false);
    const darkVars = deriveVoiceThemeVars(burgundy, true);
    assert.equal(lightVars['--nv-g1'], '#4A0E23');
    assert.equal(lightVars['--nv-g2'], '#7B1E3A');
    assert.equal(lightVars['--nv-g3'], '#B23A5A');
    assert.equal(lightVars['--nv-glow'], '#F2B6C6');
    assert.equal(darkVars['--nv-g1'], '#280713');
    assert.equal(darkVars['--nv-glow'], '#F2B6C6');
    const matYou = resolvePaletteTheme('material_you', '#10B981');
    const matVars = deriveVoiceThemeVars(matYou, false);
    assert.equal(matVars['--nv-accent'], matYou.light.primary);
  });

  it('Palet Maskot Android 17 dihapus; aksen mengikuti palet global Official Burgundy', () => {
    assert.deepEqual(OFFICIAL_NAWAKAI_COLOR_THEMES.map((t) => t.id), ['burgundy_klasik', 'burgundy_emas']);
    for (const theme of OFFICIAL_NAWAKAI_COLOR_THEMES) {
      const resolved = resolvePaletteTheme(theme.id);
      assert.ok(resolved.light.primary, `Missing primary for official ${theme.id}`);
      assert.ok(resolved.accentHex, `Missing accent for official ${theme.id}`);
      assert.ok(resolved.ringColor, `Missing ring for official ${theme.id}`);
    }
  });
});
describe('NawakVoice task execution detection', () => {
  it('routes work commands to real tool modes', () => {
    assert.equal(detectVoiceTask('buatkan gambar kucing astronot')?.toolMode, 'image');
    assert.equal(detectVoiceTask('tolong bikin video kucing berlari')?.toolMode, 'video');
    assert.equal(detectVoiceTask('jadikan PDF laporan mingguan ini')?.toolMode, 'pdf');
    assert.equal(detectVoiceTask('ringkas dokumen ini')?.toolMode, 'summarize');
    assert.equal(detectVoiceTask('susun rencana tugas besok')?.toolMode, 'task_plan');
    assert.equal(detectVoiceTask('riset berita terbaru soal AI')?.toolMode, 'research');
    assert.equal(detectVoiceTask('buatkan aplikasi kasir sederhana')?.toolMode, 'studio');
    assert.equal(detectVoiceTask('buka menu gambar')?.targetRoute, 'images');
  });
  it('does not execute how-questions or plain chat', () => {
    assert.equal(detectVoiceTask('gimana cara buat gambar yang bagus?'), null);
    assert.equal(detectVoiceTask('halo, apa kabar hari ini'), null);
    // Frasa lisan alami tanpa kata benda gambar/video/dokumen.
    assert.equal(detectVoiceTask('gambarkan kucing burgundi lagi tidur')?.toolMode, 'image');
    assert.equal(detectVoiceTask('tolong lukiskan pemandangan malam di desa')?.toolMode, 'image');
    assert.equal(detectVoiceTask('visualkan ide aplikasi kasir ini')?.toolMode, 'image');
    assert.equal(detectVoiceTask('animasikan kucing ini lagi berlari')?.toolMode, 'video');
    assert.equal(detectVoiceTask('tuliskan surat izin tidak masuk kerja')?.toolMode, 'pdf');
    assert.equal(detectVoiceTask('buatkan laporan mingguan penjualan')?.toolMode, 'pdf');
    assert.equal(detectVoiceTask('gimana cara menggambarkan perasaan ini?'), null);
    assert.equal(detectVoiceTask('ceritakan soal kucing burgundi'), null);
  });
  it('edit needs a real attachment; destructive never auto-runs', () => {
    assert.equal(detectVoiceTask('edit file ini jadi lebih rapi')?.kind, 'needs_attachment');
    assert.equal(detectVoiceTask('edit gambar ini jadi malam', { hasImageAttachment: true })?.toolMode, 'image');
    assert.equal(detectVoiceTask('hapus semua data riwayat')?.kind, 'destructive_confirm');
  });
});

