package com.nawakai.fsw

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextInput
import org.junit.Rule
import org.junit.Test

class NawakAiComposeUiTest {

    @get:Rule
    val composeRule = createAndroidComposeRule<MainActivity>()

    @Test
    fun mockupGreetingAndPlanSteps_areDisplayed() {
        composeRule.onNodeWithText("Selamat datang kembali").assertIsDisplayed()
        composeRule.onNodeWithText("01 Persiapan & validasi").assertIsDisplayed()
        composeRule.onNodeWithText("02 Build & soft launch").assertIsDisplayed()
        composeRule.onNodeWithText("03 Launch & optimasi").assertIsDisplayed()
    }

    @Test
    fun slideNavigationDrawer_opensMenuAndRecentConversations() {
        composeRule.onNodeWithContentDescription("Buka menu geser").performClick()
        composeRule.onNodeWithText("Percakapan baru").assertIsDisplayed()
        composeRule.onNodeWithText("Semua").assertIsDisplayed()
    }

    @Test
    fun bottomSheet_and_attachmentDialog_openCorrectly() {
        composeRule.onNodeWithContentDescription("Buka skill preview").performClick()
        composeRule.onNodeWithText("Explore skills (Preview lokal)").assertIsDisplayed()
        composeRule.onNodeWithText("Selesai").performClick()

        composeRule.onNodeWithContentDescription("Tambah lampiran placeholder").performClick()
        composeRule.onNodeWithText("Attachment placeholder").assertIsDisplayed()
        composeRule.onNodeWithText("Tutup").performClick()
    }

    @Test
    fun composer_appendsUserMessageLocally() {
        composeRule.onNodeWithText("Tulis pesan untuk NawakAi...").performTextInput("Uji UI Mockup")
        composeRule.onNodeWithContentDescription("Kirim pesan lokal").performClick()
        composeRule.onNodeWithText("Uji UI Mockup").assertIsDisplayed()
    }
}
