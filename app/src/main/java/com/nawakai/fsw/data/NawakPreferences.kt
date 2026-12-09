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
    val reducedMotion: Boolean = false,
    val nickname: String = "",
    val language: String = "id",
    val memoryEnabled: Boolean = false,
    val onboardingCompleted: Boolean = false,
    val iconVariant: String = "Default Master"
)

class NawakPreferencesStore(context: Context) {
    private val prefs: SharedPreferences =
        context.applicationContext.getSharedPreferences("nawakai_prefs_v3", Context.MODE_PRIVATE)

    fun load(): NawakUserPrefs {
        return NawakUserPrefs(
            themeMode = NawakThemeMode.fromId(prefs.getString("theme_mode", NawakThemeMode.SYSTEM.id)),
            palette = NawakPalette.fromId(prefs.getString("palette_id", NawakPalette.SKY.id)),
            dynamicColor = prefs.getBoolean("dynamic_color", false),
            reducedMotion = prefs.getBoolean("reduced_motion", false),
            nickname = prefs.getString("nickname", "") ?: "",
            language = prefs.getString("language", "id") ?: "id",
            memoryEnabled = prefs.getBoolean("memory_enabled", false),
            onboardingCompleted = prefs.getBoolean("onboarding_completed", false),
            iconVariant = prefs.getString("icon_variant", "Default Master") ?: "Default Master"
        )
    }

    fun save(state: NawakUserPrefs) {
        prefs.edit()
            .putString("theme_mode", state.themeMode.id)
            .putString("palette_id", state.palette.id)
            .putBoolean("dynamic_color", state.dynamicColor)
            .putBoolean("reduced_motion", state.reducedMotion)
            .putString("nickname", state.nickname)
            .putString("language", state.language)
            .putBoolean("memory_enabled", state.memoryEnabled)
            .putBoolean("onboarding_completed", state.onboardingCompleted)
            .putString("icon_variant", state.iconVariant)
            .apply()
    }
}
