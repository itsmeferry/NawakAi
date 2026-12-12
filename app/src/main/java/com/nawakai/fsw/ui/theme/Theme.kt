@file:OptIn(androidx.compose.material3.ExperimentalMaterial3ExpressiveApi::class)

package com.nawakai.fsw.ui.theme

import android.app.Activity
import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialExpressiveTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.dynamicDarkColorScheme
import androidx.compose.material3.dynamicLightColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat
import kotlin.math.abs

enum class NawakThemeMode(val id: String, val label: String, val labelEn: String) {
    SYSTEM("system", "Sistem", "System"),
    LIGHT("light", "Terang", "Light"),
    DARK("dark", "Gelap", "Dark");

    companion object {
        fun fromId(id: String?): NawakThemeMode =
            entries.firstOrNull { it.id == id } ?: SYSTEM
    }
}

enum class NawakSurfaceStyle(val id: String, val label: String, val labelEn: String) {
    GLASS("glass", "Kaca Expressive", "Glass Expressive"),
    SOLID("solid", "Solid Material", "Solid Material");

    companion object {
        fun fromId(id: String?): NawakSurfaceStyle =
            entries.firstOrNull { it.id == id } ?: GLASS
    }
}

enum class NawakPalette(
    val id: String,
    val label: String,
    val subtitle: String,
    val swatchColors: List<Color>,
    val ringColor: Color
) {
    SKY(
        id = "sky",
        label = "Sky",
        subtitle = "Udara & Samudra (#1786B4 · #98D5EE)",
        swatchColors = listOf(Color(0xFF04202E), Color(0xFF0F5E83), Color(0xFF1786B4), Color(0xFF4FB3DA), Color(0xFFE1F2FA)),
        ringColor = Color(0xFF4FB3DA)
    ),
    SLATE(
        id = "slate",
        label = "Slate",
        subtitle = "Obsidian & Platinum (#253745 · #9BA8AB)",
        swatchColors = listOf(Color(0xFF06141B), Color(0xFF11212D), Color(0xFF253745), Color(0xFF4A5C6A), Color(0xFFCCD0CF)),
        ringColor = Color(0xFF9BA8AB)
    ),
    TWILIGHT(
        id = "twilight",
        label = "Twilight",
        subtitle = "Indigo & Orchid (#0E1B48 · #C18DB4)",
        swatchColors = listOf(Color(0xFF0E1B48), Color(0xFF27425D), Color(0xFF87A7D0), Color(0xFFC18DB4), Color(0xFFE2CAD8)),
        ringColor = Color(0xFFC18DB4)
    ),
    ELAN(
        id = "elan",
        label = "Elan",
        subtitle = "Burgundy & Ivory (#531B24 · #E7D8C3)",
        swatchColors = listOf(Color(0xFF531B24), Color(0xFF6A2931), Color(0xFFC6B7A2), Color(0xFFE7D8C3), Color(0xFFF3ECE2)),
        ringColor = Color(0xFFC6B7A2)
    ),
    FAE_OPAL(
        id = "fae_opal",
        label = "Fae Opal",
        subtitle = "Opal, Fae Fruit & Thorn (#6850AD · #D97352)",
        swatchColors = listOf(Color(0xFFD97352), Color(0xFF6850AD), Color(0xFF6B0733), Color(0xFF2D1036)),
        ringColor = Color(0xFFD97352)
    ),
    MATERIAL_YOU(
        id = "material_you",
        label = "Material You",
        subtitle = "Android 17 Wallpaper Dynamic Seed (#2563EB)",
        swatchColors = listOf(Color(0xFF1E3A8A), Color(0xFF2563EB), Color(0xFF60A5FA), Color(0xFFA855F7)),
        ringColor = Color(0xFF60A5FA)
    );

    companion object {
        fun fromId(id: String?): NawakPalette = when (id) {
            "dinamis", "material_you" -> MATERIAL_YOU
            "samudra", "sky" -> SKY
            "zamrud", "slate" -> SLATE
            "violet", "twilight" -> TWILIGHT
            "elan" -> ELAN
            "koral", "fae_opal" -> FAE_OPAL
            else -> MATERIAL_YOU
        }
    }
}

val MATERIAL_YOU_WALLPAPER_SEEDS: List<Pair<String, String>> = listOf(
    "Pixel Blue" to "#2563EB",
    "Sage Botanical" to "#2E7D5B",
    "Terracotta Sun" to "#C85A32",
    "Orchid Bloom" to "#8B46B5",
    "Amber Gold" to "#B87A14"
)

@Immutable
data class NawakExtendedColors(
    val isDark: Boolean,
    val isGlassSurface: Boolean,
    val chatUserBubble: Color,
    val onChatUserBubble: Color,
    val chatAssistantSurface: Color,
    val composerSurface: Color,
    val navigationContainer: Color,
    val navigationSelected: Color,
    val divider: Color,
    val voiceOrbBase: Color,
    val voiceOrbHighlight: Color,
    val voiceOrbGlow: Color,
    val voiceOrbRibbon: Color,
    val studioStatusDraft: Color,
    val studioStatusProgress: Color,
    val studioStatusReview: Color,
    val studioStatusReady: Color,
    val bentoVoiceBg: Color,
    val bentoVoiceFg: Color,
    val bentoNgobrolBg: Color,
    val bentoNgobrolFg: Color,
    val bentoStudioBg: Color,
    val bentoStudioFg: Color,
    val success: Color,
    val successContainer: Color,
    val onSuccessContainer: Color,
    val warning: Color,
    val warningContainer: Color,
    val onWarningContainer: Color,
    val infoContainer: Color,
    val onInfoContainer: Color
) {
    fun cardSurface(solidColor: Color, glassAlpha: Float = 0.88f): Color =
        if (isGlassSurface) solidColor.copy(alpha = glassAlpha) else solidColor
}

private data class PaletteBundle(
    val lightScheme: ColorScheme,
    val darkScheme: ColorScheme,
    val lightExtended: NawakExtendedColors,
    val darkExtended: NawakExtendedColors
)

private val SkyBundle = PaletteBundle(
    lightScheme = lightColorScheme(
        primary = Color(0xFF0F5E83),
        onPrimary = Color(0xFFFFFFFF),
        primaryContainer = Color(0xFFCBEAF8),
        onPrimaryContainer = Color(0xFF04202E),
        secondary = Color(0xFF1786B4),
        onSecondary = Color(0xFFFFFFFF),
        secondaryContainer = Color(0xFFDDF2FC),
        onSecondaryContainer = Color(0xFF0A3C55),
        tertiary = Color(0xFF0D6D7A),
        onTertiary = Color(0xFFFFFFFF),
        tertiaryContainer = Color(0xFFC8EEF3),
        onTertiaryContainer = Color(0xFF04202E),
        background = Color(0xFFF3FAFD),
        onBackground = Color(0xFF04202E),
        surface = Color(0xFFFAFDFE),
        onSurface = Color(0xFF04202E),
        surfaceVariant = Color(0xFFDCEEF7),
        onSurfaceVariant = Color(0xFF294D61),
        surfaceContainerLowest = Color(0xFFFFFFFF),
        surfaceContainerLow = Color(0xFFEDF7FC),
        surfaceContainer = Color(0xFFE1F2FA),
        surfaceContainerHigh = Color(0xFFD3EAF6),
        surfaceContainerHighest = Color(0xFFC4E2F1),
        outline = Color(0xFF5B849B),
        outlineVariant = Color(0xFFBBD8E8),
        error = Color(0xFFB3261E),
        onError = Color(0xFFFFFFFF),
        errorContainer = Color(0xFFF9DEDC),
        onErrorContainer = Color(0xFF410E0B),
        inverseSurface = Color(0xFF0A2736),
        inverseOnSurface = Color(0xFFE1F2FA),
        inversePrimary = Color(0xFF7ACCEB)
    ),
    darkScheme = darkColorScheme(
        primary = Color(0xFF4FB3DA),
        onPrimary = Color(0xFF04202E),
        primaryContainer = Color(0xFF0F5E83),
        onPrimaryContainer = Color(0xFFE1F2FA),
        secondary = Color(0xFF98D5EE),
        onSecondary = Color(0xFF04202E),
        secondaryContainer = Color(0xFF0A3C55),
        onSecondaryContainer = Color(0xFFCFEBF9),
        tertiary = Color(0xFF7ADCE3),
        onTertiary = Color(0xFF04202E),
        tertiaryContainer = Color(0xFF0B4652),
        onTertiaryContainer = Color(0xFFCEFAFD),
        background = Color(0xFF041620),
        onBackground = Color(0xFFE1F2FA),
        surface = Color(0xFF081F2C),
        onSurface = Color(0xFFE1F2FA),
        surfaceVariant = Color(0xFF133548),
        onSurfaceVariant = Color(0xFF9DC9DE),
        surfaceContainerLowest = Color(0xFF031018),
        surfaceContainerLow = Color(0xFF0A2535),
        surfaceContainer = Color(0xFF0E2E41),
        surfaceContainerHigh = Color(0xFF14394F),
        surfaceContainerHighest = Color(0xFF1A445E),
        outline = Color(0xFF427089),
        outlineVariant = Color(0xFF194157),
        error = Color(0xFFF2B8B5),
        onError = Color(0xFF601410),
        errorContainer = Color(0xFF8C1D18),
        onErrorContainer = Color(0xFFF9DEDC),
        inverseSurface = Color(0xFFE1F2FA),
        inverseOnSurface = Color(0xFF04202E),
        inversePrimary = Color(0xFF0F5E83)
    ),
    lightExtended = NawakExtendedColors(
        isDark = false,
        isGlassSurface = true,
        chatUserBubble = Color(0xFF0F5E83),
        onChatUserBubble = Color(0xFFFFFFFF),
        chatAssistantSurface = Color(0xFFFFFFFF),
        composerSurface = Color(0xFFFFFFFF),
        navigationContainer = Color(0xFFEDF7FC),
        navigationSelected = Color(0xFFCBEAF8),
        divider = Color(0x1F0F5E83),
        voiceOrbBase = Color(0xFF1786B4),
        voiceOrbHighlight = Color(0xFF98D5EE),
        voiceOrbGlow = Color(0x754FB3DA),
        voiceOrbRibbon = Color(0xFF4FB3DA),
        studioStatusDraft = Color(0xFF4A6E82),
        studioStatusProgress = Color(0xFF0F5E83),
        studioStatusReview = Color(0xFF9A5B00),
        studioStatusReady = Color(0xFF12734A),
        bentoVoiceBg = Color(0xFF98D5EE),
        bentoVoiceFg = Color(0xFF04202E),
        bentoNgobrolBg = Color(0xFFCBEAF8),
        bentoNgobrolFg = Color(0xFF04202E),
        bentoStudioBg = Color(0xFFE1F2FA),
        bentoStudioFg = Color(0xFF0A3C55),
        success = Color(0xFF12734A),
        successContainer = Color(0xFFD3F4E3),
        onSuccessContainer = Color(0xFF063B24),
        warning = Color(0xFF9A5B00),
        warningContainer = Color(0xFFFDE8C8),
        onWarningContainer = Color(0xFF3D2200),
        infoContainer = Color(0xFFD4EEFA),
        onInfoContainer = Color(0xFF04202E)
    ),
    darkExtended = NawakExtendedColors(
        isDark = true,
        isGlassSurface = true,
        chatUserBubble = Color(0xFF1786B4),
        onChatUserBubble = Color(0xFFFFFFFF),
        chatAssistantSurface = Color(0xFF0D2B3D),
        composerSurface = Color(0xFF0F3044),
        navigationContainer = Color(0xFF071B27),
        navigationSelected = Color(0xFF0F5E83),
        divider = Color(0x1F98D5EE),
        voiceOrbBase = Color(0xFF4FB3DA),
        voiceOrbHighlight = Color(0xFFE1F2FA),
        voiceOrbGlow = Color(0x6B4FB3DA),
        voiceOrbRibbon = Color(0xFF98D5EE),
        studioStatusDraft = Color(0xFF98D5EE),
        studioStatusProgress = Color(0xFF4FB3DA),
        studioStatusReview = Color(0xFFFCD34D),
        studioStatusReady = Color(0xFF6EE7B7),
        bentoVoiceBg = Color(0xFF1786B4),
        bentoVoiceFg = Color(0xFFFFFFFF),
        bentoNgobrolBg = Color(0xFF0F5E83),
        bentoNgobrolFg = Color(0xFFE1F2FA),
        bentoStudioBg = Color(0xFF0A3C55),
        bentoStudioFg = Color(0xFFCBEAF8),
        success = Color(0xFF6EE7B7),
        successContainer = Color(0xFF0E4F33),
        onSuccessContainer = Color(0xFFD1FAE5),
        warning = Color(0xFFFCD34D),
        warningContainer = Color(0xFF5C3B00),
        onWarningContainer = Color(0xFFFEF3C7),
        infoContainer = Color(0xFF0A3C55),
        onInfoContainer = Color(0xFFE1F2FA)
    )
)

private val SlateBundle = PaletteBundle(
    lightScheme = lightColorScheme(
        primary = Color(0xFF253745),
        onPrimary = Color(0xFFFFFFFF),
        primaryContainer = Color(0xFFD5DEE3),
        onPrimaryContainer = Color(0xFF06141B),
        secondary = Color(0xFF4A5C6A),
        onSecondary = Color(0xFFFFFFFF),
        secondaryContainer = Color(0xFFE3E7E9),
        onSecondaryContainer = Color(0xFF11212D),
        tertiary = Color(0xFF2F5B69),
        onTertiary = Color(0xFFFFFFFF),
        tertiaryContainer = Color(0xFFCFE3EA),
        onTertiaryContainer = Color(0xFF06141B),
        background = Color(0xFFF4F6F6),
        onBackground = Color(0xFF06141B),
        surface = Color(0xFFFAFBFC),
        onSurface = Color(0xFF06141B),
        surfaceVariant = Color(0xFFDEE3E5),
        onSurfaceVariant = Color(0xFF374855),
        surfaceContainerLowest = Color(0xFFFFFFFF),
        surfaceContainerLow = Color(0xFFECEFEF),
        surfaceContainer = Color(0xFFE3E7E8),
        surfaceContainerHigh = Color(0xFFD8DDE0),
        surfaceContainerHighest = Color(0xFFCCD0CF),
        outline = Color(0xFF697984),
        outlineVariant = Color(0xFFC2C9CC),
        error = Color(0xFFB3261E),
        onError = Color(0xFFFFFFFF),
        errorContainer = Color(0xFFF9DEDC),
        onErrorContainer = Color(0xFF410E0B),
        inverseSurface = Color(0xFF11212D),
        inverseOnSurface = Color(0xFFE8ECEC),
        inversePrimary = Color(0xFFB8C5CA)
    ),
    darkScheme = darkColorScheme(
        primary = Color(0xFFCCD0CF),
        onPrimary = Color(0xFF06141B),
        primaryContainer = Color(0xFF253745),
        onPrimaryContainer = Color(0xFFEBF0F0),
        secondary = Color(0xFF9BA8AB),
        onSecondary = Color(0xFF06141B),
        secondaryContainer = Color(0xFF182A37),
        onSecondaryContainer = Color(0xFFDAE0E2),
        tertiary = Color(0xFF8FC1CF),
        onTertiary = Color(0xFF06141B),
        tertiaryContainer = Color(0xFF1D3B46),
        onTertiaryContainer = Color(0xFFD3ECF3),
        background = Color(0xFF06141B),
        onBackground = Color(0xFFEAEFEF),
        surface = Color(0xFF0B1A23),
        onSurface = Color(0xFFEAEFEF),
        surfaceVariant = Color(0xFF1A2B38),
        onSurfaceVariant = Color(0xFFA4B2B5),
        surfaceContainerLowest = Color(0xFF040E13),
        surfaceContainerLow = Color(0xFF11212D),
        surfaceContainer = Color(0xFF172936),
        surfaceContainerHigh = Color(0xFF1E3240),
        surfaceContainerHighest = Color(0xFF253745),
        outline = Color(0xFF4A5C6A),
        outlineVariant = Color(0xFF253745),
        error = Color(0xFFF2B8B5),
        onError = Color(0xFF601410),
        errorContainer = Color(0xFF8C1D18),
        onErrorContainer = Color(0xFFF9DEDC),
        inverseSurface = Color(0xFFCCD0CF),
        inverseOnSurface = Color(0xFF06141B),
        inversePrimary = Color(0xFF253745)
    ),
    lightExtended = NawakExtendedColors(
        isDark = false,
        isGlassSurface = true,
        chatUserBubble = Color(0xFF253745),
        onChatUserBubble = Color(0xFFFFFFFF),
        chatAssistantSurface = Color(0xFFFFFFFF),
        composerSurface = Color(0xFFFFFFFF),
        navigationContainer = Color(0xFFECEFEF),
        navigationSelected = Color(0xFFD5DEE3),
        divider = Color(0x1F253745),
        voiceOrbBase = Color(0xFF4A5C6A),
        voiceOrbHighlight = Color(0xFFCCD0CF),
        voiceOrbGlow = Color(0x739BA8AB),
        voiceOrbRibbon = Color(0xFF9BA8AB),
        studioStatusDraft = Color(0xFF4A5C6A),
        studioStatusProgress = Color(0xFF253745),
        studioStatusReview = Color(0xFF9A5B00),
        studioStatusReady = Color(0xFF157347),
        bentoVoiceBg = Color(0xFFCCD0CF),
        bentoVoiceFg = Color(0xFF06141B),
        bentoNgobrolBg = Color(0xFFD8E0E4),
        bentoNgobrolFg = Color(0xFF11212D),
        bentoStudioBg = Color(0xFFE6EAEB),
        bentoStudioFg = Color(0xFF253745),
        success = Color(0xFF157347),
        successContainer = Color(0xFFD3F4E2),
        onSuccessContainer = Color(0xFF063B22),
        warning = Color(0xFF9A5B00),
        warningContainer = Color(0xFFFDE8C8),
        onWarningContainer = Color(0xFF3D2200),
        infoContainer = Color(0xFFD7E3EA),
        onInfoContainer = Color(0xFF06141B)
    ),
    darkExtended = NawakExtendedColors(
        isDark = true,
        isGlassSurface = true,
        chatUserBubble = Color(0xFF344B5C),
        onChatUserBubble = Color(0xFFF2F6F7),
        chatAssistantSurface = Color(0xFF11212D),
        composerSurface = Color(0xFF162937),
        navigationContainer = Color(0xFF0A1720),
        navigationSelected = Color(0xFF253745),
        divider = Color(0x249BA8AB),
        voiceOrbBase = Color(0xFF9BA8AB),
        voiceOrbHighlight = Color(0xFFCCD0CF),
        voiceOrbGlow = Color(0x619BA8AB),
        voiceOrbRibbon = Color(0xFF7B93A1),
        studioStatusDraft = Color(0xFF9BA8AB),
        studioStatusProgress = Color(0xFFCCD0CF),
        studioStatusReview = Color(0xFFFCD34D),
        studioStatusReady = Color(0xFF6EE7B7),
        bentoVoiceBg = Color(0xFF4A5C6A),
        bentoVoiceFg = Color(0xFFFFFFFF),
        bentoNgobrolBg = Color(0xFF253745),
        bentoNgobrolFg = Color(0xFFEAEFEF),
        bentoStudioBg = Color(0xFF11212D),
        bentoStudioFg = Color(0xFFCCD0CF),
        success = Color(0xFF6EE7B7),
        successContainer = Color(0xFF0E4F33),
        onSuccessContainer = Color(0xFFD1FAE5),
        warning = Color(0xFFFCD34D),
        warningContainer = Color(0xFF5C3B00),
        onWarningContainer = Color(0xFFFEF3C7),
        infoContainer = Color(0xFF182B38),
        onInfoContainer = Color(0xFFE2E9EB)
    )
)

private val TwilightBundle = PaletteBundle(
    lightScheme = lightColorScheme(
        primary = Color(0xFF253B74),
        onPrimary = Color(0xFFFFFFFF),
        primaryContainer = Color(0xFFD7E3F5),
        onPrimaryContainer = Color(0xFF0E1B48),
        secondary = Color(0xFF8A517D),
        onSecondary = Color(0xFFFFFFFF),
        secondaryContainer = Color(0xFFEEDAE8),
        onSecondaryContainer = Color(0xFF361530),
        tertiary = Color(0xFF27425D),
        onTertiary = Color(0xFFFFFFFF),
        tertiaryContainer = Color(0xFFD6E2EE),
        onTertiaryContainer = Color(0xFF0E1F2F),
        background = Color(0xFFF8F4F8),
        onBackground = Color(0xFF0E1B48),
        surface = Color(0xFFFCF9FC),
        onSurface = Color(0xFF0E1B48),
        surfaceVariant = Color(0xFFEADCE7),
        onSurfaceVariant = Color(0xFF2F4662),
        surfaceContainerLowest = Color(0xFFFFFFFF),
        surfaceContainerLow = Color(0xFFF4ECF3),
        surfaceContainer = Color(0xFFECE0EB),
        surfaceContainerHigh = Color(0xFFE2CAD8),
        surfaceContainerHighest = Color(0xFFD9BED0),
        outline = Color(0xFF7B6D84),
        outlineVariant = Color(0xFFD6C2D2),
        error = Color(0xFFB3261E),
        onError = Color(0xFFFFFFFF),
        errorContainer = Color(0xFFF9DEDC),
        onErrorContainer = Color(0xFF410E0B),
        inverseSurface = Color(0xFF0E1F2F),
        inverseOnSurface = Color(0xFFF3EAF2),
        inversePrimary = Color(0xFF87A7D0)
    ),
    darkScheme = darkColorScheme(
        primary = Color(0xFF87A7D0),
        onPrimary = Color(0xFF0E1B48),
        primaryContainer = Color(0xFF1B2D5F),
        onPrimaryContainer = Color(0xFFE8EFFB),
        secondary = Color(0xFFC18DB4),
        onSecondary = Color(0xFF270D21),
        secondaryContainer = Color(0xFF492843),
        onSecondaryContainer = Color(0xFFF5DFEF),
        tertiary = Color(0xFFE2CAD8),
        onTertiary = Color(0xFF261221),
        tertiaryContainer = Color(0xFF27425D),
        onTertiaryContainer = Color(0xFFE8F0F8),
        background = Color(0xFF091326),
        onBackground = Color(0xFFF2E9F0),
        surface = Color(0xFF0E1B33),
        onSurface = Color(0xFFF2E9F0),
        surfaceVariant = Color(0xFF1B2B47),
        onSurfaceVariant = Color(0xFFC6BCD1),
        surfaceContainerLowest = Color(0xFF060D1B),
        surfaceContainerLow = Color(0xFF0E1F2F),
        surfaceContainer = Color(0xFF15273E),
        surfaceContainerHigh = Color(0xFF1E3350),
        surfaceContainerHighest = Color(0xFF27425D),
        outline = Color(0xFF5B6D8D),
        outlineVariant = Color(0xFF263858),
        error = Color(0xFFF2B8B5),
        onError = Color(0xFF601410),
        errorContainer = Color(0xFF8C1D18),
        onErrorContainer = Color(0xFFF9DEDC),
        inverseSurface = Color(0xFFE2CAD8),
        inverseOnSurface = Color(0xFF0E1B48),
        inversePrimary = Color(0xFF253B74)
    ),
    lightExtended = NawakExtendedColors(
        isDark = false,
        isGlassSurface = true,
        chatUserBubble = Color(0xFF253B74),
        onChatUserBubble = Color(0xFFFFFFFF),
        chatAssistantSurface = Color(0xFFFFFFFF),
        composerSurface = Color(0xFFFFFFFF),
        navigationContainer = Color(0xFFF4ECF3),
        navigationSelected = Color(0xFFE2CAD8),
        divider = Color(0x1C0E1B48),
        voiceOrbBase = Color(0xFF87A7D0),
        voiceOrbHighlight = Color(0xFFE2CAD8),
        voiceOrbGlow = Color(0x75C18DB4),
        voiceOrbRibbon = Color(0xFFC18DB4),
        studioStatusDraft = Color(0xFF5C6F8C),
        studioStatusProgress = Color(0xFF253B74),
        studioStatusReview = Color(0xFF8A517D),
        studioStatusReady = Color(0xFF157347),
        bentoVoiceBg = Color(0xFF87A7D0),
        bentoVoiceFg = Color(0xFF0E1B48),
        bentoNgobrolBg = Color(0xFFE2CAD8),
        bentoNgobrolFg = Color(0xFF291224),
        bentoStudioBg = Color(0xFFD8E3F2),
        bentoStudioFg = Color(0xFF0E1F2F),
        success = Color(0xFF157347),
        successContainer = Color(0xFFD3F4E2),
        onSuccessContainer = Color(0xFF063B22),
        warning = Color(0xFF9A5B00),
        warningContainer = Color(0xFFFDE8C8),
        onWarningContainer = Color(0xFF3D2200),
        infoContainer = Color(0xFFD9E6F3),
        onInfoContainer = Color(0xFF0E1F2F)
    ),
    darkExtended = NawakExtendedColors(
        isDark = true,
        isGlassSurface = true,
        chatUserBubble = Color(0xFF37558C),
        onChatUserBubble = Color(0xFFF6F8FD),
        chatAssistantSurface = Color(0xFF13243C),
        composerSurface = Color(0xFF172C47),
        navigationContainer = Color(0xFF0C172B),
        navigationSelected = Color(0xFF27425D),
        divider = Color(0x2487A7D0),
        voiceOrbBase = Color(0xFF87A7D0),
        voiceOrbHighlight = Color(0xFFE2CAD8),
        voiceOrbGlow = Color(0x6BC18DB4),
        voiceOrbRibbon = Color(0xFFC18DB4),
        studioStatusDraft = Color(0xFF9EB3CF),
        studioStatusProgress = Color(0xFF87A7D0),
        studioStatusReview = Color(0xFFC18DB4),
        studioStatusReady = Color(0xFF6EE7B7),
        bentoVoiceBg = Color(0xFF87A7D0),
        bentoVoiceFg = Color(0xFF0E1B48),
        bentoNgobrolBg = Color(0xFF4E2D48),
        bentoNgobrolFg = Color(0xFFF5DFEF),
        bentoStudioBg = Color(0xFF27425D),
        bentoStudioFg = Color(0xFFE6EEF8),
        success = Color(0xFF6EE7B7),
        successContainer = Color(0xFF0E4F33),
        onSuccessContainer = Color(0xFFD1FAE5),
        warning = Color(0xFFFCD34D),
        warningContainer = Color(0xFF5C3B00),
        onWarningContainer = Color(0xFFFEF3C7),
        infoContainer = Color(0xFF1D3354),
        onInfoContainer = Color(0xFFE3ECF8)
    )
)

private val ElanBundle = PaletteBundle(
    lightScheme = lightColorScheme(
        primary = Color(0xFF6A2931),
        onPrimary = Color(0xFFFFFFFF),
        primaryContainer = Color(0xFFF1DBD8),
        onPrimaryContainer = Color(0xFF531B24),
        secondary = Color(0xFF7B644B),
        onSecondary = Color(0xFFFFFFFF),
        secondaryContainer = Color(0xFFE7D8C3),
        onSecondaryContainer = Color(0xFF3B2B1C),
        tertiary = Color(0xFF531B24),
        onTertiary = Color(0xFFF3ECE2),
        tertiaryContainer = Color(0xFFEFE3D2),
        onTertiaryContainer = Color(0xFF42151D),
        background = Color(0xFFF7F1E9),
        onBackground = Color(0xFF341016),
        surface = Color(0xFFFCF8F3),
        onSurface = Color(0xFF341016),
        surfaceVariant = Color(0xFFEADFD1),
        onSurfaceVariant = Color(0xFF614344),
        surfaceContainerLowest = Color(0xFFFFFFFF),
        surfaceContainerLow = Color(0xFFF3ECE2),
        surfaceContainer = Color(0xFFECE1D3),
        surfaceContainerHigh = Color(0xFFE7D8C3),
        surfaceContainerHighest = Color(0xFFDCD0BD),
        outline = Color(0xFF8D7A6C),
        outlineVariant = Color(0xFFD6C6B3),
        error = Color(0xFFB3261E),
        onError = Color(0xFFFFFFFF),
        errorContainer = Color(0xFFF9DEDC),
        onErrorContainer = Color(0xFF410E0B),
        inverseSurface = Color(0xFF531B24),
        inverseOnSurface = Color(0xFFF3ECE2),
        inversePrimary = Color(0xFFE7D8C3)
    ),
    darkScheme = darkColorScheme(
        primary = Color(0xFFE7D8C3),
        onPrimary = Color(0xFF3A1118),
        primaryContainer = Color(0xFF6A2931),
        onPrimaryContainer = Color(0xFFF7EFE6),
        secondary = Color(0xFFC6B7A2),
        onSecondary = Color(0xFF2A1B12),
        secondaryContainer = Color(0xFF4E2027),
        onSecondaryContainer = Color(0xFFEFE4D6),
        tertiary = Color(0xFFE59CA3),
        onTertiary = Color(0xFF3C1016),
        tertiaryContainer = Color(0xFF531B24),
        onTertiaryContainer = Color(0xFFF3ECE2),
        background = Color(0xFF1B090D),
        onBackground = Color(0xFFF3ECE2),
        surface = Color(0xFF260E13),
        onSurface = Color(0xFFF3ECE2),
        surfaceVariant = Color(0xFF421A21),
        onSurfaceVariant = Color(0xFFD8C9BA),
        surfaceContainerLowest = Color(0xFF130508),
        surfaceContainerLow = Color(0xFF311218),
        surfaceContainer = Color(0xFF3D161E),
        surfaceContainerHigh = Color(0xFF531B24),
        surfaceContainerHighest = Color(0xFF6A2931),
        outline = Color(0xFF7E575A),
        outlineVariant = Color(0xFF4E2229),
        error = Color(0xFFF2B8B5),
        onError = Color(0xFF601410),
        errorContainer = Color(0xFF8C1D18),
        onErrorContainer = Color(0xFFF9DEDC),
        inverseSurface = Color(0xFFF3ECE2),
        inverseOnSurface = Color(0xFF341016),
        inversePrimary = Color(0xFF6A2931)
    ),
    lightExtended = NawakExtendedColors(
        isDark = false,
        isGlassSurface = true,
        chatUserBubble = Color(0xFF6A2931),
        onChatUserBubble = Color(0xFFFDF9F4),
        chatAssistantSurface = Color(0xFFFFFFFF),
        composerSurface = Color(0xFFFFFFFF),
        navigationContainer = Color(0xFFF3ECE2),
        navigationSelected = Color(0xFFE7D8C3),
        divider = Color(0x1F531B24),
        voiceOrbBase = Color(0xFF8E3843),
        voiceOrbHighlight = Color(0xFFE7D8C3),
        voiceOrbGlow = Color(0x75C6B7A2),
        voiceOrbRibbon = Color(0xFFC6B7A2),
        studioStatusDraft = Color(0xFF7B644B),
        studioStatusProgress = Color(0xFF6A2931),
        studioStatusReview = Color(0xFF965700),
        studioStatusReady = Color(0xFF1D6B48),
        bentoVoiceBg = Color(0xFFE7D8C3),
        bentoVoiceFg = Color(0xFF3B141B),
        bentoNgobrolBg = Color(0xFFF1DBD8),
        bentoNgobrolFg = Color(0xFF531B24),
        bentoStudioBg = Color(0xFFEFE5D6),
        bentoStudioFg = Color(0xFF4B3927),
        success = Color(0xFF1D6B48),
        successContainer = Color(0xFFD6EFE2),
        onSuccessContainer = Color(0xFF093822),
        warning = Color(0xFF965700),
        warningContainer = Color(0xFFFAE5C4),
        onWarningContainer = Color(0xFF3C2000),
        infoContainer = Color(0xFFEFE3D2),
        onInfoContainer = Color(0xFF531B24)
    ),
    darkExtended = NawakExtendedColors(
        isDark = true,
        isGlassSurface = true,
        chatUserBubble = Color(0xFF7C323B),
        onChatUserBubble = Color(0xFFFAF4ED),
        chatAssistantSurface = Color(0xFF311218),
        composerSurface = Color(0xFF3B161D),
        navigationContainer = Color(0xFF220B10),
        navigationSelected = Color(0xFF531B24),
        divider = Color(0x24E7D8C3),
        voiceOrbBase = Color(0xFFC6B7A2),
        voiceOrbHighlight = Color(0xFFF3ECE2),
        voiceOrbGlow = Color(0x5CE7D8C3),
        voiceOrbRibbon = Color(0xFFAD5761),
        studioStatusDraft = Color(0xFFC6B7A2),
        studioStatusProgress = Color(0xFFE7D8C3),
        studioStatusReview = Color(0xFFFCD34D),
        studioStatusReady = Color(0xFF6EE7B7),
        bentoVoiceBg = Color(0xFFC6B7A2),
        bentoVoiceFg = Color(0xFF281014),
        bentoNgobrolBg = Color(0xFF6A2931),
        bentoNgobrolFg = Color(0xFFF7EFE6),
        bentoStudioBg = Color(0xFF4B1921),
        bentoStudioFg = Color(0xFFEFE3D4),
        success = Color(0xFF6EE7B7),
        successContainer = Color(0xFF0E4F33),
        onSuccessContainer = Color(0xFFD1FAE5),
        warning = Color(0xFFFCD34D),
        warningContainer = Color(0xFF5C3B00),
        onWarningContainer = Color(0xFFFEF3C7),
        infoContainer = Color(0xFF531B24),
        onInfoContainer = Color(0xFFF3ECE2)
    )
)

private val FaeOpalBundle = PaletteBundle(
    lightScheme = lightColorScheme(
        primary = Color(0xFF6850AD),
        onPrimary = Color(0xFFFFFFFF),
        primaryContainer = Color(0xFFE7DFFC),
        onPrimaryContainer = Color(0xFF2D1036),
        secondary = Color(0xFFB54B2A),
        onSecondary = Color(0xFFFFFFFF),
        secondaryContainer = Color(0xFFFCE1D8),
        onSecondaryContainer = Color(0xFF4A1809),
        tertiary = Color(0xFF6B0733),
        onTertiary = Color(0xFFFFFFFF),
        tertiaryContainer = Color(0xFFF7D8E4),
        onTertiaryContainer = Color(0xFF460420),
        background = Color(0xFFF8F4FA),
        onBackground = Color(0xFF2D1036),
        surface = Color(0xFFFCF9FE),
        onSurface = Color(0xFF2D1036),
        surfaceVariant = Color(0xFFE8DDF1),
        onSurfaceVariant = Color(0xFF4E3562),
        surfaceContainerLowest = Color(0xFFFFFFFF),
        surfaceContainerLow = Color(0xFFF2ECF7),
        surfaceContainer = Color(0xFFEAE1F1),
        surfaceContainerHigh = Color(0xFFE0D4EB),
        surfaceContainerHighest = Color(0xFFD5C6E3),
        outline = Color(0xFF7A658D),
        outlineVariant = Color(0xFFD2C2DF),
        error = Color(0xFFB3261E),
        onError = Color(0xFFFFFFFF),
        errorContainer = Color(0xFFF9DEDC),
        onErrorContainer = Color(0xFF410E0B),
        inverseSurface = Color(0xFF2D1036),
        inverseOnSurface = Color(0xFFF4ECF9),
        inversePrimary = Color(0xFFC6B7FA)
    ),
    darkScheme = darkColorScheme(
        primary = Color(0xFFB7A4F5),
        onPrimary = Color(0xFF230D4B),
        primaryContainer = Color(0xFF4E3B8A),
        onPrimaryContainer = Color(0xFFEDE7FF),
        secondary = Color(0xFFE58B6D),
        onSecondary = Color(0xFF391106),
        secondaryContainer = Color(0xFF692919),
        onSecondaryContainer = Color(0xFFFDE2D9),
        tertiary = Color(0xFFEA8EB3),
        onTertiary = Color(0xFF460321),
        tertiaryContainer = Color(0xFF6B0733),
        onTertiaryContainer = Color(0xFFFADEE9),
        background = Color(0xFF140619),
        onBackground = Color(0xFFF3EAF7),
        surface = Color(0xFF1D0A24),
        onSurface = Color(0xFFF3EAF7),
        surfaceVariant = Color(0xFF34163E),
        onSurfaceVariant = Color(0xFFD1BEDC),
        surfaceContainerLowest = Color(0xFF0E0412),
        surfaceContainerLow = Color(0xFF260D2E),
        surfaceContainer = Color(0xFF2D1036),
        surfaceContainerHigh = Color(0xFF3A1745),
        surfaceContainerHighest = Color(0xFF471E54),
        outline = Color(0xFF6C4F7B),
        outlineVariant = Color(0xFF42234E),
        error = Color(0xFFF2B8B5),
        onError = Color(0xFF601410),
        errorContainer = Color(0xFF8C1D18),
        onErrorContainer = Color(0xFFF9DEDC),
        inverseSurface = Color(0xFFEFE6F5),
        inverseOnSurface = Color(0xFF2D1036),
        inversePrimary = Color(0xFF6850AD)
    ),
    lightExtended = NawakExtendedColors(
        isDark = false,
        isGlassSurface = true,
        chatUserBubble = Color(0xFF6850AD),
        onChatUserBubble = Color(0xFFFFFFFF),
        chatAssistantSurface = Color(0xFFFFFFFF),
        composerSurface = Color(0xFFFFFFFF),
        navigationContainer = Color(0xFFF2ECF7),
        navigationSelected = Color(0xFFE7DFFC),
        divider = Color(0x1F2D1036),
        voiceOrbBase = Color(0xFF6850AD),
        voiceOrbHighlight = Color(0xFFD97352),
        voiceOrbGlow = Color(0x6BD97352),
        voiceOrbRibbon = Color(0xFF9B487B),
        studioStatusDraft = Color(0xFF6D5885),
        studioStatusProgress = Color(0xFF6850AD),
        studioStatusReview = Color(0xFFB54B2A),
        studioStatusReady = Color(0xFF157347),
        bentoVoiceBg = Color(0xFFF4C1AE),
        bentoVoiceFg = Color(0xFF3B1308),
        bentoNgobrolBg = Color(0xFFE7DFFC),
        bentoNgobrolFg = Color(0xFF2D1036),
        bentoStudioBg = Color(0xFFF7D8E4),
        bentoStudioFg = Color(0xFF4B0524),
        success = Color(0xFF157347),
        successContainer = Color(0xFFD3F4E2),
        onSuccessContainer = Color(0xFF063B22),
        warning = Color(0xFFA65200),
        warningContainer = Color(0xFFFDE8C8),
        onWarningContainer = Color(0xFF3D2200),
        infoContainer = Color(0xFFE7DFFC),
        onInfoContainer = Color(0xFF2D1036)
    ),
    darkExtended = NawakExtendedColors(
        isDark = true,
        isGlassSurface = true,
        chatUserBubble = Color(0xFF6850AD),
        onChatUserBubble = Color(0xFFFFFFFF),
        chatAssistantSurface = Color(0xFF260E2E),
        composerSurface = Color(0xFF2D1036),
        navigationContainer = Color(0xFF18081E),
        navigationSelected = Color(0xFF4E3B8A),
        divider = Color(0x24B7A4F5),
        voiceOrbBase = Color(0xFFD97352),
        voiceOrbHighlight = Color(0xFFB7A4F5),
        voiceOrbGlow = Color(0x706850AD),
        voiceOrbRibbon = Color(0xFF8D2856),
        studioStatusDraft = Color(0xFFD1BEDC),
        studioStatusProgress = Color(0xFFB7A4F5),
        studioStatusReview = Color(0xFFE58B6D),
        studioStatusReady = Color(0xFF6EE7B7),
        bentoVoiceBg = Color(0xFFD97352),
        bentoVoiceFg = Color(0xFF280B04),
        bentoNgobrolBg = Color(0xFF6850AD),
        bentoNgobrolFg = Color(0xFFFFFFFF),
        bentoStudioBg = Color(0xFF6B0733),
        bentoStudioFg = Color(0xFFFADEE9),
        success = Color(0xFF6EE7B7),
        successContainer = Color(0xFF0E4F33),
        onSuccessContainer = Color(0xFFD1FAE5),
        warning = Color(0xFFFCD34D),
        warningContainer = Color(0xFF5C3B00),
        onWarningContainer = Color(0xFFFEF3C7),
        infoContainer = Color(0xFF4E3B8A),
        onInfoContainer = Color(0xFFEDE7FF)
    )
)

fun parseHexColor(hex: String, fallback: Color = Color(0xFF2563EB)): Color {
    val clean = hex.trim().removePrefix("#")
    val normalized = when (clean.length) {
        3 -> clean.map { "$it$it" }.joinToString("")
        6 -> clean
        else -> return fallback
    }
    return try {
        Color(0xFF000000 or normalized.toLong(16))
    } catch (_: Exception) {
        fallback
    }
}

private fun extractHsl(color: Color): Triple<Float, Float, Float> {
    val r = color.red
    val g = color.green
    val b = color.blue
    val max = maxOf(r, g, b)
    val min = minOf(r, g, b)
    val l = (max + min) / 2f
    val d = max - min
    if (d == 0f) return Triple(215f, 70f, l * 100f)
    val s = if (l > 0.5f) d / (2f - max - min) else d / (max + min)
    val h = when (max) {
        r -> ((g - b) / d + (if (g < b) 6f else 0f))
        g -> ((b - r) / d + 2f)
        else -> ((r - g) / d + 4f)
    } * 60f
    return Triple(((h % 360f) + 360f) % 360f, s * 100f, l * 100f)
}

private fun hslColor(h: Float, sPct: Float, lPct: Float): Color {
    val hue = ((h % 360f) + 360f) % 360f
    val s = (sPct.coerceIn(0f, 100f)) / 100f
    val l = (lPct.coerceIn(0f, 100f)) / 100f
    val c = (1f - abs(2f * l - 1f)) * s
    val x = c * (1f - abs((hue / 60f) % 2f - 1f))
    val m = l - c / 2f
    val (r1, g1, b1) = when {
        hue < 60f -> Triple(c, x, 0f)
        hue < 120f -> Triple(x, c, 0f)
        hue < 180f -> Triple(0f, c, x)
        hue < 240f -> Triple(0f, x, c)
        hue < 300f -> Triple(x, 0f, c)
        else -> Triple(c, 0f, x)
    }
    return Color(r1 + m, g1 + m, b1 + m, 1f)
}

private fun generateMaterialYouTokens(
    seedColor: Color,
    darkTheme: Boolean,
    isGlassSurface: Boolean
): Pair<ColorScheme, NawakExtendedColors> {
    val (h, s, _) = extractHsl(seedColor)
    val chroma = s.coerceIn(42f, 82f)
    val secHue = (h + 24f) % 360f
    val terHue = (h + 58f) % 360f

    if (!darkTheme) {
        val primary = hslColor(h, chroma, 42f)
        val primaryContainer = hslColor(h, minOf(chroma, 75f), 90f)
        val onPrimaryContainer = hslColor(h, 45f, 16f)
        val secondary = hslColor(secHue, maxOf(22f, chroma * 0.48f), 40f)
        val secondaryContainer = hslColor(secHue, maxOf(24f, chroma * 0.45f), 91f)
        val onSecondaryContainer = hslColor(secHue, 40f, 16f)
        val tertiary = hslColor(terHue, maxOf(30f, chroma * 0.65f), 42f)
        val tertiaryContainer = hslColor(terHue, maxOf(28f, chroma * 0.60f), 91f)
        val onTertiaryContainer = hslColor(terHue, 40f, 16f)
        val bg = hslColor(h, 24f, 97f)
        val onBg = hslColor(h, 28f, 11f)

        val scheme = lightColorScheme(
            primary = primary,
            onPrimary = Color.White,
            primaryContainer = primaryContainer,
            onPrimaryContainer = onPrimaryContainer,
            secondary = secondary,
            onSecondary = Color.White,
            secondaryContainer = secondaryContainer,
            onSecondaryContainer = onSecondaryContainer,
            tertiary = tertiary,
            onTertiary = Color.White,
            tertiaryContainer = tertiaryContainer,
            onTertiaryContainer = onTertiaryContainer,
            background = bg,
            onBackground = onBg,
            surface = hslColor(h, 22f, 99f),
            onSurface = onBg,
            surfaceVariant = hslColor(h, 18f, 91f),
            onSurfaceVariant = hslColor(h, 18f, 32f),
            surfaceContainerLowest = Color.White,
            surfaceContainerLow = hslColor(h, 22f, 95f),
            surfaceContainer = hslColor(h, 22f, 93f),
            surfaceContainerHigh = hslColor(h, 22f, 90f),
            surfaceContainerHighest = hslColor(h, 22f, 86f),
            outline = hslColor(h, 16f, 48f),
            outlineVariant = hslColor(h, 20f, 81f),
            error = Color(0xFFB3261E),
            onError = Color.White,
            errorContainer = Color(0xFFF9DEDC),
            onErrorContainer = Color(0xFF410E0B),
            inverseSurface = hslColor(h, 24f, 16f),
            inverseOnSurface = hslColor(h, 22f, 95f),
            inversePrimary = hslColor(h, chroma, 78f)
        )
        val ext = NawakExtendedColors(
            isDark = false,
            isGlassSurface = isGlassSurface,
            chatUserBubble = primary,
            onChatUserBubble = Color.White,
            chatAssistantSurface = Color.White,
            composerSurface = Color.White,
            navigationContainer = hslColor(h, 22f, 95f),
            navigationSelected = primaryContainer,
            divider = primary.copy(alpha = 0.12f),
            voiceOrbBase = hslColor(h, chroma, 52f),
            voiceOrbHighlight = hslColor(h, chroma, 80f),
            voiceOrbGlow = hslColor(h, chroma, 56f).copy(alpha = 0.44f),
            voiceOrbRibbon = tertiary,
            studioStatusDraft = secondary,
            studioStatusProgress = primary,
            studioStatusReview = Color(0xFF9A5B00),
            studioStatusReady = Color(0xFF12734A),
            bentoVoiceBg = hslColor(h, minOf(80f, chroma + 6f), 82f),
            bentoVoiceFg = hslColor(h, 48f, 14f),
            bentoNgobrolBg = primaryContainer,
            bentoNgobrolFg = onPrimaryContainer,
            bentoStudioBg = tertiaryContainer,
            bentoStudioFg = hslColor(terHue, 42f, 16f),
            success = Color(0xFF12734A),
            successContainer = Color(0xFFD3F4E3),
            onSuccessContainer = Color(0xFF063B24),
            warning = Color(0xFF9A5B00),
            warningContainer = Color(0xFFFDE8C8),
            onWarningContainer = Color(0xFF3D2200),
            infoContainer = primaryContainer,
            onInfoContainer = onPrimaryContainer
        )
        return scheme to ext
    } else {
        val primary = hslColor(h, minOf(82f, chroma + 8f), 78f)
        val primaryContainer = hslColor(h, minOf(72f, chroma), 30f)
        val onPrimaryContainer = hslColor(h, 55f, 92f)
        val secondary = hslColor(secHue, maxOf(24f, chroma * 0.42f), 78f)
        val secondaryContainer = hslColor(secHue, maxOf(24f, chroma * 0.40f), 28f)
        val onSecondaryContainer = hslColor(secHue, 35f, 90f)
        val tertiary = hslColor(terHue, maxOf(30f, chroma * 0.60f), 79f)
        val tertiaryContainer = hslColor(terHue, maxOf(28f, chroma * 0.55f), 30f)
        val onTertiaryContainer = hslColor(terHue, 45f, 92f)
        val bg = hslColor(h, 26f, 7f)
        val onBg = hslColor(h, 24f, 94f)

        val scheme = darkColorScheme(
            primary = primary,
            onPrimary = hslColor(h, 48f, 16f),
            primaryContainer = primaryContainer,
            onPrimaryContainer = onPrimaryContainer,
            secondary = secondary,
            onSecondary = hslColor(secHue, 32f, 18f),
            secondaryContainer = secondaryContainer,
            onSecondaryContainer = onSecondaryContainer,
            tertiary = tertiary,
            onTertiary = hslColor(terHue, 38f, 18f),
            tertiaryContainer = tertiaryContainer,
            onTertiaryContainer = onTertiaryContainer,
            background = bg,
            onBackground = onBg,
            surface = hslColor(h, 24f, 10f),
            onSurface = onBg,
            surfaceVariant = hslColor(h, 22f, 18f),
            onSurfaceVariant = hslColor(h, 18f, 76f),
            surfaceContainerLowest = hslColor(h, 28f, 5f),
            surfaceContainerLow = hslColor(h, 24f, 12f),
            surfaceContainer = hslColor(h, 22f, 15f),
            surfaceContainerHigh = hslColor(h, 22f, 19f),
            surfaceContainerHighest = hslColor(h, 22f, 23f),
            outline = hslColor(h, 18f, 44f),
            outlineVariant = hslColor(h, 20f, 24f),
            error = Color(0xFFF2B8B5),
            onError = Color(0xFF601410),
            errorContainer = Color(0xFF8C1D18),
            onErrorContainer = Color(0xFFF9DEDC),
            inverseSurface = onBg,
            inverseOnSurface = hslColor(h, 28f, 11f),
            inversePrimary = hslColor(h, chroma, 42f)
        )
        val ext = NawakExtendedColors(
            isDark = true,
            isGlassSurface = isGlassSurface,
            chatUserBubble = hslColor(h, chroma, 42f),
            onChatUserBubble = Color.White,
            chatAssistantSurface = hslColor(h, 24f, 13f),
            composerSurface = hslColor(h, 24f, 16f),
            navigationContainer = hslColor(h, 26f, 9f),
            navigationSelected = hslColor(h, minOf(60f, chroma), 24f),
            divider = primary.copy(alpha = 0.14f),
            voiceOrbBase = hslColor(h, chroma, 62f),
            voiceOrbHighlight = hslColor(h, chroma, 88f),
            voiceOrbGlow = primary.copy(alpha = 0.42f),
            voiceOrbRibbon = tertiary,
            studioStatusDraft = secondary,
            studioStatusProgress = primary,
            studioStatusReview = Color(0xFFFCD34D),
            studioStatusReady = Color(0xFF6EE7B7),
            bentoVoiceBg = hslColor(h, chroma, 44f),
            bentoVoiceFg = Color.White,
            bentoNgobrolBg = primaryContainer,
            bentoNgobrolFg = onPrimaryContainer,
            bentoStudioBg = tertiaryContainer,
            bentoStudioFg = onTertiaryContainer,
            success = Color(0xFF6EE7B7),
            successContainer = Color(0xFF0E4F33),
            onSuccessContainer = Color(0xFFD1FAE5),
            warning = Color(0xFFFCD34D),
            warningContainer = Color(0xFF5C3B00),
            onWarningContainer = Color(0xFFFEF3C7),
            infoContainer = primaryContainer,
            onInfoContainer = onPrimaryContainer
        )
        return scheme to ext
    }
}

private fun bundleFor(palette: NawakPalette): PaletteBundle = when (palette) {
    NawakPalette.SKY -> SkyBundle
    NawakPalette.SLATE -> SlateBundle
    NawakPalette.TWILIGHT -> TwilightBundle
    NawakPalette.ELAN -> ElanBundle
    NawakPalette.FAE_OPAL -> FaeOpalBundle
    NawakPalette.MATERIAL_YOU -> SkyBundle
}

fun resolvePreviewColorScheme(
    palette: NawakPalette,
    darkTheme: Boolean,
    dynamicSeedHex: String,
    context: android.content.Context
): ColorScheme {
    val bundle = bundleFor(palette)
    val usingMaterialYou = palette == NawakPalette.MATERIAL_YOU
    return when {
        usingMaterialYou && dynamicSeedHex.equals("SYSTEM", ignoreCase = true) && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S -> {
            if (darkTheme) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
        }
        usingMaterialYou -> {
            val seed = parseHexColor(dynamicSeedHex, Color(0xFF2563EB))
            generateMaterialYouTokens(seed, darkTheme, true).first
        }
        else -> if (darkTheme) bundle.darkScheme else bundle.lightScheme
    }
}

val LocalNawakColors = staticCompositionLocalOf { SkyBundle.lightExtended }

@Composable
fun NawakTheme(
    themeMode: NawakThemeMode = NawakThemeMode.SYSTEM,
    palette: NawakPalette = NawakPalette.MATERIAL_YOU,
    dynamicColor: Boolean = true,
    dynamicSeedHex: String = "#2563EB",
    surfaceStyle: NawakSurfaceStyle = NawakSurfaceStyle.GLASS,
    content: @Composable () -> Unit
) {
    val systemDark = isSystemInDarkTheme()
    val darkTheme = when (themeMode) {
        NawakThemeMode.SYSTEM -> systemDark
        NawakThemeMode.LIGHT -> false
        NawakThemeMode.DARK -> true
    }

    val context = LocalContext.current
    val isGlass = surfaceStyle == NawakSurfaceStyle.GLASS
    val bundle = bundleFor(palette)
    val usingMaterialYou = dynamicColor || palette == NawakPalette.MATERIAL_YOU
    val useSystemWallpaper =
        usingMaterialYou && dynamicSeedHex.equals("SYSTEM", ignoreCase = true) && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S

    val (colorScheme, extendedColors) = when {
        useSystemWallpaper -> {
            val sysScheme = if (darkTheme) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
            val (_, extTemplate) = generateMaterialYouTokens(sysScheme.primary, darkTheme, isGlass)
            sysScheme to extTemplate
        }
        usingMaterialYou -> {
            val seed = parseHexColor(dynamicSeedHex, Color(0xFF2563EB))
            generateMaterialYouTokens(seed, darkTheme, isGlass)
        }
        else -> {
            val scheme = if (darkTheme) bundle.darkScheme else bundle.lightScheme
            val baseExt = if (darkTheme) bundle.darkExtended else bundle.lightExtended
            scheme to baseExt.copy(isGlassSurface = isGlass)
        }
    }

    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as? Activity)?.window
            if (window != null) {
                WindowCompat.getInsetsController(window, view).apply {
                    isAppearanceLightStatusBars = !darkTheme
                    isAppearanceLightNavigationBars = !darkTheme
                }
            }
        }
    }

    CompositionLocalProvider(LocalNawakColors provides extendedColors) {
        MaterialExpressiveTheme(
            colorScheme = colorScheme,
            typography = NawakTypography,
            content = content
        )
    }
}
