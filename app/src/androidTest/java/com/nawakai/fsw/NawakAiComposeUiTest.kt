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
    fun chatAndStudioModes_navigateCleanly() {
        composeRule.onNodeWithText("NawakNgobrol").assertIsDisplayed()
        composeRule.onNodeWithContentDescription("Drawer").performClick()
        composeRule.onNodeWithText("NawakStudio").performClick()
        composeRule.onNodeWithText("Build your ideas with NawakAi").assertIsDisplayed()
    }
}
