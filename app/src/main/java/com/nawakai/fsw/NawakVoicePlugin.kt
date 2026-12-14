package com.nawakai.fsw

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.net.Uri
import android.os.Build
import android.os.SystemClock
import android.view.KeyEvent
import androidx.core.app.NotificationCompat
import androidx.core.app.Person
import androidx.core.content.ContextCompat
import androidx.core.content.pm.ShortcutInfoCompat
import androidx.core.content.pm.ShortcutManagerCompat
import androidx.core.graphics.drawable.IconCompat
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "NawakVoice")
class NawakVoicePlugin : Plugin() {

    private var audioFocusRequest: AudioFocusRequest? = null
    private var mediaSession: MediaSession? = null

    @Volatile
    internal var isVoiceSessionActive: Boolean = false

    @Volatile
    private var lastHeadsetToggleMs: Long = 0L

    private val focusChangeListener = AudioManager.OnAudioFocusChangeListener { focusChange ->
        when (focusChange) {
            AudioManager.AUDIOFOCUS_LOSS,
            AudioManager.AUDIOFOCUS_LOSS_TRANSIENT -> {
                // Keep session metadata ready; JS stops/pauses TTS if user takes calls
            }
        }
    }

    override fun load() {
        ensureBubbleChannel()
        publishVoiceShortcutInternal()
    }

    override fun handleOnDestroy() {
        isVoiceSessionActive = false
        abandonAudioFocusInternal()
        releaseMediaSession()
        super.handleOnDestroy()
    }

    @PluginMethod
    fun requestAudioFocus(call: PluginCall) {
        val duckOthers = call.getBoolean("duckOthers") ?: true
        val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
        if (audioManager == null) {
            call.resolve(JSObject().apply { put("granted", false) })
            return
        }

        val attrs = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ASSISTANT)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
            .build()

        val focusType = if (duckOthers) {
            AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK
        } else {
            AudioManager.AUDIOFOCUS_GAIN_TRANSIENT
        }

        val req = AudioFocusRequest.Builder(focusType)
            .setAudioAttributes(attrs)
            .setAcceptsDelayedFocusGain(false)
            .setOnAudioFocusChangeListener(focusChangeListener)
            .build()

        audioFocusRequest = req
        val result = audioManager.requestAudioFocus(req)
        call.resolve(JSObject().apply {
            put("granted", result == AudioManager.AUDIOFOCUS_REQUEST_GRANTED)
        })
    }

    @PluginMethod
    fun abandonAudioFocus(call: PluginCall) {
        abandonAudioFocusInternal()
        call.resolve(JSObject().apply { put("abandoned", true) })
    }

    private fun abandonAudioFocusInternal() {
        val req = audioFocusRequest ?: return
        val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
        try {
            audioManager?.abandonAudioFocusRequest(req)
        } catch (_: Exception) {
            // Ignore focus release edge cases
        }
        audioFocusRequest = null
    }

    @PluginMethod
    fun setVoiceSessionActive(call: PluginCall) {
        val active = call.getBoolean("active") ?: false
        isVoiceSessionActive = active

        val act = activity
        if (act != null) {
            act.runOnUiThread {
                if (active) {
                    ensureMediaSessionActive()
                } else {
                    releaseMediaSession()
                }
                call.resolve(JSObject().apply { put("active", active) })
            }
        } else {
            if (!active) releaseMediaSession()
            call.resolve(JSObject().apply { put("active", active) })
        }
    }

    private fun ensureMediaSessionActive() {
        if (mediaSession != null) {
            try {
                mediaSession?.isActive = true
            } catch (_: Exception) {
            }
            return
        }

        try {
            val session = MediaSession(context.applicationContext, "NawakVoiceSession")
            @Suppress("DEPRECATION")
            session.setFlags(
                MediaSession.FLAG_HANDLES_MEDIA_BUTTONS or
                    MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS
            )
            session.setCallback(object : MediaSession.Callback() {
                override fun onMediaButtonEvent(mediaButtonIntent: Intent): Boolean {
                    val keyEvent: KeyEvent? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                        mediaButtonIntent.getParcelableExtra(Intent.EXTRA_KEY_EVENT, KeyEvent::class.java)
                    } else {
                        @Suppress("DEPRECATION")
                        mediaButtonIntent.getParcelableExtra(Intent.EXTRA_KEY_EVENT)
                    }

                    if (keyEvent != null && keyEvent.action == KeyEvent.ACTION_DOWN) {
                        when (keyEvent.keyCode) {
                            KeyEvent.KEYCODE_HEADSETHOOK,
                            KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE,
                            KeyEvent.KEYCODE_MEDIA_PLAY,
                            KeyEvent.KEYCODE_MEDIA_PAUSE -> {
                                emitHeadsetMicToggle()
                                return true
                            }
                        }
                    }
                    return super.onMediaButtonEvent(mediaButtonIntent)
                }

                override fun onPlay() {
                    emitHeadsetMicToggle()
                }

                override fun onPause() {
                    emitHeadsetMicToggle()
                }
            })

            val playbackState = PlaybackState.Builder()
                .setActions(
                    PlaybackState.ACTION_PLAY_PAUSE or
                        PlaybackState.ACTION_PLAY or
                        PlaybackState.ACTION_PAUSE
                )
                .setState(PlaybackState.STATE_PLAYING, 0L, 1.0f)
                .build()
            session.setPlaybackState(playbackState)
            session.isActive = true
            mediaSession = session
        } catch (_: Exception) {
            // Keep app stable if MediaSession cannot be registered on restricted hardware
        }
    }

    private fun releaseMediaSession() {
        try {
            mediaSession?.isActive = false
            mediaSession?.release()
        } catch (_: Exception) {
        }
        mediaSession = null
    }

    internal fun emitHeadsetMicToggle() {
        val now = SystemClock.elapsedRealtime()
        if (now - lastHeadsetToggleMs < 260L) return
        lastHeadsetToggleMs = now
        notifyListeners("headsetMicToggle", JSObject())
    }

    internal fun emitVoiceShortcutLaunched(source: String = "deeplink") {
        notifyListeners("voiceShortcutLaunched", JSObject().apply {
            put("source", source)
        })
    }

    @PluginMethod
    fun launchVoiceBubble(call: PluginCall) {
        val title = call.getString("title") ?: "NawakVoice"
        val preview = call.getString("preview") ?: "Ketuk untuk berbicara dengan NawakVoice"
        val posted = postVoiceBubbleNotification(title, preview)
        call.resolve(JSObject().apply { put("opened", posted) })
    }

    @PluginMethod
    fun publishVoiceShortcut(call: PluginCall) {
        val ok = publishVoiceShortcutInternal()
        call.resolve(JSObject().apply { put("published", ok) })
    }

    internal fun publishVoiceShortcutInternal(): Boolean {
        return try {
            val shortcutIntent = Intent(context, MainActivity::class.java).apply {
                action = Intent.ACTION_VIEW
                data = Uri.parse("nawakai://voice")
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val person = Person.Builder()
                .setName("NawakVoice")
                .setImportant(true)
                .build()

            val shortcut = ShortcutInfoCompat.Builder(context, VOICE_SHORTCUT_ID)
                .setShortLabel("NawakVoice")
                .setLongLabel("Bicara dengan NawakVoice")
                .setIcon(IconCompat.createWithResource(context, R.drawable.nawakai_v4_mascot_tintable))
                .setLongLived(true)
                .setPerson(person)
                .setIntent(shortcutIntent)
                .build()

            ShortcutManagerCompat.pushDynamicShortcut(context, shortcut)
            true
        } catch (_: Exception) {
            false
        }
    }

    private fun ensureBubbleChannel() {
        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
        val channel = NotificationChannel(
            CHANNEL_VOICE_BUBBLE,
            "NawakVoice Quick Bubble",
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = "Akses cepat NawakVoice melalui gelembung mengambang"
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                setAllowBubbles(true)
            }
        }
        manager.createNotificationChannel(channel)
    }

    private fun postVoiceBubbleNotification(title: String, preview: String): Boolean {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            return false
        }

        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            ?: return false

        publishVoiceShortcutInternal()

        val bubbleIntent = Intent(context, MainActivity::class.java).apply {
            action = Intent.ACTION_VIEW
            data = Uri.parse("nawakai://voice")
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val piFlags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE
        } else {
            PendingIntent.FLAG_UPDATE_CURRENT
        }
        val bubblePendingIntent = PendingIntent.getActivity(context, 4302, bubbleIntent, piFlags)

        val person = Person.Builder()
            .setName("NawakVoice")
            .setImportant(true)
            .build()

        val builder = NotificationCompat.Builder(context, CHANNEL_VOICE_BUBBLE)
            .setSmallIcon(R.drawable.nawakai_v4_mascot_tintable)
            .setContentTitle(title)
            .setContentText(preview)
            .setContentIntent(bubblePendingIntent)
            .setShortcutId(VOICE_SHORTCUT_ID)
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setAutoCancel(true)
            .addPerson(person)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            val bubbleMeta = NotificationCompat.BubbleMetadata.Builder(
                bubblePendingIntent,
                IconCompat.createWithResource(context, R.drawable.nawakai_v4_mascot_tintable)
            )
                .setDesiredHeight(540)
                .setAutoExpandBubble(true)
                .setSuppressNotification(false)
                .build()
            builder.setBubbleMetadata(bubbleMeta)
        }

        manager.notify(VOICE_BUBBLE_NOTIF_ID, builder.build())
        return true
    }

    companion object {
        private const val CHANNEL_VOICE_BUBBLE = "nawak_voice_bubble"
        private const val VOICE_SHORTCUT_ID = "nawakai_voice_quick"
        private const val VOICE_BUBBLE_NOTIF_ID = 4300
    }
}
