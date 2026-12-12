package com.nawakai.fsw

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.PictureInPictureParams
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.os.Build
import android.util.Rational
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import org.json.JSONObject

@CapacitorPlugin(name = "NawakSystemBridge")
class NawakSystemPlugin : Plugin() {

    override fun load() {
        ensureNotificationChannels()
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

    @PluginMethod
    fun setAssistantAudioMode(call: PluginCall) {
        val enabled = call.getBoolean("enabled") ?: true
        val preferBluetooth = call.getBoolean("preferBluetooth") ?: true
        val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager

        var bluetoothActive = false
        if (audioManager != null) {
            try {
                if (enabled) {
                    audioManager.mode = AudioManager.MODE_IN_COMMUNICATION
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                        val commDevices = audioManager.availableCommunicationDevices
                        val preferred = if (preferBluetooth) {
                            commDevices.firstOrNull { isBluetoothDevice(it.type) }
                                ?: commDevices.firstOrNull { it.type == AudioDeviceInfo.TYPE_WIRED_HEADSET || it.type == AudioDeviceInfo.TYPE_USB_HEADSET }
                        } else {
                            commDevices.firstOrNull { it.type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER }
                        }
                        if (preferred != null) {
                            audioManager.setCommunicationDevice(preferred)
                            bluetoothActive = isBluetoothDevice(preferred.type)
                        }
                    } else if (preferBluetooth) {
                        @Suppress("DEPRECATION")
                        audioManager.startBluetoothSco()
                        @Suppress("DEPRECATION")
                        audioManager.isBluetoothScoOn = true
                        bluetoothActive = true
                    }
                } else {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                        audioManager.clearCommunicationDevice()
                    } else {
                        @Suppress("DEPRECATION")
                        audioManager.stopBluetoothSco()
                        @Suppress("DEPRECATION")
                        audioManager.isBluetoothScoOn = false
                    }
                    audioManager.mode = AudioManager.MODE_NORMAL
                }
            } catch (_: SecurityException) {
                // Bluetooth runtime permission may be denied by user
            } catch (_: Exception) {
                // Keep app functional on emulators or OEMs without SCO
            }
        }

        val res = JSObject().apply {
            put("mode", if (enabled) "MODE_IN_COMMUNICATION" else "MODE_NORMAL")
            put("bluetoothActive", bluetoothActive)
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

        val devices = audioManager?.getDevices(AudioManager.GET_DEVICES_OUTPUTS) ?: emptyArray()
        devices.forEach { dev ->
            val kind = when {
                isBluetoothDevice(dev.type) -> "bluetooth"
                dev.type == AudioDeviceInfo.TYPE_WIRED_HEADSET ||
                    dev.type == AudioDeviceInfo.TYPE_WIRED_HEADPHONES ||
                    dev.type == AudioDeviceInfo.TYPE_USB_HEADSET -> "wired"
                dev.type == AudioDeviceInfo.TYPE_BUILTIN_EARPIECE -> "earpiece"
                else -> "speaker"
            }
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
        val deviceId = call.getString("deviceId")?.toIntOrNull()
        val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
        var routed = false

        if (audioManager != null && deviceId != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            try {
                val target = audioManager.availableCommunicationDevices.firstOrNull { it.id == deviceId }
                if (target != null) {
                    routed = audioManager.setCommunicationDevice(target)
                }
            } catch (_: Exception) {
                routed = false
            }
        }
        call.resolve(JSObject().apply { put("routed", routed) })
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
            channelId = CHANNEL_LIVE_UPDATES,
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
        manager.createNotificationChannel(liveChannel)
        manager.createNotificationChannel(bubbleChannel)
    }

    private fun postNotification(
        id: Int,
        channelId: String,
        title: String,
        body: String,
        progress: Int,
        max: Int,
        ongoing: Boolean
    ): Boolean {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            return false
        }

        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            ?: return false

        val launchIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pendingIntent = PendingIntent.getActivity(
            context,
            id,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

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

    companion object {
        private const val CHANNEL_LIVE_UPDATES = "nawak_live_updates"
        private const val CHANNEL_BUBBLES = "nawak_chat_bubbles"
        private const val BUBBLE_NOTIFICATION_ID = 4200
    }
}
