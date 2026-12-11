package com.nawakai.fsw

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import com.nawakai.fsw.data.NawakPreferencesStore
import com.nawakai.fsw.data.NawakUserPrefs
import com.nawakai.fsw.ui.NawakApp
import com.nawakai.fsw.ui.OnboardingScreen
import com.nawakai.fsw.ui.theme.NawakTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val store = NawakPreferencesStore(this)
        val initialPrefs = store.load()
        setContent {
            var prefs by remember { mutableStateOf(initialPrefs) }
            val updatePrefs: (NawakUserPrefs) -> Unit = { next ->
                prefs = next
                store.save(next)
            }

            NawakTheme(
                themeMode = prefs.themeMode,
                palette = prefs.palette,
                dynamicColor = prefs.dynamicColor,
                dynamicSeedHex = prefs.dynamicSeedHex,
                surfaceStyle = prefs.surfaceStyle
            ) {
                if (!prefs.onboardingCompleted) {
                    OnboardingScreen(
                        initialPrefs = prefs,
                        onUpdatePrefs = updatePrefs,
                        onFinish = { finalPrefs ->
                            updatePrefs(finalPrefs.copy(onboardingCompleted = true, onboardingStep = 0))
                        }
                    )
                } else {
                    NawakApp(
                        prefs = prefs,
                        onUpdatePrefs = updatePrefs,
                        onReplayOnboarding = {
                            updatePrefs(prefs.copy(onboardingCompleted = false, onboardingStep = 0))
                        }
                    )
                }
            }
        }
    }
}
