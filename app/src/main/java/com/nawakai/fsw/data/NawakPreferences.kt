package com.nawakai.fsw.data

import android.content.Context
import android.content.SharedPreferences
import com.nawakai.fsw.ui.theme.NawakPalette
import com.nawakai.fsw.ui.theme.NawakSurfaceStyle
import com.nawakai.fsw.ui.theme.NawakThemeMode
import java.util.Locale

data class NawakUserPrefs(
    val themeMode: NawakThemeMode = NawakThemeMode.SYSTEM,
    val palette: NawakPalette = NawakPalette.MATERIAL_YOU,
    val surfaceStyle: NawakSurfaceStyle = NawakSurfaceStyle.GLASS,
    val dynamicColor: Boolean = true,
    val dynamicSeedHex: String = "#2563EB",
    val reducedMotion: Boolean = false,
    val nickname: String = "",
    val language: String = "auto", // "auto" | "id" | "en"
    val memoryEnabled: Boolean = false,
    val notificationsEnabled: Boolean = true,
    val taskAlertsEnabled: Boolean = true,
    val saveLocalHistory: Boolean = true,
    val preferredVoice: String = "Nawak Warm",
    val speechRate: Float = 1.0f,
    val voiceAlwaysOn: Boolean = false,
    val onboardingCompleted: Boolean = false,
    val onboardingStep: Int = 0,
    val focusAreas: List<String> = listOf("ngobrol", "studio"),
    val permissionExplainerAck: Boolean = false,
    val appIconStyle: String = "00_default_master_icon",
    val pinnedChatIds: Set<String> = setOf("conv-caption-ig"),
    val habitCategoryScores: Map<String, Float> = mapOf(
        "writing" to 1.5f,
        "summary" to 1.4f,
        "coding" to 1.2f,
        "creative" to 1.3f,
        "planning" to 1.4f,
        "voice" to 1.0f
    ),
    val habitKeywordHits: Map<String, Int> = emptyMap(),
    val habitLastClickedIds: List<String> = emptyList(),
    val habitInteractionCount: Int = 0,
    val personalIntelligence: Boolean = true,
    val autoCheckUpdates: Boolean = true,
    val feedbackDrafts: List<String> = emptyList()
) {
    fun resolvedLanguage(): String = when (language) {
        "id", "en" -> language
        else -> {
            val sysLang = Locale.getDefault().language.lowercase(Locale.US)
            if (sysLang == "en") "en" else "id"
        }
    }

    val effectiveName: String
        get() = nickname.trim().ifBlank { "Sahabat Nawak" }
}

class NawakPreferencesStore(context: Context) {
    private val appCtx = context.applicationContext
    private val prefs: SharedPreferences =
        appCtx.getSharedPreferences("nawakai_prefs_v5", Context.MODE_PRIVATE)

    fun load(): NawakUserPrefs {
        val isInitializedV5 = prefs.getBoolean("v5_initialized", false)
        val source: SharedPreferences = if (!isInitializedV5) {
            appCtx.getSharedPreferences("nawakai_prefs_v4", Context.MODE_PRIVATE)
        } else {
            prefs
        }

        val rawPalette = if (!isInitializedV5) {
            NawakPalette.fromId(source.getString("palette_id", NawakPalette.MATERIAL_YOU.id))
        } else {
            NawakPalette.fromId(source.getString("palette_id", NawakPalette.MATERIAL_YOU.id))
        }
        val rawDynamic = source.getBoolean("dynamic_color", rawPalette == NawakPalette.MATERIAL_YOU)
        val syncedDynamic = rawDynamic || rawPalette == NawakPalette.MATERIAL_YOU
        val syncedPalette = if (syncedDynamic) NawakPalette.MATERIAL_YOU else rawPalette

        // Default to #2563EB (matching Web & Preview 100%) on v5 fresh install or migration from old default
        val storedSeed = source.getString("dynamic_seed_hex", "#2563EB") ?: "#2563EB"
        val effectiveSeed = if (!isInitializedV5 && storedSeed == "SYSTEM") "#2563EB" else storedSeed

        val rawIcon = source.getString("app_icon_style", null)
            ?: source.getString("icon_variant", "00_default_master_icon")
            ?: "00_default_master_icon"
        val resolvedIcon = AppIconCatalog.resolve(rawIcon).id

        val scoresRaw = source.getString("habit_scores", "") ?: ""
        val parsedScores = if (scoresRaw.isBlank()) {
            NawakUserPrefs().habitCategoryScores
        } else {
            scoresRaw.split(";")
                .mapNotNull { entry ->
                    val parts = entry.split("=")
                    if (parts.size == 2) {
                        val v = parts[1].toFloatOrNull()
                        if (v != null && parts[0].isNotBlank()) parts[0] to v else null
                    } else null
                }
                .toMap()
                .ifEmpty { NawakUserPrefs().habitCategoryScores }
        }

        val kwRaw = source.getString("habit_keyword_hits", "") ?: ""
        val parsedKw = kwRaw.split(";")
            .mapNotNull { entry ->
                val parts = entry.split("=")
                if (parts.size == 2) {
                    val v = parts[1].toIntOrNull()
                    if (v != null && parts[0].isNotBlank()) parts[0] to v else null
                } else null
            }
            .toMap()

        val lastClickedRaw = source.getString("habit_last_clicked", "") ?: ""
        val parsedLastClicked = lastClickedRaw.split(",").map { it.trim() }.filter { it.isNotEmpty() }

        val focusRaw = source.getString("focus_areas", "ngobrol,studio") ?: "ngobrol,studio"
        val parsedFocus = focusRaw.split(",").map { it.trim() }.filter { it.isNotEmpty() }
            .ifEmpty { listOf("ngobrol", "studio") }

        val feedbackRaw = source.getString("feedback_drafts", "") ?: ""
        val parsedFeedback = feedbackRaw.split("\n|||\n").filter { it.isNotBlank() }

        val pinnedSet = source.getStringSet("pinned_chat_ids", setOf("conv-caption-ig"))
            ?.toSet()
            ?: setOf("conv-caption-ig")

        val loaded = NawakUserPrefs(
            themeMode = NawakThemeMode.fromId(source.getString("theme_mode", NawakThemeMode.SYSTEM.id)),
            palette = syncedPalette,
            surfaceStyle = NawakSurfaceStyle.fromId(source.getString("surface_style", NawakSurfaceStyle.GLASS.id)),
            dynamicColor = syncedDynamic,
            dynamicSeedHex = effectiveSeed,
            reducedMotion = source.getBoolean("reduced_motion", false),
            nickname = source.getString("nickname", "") ?: "",
            language = source.getString("language", "auto") ?: "auto",
            memoryEnabled = source.getBoolean("memory_enabled", false),
            notificationsEnabled = source.getBoolean("notifications_enabled", true),
            taskAlertsEnabled = source.getBoolean("task_alerts_enabled", true),
            saveLocalHistory = source.getBoolean("save_local_history", true),
            preferredVoice = source.getString("preferred_voice", "Nawak Warm") ?: "Nawak Warm",
            speechRate = source.getFloat("speech_rate", 1.0f),
            voiceAlwaysOn = source.getBoolean("voice_always_on", false),
            onboardingCompleted = source.getBoolean("onboarding_completed", false),
            onboardingStep = source.getInt("onboarding_step", 0),
            focusAreas = parsedFocus,
            permissionExplainerAck = source.getBoolean("permission_explainer_ack", false),
            appIconStyle = resolvedIcon,
            pinnedChatIds = pinnedSet,
            habitCategoryScores = parsedScores,
            habitKeywordHits = parsedKw,
            habitLastClickedIds = parsedLastClicked,
            habitInteractionCount = source.getInt("habit_interaction_count", 0),
            personalIntelligence = source.getBoolean("personal_intelligence", true),
            autoCheckUpdates = source.getBoolean("auto_check_updates", true),
            feedbackDrafts = parsedFeedback
        )
        if (!isInitializedV5) save(loaded)
        return loaded
    }

    fun save(state: NawakUserPrefs) {
        val syncedDynamic = state.dynamicColor || state.palette == NawakPalette.MATERIAL_YOU
        val syncedPalette = if (syncedDynamic) NawakPalette.MATERIAL_YOU else state.palette
        val scoresEncoded = state.habitCategoryScores.entries.joinToString(";") { (k, v) ->
            "$k=${"%.3f".format(Locale.US, v)}"
        }
        val kwEncoded = state.habitKeywordHits.entries.joinToString(";") { (k, v) -> "$k=$v" }
        val clickedEncoded = state.habitLastClickedIds.take(8).joinToString(",")
        val focusEncoded = state.focusAreas.joinToString(",")
        val feedbackEncoded = state.feedbackDrafts.joinToString("\n|||\n")

        prefs.edit()
            .putBoolean("v5_initialized", true)
            .putString("theme_mode", state.themeMode.id)
            .putString("palette_id", syncedPalette.id)
            .putString("surface_style", state.surfaceStyle.id)
            .putBoolean("dynamic_color", syncedDynamic)
            .putString("dynamic_seed_hex", state.dynamicSeedHex)
            .putBoolean("reduced_motion", state.reducedMotion)
            .putString("nickname", state.nickname)
            .putString("language", state.language)
            .putBoolean("memory_enabled", state.memoryEnabled)
            .putBoolean("notifications_enabled", state.notificationsEnabled)
            .putBoolean("task_alerts_enabled", state.taskAlertsEnabled)
            .putBoolean("save_local_history", state.saveLocalHistory)
            .putString("preferred_voice", state.preferredVoice)
            .putFloat("speech_rate", state.speechRate)
            .putBoolean("voice_always_on", state.voiceAlwaysOn)
            .putBoolean("onboarding_completed", state.onboardingCompleted)
            .putInt("onboarding_step", state.onboardingStep)
            .putString("focus_areas", focusEncoded)
            .putBoolean("permission_explainer_ack", state.permissionExplainerAck)
            .putString("app_icon_style", AppIconCatalog.resolve(state.appIconStyle).id)
            .putStringSet("pinned_chat_ids", state.pinnedChatIds)
            .putString("habit_scores", scoresEncoded)
            .putString("habit_keyword_hits", kwEncoded)
            .putString("habit_last_clicked", clickedEncoded)
            .putInt("habit_interaction_count", state.habitInteractionCount)
            .putBoolean("personal_intelligence", state.personalIntelligence)
            .putBoolean("auto_check_updates", state.autoCheckUpdates)
            .putString("feedback_drafts", feedbackEncoded)
            .apply()
    }

    fun clearAll() {
        prefs.edit().clear().apply()
    }
}
