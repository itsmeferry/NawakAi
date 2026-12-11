package com.nawakai.fsw.data

import java.util.Calendar
import java.util.Locale
import kotlin.math.abs

enum class HabitCategory(val id: String) {
    WRITING("writing"),
    SUMMARY("summary"),
    CODING("coding"),
    CREATIVE("creative"),
    PLANNING("planning"),
    VOICE("voice")
}

data class PromptShortcutCandidate(
    val id: String,
    val label: String,
    val prompt: String,
    val category: HabitCategory,
    val target: String = "ngobrol",
    val keywords: List<String>,
    val timeSlots: List<String> = listOf("morning", "afternoon", "evening")
)

data class ZigZagShortcutRow(
    val alignMode: Int, // 0 = left, 1 = right, 2 = center-offset
    val items: List<PromptShortcutCandidate>
)

object NawakRecommendationEngine {
    val candidates = listOf(
        PromptShortcutCandidate(
            id = "rec-sleep-story",
            label = "Cerita pengantar tidur",
            prompt = "Buat cerita pengantar tidur singkat dan menenangkan bernuansa Nusantara",
            category = HabitCategory.CREATIVE,
            keywords = listOf("cerita", "tidur", "story", "kreatif"),
            timeSlots = listOf("evening")
        ),
        PromptShortcutCandidate(
            id = "rec-coffee-biz",
            label = "Ide bisnis kopi",
            prompt = "Susun rencana bisnis kedai kopi lokal modal ringan dan proyeksi BEP",
            category = HabitCategory.PLANNING,
            keywords = listOf("kopi", "bisnis", "ide", "usaha"),
            timeSlots = listOf("morning", "afternoon")
        ),
        PromptShortcutCandidate(
            id = "rec-work-summary",
            label = "Ringkas kerjaan",
            prompt = "Ringkas daftar pekerjaan minggu ini menjadi 3 prioritas utama",
            category = HabitCategory.SUMMARY,
            keywords = listOf("ringkas", "kerja", "laporan", "pdf", "poin"),
            timeSlots = listOf("morning", "afternoon")
        ),
        PromptShortcutCandidate(
            id = "rec-ig-caption",
            label = "Caption Instagram",
            prompt = "Buatkan 3 variasi caption Instagram yang hangat untuk peluncuran produk",
            category = HabitCategory.WRITING,
            keywords = listOf("caption", "instagram", "sosmed", "copywriting"),
            timeSlots = listOf("afternoon", "evening")
        ),
        PromptShortcutCandidate(
            id = "rec-daily-focus",
            label = "Tips fokus harian",
            prompt = "Bantu buat jadwal fokus harian 90 menit bebas distraksi",
            category = HabitCategory.PLANNING,
            keywords = listOf("fokus", "produktivitas", "jadwal", "harian"),
            timeSlots = listOf("morning")
        ),
        PromptShortcutCandidate(
            id = "rec-quick-reply",
            label = "Draf balasan cepat",
            prompt = "Susun balasan pesan profesional yang ramah dan langsung ke inti",
            category = HabitCategory.WRITING,
            keywords = listOf("balas", "email", "pesan", "draf", "memo"),
            timeSlots = listOf("morning", "afternoon")
        ),
        PromptShortcutCandidate(
            id = "rec-android17-ui",
            label = "UI Android 17 Compose",
            prompt = "Buatkan konsep layar Android 17 Material 3 Expressive di Jetpack Compose",
            category = HabitCategory.CODING,
            target = "studio",
            keywords = listOf("android", "compose", "kotlin", "material", "sdk", "aplikasi")
        ),
        PromptShortcutCandidate(
            id = "rec-pdf-extract",
            label = "Ekstrak inti PDF",
            prompt = "Ekstrak poin keputusan, risiko, dan tindak lanjut dari dokumen PDF ini",
            category = HabitCategory.SUMMARY,
            keywords = listOf("pdf", "dokumen", "riset", "brief")
        ),
        PromptShortcutCandidate(
            id = "rec-poster-palette",
            label = "Konsep poster Material You",
            prompt = "Rancang konsep visual poster modern memakai skema warna dinamis Material You",
            category = HabitCategory.CREATIVE,
            keywords = listOf("poster", "desain", "warna", "visual", "gambar")
        ),
        PromptShortcutCandidate(
            id = "rec-bug-audit",
            label = "Audit kode & bug",
            prompt = "Analisis alur navigasi dan temukan potensi bug layout atau state pada aplikasi",
            category = HabitCategory.CODING,
            target = "studio",
            keywords = listOf("bug", "kode", "web", "react", "kotlin", "perbaiki")
        ),
        PromptShortcutCandidate(
            id = "rec-voice-note",
            label = "Catatan suara cepat",
            prompt = "Ubah ide mentah ini menjadi checklist tugas terstruktur untuk hari ini",
            category = HabitCategory.VOICE,
            target = "voice",
            keywords = listOf("suara", "voice", "ide", "checklist")
        ),
        PromptShortcutCandidate(
            id = "rec-sprint-plan",
            label = "Roadmap MVP 2 minggu",
            prompt = "Pecah target peluncuran produk 2 minggu menjadi milestone harian",
            category = HabitCategory.PLANNING,
            keywords = listOf("roadmap", "mvp", "sprint", "rencana", "target")
        )
    )

    fun inferCategory(text: String): HabitCategory {
        val lower = text.lowercase(Locale.ROOT)
        return when {
            Regex("android|kotlin|compose|kode|code|bug|web|react|studio|aplikasi|apk").containsMatchIn(lower) -> HabitCategory.CODING
            Regex("pdf|ringkas|rangkum|dokumen|riset|brief|ekstrak").containsMatchIn(lower) -> HabitCategory.SUMMARY
            Regex("poster|gambar|desain|cerita|visual|warna|ilustrasi|tidur").containsMatchIn(lower) -> HabitCategory.CREATIVE
            Regex("rencana|jadwal|fokus|bisnis|roadmap|sprint|mvp|checklist").containsMatchIn(lower) -> HabitCategory.PLANNING
            Regex("suara|voice|bacakan|rekam").containsMatchIn(lower) -> HabitCategory.VOICE
            else -> HabitCategory.WRITING
        }
    }

    fun recordSignal(
        prefs: NawakUserPrefs,
        prompt: String,
        candidateId: String? = null
    ): NawakUserPrefs {
        val inferred = inferCategory(prompt)
        val nextScores = HabitCategory.entries.associate { cat ->
            val current = prefs.habitCategoryScores[cat.id] ?: 1.0f
            val decayed = current * 0.94f
            val bumped = if (cat == inferred) decayed + 1.4f else decayed
            cat.id to bumped
        }

        val nextKeywords = prefs.habitKeywordHits.toMutableMap()
        prompt.lowercase(Locale.ROOT)
            .split(Regex("[^a-z0-9]+"))
            .filter { it.length >= 3 }
            .take(8)
            .forEach { tok ->
                nextKeywords[tok] = minOf(20, (nextKeywords[tok] ?: 0) + 1)
            }

        val nextLastClicked = if (candidateId != null) {
            listOf(candidateId) + prefs.habitLastClickedIds.filter { it != candidateId }
        } else {
            prefs.habitLastClickedIds
        }.take(8)

        return prefs.copy(
            habitCategoryScores = nextScores,
            habitKeywordHits = nextKeywords,
            habitLastClickedIds = nextLastClicked,
            habitInteractionCount = prefs.habitInteractionCount + 1
        )
    }

    private fun currentTimeSlot(): String {
        val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        return when {
            hour < 12 -> "morning"
            hour < 18 -> "afternoon"
            else -> "evening"
        }
    }

    fun buildZigZagRows(
        prefs: NawakUserPrefs,
        scrambleSeed: Int,
        conversationSnippets: List<String> = emptyList(),
        projectNames: List<String> = emptyList()
    ): Pair<List<ZigZagShortcutRow>, String> {
        val slot = currentTimeSlot()
        val combinedHistory = (conversationSnippets + projectNames).joinToString(" ").lowercase(Locale.ROOT)

        val scored = candidates.map { item ->
            var score = prefs.habitCategoryScores[item.category.id] ?: 1.0f

            if ("studio" in prefs.focusAreas && item.category == HabitCategory.CODING) score += 0.9f
            if ("ngobrol" in prefs.focusAreas && (item.category == HabitCategory.WRITING || item.category == HabitCategory.SUMMARY)) {
                score += 0.7f
            }
            if ("voice" in prefs.focusAreas && item.category == HabitCategory.VOICE) score += 0.8f
            if (slot in item.timeSlots) score += 0.65f

            item.keywords.forEach { kw ->
                val hit = prefs.habitKeywordHits[kw] ?: 0
                if (hit > 0) score += hit * 0.45f
                if (combinedHistory.contains(kw)) score += 0.5f
            }

            val recentIdx = prefs.habitLastClickedIds.indexOf(item.id)
            if (recentIdx != -1) {
                score -= maxOf(0.4f, 2.2f - recentIdx * 0.3f)
            }

            val hash = abs((item.id.hashCode() * 31 + scrambleSeed * 97 + prefs.habitInteractionCount * 17) % 100) / 100f
            score += hash * 1.45f
            item to score
        }.sortedByDescending { it.second }.map { it.first }

        val topSix = scored.take(6)
        val alignments = if (scrambleSeed % 2 == 0) listOf(0, 1, 2) else listOf(1, 0, 2)
        val rows = listOf(
            ZigZagShortcutRow(alignments[0], topSix.subList(0, minOf(2, topSix.size))),
            ZigZagShortcutRow(alignments[1], if (topSix.size > 2) topSix.subList(2, minOf(4, topSix.size)) else emptyList()),
            ZigZagShortcutRow(alignments[2], if (topSix.size > 4) topSix.subList(4, minOf(6, topSix.size)) else emptyList())
        ).filter { it.items.isNotEmpty() }

        val topCategory = HabitCategory.entries.maxByOrNull { prefs.habitCategoryScores[it.id] ?: 1.0f } ?: HabitCategory.WRITING
        val lang = prefs.resolvedLanguage()
        val categoryLabel = when (topCategory) {
            HabitCategory.WRITING -> if (lang == "en") "Writing & Copy" else "Penulisan & Komunikasi"
            HabitCategory.SUMMARY -> if (lang == "en") "Summaries & Research" else "Ringkasan & Riset"
            HabitCategory.CODING -> if (lang == "en") "Coding & App Studio" else "Coding & Android Studio"
            HabitCategory.CREATIVE -> if (lang == "en") "Creative & Visual" else "Kreatif & Visual"
            HabitCategory.PLANNING -> if (lang == "en") "Planning & Focus" else "Strategi & Fokus"
            HabitCategory.VOICE -> if (lang == "en") "Quick Voice Flows" else "Aksi Suara Cepat"
        }

        val summaryText = if (prefs.habitInteractionCount > 0) {
            if (lang == "en") "Adapted from your cache · $categoryLabel"
            else "Disesuaikan dari kebiasaanmu · $categoryLabel"
        } else {
            if (lang == "en") "Adapts automatically to your cache & activity"
            else "Berubah dinamis mengikuti cache & kebiasaanmu"
        }

        return rows to summaryText
    }
}
