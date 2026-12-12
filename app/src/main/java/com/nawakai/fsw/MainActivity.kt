package com.nawakai.fsw

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {

    private val runtimePermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
            // Capacitor BridgeWebChromeClient.onPermissionRequest handles WebView getUserMedia
            // grants for RESOURCE_AUDIO_CAPTURE once runtime RECORD_AUDIO & MODIFY_AUDIO_SETTINGS exist.
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)

        // Ensure smooth WebView audio playback & persistent localStorage inside Capacitor WebView
        bridge?.webView?.settings?.apply {
            mediaPlaybackRequiresUserGesture = false
            domStorageEnabled = true
        }

        requestRecommendedRuntimePermissions()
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
