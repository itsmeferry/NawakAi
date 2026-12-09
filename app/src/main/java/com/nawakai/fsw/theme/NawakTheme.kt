package com.nawakai.fsw.theme

import android.app.Activity
import android.os.Build
import androidx.annotation.DrawableRes
import androidx.compose.animation.core.FiniteAnimationSpec
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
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
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.view.WindowCompat
import com.nawakai.fsw.R
import com.nawakai.fsw.state.DisplayDensity
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow

enum class NawakThemeMode(val id: String, val label: String) {
    SYSTEM("system", "System"),
    LIGHT("light", "Light"),
    DARK("dark", "Dark");

    companion object {
        fun fromId(raw: String?): NawakThemeMode =
            entries.firstOrNull { it.id.equals(raw, true) || it.name.equals(raw, true) } ?: DARK
    }
}

enum class NawakSurfaceStyle(val id: String, val label: String) {
    KACA("kaca", "Kaca"),
    SOLID("solid", "Solid");

    companion object {
        fun fromId(raw: String?): NawakSurfaceStyle =
            entries.firstOrNull { it.id.equals(raw, true) || it.name.equals(raw, true) } ?: KACA
    }
}

object NawakMotionScheme {
    fun <T> expressiveSpring(): FiniteAnimationSpec<T> = spring(
        dampingRatio = 0.78f,
        stiffness = Spring.StiffnessMediumLow
    )

    fun <T> snappySpring(): FiniteAnimationSpec<T> = spring(
        dampingRatio = 0.85f,
        stiffness = Spring.StiffnessMedium
    )

    fun <T> gentleSpring(): FiniteAnimationSpec<T> = spring(
        dampingRatio = 0.90f,
        stiffness = Spring.StiffnessLow
    )

    val cardEnterOffset: FiniteAnimationSpec<IntOffset> = spring(
        dampingRatio = 0.78f,
        stiffness = Spring.StiffnessMediumLow
    )
}

val NawakShapes = Shapes(
    extraSmall = RoundedCornerShape(12.dp),
    small = RoundedCornerShape(16.dp),
    medium = RoundedCornerShape(24.dp),
    large = RoundedCornerShape(28.dp),
    extraLarge = RoundedCornerShape(32.dp)
)

enum class NawakLauncherPalette(
    val numberLabel: String,
    val label: String,
    val shortLabel: String,
    val assetKey: String,
    val aliasClassName: String?,
    @DrawableRes val mascotDrawableRes: Int,
    val swatch: Color,
    val swatchAccent: Color,
    val primaryLight: Color,
    val onPrimaryLight: Color,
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
    val textLight: Color,
    val textMutedLight: Color,
    val bgDark: Color,
    val surfaceDark: Color,
    val surfaceLowDark: Color,
    val surfaceContainerDark: Color,
    val surfaceHighDark: Color,
    val borderDark: Color,
    val textDark: Color,
    val textMutedDark: Color,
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
    AURORA_SIGNATURE(
        numberLabel = "#01",
        label = "Signature White",
        shortLabel = "Signature",
        assetKey = "aurora_signature",
        aliasClassName = null,
        mascotDrawableRes = R.drawable.nawakai_mascot_aurora_signature,
        swatch = Color(0xFFF472B6),
        swatchAccent = Color(0xFFC084FC),
        primaryLight = Color(0xFFC81E6A),
        onPrimaryLight = Color(0xFFFFFFFF),
        primaryDark = Color(0xFFF472B6),
        onPrimaryDark = Color(0xFF180B1C),
        containerLight = Color(0xFFFCE7F3),
        onContainerLight = Color(0xFF5C0C31),
        containerDark = Color(0xFF421A3B),
        onContainerDark = Color(0xFFFDF2F8),
        secondaryLight = Color(0xFF7E22CE),
        secondaryDark = Color(0xFFC084FC),
        bgLight = Color(0xFFFFFFFF),
        surfaceLowLight = Color(0xFFFBF7FC),
        surfaceContainerLight = Color(0xFFF5EDF9),
        surfaceHighLight = Color(0xFFECE0F4),
        borderLight = Color(0xFFE2D4EC),
        textLight = Color(0xFF15121B),
        textMutedLight = Color(0xFF5A4E66),
        bgDark = Color(0xFF0C0D14),
        surfaceDark = Color(0xFF141521),
        surfaceLowDark = Color(0xFF11121C),
        surfaceContainerDark = Color(0xFF1C1E2E),
        surfaceHighDark = Color(0xFF26283D),
        borderDark = Color(0xFF2D3047),
        textDark = Color(0xFFF7F4FA),
        textMutedDark = Color(0xFFC1B7CE),
        bento1Dark = Color(0xFFF472B6),
        bento1FgDark = Color(0xFF1B0713),
        bento2Dark = Color(0xFF26283D),
        bento2FgDark = Color(0xFFFDF2F8),
        bento3Dark = Color(0xFF1C1E2E),
        bento3FgDark = Color(0xFFF7F4FA),
        bento1Light = Color(0xFFFCE7F3),
        bento1FgLight = Color(0xFF5C0C31),
        bento2Light = Color(0xFFF3E8FF),
        bento2FgLight = Color(0xFF3B0764),
        bento3Light = Color(0xFFE0F2FE),
        bento3FgLight = Color(0xFF0C4A6E),
        orb1 = Color(0xFFF472B6),
        orb2 = Color(0xFFC084FC),
        orb3 = Color(0xFF60A5FA)
    ),
    AURORA_LIGHT(
        numberLabel = "#02",
        label = "Aurora Pearl",
        shortLabel = "Pearl",
        assetKey = "aurora_light",
        aliasClassName = ".LauncherAliasAuroraLight",
        mascotDrawableRes = R.drawable.nawakai_mascot_aurora_light,
        swatch = Color(0xFFEC4899),
        swatchAccent = Color(0xFFA855F7),
        primaryLight = Color(0xFFBE185D),
        onPrimaryLight = Color(0xFFFFFFFF),
        primaryDark = Color(0xFFEC4899),
        onPrimaryDark = Color(0xFF140614),
        containerLight = Color(0xFFFDF2F8),
        onContainerLight = Color(0xFF500724),
        containerDark = Color(0xFF3B1237),
        onContainerDark = Color(0xFFFCE7F3),
        secondaryLight = Color(0xFF9333EA),
        secondaryDark = Color(0xFFD8B4FE),
        bgLight = Color(0xFFFAF5FF),
        surfaceLowLight = Color(0xFFF5ECFE),
        surfaceContainerLight = Color(0xFFEDE0FC),
        surfaceHighLight = Color(0xFFE2CEF9),
        borderLight = Color(0xFFD7BEEF),
        textLight = Color(0xFF191221),
        textMutedLight = Color(0xFF5B4C6B),
        bgDark = Color(0xFF141020),
        surfaceDark = Color(0xFF1D182E),
        surfaceLowDark = Color(0xFF181426),
        surfaceContainerDark = Color(0xFF27203C),
        surfaceHighDark = Color(0xFF342B4F),
        borderDark = Color(0xFF3E345C),
        textDark = Color(0xFFF9F5FF),
        textMutedDark = Color(0xFFC4B8D9),
        bento1Dark = Color(0xFFEC4899),
        bento1FgDark = Color(0xFF1A0410),
        bento2Dark = Color(0xFF342B4F),
        bento2FgDark = Color(0xFFFDF2F8),
        bento3Dark = Color(0xFF27203C),
        bento3FgDark = Color(0xFFF9F5FF),
        bento1Light = Color(0xFFFBCFE8),
        bento1FgLight = Color(0xFF500724),
        bento2Light = Color(0xFFF3E8FF),
        bento2FgLight = Color(0xFF3B0764),
        bento3Light = Color(0xFFFAE8FF),
        bento3FgLight = Color(0xFF4A044E),
        orb1 = Color(0xFFEC4899),
        orb2 = Color(0xFFA855F7),
        orb3 = Color(0xFFF9A8D4)
    ),
    MATERIAL_BLUE(
        numberLabel = "#03",
        label = "Cobalt Blue",
        shortLabel = "Cobalt",
        assetKey = "material_blue",
        aliasClassName = ".LauncherAliasMaterialBlue",
        mascotDrawableRes = R.drawable.nawakai_mascot_material_blue,
        swatch = Color(0xFF60A5FA),
        swatchAccent = Color(0xFF818CF8),
        primaryLight = Color(0xFF1D4ED8),
        onPrimaryLight = Color(0xFFFFFFFF),
        primaryDark = Color(0xFF60A5FA),
        onPrimaryDark = Color(0xFF061326),
        containerLight = Color(0xFFDBEAFE),
        onContainerLight = Color(0xFF0D2144),
        containerDark = Color(0xFF1E3A8A),
        onContainerDark = Color(0xFFDBEAFE),
        secondaryLight = Color(0xFF4338CA),
        secondaryDark = Color(0xFF818CF8),
        bgLight = Color(0xFFF4F8FF),
        surfaceLowLight = Color(0xFFEBF2FF),
        surfaceContainerLight = Color(0xFFDCE8FD),
        surfaceHighLight = Color(0xFFC8DBFB),
        borderLight = Color(0xFFC0D4F7),
        textLight = Color(0xFF091730),
        textMutedLight = Color(0xFF3B527A),
        bgDark = Color(0xFF09152B),
        surfaceDark = Color(0xFF0F203F),
        surfaceLowDark = Color(0xFF0C1A35),
        surfaceContainerDark = Color(0xFF172C54),
        surfaceHighDark = Color(0xFF213C6E),
        borderDark = Color(0xFF284780),
        textDark = Color(0xFFEFF6FF),
        textMutedDark = Color(0xFFA8C7F5),
        bento1Dark = Color(0xFF60A5FA),
        bento1FgDark = Color(0xFF061326),
        bento2Dark = Color(0xFF213C6E),
        bento2FgDark = Color(0xFFEFF6FF),
        bento3Dark = Color(0xFF172C54),
        bento3FgDark = Color(0xFFEFF6FF),
        bento1Light = Color(0xFFDBEAFE),
        bento1FgLight = Color(0xFF0D2144),
        bento2Light = Color(0xFFE0E7FF),
        bento2FgLight = Color(0xFF1E1B4B),
        bento3Light = Color(0xFFE0F2FE),
        bento3FgLight = Color(0xFF0C4A6E),
        orb1 = Color(0xFF60A5FA),
        orb2 = Color(0xFF818CF8),
        orb3 = Color(0xFF38BDF8)
    ),
    ELECTRIC_VIOLET(
        numberLabel = "#04",
        label = "Electric Violet",
        shortLabel = "Violet",
        assetKey = "electric_violet",
        aliasClassName = ".LauncherAliasElectricViolet",
        mascotDrawableRes = R.drawable.nawakai_mascot_electric_violet,
        swatch = Color(0xFFC084FC),
        swatchAccent = Color(0xFFE879F9),
        primaryLight = Color(0xFF7E22CE),
        onPrimaryLight = Color(0xFFFFFFFF),
        primaryDark = Color(0xFFC084FC),
        onPrimaryDark = Color(0xFF16082E),
        containerLight = Color(0xFFF3E8FF),
        onContainerLight = Color(0xFF2E0D4D),
        containerDark = Color(0xFF42176E),
        onContainerDark = Color(0xFFF3E8FF),
        secondaryLight = Color(0xFF9333EA),
        secondaryDark = Color(0xFFE879F9),
        bgLight = Color(0xFFF9F5FF),
        surfaceLowLight = Color(0xFFF2E9FE),
        surfaceContainerLight = Color(0xFFE9DAFD),
        surfaceHighLight = Color(0xFFDEC8FA),
        borderLight = Color(0xFFD2B8F5),
        textLight = Color(0xFF170B29),
        textMutedLight = Color(0xFF563B78),
        bgDark = Color(0xFF160B2B),
        surfaceDark = Color(0xFF21123D),
        surfaceLowDark = Color(0xFF1B0E33),
        surfaceContainerDark = Color(0xFF2C1950),
        surfaceHighDark = Color(0xFF392266),
        borderDark = Color(0xFF442978),
        textDark = Color(0xFFF8F4FF),
        textMutedDark = Color(0xFFC9B4E8),
        bento1Dark = Color(0xFFC084FC),
        bento1FgDark = Color(0xFF16082E),
        bento2Dark = Color(0xFF392266),
        bento2FgDark = Color(0xFFF8F4FF),
        bento3Dark = Color(0xFF2C1950),
        bento3FgDark = Color(0xFFF8F4FF),
        bento1Light = Color(0xFFF3E8FF),
        bento1FgLight = Color(0xFF2E0D4D),
        bento2Light = Color(0xFFFAE8FF),
        bento2FgLight = Color(0xFF4A044E),
        bento3Light = Color(0xFFEDE9FE),
        bento3FgLight = Color(0xFF2E1065),
        orb1 = Color(0xFFC084FC),
        orb2 = Color(0xFFE879F9),
        orb3 = Color(0xFF818CF8)
    ),
    EMERALD_MINT(
        numberLabel = "#05",
        label = "Emerald Mint",
        shortLabel = "Mint",
        assetKey = "emerald_mint",
        aliasClassName = ".LauncherAliasEmeraldMint",
        mascotDrawableRes = R.drawable.nawakai_mascot_emerald_mint,
        swatch = Color(0xFF34D399),
        swatchAccent = Color(0xFF2DD4BF),
        primaryLight = Color(0xFF047857),
        onPrimaryLight = Color(0xFFFFFFFF),
        primaryDark = Color(0xFF34D399),
        onPrimaryDark = Color(0xFF041A12),
        containerLight = Color(0xFFD1FAE5),
        onContainerLight = Color(0xFF06402F),
        containerDark = Color(0xFF0A4A37),
        onContainerDark = Color(0xFFD1FAE5),
        secondaryLight = Color(0xFF0F766E),
        secondaryDark = Color(0xFF2DD4BF),
        bgLight = Color(0xFFF2FCF7),
        surfaceLowLight = Color(0xFFE6F8EF),
        surfaceContainerLight = Color(0xFFD7F2E4),
        surfaceHighLight = Color(0xFFC5EAD7),
        borderLight = Color(0xFFB3DFCA),
        textLight = Color(0xFF08221A),
        textMutedLight = Color(0xFF355E50),
        bgDark = Color(0xFF071D17),
        surfaceDark = Color(0xFF0D2C24),
        surfaceLowDark = Color(0xFF0A241D),
        surfaceContainerDark = Color(0xFF133B30),
        surfaceHighDark = Color(0xFF1A4D3F),
        borderDark = Color(0xFF225C4C),
        textDark = Color(0xFFEEFCF6),
        textMutedDark = Color(0xFFA7D4C3),
        bento1Dark = Color(0xFF34D399),
        bento1FgDark = Color(0xFF041A12),
        bento2Dark = Color(0xFF1A4D3F),
        bento2FgDark = Color(0xFFEEFCF6),
        bento3Dark = Color(0xFF133B30),
        bento3FgDark = Color(0xFFEEFCF6),
        bento1Light = Color(0xFFD1FAE5),
        bento1FgLight = Color(0xFF06402F),
        bento2Light = Color(0xFFCCFBF1),
        bento2FgLight = Color(0xFF134E4A),
        bento3Light = Color(0xFFDCFCE7),
        bento3FgLight = Color(0xFF14532D),
        orb1 = Color(0xFF34D399),
        orb2 = Color(0xFF2DD4BF),
        orb3 = Color(0xFF6EE7B7)
    ),
    OCEAN_TEAL(
        numberLabel = "#06",
        label = "Ocean Teal",
        shortLabel = "Teal",
        assetKey = "ocean_teal",
        aliasClassName = ".LauncherAliasOceanTeal",
        mascotDrawableRes = R.drawable.nawakai_mascot_ocean_teal,
        swatch = Color(0xFF22D3EE),
        swatchAccent = Color(0xFF38BDF8),
        primaryLight = Color(0xFF0E7490),
        onPrimaryLight = Color(0xFFFFFFFF),
        primaryDark = Color(0xFF22D3EE),
        onPrimaryDark = Color(0xFF04181F),
        containerLight = Color(0xFFCFFAFE),
        onContainerLight = Color(0xFF063847),
        containerDark = Color(0xFF0D3847),
        onContainerDark = Color(0xFFCFFAFE),
        secondaryLight = Color(0xFF0369A1),
        secondaryDark = Color(0xFF38BDF8),
        bgLight = Color(0xFFF2FDFE),
        surfaceLowLight = Color(0xFFEAF9FC),
        surfaceContainerLight = Color(0xFFDFF3F7),
        surfaceHighLight = Color(0xFFD0ECF2),
        borderLight = Color(0xFFB8DFE8),
        textLight = Color(0xFF0B2229),
        textMutedLight = Color(0xFF425E66),
        bgDark = Color(0xFF081C24),
        surfaceDark = Color(0xFF0F2A36),
        surfaceLowDark = Color(0xFF0C232D),
        surfaceContainerDark = Color(0xFF163645),
        surfaceHighDark = Color(0xFF1E4456),
        borderDark = Color(0xFF265469),
        textDark = Color(0xFFF0FBFE),
        textMutedDark = Color(0xFFA8CBD6),
        bento1Dark = Color(0xFF22D3EE),
        bento1FgDark = Color(0xFF04181F),
        bento2Dark = Color(0xFF1E4456),
        bento2FgDark = Color(0xFFF0FBFE),
        bento3Dark = Color(0xFF163645),
        bento3FgDark = Color(0xFFF0FBFE),
        bento1Light = Color(0xFFCFFAFE),
        bento1FgLight = Color(0xFF063847),
        bento2Light = Color(0xFFE0F2FE),
        bento2FgLight = Color(0xFF0C4A6E),
        bento3Light = Color(0xFFCCFBF1),
        bento3FgLight = Color(0xFF134E4A),
        orb1 = Color(0xFF22D3EE),
        orb2 = Color(0xFF38BDF8),
        orb3 = Color(0xFF67E8F9)
    ),
    SUNSET_AMBER(
        numberLabel = "#07",
        label = "Sunset Amber",
        shortLabel = "Amber",
        assetKey = "sunset_amber",
        aliasClassName = ".LauncherAliasSunsetAmber",
        mascotDrawableRes = R.drawable.nawakai_mascot_sunset_amber,
        swatch = Color(0xFFFBBF24),
        swatchAccent = Color(0xFFF97316),
        primaryLight = Color(0xFFB45309),
        onPrimaryLight = Color(0xFFFFFFFF),
        primaryDark = Color(0xFFFBBF24),
        onPrimaryDark = Color(0xFF1F1004),
        containerLight = Color(0xFFFEF3C7),
        onContainerLight = Color(0xFF451A03),
        containerDark = Color(0xFF4A2506),
        onContainerDark = Color(0xFFFEF3C7),
        secondaryLight = Color(0xFFC2410C),
        secondaryDark = Color(0xFFFB923C),
        bgLight = Color(0xFFFFFBF2),
        surfaceLowLight = Color(0xFFFCF4E3),
        surfaceContainerLight = Color(0xFFF7EBD2),
        surfaceHighLight = Color(0xFFF0DFBC),
        borderLight = Color(0xFFE5CFA4),
        textLight = Color(0xFF261708),
        textMutedLight = Color(0xFF694D33),
        bgDark = Color(0xFF1E1108),
        surfaceDark = Color(0xFF2B1A0D),
        surfaceLowDark = Color(0xFF24150A),
        surfaceContainerDark = Color(0xFF382313),
        surfaceHighDark = Color(0xFF472D19),
        borderDark = Color(0xFF573820),
        textDark = Color(0xFFFFF9EF),
        textMutedDark = Color(0xFFD6BFA8),
        bento1Dark = Color(0xFFFBBF24),
        bento1FgDark = Color(0xFF1F1004),
        bento2Dark = Color(0xFF472D19),
        bento2FgDark = Color(0xFFFFF9EF),
        bento3Dark = Color(0xFF382313),
        bento3FgDark = Color(0xFFFFF9EF),
        bento1Light = Color(0xFFFEF3C7),
        bento1FgLight = Color(0xFF451A03),
        bento2Light = Color(0xFFFFEDD5),
        bento2FgLight = Color(0xFF431407),
        bento3Light = Color(0xFFFEF9C3),
        bento3FgLight = Color(0xFF422006),
        orb1 = Color(0xFFFBBF24),
        orb2 = Color(0xFFFB923C),
        orb3 = Color(0xFFFDE68A)
    ),
    CRIMSON_CORAL(
        numberLabel = "#08",
        label = "Crimson Coral",
        shortLabel = "Coral",
        assetKey = "crimson_coral",
        aliasClassName = ".LauncherAliasCrimsonCoral",
        mascotDrawableRes = R.drawable.nawakai_mascot_crimson_coral,
        swatch = Color(0xFFFB7185),
        swatchAccent = Color(0xFFF43F5E),
        primaryLight = Color(0xFFBE123C),
        onPrimaryLight = Color(0xFFFFFFFF),
        primaryDark = Color(0xFFFB7185),
        onPrimaryDark = Color(0xFF21070E),
        containerLight = Color(0xFFFFE4E6),
        onContainerLight = Color(0xFF4C0519),
        containerDark = Color(0xFF4F1322),
        onContainerDark = Color(0xFFFFE4E6),
        secondaryLight = Color(0xFFE11D48),
        secondaryDark = Color(0xFFF472B6),
        bgLight = Color(0xFFFFF5F6),
        surfaceLowLight = Color(0xFFFDEDF0),
        surfaceContainerLight = Color(0xFFF9E0E5),
        surfaceHighLight = Color(0xFFF4CFD6),
        borderLight = Color(0xFFE8BBC4),
        textLight = Color(0xFF240B11),
        textMutedLight = Color(0xFF6B3E47),
        bgDark = Color(0xFF210A10),
        surfaceDark = Color(0xFF2E1018),
        surfaceLowDark = Color(0xFF280D14),
        surfaceContainerDark = Color(0xFF3B1620),
        surfaceHighDark = Color(0xFF4A1D29),
        borderDark = Color(0xFF5C2534),
        textDark = Color(0xFFFFF4F6),
        textMutedDark = Color(0xFFD9B2BC),
        bento1Dark = Color(0xFFFB7185),
        bento1FgDark = Color(0xFF21070E),
        bento2Dark = Color(0xFF4A1D29),
        bento2FgDark = Color(0xFFFFF4F6),
        bento3Dark = Color(0xFF3B1620),
        bento3FgDark = Color(0xFFFFF4F6),
        bento1Light = Color(0xFFFFE4E6),
        bento1FgLight = Color(0xFF4C0519),
        bento2Light = Color(0xFFFCE7F3),
        bento2FgLight = Color(0xFF500724),
        bento3Light = Color(0xFFFEE2E2),
        bento3FgLight = Color(0xFF450A0A),
        orb1 = Color(0xFFFB7185),
        orb2 = Color(0xFFF472B6),
        orb3 = Color(0xFFFDA4AF)
    ),
    MONOCHROME_WHITE(
        numberLabel = "#09",
        label = "Mono Snow",
        shortLabel = "Snow",
        assetKey = "monochrome_white",
        aliasClassName = ".LauncherAliasMonochromeWhite",
        mascotDrawableRes = R.drawable.nawakai_mascot_monochrome_white,
        swatch = Color(0xFFE2E8F0),
        swatchAccent = Color(0xFF94A3B8),
        primaryLight = Color(0xFF1E2028),
        onPrimaryLight = Color(0xFFFFFFFF),
        primaryDark = Color(0xFFE2E8F0),
        onPrimaryDark = Color(0xFF0F172A),
        containerLight = Color(0xFFE2E8F0),
        onContainerLight = Color(0xFF0F172A),
        containerDark = Color(0xFF283042),
        onContainerDark = Color(0xFFF8FAFC),
        secondaryLight = Color(0xFF475569),
        secondaryDark = Color(0xFF94A3B8),
        bgLight = Color(0xFFF8FAFC),
        surfaceLowLight = Color(0xFFF1F5F9),
        surfaceContainerLight = Color(0xFFE5EBF3),
        surfaceHighLight = Color(0xFFD6E0EC),
        borderLight = Color(0xFFCBD5E1),
        textLight = Color(0xFF0F172A),
        textMutedLight = Color(0xFF475569),
        bgDark = Color(0xFF12151C),
        surfaceDark = Color(0xFF1A1E29),
        surfaceLowDark = Color(0xFF161A24),
        surfaceContainerDark = Color(0xFF222836),
        surfaceHighDark = Color(0xFF2C3445),
        borderDark = Color(0xFF364054),
        textDark = Color(0xFFF8FAFC),
        textMutedDark = Color(0xFFABB8CA),
        bento1Dark = Color(0xFFE2E8F0),
        bento1FgDark = Color(0xFF0F172A),
        bento2Dark = Color(0xFF2C3445),
        bento2FgDark = Color(0xFFF8FAFC),
        bento3Dark = Color(0xFF222836),
        bento3FgDark = Color(0xFFF8FAFC),
        bento1Light = Color(0xFFE2E8F0),
        bento1FgLight = Color(0xFF0F172A),
        bento2Light = Color(0xFFF1F5F9),
        bento2FgLight = Color(0xFF1E293B),
        bento3Light = Color(0xFFE5EBF3),
        bento3FgLight = Color(0xFF0F172A),
        orb1 = Color(0xFFE2E8F0),
        orb2 = Color(0xFF94A3B8),
        orb3 = Color(0xFFCBD5E1)
    ),
    MONOCHROME_DARK(
        numberLabel = "#10",
        label = "Mono Obsidian",
        shortLabel = "Obsidian",
        assetKey = "monochrome_dark",
        aliasClassName = ".LauncherAliasMonochromeDark",
        mascotDrawableRes = R.drawable.nawakai_mascot_monochrome_dark,
        swatch = Color(0xFFFFFFFF),
        swatchAccent = Color(0xFF71717A),
        primaryLight = Color(0xFF121318),
        onPrimaryLight = Color(0xFFFFFFFF),
        primaryDark = Color(0xFFFFFFFF),
        onPrimaryDark = Color(0xFF090A0D),
        containerLight = Color(0xFFE4E4E7),
        onContainerLight = Color(0xFF090A0D),
        containerDark = Color(0xFF27272A),
        onContainerDark = Color(0xFFFAFAFA),
        secondaryLight = Color(0xFF3F3F46),
        secondaryDark = Color(0xFFA1A1AA),
        bgLight = Color(0xFFF1F5F9),
        surfaceLowLight = Color(0xFFEAEFF5),
        surfaceContainerLight = Color(0xFFE2E8F0),
        surfaceHighLight = Color(0xFFD4DCE8),
        borderLight = Color(0xFFCBD5E1),
        textLight = Color(0xFF090A0D),
        textMutedLight = Color(0xFF474A54),
        bgDark = Color(0xFF0A0B0E),
        surfaceDark = Color(0xFF14151A),
        surfaceLowDark = Color(0xFF101116),
        surfaceContainerDark = Color(0xFF1C1D24),
        surfaceHighDark = Color(0xFF252630),
        borderDark = Color(0xFF2E303B),
        textDark = Color(0xFFFAFAFA),
        textMutedDark = Color(0xFFA8AAB3),
        bento1Dark = Color(0xFFFFFFFF),
        bento1FgDark = Color(0xFF090A0D),
        bento2Dark = Color(0xFF252630),
        bento2FgDark = Color(0xFFFAFAFA),
        bento3Dark = Color(0xFF1C1D24),
        bento3FgDark = Color(0xFFFAFAFA),
        bento1Light = Color(0xFFE4E4E7),
        bento1FgLight = Color(0xFF090A0D),
        bento2Light = Color(0xFFE2E8F0),
        bento2FgLight = Color(0xFF18181B),
        bento3Light = Color(0xFFF4F4F5),
        bento3FgLight = Color(0xFF18181B),
        orb1 = Color(0xFFFFFFFF),
        orb2 = Color(0xFFA1A1AA),
        orb3 = Color(0xFF71717A)
    ),
    HYPER_LAVENDER(
        numberLabel = "#11",
        label = "Hyper Lavender",
        shortLabel = "Lavender",
        assetKey = "hyper_lavender",
        aliasClassName = ".LauncherAliasHyperLavender",
        mascotDrawableRes = R.drawable.nawakai_mascot_hyper_lavender,
        swatch = Color(0xFFB78DF2),
        swatchAccent = Color(0xFF8B5CF6),
        primaryLight = Color(0xFF644BBF),
        onPrimaryLight = Color(0xFFFFFFFF),
        primaryDark = Color(0xFFB78DF2),
        onPrimaryDark = Color(0xFF140826),
        containerLight = Color(0xFFEDE9FE),
        onContainerLight = Color(0xFF241354),
        containerDark = Color(0xFF332066),
        onContainerDark = Color(0xFFF3EBFF),
        secondaryLight = Color(0xFF5B21B6),
        secondaryDark = Color(0xFFDDD6FE),
        bgLight = Color(0xFFFAF8FF),
        surfaceLowLight = Color(0xFFF3EEFD),
        surfaceContainerLight = Color(0xFFEBE2FB),
        surfaceHighLight = Color(0xFFE0D4F7),
        borderLight = Color(0xFFD5C4F2),
        textLight = Color(0xFF140B29),
        textMutedLight = Color(0xFF524478),
        bgDark = Color(0xFF0D0B14),
        surfaceDark = Color(0xFF171324),
        surfaceLowDark = Color(0xFF120F1D),
        surfaceContainerDark = Color(0xFF211C33),
        surfaceHighDark = Color(0xFF2D2645),
        borderDark = Color(0xFF382F54),
        textDark = Color(0xFFF7F4FD),
        textMutedDark = Color(0xFFBDB2D9),
        bento1Dark = Color(0xFFB78DF2),
        bento1FgDark = Color(0xFF140826),
        bento2Dark = Color(0xFF2D2645),
        bento2FgDark = Color(0xFFF7F4FD),
        bento3Dark = Color(0xFF211C33),
        bento3FgDark = Color(0xFFF7F4FD),
        bento1Light = Color(0xFFEDE9FE),
        bento1FgLight = Color(0xFF241354),
        bento2Light = Color(0xFFF5F3FF),
        bento2FgLight = Color(0xFF2E1065),
        bento3Light = Color(0xFFE0E7FF),
        bento3FgLight = Color(0xFF1E1B4B),
        orb1 = Color(0xFFB78DF2),
        orb2 = Color(0xFF8B5CF6),
        orb3 = Color(0xFFDDD6FE)
    ),
    CETACEAN_INDIGO(
        numberLabel = "#12",
        label = "Cetacean Indigo",
        shortLabel = "Indigo",
        assetKey = "cetacean_indigo",
        aliasClassName = ".LauncherAliasCetaceanIndigo",
        mascotDrawableRes = R.drawable.nawakai_mascot_cetacean_indigo,
        swatch = Color(0xFF6863F2),
        swatchAccent = Color(0xFF818CF8),
        primaryLight = Color(0xFF4630D9),
        onPrimaryLight = Color(0xFFFFFFFF),
        primaryDark = Color(0xFF8C88FF),
        onPrimaryDark = Color(0xFF080438),
        containerLight = Color(0xFFE8E7FF),
        onContainerLight = Color(0xFF170E63),
        containerDark = Color(0xFF1F166E),
        onContainerDark = Color(0xFFECEBFF),
        secondaryLight = Color(0xFF4F46E5),
        secondaryDark = Color(0xFFA5B4FC),
        bgLight = Color(0xFFF6F6FF),
        surfaceLowLight = Color(0xFFEEEEFE),
        surfaceContainerLight = Color(0xFFE3E2FC),
        surfaceHighLight = Color(0xFFD6D4FA),
        borderLight = Color(0xFFC5C2F2),
        textLight = Color(0xFF0D0A33),
        textMutedLight = Color(0xFF46427A),
        bgDark = Color(0xFF04031C),
        surfaceDark = Color(0xFF0B0930),
        surfaceLowDark = Color(0xFF080626),
        surfaceContainerDark = Color(0xFF141145),
        surfaceHighDark = Color(0xFF1D195E),
        borderDark = Color(0xFF272273),
        textDark = Color(0xFFF2F1FF),
        textMutedDark = Color(0xFFB3B0E6),
        bento1Dark = Color(0xFF8C88FF),
        bento1FgDark = Color(0xFF080438),
        bento2Dark = Color(0xFF1D195E),
        bento2FgDark = Color(0xFFF2F1FF),
        bento3Dark = Color(0xFF141145),
        bento3FgDark = Color(0xFFF2F1FF),
        bento1Light = Color(0xFFE8E7FF),
        bento1FgLight = Color(0xFF170E63),
        bento2Light = Color(0xFFE0E7FF),
        bento2FgLight = Color(0xFF1E1B4B),
        bento3Light = Color(0xFFF3E8FF),
        bento3FgLight = Color(0xFF3B0764),
        orb1 = Color(0xFF6863F2),
        orb2 = Color(0xFF818CF8),
        orb3 = Color(0xFFA5B4FC)
    ),
    GOLDENROD_BRONZE(
        numberLabel = "#13",
        label = "Goldenrod Bronze",
        shortLabel = "Bronze",
        assetKey = "goldenrod_bronze",
        aliasClassName = ".LauncherAliasGoldenrodBronze",
        mascotDrawableRes = R.drawable.nawakai_mascot_goldenrod_bronze,
        swatch = Color(0xFFD9A407),
        swatchAccent = Color(0xFFBF800A),
        primaryLight = Color(0xFF925B05),
        onPrimaryLight = Color(0xFFFFFFFF),
        primaryDark = Color(0xFFD9A407),
        onPrimaryDark = Color(0xFF171002),
        containerLight = Color(0xFFFEF0C7),
        onContainerLight = Color(0xFF3D2402),
        containerDark = Color(0xFF422C05),
        onContainerDark = Color(0xFFFEF0C7),
        secondaryLight = Color(0xFF854D0E),
        secondaryDark = Color(0xFFD9BD8B),
        bgLight = Color(0xFFFCF9F2),
        surfaceLowLight = Color(0xFFF7F0E3),
        surfaceContainerLight = Color(0xFFEFE3CE),
        surfaceHighLight = Color(0xFFE4D4B4),
        borderLight = Color(0xFFD9C5A0),
        textLight = Color(0xFF211707),
        textMutedLight = Color(0xFF614E30),
        bgDark = Color(0xFF1C1204),
        surfaceDark = Color(0xFF261A08),
        surfaceLowDark = Color(0xFF211606),
        surfaceContainerDark = Color(0xFF31230D),
        surfaceHighDark = Color(0xFF3E2D13),
        borderDark = Color(0xFF4D3819),
        textDark = Color(0xFFFFF8EC),
        textMutedDark = Color(0xFFD4C19E),
        bento1Dark = Color(0xFFD9A407),
        bento1FgDark = Color(0xFF1F1402),
        bento2Dark = Color(0xFF3E2D13),
        bento2FgDark = Color(0xFFFFF8EC),
        bento3Dark = Color(0xFF31230D),
        bento3FgDark = Color(0xFFFFF8EC),
        bento1Light = Color(0xFFFEF0C7),
        bento1FgLight = Color(0xFF3D2402),
        bento2Light = Color(0xFFFAECD2),
        bento2FgLight = Color(0xFF452A04),
        bento3Light = Color(0xFFFEF3C7),
        bento3FgLight = Color(0xFF523205),
        orb1 = Color(0xFFD9A407),
        orb2 = Color(0xFFBF800A),
        orb3 = Color(0xFFD9BD8B)
    ),
    DINAMIS(
        numberLabel = "Auto",
        label = "Material You Dinamis",
        shortLabel = "Dinamis",
        assetKey = "aurora_signature",
        aliasClassName = ".LauncherAliasMaterialYou",
        mascotDrawableRes = R.drawable.nawakai_mascot_aurora_signature,
        swatch = Color(0xFF7B61FF),
        swatchAccent = Color(0xFFF472B6),
        primaryLight = Color(0xFF5E45DB),
        onPrimaryLight = Color(0xFFFFFFFF),
        primaryDark = Color(0xFFB7A6FF),
        onPrimaryDark = Color(0xFF130B2E),
        containerLight = Color(0xFFEBE7FF),
        onContainerLight = Color(0xFF1F1259),
        containerDark = Color(0xFF291D66),
        onContainerDark = Color(0xFFEDE9FF),
        secondaryLight = Color(0xFF4338CA),
        secondaryDark = Color(0xFFC084FC),
        bgLight = Color(0xFFFAF9FF),
        surfaceLowLight = Color(0xFFF2F0FC),
        surfaceContainerLight = Color(0xFFE9E5F7),
        surfaceHighLight = Color(0xFFDDD8F0),
        borderLight = Color(0xFFCCC4E6),
        textLight = Color(0xFF141126),
        textMutedLight = Color(0xFF534C70),
        bgDark = Color(0xFF0E0D17),
        surfaceDark = Color(0xFF171624),
        surfaceLowDark = Color(0xFF13121F),
        surfaceContainerDark = Color(0xFF211F33),
        surfaceHighDark = Color(0xFF2C2942),
        borderDark = Color(0xFF383454),
        textDark = Color(0xFFF6F5FC),
        textMutedDark = Color(0xFFBAB6D4),
        bento1Dark = Color(0xFFB7A6FF),
        bento1FgDark = Color(0xFF130B2E),
        bento2Dark = Color(0xFF2C2942),
        bento2FgDark = Color(0xFFF6F5FC),
        bento3Dark = Color(0xFF211F33),
        bento3FgDark = Color(0xFFF6F5FC),
        bento1Light = Color(0xFFEBE7FF),
        bento1FgLight = Color(0xFF1F1259),
        bento2Light = Color(0xFFF3E8FF),
        bento2FgLight = Color(0xFF3B0764),
        bento3Light = Color(0xFFE0E7FF),
        bento3FgLight = Color(0xFF1E1B4B),
        orb1 = Color(0xFFB7A6FF),
        orb2 = Color(0xFFF472B6),
        orb3 = Color(0xFF60A5FA)
    );

    companion object {
        val core13: List<NawakLauncherPalette>
            get() = entries.filter { it != DINAMIS }

        fun fromStoredName(raw: String?): NawakLauncherPalette {
            if (raw.isNullOrBlank()) return AURORA_SIGNATURE
            return when (raw.trim().uppercase()) {
                "NEBULA_LAVENDER" -> HYPER_LAVENDER
                "DEEP_INDIGO" -> CETACEAN_INDIGO
                "GOLDEN_AMBER" -> GOLDENROD_BRONZE
                else -> entries.firstOrNull {
                    it.name.equals(raw, true) || it.assetKey.equals(raw, true)
                } ?: AURORA_SIGNATURE
            }
        }
    }
}

@Immutable
data class NawakDensityMetrics(
    val density: DisplayDensity,
    val messageSpacing: Dp,
    val cardPadding: Dp,
    val sectionSpacing: Dp,
    val composerOuterPadding: Dp,
    val composerInnerPadding: Dp,
    val listItemVerticalPadding: Dp,
    val bubbleCorner: Dp,
    val groupedOuterCorner: Dp,
    val groupedInnerCorner: Dp
)

fun densityMetricsFor(density: DisplayDensity): NawakDensityMetrics = when (density) {
    DisplayDensity.COMFORTABLE -> NawakDensityMetrics(
        density = DisplayDensity.COMFORTABLE,
        messageSpacing = 16.dp,
        cardPadding = 16.dp,
        sectionSpacing = 14.dp,
        composerOuterPadding = 14.dp,
        composerInnerPadding = 12.dp,
        listItemVerticalPadding = 14.dp,
        bubbleCorner = 24.dp,
        groupedOuterCorner = 24.dp,
        groupedInnerCorner = 10.dp
    )
    DisplayDensity.COMPACT -> NawakDensityMetrics(
        density = DisplayDensity.COMPACT,
        messageSpacing = 10.dp,
        cardPadding = 12.dp,
        sectionSpacing = 10.dp,
        composerOuterPadding = 10.dp,
        composerInnerPadding = 8.dp,
        listItemVerticalPadding = 10.dp,
        bubbleCorner = 18.dp,
        groupedOuterCorner = 20.dp,
        groupedInnerCorner = 8.dp
    )
}

@Immutable
data class NawakExtendedColors(
    val isDark: Boolean,
    val surfaceStyle: NawakSurfaceStyle,
    val displayDensity: DisplayDensity,
    val density: NawakDensityMetrics,
    val palette: NawakLauncherPalette,
    val glassAlpha: Float,
    val bento1: Color,
    val bento1Fg: Color,
    val bento2: Color,
    val bento2Fg: Color,
    val bento3: Color,
    val bento3Fg: Color,
    val orb1: Color,
    val orb2: Color,
    val orb3: Color,
    val cardBorder: Color,
    val success: Color
)

val LocalNawakColors = staticCompositionLocalOf {
    val p = NawakLauncherPalette.AURORA_SIGNATURE
    NawakExtendedColors(
        isDark = true,
        surfaceStyle = NawakSurfaceStyle.KACA,
        displayDensity = DisplayDensity.COMFORTABLE,
        density = densityMetricsFor(DisplayDensity.COMFORTABLE),
        palette = p,
        glassAlpha = 0.88f,
        bento1 = p.bento1Dark,
        bento1Fg = p.bento1FgDark,
        bento2 = p.bento2Dark,
        bento2Fg = p.bento2FgDark,
        bento3 = p.bento3Dark,
        bento3Fg = p.bento3FgDark,
        orb1 = p.orb1,
        orb2 = p.orb2,
        orb3 = p.orb3,
        cardBorder = p.borderDark,
        success = Color(0xFF34D399)
    )
}

private fun linearizeChannel(c: Float): Double {
    val d = c.toDouble()
    return if (d <= 0.03928) d / 12.92 else ((d + 0.055) / 1.055).pow(2.4)
}

fun relativeLuminance(color: Color): Double =
    0.2126 * linearizeChannel(color.red) +
        0.7152 * linearizeChannel(color.green) +
        0.0722 * linearizeChannel(color.blue)

fun wcagContrastRatio(fg: Color, bg: Color): Double {
    val l1 = relativeLuminance(fg)
    val l2 = relativeLuminance(bg)
    val lighter = max(l1, l2)
    val darker = min(l1, l2)
    return (lighter + 0.05) / (darker + 0.05)
}

private fun buildLightScheme(palette: NawakLauncherPalette): ColorScheme {
    return lightColorScheme(
        primary = palette.primaryLight,
        onPrimary = palette.onPrimaryLight,
        primaryContainer = palette.containerLight,
        onPrimaryContainer = palette.onContainerLight,
        secondary = palette.secondaryLight,
        onSecondary = Color.White,
        secondaryContainer = palette.surfaceContainerLight,
        onSecondaryContainer = palette.onContainerLight,
        tertiary = palette.bento3FgLight,
        onTertiary = Color.White,
        tertiaryContainer = palette.bento3Light,
        onTertiaryContainer = palette.bento3FgLight,
        background = palette.bgLight,
        onBackground = palette.textLight,
        surface = Color(0xFFFFFFFF),
        onSurface = palette.textLight,
        surfaceVariant = palette.surfaceContainerLight,
        onSurfaceVariant = palette.textMutedLight,
        outline = palette.textMutedLight,
        outlineVariant = palette.borderLight,
        error = Color(0xFFB91C1C),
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
        onSecondary = palette.onPrimaryDark,
        secondaryContainer = palette.surfaceContainerDark,
        onSecondaryContainer = palette.textDark,
        tertiary = palette.orb3,
        onTertiary = palette.bgDark,
        tertiaryContainer = palette.surfaceHighDark,
        onTertiaryContainer = palette.textDark,
        background = palette.bgDark,
        onBackground = palette.textDark,
        surface = palette.surfaceDark,
        onSurface = palette.textDark,
        surfaceVariant = palette.surfaceContainerDark,
        onSurfaceVariant = palette.textMutedDark,
        outline = palette.textMutedDark,
        outlineVariant = palette.borderDark,
        error = Color(0xFFFCA5A5),
        onError = Color(0xFF450A0A),
        surfaceContainerLowest = palette.bgDark,
        surfaceContainerLow = palette.surfaceLowDark,
        surfaceContainer = palette.surfaceContainerDark,
        surfaceContainerHigh = palette.surfaceHighDark,
        surfaceContainerHighest = palette.borderDark
    )
}

val NawakTypography = Typography(
    displaySmall = TextStyle(fontSize = 30.sp, lineHeight = 36.sp, fontWeight = FontWeight.Bold, letterSpacing = (-0.4).sp),
    headlineLarge = TextStyle(fontSize = 26.sp, lineHeight = 32.sp, fontWeight = FontWeight.Bold, letterSpacing = (-0.3).sp),
    headlineMedium = TextStyle(fontSize = 22.sp, lineHeight = 28.sp, fontWeight = FontWeight.Bold, letterSpacing = (-0.2).sp),
    titleLarge = TextStyle(fontSize = 18.sp, lineHeight = 24.sp, fontWeight = FontWeight.SemiBold),
    titleMedium = TextStyle(fontSize = 16.sp, lineHeight = 22.sp, fontWeight = FontWeight.SemiBold),
    titleSmall = TextStyle(fontSize = 14.sp, lineHeight = 20.sp, fontWeight = FontWeight.SemiBold),
    bodyLarge = TextStyle(fontSize = 15.sp, lineHeight = 22.sp, fontWeight = FontWeight.Normal),
    bodyMedium = TextStyle(fontSize = 14.sp, lineHeight = 20.sp, fontWeight = FontWeight.Normal),
    bodySmall = TextStyle(fontSize = 12.sp, lineHeight = 16.sp, fontWeight = FontWeight.Normal),
    labelLarge = TextStyle(fontSize = 13.sp, lineHeight = 18.sp, fontWeight = FontWeight.SemiBold),
    labelMedium = TextStyle(fontSize = 12.sp, lineHeight = 16.sp, fontWeight = FontWeight.Medium),
    labelSmall = TextStyle(fontSize = 11.sp, lineHeight = 14.sp, fontWeight = FontWeight.Medium)
)

@Composable
fun NawakTheme(
    themeMode: NawakThemeMode = NawakThemeMode.DARK,
    palette: NawakLauncherPalette = NawakLauncherPalette.AURORA_SIGNATURE,
    surfaceStyle: NawakSurfaceStyle = NawakSurfaceStyle.KACA,
    displayDensity: DisplayDensity = DisplayDensity.COMFORTABLE,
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

    val extended = NawakExtendedColors(
        isDark = useDark,
        surfaceStyle = surfaceStyle,
        displayDensity = displayDensity,
        density = densityMetricsFor(displayDensity),
        palette = palette,
        glassAlpha = if (surfaceStyle == NawakSurfaceStyle.KACA) 0.90f else 1.0f,
        bento1 = if (useDark) palette.bento1Dark else palette.bento1Light,
        bento1Fg = if (useDark) palette.bento1FgDark else palette.bento1FgLight,
        bento2 = if (useDark) palette.bento2Dark else palette.bento2Light,
        bento2Fg = if (useDark) palette.bento2FgDark else palette.bento2FgLight,
        bento3 = if (useDark) palette.bento3Dark else palette.bento3Light,
        bento3Fg = if (useDark) palette.bento3FgDark else palette.bento3FgLight,
        orb1 = palette.orb1,
        orb2 = palette.orb2,
        orb3 = palette.orb3,
        cardBorder = if (useDark) palette.borderDark else palette.borderLight,
        success = if (useDark) Color(0xFF34D399) else Color(0xFF047857)
    )

    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val activity = view.context as? Activity
            activity?.window?.let { window ->
                @Suppress("DEPRECATION")
                window.statusBarColor = Color.Transparent.toArgb()
                @Suppress("DEPRECATION")
                window.navigationBarColor = Color.Transparent.toArgb()
                WindowCompat.getInsetsController(window, view).apply {
                    isAppearanceLightStatusBars = !useDark
                    isAppearanceLightNavigationBars = !useDark
                }
            }
        }
    }

    CompositionLocalProvider(LocalNawakColors provides extended) {
        MaterialTheme(
            colorScheme = scheme,
            typography = NawakTypography,
            shapes = NawakShapes,
            content = content
        )
    }
}
