package com.nawakai.fsw

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.hardware.display.DisplayManager
import android.os.Build
import android.os.Bundle
import android.view.Display
import android.view.KeyEvent
import android.view.View
import android.webkit.PermissionRequest
import android.webkit.WebSettings
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import com.getcapacitor.BridgeActivity
import com.getcapacitor.BridgeWebChromeClient
import kotlin.math.roundToInt

class MainActivity : BridgeActivity() {

    private val runtimePermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
            // Grants RECORD_AUDIO, POST_NOTIFICATIONS, and BLUETOOTH_CONNECT cleanly.
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            try {
                splashScreen.setOnExitAnimationListener { splashScreenView ->
                    splashScreenView.remove()
                }
            } catch (_: Exception) {
                // Fallback gracefully on OEM skins without standard SplashScreen exit hooks
            }
        }
        enableEdgeToEdge()
        window.setBackgroundDrawable(android.graphics.drawable.ColorDrawable(android.graphics.Color.parseColor("#2B060E")))
        registerPlugin(NawakSystemPlugin::class.java)
        registerPlugin(NawakVoicePlugin::class.java)
        registerPlugin(NawakGoogleAuthPlugin::class.java)
        registerPlugin(NawakBiometricPlugin::class.java)
        super.onCreate(savedInstanceState)

        enableHighRefreshRate()

        // Optimize hardware-accelerated WebView & enforce 100% Web/Preview/APK parity
        bridge?.webView?.apply {
            setLayerType(View.LAYER_TYPE_HARDWARE, null)
            isFocusable = true
            isFocusableInTouchMode = true
            isVerticalScrollBarEnabled = false
            isHorizontalScrollBarEnabled = false
            overScrollMode = View.OVER_SCROLL_NEVER
            settings.apply {
                mediaPlaybackRequiresUserGesture = false
                domStorageEnabled = true
                databaseEnabled = true
                cacheMode = WebSettings.LOAD_DEFAULT
                textZoom = 100
                setSupportZoom(false)
                builtInZoomControls = false
                displayZoomControls = false
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    isAlgorithmicDarkeningAllowed = false
                }
            }
        }

        bridge?.let { activeBridge ->
            activeBridge.webView?.webChromeClient = object : BridgeWebChromeClient(activeBridge) {
                override fun onPermissionRequest(request: PermissionRequest?) {
                    if (request == null) return
                    val resources = request.resources ?: emptyArray()
                    val grantedResources = mutableListOf<String>()

                    if (resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE) &&
                        ContextCompat.checkSelfPermission(
                            this@MainActivity,
                            Manifest.permission.RECORD_AUDIO
                        ) == PackageManager.PERMISSION_GRANTED
                    ) {
                        grantedResources.add(PermissionRequest.RESOURCE_AUDIO_CAPTURE)
                    }

                    if (resources.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE) &&
                        ContextCompat.checkSelfPermission(
                            this@MainActivity,
                            Manifest.permission.CAMERA
                        ) == PackageManager.PERMISSION_GRANTED
                    ) {
                        grantedResources.add(PermissionRequest.RESOURCE_VIDEO_CAPTURE)
                    }

                    if (grantedResources.isNotEmpty()) {
                        runOnUiThread {
                            try {
                                request.grant(grantedResources.toTypedArray())
                            } catch (_: Exception) {
                                super.onPermissionRequest(request)
                            }
                        }
                    } else {
                        super.onPermissionRequest(request)
                    }
                }
            }
        }

        attachWindowInsetsBridge()

        try {
            NawakSyncWorker.enqueuePeriodic(applicationContext)
        } catch (_: Exception) {
            // Guard against WorkManager initialization edge cases
        }

        requestRecommendedRuntimePermissions()
        handleVoiceDeepLink(intent, delayForWebBoot = true)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleVoiceDeepLink(intent, delayForWebBoot = false)
    }

    private fun handleVoiceDeepLink(incomingIntent: Intent?, delayForWebBoot: Boolean) {
        val data = incomingIntent?.data ?: return
        if (data.scheme == "nawakai" && data.host == "voice") {
            val emitAction = Runnable {
                (bridge?.getPlugin("NawakVoice")?.instance as? NawakVoicePlugin)
                    ?.emitVoiceShortcutLaunched("deeplink")
            }
            if (delayForWebBoot) {
                bridge?.webView?.postDelayed(emitAction, 950L)
            } else {
                emitAction.run()
            }
        }
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (event.action == KeyEvent.ACTION_DOWN &&
            (event.keyCode == KeyEvent.KEYCODE_HEADSETHOOK ||
                event.keyCode == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE)
        ) {
            val voicePlugin = bridge?.getPlugin("NawakVoice")?.instance as? NawakVoicePlugin
            if (voicePlugin?.isVoiceSessionActive == true) {
                voicePlugin.emitHeadsetMicToggle()
                return true
            }
        }
        return super.dispatchKeyEvent(event)
    }

    private fun enableHighRefreshRate() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            try {
                val currentDisplay = display
                    ?: getSystemService(DisplayManager::class.java)?.getDisplay(Display.DEFAULT_DISPLAY)
                val bestMode = currentDisplay?.supportedModes?.maxByOrNull { it.refreshRate }
                if (bestMode != null) {
                    val params = window.attributes
                    if (params.preferredDisplayModeId != bestMode.modeId) {
                        params.preferredDisplayModeId = bestMode.modeId
                        window.attributes = params
                    }
                }
            } catch (_: Exception) {
                // Fallback safely if device display modes cannot be overridden
            }
        }
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        (bridge?.getPlugin("NawakSystemBridge")?.instance as? NawakSystemPlugin)
            ?.emitDynamicColorsIfChanged()
    }

    override fun onPictureInPictureModeChanged(
        isInPictureInPictureMode: Boolean,
        newConfig: Configuration
    ) {
        super.onPictureInPictureModeChanged(isInPictureInPictureMode, newConfig)
        (bridge?.getPlugin("NawakSystemBridge")?.instance as? NawakSystemPlugin)
            ?.emitPipModeChanged(isInPictureInPictureMode)
    }

    private fun attachWindowInsetsBridge() {
        val webView = bridge?.webView ?: return
        val density = resources.displayMetrics.density.coerceAtLeast(1f)
        ViewCompat.setOnApplyWindowInsetsListener(webView) { _, insets ->
            val rootInsets = ViewCompat.getRootWindowInsets(window.decorView) ?: insets
            val sysBars = rootInsets.getInsets(WindowInsetsCompat.Type.systemBars())
            val imeVisible = rootInsets.isVisible(WindowInsetsCompat.Type.ime())
            val ime = rootInsets.getInsets(WindowInsetsCompat.Type.ime())
            val topDp = (sysBars.top / density).roundToInt()
            val bottomDp = if (imeVisible) 0 else (sysBars.bottom / density).roundToInt()
            val imeBottomDp = if (imeVisible) (ime.bottom / density).roundToInt() else 0
            (bridge?.getPlugin("NawakSystemBridge")?.instance as? NawakSystemPlugin)
                ?.emitWindowInsets(topDp, bottomDp, imeBottomDp)
            insets
        }
    }

    private fun requestRecommendedRuntimePermissions() {
        val toRequest = mutableListOf<String>()
        if (
            ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            toRequest.add(Manifest.permission.RECORD_AUDIO)
        }
        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.BLUETOOTH_CONNECT) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            toRequest.add(Manifest.permission.BLUETOOTH_CONNECT)
        }
        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            toRequest.add(Manifest.permission.POST_NOTIFICATIONS)
        }
        if (toRequest.isNotEmpty()) {
            runtimePermissionLauncher.launch(toRequest.toTypedArray())
        }
    }
}
