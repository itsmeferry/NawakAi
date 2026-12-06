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

enum class NawakLauncherPalette(val label: String, val primaryLight: Color, val primaryDark: Color, val containerLight: Color, val containerDark: Color) {
    DINAMIS("Dinamis", Color(0xFFB83280), Color(0xFFF472B6), Color(0xFFF5E6F3), Color(0xFF3B263F)),
    AURORA_PINK("Aurora Pink", Color(0xFFB83280), Color(0xFFF472B6), Color(0xFFF5E6F3), Color(0xFF3B263F)),
    ROSE("Rose", Color(0xFFEC4899), Color(0xFFF9A8D4), Color(0xFFFCE7F3), Color(0xFF3B2038)),
    VIOLET("Violet", Color(0xFF7C3AED), Color(0xFFDDD6FE), Color(0xFFEDE9FE), Color(0xFF292043)),
    SKY("Sky", Color(0xFF0284C7), Color(0xFFBAE6FD), Color(0xFFE0F2FE), Color(0xFF162C3D))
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
        onPrimaryContainer = Color(0xFF3B0E28),
        secondary = Color(0xFF7541A8),
        onSecondary = Color.White,
        secondaryContainer = Color(0xFFEDE9FE),
        onSecondaryContainer = Color(0xFF3B2356),
        tertiary = Color(0xFF0284C7),
        onTertiary = Color.White,
        tertiaryContainer = Color(0xFFE0F2FE),
        onTertiaryContainer = Color(0xFF06364D),
        background = Color(0xFFFFFFFF),
        onBackground = Color(0xFF181622),
        surface = Color(0xFFFFFFFF),
        onSurface = Color(0xFF181622),
        surfaceVariant = Color(0xFFEAE1F0),
        onSurfaceVariant = Color(0xFF62566B),
        outline = Color(0xFF85768D),
        outlineVariant = Color(0xFFE3D4EB),
        error = Color(0xFFBA1A1A),
        onError = Color.White,
        surfaceContainerLowest = Color.White,
        surfaceContainerLow = Color(0xFFF5EEFA).copy(alpha = bgAlpha),
        surfaceContainer = Color(0xFFFAF6FD).copy(alpha = bgAlpha),
        surfaceContainerHigh = palette.containerLight,
        surfaceContainerHighest = Color(0xFFEAE1F0)
    )
}

private fun buildDarkScheme(palette: NawakLauncherPalette, glass: Boolean): ColorScheme {
    val bgAlpha = if (glass) 0.88f else 1f
    return darkColorScheme(
        primary = palette.primaryDark,
        onPrimary = Color(0xFF2B0C1E),
        primaryContainer = palette.containerDark,
        onPrimaryContainer = palette.primaryDark,
        secondary = Color(0xFFD7B8F4),
        onSecondary = Color(0xFF3B2356),
        secondaryContainer = Color(0xFF29203B),
        onSecondaryContainer = Color(0xFFE9DCFF),
        tertiary = Color(0xFF8DD8FA),
        onTertiary = Color(0xFF06364D),
        tertiaryContainer = Color(0xFF193042),
        onTertiaryContainer = Color(0xFFC7EDFF),
        background = Color(0xFF13111C),
        onBackground = Color(0xFFF3EDF7),
        surface = Color(0xFF13111C),
        onSurface = Color(0xFFF3EDF7),
        surfaceVariant = Color(0xFF2E273B),
        onSurfaceVariant = Color(0xFFC5B9D1),
        outline = Color(0xFF978A9E),
        outlineVariant = Color(0xFF352D46),
        error = Color(0xFFFFB4AB),
        onError = Color(0xFF690005),
        errorContainer = Color(0xFF4A1D1B),
        onErrorContainer = Color(0xFFFFB4AB),
        surfaceContainerLowest = Color(0xFF13111C),
        surfaceContainerLow = Color(0xFF1B1726).copy(alpha = bgAlpha),
        surfaceContainer = Color(0xFF1E1A2A).copy(alpha = bgAlpha),
        surfaceContainerHigh = palette.containerDark,
        surfaceContainerHighest = Color(0xFF2F253E)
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
    themeMode: NawakThemeMode = NawakThemeMode.LIGHT,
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
                window.statusBarColor = scheme.surface.toArgb()
                @Suppress("DEPRECATION")
                window.navigationBarColor = scheme.surface.toArgb()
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
