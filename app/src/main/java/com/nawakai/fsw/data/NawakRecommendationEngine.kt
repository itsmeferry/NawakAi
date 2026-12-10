package com.nawakai.fsw.data

import java.util.Calendar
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
    val keywords: List<String>
)

data class ZigZagShortcutRow(
    val alignMode: Int, // 0 = start/left, 1 = end/right, 2 = center-offset
    val items: List<PromptShortcutCandidate>
)

object NawakRecommendationEngine {

    val candidates = listOf(
        PromptShortcutCandidate(
            id = "rec-ringkas-kerjaan",
            label = "Ringkas kerjaan",
            prompt = "Bantu saya menulis ringkasan catatan rapat dan daftar tindak lanjut hari ini.",
            category = HabitCategory.SUMMARY,
            keywords = listOf("ringkas", "rapat", "dokumen", "pdf", "kerjaan")
        ),
        PromptShortcutCandidate(
            id = "rec-caption-ig",
            label = "Caption Instagram",
            prompt = "Buatkan 3 variasi caption Instagram yang hangat dan relevan untuk produk lokal.",
            category = HabitCategory.WRITING,
            keywords = listOf("caption", "instagram", "sosial", "promosi", "kopi")
        ),
        PromptShortcutCandidate(
            id = "rec-ide-kopi",
            label = "Ide bisnis kopi",
            prompt = "Susun konsep dan strategi promosi peluncuran produk kopi spesialti lokal.",
            category = HabitCategory.CREATIVE,
            keywords = listOf("ide", "bisnis", "kopi", "konsep", "branding")
        ),
        PromptShortcutCandidate(
            id = "rec-fokus-harian",
            label = "Tips fokus harian",
            prompt = "Beri jadwal kerja fokus 90 menit yang realistis supaya tugas penting cepat selesai.",
            category = HabitCategory.PLANNING,
            keywords = listOf("fokus", "jadwal", "produktivitas", "harian", "rencana")
        ),
        PromptShortcutCandidate(
            id = "rec-android17-ui",
            label = "UI Android 17 Compose",
            prompt = "Buatkan konsep layar Android 17 Material 3 Expressive di Jetpack Compose yang bersih.",
            category = HabitCategory.CODING,
            keywords = listOf("android", "compose", "material", "kotlin", "ui", "apk")
        ),
        PromptShortcutCandidate(
            id = "rec-balasan-cepat",
            label = "Draf balasan cepat",
            prompt = "Susun balasan pesan yang sopan, singkat, dan profesional untuk klien.",
            category = HabitCategory.WRITING,
            keywords = listOf("balas", "pesan", "email", "klien", "draft")
        ),
        PromptShortcutCandidate(
            id = "rec-ekstrak-pdf",
            label = "Ekstrak inti PDF",
            prompt = "Ubah poin utama dokumen PDF menjadi 5 poin aksi yang gampang dipantau.",
            category = HabitCategory.SUMMARY,
            keywords = listOf("pdf", "ekstrak", "riset", "dokumen", "poin")
        ),
        PromptShortcutCandidate(
            id = "rec-audit-bug",
            label = "Audit kode & bug",
            prompt = "Periksa bug layout, state sync, dan performa pada proyek aplikasi saat ini.",
            category = HabitCategory.CODING,
            keywords = listOf("debug", "bug", "kode", "repository", "github", "audit")
        ),
        PromptShortcutCandidate(
            id = "rec-cerita-malam",
            label = "Cerita pengantar tidur",
            prompt = "Tuliskan cerita pengantar tidur yang tenang dan hangat untuk dibaca malam ini.",
            category = HabitCategory.CREATIVE,
            keywords = listOf("cerita", "malam", "kreatif", "narasi", "tenang")
        ),
        PromptShortcutCandidate(
            id = "rec-skrip-suara",
            label = "Brief via suara",
            prompt = "Bantu ubah catatan suara acak saya menjadi ringkasan tugas yang rapi.",
            category = HabitCategory.VOICE,
            keywords = listOf("suara", "voice", "dikte", "transkrip")
        ),
        PromptShortcutCandidate(
            id = "rec-rencana-web",
            label = "Struktur Web Responsif",
            prompt = "Rancang struktur halaman web modern dengan palet Material You dinamis.",
            category = HabitCategory.CODING,
            keywords = listOf("web", "website", "responsif", "material")
        ),
        PromptShortcutCandidate(
            id = "rec-mindmap-ide",
            label = "Peta ide proyek",
            prompt = "Pecah ide besar proyek ini menjadi milestone mingguan dan daftar file awal.",
            category = HabitCategory.PLANNING,
            keywords = listOf("proyek", "studio", "milestone", "rencana")
        )
    )

    fun recordInteraction(
        prefs: NawakUserPrefs,
        promptText: String,
        clickedId: String? = null
    ): NawakUserPrefs {
        val lower = promptText.lowercase()
        val decayed = prefs.habitCategoryScores.mapValues { (_, v) -> v * 0.885f }.toMutableMap()

        candidates.forEach { candidate ->
            val matched = candidate.id == clickedId || candidate.keywords.any { lower.contains(it) }
            if (matched) {
                val boost = if (candidate.id == clickedId) 2.4f else 1.25f
                decayed[candidate.category.id] = (decayed[candidate.category.id] ?: 0f) + boost
            }
        }

        val updatedClicked = buildList {
            if (clickedId != null) add(clickedId)
            prefs.habitLastClickedIds.filter { it != clickedId }.take(7).forEach { add(it) }
        }

        return prefs.copy(
            habitCategoryScores = decayed,
            habitLastClickedIds = updatedClicked,
            habitInteractionCount = prefs.habitInteractionCount + 1
        )
    }

    fun getAdaptiveZigZagRows(
        prefs: NawakUserPrefs,
        shuffleNonce: Int
    ): Pair<String, List<ZigZagShortcutRow>> {
        val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        val timeBoosts = when (hour) {
            in 5..11 -> mapOf(HabitCategory.PLANNING to 1.2f, HabitCategory.SUMMARY to 1.0f)
            in 12..17 -> mapOf(HabitCategory.CODING to 1.1f, HabitCategory.WRITING to 1.1f)
            else -> mapOf(HabitCategory.CREATIVE to 1.25f, HabitCategory.VOICE to 0.95f)
        }

        val seedBase = prefs.habitInteractionCount * 31 + shuffleNonce * 17 + hour
        val ranked = candidates.mapIndexed { idx, item ->
            val catScore = prefs.habitCategoryScores[item.category.id] ?: 0f
            val timeScore = timeBoosts[item.category] ?: 0f
            val recentIdx = prefs.habitLastClickedIds.indexOf(item.id)
            val noveltyPenalty = when {
                recentIdx == 0 -> -1.8f
                recentIdx > 0 -> -0.6f
                else -> 0.5f
            }
            val jitter = (abs((seedBase + idx * 13) * 2654435761L) % 100L) / 100f
            val score = catScore * 1.4f + timeScore + noveltyPenalty + jitter * (0.95f + shuffleNonce * 0.25f)
            item to score
        }.sortedByDescending { it.second }.map { it.first }

        // Scramble top 6 across 3 zig-zag rows (alternating alignments)
        val picked = ranked.take(6).toMutableList()
        if (shuffleNonce % 2 == 1 && picked.size >= 6) {
            val tmp = picked[0]; picked[0] = picked[2]; picked[2] = tmp
            val tmp2 = picked[1]; picked[1] = picked[4]; picked[4] = tmp2
        }

        val rows = listOf(
            ZigZagShortcutRow(alignMode = 0, items = picked.subList(0, 2)),
            ZigZagShortcutRow(alignMode = 1, items = picked.subList(2, 4)),
            ZigZagShortcutRow(alignMode = 2, items = picked.subList(4, 6))
        )

        val topCat = prefs.habitCategoryScores.maxByOrNull { it.value }?.key
        val summary = when (topCat) {
            HabitCategory.CODING.id -> "Dipersonalisasi dari kebiasaan coding & Android kamu"
            HabitCategory.WRITING.id -> "Dipersonalisasi dari kebiasaan menulis & komunikasi"
            HabitCategory.SUMMARY.id -> "Dipersonalisasi dari rutinitas ringkasan & dokumen"
            HabitCategory.CREATIVE.id -> "Dipersonalisasi dari eksplorasi ide & konten kreatif"
            HabitCategory.PLANNING.id -> "Dipersonalisasi dari jadwal fokus & perencanaanmu"
            HabitCategory.VOICE.id -> "Dipersonalisasi dari interaksi suara & catatan cepat"
            else -> "Berubah dinamis mengikuti cache & kebiasaanmu"
        }

        return summary to rows
    }
}
