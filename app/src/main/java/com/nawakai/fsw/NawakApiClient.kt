package com.nawakai.fsw

import android.app.DownloadManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.widget.Toast
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import com.nawakai.fsw.state.FlowGenerateKind
import com.nawakai.fsw.state.GroundingSourceItem
import com.nawakai.fsw.state.LanguageCode
import com.nawakai.fsw.state.MediaAttachmentData
import com.nawakai.fsw.state.MessageRole
import com.nawakai.fsw.state.NawakPreviewDefaults
import com.nawakai.fsw.state.PersonalityMode
import com.nawakai.fsw.state.PreviewMessage
import com.nawakai.fsw.state.StudioAgentMode
import com.nawakai.fsw.state.StudioAgentNoteItem
import com.nawakai.fsw.state.StudioAgentResultItem
import com.nawakai.fsw.state.StudioBuildFileItem
import com.nawakai.fsw.state.StudioBuildResultData
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.isActive
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.File
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import java.util.Base64

data class ServerStreamResult(
    val ok: Boolean,
    val text: String,
    val model: String? = null,
    val latencyMs: Long? = null,
    val groundingSources: List<GroundingSourceItem> = emptyList(),
    val error: String? = null,
    val cancelled: Boolean = false
)

data class FlowGenerateResponse(
    val ok: Boolean,
    val kind: String = "",
    val summary: String = "",
    val media: MediaAttachmentData? = null,
    val groundingSources: List<GroundingSourceItem> = emptyList(),
    val error: String? = null
)

data class StudioRunResponse(
    val ok: Boolean,
    val agents: List<StudioAgentResultItem> = emptyList(),
    val error: String? = null
)

data class StudioBuildResponse(
    val ok: Boolean,
    val result: StudioBuildResultData? = null,
    val error: String? = null
)

data class HealthCheckResponse(
    val ok: Boolean,
    val message: String,
    val latencyMs: Long
)

data class LiveTurnResponse(
    val ok: Boolean,
    val reply: String = "",
    val targetMode: String = "none",
    val actionType: String = "chat",
    val actionPrompt: String = "",
    val error: String? = null
)

object NawakApiClient {
    private const val CONNECT_TIMEOUT_MS = 45_000
    private const val READ_TIMEOUT_MS = 45_000
    private const val STUDIO_READ_TIMEOUT_MS = 90_000
    private const val MEDIA_READ_TIMEOUT_MS = 120_000

    fun normalizeBaseUrl(raw: String): String {
        val trimmed = raw.trim().trimEnd('/')
        if (trimmed.isEmpty()) return ""
        return if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
            trimmed
        } else {
            "https://$trimmed"
        }
    }

    fun resolveCandidateUrls(
        primaryUrlRaw: String,
        lanEnabled: Boolean = false,
        lanUrlRaw: String = ""
    ): List<String> {
        val candidates = mutableListOf<String>()
        if (lanEnabled) {
            val lan = normalizeBaseUrl(lanUrlRaw)
            if (lan.isNotBlank()) candidates.add(lan)
        }
        val primary = normalizeBaseUrl(primaryUrlRaw)
        val defaultNorm = normalizeBaseUrl(NawakPreviewDefaults.DEFAULT_SERVER_URL)
        if (primary.isNotBlank() && primary != defaultNorm && !candidates.contains(primary)) {
            candidates.add(primary)
        }
        return candidates
    }

    private fun resolveMediaAbsoluteUrl(baseUrl: String, rawMediaUrl: String): String {
        if (
            rawMediaUrl.startsWith("http://") ||
            rawMediaUrl.startsWith("https://") ||
            rawMediaUrl.startsWith("data:", ignoreCase = true)
        ) {
            return rawMediaUrl
        }
        val cleanPath = if (rawMediaUrl.startsWith("/")) rawMediaUrl else "/$rawMediaUrl"
        return "$baseUrl$cleanPath"
    }

    suspend fun probeServer(baseUrlRaw: String): HealthCheckResponse = withContext(Dispatchers.IO) {
        val base = normalizeBaseUrl(baseUrlRaw).ifBlank { NawakPreviewDefaults.DEFAULT_SERVER_URL }
        val start = System.currentTimeMillis()
        var conn: HttpURLConnection? = null
        try {
            conn = (URL("$base/api/health").openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 10_000
                readTimeout = 10_000
            }
            val code = conn.responseCode
            val latency = (System.currentTimeMillis() - start).coerceAtLeast(1L)
            val body = (if (code in 200..299) conn.inputStream else conn.errorStream)
                ?.bufferedReader()?.readText().orEmpty()
            if (code in 200..299) {
                HealthCheckResponse(ok = true, message = "Terhubung · ${latency}ms", latencyMs = latency)
            } else {
                HealthCheckResponse(ok = false, message = "HTTP $code: $body", latencyMs = latency)
            }
        } catch (err: Exception) {
            if (err is CancellationException) throw err
            HealthCheckResponse(
                ok = false,
                message = err.message ?: "Gagal menghubungi server.",
                latencyMs = (System.currentTimeMillis() - start).coerceAtLeast(1L)
            )
        } finally {
            conn?.disconnect()
        }
    }

    suspend fun fetchImageBitmap(url: String): Bitmap? = withContext(Dispatchers.IO) {
        if (url.startsWith("data:", ignoreCase = true)) {
            val commaIdx = url.indexOf(',')
            if (commaIdx <= 0 || commaIdx >= url.length - 1) return@withContext null
            return@withContext runCatching {
                val b64 = url.substring(commaIdx + 1).trim()
                val bytes = Base64.getDecoder().decode(b64)
                BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
            }.getOrNull()
        }
        var conn: HttpURLConnection? = null
        try {
            conn = (URL(url).openConnection() as HttpURLConnection).apply {
                instanceFollowRedirects = true
                connectTimeout = 20_000
                readTimeout = 45_000
                setRequestProperty("User-Agent", "NawakAi-Android/0.4.0")
            }
            if (conn.responseCode !in 200..299) return@withContext null
            conn.inputStream.use { BitmapFactory.decodeStream(it) }
        } catch (err: Exception) {
            if (err is CancellationException) throw err
            null
        } finally {
            conn?.disconnect()
        }
    }

    suspend fun streamChat(
        baseUrlRaw: String,
        lanEnabled: Boolean = false,
        lanUrlRaw: String = "",
        prompt: String,
        history: List<PreviewMessage>,
        personality: PersonalityMode,
        language: LanguageCode,
        workspaceBrief: String,
        activeSkills: List<String>,
        attachmentLabel: String = "",
        onDelta: suspend (String) -> Unit
    ): ServerStreamResult = withContext(Dispatchers.IO) {
        // 1. Optional custom/LAN Express server if explicitly configured
        val customCandidates = resolveCandidateUrls(baseUrlRaw, lanEnabled, lanUrlRaw)
        var lastErr = "Belum bisa terhubung ke layanan NawakAi."

        for (base in customCandidates) {
            if (base.endsWith("/v1")) {
                val openAiRes = OmniBrainCore.streamChatViaRelay(
                    prompt = prompt,
                    history = history,
                    personality = personality,
                    language = language,
                    workspaceBrief = workspaceBrief,
                    activeSkills = activeSkills,
                    attachmentLabel = attachmentLabel,
                    baseUrl = base,
                    onDelta = onDelta
                )
                if (openAiRes.ok || openAiRes.cancelled) return@withContext openAiRes
                lastErr = openAiRes.error ?: lastErr
                continue
            }

            val start = System.currentTimeMillis()
            var conn: HttpURLConnection? = null
            val accumulated = StringBuilder()
            try {
                conn = (URL("$base/api/chat/stream").openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    doOutput = true
                    connectTimeout = CONNECT_TIMEOUT_MS
                    readTimeout = READ_TIMEOUT_MS
                    setRequestProperty("Content-Type", "application/json")
                    setRequestProperty("Accept", "text/event-stream")
                }
                val payload = JSONObject().apply {
                    put("prompt", prompt)
                    put("personality", personality.id)
                    put("language", language.code)
                    put("workspaceProject", workspaceBrief)
                    put("attachmentLabel", attachmentLabel)
                    val histArr = JSONArray()
                    history.takeLast(10).forEach { m ->
                        histArr.put(JSONObject().apply {
                            put("role", if (m.role == MessageRole.USER) "user" else "assistant")
                            put("text", m.text)
                        })
                    }
                    put("history", histArr)
                    val skillArr = JSONArray()
                    activeSkills.forEach { skillArr.put(it) }
                    put("activeSkills", skillArr)
                }
                conn.outputStream.use { os ->
                    os.write(payload.toString().toByteArray(Charsets.UTF_8))
                }
                val code = conn.responseCode
                if (code !in 200..299) {
                    val errBody = conn.errorStream?.bufferedReader()?.readText().orEmpty()
                    lastErr = "HTTP $code dari server: $errBody"
                    continue
                }

                var finalModel: String? = null
                var finalLatency: Long? = null
                var groundingSources: List<GroundingSourceItem> = emptyList()
                var streamErr: String? = null

                BufferedReader(InputStreamReader(conn.inputStream, Charsets.UTF_8)).use { reader ->
                    var line = reader.readLine()
                    while (line != null && isActive) {
                        val trimmedLine = line.trim()
                        if (trimmedLine.startsWith("data: ")) {
                            val jsonStr = trimmedLine.removePrefix("data: ").trim()
                            if (jsonStr.isNotEmpty()) {
                                runCatching {
                                    val obj = JSONObject(jsonStr)
                                    when (obj.optString("type")) {
                                        "delta" -> {
                                            val delta = obj.optString("text", "")
                                            if (delta.isNotEmpty()) {
                                                accumulated.append(delta)
                                                withContext(Dispatchers.Main) {
                                                    onDelta(accumulated.toString())
                                                }
                                            }
                                        }
                                        "done" -> {
                                            finalModel = obj.optString("model", "NawakNgobrol")
                                            finalLatency = obj.optLong("latencyMs", System.currentTimeMillis() - start)
                                            val srcArr = obj.optJSONArray("groundingSources")
                                            if (srcArr != null) {
                                                groundingSources = (0 until srcArr.length()).mapNotNull { i ->
                                                    val sObj = srcArr.optJSONObject(i) ?: return@mapNotNull null
                                                    val uri = sObj.optString("uri", "")
                                                    if (uri.isBlank()) null else GroundingSourceItem(
                                                        title = sObj.optString("title", uri),
                                                        uri = uri
                                                    )
                                                }
                                            }
                                        }
                                        "error" -> {
                                            streamErr = obj.optString("error", "Streaming gagal")
                                        }
                                    }
                                }
                            }
                        }
                        line = reader.readLine()
                    }
                }

                if (!isActive) {
                    return@withContext ServerStreamResult(
                        ok = false,
                        text = accumulated.toString(),
                        cancelled = true
                    )
                }

                val capturedStreamErr = streamErr
                if (capturedStreamErr != null) {
                    lastErr = capturedStreamErr
                    continue
                }
                return@withContext ServerStreamResult(
                    ok = true,
                    text = accumulated.toString(),
                    model = finalModel ?: "NawakNgobrol",
                    latencyMs = finalLatency ?: (System.currentTimeMillis() - start),
                    groundingSources = groundingSources
                )
            } catch (err: Exception) {
                if (err is CancellationException) throw err
                lastErr = err.message ?: lastErr
            } finally {
                conn?.disconnect()
            }
        }

        // 2. Primary silent OpenAI-compatible backend (/v1/chat/completions)
        if (isActive) {
            val relayRes = OmniBrainCore.streamChatViaRelay(
                prompt = prompt,
                history = history,
                personality = personality,
                language = language,
                workspaceBrief = workspaceBrief,
                activeSkills = activeSkills,
                attachmentLabel = attachmentLabel,
                onDelta = onDelta
            )
            if (relayRes.ok || relayRes.cancelled) return@withContext relayRes
            lastErr = relayRes.error ?: lastErr
        }

        // 3. Fallback automatically to local OmniBrainCore engine
        if (isActive && OmniBrainCore.hasConfiguredKeys()) {
            val direct = OmniBrainCore.streamChat(
                prompt = prompt,
                history = history,
                personality = personality,
                language = language,
                workspaceBrief = workspaceBrief,
                activeSkills = activeSkills,
                attachmentLabel = attachmentLabel,
                onDelta = onDelta
            )
            if (direct.ok || direct.cancelled) return@withContext direct
            lastErr = direct.error ?: lastErr
        }
        ServerStreamResult(ok = false, text = "", error = lastErr)
    }

    suspend fun generateFlowMedia(
        baseUrlRaw: String,
        lanEnabled: Boolean = false,
        lanUrlRaw: String = "",
        prompt: String,
        kind: FlowGenerateKind,
        language: LanguageCode,
        personality: PersonalityMode
    ): FlowGenerateResponse = withContext(Dispatchers.IO) {
        // 1. Optional custom/LAN Express server
        val customCandidates = resolveCandidateUrls(baseUrlRaw, lanEnabled, lanUrlRaw)
        var lastErr = "Gagal menghasilkan konten media."
        for (base in customCandidates) {
            if (base.endsWith("/v1")) {
                val res = OmniBrainCore.generateFlowMediaViaRelay(
                    prompt = prompt,
                    kind = kind,
                    language = language,
                    personality = personality,
                    baseUrl = base
                )
                if (res.ok) return@withContext res
                lastErr = res.error ?: lastErr
                continue
            }

            var conn: HttpURLConnection? = null
            try {
                conn = (URL("$base/api/flow/generate").openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    doOutput = true
                    connectTimeout = CONNECT_TIMEOUT_MS
                    readTimeout = if (kind == FlowGenerateKind.VIDEO) 180_000 else MEDIA_READ_TIMEOUT_MS
                    setRequestProperty("Content-Type", "application/json")
                }
                val body = JSONObject().apply {
                    put("prompt", prompt)
                    put("kind", kind.id)
                    put("language", language.code)
                    put("personality", personality.id)
                }
                conn.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
                val code = conn.responseCode
                val raw = (if (code in 200..299) conn.inputStream else conn.errorStream)
                    ?.bufferedReader()?.readText().orEmpty()
                val obj = runCatching { JSONObject(raw) }.getOrNull()
                if (code !in 200..299 || obj == null || !obj.optBoolean("ok", false)) {
                    lastErr = obj?.optString("error", "HTTP $code").orEmpty().ifBlank { "HTTP $code" }
                    continue
                }
                val mObj = obj.optJSONObject("media")
                val mediaUrlStr = obj.optString("mediaUrl", "").ifBlank {
                    mObj?.optString("url", "").orEmpty()
                }
                val media = if (mObj != null || mediaUrlStr.isNotBlank()) {
                    val absUrl = resolveMediaAbsoluteUrl(base, mediaUrlStr)
                    MediaAttachmentData(
                        kind = mObj?.optString("kind", kind.id) ?: kind.id,
                        url = absUrl,
                        filename = mObj?.optString("filename", obj.optString("filename", "nawakai-${kind.id}"))
                            ?: obj.optString("filename", "nawakai-${kind.id}"),
                        title = mObj?.optString("title", "")?.ifBlank { null },
                        mimeType = mObj?.optString("mimeType", obj.optString("mimeType", ""))?.ifBlank { null },
                        sizeBytes = if (mObj != null && mObj.has("sizeBytes")) mObj.optLong("sizeBytes") else null,
                        pageCount = if (mObj != null && mObj.has("pageCount")) mObj.optInt("pageCount") else null
                    )
                } else null
                val srcArr = obj.optJSONArray("groundingSources")
                val sources = if (srcArr != null) {
                    (0 until srcArr.length()).mapNotNull { idx ->
                        val sObj = srcArr.optJSONObject(idx) ?: return@mapNotNull null
                        val uri = sObj.optString("uri", "")
                        if (uri.isBlank()) null else GroundingSourceItem(
                            title = sObj.optString("title", uri),
                            uri = uri
                        )
                    }
                } else emptyList()
                return@withContext FlowGenerateResponse(
                    ok = true,
                    kind = obj.optString("kind", kind.id),
                    summary = obj.optString("summary", obj.optString("caption", "")),
                    media = media,
                    groundingSources = sources
                )
            } catch (err: Exception) {
                if (err is CancellationException) throw err
                lastErr = err.message ?: lastErr
            } finally {
                conn?.disconnect()
            }
        }

        // 2. Primary silent OpenAI-compatible backend (/v1/images/generations & /v1/chat/completions)
        if (isActive && kind != FlowGenerateKind.VIDEO) {
            val relayRes = OmniBrainCore.generateFlowMediaViaRelay(
                prompt = prompt,
                kind = kind,
                language = language,
                personality = personality
            )
            if (relayRes.ok) return@withContext relayRes
            lastErr = relayRes.error ?: lastErr
        }

        // 3. Fallback automatically to local OmniBrainCore
        if (isActive && OmniBrainCore.hasConfiguredKeys() && kind != FlowGenerateKind.VIDEO) {
            val direct = OmniBrainCore.generateFlowMedia(
                prompt = prompt,
                kind = kind,
                language = language,
                personality = personality
            )
            if (direct.ok) return@withContext direct
            lastErr = direct.error ?: lastErr
        }

        // 4. Always provide free Pollinations image fallback & friendly Google Flow notice for video
        if (isActive && kind == FlowGenerateKind.IMAGE) {
            return@withContext OmniBrainCore.buildPollinationsFallbackResponse(prompt)
        }
        if (isActive && kind == FlowGenerateKind.VIDEO) {
            return@withContext OmniBrainCore.buildVideoBillingNoticeResponse()
        }

        FlowGenerateResponse(ok = false, error = lastErr)
    }

    suspend fun buildStudioProject(
        baseUrlRaw: String,
        lanEnabled: Boolean = false,
        lanUrlRaw: String = "",
        prompt: String,
        systemInstruction: String,
        mode: StudioAgentMode,
        language: LanguageCode,
        previousSummary: String = ""
    ): StudioBuildResponse = withContext(Dispatchers.IO) {
        // 1. Optional custom/LAN Express server
        val customCandidates = resolveCandidateUrls(baseUrlRaw, lanEnabled, lanUrlRaw)
        var lastErr = "Gagal membangun proyek NawakStudio."
        for (base in customCandidates) {
            if (base.endsWith("/v1")) {
                val res = OmniBrainCore.buildStudioViaRelay(
                    prompt = prompt,
                    systemInstruction = systemInstruction,
                    mode = mode,
                    language = language,
                    previousSummary = previousSummary,
                    baseUrl = base
                )
                if (res.ok) return@withContext res
                lastErr = res.error ?: lastErr
                continue
            }

            var conn: HttpURLConnection? = null
            try {
                conn = (URL("$base/api/studio/build").openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    doOutput = true
                    connectTimeout = CONNECT_TIMEOUT_MS
                    readTimeout = STUDIO_READ_TIMEOUT_MS
                    setRequestProperty("Content-Type", "application/json")
                }
                val body = JSONObject().apply {
                    put("prompt", prompt)
                    put("systemInstruction", systemInstruction)
                    put("mode", mode.id)
                    put("language", language.code)
                    if (previousSummary.isNotBlank()) put("previousSummary", previousSummary)
                }
                conn.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
                val code = conn.responseCode
                val raw = (if (code in 200..299) conn.inputStream else conn.errorStream)
                    ?.bufferedReader()?.readText().orEmpty()
                val obj = runCatching { JSONObject(raw) }.getOrNull()
                if (code !in 200..299 || obj == null || !obj.optBoolean("ok", false)) {
                    lastErr = obj?.optString("error", "HTTP $code").orEmpty().ifBlank { "HTTP $code" }
                    continue
                }
                val filesArr = obj.optJSONArray("files") ?: JSONArray()
                val files = (0 until filesArr.length()).mapNotNull { idx ->
                    val f = filesArr.optJSONObject(idx) ?: return@mapNotNull null
                    StudioBuildFileItem(
                        path = f.optString("path", "file-$idx.txt"),
                        language = f.optString("language", "text"),
                        content = f.optString("content", "")
                    )
                }
                val notesArr = obj.optJSONArray("agentNotes") ?: JSONArray()
                val notes = (0 until notesArr.length()).mapNotNull { idx ->
                    val n = notesArr.optJSONObject(idx) ?: return@mapNotNull null
                    StudioAgentNoteItem(
                        id = n.optString("id", "note-$idx"),
                        label = n.optString("label", "Ringkasan"),
                        summary = n.optString("summary", "")
                    )
                }
                return@withContext StudioBuildResponse(
                    ok = true,
                    result = StudioBuildResultData(
                        appTitle = obj.optString("appTitle", "NawakStudio App"),
                        summary = obj.optString("summary", ""),
                        previewHtml = obj.optString("previewHtml", ""),
                        files = files,
                        agentNotes = notes
                    )
                )
            } catch (err: Exception) {
                if (err is CancellationException) throw err
                lastErr = err.message ?: lastErr
            } finally {
                conn?.disconnect()
            }
        }

        // 2. Primary silent OpenAI-compatible backend (/v1/chat/completions)
        if (isActive) {
            val relayRes = OmniBrainCore.buildStudioViaRelay(
                prompt = prompt,
                systemInstruction = systemInstruction,
                mode = mode,
                language = language,
                previousSummary = previousSummary
            )
            if (relayRes.ok) return@withContext relayRes
            lastErr = relayRes.error ?: lastErr
        }

        // 3. Fallback automatically to local OmniBrainCore engine
        if (isActive && OmniBrainCore.hasConfiguredKeys()) {
            val direct = OmniBrainCore.buildStudioProject(
                prompt = prompt,
                systemInstruction = systemInstruction,
                mode = mode,
                language = language,
                previousSummary = previousSummary
            )
            if (direct.ok) return@withContext direct
            lastErr = direct.error ?: lastErr
        }
        StudioBuildResponse(ok = false, error = lastErr)
    }

    suspend fun sendLiveTurn(
        baseUrlRaw: String,
        lanEnabled: Boolean = false,
        lanUrlRaw: String = "",
        transcript: String,
        personality: PersonalityMode,
        language: LanguageCode,
        workspaceBrief: String
    ): LiveTurnResponse = withContext(Dispatchers.IO) {
        // 1. Optional custom/LAN Express server
        val customCandidates = resolveCandidateUrls(baseUrlRaw, lanEnabled, lanUrlRaw)
        var lastErr = "Tidak dapat terhubung ke layanan NawakLive."
        for (base in customCandidates) {
            if (base.endsWith("/v1")) {
                val res = OmniBrainCore.sendLiveTurnViaRelay(
                    transcript = transcript,
                    personality = personality,
                    language = language,
                    workspaceBrief = workspaceBrief,
                    baseUrl = base
                )
                if (res.ok) return@withContext res
                lastErr = res.error ?: lastErr
                continue
            }

            var conn: HttpURLConnection? = null
            try {
                conn = (URL("$base/api/live/turn").openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    doOutput = true
                    connectTimeout = CONNECT_TIMEOUT_MS
                    readTimeout = READ_TIMEOUT_MS
                    setRequestProperty("Content-Type", "application/json")
                }
                val body = JSONObject().apply {
                    put("transcript", transcript)
                    put("personality", personality.id)
                    put("language", language.code)
                    put("workspaceProject", workspaceBrief)
                }
                conn.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
                val code = conn.responseCode
                val raw = (if (code in 200..299) conn.inputStream else conn.errorStream)
                    ?.bufferedReader()?.readText().orEmpty()
                val obj = runCatching { JSONObject(raw) }.getOrNull()
                if (code in 200..299 && obj != null && obj.optBoolean("ok", false)) {
                    return@withContext LiveTurnResponse(
                        ok = true,
                        reply = obj.optString("reply", ""),
                        targetMode = obj.optString("targetMode", "none"),
                        actionType = obj.optString("actionType", "chat"),
                        actionPrompt = obj.optString("actionPrompt", "")
                    )
                } else {
                    lastErr = obj?.optString("error", "HTTP $code").orEmpty().ifBlank { "HTTP $code" }
                    continue
                }
            } catch (err: Exception) {
                if (err is CancellationException) throw err
                lastErr = err.message ?: lastErr
            } finally {
                conn?.disconnect()
            }
        }

        // 2. Primary silent OpenAI-compatible backend (/v1/chat/completions)
        if (isActive) {
            val relayRes = OmniBrainCore.sendLiveTurnViaRelay(
                transcript = transcript,
                personality = personality,
                language = language,
                workspaceBrief = workspaceBrief
            )
            if (relayRes.ok) return@withContext relayRes
            lastErr = relayRes.error ?: lastErr
        }

        // 3. Fallback automatically to local OmniBrainCore engine
        if (isActive && OmniBrainCore.hasConfiguredKeys()) {
            val direct = OmniBrainCore.sendLiveTurn(
                transcript = transcript,
                personality = personality,
                language = language,
                workspaceBrief = workspaceBrief
            )
            if (direct.ok) return@withContext direct
            lastErr = direct.error ?: lastErr
        }
        LiveTurnResponse(ok = false, error = lastErr)
    }
}

object NawakSystemIntegration {
    private const val CHANNEL_ID = "nawakai_live_updates"
    private const val NOTIF_ID = 202

    fun postStudioProgressNotification(context: Context, title: String, step: Int, total: Int, finished: Boolean) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val granted = ContextCompat.checkSelfPermission(
                context,
                android.Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) return
        }
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
        val channel = NotificationChannel(
            CHANNEL_ID,
            "NawakAi Live Updates",
            NotificationManager.IMPORTANCE_LOW
        )
        nm.createNotificationChannel(channel)
        val builder = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.nawakai_mascot_foreground)
            .setContentTitle(title)
            .setContentText(if (finished) "Tugas NawakAi selesai" else "Memproses langkah $step/$total")
            .setOngoing(!finished)
            .setProgress(total, step, false)
        NotificationManagerCompat.from(context).notify(NOTIF_ID, builder.build())
    }

    fun shareHandoffSummary(context: Context, title: String, text: String) {
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_SUBJECT, title)
            putExtra(Intent.EXTRA_TEXT, text)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(Intent.createChooser(intent, "Lanjutkan Sesi NawakAi (Handoff)"))
    }

    fun openMedia(context: Context, url: String, filename: String, mimeType: String?) {
        if (url.startsWith("data:", ignoreCase = true)) {
            val commaIdx = url.indexOf(',')
            if (commaIdx <= 0) return
            runCatching {
                val bytes = Base64.getDecoder().decode(url.substring(commaIdx + 1).trim())
                val dir = File(context.cacheDir, "updates").apply { if (!exists()) mkdirs() }
                val outFile = File(dir, filename)
                outFile.writeBytes(bytes)
                val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", outFile)
                val viewIntent = Intent(Intent.ACTION_VIEW).apply {
                    setDataAndType(uri, mimeType ?: "*/*")
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
                context.startActivity(viewIntent)
            }.onFailure {
                downloadMediaToDownloads(context, url, filename, mimeType)
            }
            return
        }
        runCatching {
            val i = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(i)
        }
    }

    fun downloadMediaToDownloads(context: Context, url: String, filename: String, mimeType: String?) {
        if (url.startsWith("data:", ignoreCase = true)) {
            val commaIdx = url.indexOf(',')
            if (commaIdx <= 0) return
            runCatching {
                val bytes = Base64.getDecoder().decode(url.substring(commaIdx + 1).trim())
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val values = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, filename)
                        put(MediaStore.Downloads.MIME_TYPE, mimeType ?: "application/octet-stream")
                        put(MediaStore.Downloads.IS_PENDING, 1)
                    }
                    val resolver = context.contentResolver
                    val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                    if (uri != null) {
                        resolver.openOutputStream(uri)?.use { it.write(bytes) }
                        values.clear()
                        values.put(MediaStore.Downloads.IS_PENDING, 0)
                        resolver.update(uri, values, null, null)
                        Toast.makeText(context, "$filename tersimpan di Downloads", Toast.LENGTH_SHORT).show()
                        return
                    }
                }
                val dir = File(context.cacheDir, "updates").apply { if (!exists()) mkdirs() }
                val outFile = File(dir, filename)
                outFile.writeBytes(bytes)
                Toast.makeText(context, "$filename tersimpan", Toast.LENGTH_SHORT).show()
            }.onFailure {
                Toast.makeText(context, "Gagal menyimpan $filename", Toast.LENGTH_SHORT).show()
            }
            return
        }

        val downloadUrl = if (url.contains("/api/media/")) {
            if (url.contains("?")) "$url&download=1" else "$url?download=1"
        } else {
            url
        }
        runCatching {
            val dm = context.getSystemService(Context.DOWNLOAD_SERVICE) as? DownloadManager
            if (dm != null) {
                val req = DownloadManager.Request(Uri.parse(downloadUrl))
                    .setTitle(filename)
                    .setDescription("Mengunduh file NawakAi")
                    .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                    .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, filename)
                if (!mimeType.isNullOrBlank()) {
                    req.setMimeType(mimeType)
                }
                dm.enqueue(req)
                Toast.makeText(context, "Mengunduh $filename ke Downloads", Toast.LENGTH_SHORT).show()
            } else {
                val viewIntent = Intent(Intent.ACTION_VIEW, Uri.parse(downloadUrl)).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(viewIntent)
            }
        }.onFailure {
            runCatching {
                val viewIntent = Intent(Intent.ACTION_VIEW, Uri.parse(downloadUrl)).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(viewIntent)
            }
        }
    }
}
