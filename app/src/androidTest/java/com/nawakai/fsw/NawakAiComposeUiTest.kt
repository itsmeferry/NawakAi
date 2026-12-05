package com.nawakai.fsw

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextInput
import org.junit.Rule
import org.junit.Test

class NawakAiComposeUiTest {

    @get:Rule
    val composeRule = createAndroidComposeRule<MainActivity>()

    @Test
    fun bottomSheet_andOverflowDialog_openAndDismissCleanly() {
        composeRule.onNodeWithContentDescription("Buka bottom sheet skill & tema").performClick()
        composeRule.onNodeWithText("Skill & workspace preview").assertIsDisplayed()
        composeRule.onNodeWithText("Selesai").performClick()

        composeRule.onNodeWithTag("overflow_menu_btn").performClick()
        composeRule.onNodeWithText("Tentang Phase 01 Preview").performClick()
        composeRule.onNodeWithText("Preview Phase 01 — NawakAi").assertIsDisplayed()
        composeRule.onNodeWithText("Mengerti").performClick()
    }

    @Test
    fun composerSend_appendsUserMessageLocally() {
        composeRule.onNodeWithTag("composer_input").performTextInput("Cek UI Kit")
        composeRule.onNodeWithTag("send_btn").performClick()
        composeRule.onNodeWithText("Cek UI Kit").assertIsDisplayed()
    }

    @Test
    fun navigationTabs_switchBetweenUiKitAndStates() {
        composeRule.onNodeWithText("UI Kit").performClick()
        composeRule.onNodeWithText("Component foundation").assertIsDisplayed()

        composeRule.onNodeWithText("States").performClick()
        composeRule.onNodeWithText("System states").assertIsDisplayed()
    }
}
