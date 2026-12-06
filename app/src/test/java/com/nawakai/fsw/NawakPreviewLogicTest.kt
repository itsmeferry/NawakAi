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
        assertEquals("0.2.3", NawakApkUpdater.normalizeVersionTag("v0.2.3"))
        assertEquals(1, NawakApkUpdater.compareVersions("0.2.2", "v0.2.3"))
        assertEquals(0, NawakApkUpdater.compareVersions("0.2.3", "v0.2.3"))
        assertEquals(-1, NawakApkUpdater.compareVersions("0.3.0", "v0.2.3"))
    }
}
