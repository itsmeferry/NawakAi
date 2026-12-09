package com.nawakai.fsw

import com.nawakai.fsw.state.LanguageCode
import com.nawakai.fsw.state.MessageRole
import com.nawakai.fsw.state.PersonalityMode
import com.nawakai.fsw.state.PreviewMessage
import com.nawakai.fsw.state.StudioAgentMode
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
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicInteger

/**
 * OmniBrainCore (Opsi 1 — Standalone Embedded Brain)
 *
 * Mengadaptasi logika inti agent-itsmefsw (OmniRoute):
 * - Round-Robin API Key Rotator (primary + extra keys)
 * - Circuit Breaker per key/model (CLOSED -> OPEN -> HALF_OPEN)
 * - Auto-Fallback Model Chain (429 / 503 -> gemini-2.5-flash -> gemini-3.1-flash-lite)
 * - Intent Router untuk 3 Mode (NawakNgobrol, NawakStudio, NawakLive)
 *
 * Bekerja 100% di belakang layar tanpa UI tambahan dan tanpa dependensi eksternal.
 */
object OmniBrainCore {

    private const val GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models"
    private const val CIRCUIT_COOLDOWN_MS = 30_000L

    private val keyMutex = Mutex()
    private val keyPool = mutableListOf<String>()
    private val rrIndex = AtomicInteger(0)
    private val keyCooldownUntil = ConcurrentHashMap<String, Long>()

    private val chatModels = listOf(
        "gemini-2.5-flash",
        "gemini-3.1-flash-lite"
    )

    private val studioModels = listOf(
        "gemini-2.5-pro",
        "gemini-2.5-flash",
        "gemini-3.1-flash-lite"
    )

    /**
     * Daftarkan 1 atau banyak API key Gemini sekaligus untuk rotasi otomatis.
     * Bisa dipanggil saat startup di MainActivity/Application.
     */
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

    private fun buildSystemPrompt(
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

    /**
     * Mode 1: NawakNgobrol (SSE Streaming langsung ke Gemini dengan rotasi key & fallback)
     */
    suspend fun streamChat(
        prompt: String,
        history: List<PreviewMessage>,
        personality: PersonalityMode,
        language: LanguageCode,
        workspaceBrief: String,
        activeSkills: List<String>,
        onDelta: suspend (String) -> Unit
    ): ServerStreamResult = withContext(Dispatchers.IO) {
        val keys = pickAvailableKeys()
        if (keys.isEmpty()) {
            return@withContext ServerStreamResult(
                ok = false,
                text = "",
                error = "Belum ada API key Gemini yang terkonfigurasi."
            )
        }

        val systemInstruction = buildSystemPrompt(personality, language, workspaceBrief, activeSkills)
        val contents = JSONArray().apply {
            history.takeLast(12).forEach { msg ->
                val role = if (msg.role == MessageRole.USER) "user" else "model"
                put(JSONObject().apply {
                    put("role", role)
                    put("parts", JSONArray().put(JSONObject().put("text", msg.text)))
                })
            }
            put(JSONObject().apply {
                put("role", "user")
                put("parts", JSONArray().put(JSONObject().put("text", prompt)))
            })
        }

        val bodyJson = JSONObject().apply {
            put("systemInstruction", JSONObject().put("parts", JSONArray().put(JSONObject().put("text", systemInstruction))))
            put("contents", contents)
        }

        val startedAt = System.currentTimeMillis()
        var lastError = "Gagal menghubungi layanan AI."

        for (model in chatModels) {
            for (apiKey in keys) {
                if (!isActive) {
                    return@withContext ServerStreamResult(ok = false, text = "", cancelled = true)
                }
                val endpoint = "$GEMINI_BASE/$model:streamGenerateContent?alt=sse&key=$apiKey"
                var conn: HttpURLConnection? = null
                try {
                    conn = (URL(endpoint).openConnection() as HttpURLConnection).apply {
                        requestMethod = "POST"
                        connectTimeout = 15_000
                        readTimeout = 45_000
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

    /**
     * Mode 2: NawakStudio (Builder Website / Aplikasi / Game dengan output JSON terstruktur)
     */
    suspend fun buildStudioProject(
        prompt: String,
        systemInstruction: String,
        mode: StudioAgentMode,
        language: LanguageCode,
        previousSummary: String = ""
    ): StudioBuildResponse = withContext(Dispatchers.IO) {
        val studioPrompt = buildString {
            appendLine("Bangun proyek interaktif lengkap (HTML5 single-file yang siap dijalankan di WebView/Browser) berdasarkan permintaan berikut.")
            appendLine("Mode Studio: ${mode.name}. Bahasa UI: ${language.name}.")
            if (systemInstruction.isNotBlank()) appendLine("Instruksi tambahan: $systemInstruction")
            if (previousSummary.isNotBlank()) appendLine("Konteks versi sebelumnya: $previousSummary")
            appendLine("Permintaan user: $prompt")
            appendLine()
            appendLine("BALAS HANYA DENGAN JSON VALID tanpa markdown backtick dengan struktur:")
            appendLine("""{"appTitle":"...","summary":"...","previewHtml":"<!DOCTYPE html>...","files":[{"path":"index.html","language":"html","content":"..."}]}""")
        }

        val raw = generateSingleJson(studioModels, studioPrompt)
            ?: return@withContext StudioBuildResponse(ok = false, error = "NawakStudio gagal menghasilkan respons.")

        return@withContext runCatching {
            val cleaned = raw.trim()
                .removePrefix("```json")
                .removePrefix("```")
                .removeSuffix("```")
                .trim()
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
            val files = if (parsedFiles.isNotEmpty()) {
                parsedFiles
            } else if (previewHtml.isNotBlank()) {
                listOf(StudioBuildFileItem(path = "index.html", language = "html", content = previewHtml))
            } else {
                emptyList()
            }
            val title = obj.optString("appTitle", "").ifBlank {
                obj.optString("title", "Proyek NawakStudio")
            }
            val result = StudioBuildResultData(
                appTitle = title,
                summary = obj.optString("summary", "Berhasil dibuat oleh NawakStudio."),
                previewHtml = previewHtml,
                files = files
            )
            StudioBuildResponse(ok = true, result = result)
        }.getOrElse { err ->
            StudioBuildResponse(ok = false, error = "Format output Studio tidak valid: ${err.message}")
        }
    }

    /**
     * Mode 3: NawakLive (Voice Interactive + Smart Auto-Dispatch ke NawakNgobrol / NawakStudio)
     */
    suspend fun sendLiveTurn(
        transcript: String,
        personality: PersonalityMode,
        language: LanguageCode,
        workspaceBrief: String
    ): LiveTurnResponse = withContext(Dispatchers.IO) {
        val livePrompt = buildString {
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

        val raw = generateSingleJson(chatModels, livePrompt)
            ?: return@withContext LiveTurnResponse(ok = false, error = "NawakLive tidak merespons saat ini.")

        return@withContext runCatching {
            val cleaned = raw.trim()
                .removePrefix("```json")
                .removePrefix("```")
                .removeSuffix("```")
                .trim()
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
                reply = raw.take(300),
                targetMode = "none",
                actionType = "chat",
                actionPrompt = transcript
            )
        }
    }

    private suspend fun generateSingleJson(models: List<String>, prompt: String): String? =
        withContext(Dispatchers.IO) {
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
                            connectTimeout = 15_000
                            readTimeout = 45_000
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
                        // Coba key/model berikutnya secara diam-diam
                    } finally {
                        conn?.disconnect()
                    }
                }
            }
            null
        }

    private fun extractTextFromGeminiJson(root: JSONObject): String {
        val candidates = root.optJSONArray("candidates") ?: return ""
        val first = candidates.optJSONObject(0) ?: return ""
        val content = first.optJSONObject("content") ?: return ""
        val parts = content.optJSONArray("parts") ?: return ""
        val sb = StringBuilder()
        for (i in 0 until parts.length()) {
            val part = parts.optJSONObject(i) ?: continue
            val t = part.optString("text", "")
            if (t.isNotEmpty()) sb.append(t)
        }
        return sb.toString()
    }
}
