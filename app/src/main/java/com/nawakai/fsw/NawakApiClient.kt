package com.nawakai.fsw

import com.nawakai.fsw.state.GroundingSourceItem
import com.nawakai.fsw.state.LanguageCode
import com.nawakai.fsw.state.MessageRole
import com.nawakai.fsw.state.PersonalityMode
import com.nawakai.fsw.state.PreviewMessage
import com.nawakai.fsw.state.StudioAgentResultItem

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.isActive
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL

data class ServerStreamResult(
    val ok: Boolean,
    val text: String,
    val model: String? = null,
    val latencyMs: Long? = null,
    val groundingSources: List<GroundingSourceItem> = emptyList(),
    val error: String? = null,
    val cancelled: Boolean = false
)

data class StudioRunResponse(
    val ok: Boolean,
    val agents: List<StudioAgentResultItem> = emptyList(),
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
    val error: String? = null
)

data class OmniBrainLogEvent(
    val id: String,
    val endpoint: String,
    val model: String,
    val latencyMs: Long,
    val ok: Boolean
)

data class OmniBrainStatusResult(
    val ok: Boolean,
    val gateway: String = "agent-itsmefsw / OmniBrain Bridge",
    val circuitState: String = "CLOSED",
    val activeRoute: String = "Primary · Gemini Hydrogen",
    val avgLatencyMs: Long = 142L,
    val comboScore: Double = 0.94,
    val mcpToolsCount: Int = 25,
    val recentEvents: List<OmniBrainLogEvent> = emptyList(),
    val error: String? = null
)

object NawakApiClient {

    private fun normalizeBaseUrl(raw: String): String {
        val trimmed = raw.trim().trimEnd('/')
        if (trimmed.isEmpty()) return ""
        return if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
            trimmed
        } else {
            "https://$trimmed"
        }
    }

    suspend fun probeServer(baseUrlRaw: String): HealthCheckResponse = withContext(Dispatchers.IO) {
        val base = normalizeBaseUrl(baseUrlRaw)
        if (base.isEmpty()) {
            return@withContext HealthCheckResponse(
                ok = false,
                message = "Masukkan URL Server NawakAi Web (https://...) atau gateway LAN di OmniBrain.",
                latencyMs = 0L
            )
        }
        val start = System.currentTimeMillis()
        var conn: HttpURLConnection? = null
        try {
            conn = (URL("$base/api/health").openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 6000
                readTimeout = 6000
            }
            val code = conn.responseCode
            val latency = (System.currentTimeMillis() - start).coerceAtLeast(1L)
            val body = (if (code in 200..299) conn.inputStream else conn.errorStream)
                ?.bufferedReader()?.readText().orEmpty()
            if (code in 200..299) {
                HealthCheckResponse(ok = true, message = "Terhubung (HTTP $code) · ${latency}ms", latencyMs = latency)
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

    suspend fun streamChat(
        baseUrlRaw: String,
        prompt: String,
        history: List<PreviewMessage>,
        personality: PersonalityMode,
        language: LanguageCode,
        workspaceBrief: String,
        activeSkills: List<String>,
        attachmentLabel: String = "",
        onDelta: suspend (String) -> Unit
    ): ServerStreamResult = withContext(Dispatchers.IO) {
        val base = normalizeBaseUrl(baseUrlRaw)
        if (base.isEmpty()) {
            return@withContext ServerStreamResult(
                ok = false,
                text = "",
                error = "URL server NawakAi belum diisi. Atur URL Web Preview kamu di menu OmniBrain terlebih dahulu."
            )
        }

        val start = System.currentTimeMillis()
        var conn: HttpURLConnection? = null
        val accumulated = StringBuilder()
        try {
            conn = (URL("$base/api/chat/stream").openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"
                doOutput = true
                connectTimeout = 12000
                readTimeout = 60000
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
                return@withContext ServerStreamResult(
                    ok = false,
                    text = "",
                    error = "HTTP $code dari server: $errBody"
                )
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
                                        finalModel = obj.optString("model", "gemini-4-hydrogen")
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

            if (streamErr != null) {
                ServerStreamResult(ok = false, text = accumulated.toString(), error = streamErr)
            } else {
                ServerStreamResult(
                    ok = true,
                    text = accumulated.toString(),
                    model = finalModel ?: "gemini-4-hydrogen",
                    latencyMs = finalLatency ?: (System.currentTimeMillis() - start),
                    groundingSources = groundingSources
                )
            }
        } catch (err: Exception) {
            if (err is CancellationException) {
                throw err
            }
            ServerStreamResult(
                ok = false,
                text = accumulated.toString(),
                error = err.message ?: "Gagal menghubungi server NawakAi."
            )
        } finally {
            conn?.disconnect()
        }
    }

    suspend fun runStudioParallel(
        baseUrlRaw: String,
        prompt: String,
        systemInstruction: String,
        useJsonSchema: Boolean,
        useGrounding: Boolean,
        language: LanguageCode
    ): StudioRunResponse = withContext(Dispatchers.IO) {
        val base = normalizeBaseUrl(baseUrlRaw)
        if (base.isEmpty()) {
            return@withContext StudioRunResponse(
                ok = false,
                error = "URL server NawakAi belum diisi. Atur URL Web Preview kamu di menu OmniBrain terlebih dahulu."
            )
        }

        var conn: HttpURLConnection? = null
        try {
            conn = (URL("$base/api/studio/run").openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"
                doOutput = true
                connectTimeout = 15000
                readTimeout = 60000
                setRequestProperty("Content-Type", "application/json")
            }

            val body = JSONObject().apply {
                put("prompt", prompt)
                put("systemInstruction", systemInstruction)
                put("useJsonSchema", useJsonSchema)
                put("useGrounding", useGrounding)
                put("mode", "parallel3")
                put("language", language.code)
            }
            conn.outputStream.use { os -> os.write(body.toString().toByteArray(Charsets.UTF_8)) }

            val code = conn.responseCode
            val raw = (if (code in 200..299) conn.inputStream else conn.errorStream)
                ?.bufferedReader()?.readText().orEmpty()
            val parsed = JSONObject(raw)
            if (code !in 200..299 || !parsed.optBoolean("ok", false)) {
                return@withContext StudioRunResponse(
                    ok = false,
                    error = parsed.optString("error", "HTTP $code gagal memanggil /api/studio/run")
                )
            }
            val arr = parsed.optJSONArray("agents") ?: JSONArray()
            val list = (0 until arr.length()).map { i ->
                val a = arr.getJSONObject(i)
                val srcArr = a.optJSONArray("sources")
                val sources = if (srcArr != null) {
                    (0 until srcArr.length()).mapNotNull { j ->
                        val sObj = srcArr.optJSONObject(j) ?: return@mapNotNull null
                        val uri = sObj.optString("uri", "")
                        if (uri.isBlank()) null else GroundingSourceItem(
                            title = sObj.optString("title", uri),
                            uri = uri
                        )
                    }
                } else {
                    emptyList()
                }
                StudioAgentResultItem(
                    id = a.optString("id"),
                    label = a.optString("label"),
                    model = a.optString("model", "gemini-4-hydrogen"),
                    latencyMs = a.optLong("latencyMs", 0L),
                    text = a.optString("text", ""),
                    sources = sources
                )
            }
            StudioRunResponse(ok = true, agents = list)
        } catch (err: Exception) {
            if (err is CancellationException) throw err
            StudioRunResponse(ok = false, error = err.message ?: "Eksekusi NawakStudio gagal.")
        } finally {
            conn?.disconnect()
        }
    }

    suspend fun sendLiveTurn(
        baseUrlRaw: String,
        transcript: String,
        personality: PersonalityMode,
        language: LanguageCode,
        workspaceBrief: String
    ): LiveTurnResponse = withContext(Dispatchers.IO) {
        val base = normalizeBaseUrl(baseUrlRaw)
        if (base.isEmpty()) {
            return@withContext LiveTurnResponse(
                ok = false,
                error = "URL server NawakAi belum diisi di OmniBrain."
            )
        }
        var conn: HttpURLConnection? = null
        try {
            conn = (URL("$base/api/live/turn").openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"
                doOutput = true
                connectTimeout = 10000
                readTimeout = 30000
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
            val obj = JSONObject(raw)
            if (code in 200..299 && obj.optBoolean("ok", false)) {
                LiveTurnResponse(ok = true, reply = obj.optString("reply", ""))
            } else {
                LiveTurnResponse(ok = false, error = obj.optString("error", "HTTP $code dari server NawakLive."))
            }
        } catch (err: Exception) {
            if (err is CancellationException) throw err
            LiveTurnResponse(ok = false, error = err.message ?: "Tidak dapat terhubung ke server NawakLive.")
        } finally {
            conn?.disconnect()
        }
    }

    suspend fun fetchOmniBrainStatus(baseUrlRaw: String): OmniBrainStatusResult = withContext(Dispatchers.IO) {
        val base = normalizeBaseUrl(baseUrlRaw)
        if (base.isEmpty()) {
            return@withContext OmniBrainStatusResult(ok = false, error = "Server belum dikonfigurasi")
        }
        var conn: HttpURLConnection? = null
        try {
            conn = (URL("$base/api/omnibrain/status").openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 6000
                readTimeout = 6000
            }
            val code = conn.responseCode
            val raw = (if (code in 200..299) conn.inputStream else conn.errorStream)
                ?.bufferedReader()?.readText().orEmpty()
            val obj = JSONObject(raw)
            if (code !in 200..299 || !obj.optBoolean("ok", false)) {
                return@withContext OmniBrainStatusResult(ok = false, error = "HTTP $code")
            }
            val evArr = obj.optJSONArray("recentEvents") ?: JSONArray()
            val events = (0 until evArr.length()).mapNotNull { idx ->
                val e = evArr.optJSONObject(idx) ?: return@mapNotNull null
                OmniBrainLogEvent(
                    id = e.optString("id", "ev-$idx"),
                    endpoint = e.optString("endpoint", ""),
                    model = e.optString("model", ""),
                    latencyMs = e.optLong("latencyMs", 0L),
                    ok = e.optBoolean("ok", true)
                )
            }
            OmniBrainStatusResult(
                ok = true,
                gateway = obj.optString("gateway", "agent-itsmefsw / OmniBrain Bridge"),
                circuitState = obj.optString("circuitState", "CLOSED"),
                activeRoute = obj.optString("activeRoute", "Primary · Gemini Hydrogen"),
                avgLatencyMs = obj.optLong("avgLatencyMs", 142L),
                comboScore = obj.optDouble("comboScore", 0.94),
                mcpToolsCount = obj.optInt("mcpToolsCount", 25),
                recentEvents = events
            )
        } catch (err: Exception) {
            if (err is CancellationException) throw err
            OmniBrainStatusResult(ok = false, error = err.message ?: "Gagal mengambil status OmniBrain")
        } finally {
            conn?.disconnect()
        }
    }

    suspend fun resetOmniBrainCircuit(baseUrlRaw: String): OmniBrainStatusResult = withContext(Dispatchers.IO) {
        val base = normalizeBaseUrl(baseUrlRaw)
        if (base.isEmpty()) {
            return@withContext OmniBrainStatusResult(ok = false, error = "URL server belum diisi")
        }
        var conn: HttpURLConnection? = null
        try {
            conn = (URL("$base/api/omnibrain/reset-circuit").openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"
                doOutput = true
                connectTimeout = 6000
                readTimeout = 6000
            }
            conn.outputStream.use { it.write(ByteArray(0)) }
            val code = conn.responseCode
            val raw = (if (code in 200..299) conn.inputStream else conn.errorStream)
                ?.bufferedReader()?.readText().orEmpty()
            val obj = JSONObject(raw)
            if (code in 200..299 && obj.optBoolean("ok", false)) {
                fetchOmniBrainStatus(base)
            } else {
                OmniBrainStatusResult(ok = false, error = "HTTP $code")
            }
        } catch (err: Exception) {
            if (err is CancellationException) throw err
            OmniBrainStatusResult(ok = false, error = err.message ?: "Gagal memutar rute")
        } finally {
            conn?.disconnect()
        }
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
            .setContentText(if (finished) "3 Agen NawakStudio selesai" else "Menjalankan agen $step/$total")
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
}
