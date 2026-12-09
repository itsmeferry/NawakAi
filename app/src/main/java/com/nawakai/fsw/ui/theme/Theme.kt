package com.nawakai.fsw.ui.theme

import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.dynamicDarkColorScheme
import androidx.compose.material3.dynamicLightColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext

private val NawakDark = darkColorScheme(
    primary = Color(0xFF72DDF2),
    onPrimary = Color(0xFF003640),
    secondary = Color(0xFFC1A8FF),
    tertiary = Color(0xFF80E5C8),
    background = Color(0xFF090E1B),
    surface = Color(0xFF11182A),
    surfaceVariant = Color(0xFF202A40),
    onSurface = Color(0xFFEAF0FF),
    onSurfaceVariant = Color(0xFFB4C0D8),
    outline = Color(0xFF46536D)
)

private val NawakLight = lightColorScheme(
    primary = Color(0xFF006879),
    secondary = Color(0xFF6845A8),
    tertiary = Color(0xFF006B58),
    background = Color(0xFFF7F8FC),
    surface = Color(0xFFFFFFFF),
    surfaceVariant = Color(0xFFE9EDF6),
    onSurface = Color(0xFF171B27),
    onSurfaceVariant = Color(0xFF4E586B)
)

@Composable
fun NawakTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    dynamicColor: Boolean = false,
    content: @Composable () -> Unit
) {
    val context = LocalContext.current
    val colors = when {
        dynamicColor && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ->
            if (darkTheme) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
        darkTheme -> NawakDark
        else -> NawakLight
    }
    MaterialTheme(colorScheme = colors, content = content)
}
