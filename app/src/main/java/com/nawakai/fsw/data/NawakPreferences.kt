package com.nawakai.fsw.data

import android.content.Context
import android.content.SharedPreferences
import androidx.compose.runtime.Immutable
import com.nawakai.fsw.ui.theme.NawakPalette
import com.nawakai.fsw.ui.theme.NawakThemeMode

@Immutable
data class NawakUserPrefs(
    val themeMode: NawakThemeMode = NawakThemeMode.SYSTEM,
    val palette: NawakPalette = NawakPalette.MATERIAL_YOU,
    val dynamicColor: Boolean = true,
    val dynamicSeedHex: String = "SYSTEM",
    val reducedMotion: Boolean = false,
    val nickname: String = "",
    val language: String = "id",
    val memoryEnabled: Boolean = false,
    val notificationsEnabled: Boolean = true,
    val preferredVoice: String = "Nawak Warm",
    val speechRate: Float = 1.0f,
    val onboardingCompleted: Boolean = false,
    val iconVariant: String = "Default Master",
    val pinnedChatIds: Set<String> = setOf("conv-caption-ig"),
    val habitCategoryScores: Map<String, Float> = emptyMap(),
    val habitLastClickedIds: List<String> = emptyList(),
    val habitInteractionCount: Int = 0
)

class NawakPreferencesStore(context: Context) {
    private val appCtx = context.applicationContext
    private val prefs: SharedPreferences =
        appCtx.getSharedPreferences("nawakai_prefs_v4", Context.MODE_PRIVATE)

    fun load(): NawakUserPrefs {
        val isInitializedV4 = prefs.getBoolean("v4_initialized", false)
        val source: SharedPreferences = if (!isInitializedV4) {
            appCtx.getSharedPreferences("nawakai_prefs_v3", Context.MODE_PRIVATE)
        } else {
            prefs
        }

        val rawPalette = if (!isInitializedV4) {
            NawakPalette.MATERIAL_YOU
        } else {
            NawakPalette.fromId(source.getString("palette_id", NawakPalette.MATERIAL_YOU.id))
        }
        val rawDynamic = if (!isInitializedV4) {
            true
        } else {
            source.getBoolean("dynamic_color", true)
        }
        val syncedDynamic = rawDynamic || rawPalette == NawakPalette.MATERIAL_YOU
        val syncedPalette = if (syncedDynamic) NawakPalette.MATERIAL_YOU else rawPalette

        val scoresRaw = source.getString("habit_scores", "") ?: ""
        val parsedScores = scoresRaw
            .split(";")
            .mapNotNull { entry ->
                val parts = entry.split("=")
                if (parts.size == 2) {
                    val v = parts[1].toFloatOrNull()
                    if (v != null && parts[0].isNotBlank()) parts[0] to v else null
                } else null
            }
            .toMap()

        val lastClickedRaw = source.getString("habit_last_clicked", "") ?: ""
        val parsedLastClicked = lastClickedRaw
            .split(",")
            .map { it.trim() }
            .filter { it.isNotEmpty() }

        val pinnedSet = source.getStringSet("pinned_chat_ids", setOf("conv-caption-ig"))
            ?.toSet()
            ?: setOf("conv-caption-ig")

        val loaded = NawakUserPrefs(
            themeMode = NawakThemeMode.fromId(source.getString("theme_mode", NawakThemeMode.SYSTEM.id)),
            palette = syncedPalette,
            dynamicColor = syncedDynamic,
            dynamicSeedHex = source.getString("dynamic_seed_hex", "SYSTEM") ?: "SYSTEM",
            reducedMotion = source.getBoolean("reduced_motion", false),
            nickname = source.getString("nickname", "") ?: "",
            language = source.getString("language", "id") ?: "id",
            memoryEnabled = source.getBoolean("memory_enabled", false),
            notificationsEnabled = source.getBoolean("notifications_enabled", true),
            preferredVoice = source.getString("preferred_voice", "Nawak Warm") ?: "Nawak Warm",
            speechRate = source.getFloat("speech_rate", 1.0f),
            onboardingCompleted = source.getBoolean("onboarding_completed", false),
            iconVariant = source.getString("icon_variant", "Default Master") ?: "Default Master",
            pinnedChatIds = pinnedSet,
            habitCategoryScores = parsedScores,
            habitLastClickedIds = parsedLastClicked,
            habitInteractionCount = source.getInt("habit_interaction_count", 0)
        )
        if (!isInitializedV4) {
            save(loaded)
        }
        return loaded
    }

    fun save(state: NawakUserPrefs) {
        val syncedDynamic = state.dynamicColor || state.palette == NawakPalette.MATERIAL_YOU
        val syncedPalette = if (syncedDynamic) NawakPalette.MATERIAL_YOU else state.palette
        val scoresEncoded = state.habitCategoryScores.entries.joinToString(";") { (k, v) ->
            "$k=${"%.3f".format(java.util.Locale.US, v)}"
        }
        val clickedEncoded = state.habitLastClickedIds.take(8).joinToString(",")

        prefs.edit()
            .putBoolean("v4_initialized", true)
            .putString("theme_mode", state.themeMode.id)
            .putString("palette_id", syncedPalette.id)
            .putBoolean("dynamic_color", syncedDynamic)
            .putString("dynamic_seed_hex", state.dynamicSeedHex)
            .putBoolean("reduced_motion", state.reducedMotion)
            .putString("nickname", state.nickname)
            .putString("language", state.language)
            .putBoolean("memory_enabled", state.memoryEnabled)
            .putBoolean("notifications_enabled", state.notificationsEnabled)
            .putString("preferred_voice", state.preferredVoice)
            .putFloat("speech_rate", state.speechRate)
            .putBoolean("onboarding_completed", state.onboardingCompleted)
            .putString("icon_variant", state.iconVariant)
            .putStringSet("pinned_chat_ids", state.pinnedChatIds)
            .putString("habit_scores", scoresEncoded)
            .putString("habit_last_clicked", clickedEncoded)
            .putInt("habit_interaction_count", state.habitInteractionCount)
            .apply()
    }
}
