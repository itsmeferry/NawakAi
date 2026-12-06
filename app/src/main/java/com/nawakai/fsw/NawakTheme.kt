package com.nawakai.fsw

import android.app.Activity
import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.dynamicDarkColorScheme
import androidx.compose.material3.dynamicLightColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import androidx.core.view.WindowCompat

enum class NawakThemeMode(val label: String) {
    LIGHT("Terang"),
    DARK("Gelap"),
    SYSTEM("Otomatis")
}

enum class NawakLauncherPalette(
    val label: String,
    val shortLabel: String,
    val swatch: Color,
    val swatchAccent: Color,
    val primaryLight: Color,
    val primaryDark: Color,
    val onPrimaryDark: Color,
    val containerLight: Color,
    val onContainerLight: Color,
    val containerDark: Color,
    val onContainerDark: Color,
    val secondaryLight: Color,
    val secondaryDark: Color,
    val bgLight: Color,
    val surfaceLowLight: Color,
    val surfaceContainerLight: Color,
    val surfaceHighLight: Color,
    val borderLight: Color,
    val bgDark: Color,
    val surfaceDark: Color,
    val surfaceLowDark: Color,
    val surfaceContainerDark: Color,
    val surfaceHighDark: Color,
    val borderDark: Color,
    val bento1Dark: Color,
    val bento1FgDark: Color,
    val bento2Dark: Color,
    val bento2FgDark: Color,
    val bento3Dark: Color,
    val bento3FgDark: Color,
    val bento1Light: Color,
    val bento1FgLight: Color,
    val bento2Light: Color,
    val bento2FgLight: Color,
    val bento3Light: Color,
    val bento3FgLight: Color,
    val orb1: Color,
    val orb2: Color,
    val orb3: Color
) {
    // Image 1: #B78DF2 (Bright Lavender), #231540 (Dark Purple), #311F73 (Persian Indigo), #644BBF (Plump Purple), #0D0D0D (Smoky Black)
    NEBULA_LAVENDER(
        label = "Nebula Lavender",
        shortLabel = "Nebula",
        swatch = Color(0xFFB78DF2),
        swatchAccent = Color(0xFF644BBF),
        primaryLight = Color(0xFF644BBF),
        primaryDark = Color(0xFFB78DF2),
        onPrimaryDark = Color(0xFF140826),
        containerLight = Color(0xFFEAE1FF),
        onContainerLight = Color(0xFF231540),
        containerDark = Color(0xFF311F73),
        onContainerDark = Color(0xFFEFE7FF),
        secondaryLight = Color(0xFF311F73),
        secondaryDark = Color(0xFF644BBF),
        bgLight = Color(0xFFFAF8FF),
        surfaceLowLight = Color(0xFFF4EEFE),
        surfaceContainerLight = Color(0xFFEBE2FC),
        surfaceHighLight = Color(0xFFE0D2FA),
        borderLight = Color(0xFFD8C9F2),
        bgDark = Color(0xFF0D0D0D),
        surfaceDark = Color(0xFF171226),
        surfaceLowDark = Color(0xFF1A1230),
        surfaceContainerDark = Color(0xFF231540),
        surfaceHighDark = Color(0xFF311F73),
        borderDark = Color(0xFF392863),
        bento1Dark = Color(0xFFB78DF2),
        bento1FgDark = Color(0xFF0D0D0D),
        bento2Dark = Color(0xFF644BBF),
        bento2FgDark = Color(0xFFFFFFFF),
        bento3Dark = Color(0xFF231540),
        bento3FgDark = Color(0xFFF5F2FA),
        bento1Light = Color(0xFFB78DF2),
        bento1FgLight = Color(0xFF140826),
        bento2Light = Color(0xFFEAE1FF),
        bento2FgLight = Color(0xFF231540),
        bento3Light = Color(0xFFF5E8D0),
        bento3FgLight = Color(0xFF3A2506),
        orb1 = Color(0xFFB78DF2),
        orb2 = Color(0xFF644BBF),
        orb3 = Color(0xFFF472B6)
    ),

    // Image 2: #D9A407 (Mustard Yellow), #BF800A (Dark Goldenrod), #D9BD8B (Burlywood), #8C4E03 (Brown), #A69C94 (Grullo)
    GOLDEN_AMBER(
        label = "Golden Amber",
        shortLabel = "Amber",
        swatch = Color(0xFFD9A407),
        swatchAccent = Color(0xFFBF800A),
        primaryLight = Color(0xFFBF800A),
        primaryDark = Color(0xFFD9A407),
        onPrimaryDark = Color(0xFF171002),
        containerLight = Color(0xFFF6E4BD),
        onContainerLight = Color(0xFF4D2A02),
        containerDark = Color(0xFF8C4E03),
        onContainerDark = Color(0xFFFAECD0),
        secondaryLight = Color(0xFF8C4E03),
        secondaryDark = Color(0xFFBF800A),
        bgLight = Color(0xFFFCF9F2),
        surfaceLowLight = Color(0xFFF7F0E3),
        surfaceContainerLight = Color(0xFFEFE3CE),
        surfaceHighLight = Color(0xFFE4D4B4),
        borderLight = Color(0xFFDECBA8),
        bgDark = Color(0xFF0D0B08),
        surfaceDark = Color(0xFF18130C),
        surfaceLowDark = Color(0xFF1E170E),
        surfaceContainerDark = Color(0xFF291E11),
        surfaceHighDark = Color(0xFF422B09),
        borderDark = Color(0xFF4D381B),
        bento1Dark = Color(0xFFD9A407),
        bento1FgDark = Color(0xFF140D02),
        bento2Dark = Color(0xFFD9BD8B),
        bento2FgDark = Color(0xFF231503),
        bento3Dark = Color(0xFF8C4E03),
        bento3FgDark = Color(0xFFFFF2D9),
        bento1Light = Color(0xFFD9A407),
        bento1FgLight = Color(0xFF1C1202),
        bento2Light = Color(0xFFEBD8B5),
        bento2FgLight = Color(0xFF2F1B03),
        bento3Light = Color(0xFFEFE3CE),
        bento3FgLight = Color(0xFF3B2305),
        orb1 = Color(0xFFD9A407),
        orb2 = Color(0xFFD9BD8B),
        orb3 = Color(0xFFBF800A)
    ),

    // Image 3: #150259 (Deep Violet), #0A0140 (Cetacean Blue), #4630D9 (Palatinate Blue), #020126 (Rich Black), #6863F2 (Very Light Blue)
    DEEP_INDIGO(
        label = "Deep Indigo",
        shortLabel = "Indigo",
        swatch = Color(0xFF6863F2),
        swatchAccent = Color(0xFF4630D9),
        primaryLight = Color(0xFF4630D9),
        primaryDark = Color(0xFF6863F2),
        onPrimaryDark = Color(0xFFFFFFFF),
        containerLight = Color(0xFFE0DFFE),
        onContainerLight = Color(0xFF0A0140),
        containerDark = Color(0xFF4630D9),
        onContainerDark = Color(0xFFECEBFF),
        secondaryLight = Color(0xFF6863F2),
        secondaryDark = Color(0xFF4630D9),
        bgLight = Color(0xFFF6F6FF),
        surfaceLowLight = Color(0xFFEEEEFE),
        surfaceContainerLight = Color(0xFFE3E2FD),
        surfaceHighLight = Color(0xFFD4D2FA),
        borderLight = Color(0xFFCAC7F8),
        bgDark = Color(0xFF020126),
        surfaceDark = Color(0xFF0A0140),
        surfaceLowDark = Color(0xFF0D034B),
        surfaceContainerDark = Color(0xFF150259),
        surfaceHighDark = Color(0xFF26167E),
        borderDark = Color(0xFF30228F),
        bento1Dark = Color(0xFF6863F2),
        bento1FgDark = Color(0xFF020126),
        bento2Dark = Color(0xFF4630D9),
        bento2FgDark = Color(0xFFFFFFFF),
        bento3Dark = Color(0xFF150259),
        bento3FgDark = Color(0xFFECEBFF),
        bento1Light = Color(0xFF6863F2),
        bento1FgLight = Color(0xFFFFFFFF),
        bento2Light = Color(0xFFE0DFFE),
        bento2FgLight = Color(0xFF150259),
        bento3Light = Color(0xFFEBE9FE),
        bento3FgLight = Color(0xFF0A0140),
        orb1 = Color(0xFF6863F2),
        orb2 = Color(0xFF4630D9),
        orb3 = Color(0xFFB78DF2)
    ),

    // Android 17 Material You Dynamic (fallback harmonious purple-nebula)
    DINAMIS(
        label = "Dinamis",
        shortLabel = "Dinamis",
        swatch = Color(0xFF9333EA),
        swatchAccent = Color(0xFF311F73),
        primaryLight = Color(0xFF9333EA),
        primaryDark = Color(0xFFD8B4FE),
        onPrimaryDark = Color(0xFF3B0764),
        containerLight = Color(0xFFF3E8FF),
        onContainerLight = Color(0xFF3B0764),
        containerDark = Color(0xFF4C1D95),
        onContainerDark = Color(0xFFF3E8FF),
        secondaryLight = Color(0xFF644BBF),
        secondaryDark = Color(0xFFB78DF2),
        bgLight = Color(0xFFFAF8FF),
        surfaceLowLight = Color(0xFFF4EEFE),
        surfaceContainerLight = Color(0xFFEBE2FC),
        surfaceHighLight = Color(0xFFE0D2FA),
        borderLight = Color(0xFFD8C9F2),
        bgDark = Color(0xFF0D0D0D),
        surfaceDark = Color(0xFF171226),
        surfaceLowDark = Color(0xFF1A1230),
        surfaceContainerDark = Color(0xFF231540),
        surfaceHighDark = Color(0xFF311F73),
        borderDark = Color(0xFF392863),
        bento1Dark = Color(0xFFD8B4FE),
        bento1FgDark = Color(0xFF1C0536),
        bento2Dark = Color(0xFF7E22CE),
        bento2FgDark = Color(0xFFFFFFFF),
        bento3Dark = Color(0xFF231540),
        bento3FgDark = Color(0xFFF5F2FA),
        bento1Light = Color(0xFFD8B4FE),
        bento1FgLight = Color(0xFF2E1065),
        bento2Light = Color(0xFFF3E8FF),
        bento2FgLight = Color(0xFF3B0764),
        bento3Light = Color(0xFFEDE9FE),
        bento3FgLight = Color(0xFF2E1065),
        orb1 = Color(0xFFD8B4FE),
        orb2 = Color(0xFF9333EA),
        orb3 = Color(0xFFF472B6)
    )
}

enum class NawakSurfaceStyle(val label: String) {
    KACA("Kaca"),
    SOLID("Solid")
}

private fun buildLightScheme(palette: NawakLauncherPalette): ColorScheme {
    return lightColorScheme(
        primary = palette.primaryLight,
        onPrimary = Color.White,
        primaryContainer = palette.containerLight,
        onPrimaryContainer = palette.onContainerLight,
        secondary = palette.secondaryLight,
        onSecondary = Color.White,
        secondaryContainer = palette.surfaceContainerLight,
        onSecondaryContainer = palette.onContainerLight,
        tertiary = Color(0xFFD9A407),
        onTertiary = Color(0xFF1C1202),
        tertiaryContainer = Color(0xFFF7ECCD),
        onTertiaryContainer = Color(0xFF452B02),
        background = palette.bgLight,
        onBackground = Color(0xFF151024),
        surface = Color(0xFFFFFFFF),
        onSurface = Color(0xFF151024),
        surfaceVariant = palette.surfaceContainerLight,
        onSurfaceVariant = Color(0xFF584C70),
        outline = Color(0xFF7E6E9E),
        outlineVariant = palette.borderLight,
        error = Color(0xFFBA1A1A),
        onError = Color.White,
        surfaceContainerLowest = Color(0xFFFFFFFF),
        surfaceContainerLow = palette.surfaceLowLight,
        surfaceContainer = palette.surfaceContainerLight,
        surfaceContainerHigh = palette.surfaceHighLight,
        surfaceContainerHighest = palette.borderLight
    )
}

private fun buildDarkScheme(palette: NawakLauncherPalette): ColorScheme {
    return darkColorScheme(
        primary = palette.primaryDark,
        onPrimary = palette.onPrimaryDark,
        primaryContainer = palette.containerDark,
        onPrimaryContainer = palette.onContainerDark,
        secondary = palette.secondaryDark,
        onSecondary = Color.White,
        secondaryContainer = palette.surfaceContainerDark,
        onSecondaryContainer = palette.onContainerDark,
        tertiary = Color(0xFFD9BD8B),
        onTertiary = Color(0xFF1C1202),
        tertiaryContainer = Color(0xFF2F234A),
        onTertiaryContainer = Color(0xFFF7EAD2),
        background = palette.bgDark,
        onBackground = Color(0xFFF5F2FA),
        surface = palette.surfaceDark,
        onSurface = Color(0xFFF5F2FA),
        surfaceVariant = palette.surfaceHighDark,
        onSurfaceVariant = Color(0xFFBDB2D6),
        outline = Color(0xFF8D7DB3),
        outlineVariant = palette.borderDark,
        error = Color(0xFFFFB4AB),
        onError = Color(0xFF690005),
        errorContainer = Color(0xFF4A1D1B),
        onErrorContainer = Color(0xFFFFB4AB),
        surfaceContainerLowest = palette.surfaceDark,
        surfaceContainerLow = palette.surfaceLowDark,
        surfaceContainer = palette.surfaceContainerDark,
        surfaceContainerHigh = palette.surfaceHighDark,
        surfaceContainerHighest = palette.borderDark
    )
}

val NawakTypography = Typography(
    headlineSmall = TextStyle(fontSize = 24.sp, lineHeight = 31.sp, fontWeight = FontWeight.Bold),
    titleLarge = TextStyle(fontSize = 22.sp, lineHeight = 28.sp, fontWeight = FontWeight.Bold),
    titleMedium = TextStyle(fontSize = 16.sp, lineHeight = 24.sp, fontWeight = FontWeight.Bold),
    titleSmall = TextStyle(fontSize = 14.sp, lineHeight = 20.sp, fontWeight = FontWeight.SemiBold),
    bodyLarge = TextStyle(fontSize = 15.sp, lineHeight = 22.sp, fontWeight = FontWeight.Normal),
    bodyMedium = TextStyle(fontSize = 14.sp, lineHeight = 20.sp, fontWeight = FontWeight.Normal),
    bodySmall = TextStyle(fontSize = 12.sp, lineHeight = 16.sp, fontWeight = FontWeight.Normal),
    labelLarge = TextStyle(fontSize = 14.sp, lineHeight = 20.sp, fontWeight = FontWeight.Medium),
    labelMedium = TextStyle(fontSize = 12.sp, lineHeight = 16.sp, fontWeight = FontWeight.Medium),
    labelSmall = TextStyle(fontSize = 11.sp, lineHeight = 16.sp, fontWeight = FontWeight.Medium)
)

@Composable
fun NawakTheme(
    themeMode: NawakThemeMode = NawakThemeMode.DARK,
    palette: NawakLauncherPalette = NawakLauncherPalette.NEBULA_LAVENDER,
    @Suppress("UNUSED_PARAMETER") surfaceStyle: NawakSurfaceStyle = NawakSurfaceStyle.KACA,
    content: @Composable () -> Unit
) {
    val context = LocalContext.current
    val systemDark = isSystemInDarkTheme()
    val useDark = when (themeMode) {
        NawakThemeMode.LIGHT -> false
        NawakThemeMode.DARK -> true
        NawakThemeMode.SYSTEM -> systemDark
    }
    val useDynamic = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && palette == NawakLauncherPalette.DINAMIS

    val scheme = when {
        useDynamic && useDark -> dynamicDarkColorScheme(context)
        useDynamic && !useDark -> dynamicLightColorScheme(context)
        useDark -> buildDarkScheme(palette)
        else -> buildLightScheme(palette)
    }

    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val activity = view.context as? Activity
            activity?.window?.let { window ->
                @Suppress("DEPRECATION")
                window.statusBarColor = scheme.background.toArgb()
                @Suppress("DEPRECATION")
                window.navigationBarColor = scheme.background.toArgb()
                WindowCompat.getInsetsController(window, view).apply {
                    isAppearanceLightStatusBars = !useDark
                    isAppearanceLightNavigationBars = !useDark
                }
            }
        }
    }

    MaterialTheme(
        colorScheme = scheme,
        typography = NawakTypography,
        content = content
    )
}
