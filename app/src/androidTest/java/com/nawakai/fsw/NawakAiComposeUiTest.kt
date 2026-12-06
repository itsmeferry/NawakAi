package com.nawakai.fsw

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import org.junit.Rule
import org.junit.Test

class NawakAiComposeUiTest {

    @get:Rule
    val composeRule = createAndroidComposeRule<MainActivity>()

    @Test
    fun onboardingOrHome_rendersCleanly() {
        composeRule.onNodeWithText("Halo, aku NawakAi!").assertIsDisplayed()
        composeRule.onNodeWithText("Mulai Ngobrol").performClick()
        composeRule.onNodeWithContentDescription("Buka menu geser").assertIsDisplayed()
    }

    @Test
    fun drawerAndStudio_navigateCleanly() {
        composeRule.onNodeWithText("Mulai Ngobrol").performClick()
        composeRule.onNodeWithContentDescription("Buka menu geser").performClick()
        composeRule.onNodeWithText("NawakStudio").performClick()
        composeRule.onNodeWithText("Run 3 Agents Parallel").assertIsDisplayed()
        composeRule.onNodeWithContentDescription("Buka menu geser").performClick()
        composeRule.onNodeWithText("OmniBrain").assertIsDisplayed()
    }
}
