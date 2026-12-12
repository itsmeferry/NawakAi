package com.nawakai.fsw.data

import android.content.Context
import com.nawakai.fsw.BuildConfig
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

data class PersistedAppState(
    val conversations: List<Conversation> = NawakDemoSeed.initialConversations,
    val activeConversationId: String? = NawakDemoSeed.initialConversations.firstOrNull()?.id,
    val projects: List<StudioProject> = NawakDemoSeed.initialProjects,
    val activeProjectId: String? = NawakDemoSeed.initialProjects.firstOrNull()?.id,
    val tasks: List<SharedTask> = NawakDemoSeed.initialTasks,
    val activeTaskId: String? = NawakDemoSeed.initialTasks.firstOrNull()?.id,
    val library: List<LibraryItem> = NawakDemoSeed.initialLibrary
)

class NawakStateStore(context: Context) {
    private val appCtx = context.applicationContext
    private val stateFile: File get() = File(appCtx.filesDir, "nawakai_state_v1.json")

    fun load(saveLocalHistory: Boolean): PersistedAppState {
        if (!saveLocalHistory || !stateFile.exists()) {
            return PersistedAppState()
        }
        return try {
            val root = JSONObject(stateFile.readText())
            val conversations = parseConversations(root.optJSONArray("conversations"))
                .ifEmpty { NawakDemoSeed.initialConversations }
            val projects = parseProjects(root.optJSONArray("projects"))
                .ifEmpty { NawakDemoSeed.initialProjects }
            val tasks = parseTasks(root.optJSONArray("tasks"))
                .ifEmpty { NawakDemoSeed.initialTasks }
            val library = parseLibrary(root.optJSONArray("library"))
                .ifEmpty { NawakDemoSeed.initialLibrary }

            PersistedAppState(
                conversations = conversations,
                activeConversationId = root.optString("activeConversationId").takeIf { it.isNotBlank() }
                    ?: conversations.firstOrNull()?.id,
                projects = projects,
                activeProjectId = root.optString("activeProjectId").takeIf { it.isNotBlank() }
                    ?: projects.firstOrNull()?.id,
                tasks = tasks,
                activeTaskId = root.optString("activeTaskId").takeIf { it.isNotBlank() }
                    ?: tasks.firstOrNull()?.id,
                library = library
            )
        } catch (_: Exception) {
            PersistedAppState()
        }
    }

    fun save(state: PersistedAppState) {
        try {
            val root = toJson(state)
            stateFile.writeText(root.toString())
        } catch (_: Exception) {
            // Ignore disk errors
        }
    }

    fun exportFullJson(state: PersistedAppState, prefs: NawakUserPrefs): String {
        val root = toJson(state)
        root.put("version", BuildConfig.VERSION_NAME)
        root.put("prefs", JSONObject().apply {
            put("nickname", prefs.effectiveName)
            put("themeMode", prefs.themeMode.id)
            put("palette", prefs.palette.id)
            put("surfaceStyle", prefs.surfaceStyle.id)
            put("dynamicSeedHex", prefs.dynamicSeedHex)
            put("appIconStyle", prefs.appIconStyle)
            put("language", prefs.language)
            put("preferredVoice", prefs.preferredVoice)
            put("speechRate", prefs.speechRate.toDouble())
        })
        return root.toString(2)
    }

    fun clearAll() {
        try {
            if (stateFile.exists()) stateFile.delete()
        } catch (_: Exception) {
        }
    }

    private fun toJson(state: PersistedAppState): JSONObject = JSONObject().apply {
        put("activeConversationId", state.activeConversationId ?: "")
        put("activeProjectId", state.activeProjectId ?: "")
        put("activeTaskId", state.activeTaskId ?: "")
        put("conversations", JSONArray().apply {
            state.conversations.forEach { c ->
                put(JSONObject().apply {
                    put("id", c.id)
                    put("title", c.title)
                    put("updatedAt", c.updatedAt)
                    put("previewText", c.previewText)
                    put("originSurface", c.originSurface)
                    put("pinned", c.pinned)
                    put("linkedTaskId", c.linkedTaskId ?: "")
                    put("messages", JSONArray().apply {
                        c.messages.forEach { m ->
                            put(JSONObject().apply {
                                put("id", m.id)
                                put("role", m.role)
                                put("content", m.content)
                                put("createdAt", m.createdAt)
                                put("status", m.status)
                                put("feedback", m.feedback ?: "")
                                put("isPreview", m.isPreview)
                                put("thinkingSummary", m.thinkingSummary ?: "")
                                put("toolMode", m.toolMode ?: "")
                                put("imagePreviewLabel", m.imagePreviewLabel ?: "")
                                put("thinkingSteps", JSONArray().apply {
                                    m.thinkingSteps.forEach { ts ->
                                        put(JSONObject().apply {
                                            put("id", ts.id)
                                            put("title", ts.title)
                                            put("detail", ts.detail)
                                            put("kind", ts.kind)
                                        })
                                    }
                                })
                                put("attachments", JSONArray().apply {
                                    m.attachments.forEach { a ->
                                        put(JSONObject().apply {
                                            put("id", a.id)
                                            put("name", a.name)
                                            put("type", a.type)
                                            put("sizeLabel", a.sizeLabel)
                                            put("previewSummary", a.previewSummary)
                                            put("localUri", a.localUri ?: "")
                                        })
                                    }
                                })
                                m.artifact?.let { art ->
                                    put("artifact", JSONObject().apply {
                                        put("id", art.id)
                                        put("title", art.title)
                                        put("kind", art.kind)
                                        put("summary", art.summary)
                                        put("previewContent", art.previewContent)
                                    })
                                }
                                m.codeBlock?.let { cb ->
                                    put("codeBlock", JSONObject().apply {
                                        put("language", cb.language)
                                        put("code", cb.code)
                                    })
                                }
                            })
                        }
                    })
                })
            }
        })
        put("projects", JSONArray().apply {
            state.projects.forEach { p ->
                put(JSONObject().apply {
                    put("id", p.id)
                    put("name", p.name)
                    put("type", p.type)
                    put("goal", p.goal)
                    put("template", p.template)
                    put("status", p.status)
                    put("updatedAt", p.updatedAt)
                    put("linkedTaskId", p.linkedTaskId ?: "")
                    put("buildState", p.buildState)
                    put("planSteps", JSONArray(p.planSteps))
                    put("logs", JSONArray(p.logs))
                    put("files", JSONArray().apply {
                        p.files.forEach { f ->
                            put(JSONObject().apply {
                                put("path", f.path)
                                put("language", f.language)
                                put("content", f.content)
                            })
                        }
                    })
                })
            }
        })
        put("tasks", JSONArray().apply {
            state.tasks.forEach { t ->
                put(JSONObject().apply {
                    put("id", t.id)
                    put("title", t.title)
                    put("prompt", t.prompt)
                    put("originSurface", t.originSurface)
                    put("destination", t.destination)
                    put("status", t.status)
                    put("createdAt", t.createdAt)
                    put("requiresApproval", t.requiresApproval)
                    put("approvalReason", t.approvalReason ?: "")
                    put("conversationId", t.conversationId ?: "")
                    put("projectId", t.projectId ?: "")
                    put("artifactId", t.artifactId ?: "")
                    put("planSteps", JSONArray().apply {
                        t.planSteps.forEach { s ->
                            put(JSONObject().apply {
                                put("label", s.label)
                                put("done", s.done)
                            })
                        }
                    })
                    put("agentTimeline", JSONArray().apply {
                        t.agentTimeline.forEach { e ->
                            put(JSONObject().apply {
                                put("id", e.id)
                                put("agent", e.agent)
                                put("action", e.action)
                                put("timestamp", e.timestamp)
                                put("state", e.state)
                            })
                        }
                    })
                })
            }
        })
        put("library", JSONArray().apply {
            state.library.forEach { l ->
                put(JSONObject().apply {
                    put("id", l.id)
                    put("title", l.title)
                    put("kind", l.kind)
                    put("sourceSurface", l.sourceSurface)
                    put("createdAt", l.createdAt)
                    put("sizeLabel", l.sizeLabel)
                    put("content", l.content)
                })
            }
        })
    }

    private fun parseConversations(arr: JSONArray?): List<Conversation> {
        if (arr == null) return emptyList()
        return (0 until arr.length()).mapNotNull { i ->
            val o = arr.optJSONObject(i) ?: return@mapNotNull null
            val msgsArr = o.optJSONArray("messages")
            val msgs = if (msgsArr == null) emptyList() else (0 until msgsArr.length()).mapNotNull { j ->
                val m = msgsArr.optJSONObject(j) ?: return@mapNotNull null
                val attArr = m.optJSONArray("attachments")
                val atts = if (attArr == null) emptyList() else (0 until attArr.length()).mapNotNull { k ->
                    val a = attArr.optJSONObject(k) ?: return@mapNotNull null
                    AttachmentItem(
                        id = a.optString("id"),
                        name = a.optString("name"),
                        type = a.optString("type", "pdf"),
                        sizeLabel = a.optString("sizeLabel", "0 KB"),
                        previewSummary = a.optString("previewSummary"),
                        localUri = a.optString("localUri").takeIf { it.isNotBlank() }
                    )
                }
                val artObj = m.optJSONObject("artifact")
                val art = artObj?.let {
                    ArtifactSummary(
                        id = it.optString("id"),
                        title = it.optString("title"),
                        kind = it.optString("kind", "document"),
                        summary = it.optString("summary"),
                        previewContent = it.optString("previewContent")
                    )
                }
                val cbObj = m.optJSONObject("codeBlock")
                val cb = cbObj?.let {
                    CodeBlock(
                        language = it.optString("language", "kotlin"),
                        code = it.optString("code")
                    )
                }
                val stepsArr = m.optJSONArray("thinkingSteps")
                val tSteps = if (stepsArr == null) emptyList() else (0 until stepsArr.length()).mapNotNull { k ->
                    val ts = stepsArr.optJSONObject(k) ?: return@mapNotNull null
                    ThinkingStep(
                        id = ts.optString("id"),
                        title = ts.optString("title"),
                        detail = ts.optString("detail"),
                        kind = ts.optString("kind", "intent")
                    )
                }
                ChatMessage(
                    id = m.optString("id"),
                    role = m.optString("role", "assistant"),
                    content = m.optString("content"),
                    createdAt = m.optString("createdAt", "Baru saja"),
                    attachments = atts,
                    artifact = art,
                    codeBlock = cb,
                    status = m.optString("status", "done"),
                    feedback = m.optString("feedback").takeIf { it.isNotBlank() },
                    thinkingSteps = tSteps,
                    thinkingSummary = m.optString("thinkingSummary").takeIf { it.isNotBlank() },
                    toolMode = m.optString("toolMode").takeIf { it.isNotBlank() },
                    imagePreviewLabel = m.optString("imagePreviewLabel").takeIf { it.isNotBlank() },
                    isPreview = m.optBoolean("isPreview", false)
                )
            }
            Conversation(
                id = o.optString("id"),
                title = o.optString("title"),
                updatedAt = o.optString("updatedAt"),
                previewText = o.optString("previewText"),
                originSurface = o.optString("originSurface", "Ngobrol"),
                pinned = o.optBoolean("pinned", false),
                linkedTaskId = o.optString("linkedTaskId").takeIf { it.isNotBlank() },
                messages = msgs
            )
        }
    }

    private fun parseProjects(arr: JSONArray?): List<StudioProject> {
        if (arr == null) return emptyList()
        return (0 until arr.length()).mapNotNull { i ->
            val o = arr.optJSONObject(i) ?: return@mapNotNull null
            val stepsArr = o.optJSONArray("planSteps")
            val steps = if (stepsArr == null) emptyList() else (0 until stepsArr.length()).map { stepsArr.optString(it) }
            val logsArr = o.optJSONArray("logs")
            val logs = if (logsArr == null) emptyList() else (0 until logsArr.length()).map { logsArr.optString(it) }
            val filesArr = o.optJSONArray("files")
            val files = if (filesArr == null) emptyList() else (0 until filesArr.length()).mapNotNull { j ->
                val f = filesArr.optJSONObject(j) ?: return@mapNotNull null
                StudioFile(
                    path = f.optString("path"),
                    language = f.optString("language", "kotlin"),
                    content = f.optString("content")
                )
            }
            StudioProject(
                id = o.optString("id"),
                name = o.optString("name"),
                type = o.optString("type", "android"),
                goal = o.optString("goal"),
                template = o.optString("template"),
                status = o.optString("status", "Draft"),
                updatedAt = o.optString("updatedAt", "Baru saja"),
                linkedTaskId = o.optString("linkedTaskId").takeIf { it.isNotBlank() },
                buildState = o.optString("buildState", "idle"),
                planSteps = steps,
                files = files,
                logs = logs
            )
        }
    }

    private fun parseTasks(arr: JSONArray?): List<SharedTask> {
        if (arr == null) return emptyList()
        return (0 until arr.length()).mapNotNull { i ->
            val o = arr.optJSONObject(i) ?: return@mapNotNull null
            val stepsArr = o.optJSONArray("planSteps")
            val steps = if (stepsArr == null) emptyList() else (0 until stepsArr.length()).mapNotNull { j ->
                val s = stepsArr.optJSONObject(j) ?: return@mapNotNull null
                PlanStep(s.optString("label"), s.optBoolean("done", false))
            }
            val agArr = o.optJSONArray("agentTimeline")
            val events = if (agArr == null) emptyList() else (0 until agArr.length()).mapNotNull { j ->
                val e = agArr.optJSONObject(j) ?: return@mapNotNull null
                AgentEvent(
                    id = e.optString("id"),
                    agent = e.optString("agent"),
                    action = e.optString("action"),
                    timestamp = e.optString("timestamp"),
                    state = e.optString("state", "done")
                )
            }
            SharedTask(
                id = o.optString("id"),
                title = o.optString("title"),
                prompt = o.optString("prompt"),
                originSurface = o.optString("originSurface", "Ngobrol"),
                destination = o.optString("destination", "NGOBROL"),
                status = o.optString("status", "Completed"),
                createdAt = o.optString("createdAt"),
                requiresApproval = o.optBoolean("requiresApproval", false),
                approvalReason = o.optString("approvalReason").takeIf { it.isNotBlank() },
                conversationId = o.optString("conversationId").takeIf { it.isNotBlank() },
                projectId = o.optString("projectId").takeIf { it.isNotBlank() },
                artifactId = o.optString("artifactId").takeIf { it.isNotBlank() },
                planSteps = steps,
                agentTimeline = events
            )
        }
    }

    private fun parseLibrary(arr: JSONArray?): List<LibraryItem> {
        if (arr == null) return emptyList()
        return (0 until arr.length()).mapNotNull { i ->
            val o = arr.optJSONObject(i) ?: return@mapNotNull null
            LibraryItem(
                id = o.optString("id"),
                title = o.optString("title"),
                kind = o.optString("kind", "document"),
                sourceSurface = o.optString("sourceSurface", "Ngobrol"),
                createdAt = o.optString("createdAt"),
                sizeLabel = o.optString("sizeLabel"),
                content = o.optString("content")
            )
        }
    }
}
