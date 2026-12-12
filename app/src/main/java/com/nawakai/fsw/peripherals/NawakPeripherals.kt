package com.nawakai.fsw.peripherals

import android.Manifest
import android.annotation.SuppressLint
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.BitmapFactory
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.OpenableColumns
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.core.content.FileProvider
import com.nawakai.fsw.BuildConfig
import com.nawakai.fsw.R
import com.nawakai.fsw.data.AttachmentItem
import com.nawakai.fsw.data.NawakUserPrefs
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import java.io.File
import java.util.Locale
import kotlin.math.abs
import kotlin.math.sin
import kotlin.math.sqrt

object NawakPermissionHelper {
    fun hasMicPermission(context: Context): Boolean =
        ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) ==
            PackageManager.PERMISSION_GRANTED

    fun hasNotificationPermission(context: Context): Boolean =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
                PackageManager.PERMISSION_GRANTED
        } else {
            NotificationManagerCompat.from(context).areNotificationsEnabled()
        }
}

class NawakAudioMonitor {
    private var captureJob: Job? = null

    @SuppressLint("MissingPermission")
    fun start(
        context: Context,
        scope: CoroutineScope,
        onLevels: (level: Float, low: Float, mid: Float, high: Float, liveHardware: Boolean) -> Unit
    ) {
        stop()
        val hasPerm = NawakPermissionHelper.hasMicPermission(context)
        captureJob = scope.launch(Dispatchers.IO) {
            var recorder: AudioRecord? = null
            var hardwareActive = false
            val sampleRate = 16000
            val minBuf = AudioRecord.getMinBufferSize(
                sampleRate,
                AudioFormat.CHANNEL_IN_MONO,
                AudioFormat.ENCODING_PCM_16BIT
            )
            if (hasPerm && minBuf > 0) {
                try {
                    val rec = AudioRecord(
                        MediaRecorder.AudioSource.MIC,
                        sampleRate,
                        AudioFormat.CHANNEL_IN_MONO,
                        AudioFormat.ENCODING_PCM_16BIT,
                        maxOf(minBuf, 2048)
                    )
                    if (rec.state == AudioRecord.STATE_INITIALIZED) {
                        rec.startRecording()
                        recorder = rec
                        hardwareActive = true
                    } else {
                        rec.release()
                    }
                } catch (_: Throwable) {
                    hardwareActive = false
                }
            }

            val buffer = ShortArray(1024)
            var phase = 0f
            try {
                while (isActive) {
                    if (hardwareActive && recorder != null) {
                        val read = recorder.read(buffer, 0, buffer.size)
                        if (read > 0) {
                            var sumSq = 0.0
                            var lowAcc = 0.0
                            var midAcc = 0.0
                            var highAcc = 0.0
                            for (i in 0 until read) {
                                val norm = buffer[i] / 32768.0
                                sumSq += norm * norm
                                val diff = if (i > 0) abs(norm - (buffer[i - 1] / 32768.0)) else 0.0
                                if (i % 4 == 0) lowAcc += abs(norm)
                                midAcc += abs(norm)
                                highAcc += diff
                            }
                            val rms = sqrt(sumSq / read).toFloat()
                            val level = (rms * 5.2f).coerceIn(0.04f, 1.0f)
                            val low = ((lowAcc / (read / 4 + 1)).toFloat() * 4.5f).coerceIn(0.05f, 1.0f)
                            val mid = ((midAcc / read).toFloat() * 4.8f).coerceIn(0.05f, 1.0f)
                            val high = ((highAcc / read).toFloat() * 6.0f).coerceIn(0.05f, 1.0f)
                            onLevels(level, low, mid, high, true)
                        }
                        delay(50L)
                    } else {
                        phase += 0.24f
                        val level = (0.36f + 0.28f * sin(phase)).coerceIn(0.1f, 0.95f)
                        val low = (0.4f + 0.3f * sin(phase * 0.8f)).coerceIn(0.1f, 1f)
                        val mid = (0.35f + 0.35f * sin(phase * 1.4f + 0.8f)).coerceIn(0.1f, 1f)
                        val high = (0.28f + 0.32f * sin(phase * 2.1f + 1.5f)).coerceIn(0.1f, 1f)
                        onLevels(level, low, mid, high, false)
                        delay(60L)
                    }
                }
            } finally {
                try {
                    recorder?.stop()
                } catch (_: Throwable) {
                }
                try {
                    recorder?.release()
                } catch (_: Throwable) {
                }
            }
        }
    }

    fun stop() {
        captureJob?.cancel()
        captureJob = null
    }
}

class NawakSpeechController(
    context: Context,
    private val onSpeakingChanged: (String?) -> Unit
) {
    private val appCtx = context.applicationContext
    private var ttsReady = false
    private var tts: TextToSpeech? = null
    private var speechRecognizer: SpeechRecognizer? = null

    init {
        try {
            tts = TextToSpeech(appCtx) { status ->
                ttsReady = status == TextToSpeech.SUCCESS
                tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                    override fun onStart(utteranceId: String?) {}
                    override fun onDone(utteranceId: String?) {
                        onSpeakingChanged(null)
                    }
                    @Deprecated("Deprecated in Java")
                    override fun onError(utteranceId: String?) {
                        onSpeakingChanged(null)
                    }
                })
            }
        } catch (_: Throwable) {
            ttsReady = false
        }
    }

    fun speak(utteranceId: String, text: String, prefs: NawakUserPrefs): Boolean {
        val engine = tts ?: return false
        if (!ttsReady) return false
        val cleanText = text
            .replace(Regex("[`*_#]"), " ")
            .replace(Regex("\\s+"), " ")
            .trim()
        if (cleanText.isBlank()) return false

        val lang = prefs.resolvedLanguage()
        val locale = if (lang == "en") Locale.US else Locale("id", "ID")
        val availability = engine.isLanguageAvailable(locale)
        if (availability >= TextToSpeech.LANG_AVAILABLE) {
            engine.language = locale
        } else {
            engine.language = Locale.US
        }

        val pitch = when (prefs.preferredVoice) {
            "Nawak Calm" -> 0.90f
            "Nawak Bright" -> 1.12f
            else -> 1.0f // Nawak Warm
        }
        engine.setPitch(pitch)
        engine.setSpeechRate(prefs.speechRate.coerceIn(0.75f, 1.5f))

        onSpeakingChanged(utteranceId)
        val params = Bundle().apply {
            putString(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, utteranceId)
        }
        val res = engine.speak(cleanText, TextToSpeech.QUEUE_FLUSH, params, utteranceId)
        if (res != TextToSpeech.SUCCESS) {
            onSpeakingChanged(null)
            return false
        }
        return true
    }

    fun stopSpeaking() {
        try {
            tts?.stop()
        } catch (_: Throwable) {
        }
        onSpeakingChanged(null)
    }

    fun isSttAvailable(): Boolean = try {
        SpeechRecognizer.isRecognitionAvailable(appCtx)
    } catch (_: Throwable) {
        false
    }

    fun startDictation(
        languageCode: String,
        onPartial: (String) -> Unit,
        onFinal: (String) -> Unit,
        onError: (String) -> Unit
    ): Boolean {
        if (!NawakPermissionHelper.hasMicPermission(appCtx) || !isSttAvailable()) {
            return false
        }
        stopDictation()
        return try {
            val recognizer = SpeechRecognizer.createSpeechRecognizer(appCtx)
            recognizer.setRecognitionListener(object : RecognitionListener {
                override fun onReadyForSpeech(params: Bundle?) {}
                override fun onBeginningOfSpeech() {}
                override fun onRmsChanged(rmsdB: Float) {}
                override fun onBufferReceived(buffer: ByteArray?) {}
                override fun onEndOfSpeech() {}
                override fun onError(error: Int) {
                    onError("Pengenalan suara berakhir (kode $error).")
                }
                override fun onResults(results: Bundle?) {
                    val matches = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                    val best = matches?.firstOrNull()?.trim().orEmpty()
                    if (best.isNotEmpty()) onFinal(best)
                    else onError("Tidak ada ucapan terdeteksi.")
                }
                override fun onPartialResults(partialResults: Bundle?) {
                    val matches = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                    val best = matches?.firstOrNull()?.trim().orEmpty()
                    if (best.isNotEmpty()) onPartial(best)
                }
                override fun onEvent(eventType: Int, params: Bundle?) {}
            })
            val tag = if (languageCode == "en") "en-US" else "id-ID"
            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, tag)
                putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
            }
            speechRecognizer = recognizer
            recognizer.startListening(intent)
            true
        } catch (_: Throwable) {
            false
        }
    }

    fun stopDictation() {
        try {
            speechRecognizer?.stopListening()
            speechRecognizer?.destroy()
        } catch (_: Throwable) {
        }
        speechRecognizer = null
    }

    fun release() {
        stopDictation()
        try {
            tts?.stop()
            tts?.shutdown()
        } catch (_: Throwable) {
        }
        tts = null
    }
}

object NawakNotificationHelper {
    private const val CHANNEL_ID = "nawakai_tasks_channel"

    fun ensureChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val mgr = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
            if (mgr.getNotificationChannel(CHANNEL_ID) == null) {
                val ch = NotificationChannel(
                    CHANNEL_ID,
                    "Status Tugas NawakAi",
                    NotificationManager.IMPORTANCE_DEFAULT
                ).apply {
                    description = "Notifikasi persetujuan dan penyelesaian tugas NawakAi"
                }
                mgr.createNotificationChannel(ch)
            }
        }
    }

    @SuppressLint("MissingPermission")
    fun postTaskNotification(
        context: Context,
        prefs: NawakUserPrefs,
        title: String,
        body: String,
        notifId: Int
    ) {
        if (!prefs.notificationsEnabled || !prefs.taskAlertsEnabled) return
        if (!NawakPermissionHelper.hasNotificationPermission(context)) return
        ensureChannel(context)
        try {
            val notification = NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_nawak_launcher)
                .setContentTitle(title)
                .setContentText(body)
                .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                .setAutoCancel(true)
                .build()
            NotificationManagerCompat.from(context).notify(notifId, notification)
        } catch (_: Throwable) {
        }
    }
}

object NawakFileHelper {
    fun readAttachmentFromUri(context: Context, uri: Uri): AttachmentItem {
        var displayName = "Lampiran-${System.currentTimeMillis()}"
        var sizeBytes = -1L
        try {
            context.contentResolver.query(uri, null, null, null, null)?.use { cursor ->
                if (cursor.moveToFirst()) {
                    val nameIdx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    val sizeIdx = cursor.getColumnIndex(OpenableColumns.SIZE)
                    if (nameIdx >= 0) {
                        displayName = cursor.getString(nameIdx) ?: displayName
                    }
                    if (sizeIdx >= 0 && !cursor.isNull(sizeIdx)) {
                        sizeBytes = cursor.getLong(sizeIdx)
                    }
                }
            }
        } catch (_: Throwable) {
        }

        val mime = try {
            context.contentResolver.getType(uri).orEmpty()
        } catch (_: Throwable) {
            ""
        }
        val lower = displayName.lowercase(Locale.ROOT)
        val kind = when {
            mime.startsWith("image/") || lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".webp") -> "image"
            mime == "application/pdf" || lower.endsWith(".pdf") -> "pdf"
            lower.endsWith(".kt") || lower.endsWith(".ts") || lower.endsWith(".tsx") || lower.endsWith(".js") || lower.endsWith(".json") || lower.endsWith(".xml") || lower.endsWith(".py") || lower.endsWith(".html") || lower.endsWith(".css") -> "code"
            else -> "text"
        }

        val sizeLabel = when {
            sizeBytes < 0 -> "Lokal"
            sizeBytes < 1024 -> "$sizeBytes B"
            sizeBytes < 1024 * 1024 -> "${sizeBytes / 1024} KB"
            else -> String.format(Locale.US, "%.1f MB", sizeBytes / (1024f * 1024f))
        }

        var snippet = when (kind) {
            "image" -> "Gambar dari perangkat dipilih untuk dianalisis NawakAi."
            "pdf" -> "Dokumen PDF dari perangkat dilampirkan ke percakapan."
            "code" -> "Berkas kode lokal siap dianalisis atau diteruskan ke NawakStudio."
            else -> "Berkas lokal dilampirkan ke percakapan."
        }

        if (kind == "code" || kind == "text") {
            try {
                context.contentResolver.openInputStream(uri)?.bufferedReader()?.use { reader ->
                    val preview = reader.readText().take(240).replace(Regex("\\s+"), " ").trim()
                    if (preview.isNotEmpty()) {
                        snippet = preview
                    }
                }
            } catch (_: Throwable) {
            }
        }

        return AttachmentItem(
            id = "att-${System.currentTimeMillis()}",
            name = displayName,
            type = kind,
            sizeLabel = sizeLabel,
            previewSummary = snippet,
            localUri = uri.toString()
        )
    }

    fun readTextFileForStudio(context: Context, uri: Uri): Triple<String, String, String>? {
        val meta = readAttachmentFromUri(context, uri)
        val ext = meta.name.substringAfterLast('.', "txt").lowercase(Locale.ROOT)
        val content = try {
            context.contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText().take(12000) }
                ?: "// Berkas ${meta.name} (${meta.sizeLabel})"
        } catch (_: Throwable) {
            "// Tidak dapat membaca isi biner ${meta.name}"
        }
        return Triple(meta.name, ext, content)
    }

    fun createCameraPhotoUri(context: Context): Uri? {
        return try {
            val dir = File(context.cacheDir, "camera_photos").apply { mkdirs() }
            val photoFile = File(dir, "nawak_cam_${System.currentTimeMillis()}.jpg")
            FileProvider.getUriForFile(
                context,
                "${BuildConfig.APPLICATION_ID}.fileprovider",
                photoFile
            )
        } catch (_: Throwable) {
            null
        }
    }

    fun loadThumbnailBitmap(context: Context, uriString: String?, maxSizePx: Int = 360): ImageBitmap? {
        if (uriString.isNullOrBlank()) return null
        return try {
            val uri = Uri.parse(uriString)
            val boundsOpts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            context.contentResolver.openInputStream(uri)?.use { stream ->
                BitmapFactory.decodeStream(stream, null, boundsOpts)
            }
            var sampleSize = 1
            val maxDim = maxOf(boundsOpts.outWidth, boundsOpts.outHeight)
            if (maxDim > maxSizePx) {
                while (maxDim / sampleSize > maxSizePx * 2) {
                    sampleSize *= 2
                }
            }
            val decodeOpts = BitmapFactory.Options().apply { inSampleSize = sampleSize }
            val bmp = context.contentResolver.openInputStream(uri)?.use { stream ->
                BitmapFactory.decodeStream(stream, null, decodeOpts)
            }
            bmp?.asImageBitmap()
        } catch (_: Throwable) {
            null
        }
    }

    fun sharePlainText(context: Context, text: String) {
        try {
            val intent = Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"
                putExtra(Intent.EXTRA_TEXT, text)
            }
            context.startActivity(Intent.createChooser(intent, "Bagikan respons NawakAi"))
        } catch (_: Throwable) {
        }
    }

    fun shareJsonExport(context: Context, jsonText: String): Boolean {
        return try {
            val exportFile = File(context.cacheDir, "nawakai-demo-export.json")
            exportFile.writeText(jsonText)
            val uri = FileProvider.getUriForFile(
                context,
                "${BuildConfig.APPLICATION_ID}.fileprovider",
                exportFile
            )
            val shareIntent = Intent(Intent.ACTION_SEND).apply {
                type = "application/json"
                putExtra(Intent.EXTRA_STREAM, uri)
                putExtra(Intent.EXTRA_SUBJECT, "NawakAi Export JSON")
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            context.startActivity(Intent.createChooser(shareIntent, "Ekspor Data NawakAi"))
            true
        } catch (_: Throwable) {
            false
        }
    }
}
