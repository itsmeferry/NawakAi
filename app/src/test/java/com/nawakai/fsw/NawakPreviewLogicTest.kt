package com.nawakai.fsw

import androidx.compose.ui.graphics.Color
import com.nawakai.fsw.state.AgentPersona
import com.nawakai.fsw.state.BottomSwitchMode
import com.nawakai.fsw.state.DisplayDensity
import com.nawakai.fsw.state.DockDestination
import com.nawakai.fsw.state.FlowGenerateKind
import com.nawakai.fsw.state.HistoryFilter
import com.nawakai.fsw.state.LanguageCode
import com.nawakai.fsw.state.NawakCoreMode
import com.nawakai.fsw.state.NawakDestination
import com.nawakai.fsw.state.NawakExpression
import com.nawakai.fsw.state.NawakPreviewDefaults
import com.nawakai.fsw.state.NawakWindowSizeClass
import com.nawakai.fsw.state.StudioAgentMode
import com.nawakai.fsw.state.VoiceOrbThemePreset
import com.nawakai.fsw.state.classifyWindowWidthDp
import com.nawakai.fsw.state.filterConversations
import com.nawakai.fsw.state.stringsFor
import com.nawakai.fsw.theme.NawakLauncherPalette
import com.nawakai.fsw.theme.densityMetricsFor
import com.nawakai.fsw.theme.wcagContrastRatio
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
    fun coreModesAndFlowKinds_matchUnifiedThreeModeArchitecture() {
        assertEquals(
            listOf(NawakCoreMode.NGOBROL, NawakCoreMode.STUDIO, NawakCoreMode.LIVE),
            NawakCoreMode.entries
        )
        assertEquals(
            listOf(FlowGenerateKind.IMAGE, FlowGenerateKind.VIDEO, FlowGenerateKind.PDF),
            FlowGenerateKind.entries
        )
        assertEquals(listOf(BottomSwitchMode.OBROLAN, BottomSwitchMode.STUDIO), BottomSwitchMode.entries)
    }

    @Test
    fun destinations_excludeOmniBrainAndIncludeUnifiedScreens() {
        assertEquals(8, NawakDestination.entries.size)
        assertTrue(NawakDestination.entries.contains(NawakDestination.HOME))
        assertTrue(NawakDestination.entries.contains(NawakDestination.OBROLAN))
        assertTrue(NawakDestination.entries.contains(NawakDestination.STUDIO))
        assertTrue(NawakDestination.entries.contains(NawakDestination.WORKSPACE))
        assertTrue(NawakDestination.entries.contains(NawakDestination.EXPLORE_SKILLS))
        assertTrue(NawakDestination.entries.contains(NawakDestination.HISTORY))
        assertTrue(NawakDestination.entries.contains(NawakDestination.SETTINGS))
        assertTrue(NawakDestination.entries.contains(NawakDestination.PROFILE))
    }

    @Test
    fun dockDestination_enforcesTwoToFiveItemBounds() {
        assertEquals(4, DockDestination.defaultDock.size)
        assertEquals(DockDestination.defaultDock, DockDestination.fromIds(listOf("home")))
        assertEquals(
            DockDestination.defaultDock,
            DockDestination.fromIds(listOf("home", "obrolan", "studio", "workspace", "explore_skills", "settings"))
        )
        assertEquals(
            listOf(DockDestination.HOME, DockDestination.STUDIO, DockDestination.SETTINGS),
            DockDestination.fromIds(listOf("home", "studio", "settings"))
        )
    }

    @Test
    fun agentPersonasAndStudioModes_matchSpec() {
        assertEquals(4, AgentPersona.entries.size)
        assertEquals(AgentPersona.STUDIO_3X, AgentPersona.fromId("studio-3x"))
        assertEquals(3, StudioAgentMode.entries.size)
        assertEquals(StudioAgentMode.PLAN, StudioAgentMode.fromId("plan"))
        assertEquals(StudioAgentMode.MAX, StudioAgentMode.fromId("max"))
    }

    @Test
    fun launcherPalettes_include13CoreAndDynamicPlusLegacyMigration() {
        assertEquals(14, NawakLauncherPalette.entries.size)
        assertEquals(13, NawakLauncherPalette.core13.size)
        assertEquals(NawakLauncherPalette.HYPER_LAVENDER, NawakLauncherPalette.fromStoredName("NEBULA_LAVENDER"))
        assertEquals(NawakLauncherPalette.CETACEAN_INDIGO, NawakLauncherPalette.fromStoredName("DEEP_INDIGO"))
        assertEquals(NawakLauncherPalette.GOLDENROD_BRONZE, NawakLauncherPalette.fromStoredName("GOLDEN_AMBER"))
        assertEquals(NawakLauncherPalette.AURORA_SIGNATURE, NawakLauncherPalette.fromStoredName("aurora_signature"))
    }

    @Test
    fun allFourteenPalettes_satisfyWcagAaContrastInLightAndDark() {
        NawakLauncherPalette.entries.forEach { p ->
            assertTrue(
                "${p.name} textLight/bgLight < 4.5",
                wcagContrastRatio(p.textLight, p.bgLight) >= 4.5
            )
            assertTrue(
                "${p.name} textMutedLight/surfaceContainerLight < 4.5",
                wcagContrastRatio(p.textMutedLight, p.surfaceContainerLight) >= 4.5
            )
            assertTrue(
                "${p.name} onPrimaryLight/primaryLight < 4.5",
                wcagContrastRatio(p.onPrimaryLight, p.primaryLight) >= 4.5
            )
            assertTrue(
                "${p.name} onContainerLight/containerLight < 4.5",
                wcagContrastRatio(p.onContainerLight, p.containerLight) >= 4.5
            )
            assertTrue(
                "${p.name} textDark/bgDark < 4.5",
                wcagContrastRatio(p.textDark, p.bgDark) >= 4.5
            )
            assertTrue(
                "${p.name} textMutedDark/surfaceContainerDark < 4.5",
                wcagContrastRatio(p.textMutedDark, p.surfaceContainerDark) >= 4.5
            )
            assertTrue(
                "${p.name} onPrimaryDark/primaryDark < 4.5",
                wcagContrastRatio(p.onPrimaryDark, p.primaryDark) >= 4.5
            )
            assertTrue(
                "${p.name} onContainerDark/containerDark < 4.5",
                wcagContrastRatio(p.onContainerDark, p.containerDark) >= 4.5
            )
            assertTrue(
                "${p.name} secondaryLight/white < 4.5",
                wcagContrastRatio(Color.White, p.secondaryLight) >= 4.5
            )
        }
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
        assertEquals(2, pinned.size)
        assertEquals("conv-launch", pinned[0].id)
        val studioMatch = filterConversations(sample, "nawakstudio", HistoryFilter.SEMUA)
        assertEquals(1, studioMatch.size)
        assertEquals("conv-studio-3x", studioMatch[0].id)
    }

    @Test
    fun localization_supportsIdEnJv() {
        assertEquals("Umum", stringsFor(LanguageCode.ID).settingsTitle)
        assertEquals("General", stringsFor(LanguageCode.EN).settingsTitle)
        assertEquals("Setelan", stringsFor(LanguageCode.JV).settingsTitle)
    }

    @Test
    fun apkUpdater_comparesSemverProperly() {
        assertEquals("0.4.0", NawakApkUpdater.normalizeVersionTag("v0.4.0"))
        assertEquals(1, NawakApkUpdater.compareVersions("0.3.2", "v0.4.0"))
        assertEquals(0, NawakApkUpdater.compareVersions("0.4.0", "v0.4.0"))
        assertEquals(-1, NawakApkUpdater.compareVersions("0.4.1", "v0.4.0"))
    }

    @Test
    fun omniBrainRelayConfig_usesExpectedEndpointTimeoutsAndParsers() {
        assertEquals(
            "https://omniroute-app-production-0845945b.up.railway.app/v1",
            OmniBrainCore.RELAY_BASE_URL
        )
        assertEquals("gemini/gemini-2.5-flash", OmniBrainCore.RELAY_DEFAULT_MODEL)
        assertEquals(45_000, OmniBrainCore.RELAY_CONNECT_TIMEOUT_MS)
        assertEquals(45_000, OmniBrainCore.RELAY_READ_TIMEOUT_MS)
        assertEquals(
            "https://example.com/v1",
            OmniBrainCore.normalizeOpenAiV1Base("https://example.com/")
        )
        assertEquals(
            "https://example.com/v1",
            OmniBrainCore.normalizeOpenAiV1Base("example.com/v1/")
        )
        val extracted = OmniBrainCore.extractJsonObjectString("Hasil:\n```json\n{\"ok\":true}\n```")
        assertEquals("{\"ok\":true}", extracted)
        val pdfHeader = String(OmniBrainCore.buildMinimalPdfBytes("Tes", listOf("Baris 1")), Charsets.US_ASCII)
        assertTrue(pdfHeader.startsWith("%PDF-1.4"))
        assertTrue(NawakApiClient.resolveCandidateUrls(NawakPreviewDefaults.DEFAULT_SERVER_URL, false, "").isEmpty())
    }

    @Test
    fun flowMediaFallbacks_generatePollinationsUrlAndFriendlyVideoNotice() {
        val imageUrl = OmniBrainCore.buildPollinationsImageUrl("kucing lucu")
        assertEquals(
            "https://image.pollinations.ai/prompt/kucing%20lucu?width=1024&height=1024&nologo=true",
            imageUrl
        )

        val imgFallback = OmniBrainCore.buildPollinationsFallbackResponse("sunset bali")
        assertTrue(imgFallback.ok)
        assertEquals("image", imgFallback.kind)
        assertEquals(
            "https://image.pollinations.ai/prompt/sunset%20bali?width=1024&height=1024&nologo=true",
            imgFallback.media?.url
        )

        val videoNotice = OmniBrainCore.buildVideoBillingNoticeResponse()
        assertTrue(videoNotice.ok)
        assertEquals("video", videoNotice.kind)
        assertEquals(null, videoNotice.media)
        assertTrue(!videoNotice.summary.contains("404"))
        assertTrue(videoNotice.groundingSources.any { it.uri == "https://flow.google.com" })
    }

    @Test
    fun displayDensity_mapsComfortableAndCompactMetrics() {
        assertEquals(DisplayDensity.COMFORTABLE, DisplayDensity.fromId(null))
        assertEquals(DisplayDensity.COMPACT, DisplayDensity.fromId("compact"))
        val comf = densityMetricsFor(DisplayDensity.COMFORTABLE)
        val comp = densityMetricsFor(DisplayDensity.COMPACT)
        assertTrue(comf.messageSpacing > comp.messageSpacing)
        assertTrue(comf.cardPadding > comp.cardPadding)
    }
}
