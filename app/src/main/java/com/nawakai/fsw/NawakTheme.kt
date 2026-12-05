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
    val AuroraInk = Color(0xFF181622)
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
    primaryContainer = Color(0xFFF9D7EB),
    onPrimaryContainer = Color(0xFF4A1234),
    secondary = Color(0xFF7541A8),
    onSecondary = Color(0xFFFFFFFF),
    secondaryContainer = Color(0xFFEBDDFA),
    onSecondaryContainer = Color(0xFF2C1645),
    tertiary = Color(0xFF176A91),
    onTertiary = Color(0xFFFFFFFF),
    tertiaryContainer = Color(0xFFD7F1FF),
    onTertiaryContainer = Color(0xFF07344A),
    background = AuroraBrandTokens.AuroraPearl,
    onBackground = Color(0xFF241B2B),
    surface = AuroraBrandTokens.AuroraPearl,
    onSurface = Color(0xFF241B2B),
    surfaceVariant = Color(0xFFF0E8F5),
    onSurfaceVariant = Color(0xFF62566B),
    outline = Color(0xFF85768D),
    outlineVariant = Color(0xFFD8CBDD),
    error = Color(0xFFBA1A1A),
    onError = Color(0xFFFFFFFF),
    surfaceContainerLowest = Color(0xFFFFFFFF),
    surfaceContainerLow = Color(0xFFF7EFF9),
    surfaceContainer = Color(0xFFF1EAF5),
    surfaceContainerHigh = Color(0xFFEAE1F0),
    surfaceContainerHighest = Color(0xFFE2D8EA)
)

val AuroraDarkColorScheme: ColorScheme = darkColorScheme(
    primary = Color(0xFFF9A8D4),
    onPrimary = Color(0xFF48132F),
    primaryContainer = Color(0xFF7B2856),
    onPrimaryContainer = Color(0xFFFFD9EC),
    secondary = Color(0xFFD7B8F4),
    onSecondary = Color(0xFF3B2356),
    secondaryContainer = Color(0xFF573A72),
    onSecondaryContainer = Color(0xFFF0DFFF),
    tertiary = Color(0xFF8DD8FA),
    onTertiary = Color(0xFF06364D),
    tertiaryContainer = Color(0xFF15536D),
    onTertiaryContainer = Color(0xFFC7EDFF),
    background = AuroraBrandTokens.AuroraInk,
    onBackground = Color(0xFFF3EDF7),
    surface = Color(0xFF1D1A29),
    onSurface = Color(0xFFF3EDF7),
    surfaceVariant = Color(0xFF393344),
    onSurfaceVariant = Color(0xFFD0C5D8),
    outline = Color(0xFF978A9E),
    outlineVariant = Color(0xFF494253),
    error = Color(0xFFFFB4AB),
    onError = Color(0xFF690005),
    surfaceContainerLowest = Color(0xFF14121D),
    surfaceContainerLow = Color(0xFF211D2B),
    surfaceContainer = Color(0xFF282332),
    surfaceContainerHigh = Color(0xFF302A3B),
    surfaceContainerHighest = Color(0xFF393244)
)

val NawakTypography = Typography(
    headlineSmall = TextStyle(fontSize = 24.sp, lineHeight = 32.sp, fontWeight = FontWeight.SemiBold),
    titleLarge = TextStyle(fontSize = 22.sp, lineHeight = 28.sp, fontWeight = FontWeight.Medium),
    titleMedium = TextStyle(fontSize = 16.sp, lineHeight = 24.sp, fontWeight = FontWeight.Medium),
    titleSmall = TextStyle(fontSize = 14.sp, lineHeight = 20.sp, fontWeight = FontWeight.Medium),
    bodyLarge = TextStyle(fontSize = 16.sp, lineHeight = 24.sp, fontWeight = FontWeight.Normal),
    bodyMedium = TextStyle(fontSize = 14.sp, lineHeight = 20.sp, fontWeight = FontWeight.Normal),
    bodySmall = TextStyle(fontSize = 12.sp, lineHeight = 16.sp, fontWeight = FontWeight.Normal),
    labelLarge = TextStyle(fontSize = 14.sp, lineHeight = 20.sp, fontWeight = FontWeight.Medium),
    labelMedium = TextStyle(fontSize = 12.sp, lineHeight = 16.sp, fontWeight = FontWeight.Medium),
    labelSmall = TextStyle(fontSize = 11.sp, lineHeight = 16.sp, fontWeight = FontWeight.Medium)
)

@Composable
fun NawakTheme(
    themeMode: NawakThemeMode = NawakThemeMode.SYSTEM,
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
    val useDynamic = dynamicSupported && (themeMode == NawakThemeMode.DYNAMIC || themeMode == NawakThemeMode.SYSTEM)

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
