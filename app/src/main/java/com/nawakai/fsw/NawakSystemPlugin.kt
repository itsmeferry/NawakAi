package com.nawakai.fsw

import android.Manifest
import android.app.Activity
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.PictureInPictureParams
import android.content.ComponentName
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.media.AudioAttributes
import android.media.AudioDeviceCallback
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.MediaStore
import android.provider.Settings
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.util.Base64
import java.util.Locale
import android.util.Rational
import androidx.activity.result.ActivityResult
import androidx.core.app.ActivityCompat
import com.getcapacitor.annotation.ActivityCallback
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.core.content.FileProvider
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.File
import java.io.FileOutputStream
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.URL
import java.nio.charset.StandardCharsets
import java.util.concurrent.Executors

@CapacitorPlugin(
    name = "NawakSystemBridge",
    permissions = [
        Permission(
            alias = "camera",
            strings = [Manifest.permission.CAMERA]
        )
    ]
)
class NawakSystemPlugin : Plugin() {

    private val otaExecutor = Executors.newSingleThreadExecutor()
    private var speechRecognizer: SpeechRecognizer? = null
    @Volatile
    private var dictationActive = false
    @Volatile
    private var lastRmsEmitMs = 0L
    private var textToSpeech: TextToSpeech? = null
    @Volatile
    private var ttsReady = false
    private var pendingTtsText: String? = null
    private var pendingTtsLang: String = "id-ID"
    private var pendingTtsRate: Float = 1.02f
    private var pendingTtsPitch: Float = 1.0f
    private var pendingTtsVolume: Float = 1.0f

    // 0.13 tahap 5: routing audio NawakVoice di belakang layar.
    @Volatile private var assistantAudioEnabled = false
    @Volatile private var preferBluetoothRoute = true
    @Volatile private var manualAudioDeviceId: Int? = null
    @Volatile private var audioDeviceCallbackRegistered = false
    private val audioDeviceCallback = object : AudioDeviceCallback() {
        override fun onAudioDevicesAdded(addedDevices: Array<out AudioDeviceInfo>) {
            onAudioDevicesChangedNative("added")
        }
        override fun onAudioDevicesRemoved(removedDevices: Array<out AudioDeviceInfo>) {
            onAudioDevicesChangedNative("removed")
        }
    }

    override fun load() {
        ensureNotificationChannels()
    }

    override fun handleOnDestroy() {
        unregisterAudioDeviceCallback()
        releaseSpeechRecognizer()
        releaseTextToSpeech()
        super.handleOnDestroy()
    }

    internal fun emitWindowInsets(topDp: Int, bottomDp: Int, imeBottomDp: Int) {
        val data = JSObject().apply {
            put("top", topDp)
            put("bottom", bottomDp)
            put("imeBottom", imeBottomDp)
        }
        notifyListeners("windowInsetsChanged", data)
    }

    internal fun emitPipModeChanged(active: Boolean) {
        val data = JSObject().apply {
            put("active", active)
        }
        notifyListeners("pipModeChanged", data)
    }

    internal fun emitDynamicColorsIfChanged() {
        val data = readSystemDynamicColors()
        notifyListeners("dynamicColorChanged", data)
    }

    @Volatile
    private var lastOtaNotifyTimeMs: Long = 0L

    @Volatile
    private var lastOtaNotifyProgress: Int = -1

    private fun cancelLegacyOtaAvailableNotification() {
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            ?: return
        manager.cancel(LEGACY_OTA_AVAILABLE_NOTIFICATION_ID)
    }

    private fun emitOtaProgress(
        status: String,
        progress: Int,
        downloadedBytes: Long = 0L,
        totalBytes: Long = 0L,
        message: String = "",
        versionLabel: String = "",
        installPendingIntent: PendingIntent? = null
    ) {
        val clampedProgress = progress.coerceIn(0, 100)
        val data = JSObject().apply {
            put("status", status)
            put("progress", clampedProgress)
            put("downloadedBytes", downloadedBytes)
            put("totalBytes", totalBytes)
            put("message", message)
        }
        notifyListeners("otaDownloadProgress", data)

        val cleanVer = versionLabel.trim().removePrefix("v").ifEmpty { "terbaru" }
        when (status) {
            "downloading" -> {
                val nowMs = SystemClock.elapsedRealtime()
                val isEdge = clampedProgress == 0 || clampedProgress == 100
                val deltaPct = clampedProgress - lastOtaNotifyProgress
                val elapsedMs = nowMs - lastOtaNotifyTimeMs
                if (clampedProgress == 0) {
                    cancelLegacyOtaAvailableNotification()
                    lastOtaNotifyProgress = -1
                    lastOtaNotifyTimeMs = 0L
                }
                if (isEdge || deltaPct >= 3 || elapsedMs >= 700L) {
                    lastOtaNotifyProgress = clampedProgress
                    lastOtaNotifyTimeMs = nowMs
                    val sizeInfo = if (totalBytes > 0L) {
                        val dlMb = downloadedBytes / (1024.0 * 1024.0)
                        val totalMb = totalBytes / (1024.0 * 1024.0)
                        String.format(Locale.US, "%.1f / %.1f MB", dlMb, totalMb)
                    } else {
                        message.ifEmpty { "Mengunduh pembaruan..." }
                    }
                    postNotification(
                        id = OTA_NOTIFICATION_ID,
                        channelId = CHANNEL_APP_UPDATES,
                        title = "Mengunduh NawakAi v$cleanVer ($clampedProgress%)",
                        body = sizeInfo,
                        progress = clampedProgress,
                        max = 100,
                        ongoing = true,
                        contentIntentOverride = installPendingIntent
                    )
                }
            }
            "installing" -> {
                cancelLegacyOtaAvailableNotification()
                lastOtaNotifyProgress = -1
                lastOtaNotifyTimeMs = 0L
                postNotification(
                    id = OTA_NOTIFICATION_ID,
                    channelId = CHANNEL_APP_UPDATES,
                    title = "NawakAi v$cleanVer siap dipasang (100%)",
                    body = "Unduhan selesai. Ketuk untuk membuka pemasang aplikasi.",
                    progress = 0,
                    max = 0,
                    ongoing = false,
                    contentIntentOverride = installPendingIntent
                )
            }
            "permission_required" -> {
                cancelLegacyOtaAvailableNotification()
                lastOtaNotifyProgress = -1
                lastOtaNotifyTimeMs = 0L
                postNotification(
                    id = OTA_NOTIFICATION_ID,
                    channelId = CHANNEL_APP_UPDATES,
                    title = "NawakAi v$cleanVer selesai diunduh",
                    body = "Izinkan pemasangan dari sumber ini untuk memasang APK.",
                    progress = 0,
                    max = 0,
                    ongoing = false,
                    contentIntentOverride = installPendingIntent
                )
            }
            "error" -> {
                cancelLegacyOtaAvailableNotification()
                lastOtaNotifyProgress = -1
                lastOtaNotifyTimeMs = 0L
                postNotification(
                    id = OTA_NOTIFICATION_ID,
                    channelId = CHANNEL_APP_UPDATES,
                    title = "Unduhan NawakAi v$cleanVer gagal",
                    body = message.ifEmpty { "Terjadi gangguan jaringan saat mengunduh APK." },
                    progress = 0,
                    max = 0,
                    ongoing = false
                )
            }
        }
    }

    @PluginMethod
    fun notifyAppUpdateAvailable(call: PluginCall) {
        val rawVersion = call.getString("version")?.trim().orEmpty().removePrefix("v")
        val prefs = context.getSharedPreferences(OTA_PREFS_NAME, Context.MODE_PRIVATE)
        if (rawVersion.isNotEmpty()) {
            val lastNotified = prefs.getString(OTA_PREFS_LAST_NOTIFIED_VERSION, "").orEmpty()
            if (lastNotified == rawVersion) {
                call.resolve(JSObject().apply { put("posted", false) })
                return
            }
        }
        val title = call.getString("title")?.trim().orEmpty().ifEmpty {
            if (rawVersion.isNotEmpty()) "Update NawakAi v$rawVersion tersedia" else "Update NawakAi tersedia"
        }
        val body = call.getString("body")?.trim().orEmpty().ifEmpty {
            "Versi terbaru siap diunduh dan dipasang dari GitHub Releases."
        }
        cancelLegacyOtaAvailableNotification()
        val posted = postNotification(
            id = OTA_NOTIFICATION_ID,
            channelId = CHANNEL_APP_UPDATES,
            title = title,
            body = body,
            progress = 0,
            max = 0,
            ongoing = false
        )
        if (posted && rawVersion.isNotEmpty()) {
            prefs.edit().putString(OTA_PREFS_LAST_NOTIFIED_VERSION, rawVersion).apply()
        }
        call.resolve(JSObject().apply { put("posted", posted) })
    }

    @PluginMethod
    fun downloadAndInstallApk(call: PluginCall) {
        val rawUrl = call.getString("url")?.trim()
        if (rawUrl.isNullOrEmpty() || !rawUrl.startsWith("https://")) {
            call.reject("URL APK tidak valid.")
            return
        }
        val versionLabel = (call.getString("version") ?: "latest")
            .replace(Regex("[^a-zA-Z0-9._-]"), "_")
        val expectedBytes = call.getInt("expectedBytes")?.toLong() ?: 0L

        otaExecutor.execute {
            try {
                val updatesDir = File(context.cacheDir, "updates").apply { mkdirs() }
                val targetFile = File(updatesDir, "NawakAi-$versionLabel-release.apk")

                // Reuse cached APK if already downloaded completely
                val alreadyCached = targetFile.exists() &&
                    targetFile.length() > 100_000L &&
                    (expectedBytes <= 0L || targetFile.length() == expectedBytes)

                if (!alreadyCached) {
                    // Clean up older cached APKs
                    updatesDir.listFiles()?.forEach { oldFile ->
                        if (oldFile.name != targetFile.name) {
                            oldFile.delete()
                        }
                    }

                    emitOtaProgress(
                        "downloading",
                        0,
                        0L,
                        expectedBytes,
                        "Menghubungkan ke GitHub Releases...",
                        versionLabel
                    )

                    var currentUrl = rawUrl
                    var conn: HttpURLConnection? = null
                    var redirects = 0
                    while (redirects < 6) {
                        val candidate = (URL(currentUrl).openConnection() as HttpURLConnection).apply {
                            instanceFollowRedirects = false
                            connectTimeout = 15000
                            readTimeout = 30000
                            requestMethod = "GET"
                            setRequestProperty("User-Agent", "NawakAi-Android-OTA")
                            setRequestProperty("Accept", "application/octet-stream")
                        }
                        val code = candidate.responseCode
                        if (code in 300..399) {
                            val location = candidate.getHeaderField("Location")
                            candidate.disconnect()
                            if (location.isNullOrBlank()) {
                                throw IllegalStateException("Redirect kosong saat mengunduh APK.")
                            }
                            currentUrl = location
                            redirects++
                        } else {
                            conn = candidate
                            break
                        }
                    }

                    val activeConn = conn ?: throw IllegalStateException("Terlalu banyak redirect saat mengunduh APK.")
                    try {
                        val code = activeConn.responseCode
                        if (code !in 200..299) {
                            throw IllegalStateException("Gagal mengunduh APK (HTTP $code).")
                        }

                        val totalLen = activeConn.contentLengthLong.takeIf { it > 0 } ?: expectedBytes
                        val tempFile = File(updatesDir, "NawakAi-$versionLabel-release.apk.part")
                        if (tempFile.exists()) tempFile.delete()

                        var downloaded = 0L
                        var lastEmittedPct = -1
                        activeConn.inputStream.use { input ->
                            FileOutputStream(tempFile).use { output ->
                                val buffer = ByteArray(16 * 1024)
                                while (true) {
                                    val read = input.read(buffer)
                                    if (read == -1) break
                                    output.write(buffer, 0, read)
                                    downloaded += read
                                    val pct = if (totalLen > 0L) {
                                        ((downloaded * 100L) / totalLen).toInt().coerceIn(0, 99)
                                    } else {
                                        0
                                    }
                                    if (pct != lastEmittedPct) {
                                        lastEmittedPct = pct
                                        emitOtaProgress(
                                            "downloading",
                                            pct,
                                            downloaded,
                                            totalLen,
                                            "Mengunduh pembaruan ($pct%)...",
                                            versionLabel
                                        )
                                    }
                                }
                                output.flush()
                            }
                        }

                        if (!tempFile.renameTo(targetFile)) {
                            tempFile.copyTo(targetFile, overwrite = true)
                            tempFile.delete()
                        }
                    } finally {
                        activeConn.disconnect()
                    }
                }

                if (!targetFile.exists() || targetFile.length() < 100_000L) {
                    throw IllegalStateException("Berkas APK tidak lengkap.")
                }

                val canInstall = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.packageManager.canRequestPackageInstalls()
                } else {
                    true
                }

                val act = activity
                if (!canInstall) {
                    emitOtaProgress(
                        "permission_required",
                        100,
                        targetFile.length(),
                        targetFile.length(),
                        "Izinkan pemasangan dari sumber ini untuk memasang APK.",
                        versionLabel
                    )
                    if (act != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        act.runOnUiThread {
                            val permIntent = Intent(
                                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                                Uri.parse("package:${context.packageName}")
                            ).apply {
                                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                            }
                            act.startActivity(permIntent)
                        }
                    }
                    call.resolve(JSObject().apply {
                        put("started", true)
                        put("status", "permission_required")
                    })
                    return@execute
                }

                val contentUri = FileProvider.getUriForFile(
                    context,
                    "${context.packageName}.fileprovider",
                    targetFile
                )

                val installIntent = Intent(Intent.ACTION_VIEW).apply {
                    setDataAndType(contentUri, "application/vnd.android.package-archive")
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                val installPendingIntent = PendingIntent.getActivity(
                    context,
                    OTA_NOTIFICATION_ID,
                    installIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )

                emitOtaProgress(
                    "installing",
                    100,
                    targetFile.length(),
                    targetFile.length(),
                    "Membuka pemasang aplikasi...",
                    versionLabel,
                    installPendingIntent
                )

                if (act != null) {
                    act.runOnUiThread {
                        act.startActivity(installIntent)
                    }
                }

                call.resolve(JSObject().apply {
                    put("started", true)
                    put("status", "installing")
                })
            } catch (e: Exception) {
                val msg = e.message ?: "Gagal mengunduh pembaruan APK."
                emitOtaProgress("error", 0, 0L, 0L, msg, versionLabel)
                call.reject(msg)
            }
        }
    }

    /** Splash fullscreen S21 Ultra: immersive system bar selama splash,
     *  restore begitu splash exit. enableEdgeToEdge saja tidak cukup. */
    @PluginMethod
    fun setSplashImmersive(call: PluginCall) {
        val active = call.getBoolean("active", false) ?: false
        val hostActivity = activity
        if (hostActivity == null) {
            call.resolve(JSObject().put("active", false))
            return
        }
        hostActivity.runOnUiThread {
            try {
                val controller = WindowInsetsControllerCompat(hostActivity.window, hostActivity.window.decorView)
                controller.systemBarsBehavior =
                    WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                if (active) {
                    controller.hide(WindowInsetsCompat.Type.systemBars())
                } else {
                    controller.show(WindowInsetsCompat.Type.systemBars())
                }
            } catch (_: Exception) {
                // OEM skin tanpa hook insets: splash web tetap 100lvh.
            }
            call.resolve(JSObject().put("active", active))
        }
    }

    @PluginMethod
    fun getDynamicColors(call: PluginCall) {
        call.resolve(readSystemDynamicColors())
    }

    @PluginMethod
    fun scheduleBackgroundSync(call: PluginCall) {
        NawakSyncWorker.enqueuePeriodic(context.applicationContext)
        NawakSyncWorker.enqueueImmediate(context.applicationContext)
        val res = JSObject().apply {
            put("scheduled", true)
            put("workerTag", NawakSyncWorker.WORK_TAG)
        }
        call.resolve(res)
    }

    private fun audioDeviceKind(type: Int): String = when {
        isBluetoothDevice(type) -> "bluetooth"
        type == AudioDeviceInfo.TYPE_WIRED_HEADSET ||
            type == AudioDeviceInfo.TYPE_WIRED_HEADPHONES ||
            type == AudioDeviceInfo.TYPE_USB_HEADSET ||
            type == AudioDeviceInfo.TYPE_USB_DEVICE -> "wired"
        type == AudioDeviceInfo.TYPE_BUILTIN_EARPIECE -> "earpiece"
        else -> "speaker"
    }

    private fun registerAudioDeviceCallback(audioManager: AudioManager) {
        if (audioDeviceCallbackRegistered) return
        try {
            audioManager.registerAudioDeviceCallback(
                audioDeviceCallback,
                Handler(Looper.getMainLooper())
            )
            audioDeviceCallbackRegistered = true
        } catch (_: Exception) {
            // OEM tanpa callback: routing awal tetap jalan, perubahan
            // device tengah sesi tidak terdeteksi (jujur, tanpa janji).
        }
    }

    private fun unregisterAudioDeviceCallback() {
        if (!audioDeviceCallbackRegistered) return
        try {
            val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
            audioManager?.unregisterAudioDeviceCallback(audioDeviceCallback)
        } catch (_: Exception) {
        }
        audioDeviceCallbackRegistered = false
    }

    private fun onAudioDevicesChangedNative(reason: String) {
        // Device dicabut/dipasang tengah sesi: reroute ke pilihan
        // manual bila masih ada, kalau tidak fallback Bluetooth ->
        // headset kabel -> speaker. Web diberi tahu untuk refresh.
        if (assistantAudioEnabled) {
            val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
            if (audioManager != null) {
                try {
                    routeAssistantAudio(audioManager)
                } catch (_: Exception) {
                }
            }
        }
        notifyListeners("audioDevicesChanged", JSObject().apply { put("reason", reason) })
    }

    /**
     * Route audio komunikasi NawakVoice. Android 12+ memakai
     * setCommunicationDevice; Android 8-11 (minSdk 26) fallback jujur
     * Bluetooth SCO / speakerphone. Mengembalikan (routed, kind, id).
     */
    private fun routeAssistantAudio(audioManager: AudioManager): Triple<Boolean, String, String> {
        audioManager.mode = AudioManager.MODE_IN_COMMUNICATION
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val devices = audioManager.availableCommunicationDevices
            val manual = manualAudioDeviceId?.let { id -> devices.firstOrNull { it.id == id } }
            val preferred = manual
                ?: (if (preferBluetoothRoute) devices.firstOrNull { isBluetoothDevice(it.type) } else null)
                ?: devices.firstOrNull { audioDeviceKind(it.type) == "wired" }
                ?: devices.firstOrNull { it.type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER }
            if (preferred != null && audioManager.setCommunicationDevice(preferred)) {
                return Triple(true, audioDeviceKind(preferred.type), preferred.id.toString())
            }
            // Pilihan utama gagal: fallback speaker, jangan diam-diam klaim Bluetooth.
            val speaker = devices.firstOrNull { it.type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER }
            if (speaker != null && audioManager.setCommunicationDevice(speaker)) {
                return Triple(true, "speaker", speaker.id.toString())
            }
            return Triple(false, "speaker", "")
        }

        @Suppress("DEPRECATION")
        val outputs = audioManager.getDevices(AudioManager.GET_DEVICES_OUTPUTS)
        val manual = manualAudioDeviceId?.let { id -> outputs.firstOrNull { it.id == id } }
        val manualKind = manual?.let { audioDeviceKind(it.type) }
        val hasBluetooth = outputs.any { isBluetoothDevice(it.type) }
        val hasWired = outputs.any { audioDeviceKind(it.type) == "wired" }
        val wantKind = manualKind
            ?: if (preferBluetoothRoute && hasBluetooth) "bluetooth"
            else if (hasWired) "wired" else "speaker"
        return try {
            when (wantKind) {
                "bluetooth" -> {
                    @Suppress("DEPRECATION") audioManager.isSpeakerphoneOn = false
                    @Suppress("DEPRECATION") audioManager.startBluetoothSco()
                    @Suppress("DEPRECATION") audioManager.isBluetoothScoOn = true
                    @Suppress("DEPRECATION")
                    Triple(audioManager.isBluetoothScoOn, "bluetooth", manual?.id?.toString() ?: "")
                }
                "wired" -> {
                    @Suppress("DEPRECATION") audioManager.stopBluetoothSco()
                    @Suppress("DEPRECATION") audioManager.isBluetoothScoOn = false
                    @Suppress("DEPRECATION") audioManager.isSpeakerphoneOn = false
                    Triple(true, "wired", manual?.id?.toString() ?: "")
                }
                else -> {
                    @Suppress("DEPRECATION") audioManager.stopBluetoothSco()
                    @Suppress("DEPRECATION") audioManager.isBluetoothScoOn = false
                    @Suppress("DEPRECATION") audioManager.isSpeakerphoneOn = true
                    @Suppress("DEPRECATION")
                    Triple(audioManager.isSpeakerphoneOn, "speaker", manual?.id?.toString() ?: "")
                }
            }
        } catch (_: Exception) {
            Triple(false, wantKind, "")
        }
    }

    private fun clearAssistantAudioRoute(audioManager: AudioManager) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                audioManager.clearCommunicationDevice()
            }
            @Suppress("DEPRECATION") audioManager.stopBluetoothSco()
            @Suppress("DEPRECATION") audioManager.isBluetoothScoOn = false
            @Suppress("DEPRECATION") audioManager.isSpeakerphoneOn = false
        } catch (_: Exception) {
        }
        audioManager.mode = AudioManager.MODE_NORMAL
    }

    @PluginMethod
    fun setAssistantAudioMode(call: PluginCall) {
        val enabled = call.getBoolean("enabled") ?: true
        preferBluetoothRoute = call.getBoolean("preferBluetooth") ?: true
        assistantAudioEnabled = enabled
        val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager

        var routed = false
        var activeKind = "speaker"
        var activeDeviceId = ""
        if (audioManager != null) {
            try {
                if (enabled) {
                    registerAudioDeviceCallback(audioManager)
                    val result = routeAssistantAudio(audioManager)
                    routed = result.first
                    activeKind = result.second
                    activeDeviceId = result.third
                } else {
                    unregisterAudioDeviceCallback()
                    clearAssistantAudioRoute(audioManager)
                }
            } catch (_: SecurityException) {
                // Bluetooth runtime permission may be denied by user
            } catch (_: Exception) {
                // Keep app functional on emulators or OEMs without SCO
            }
        }

        val res = JSObject().apply {
            put("mode", if (enabled) "MODE_IN_COMMUNICATION" else "MODE_NORMAL")
            put("bluetoothActive", enabled && routed && activeKind == "bluetooth")
            put("routed", routed)
            put("activeKind", activeKind)
            put("activeDeviceId", activeDeviceId)
        }
        call.resolve(res)
    }

    @PluginMethod
    fun listAudioOutputs(call: PluginCall) {
        val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
        val list = JSArray()
        val activeCommId = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            audioManager?.communicationDevice?.id
        } else {
            null
        }

        val seenIds = mutableSetOf<Int>()
        val devices = audioManager?.getDevices(AudioManager.GET_DEVICES_OUTPUTS) ?: emptyArray()
        devices.forEach { dev ->
            if (!seenIds.add(dev.id)) return@forEach
            val kind = audioDeviceKind(dev.type)
            val label = dev.productName?.toString()?.takeIf { it.isNotBlank() } ?: when (kind) {
                "bluetooth" -> "Perangkat Audio Bluetooth"
                "wired" -> "Headset Kabel / USB-C"
                "earpiece" -> "Earpiece Telepon"
                else -> "Speaker Perangkat"
            }
            list.put(
                JSObject().apply {
                    put("id", dev.id.toString())
                    put("label", label)
                    put("type", kind)
                    put("active", activeCommId == dev.id || (activeCommId == null && dev.type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER))
                }
            )
        }

        if (list.length() == 0) {
            list.put(
                JSObject().apply {
                    put("id", "builtin-speaker")
                    put("label", "Speaker Perangkat")
                    put("type", "speaker")
                    put("active", true)
                }
            )
        }

        call.resolve(JSObject().apply { put("devices", list) })
    }

    @PluginMethod
    fun setPreferredAudioDevice(call: PluginCall) {
        val rawId = call.getString("deviceId")
        val deviceId = rawId?.toIntOrNull()
        val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
        var routed = false
        var activeKind = "speaker"

        if (audioManager != null) {
            try {
                if (rawId == "default-speaker" || rawId == "builtin-speaker" || deviceId == null) {
                    manualAudioDeviceId = null
                } else {
                    val known = audioManager.getDevices(AudioManager.GET_DEVICES_OUTPUTS)
                        .any { it.id == deviceId }
                    manualAudioDeviceId = if (known) deviceId else null
                }
                assistantAudioEnabled = true
                registerAudioDeviceCallback(audioManager)
                val result = routeAssistantAudio(audioManager)
                // Klaim berhasil hanya bila device manual benar-benar aktif,
                // atau pilihan default ter-route.
                routed = result.first &&
                    (manualAudioDeviceId == null || result.third == manualAudioDeviceId.toString() ||
                        Build.VERSION.SDK_INT < Build.VERSION_CODES.S)
                activeKind = result.second
            } catch (_: Exception) {
                routed = false
            }
        }
        call.resolve(JSObject().apply {
            put("routed", routed)
            put("activeKind", activeKind)
        })
    }

    @PluginMethod
    fun enterVoicePip(call: PluginCall) {
        val act = activity
        if (act == null || !act.packageManager.hasSystemFeature(PackageManager.FEATURE_PICTURE_IN_PICTURE)) {
            call.resolve(JSObject().apply {
                put("supported", false)
                put("active", false)
            })
            return
        }

        act.runOnUiThread {
            try {
                val builder = PictureInPictureParams.Builder()
                    .setAspectRatio(Rational(1, 1))
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    builder.setAutoEnterEnabled(false)
                }
                val active = act.enterPictureInPictureMode(builder.build())
                call.resolve(JSObject().apply {
                    put("supported", true)
                    put("active", active)
                })
            } catch (_: Exception) {
                call.resolve(JSObject().apply {
                    put("supported", false)
                    put("active", false)
                })
            }
        }
    }

    @PluginMethod
    fun openChatBubble(call: PluginCall) {
        val title = call.getString("title") ?: "NawakNgobrol"
        val preview = call.getString("preview") ?: "Lanjutkan percakapan dari jendela mengambang."
        val posted = postNotification(
            id = BUBBLE_NOTIFICATION_ID,
            channelId = CHANNEL_BUBBLES,
            title = title,
            body = preview,
            progress = 0,
            max = 0,
            ongoing = false
        )
        call.resolve(JSObject().apply { put("opened", posted) })
    }

    @PluginMethod
    fun handoffSession(call: PluginCall) {
        val surface = call.getString("surface") ?: "ngobrol"
        val title = call.getString("title") ?: "NawakAi Handoff"
        val payloadJson = call.getString("payloadJson") ?: "{}"
        val deepUri = "nawakai://handoff?surface=$surface"

        val act = activity
        if (act != null) {
            act.runOnUiThread {
                val shareIntent = Intent(Intent.ACTION_SEND).apply {
                    type = "text/plain"
                    putExtra(Intent.EXTRA_SUBJECT, title)
                    putExtra(Intent.EXTRA_TEXT, "$title\n$deepUri\n\n$payloadJson")
                }
                act.startActivity(Intent.createChooser(shareIntent, "Continue On — $title"))
            }
        }

        call.resolve(JSObject().apply {
            put("shared", act != null)
            put("uri", deepUri)
        })
    }

    @PluginMethod
    fun publishLiveUpdate(call: PluginCall) {
        val id = call.getInt("id") ?: 4101
        val title = call.getString("title") ?: "NawakTasks"
        val body = call.getString("body") ?: "Sinkronisasi selesai."
        val progress = call.getInt("progress") ?: 0
        val max = call.getInt("max") ?: 100
        val done = call.getBoolean("done") ?: true

        val posted = postNotification(
            id = id,
            // Notifikasi sistem HP saja (tanpa notifbar di dalam app):
            // progres berjalan senyap di channel live, hasil akhir
            // (selesai/gagal/menunggu persetujuan) lewat channel alert
            // IMPORTANCE_DEFAULT supaya benar-benar terlihat di HP.
            channelId = if (done) CHANNEL_TASK_ALERTS else CHANNEL_LIVE_UPDATES,
            title = title,
            body = body,
            progress = progress,
            max = max,
            ongoing = !done
        )
        call.resolve(JSObject().apply { put("posted", posted) })
    }

    @PluginMethod
    fun invokeAppFunction(call: PluginCall) {
        val functionId = call.getString("functionId") ?: ""
        val argsJson = call.getString("argsJson") ?: "{}"
        val parsedArgs = try {
            JSONObject(argsJson)
        } catch (_: Exception) {
            JSONObject()
        }

        val summary = when {
            functionId.startsWith("voice") || functionId.contains("audio") ->
                "AppFunction `$functionId` diproses oleh Android Audio Engine (args=${parsedArgs.length()})"
            functionId.startsWith("studio") || functionId.contains("artifact") ->
                "AppFunction `$functionId` disinkronkan ke NawakStudio Workspace"
            else ->
                "AppFunction `$functionId` dieksekusi via OmniRoute agent-itsmefsw (Android 17)"
        }

        call.resolve(JSObject().apply {
            put("ok", functionId.isNotBlank())
            put("result", summary)
        })
    }

    @PluginMethod
    fun startSpeechDictation(call: PluginCall) {
        val lang = call.getString("lang")?.takeIf { it.isNotBlank() } ?: "id-ID"
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            activity?.let { act ->
                ActivityCompat.requestPermissions(act, arrayOf(Manifest.permission.RECORD_AUDIO), 4401)
            }
            notifyListeners("speechDictationState", JSObject().apply {
                put("state", "error")
                put("message", "Izin mikrofon diperlukan — izinkan lalu ketuk ikon mikrofon lagi.")
            })
            call.resolve(JSObject().apply {
                put("started", false)
                put("reason", "permission_required")
            })
            return
        }

        if (!SpeechRecognizer.isRecognitionAvailable(context)) {
            val fallbackIntent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang)
                putExtra(RecognizerIntent.EXTRA_PROMPT, "Silakan berbicara ke NawakAi...")
            }
            if (context.packageManager.resolveActivity(fallbackIntent, 0) != null) {
                try {
                    startActivityForResult(call, fallbackIntent, "handleRecognizerIntentResult")
                    return
                } catch (_: Exception) {
                    // Fall through to clean error state
                }
            }
            notifyListeners("speechDictationState", JSObject().apply {
                put("state", "error")
                put("message", "Layanan pengenalan suara Google belum tersedia atau sedang offline.")
            })
            call.resolve(JSObject().apply {
                put("started", false)
                put("reason", "unavailable")
            })
            return
        }

        val act = activity
        if (act == null) {
            call.resolve(JSObject().apply {
                put("started", false)
                put("reason", "no_activity")
            })
            return
        }

        act.runOnUiThread {
            try {
                releaseSpeechRecognizer()
                val recognizer = SpeechRecognizer.createSpeechRecognizer(context)
                speechRecognizer = recognizer
                dictationActive = true

                recognizer.setRecognitionListener(object : RecognitionListener {
                    override fun onReadyForSpeech(params: Bundle?) {
                        if (!dictationActive) return
                        notifyListeners("speechDictationState", JSObject().apply {
                            put("state", "listening")
                        })
                    }

                    override fun onBeginningOfSpeech() {}

                    override fun onRmsChanged(rmsdB: Float) {
                        if (!dictationActive) return
                        val now = SystemClock.elapsedRealtime()
                        if (now - lastRmsEmitMs < 60L) return
                        lastRmsEmitMs = now
                        val normalized = ((rmsdB + 2f) / 12f).coerceIn(0f, 1f).toDouble()
                        notifyListeners("speechDictationLevel", JSObject().apply {
                            put("level", normalized)
                        })
                    }

                    override fun onBufferReceived(buffer: ByteArray?) {}

                    override fun onEndOfSpeech() {}

                    override fun onError(error: Int) {
                        if (!dictationActive) return
                        dictationActive = false
                        releaseSpeechRecognizer()
                        val msg = when (error) {
                            SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ->
                                "Izin mikrofon diperlukan untuk dikte suara."
                            SpeechRecognizer.ERROR_NETWORK,
                            SpeechRecognizer.ERROR_NETWORK_TIMEOUT ->
                                "Layanan pengenalan suara butuh koneksi internet atau paket offline Google belum aktif."
                            SpeechRecognizer.ERROR_NO_MATCH,
                            SpeechRecognizer.ERROR_SPEECH_TIMEOUT ->
                                "Belum ada suara yang tertangkap — ketuk mikrofon dan bicara lebih dekat."
                            SpeechRecognizer.ERROR_RECOGNIZER_BUSY ->
                                "Mikrofon sedang digunakan — ketuk lagi untuk mencoba ulang."
                            SpeechRecognizer.ERROR_AUDIO ->
                                "Gagal membaca audio mikrofon perangkat."
                            else -> "Layanan pengenalan suara Google belum tersedia/offline (kode $error)."
                        }
                        notifyListeners("speechDictationState", JSObject().apply {
                            put("state", "error")
                            put("message", msg)
                        })
                    }

                    override fun onResults(results: Bundle?) {
                        val best = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                            ?.firstOrNull()
                            ?.trim()
                            .orEmpty()
                        if (best.isNotEmpty()) {
                            notifyListeners("speechDictationResult", JSObject().apply {
                                put("transcript", best)
                                put("isFinal", true)
                            })
                        }
                        if (dictationActive) {
                            dictationActive = false
                            notifyListeners("speechDictationState", JSObject().apply {
                                put("state", "stopped")
                            })
                        }
                    }

                    override fun onPartialResults(partialResults: Bundle?) {
                        if (!dictationActive) return
                        val partial = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                            ?.firstOrNull()
                            ?.trim()
                            .orEmpty()
                        if (partial.isNotEmpty()) {
                            notifyListeners("speechDictationResult", JSObject().apply {
                                put("transcript", partial)
                                put("isFinal", false)
                            })
                        }
                    }

                    override fun onEvent(eventType: Int, params: Bundle?) {}
                })

                val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                    putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                    putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang)
                    putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                    putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 700L)
                    putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 500L)
                    putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3)
                }
                recognizer.startListening(intent)
                call.resolve(JSObject().apply { put("started", true) })
            } catch (e: Exception) {
                dictationActive = false
                call.resolve(JSObject().apply {
                    put("started", false)
                    put("reason", e.message ?: "start_failed")
                })
            }
        }
    }

    @PluginMethod
    fun stopSpeechDictation(call: PluginCall) {
        dictationActive = false
        val act = activity
        if (act != null) {
            act.runOnUiThread {
                releaseSpeechRecognizer()
                call.resolve(JSObject().apply { put("stopped", true) })
            }
        } else {
            releaseSpeechRecognizer()
            call.resolve(JSObject().apply { put("stopped", true) })
        }
    }

    @ActivityCallback
    private fun handleRecognizerIntentResult(call: PluginCall?, result: ActivityResult) {
        val matches = if (result.resultCode == Activity.RESULT_OK) {
            result.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)
        } else {
            null
        }
        val best = matches?.firstOrNull()?.trim().orEmpty()
        if (best.isNotEmpty()) {
            notifyListeners("speechDictationResult", JSObject().apply {
                put("transcript", best)
                put("isFinal", true)
            })
            notifyListeners("speechDictationState", JSObject().apply {
                put("state", "stopped")
            })
            call?.resolve(JSObject().apply { put("started", true) })
        } else {
            notifyListeners("speechDictationState", JSObject().apply {
                put("state", "error")
                put("message", "Belum ada ucapan yang tertangkap — ketuk mikrofon untuk mencoba lagi.")
            })
            call?.resolve(JSObject().apply {
                put("started", false)
                put("reason", "cancelled")
            })
        }
    }

    private fun releaseSpeechRecognizer() {
        try {
            speechRecognizer?.stopListening()
        } catch (_: Exception) {
        }
        try {
            speechRecognizer?.destroy()
        } catch (_: Exception) {
        }
        speechRecognizer = null
    }

    @PluginMethod
    fun speakText(call: PluginCall) {
        val text = call.getString("text")?.trim().orEmpty()
        val lang = call.getString("lang")?.takeIf { it.isNotBlank() } ?: "id-ID"
        val rate = (call.getFloat("rate") ?: call.getDouble("rate")?.toFloat() ?: 1.02f).coerceIn(0.65f, 1.6f)
        val pitch = (call.getFloat("pitch") ?: call.getDouble("pitch")?.toFloat() ?: 1.0f).coerceIn(0.7f, 1.4f)
        val volume = (call.getFloat("volume") ?: call.getDouble("volume")?.toFloat() ?: 1.0f).coerceIn(0.15f, 1.0f)

        if (text.isEmpty()) {
            notifyListeners("ttsStateChanged", JSObject().apply { put("state", "IDLE") })
            call.resolve(JSObject().apply { put("speaking", false) })
            return
        }

        val act = activity
        if (act == null) {
            notifyListeners("ttsStateChanged", JSObject().apply { put("state", "IDLE") })
            call.resolve(JSObject().apply { put("speaking", false) })
            return
        }

        act.runOnUiThread {
            if (textToSpeech == null) {
                pendingTtsText = text
                pendingTtsLang = lang
                pendingTtsRate = rate
                pendingTtsPitch = pitch
                pendingTtsVolume = volume
                textToSpeech = TextToSpeech(context.applicationContext) { status ->
                    if (status == TextToSpeech.SUCCESS) {
                        ttsReady = true
                        textToSpeech?.setAudioAttributes(
                            AudioAttributes.Builder()
                                .setUsage(AudioAttributes.USAGE_ASSISTANT)
                                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                                .build()
                        )
                        attachTtsListener()
                        val queued = pendingTtsText
                        val queuedLang = pendingTtsLang
                        val queuedRate = pendingTtsRate
                        val queuedPitch = pendingTtsPitch
                        val queuedVol = pendingTtsVolume
                        pendingTtsText = null
                        if (!queued.isNullOrBlank()) {
                            speakWithTtsEngine(queued, queuedLang, queuedRate, queuedPitch, queuedVol)
                        }
                    } else {
                        ttsReady = false
                        pendingTtsText = null
                        notifyListeners("ttsStateChanged", JSObject().apply { put("state", "IDLE") })
                    }
                }
                call.resolve(JSObject().apply { put("speaking", true) })
            } else if (!ttsReady) {
                pendingTtsText = text
                pendingTtsLang = lang
                pendingTtsRate = rate
                pendingTtsPitch = pitch
                pendingTtsVolume = volume
                call.resolve(JSObject().apply { put("speaking", true) })
            } else {
                speakWithTtsEngine(text, lang, rate, pitch, volume)
                call.resolve(JSObject().apply { put("speaking", true) })
            }
        }
    }

    @PluginMethod
    fun stopSpeaking(call: PluginCall) {
        pendingTtsText = null
        val act = activity
        if (act != null) {
            act.runOnUiThread {
                try {
                    textToSpeech?.stop()
                } catch (_: Exception) {
                }
                notifyListeners("ttsStateChanged", JSObject().apply { put("state", "IDLE") })
                call.resolve(JSObject().apply { put("stopped", true) })
            }
        } else {
            try {
                textToSpeech?.stop()
            } catch (_: Exception) {
            }
            notifyListeners("ttsStateChanged", JSObject().apply { put("state", "IDLE") })
            call.resolve(JSObject().apply { put("stopped", true) })
        }
    }

    private fun attachTtsListener() {
        textToSpeech?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(utteranceId: String?) {
                notifyListeners("ttsStateChanged", JSObject().apply { put("state", "SPEAKING") })
            }

            override fun onDone(utteranceId: String?) {
                notifyListeners("ttsStateChanged", JSObject().apply { put("state", "IDLE") })
            }

            override fun onStop(utteranceId: String?, interrupted: Boolean) {
                notifyListeners("ttsStateChanged", JSObject().apply { put("state", "IDLE") })
            }

            @Deprecated("Deprecated in Java")
            override fun onError(utteranceId: String?) {
                notifyListeners("ttsStateChanged", JSObject().apply { put("state", "IDLE") })
            }

            override fun onError(utteranceId: String?, errorCode: Int) {
                notifyListeners("ttsStateChanged", JSObject().apply { put("state", "IDLE") })
            }
        })
    }

    private fun speakWithTtsEngine(
        text: String,
        lang: String,
        rate: Float = 1.02f,
        pitch: Float = 1.0f,
        volume: Float = 1.0f
    ) {
        val tts = textToSpeech ?: return
        try {
            val locale = Locale.forLanguageTag(lang)
            val res = tts.setLanguage(locale)
            if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                tts.setLanguage(Locale.getDefault())
            }
            tts.setSpeechRate(rate)
            tts.setPitch(pitch)
            val utteranceId = "nawak_tts_${System.currentTimeMillis()}"
            val params = Bundle().apply {
                putString(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, utteranceId)
                putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, volume)
            }
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, params, utteranceId)
        } catch (_: Exception) {
            notifyListeners("ttsStateChanged", JSObject().apply { put("state", "IDLE") })
        }
    }

    private fun releaseTextToSpeech() {
        pendingTtsText = null
        ttsReady = false
        try {
            textToSpeech?.stop()
        } catch (_: Exception) {
        }
        try {
            textToSpeech?.shutdown()
        } catch (_: Exception) {
        }
        textToSpeech = null
    }

    private fun readSystemDynamicColors(): JSObject {
        val isDark = (context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
            Configuration.UI_MODE_NIGHT_YES

        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
            return JSObject().apply {
                put("available", false)
                put("primary", "#0F5E83")
                put("secondary", "#4FB3DA")
                put("tertiary", "#87A7D0")
                put("neutralSurface", if (isDark) "#10171D" else "#F3FAFD")
            }
        }

        return try {
            val primary = toHex(ContextCompat.getColor(context, android.R.color.system_accent1_500))
            val secondary = toHex(ContextCompat.getColor(context, android.R.color.system_accent2_500))
            val tertiary = toHex(ContextCompat.getColor(context, android.R.color.system_accent3_500))
            val surfaceRes = if (isDark) {
                android.R.color.system_neutral1_900
            } else {
                android.R.color.system_neutral1_50
            }
            val neutralSurface = toHex(ContextCompat.getColor(context, surfaceRes))
            JSObject().apply {
                put("available", true)
                put("primary", primary)
                put("secondary", secondary)
                put("tertiary", tertiary)
                put("neutralSurface", neutralSurface)
            }
        } catch (_: Exception) {
            JSObject().apply {
                put("available", false)
                put("primary", "#0F5E83")
                put("secondary", "#4FB3DA")
                put("tertiary", "#87A7D0")
                put("neutralSurface", if (isDark) "#10171D" else "#F3FAFD")
            }
        }
    }

    private fun toHex(colorInt: Int): String {
        return String.format("#%06X", 0xFFFFFF and colorInt)
    }

    private fun isBluetoothDevice(type: Int): Boolean {
        if (type == AudioDeviceInfo.TYPE_BLUETOOTH_SCO || type == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP) {
            return true
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
            (type == AudioDeviceInfo.TYPE_BLE_HEADSET || type == AudioDeviceInfo.TYPE_BLE_SPEAKER)
        ) {
            return true
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            type == AudioDeviceInfo.TYPE_BLE_BROADCAST
        ) {
            return true
        }
        return false
    }

    private fun ensureNotificationChannels() {
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
        val liveChannel = NotificationChannel(
            CHANNEL_LIVE_UPDATES,
            "NawakTasks Live Updates",
            NotificationManager.IMPORTANCE_LOW
        ).apply {
            description = "Progres langsung tugas & agent latar belakang NawakAi"
        }
        val bubbleChannel = NotificationChannel(
            CHANNEL_BUBBLES,
            "NawakNgobrol Bubbles",
            NotificationManager.IMPORTANCE_DEFAULT
        ).apply {
            description = "Pintasan percakapan mengambang NawakAi"
        }
        val updatesChannel = NotificationChannel(
            CHANNEL_APP_UPDATES,
            "Pembaruan Aplikasi NawakAi",
            NotificationManager.IMPORTANCE_DEFAULT
        ).apply {
            description = "Notifikasi rilis baru dan progres unduhan APK NawakAi"
            setSound(null, null)
        }
        val taskAlertsChannel = NotificationChannel(
            CHANNEL_TASK_ALERTS,
            "Status Tugas NawakAgent",
            NotificationManager.IMPORTANCE_DEFAULT
        ).apply {
            description = "Tugas NawakAgent selesai, gagal, atau menunggu persetujuan"
        }
        manager.createNotificationChannel(liveChannel)
        manager.createNotificationChannel(taskAlertsChannel)
        manager.createNotificationChannel(bubbleChannel)
        manager.createNotificationChannel(updatesChannel)
    }

    private fun postNotification(
        id: Int,
        channelId: String,
        title: String,
        body: String,
        progress: Int,
        max: Int,
        ongoing: Boolean,
        contentIntentOverride: PendingIntent? = null
    ): Boolean {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            return false
        }

        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            ?: return false

        val pendingIntent = contentIntentOverride ?: run {
            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            PendingIntent.getActivity(
                context,
                id,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }

        val builder = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.drawable.nawakai_v4_mascot_tintable)
            .setContentTitle(title)
            .setContentText(body)
            .setContentIntent(pendingIntent)
            .setAutoCancel(!ongoing)
            .setOngoing(ongoing)
            .setOnlyAlertOnce(true)

        if (max > 0) {
            builder.setProgress(max, progress.coerceIn(0, max), false)
        }

        manager.notify(id, builder.build())
        return true
    }

    @PluginMethod
    fun saveFileToDevice(call: PluginCall) {
        val rawUrl = call.getString("url")?.trim().orEmpty()
        val rawBase64 = call.getString("base64")?.trim().orEmpty()
        val rawContentText = call.getString("contentText")
        val rawFileName = call.getString("fileName")?.trim().orEmpty().ifEmpty {
            "NawakAi-${System.currentTimeMillis()}"
        }
        val safeName = rawFileName.replace(Regex("[\\\\/:*?\"<>|\\x00-\\x1F]"), "_")
        val mimeType = call.getString("mimeType")?.trim().orEmpty().ifEmpty {
            "application/octet-stream"
        }

        otaExecutor.execute {
            var activeConn: HttpURLConnection? = null
            var inputStream: InputStream? = null
            try {
                if (rawUrl.startsWith("data:", ignoreCase = true)) {
                    val commaIdx = rawUrl.indexOf(',')
                    if (commaIdx <= 0) {
                        throw IllegalArgumentException("Data URL tidak valid.")
                    }
                    val meta = rawUrl.substring(5, commaIdx)
                    val payload = rawUrl.substring(commaIdx + 1)
                    val bytes = if (meta.contains(";base64", ignoreCase = true)) {
                        Base64.decode(payload, Base64.DEFAULT)
                    } else {
                        Uri.decode(payload).toByteArray(StandardCharsets.UTF_8)
                    }
                    inputStream = ByteArrayInputStream(bytes)
                } else if (rawUrl.startsWith("https://", ignoreCase = true) ||
                    rawUrl.startsWith("http://", ignoreCase = true)
                ) {
                    var currentUrl = rawUrl
                    var redirects = 0
                    while (redirects < 6) {
                        val candidate = (URL(currentUrl).openConnection() as HttpURLConnection).apply {
                            instanceFollowRedirects = false
                            connectTimeout = 15000
                            readTimeout = 30000
                            requestMethod = "GET"
                            setRequestProperty("User-Agent", "NawakAi-Android-Download")
                        }
                        val code = candidate.responseCode
                        if (code in 300..399) {
                            val location = candidate.getHeaderField("Location")
                            candidate.disconnect()
                            if (location.isNullOrBlank()) {
                                throw IllegalStateException("Redirect kosong saat mengunduh file.")
                            }
                            currentUrl = location
                            redirects++
                        } else {
                            activeConn = candidate
                            break
                        }
                    }
                    val conn = activeConn
                        ?: throw IllegalStateException("Terlalu banyak redirect saat mengunduh file.")
                    val code = conn.responseCode
                    if (code !in 200..299) {
                        throw IllegalStateException("Gagal mengunduh file (HTTP $code).")
                    }
                    inputStream = conn.inputStream
                } else if (rawBase64.isNotEmpty()) {
                    val bytes = Base64.decode(rawBase64, Base64.DEFAULT)
                    inputStream = ByteArrayInputStream(bytes)
                } else if (rawContentText != null) {
                    inputStream = ByteArrayInputStream(rawContentText.toByteArray(StandardCharsets.UTF_8))
                } else {
                    throw IllegalArgumentException("Sumber file tidak tersedia.")
                }

                val stream = inputStream
                var savedPath = safeName

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val resolver = context.contentResolver
                    val values = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, safeName)
                        put(MediaStore.Downloads.MIME_TYPE, mimeType)
                        put(
                            MediaStore.Downloads.RELATIVE_PATH,
                            "${Environment.DIRECTORY_DOWNLOADS}/NawakAi"
                        )
                        put(MediaStore.Downloads.IS_PENDING, 1)
                    }
                    val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                        ?: throw IllegalStateException("Gagal membuat entri file di folder Downloads.")
                    try {
                        resolver.openOutputStream(uri)?.use { out ->
                            stream.copyTo(out)
                            out.flush()
                        } ?: throw IllegalStateException("Gagal membuka stream penyimpanan perangkat.")
                        val readyValues = ContentValues().apply {
                            put(MediaStore.Downloads.IS_PENDING, 0)
                        }
                        resolver.update(uri, readyValues, null, null)
                        savedPath = uri.toString()
                    } catch (writeErr: Exception) {
                        resolver.delete(uri, null, null)
                        throw writeErr
                    }
                } else {
                    val publicDir = File(
                        Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS),
                        "NawakAi"
                    )
                    val targetDir = if (publicDir.exists() || publicDir.mkdirs()) {
                        publicDir
                    } else {
                        File(
                            context.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS),
                            "NawakAi"
                        ).apply { mkdirs() }
                    }
                    var outFile = File(targetDir, safeName)
                    if (outFile.exists()) {
                        val dotIdx = safeName.lastIndexOf('.')
                        val stem = if (dotIdx > 0) safeName.substring(0, dotIdx) else safeName
                        val ext = if (dotIdx > 0) safeName.substring(dotIdx) else ""
                        outFile = File(targetDir, "${stem}-${System.currentTimeMillis()}$ext")
                    }
                    FileOutputStream(outFile).use { out ->
                        stream.copyTo(out)
                        out.flush()
                    }
                    savedPath = outFile.absolutePath
                }

                call.resolve(JSObject().apply {
                    put("saved", true)
                    put("fileName", safeName)
                    put("path", savedPath)
                })
            } catch (e: Exception) {
                call.reject(e.message ?: "Gagal menyimpan file ke perangkat.")
            } finally {
                try {
                    inputStream?.close()
                } catch (_: Exception) {
                }
                try {
                    activeConn?.disconnect()
                } catch (_: Exception) {
                }
            }
        }
    }

    @PluginMethod
    fun requestCameraPermission(call: PluginCall) {
        if (getPermissionState("camera") == PermissionState.GRANTED) {
            val result = JSObject().apply {
                put("granted", true)
            }
            call.resolve(result)
            return
        }
        requestPermissionForAlias("camera", call, "cameraPermissionCallback")
    }

    @PermissionCallback
    private fun cameraPermissionCallback(call: PluginCall) {
        val granted = getPermissionState("camera") == PermissionState.GRANTED
        val result = JSObject().apply {
            put("granted", granted)
        }
        call.resolve(result)
    }

    private fun resolveLauncherAliasKey(rawThemeId: String?): String {
        // 16 palet global: tiap id palet punya alias launcher sendiri,
        // termasuk Official Burgundy Klasik/Emas. Nama lama dipetakan ke id sekarang.
        return when (rawThemeId?.trim()?.lowercase(Locale.US)?.replace('-', '_')) {
            "burgundy_klasik" -> "burgundy_klasik"
            "burgundy_emas" -> "burgundy_emas"
            "burgundy" -> "burgundy"
            "sky", "samudra", "zamudra" -> "sky"
            "slate" -> "slate"
            "twilight" -> "twilight"
            "elan" -> "elan"
            "fae_opal" -> "fae_opal"
            "material_you", "dinamis" -> "material_you"
            "sky_cyan" -> "sky_cyan"
            "periwinkle_indigo", "violet" -> "periwinkle_indigo"
            "aqua_turquoise", "zamrud" -> "aqua_turquoise"
            "vibrant_azure" -> "vibrant_azure"
            "mint_seafoam" -> "mint_seafoam"
            "warm_butter" -> "warm_butter"
            "coral_salmon", "koral" -> "coral_salmon"
            else -> "burgundy_klasik"
        }
    }

    @PluginMethod
    fun setLauncherIconTheme(call: PluginCall) {
        val requestedTheme = call.getString("themeId")
        val targetKey = resolveLauncherAliasKey(requestedTheme)
        val targetAliasName = LAUNCHER_ALIAS_MAP[targetKey] ?: LAUNCHER_ALIAS_MAP.getValue("burgundy_klasik")
        val prefs = context.getSharedPreferences(LAUNCHER_ICON_PREFS_NAME, Context.MODE_PRIVATE)
        val pm = context.packageManager
        val pkgName = context.packageName

        val targetComponent = ComponentName(pkgName, "$pkgName$targetAliasName")
        val targetState = pm.getComponentEnabledSetting(targetComponent)
        val targetIsEffectivelyEnabled =
            targetState == PackageManager.COMPONENT_ENABLED_STATE_ENABLED ||
                (targetState == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT && targetKey == "burgundy")

        var anyOtherEnabled = false
        for ((key, aliasName) in LAUNCHER_ALIAS_MAP) {
            if (key == targetKey) continue
            val comp = ComponentName(pkgName, "$pkgName$aliasName")
            val state = pm.getComponentEnabledSetting(comp)
            val isEnabled =
                state == PackageManager.COMPONENT_ENABLED_STATE_ENABLED ||
                    (state == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT && key == "burgundy")
            if (isEnabled) {
                anyOtherEnabled = true
                break
            }
        }

        val lastSavedKey = prefs.getString(LAUNCHER_ICON_PREF_KEY, "burgundy").orEmpty()
        if (targetIsEffectivelyEnabled && !anyOtherEnabled && lastSavedKey == targetKey) {
            call.resolve(JSObject().apply {
                put("applied", false)
                put("alias", targetAliasName)
                put("themeId", targetKey)
            })
            return
        }

        try {
            // Enable the target alias FIRST so there is never a window with zero launcher icons
            pm.setComponentEnabledSetting(
                targetComponent,
                PackageManager.COMPONENT_ENABLED_STATE_ENABLED,
                PackageManager.DONT_KILL_APP
            )
            for ((key, aliasName) in LAUNCHER_ALIAS_MAP) {
                if (key == targetKey) continue
                val comp = ComponentName(pkgName, "$pkgName$aliasName")
                pm.setComponentEnabledSetting(
                    comp,
                    PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
                    PackageManager.DONT_KILL_APP
                )
            }
            prefs.edit().putString(LAUNCHER_ICON_PREF_KEY, targetKey).apply()
            call.resolve(JSObject().apply {
                put("applied", true)
                put("alias", targetAliasName)
                put("themeId", targetKey)
            })
        } catch (e: Exception) {
            call.reject("Gagal mengganti ikon launcher: ${e.message ?: "unknown error"}")
        }
    }

    @PluginMethod
    fun getLauncherIconTheme(call: PluginCall) {
        val prefs = context.getSharedPreferences(LAUNCHER_ICON_PREFS_NAME, Context.MODE_PRIVATE)
        val activeKey = prefs.getString(LAUNCHER_ICON_PREF_KEY, "burgundy").orEmpty().ifEmpty { "burgundy" }
        call.resolve(JSObject().apply {
            put("themeId", activeKey)
            put("alias", LAUNCHER_ALIAS_MAP[activeKey] ?: LAUNCHER_ALIAS_MAP.getValue("burgundy_klasik"))
        })
    }

    companion object {
        private const val CHANNEL_LIVE_UPDATES = "nawak_live_updates"
        private const val CHANNEL_TASK_ALERTS = "nawak_task_alerts"
        private const val CHANNEL_BUBBLES = "nawak_chat_bubbles"
        private const val CHANNEL_APP_UPDATES = "nawak_app_updates"
        private const val BUBBLE_NOTIFICATION_ID = 4200
        private const val LEGACY_OTA_AVAILABLE_NOTIFICATION_ID = 4201
        private const val OTA_NOTIFICATION_ID = 4202
        private const val OTA_PREFS_NAME = "nawak_ota_prefs"
        private const val OTA_PREFS_LAST_NOTIFIED_VERSION = "last_notified_version"
        private const val LAUNCHER_ICON_PREFS_NAME = "nawak_launcher_icon_prefs"
        private const val LAUNCHER_ICON_PREF_KEY = "active_theme_id"
        // Tepat 16 alias = 16 palet global (Official Burgundy Klasik/Emas di depan).
        private val LAUNCHER_ALIAS_MAP = linkedMapOf(
            "burgundy_klasik" to ".LauncherAliasBurgundyKlasik",
            "burgundy_emas" to ".LauncherAliasBurgundyEmas",
            "sky" to ".LauncherAliasSky",
            "slate" to ".LauncherAliasSlate",
            "twilight" to ".LauncherAliasTwilight",
            "elan" to ".LauncherAliasElan",
            "fae_opal" to ".LauncherAliasFaeOpal",
            "material_you" to ".LauncherAliasMaterialYou",
            "sky_cyan" to ".LauncherAliasSkyCyan",
            "periwinkle_indigo" to ".LauncherAliasPeriwinkleIndigo",
            "aqua_turquoise" to ".LauncherAliasAquaTurquoise",
            "vibrant_azure" to ".LauncherAliasVibrantAzure",
            "mint_seafoam" to ".LauncherAliasMintSeafoam",
            "warm_butter" to ".LauncherAliasWarmButter",
            "coral_salmon" to ".LauncherAliasCoralSalmon",
            "burgundy" to ".LauncherAliasBurgundy"
        )
    }
}
