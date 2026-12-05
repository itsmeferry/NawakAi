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
    SYSTEM("System"),
    LIGHT("Light"),
    DARK("Dark"),
    DYNAMIC("Dynamic")
}

object AuroraBrandTokens {
    val AuroraInk = Color(0xFF13111C)
    val AuroraPink = Color(0xFFF472B6)
    val AuroraPearl = Color(0xFFFAF5FF)
    val AuroraRose = Color(0xFFEC4899)
    val SupportingVioletLight = Color(0xFF7541A8)
    val SupportingVioletDark = Color(0xFFD7B8F4)
    val SupportingSky = Color(0xFF61C6FC)
}

val AuroraLightColorScheme: ColorScheme = lightColorScheme(
    primary = Color(0xFFB83280),
    onPrimary = Color(0xFFFFFFFF),
    primaryContainer = Color(0xFFF5E6F3),
    onPrimaryContainer = Color(0xFFB83280),
    secondary = Color(0xFF7541A8),
    onSecondary = Color(0xFFFFFFFF),
    secondaryContainer = Color(0xFFEFE6FC),
    onSecondaryContainer = Color(0xFF3B2356),
    tertiary = Color(0xFF176A91),
    onTertiary = Color(0xFFFFFFFF),
    tertiaryContainer = Color(0xFFE3F1FD),
    onTertiaryContainer = Color(0xFF06364D),
    background = Color(0xFFFFFFFF),
    onBackground = Color(0xFF241B2B),
    surface = Color(0xFFFFFFFF),
    onSurface = Color(0xFF241B2B),
    surfaceVariant = Color(0xFFF5EEFA),
    onSurfaceVariant = Color(0xFF62566B),
    outline = Color(0xFF85768D),
    outlineVariant = Color(0xFFE3D4EB),
    error = Color(0xFFBA1A1A),
    onError = Color(0xFFFFFFFF),
    surfaceContainerLowest = Color(0xFFFFFFFF),
    surfaceContainerLow = Color(0xFFF5EEFA),
    surfaceContainer = Color(0xFFFAF6FD),
    surfaceContainerHigh = Color(0xFFF5E6F3),
    surfaceContainerHighest = Color(0xFFEAE1F0)
)

val AuroraDarkColorScheme: ColorScheme = darkColorScheme(
    primary = Color(0xFFF9A8D4),
    onPrimary = Color(0xFF48132F),
    primaryContainer = Color(0xFF3B263F),
    onPrimaryContainer = Color(0xFFF9A8D4),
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
    surfaceContainerLow = Color(0xFF1B1726),
    surfaceContainer = Color(0xFF1E1A2A),
    surfaceContainerHigh = Color(0xFF2E223B),
    surfaceContainerHighest = Color(0xFF2F253E)
)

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
    content: @Composable () -> Unit
) {
    val context = LocalContext.current
    val systemDark = isSystemInDarkTheme()
    val useDark = when (themeMode) {
        NawakThemeMode.LIGHT -> false
        NawakThemeMode.DARK -> true
        NawakThemeMode.SYSTEM, NawakThemeMode.DYNAMIC -> systemDark
    }
    val dynamicSupported = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
    val useDynamic = dynamicSupported && themeMode == NawakThemeMode.DYNAMIC
    val scheme = when {
        useDynamic && useDark -> dynamicDarkColorScheme(context)
        useDynamic && !useDark -> dynamicLightColorScheme(context)
        useDark -> AuroraDarkColorScheme
        else -> AuroraLightColorScheme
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
