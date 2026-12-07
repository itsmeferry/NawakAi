package com.nawakai.fsw

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class NawakPreviewLogicTest {
    @Test
    fun classifyWindowWidthDp_matchesAdaptiveBreakpoints() {
        assertEquals(NawakWindowSizeClass.COMPACT, classifyWindowWidthDp(360f))
        assertEquals(NawakWindowSizeClass.COMPACT, classifyWindowWidthDp(599.9f))
        assertEquals(NawakWindowSizeClass.MEDIUM, classifyWindowWidthDp(600f))
        assertEquals(NawakWindowSizeClass.MEDIUM, classifyWindowWidthDp(839.9f))
        assertEquals(NawakWindowSizeClass.EXPANDED, classifyWindowWidthDp(840f))
        assertEquals(NawakWindowSizeClass.EXPANDED, classifyWindowWidthDp(1280f))
    }

    @Test
    fun bottomSwitcher_hasExactlyTwoOptions() {
        assertEquals(listOf(BottomSwitchMode.OBROLAN, BottomSwitchMode.STUDIO), BottomSwitchMode.entries)
    }

    @Test
    fun navigationDrawer_hasSevenOfficialDestinations() {
        assertEquals(7, NawakDestination.entries.size)
        assertTrue(NawakDestination.entries.contains(NawakDestination.STUDIO))
        assertTrue(NawakDestination.entries.contains(NawakDestination.OMNIBRAIN))
    }

    @Test
    fun launcherPalettes_includeAllOfficialV3AndMigrateLegacyNames() {
        assertEquals(14, NawakLauncherPalette.entries.size)
        assertEquals(NawakLauncherPalette.HYPER_LAVENDER, NawakLauncherPalette.fromStoredName("NEBULA_LAVENDER"))
        assertEquals(NawakLauncherPalette.CETACEAN_INDIGO, NawakLauncherPalette.fromStoredName("DEEP_INDIGO"))
        assertEquals(NawakLauncherPalette.GOLDENROD_BRONZE, NawakLauncherPalette.fromStoredName("GOLDEN_AMBER"))
        assertEquals(NawakLauncherPalette.AURORA_SIGNATURE, NawakLauncherPalette.fromStoredName("aurora_signature"))
    }

    @Test
    fun expressionsAndOrbThemes_haveExpectedV3Counts() {
        assertEquals(12, NawakExpression.selectables.size)
        assertEquals(NawakExpression.HOPEFUL, NawakExpression.fromId("hopeful"))
        assertEquals(5, VoiceOrbThemePreset.entries.size)
        assertEquals(VoiceOrbThemePreset.NEON_NEBULA, VoiceOrbThemePreset.fromId("neonNebula"))
    }

    @Test
    fun filterConversations_searchesAndFiltersProperly() {
        val sample = NawakPreviewDefaults.initialConversations()
        val pinned = filterConversations(sample, "", HistoryFilter.PIN)
        assertEquals(1, pinned.size)
        assertEquals("conv-launch", pinned[0].id)

        val omni = filterConversations(sample, "omniroute", HistoryFilter.SEMUA)
        assertEquals(1, omni.size)
        assertEquals("conv-omni", omni[0].id)
    }

    @Test
    fun localization_supportsIdEnJv() {
        assertEquals("Pengaturan", stringsFor(LanguageCode.ID).settingsTitle)
        assertEquals("Settings", stringsFor(LanguageCode.EN).settingsTitle)
        assertEquals("Setelan", stringsFor(LanguageCode.JV).settingsTitle)
    }

    @Test
    fun apkUpdater_comparesSemverProperly() {
        assertEquals("0.3.1", NawakApkUpdater.normalizeVersionTag("v0.3.1"))
        assertEquals(1, NawakApkUpdater.compareVersions("0.3.0", "v0.3.1"))
        assertEquals(0, NawakApkUpdater.compareVersions("0.3.1", "v0.3.1"))
        assertEquals(-1, NawakApkUpdater.compareVersions("0.3.2", "v0.3.1"))
    }
}
