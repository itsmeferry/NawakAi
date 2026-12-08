package com.nawakai.fsw

import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import com.nawakai.fsw.theme.NawakLauncherPalette

/**
 * Dynamically toggles the Android adaptive launcher icon across all 13 official
 * NawakAi-Launcher-W-v3 palettes plus Material You Wallpaper Dynamic.
 * Never kills the active UI process (PackageManager.DONT_KILL_APP).
 */
object NawakAiIconSwitcher {
    private val ALL_ALIASES = listOf(
        ".LauncherAliasMaterialYou",
        ".LauncherAliasAuroraLight",
        ".LauncherAliasMaterialBlue",
        ".LauncherAliasElectricViolet",
        ".LauncherAliasEmeraldMint",
        ".LauncherAliasOceanTeal",
        ".LauncherAliasSunsetAmber",
        ".LauncherAliasCrimsonCoral",
        ".LauncherAliasMonochromeWhite",
        ".LauncherAliasMonochromeDark",
        ".LauncherAliasHyperLavender",
        ".LauncherAliasCetaceanIndigo",
        ".LauncherAliasGoldenrodBronze"
    )

    fun applyTheme(context: Context, selected: NawakLauncherPalette): Boolean {
        return runCatching {
            val pm = context.packageManager
            val pkg = context.packageName
            val targetAlias = selected.aliasClassName

            val mainComp = ComponentName(pkg, "$pkg.MainActivity")
            val mainState = if (targetAlias == null) {
                PackageManager.COMPONENT_ENABLED_STATE_ENABLED
            } else {
                PackageManager.COMPONENT_ENABLED_STATE_DISABLED
            }
            pm.setComponentEnabledSetting(mainComp, mainState, PackageManager.DONT_KILL_APP)

            ALL_ALIASES.forEach { alias ->
                val comp = ComponentName(pkg, "$pkg$alias")
                val state = if (alias == targetAlias) {
                    PackageManager.COMPONENT_ENABLED_STATE_ENABLED
                } else {
                    PackageManager.COMPONENT_ENABLED_STATE_DISABLED
                }
                pm.setComponentEnabledSetting(comp, state, PackageManager.DONT_KILL_APP)
            }
            true
        }.getOrDefault(false)
    }
}
