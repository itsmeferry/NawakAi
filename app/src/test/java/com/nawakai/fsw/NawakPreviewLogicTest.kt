package com.nawakai.fsw

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class NawakPreviewLogicTest {

    @Test
    fun classifyWindowWidthDp_matchesApprovedBreakpoints() {
        assertEquals(NawakWindowSizeClass.COMPACT, classifyWindowWidthDp(360f))
        assertEquals(NawakWindowSizeClass.COMPACT, classifyWindowWidthDp(599.9f))
        assertEquals(NawakWindowSizeClass.MEDIUM, classifyWindowWidthDp(600f))
        assertEquals(NawakWindowSizeClass.MEDIUM, classifyWindowWidthDp(839.9f))
        assertEquals(NawakWindowSizeClass.EXPANDED, classifyWindowWidthDp(840f))
        assertEquals(NawakWindowSizeClass.EXPANDED, classifyWindowWidthDp(1280f))
    }

    @Test
    fun initialConversation_containsMockupStepsAndUserPrompt() {
        val initial = NawakPreviewDefaults.initialMessages()
        assertEquals(2, initial.size)
        assertEquals(MessageRole.USER, initial[0].role)
        assertEquals(MessageRole.ASSISTANT, initial[1].role)
        assertEquals(3, initial[1].steps.size)
        assertEquals("01", initial[1].steps[0].number)
    }

    @Test
    fun recentConversations_containsPhase01SampleThreads() {
        val recent = NawakPreviewDefaults.recentConversations
        assertEquals(3, recent.size)
        assertTrue(recent.any { it.title == "Campaign concept" })
        assertTrue(recent.any { it.title == "Product roadmap" })
    }

    @Test
    fun simulatedReply_labelsLocalPreviewAndAttachment() {
        val reply = buildSimulatedAssistantReply(
            prompt = "Test Phase 01",
            attachment = AttachmentDraft("att-1", "phase-01-spec.pdf", "240 KB")
        )
        assertTrue(reply.contains("Test Phase 01"))
        assertTrue(reply.contains("phase-01-spec.pdf"))
        assertTrue(reply.contains("lokal"))
    }
}
