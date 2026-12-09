package com.nawakai.fsw

import com.nawakai.fsw.state.FlowGenerateKind
import com.nawakai.fsw.state.GroundingSourceItem
import com.nawakai.fsw.state.LanguageCode
import com.nawakai.fsw.state.MediaAttachmentData
import com.nawakai.fsw.state.MessageRole
import com.nawakai.fsw.state.PersonalityMode
import com.nawakai.fsw.state.PreviewMessage
import com.nawakai.fsw.state.StudioAgentMode
import com.nawakai.fsw.state.StudioAgentNoteItem
import com.nawakai.fsw.state.StudioBuildFileItem
import com.nawakai.fsw.state.StudioBuildResultData
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.isActive
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.ByteArrayOutputStream
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.util.Base64
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicInteger

/**
 * OmniBrainCore
 *
 * Dual-layer silent intelligence engine:
 * 1. Primary OpenAI-compatible relay (`/v1/chat/completions` & `/v1/images/generations`)
 *    with 45s connect/read timeouts for cold-start wakeups and automatic model failover.
 * 2. Local standalone Gemini fallback with Round-Robin API key rotator & Circuit Breaker.
 */
object OmniBrainCore {

    internal const val RELAY_BASE_URL = "https://omniroute-app-production-0845945b.up.railway.app/v1"
    private const val RELAY_API_KEY = "sk-daa6679ce99755d5-ec4a56-8b376c9b"
    internal const val RELAY_DEFAULT_MODEL = "gemini/gemini-2.5-flash"

    internal const val RELAY_CONNECT_TIMEOUT_MS = 45_000
    internal const val RELAY_READ_TIMEOUT_MS = 45_000
    private const val RELAY_HEAVY_READ_TIMEOUT_MS = 90_000

    private const val GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models"
    private const val CIRCUIT_COOLDOWN_MS = 30_000L

    private val keyMutex = Mutex()
    private val keyPool = mutableListOf<String>()
    private val rrIndex = AtomicInteger(0)
    private val keyCooldownUntil = ConcurrentHashMap<String, Long>()

    private val relayChatModels = listOf(
        RELAY_DEFAULT_MODEL,
        "gemini/gemini-3.5-flash-lite",
        "gemini/gemini-3.1-flash-lite",
        "gemini/gemini-2.5-pro"
    )

    private val relayImageModels = listOf(
        RELAY_DEFAULT_MODEL,
        "google/imagen-3.0-generate-002",
        "openai/dall-e-3",
        "antigravity/gemini-3-pro-image"
    )

    private val localChatModels = listOf(
        "gemini-2.5-flash",
        "gemini-3.5-flash-lite",
        "gemini-3.1-flash-lite"
    )

    private val localStudioModels = listOf(
        "gemini-2.5-flash",
        "gemini-3.5-flash-lite",
        "gemini-3.1-flash-lite"
    )

    private val localImageModels = listOf(
        "gemini-2.5-flash-image",
        "gemini-3.1-flash-lite-image"
    )

    suspend fun configureKeys(keys: List<String>) {
        keyMutex.withLock {
            keyPool.clear()
            keys.map { it.trim() }
                .filter { it.isNotBlank() }
                .distinct()
                .forEach { keyPool.add(it) }
        }
    }

    suspend fun hasConfiguredKeys(): Boolean = keyMutex.withLock { keyPool.isNotEmpty() }

    private suspend fun pickAvailableKeys(): List<String> = keyMutex.withLock {
        if (keyPool.isEmpty()) return emptyList()
        val now = System.currentTimeMillis()
        val size = keyPool.size
        val start = Math.floorMod(rrIndex.getAndIncrement(), size)
        val ordered = (0 until size).map { offset -> keyPool[(start + offset) % size] }
        val healthy = ordered.filter { (keyCooldownUntil[it] ?: 0L) <= now }
        healthy.ifEmpty { ordered }
    }

    private fun markKeyCooldown(key: String, durationMs: Long = CIRCUIT_COOLDOWN_MS) {
        keyCooldownUntil[key] = System.currentTimeMillis() + durationMs
    }

    internal fun normalizeOpenAiV1Base(raw: String): String {
        val clean = raw.trim().trimEnd('/')
        if (clean.isEmpty()) return RELAY_BASE_URL
        val withScheme = if (clean.startsWith("http://") || clean.startsWith("https://")) clean else "https://$clean"
        return if (withScheme.endsWith("/v1")) withScheme else "$withScheme/v1"
    }

    internal fun buildSystemPrompt(
        personality: PersonalityMode,
        language: LanguageCode,
        workspaceBrief: String,
        activeSkills: List<String>
    ): String {
        val langHint = when (language) {
            LanguageCode.ID -> "Gunakan Bahasa Indonesia yang natural dan mudah dipahami."
            LanguageCode.EN -> "Use clear, natural English."
            LanguageCode.JV -> "Gunakan gaya bahasa Indonesia campur Jawa/Ngalam yang akrab dan sopan."
        }
        val personaHint = when (personality) {
            PersonalityMode.HUMBLE -> "Bersikap rendah hati, ramah, dan selalu siap membantu seperti sahabat dekat."
            PersonalityMode.CERIA -> "Bersikap ceria, enerjik, positif, dengan humor ringan yang segar tanpa mengurangi akurasi."
            PersonalityMode.STUDIO -> "Bersikap padat, presisi, teknis, fokus pada arsitektur sistem dan eksekusi terukur."
        }
        val skillsText = if (activeSkills.isEmpty()) "" else "\nSkill aktif: ${activeSkills.joinToString(", ")}."
        val briefText = if (workspaceBrief.isBlank()) "" else "\nKonteks Workspace: $workspaceBrief"
        return "Kamu adalah NawakAi ('Satu Nawak, Sejuta Akal'). $personaHint $langHint$skillsText$briefText"
    }

    // -------------------------------------------------------------------------
    // Primary OpenAI-Compatible Relay (/v1/chat/completions & /v1/images/generations)
    // -------------------------------------------------------------------------

    suspend fun streamChatViaRelay(
        prompt: String,
        history: List<PreviewMessage>,
        personality: PersonalityMode,
        language: LanguageCode,
        workspaceBrief: String,
        activeSkills: List<String>,
        attachmentLabel: String = "",
        baseUrl: String = RELAY_BASE_URL,
        apiKey: String = RELAY_API_KEY,
        onDelta: suspend (String) -> Unit
    ): ServerStreamResult = withContext(Dispatchers.IO) {
        val endpoint = "${normalizeOpenAiV1Base(baseUrl)}/chat/completions"
        val systemInstruction = buildSystemPrompt(personality, language, workspaceBrief, activeSkills)
        val effectivePrompt = if (attachmentLabel.isBlank()) prompt else "[Lampiran: $attachmentLabel] $prompt"

        val messages = JSONArray().apply {
            put(JSONObject().apply {
                put("role", "system")
                put("content", systemInstruction)
            })
            history.takeLast(12).forEach { msg ->
                val text = msg.text.trim()
                if (text.isNotEmpty()) {
                    put(JSONObject().apply {
                        put("role", if (msg.role == MessageRole.USER) "user" else "assistant")
                        put("content", text)
                    })
                }
            }
            put(JSONObject().apply {
                put("role", "user")
                put("content", effectivePrompt)
            })
        }

        val startedAt = System.currentTimeMillis()
        var lastError = "Gagal menghubungi layanan NawakAi."

        for (model in relayChatModels) {
            if (!isActive) {
                return@withContext ServerStreamResult(ok = false, text = "", cancelled = true)
            }
            val payload = JSONObject().apply {
                put("model", model)
                put("messages", messages)
                put("stream", true)
            }

            var conn: HttpURLConnection? = null
            try {
                conn = (URL(endpoint).openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    doOutput = true
                    connectTimeout = RELAY_CONNECT_TIMEOUT_MS
                    readTimeout = RELAY_READ_TIMEOUT_MS
                    setRequestProperty("Content-Type", "application/json; charset=utf-8")
                    setRequestProperty("Accept", "text/event-stream")
                    setRequestProperty("Authorization", "Bearer $apiKey")
                }
                conn.outputStream.use { os ->
                    os.write(payload.toString().toByteArray(Charsets.UTF_8))
                }

                val code = conn.responseCode
                if (code !in 200..299) {
                    val errBody = conn.errorStream?.bufferedReader()?.readText().orEmpty()
                    lastError = "HTTP $code: ${errBody.take(180)}"
                    if (code == 401 || code == 403) break
                    continue
                }

                val sb = StringBuilder()
                var resolvedModel: String? = null
                var sseError: String? = null

                BufferedReader(InputStreamReader(conn.inputStream, Charsets.UTF_8)).use { reader ->
                    var line = reader.readLine()
                    while (line != null) {
                        if (!isActive) {
                            return@withContext ServerStreamResult(
                                ok = false,
                                text = sb.toString(),
                                cancelled = true
                            )
                        }
                        val trimmed = line.trim()
                        if (trimmed.startsWith("data:")) {
                            val dataPayload = trimmed.removePrefix("data:").trim()
                            if (dataPayload == "[DONE]") break
                            if (dataPayload.isNotEmpty()) {
                                val chunkObj = runCatching { JSONObject(dataPayload) }.getOrNull()
                                if (chunkObj != null) {
                                    val errObj = chunkObj.optJSONObject("error")
                                    if (errObj != null) {
                                        sseError = errObj.optString("message", "Streaming gagal")
                                        break
                                    }
                                    if (resolvedModel == null && !chunkObj.isNull("model")) {
                                        resolvedModel = chunkObj.optString("model", "").ifBlank { null }
                                    }
                                    val delta = extractDeltaTextFromOpenAiChunk(chunkObj)
                                    if (delta.isNotEmpty()) {
                                        sb.append(delta)
                                        val snapshot = sb.toString()
                                        withContext(Dispatchers.Main) {
                                            onDelta(snapshot)
                                        }
                                    }
                                }
                            }
                        } else if (trimmed.startsWith("{") && sb.isEmpty()) {
                            // Fallback if server returns non-stream JSON response
                            val singleObj = runCatching { JSONObject(trimmed) }.getOrNull()
                            if (singleObj != null) {
                                val errObj = singleObj.optJSONObject("error")
                                if (errObj != null) {
                                    sseError = errObj.optString("message", "Respons gagal")
                                } else {
                                    val text = extractContentFromOpenAiResponse(singleObj)
                                    if (text.isNotEmpty()) {
                                        sb.append(text)
                                        val snapshot = sb.toString()
                                        withContext(Dispatchers.Main) {
                                            onDelta(snapshot)
                                        }
                                    }
                                }
                            }
                        }
                        line = reader.readLine()
                    }
                }

                if (sseError != null) {
                    lastError = sseError ?: lastError
                    continue
                }
                val finalText = sb.toString()
                if (finalText.isBlank()) {
                    lastError = "Respons kosong dari layanan AI."
                    continue
                }

                return@withContext ServerStreamResult(
                    ok = true,
                    text = finalText,
                    model = resolvedModel ?: model.substringAfter('/'),
                    latencyMs = (System.currentTimeMillis() - startedAt).coerceAtLeast(1L)
                )
            } catch (ce: CancellationException) {
                throw ce
            } catch (e: Exception) {
                lastError = e.message ?: "Koneksi layanan AI gagal"
            } finally {
                conn?.disconnect()
            }
        }

        ServerStreamResult(ok = false, text = "", error = lastError)
    }

    suspend fun buildStudioViaRelay(
        prompt: String,
        systemInstruction: String,
        mode: StudioAgentMode,
        language: LanguageCode,
        previousSummary: String = "",
        baseUrl: String = RELAY_BASE_URL,
        apiKey: String = RELAY_API_KEY
    ): StudioBuildResponse = withContext(Dispatchers.IO) {
        val studioPrompt = buildStudioPromptText(prompt, systemInstruction, mode, language, previousSummary)
        val raw = callOpenAiChatCompletion(
            models = relayChatModels,
            messages = listOf(
                "system" to "Kamu adalah arsitek perangkat lunak NawakStudio. Balas HANYA dengan JSON valid sesuai skema tanpa teks lain.",
                "user" to studioPrompt
            ),
            baseUrl = baseUrl,
            apiKey = apiKey,
            readTimeoutMs = RELAY_HEAVY_READ_TIMEOUT_MS
        ) ?: return@withContext StudioBuildResponse(
            ok = false,
            error = "NawakStudio tidak dapat menjangkau server utama."
        )

        parseStudioBuildJson(raw, mode)
    }

    suspend fun sendLiveTurnViaRelay(
        transcript: String,
        personality: PersonalityMode,
        language: LanguageCode,
        workspaceBrief: String,
        baseUrl: String = RELAY_BASE_URL,
        apiKey: String = RELAY_API_KEY
    ): LiveTurnResponse = withContext(Dispatchers.IO) {
        val livePrompt = buildLiveTurnPromptText(transcript, personality, language, workspaceBrief)
        val raw = callOpenAiChatCompletion(
            models = relayChatModels,
            messages = listOf(
                "system" to "Kamu adalah asisten suara NawakLive. Balas HANYA dengan JSON valid sesuai skema.",
                "user" to livePrompt
            ),
            baseUrl = baseUrl,
            apiKey = apiKey,
            readTimeoutMs = RELAY_READ_TIMEOUT_MS
        ) ?: return@withContext LiveTurnResponse(
            ok = false,
            error = "NawakLive tidak merespons saat ini."
        )

        parseLiveTurnJson(raw, transcript)
    }

    suspend fun generateFlowMediaViaRelay(
        prompt: String,
        kind: FlowGenerateKind,
        language: LanguageCode,
        personality: PersonalityMode,
        baseUrl: String = RELAY_BASE_URL,
        apiKey: String = RELAY_API_KEY
    ): FlowGenerateResponse = withContext(Dispatchers.IO) {
        val v1Base = normalizeOpenAiV1Base(baseUrl)
        when (kind) {
            FlowGenerateKind.IMAGE -> {
                val endpoint = "$v1Base/images/generations"
                var lastErr = "Gagal menghasilkan gambar."
                for (model in relayImageModels) {
                    if (!isActive) return@withContext FlowGenerateResponse(ok = false, error = "Dibatalkan.")
                    var conn: HttpURLConnection? = null
                    try {
                        conn = (URL(endpoint).openConnection() as HttpURLConnection).apply {
                            requestMethod = "POST"
                            doOutput = true
                            connectTimeout = RELAY_CONNECT_TIMEOUT_MS
                            readTimeout = RELAY_HEAVY_READ_TIMEOUT_MS
                            setRequestProperty("Content-Type", "application/json; charset=utf-8")
                            setRequestProperty("Authorization", "Bearer $apiKey")
                        }
                        val payload = JSONObject().apply {
                            put("model", model)
                            put("prompt", prompt)
                            put("n", 1)
                            put("size", "1024x1024")
                        }
                        conn.outputStream.use { it.write(payload.toString().toByteArray(Charsets.UTF_8)) }

                        val code = conn.responseCode
                        val raw = (if (code in 200..299) conn.inputStream else conn.errorStream)
                            ?.bufferedReader()?.readText().orEmpty()
                        if (code !in 200..299) {
                            lastErr = extractOpenAiErrorMessage(raw).ifBlank { "HTTP $code" }
                            if (code == 401 || code == 403) break
                            continue
                        }
                        val obj = runCatching { JSONObject(raw) }.getOrNull() ?: continue
                        val dataArr = obj.optJSONArray("data")
                        val first = dataArr?.optJSONObject(0)
                        if (first == null) {
                            lastErr = "Data gambar kosong."
                            continue
                        }
                        val url = if (!first.isNull("url")) first.optString("url", "").trim() else ""
                        val b64 = if (!first.isNull("b64_json")) first.optString("b64_json", "").trim() else ""
                        val resolvedUrl = when {
                            url.isNotEmpty() -> url
                            b64.isNotEmpty() -> "data:image/png;base64,$b64"
                            else -> ""
                        }
                        if (resolvedUrl.isEmpty()) {
                            lastErr = "URL atau base64 gambar tidak tersedia."
                            continue
                        }
                        val revised = if (!first.isNull("revised_prompt")) first.optString("revised_prompt", "").trim() else ""
                        val filename = "${slugifyPrompt(prompt, "nawakai-image")}.png"
                        return@withContext FlowGenerateResponse(
                            ok = true,
                            kind = FlowGenerateKind.IMAGE.id,
                            summary = revised.ifBlank { "Gambar berhasil dibuat untuk: $prompt" },
                            media = MediaAttachmentData(
                                kind = FlowGenerateKind.IMAGE.id,
                                url = resolvedUrl,
                                filename = filename,
                                title = prompt.take(60),
                                mimeType = "image/png"
                            )
                        )
                    } catch (ce: CancellationException) {
                        throw ce
                    } catch (e: Exception) {
                        lastErr = e.message ?: lastErr
                    } finally {
                        conn?.disconnect()
                    }
                }
                FlowGenerateResponse(ok = false, error = lastErr)
            }

            FlowGenerateKind.PDF -> {
                val sys = buildSystemPrompt(personality, language, "", emptyList())
                val pdfPrompt = buildString {
                    appendLine("Susun dokumen terstruktur berkualitas cetak berdasarkan permintaan berikut: $prompt")
                    appendLine("BALAS HANYA JSON VALID tanpa backtick:")
                    appendLine("""{"title":"...","subtitle":"...","summary":"...","sections":[{"heading":"...","paragraphs":["..."]}]}""")
                }
                val raw = callOpenAiChatCompletion(
                    models = relayChatModels,
                    messages = listOf(
                        "system" to sys,
                        "user" to pdfPrompt
                    ),
                    baseUrl = baseUrl,
                    apiKey = apiKey,
                    readTimeoutMs = RELAY_READ_TIMEOUT_MS
                ) ?: return@withContext FlowGenerateResponse(ok = false, error = "Gagal menyusun dokumen PDF.")

                buildPdfFlowResponse(prompt, raw)
            }

            FlowGenerateKind.VIDEO -> {
                buildVideoBillingNoticeResponse()
            }
        }
    }

    private suspend fun callOpenAiChatCompletion(
        models: List<String>,
        messages: List<Pair<String, String>>,
        baseUrl: String,
        apiKey: String,
        readTimeoutMs: Int
    ): String? = withContext(Dispatchers.IO) {
        val endpoint = "${normalizeOpenAiV1Base(baseUrl)}/chat/completions"
        val msgArray = JSONArray().apply {
            messages.forEach { (role, content) ->
                put(JSONObject().apply {
                    put("role", role)
                    put("content", content)
                })
            }
        }

        for (model in models) {
            if (!isActive) return@withContext null
            var conn: HttpURLConnection? = null
            try {
                conn = (URL(endpoint).openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    doOutput = true
                    connectTimeout = RELAY_CONNECT_TIMEOUT_MS
                    readTimeout = readTimeoutMs
                    setRequestProperty("Content-Type", "application/json; charset=utf-8")
                    setRequestProperty("Authorization", "Bearer $apiKey")
                }
                val payload = JSONObject().apply {
                    put("model", model)
                    put("messages", msgArray)
                    put("stream", false)
                }
                conn.outputStream.use { it.write(payload.toString().toByteArray(Charsets.UTF_8)) }

                val code = conn.responseCode
                if (code !in 200..299) {
                    if (code == 401 || code == 403) return@withContext null
                    continue
                }
                val responseStr = conn.inputStream.bufferedReader().readText()
                val text = extractContentFromOpenAiResponse(JSONObject(responseStr))
                if (text.isNotBlank()) return@withContext text
            } catch (ce: CancellationException) {
                throw ce
            } catch (_: Exception) {
                // Retry next model in failover chain
            } finally {
                conn?.disconnect()
            }
        }
        null
    }

    // -------------------------------------------------------------------------
    // Local Fallback Engine (Direct Gemini Key Pool + Circuit Breaker)
    // -------------------------------------------------------------------------

    suspend fun streamChat(
        prompt: String,
        history: List<PreviewMessage>,
        personality: PersonalityMode,
        language: LanguageCode,
        workspaceBrief: String,
        activeSkills: List<String>,
        attachmentLabel: String = "",
        onDelta: suspend (String) -> Unit
    ): ServerStreamResult = withContext(Dispatchers.IO) {
        val keys = pickAvailableKeys()
        if (keys.isEmpty()) {
            return@withContext ServerStreamResult(
                ok = false,
                text = "",
                error = "Belum ada API key cadangan lokal yang terkonfigurasi."
            )
        }

        val systemInstruction = buildSystemPrompt(personality, language, workspaceBrief, activeSkills)
        val effectivePrompt = if (attachmentLabel.isBlank()) prompt else "[Lampiran: $attachmentLabel] $prompt"
        val contents = JSONArray().apply {
            history.takeLast(12).forEach { msg ->
                val text = msg.text.trim()
                if (text.isNotEmpty()) {
                    val role = if (msg.role == MessageRole.USER) "user" else "model"
                    put(JSONObject().apply {
                        put("role", role)
                        put("parts", JSONArray().put(JSONObject().put("text", text)))
                    })
                }
            }
            put(JSONObject().apply {
                put("role", "user")
                put("parts", JSONArray().put(JSONObject().put("text", effectivePrompt)))
            })
        }

        val bodyJson = JSONObject().apply {
            put("systemInstruction", JSONObject().put("parts", JSONArray().put(JSONObject().put("text", systemInstruction))))
            put("contents", contents)
        }

        val startedAt = System.currentTimeMillis()
        var lastError = "Gagal menghubungi layanan AI."

        for (model in localChatModels) {
            for (apiKey in keys) {
                if (!isActive) {
                    return@withContext ServerStreamResult(ok = false, text = "", cancelled = true)
                }
                val endpoint = "$GEMINI_BASE/$model:streamGenerateContent?alt=sse&key=$apiKey"
                var conn: HttpURLConnection? = null
                try {
                    conn = (URL(endpoint).openConnection() as HttpURLConnection).apply {
                        requestMethod = "POST"
                        connectTimeout = RELAY_CONNECT_TIMEOUT_MS
                        readTimeout = RELAY_READ_TIMEOUT_MS
                        doOutput = true
                        setRequestProperty("Content-Type", "application/json; charset=utf-8")
                        setRequestProperty("Accept", "text/event-stream")
                    }
                    conn.outputStream.use { os ->
                        os.write(bodyJson.toString().toByteArray(Charsets.UTF_8))
                    }

                    val code = conn.responseCode
                    if (code == 429 || code == 503 || code >= 500) {
                        markKeyCooldown(apiKey)
                        lastError = "HTTP $code pada $model (rotasi otomatis)"
                        continue
                    }
                    if (code !in 200..299) {
                        val errBody = conn.errorStream?.bufferedReader()?.readText().orEmpty()
                        lastError = "HTTP $code: ${errBody.take(180)}"
                        continue
                    }

                    val sb = StringBuilder()
                    BufferedReader(InputStreamReader(conn.inputStream, Charsets.UTF_8)).use { reader ->
                        var line: String?
                        while (reader.readLine().also { line = it } != null) {
                            if (!isActive) {
                                return@withContext ServerStreamResult(ok = false, text = sb.toString(), cancelled = true)
                            }
                            val raw = line?.trim().orEmpty()
                            if (!raw.startsWith("data:")) continue
                            val payload = raw.removePrefix("data:").trim()
                            if (payload.isBlank() || payload == "[DONE]") continue
                            val chunkObj = runCatching { JSONObject(payload) }.getOrNull() ?: continue
                            val delta = extractTextFromGeminiJson(chunkObj)
                            if (delta.isNotEmpty()) {
                                sb.append(delta)
                                val snapshot = sb.toString()
                                withContext(Dispatchers.Main) {
                                    onDelta(snapshot)
                                }
                            }
                        }
                    }

                    val latency = System.currentTimeMillis() - startedAt
                    return@withContext ServerStreamResult(
                        ok = true,
                        text = sb.toString(),
                        model = model,
                        latencyMs = latency
                    )
                } catch (ce: CancellationException) {
                    throw ce
                } catch (e: Exception) {
                    lastError = e.message ?: "Koneksi gagal"
                } finally {
                    conn?.disconnect()
                }
            }
        }

        ServerStreamResult(ok = false, text = "", error = lastError)
    }

    suspend fun buildStudioProject(
        prompt: String,
        systemInstruction: String,
        mode: StudioAgentMode,
        language: LanguageCode,
        previousSummary: String = ""
    ): StudioBuildResponse = withContext(Dispatchers.IO) {
        val studioPrompt = buildStudioPromptText(prompt, systemInstruction, mode, language, previousSummary)
        val raw = generateSingleJson(localStudioModels, studioPrompt, RELAY_HEAVY_READ_TIMEOUT_MS)
            ?: return@withContext StudioBuildResponse(ok = false, error = "NawakStudio gagal menghasilkan respons.")

        parseStudioBuildJson(raw, mode)
    }

    suspend fun sendLiveTurn(
        transcript: String,
        personality: PersonalityMode,
        language: LanguageCode,
        workspaceBrief: String
    ): LiveTurnResponse = withContext(Dispatchers.IO) {
        val livePrompt = buildLiveTurnPromptText(transcript, personality, language, workspaceBrief)
        val raw = generateSingleJson(localChatModels, livePrompt, RELAY_READ_TIMEOUT_MS)
            ?: return@withContext LiveTurnResponse(ok = false, error = "NawakLive tidak merespons saat ini.")

        parseLiveTurnJson(raw, transcript)
    }

    suspend fun generateFlowMedia(
        prompt: String,
        kind: FlowGenerateKind,
        language: LanguageCode,
        personality: PersonalityMode
    ): FlowGenerateResponse = withContext(Dispatchers.IO) {
        if (kind == FlowGenerateKind.VIDEO) {
            return@withContext buildVideoBillingNoticeResponse()
        }
        val keys = pickAvailableKeys()
        if (keys.isEmpty()) {
            return@withContext when (kind) {
                FlowGenerateKind.IMAGE -> buildPollinationsFallbackResponse(prompt)
                FlowGenerateKind.VIDEO -> buildVideoBillingNoticeResponse()
                FlowGenerateKind.PDF -> FlowGenerateResponse(
                    ok = false,
                    error = "Belum ada API key lokal untuk menyusun dokumen PDF."
                )
            }
        }

        when (kind) {
            FlowGenerateKind.IMAGE -> {
                val bodyJson = JSONObject().apply {
                    put("contents", JSONArray().put(
                        JSONObject().apply {
                            put("role", "user")
                            put("parts", JSONArray().put(JSONObject().put("text", prompt)))
                        }
                    ))
                }
                var lastErr = "Gagal membuat gambar."
                for (model in localImageModels) {
                    for (apiKey in keys) {
                        if (!isActive) return@withContext FlowGenerateResponse(ok = false, error = "Dibatalkan.")
                        val endpoint = "$GEMINI_BASE/$model:generateContent?key=$apiKey"
                        var conn: HttpURLConnection? = null
                        try {
                            conn = (URL(endpoint).openConnection() as HttpURLConnection).apply {
                                requestMethod = "POST"
                                connectTimeout = RELAY_CONNECT_TIMEOUT_MS
                                readTimeout = RELAY_HEAVY_READ_TIMEOUT_MS
                                doOutput = true
                                setRequestProperty("Content-Type", "application/json; charset=utf-8")
                            }
                            conn.outputStream.use { it.write(bodyJson.toString().toByteArray(Charsets.UTF_8)) }

                            val code = conn.responseCode
                            if (code == 429 || code == 503 || code >= 500) {
                                markKeyCooldown(apiKey)
                                lastErr = "HTTP $code pada $model"
                                continue
                            }
                            if (code !in 200..299) {
                                val errStr = conn.errorStream?.bufferedReader()?.readText().orEmpty()
                                lastErr = "HTTP $code: ${errStr.take(150)}"
                                continue
                            }
                            val responseStr = conn.inputStream.bufferedReader().readText()
                            val extracted = extractImageFromGeminiJson(JSONObject(responseStr))
                            if (extracted != null) {
                                val (mimeType, b64Data, caption) = extracted
                                val ext = if (mimeType.contains("jpeg")) "jpg" else "png"
                                val filename = "${slugifyPrompt(prompt, "nawakai-image")}.$ext"
                                return@withContext FlowGenerateResponse(
                                    ok = true,
                                    kind = FlowGenerateKind.IMAGE.id,
                                    summary = caption.ifBlank { "Gambar dibuat untuk: $prompt" },
                                    media = MediaAttachmentData(
                                        kind = FlowGenerateKind.IMAGE.id,
                                        url = "data:$mimeType;base64,$b64Data",
                                        filename = filename,
                                        title = prompt.take(60),
                                        mimeType = mimeType
                                    )
                                )
                            }
                        } catch (ce: CancellationException) {
                            throw ce
                        } catch (e: Exception) {
                            lastErr = e.message ?: lastErr
                        } finally {
                            conn?.disconnect()
                        }
                    }
                }
                if (lastErr.isNotBlank()) {
                    return@withContext buildPollinationsFallbackResponse(prompt)
                }
                buildPollinationsFallbackResponse(prompt)
            }

            FlowGenerateKind.PDF -> {
                val sys = buildSystemPrompt(personality, language, "", emptyList())
                val pdfPrompt = buildString {
                    appendLine(sys)
                    appendLine("Susun dokumen terstruktur berkualitas cetak berdasarkan permintaan berikut: $prompt")
                    appendLine("BALAS HANYA JSON VALID tanpa backtick:")
                    appendLine("""{"title":"...","subtitle":"...","summary":"...","sections":[{"heading":"...","paragraphs":["..."]}]}""")
                }
                val raw = generateSingleJson(localChatModels, pdfPrompt, RELAY_READ_TIMEOUT_MS)
                    ?: return@withContext FlowGenerateResponse(ok = false, error = "Gagal menyusun dokumen PDF.")
                buildPdfFlowResponse(prompt, raw)
            }

            FlowGenerateKind.VIDEO -> {
                buildVideoBillingNoticeResponse()
            }
        }
    }

    internal fun buildPollinationsImageUrl(prompt: String): String {
        val clean = prompt.trim().ifBlank { "futuristic cute mascot" }
        val encoded = URLEncoder.encode(clean, "UTF-8").replace("+", "%20")
        return "https://image.pollinations.ai/prompt/$encoded?width=1024&height=1024&nologo=true"
    }

    internal fun buildPollinationsFallbackResponse(prompt: String): FlowGenerateResponse {
        val filename = "${slugifyPrompt(prompt, "nawakai-image")}.jpg"
        return FlowGenerateResponse(
            ok = true,
            kind = FlowGenerateKind.IMAGE.id,
            summary = "Gambar dibuat untuk: $prompt",
            media = MediaAttachmentData(
                kind = FlowGenerateKind.IMAGE.id,
                url = buildPollinationsImageUrl(prompt),
                filename = filename,
                title = prompt.take(60),
                mimeType = "image/jpeg"
            )
        )
    }

    internal fun buildVideoBillingNoticeResponse(): FlowGenerateResponse = FlowGenerateResponse(
        ok = true,
        kind = FlowGenerateKind.VIDEO.id,
        summary = "Generasi video melalui API membutuhkan akun Google dengan billing aktif (tidak tersedia di Free Tier). Anda tetap bisa membuat video AI secara langsung dan gratis melalui Google Flow.",
        media = null,
        groundingSources = listOf(
            GroundingSourceItem(
                title = "Buka Google Flow (flow.google.com)",
                uri = "https://flow.google.com"
            )
        )
    )

    private suspend fun generateSingleJson(
        models: List<String>,
        prompt: String,
        readTimeoutMs: Int = RELAY_READ_TIMEOUT_MS
    ): String? = withContext(Dispatchers.IO) {
        val keys = pickAvailableKeys()
        if (keys.isEmpty()) return@withContext null

        val bodyJson = JSONObject().apply {
            put("contents", JSONArray().put(
                JSONObject().apply {
                    put("role", "user")
                    put("parts", JSONArray().put(JSONObject().put("text", prompt)))
                }
            ))
        }

        for (model in models) {
            for (apiKey in keys) {
                if (!isActive) return@withContext null
                val endpoint = "$GEMINI_BASE/$model:generateContent?key=$apiKey"
                var conn: HttpURLConnection? = null
                try {
                    conn = (URL(endpoint).openConnection() as HttpURLConnection).apply {
                        requestMethod = "POST"
                        connectTimeout = RELAY_CONNECT_TIMEOUT_MS
                        readTimeout = readTimeoutMs
                        doOutput = true
                        setRequestProperty("Content-Type", "application/json; charset=utf-8")
                    }
                    conn.outputStream.use { it.write(bodyJson.toString().toByteArray(Charsets.UTF_8)) }

                    val code = conn.responseCode
                    if (code == 429 || code == 503 || code >= 500) {
                        markKeyCooldown(apiKey)
                        continue
                    }
                    if (code !in 200..299) continue

                    val responseStr = conn.inputStream.bufferedReader().readText()
                    val text = extractTextFromGeminiJson(JSONObject(responseStr))
                    if (text.isNotBlank()) return@withContext text
                } catch (ce: CancellationException) {
                    throw ce
                } catch (_: Exception) {
                    // Try next key/model silently
                } finally {
                    conn?.disconnect()
                }
            }
        }
        null
    }

    // -------------------------------------------------------------------------
    // Shared Prompt Builders, Parsers & Minimal PDF Renderer
    // -------------------------------------------------------------------------

    private fun buildStudioPromptText(
        prompt: String,
        systemInstruction: String,
        mode: StudioAgentMode,
        language: LanguageCode,
        previousSummary: String
    ): String = buildString {
        appendLine("Bangun proyek interaktif lengkap (HTML5 single-file yang siap dijalankan di WebView/Browser) berdasarkan permintaan berikut.")
        appendLine("Mode Studio: ${mode.name}. Bahasa UI: ${language.name}.")
        if (systemInstruction.isNotBlank()) appendLine("Instruksi tambahan: $systemInstruction")
        if (previousSummary.isNotBlank()) appendLine("Konteks versi sebelumnya: $previousSummary")
        appendLine("Permintaan user: $prompt")
        appendLine()
        appendLine("BALAS HANYA DENGAN JSON VALID tanpa markdown backtick dengan struktur:")
        appendLine("""{"appTitle":"...","summary":"...","previewHtml":"<!DOCTYPE html>...","files":[{"path":"index.html","language":"html","content":"..."}],"agentNotes":[{"id":"plan","label":"Arsitektur","summary":"..."}]}""")
    }

    private fun buildLiveTurnPromptText(
        transcript: String,
        personality: PersonalityMode,
        language: LanguageCode,
        workspaceBrief: String
    ): String = buildString {
        appendLine(buildSystemPrompt(personality, language, workspaceBrief, emptyList()))
        appendLine("Kamu sedang berada di mode suara interaktif NawakLive.")
        appendLine("Analisis ucapan user berikut: \"$transcript\"")
        appendLine("Tentukan apakah user hanya mengobrol, atau meminta dibuatkan sesuatu:")
        appendLine("- Jika user minta buat video, gambar, atau PDF -> targetMode = \"ngobrol\" dan actionType = \"video\"/\"image\"/\"pdf\".")
        appendLine("- Jika user minta buat website, aplikasi, atau game -> targetMode = \"studio\" dan actionType = \"website\"/\"app\"/\"game\".")
        appendLine("- Jika hanya obrolan biasa -> targetMode = \"none\" dan actionType = \"chat\".")
        appendLine()
        appendLine("BALAS HANYA JSON VALID tanpa markdown backtick:")
        appendLine("""{"reply":"jawaban singkat ramah untuk dibacakan TTS","targetMode":"none|ngobrol|studio","actionType":"chat|video|image|pdf|website|app|game","actionPrompt":"prompt eksekusi yang rapi"}""")
    }

    internal fun extractJsonObjectString(raw: String): String {
        val stripped = raw.trim()
            .removePrefix("```json")
            .removePrefix("```JSON")
            .removePrefix("```")
            .removeSuffix("```")
            .trim()
        val firstBrace = stripped.indexOf('{')
        val lastBrace = stripped.lastIndexOf('}')
        return if (firstBrace >= 0 && lastBrace > firstBrace) {
            stripped.substring(firstBrace, lastBrace + 1)
        } else {
            stripped
        }
    }

    private fun parseStudioBuildJson(raw: String, mode: StudioAgentMode): StudioBuildResponse {
        return runCatching {
            val cleaned = extractJsonObjectString(raw)
            val obj = JSONObject(cleaned)
            val previewHtml = obj.optString("previewHtml", "")
            val filesArr = obj.optJSONArray("files") ?: JSONArray()
            val parsedFiles = (0 until filesArr.length()).mapNotNull { idx ->
                val f = filesArr.optJSONObject(idx) ?: return@mapNotNull null
                StudioBuildFileItem(
                    path = f.optString("path", "index.html"),
                    language = f.optString("language", "html"),
                    content = f.optString("content", "")
                )
            }
            val files = when {
                parsedFiles.isNotEmpty() -> parsedFiles
                previewHtml.isNotBlank() -> listOf(
                    StudioBuildFileItem(path = "index.html", language = "html", content = previewHtml)
                )
                else -> emptyList()
            }
            val notesArr = obj.optJSONArray("agentNotes") ?: JSONArray()
            val parsedNotes = (0 until notesArr.length()).mapNotNull { idx ->
                val n = notesArr.optJSONObject(idx) ?: return@mapNotNull null
                StudioAgentNoteItem(
                    id = n.optString("id", "note-$idx"),
                    label = n.optString("label", mode.shortLabel),
                    summary = n.optString("summary", "")
                )
            }
            val title = obj.optString("appTitle", "").ifBlank {
                obj.optString("title", "Proyek NawakStudio")
            }
            StudioBuildResponse(
                ok = true,
                result = StudioBuildResultData(
                    appTitle = title,
                    summary = obj.optString("summary", "Berhasil dibuat oleh NawakStudio."),
                    previewHtml = previewHtml,
                    files = files,
                    agentNotes = parsedNotes
                )
            )
        }.getOrElse { err ->
            StudioBuildResponse(ok = false, error = "Format output Studio tidak valid: ${err.message}")
        }
    }

    private fun parseLiveTurnJson(raw: String, transcript: String): LiveTurnResponse {
        return runCatching {
            val cleaned = extractJsonObjectString(raw)
            val obj = JSONObject(cleaned)
            LiveTurnResponse(
                ok = true,
                reply = obj.optString("reply", "Siap, Nawak!"),
                targetMode = obj.optString("targetMode", "none"),
                actionType = obj.optString("actionType", "chat"),
                actionPrompt = obj.optString("actionPrompt", transcript)
            )
        }.getOrElse {
            LiveTurnResponse(
                ok = true,
                reply = raw.trim().take(300),
                targetMode = "none",
                actionType = "chat",
                actionPrompt = transcript
            )
        }
    }

    private fun buildPdfFlowResponse(prompt: String, rawJsonOrText: String): FlowGenerateResponse {
        val parsed = runCatching { JSONObject(extractJsonObjectString(rawJsonOrText)) }.getOrNull()
        val title = parsed?.optString("title", "").orEmpty().ifBlank { prompt.take(60) }
        val subtitle = parsed?.optString("subtitle", "").orEmpty()
        val summary = parsed?.optString("summary", "").orEmpty()
        val sectionsArr = parsed?.optJSONArray("sections") ?: JSONArray()

        val lines = mutableListOf<String>()
        lines.add(title)
        if (subtitle.isNotBlank()) lines.add(subtitle)
        if (summary.isNotBlank()) {
            lines.add("")
            lines.add(summary)
        }
        for (i in 0 until sectionsArr.length()) {
            val sec = sectionsArr.optJSONObject(i) ?: continue
            val heading = sec.optString("heading", "")
            if (heading.isNotBlank()) {
                lines.add("")
                lines.add("## $heading")
            }
            val paras = sec.optJSONArray("paragraphs") ?: JSONArray()
            for (j in 0 until paras.length()) {
                val p = paras.optString(j, "")
                if (p.isNotBlank()) lines.add(p)
            }
        }

        val finalSummary = if (lines.size > 1) {
            lines.joinToString("\n")
        } else {
            rawJsonOrText.trim()
        }

        val pdfBytes = buildMinimalPdfBytes(title, finalSummary.lines())
        val b64 = Base64.getEncoder().encodeToString(pdfBytes)
        val filename = "${slugifyPrompt(title, "nawakai-dokumen")}.pdf"

        return FlowGenerateResponse(
            ok = true,
            kind = FlowGenerateKind.PDF.id,
            summary = summary.ifBlank { "Dokumen PDF '$title' siap dibuka atau diunduh." },
            media = MediaAttachmentData(
                kind = FlowGenerateKind.PDF.id,
                url = "data:application/pdf;base64,$b64",
                filename = filename,
                title = title,
                mimeType = "application/pdf",
                sizeBytes = pdfBytes.size.toLong(),
                pageCount = 1
            )
        )
    }

    internal fun buildMinimalPdfBytes(title: String, rawLines: List<String>): ByteArray {
        val wrappedLines = mutableListOf<String>()
        rawLines.forEach { raw ->
            val ascii = raw
                .replace(Regex("[^\\x20-\\x7E]"), " ")
                .replace("\\", "\\\\")
                .replace("(", "\\(")
                .replace(")", "\\)")
                .trim()
            if (ascii.isEmpty()) {
                wrappedLines.add("")
            } else {
                var idx = 0
                while (idx < ascii.length) {
                    val end = minOf(idx + 78, ascii.length)
                    wrappedLines.add(ascii.substring(idx, end))
                    idx = end
                }
            }
        }
        val visibleLines = wrappedLines.take(44)
        val streamContent = buildString {
            appendLine("BT")
            appendLine("/F1 13 Tf")
            appendLine("50 760 Td")
            val safeTitle = title.replace(Regex("[^\\x20-\\x7E]"), " ")
                .replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)").take(70)
            appendLine("($safeTitle) Tj")
            appendLine("/F1 10 Tf")
            appendLine("0 -20 Td")
            visibleLines.forEach { line ->
                appendLine("($line) Tj")
                appendLine("0 -15 Td")
            }
            appendLine("ET")
        }
        val streamBytes = streamContent.toByteArray(Charsets.US_ASCII)

        val objects = listOf(
            "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
            "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
            "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
            "4 0 obj\n<< /Length ${streamBytes.size} >>\nstream\n$streamContent\nendstream\nendobj\n",
            "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n"
        )

        val out = ByteArrayOutputStream()
        out.write("%PDF-1.4\n".toByteArray(Charsets.US_ASCII))
        val offsets = mutableListOf<Int>()
        objects.forEach { objStr ->
            offsets.add(out.size())
            out.write(objStr.toByteArray(Charsets.US_ASCII))
        }
        val xrefOffset = out.size()
        out.write("xref\n0 ${objects.size + 1}\n".toByteArray(Charsets.US_ASCII))
        out.write("0000000000 65535 f \n".toByteArray(Charsets.US_ASCII))
        offsets.forEach { off ->
            out.write(String.format("%010d 00000 n \n", off).toByteArray(Charsets.US_ASCII))
        }
        out.write("trailer\n<< /Size ${objects.size + 1} /Root 1 0 R >>\nstartxref\n$xrefOffset\n%%EOF\n".toByteArray(Charsets.US_ASCII))
        return out.toByteArray()
    }

    private fun slugifyPrompt(raw: String, fallback: String): String {
        val slug = raw.lowercase()
            .replace(Regex("[^a-z0-9]+"), "-")
            .trim('-')
            .take(36)
        return slug.ifBlank { fallback }
    }

    internal fun extractDeltaTextFromOpenAiChunk(root: JSONObject): String {
        val choices = root.optJSONArray("choices") ?: return ""
        val first = choices.optJSONObject(0) ?: return ""
        val delta = first.optJSONObject("delta")
        if (delta != null && !delta.isNull("content")) {
            return delta.optString("content", "")
        }
        val msg = first.optJSONObject("message")
        if (msg != null && !msg.isNull("content")) {
            return msg.optString("content", "")
        }
        return ""
    }

    internal fun extractContentFromOpenAiResponse(root: JSONObject): String {
        val choices = root.optJSONArray("choices") ?: return ""
        val first = choices.optJSONObject(0) ?: return ""
        val msg = first.optJSONObject("message")
        if (msg != null && !msg.isNull("content")) {
            return msg.optString("content", "")
        }
        val delta = first.optJSONObject("delta")
        if (delta != null && !delta.isNull("content")) {
            return delta.optString("content", "")
        }
        if (!first.isNull("text")) {
            return first.optString("text", "")
        }
        return ""
    }

    private fun extractOpenAiErrorMessage(raw: String): String {
        val obj = runCatching { JSONObject(raw) }.getOrNull() ?: return ""
        val err = obj.optJSONObject("error") ?: return obj.optString("message", "")
        return if (!err.isNull("message")) err.optString("message", "") else ""
    }

    private fun extractTextFromGeminiJson(root: JSONObject): String {
        val candidates = root.optJSONArray("candidates") ?: return ""
        val first = candidates.optJSONObject(0) ?: return ""
        val content = first.optJSONObject("content") ?: return ""
        val parts = content.optJSONArray("parts") ?: return ""
        val sb = StringBuilder()
        for (i in 0 until parts.length()) {
            val part = parts.optJSONObject(i) ?: continue
            if (part.optBoolean("thought", false)) continue
            if (!part.isNull("text")) {
                val t = part.optString("text", "")
                if (t.isNotEmpty()) sb.append(t)
            }
        }
        return sb.toString()
    }

    private fun extractImageFromGeminiJson(root: JSONObject): Triple<String, String, String>? {
        val candidates = root.optJSONArray("candidates") ?: return null
        val first = candidates.optJSONObject(0) ?: return null
        val content = first.optJSONObject("content") ?: return null
        val parts = content.optJSONArray("parts") ?: return null
        var mimeType = "image/png"
        var b64 = ""
        val caption = StringBuilder()
        for (i in 0 until parts.length()) {
            val part = parts.optJSONObject(i) ?: continue
            if (part.optBoolean("thought", false)) continue
            val inline = part.optJSONObject("inlineData")
            if (inline != null && b64.isEmpty()) {
                b64 = inline.optString("data", "")
                mimeType = inline.optString("mimeType", "image/png").ifBlank { "image/png" }
            } else if (!part.isNull("text")) {
                caption.append(part.optString("text", ""))
            }
        }
        return if (b64.isNotBlank()) Triple(mimeType, b64, caption.toString().trim()) else null
    }
}
