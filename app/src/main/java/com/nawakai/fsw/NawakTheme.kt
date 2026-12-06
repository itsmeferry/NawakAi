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
    val primaryLight: Color,
    val primaryDark: Color,
    val containerLight: Color,
    val onContainerLight: Color,
    val containerDark: Color,
    val onContainerDark: Color,
    val onPrimaryDark: Color
) {
    DINAMIS(
        label = "Dinamis",
        shortLabel = "Dinamis",
        primaryLight = Color(0xFF9333EA),
        primaryDark = Color(0xFFD8B4FE),
        containerLight = Color(0xFFF3E8FF),
        onContainerLight = Color(0xFF3B0764),
        containerDark = Color(0xFF4C1D95),
        onContainerDark = Color(0xFFF3E8FF),
        onPrimaryDark = Color(0xFF3B0764)
    ),
    AURORA_PINK(
        label = "Aurora Pink",
        shortLabel = "Aurora",
        primaryLight = Color(0xFFC0267D),
        primaryDark = Color(0xFFF9A8D4),
        containerLight = Color(0xFFFCE7F3),
        onContainerLight = Color(0xFF500724),
        containerDark = Color(0xFF5B1E41),
        onContainerDark = Color(0xFFFFD9EC),
        onPrimaryDark = Color(0xFF48132F)
    ),
    ROSE(
        label = "Rose",
        shortLabel = "Rose",
        primaryLight = Color(0xFFE11D48),
        primaryDark = Color(0xFFFDA4AF),
        containerLight = Color(0xFFFFE4E6),
        onContainerLight = Color(0xFF4C0519),
        containerDark = Color(0xFF6E122B),
        onContainerDark = Color(0xFFFFE4E6),
        onPrimaryDark = Color(0xFF4C0519)
    ),
    VIOLET(
        label = "Violet",
        shortLabel = "Violet",
        primaryLight = Color(0xFF6D28D9),
        primaryDark = Color(0xFFDDD6FE),
        containerLight = Color(0xFFEDE9FE),
        onContainerLight = Color(0xFF2E1065),
        containerDark = Color(0xFF382A60),
        onContainerDark = Color(0xFFEDE9FE),
        onPrimaryDark = Color(0xFF292043)
    ),
    SKY(
        label = "Sky",
        shortLabel = "Sky",
        primaryLight = Color(0xFF0369A1),
        primaryDark = Color(0xFF7DD3FC),
        containerLight = Color(0xFFE0F2FE),
        onContainerLight = Color(0xFF082F49),
        containerDark = Color(0xFF14364B),
        onContainerDark = Color(0xFFE0F2FE),
        onPrimaryDark = Color(0xFF06364D)
    )
}

enum class NawakSurfaceStyle(val label: String) {
    KACA("Kaca"),
    SOLID("Solid")
}

private fun buildLightScheme(palette: NawakLauncherPalette, glass: Boolean): ColorScheme {
    val bgAlpha = if (glass) 0.92f else 1f
    return lightColorScheme(
        primary = palette.primaryLight,
        onPrimary = Color.White,
        primaryContainer = palette.containerLight,
        onPrimaryContainer = palette.onContainerLight,
        secondary = Color(0xFF7541A8),
        onSecondary = Color.White,
        secondaryContainer = Color(0xFFEDE9FE),
        onSecondaryContainer = Color(0xFF2C1645),
        tertiary = Color(0xFF0369A1),
        onTertiary = Color.White,
        tertiaryContainer = Color(0xFFE0F2FE),
        onTertiaryContainer = Color(0xFF06364D),
        background = Color(0xFFFAF5FF),
        onBackground = Color(0xFF181622),
        surface = Color(0xFFFFFFFF),
        onSurface = Color(0xFF181622),
        surfaceVariant = Color(0xFFEAE1F0),
        onSurfaceVariant = Color(0xFF5C5066),
        outline = Color(0xFF85768D),
        outlineVariant = Color(0xFFDECFE6),
        error = Color(0xFFBA1A1A),
        onError = Color.White,
        surfaceContainerLowest = Color(0xFFFFFFFF),
        surfaceContainerLow = Color(0xFFF6EFFA).copy(alpha = bgAlpha),
        surfaceContainer = Color(0xFFF2EAF7).copy(alpha = bgAlpha),
        surfaceContainerHigh = Color(0xFFEAE1F0),
        surfaceContainerHighest = Color(0xFFE3D4EB)
    )
}

private fun buildDarkScheme(palette: NawakLauncherPalette, glass: Boolean): ColorScheme {
    val bgAlpha = if (glass) 0.90f else 1f
    return darkColorScheme(
        primary = palette.primaryDark,
        onPrimary = palette.onPrimaryDark,
        primaryContainer = palette.containerDark,
        onPrimaryContainer = palette.onContainerDark,
        secondary = Color(0xFFD7B8F4),
        onSecondary = Color(0xFF2C1645),
        secondaryContainer = Color(0xFF2E2344),
        onSecondaryContainer = Color(0xFFF0DFFF),
        tertiary = Color(0xFF8DD8FA),
        onTertiary = Color(0xFF06364D),
        tertiaryContainer = Color(0xFF162F42),
        onTertiaryContainer = Color(0xFFC7EDFF),
        background = Color(0xFF13111C),
        onBackground = Color(0xFFF3EDF7),
        surface = Color(0xFF181622),
        onSurface = Color(0xFFF3EDF7),
        surfaceVariant = Color(0xFF2E283F),
        onSurfaceVariant = Color(0xFFC5B9D1),
        outline = Color(0xFF978A9E),
        outlineVariant = Color(0xFF362E47),
        error = Color(0xFFFFB4AB),
        onError = Color(0xFF690005),
        errorContainer = Color(0xFF4A1D1B),
        onErrorContainer = Color(0xFFFFB4AB),
        surfaceContainerLowest = Color(0xFF181622),
        surfaceContainerLow = Color(0xFF1D1A29).copy(alpha = bgAlpha),
        surfaceContainer = Color(0xFF242032).copy(alpha = bgAlpha),
        surfaceContainerHigh = Color(0xFF2E283F),
        surfaceContainerHighest = Color(0xFF362E47)
    )
}

val NawakTypography = Typography(
    headlineSmall = TextStyle(fontSize = 24.sp, lineHeight = 32.sp, fontWeight = FontWeight.Bold),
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
    themeMode: NawakThemeMode = NawakThemeMode.SYSTEM,
    palette: NawakLauncherPalette = NawakLauncherPalette.AURORA_PINK,
    surfaceStyle: NawakSurfaceStyle = NawakSurfaceStyle.KACA,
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
    val isGlass = surfaceStyle == NawakSurfaceStyle.KACA

    val scheme = when {
        useDynamic && useDark -> dynamicDarkColorScheme(context)
        useDynamic && !useDark -> dynamicLightColorScheme(context)
        useDark -> buildDarkScheme(palette, isGlass)
        else -> buildLightScheme(palette, isGlass)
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
