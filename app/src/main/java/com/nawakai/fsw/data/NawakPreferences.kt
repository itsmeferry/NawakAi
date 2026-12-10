package com.nawakai.fsw.data

import android.content.Context
import android.content.SharedPreferences
import androidx.compose.runtime.Immutable
import com.nawakai.fsw.ui.theme.NawakPalette
import com.nawakai.fsw.ui.theme.NawakThemeMode

@Immutable
data class NawakUserPrefs(
    val themeMode: NawakThemeMode = NawakThemeMode.SYSTEM,
    val palette: NawakPalette = NawakPalette.SKY,
    val dynamicColor: Boolean = false,
    val dynamicSeedHex: String = "SYSTEM",
    val reducedMotion: Boolean = false,
    val nickname: String = "",
    val language: String = "id",
    val memoryEnabled: Boolean = false,
    val onboardingCompleted: Boolean = false,
    val iconVariant: String = "Default Master",
    val pinnedChatIds: Set<String> = setOf("conv-caption-ig"),
    val habitCategoryScores: Map<String, Float> = emptyMap(),
    val habitLastClickedIds: List<String> = emptyList(),
    val habitInteractionCount: Int = 0
)

class NawakPreferencesStore(context: Context) {
    private val prefs: SharedPreferences =
        context.applicationContext.getSharedPreferences("nawakai_prefs_v3", Context.MODE_PRIVATE)

    fun load(): NawakUserPrefs {
        val rawPalette = NawakPalette.fromId(prefs.getString("palette_id", NawakPalette.SKY.id))
        val rawDynamic = prefs.getBoolean("dynamic_color", false)
        val syncedDynamic = rawDynamic || rawPalette == NawakPalette.MATERIAL_YOU
        val syncedPalette = if (syncedDynamic) NawakPalette.MATERIAL_YOU else rawPalette

        val scoresRaw = prefs.getString("habit_scores", "") ?: ""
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

        val lastClickedRaw = prefs.getString("habit_last_clicked", "") ?: ""
        val parsedLastClicked = lastClickedRaw
            .split(",")
            .map { it.trim() }
            .filter { it.isNotEmpty() }

        val pinnedSet = prefs.getStringSet("pinned_chat_ids", setOf("conv-caption-ig"))
            ?.toSet()
            ?: setOf("conv-caption-ig")

        return NawakUserPrefs(
            themeMode = NawakThemeMode.fromId(prefs.getString("theme_mode", NawakThemeMode.SYSTEM.id)),
            palette = syncedPalette,
            dynamicColor = syncedDynamic,
            dynamicSeedHex = prefs.getString("dynamic_seed_hex", "SYSTEM") ?: "SYSTEM",
            reducedMotion = prefs.getBoolean("reduced_motion", false),
            nickname = prefs.getString("nickname", "") ?: "",
            language = prefs.getString("language", "id") ?: "id",
            memoryEnabled = prefs.getBoolean("memory_enabled", false),
            onboardingCompleted = prefs.getBoolean("onboarding_completed", false),
            iconVariant = prefs.getString("icon_variant", "Default Master") ?: "Default Master",
            pinnedChatIds = pinnedSet,
            habitCategoryScores = parsedScores,
            habitLastClickedIds = parsedLastClicked,
            habitInteractionCount = prefs.getInt("habit_interaction_count", 0)
        )
    }

    fun save(state: NawakUserPrefs) {
        val syncedDynamic = state.dynamicColor || state.palette == NawakPalette.MATERIAL_YOU
        val syncedPalette = if (syncedDynamic) NawakPalette.MATERIAL_YOU else state.palette
        val scoresEncoded = state.habitCategoryScores.entries.joinToString(";") { (k, v) ->
            "$k=${"%.3f".format(java.util.Locale.US, v)}"
        }
        val clickedEncoded = state.habitLastClickedIds.take(8).joinToString(",")

        prefs.edit()
            .putString("theme_mode", state.themeMode.id)
            .putString("palette_id", syncedPalette.id)
            .putBoolean("dynamic_color", syncedDynamic)
            .putString("dynamic_seed_hex", state.dynamicSeedHex)
            .putBoolean("reduced_motion", state.reducedMotion)
            .putString("nickname", state.nickname)
            .putString("language", state.language)
            .putBoolean("memory_enabled", state.memoryEnabled)
            .putBoolean("onboarding_completed", state.onboardingCompleted)
            .putString("icon_variant", state.iconVariant)
            .putStringSet("pinned_chat_ids", state.pinnedChatIds)
            .putString("habit_scores", scoresEncoded)
            .putString("habit_last_clicked", clickedEncoded)
            .putInt("habit_interaction_count", state.habitInteractionCount)
            .apply()
    }
}
