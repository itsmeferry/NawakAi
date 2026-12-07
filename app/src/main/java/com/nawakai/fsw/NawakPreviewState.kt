package com.nawakai.fsw

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

enum class NawakWindowSizeClass(val label: String, val maxContentWidthDp: Int) {
    COMPACT("Compact", 600),
    MEDIUM("Medium", 900),
    EXPANDED("Expanded", 1120)
}

enum class NawakDestination(val label: String) {
    OBROLAN("Obrolan"),
    STUDIO("NawakStudio"),
    WORKSPACE("Workspace"),
    EXPLORE_SKILLS("Explore skills"),
    OMNIBRAIN("OmniBrain"),
    HISTORY("History"),
    SETTINGS("Settings")
}

enum class BottomSwitchMode(val label: String) {
    OBROLAN("Obrolan"),
    STUDIO("Studio")
}

enum class LanguageCode(val code: String, val shortLabel: String) {
    ID("id", "ID"),
    EN("en", "EN"),
    JV("jv", "JV")
}

enum class PersonalityMode(val id: String, val label: String, val desc: String, val moodText: String) {
    HUMBLE("humble", "Humble & Ramah", "Membumi, sopan, hangat, dan solutif.", "Hangat, santun, siap bantu pelan-pelan"),
    CERIA("ceria", "Ceria & Funny", "Enerjik, santai, dengan humor ringan khas Nawak.", "Asyik, penuh energi, dan selalu positif!"),
    STUDIO("studio", "Mode Serius Studio", "Padat, teknis, fokus arsitektur dan eksekusi.", "Fokus arsitektur, padat, & siap eksekusi")
}


enum class NawakExpression(val id: String, val label: String, val mood: String) {
    DEFAULT("default", "Default", "Mascot v3 murni"),
    HOPEFUL("hopeful", "Hopeful", "Optimis & ramah"),
    JOYFUL("joyful", "Joyful", "Ceria & bersemangat"),
    PROUD("proud", "Proud", "Bangga & puas"),
    CURIOUS("curious", "Curious", "Penasaran & berpikir"),
    NOSTALGIC("nostalgic", "Nostalgic", "Hangat & reflektif"),
    TIRED("tired", "Tired", "Lelah santai"),
    RESTLESS("restless", "Restless", "Gelisah & sigap"),
    OVERWHELMED("overwhelmed", "Overwhelmed", "Penuh beban"),
    LONELY("lonely", "Lonely", "Butuh teman ngobrol"),
    FRUSTRATED("frustrated", "Frustrated", "Kendala / error"),
    UNSETTLED("unsettled", "Unsettled", "Ragu & waspada"),
    BITTER("bitter", "Bitter", "Kritis & getir");

    companion object {
        val selectables: List<NawakExpression>
            get() = entries.filter { it != DEFAULT }

        fun fromId(id: String?): NawakExpression {
            if (id.isNullOrBlank()) return HOPEFUL
            return entries.firstOrNull { it.id.equals(id, ignoreCase = true) || it.name.equals(id, ignoreCase = true) }
                ?: HOPEFUL
        }
    }
}

enum class VoiceOrbMode {
    IDLE,
    LISTENING,
    THINKING,
    SPEAKING
}

enum class VoiceOrbThemePreset(val id: String, val label: String) {
    AUTO("auto", "Auto"),
    LAVENDER_INDIGO("lavenderIndigo", "Lavender"),
    DEEP_VIOLET_BLUE("deepVioletBlue", "Deep Violet"),
    GOLDENROD_AMBER("goldenrodAmber", "Amber"),
    NEON_NEBULA("neonNebula", "Nebula");

    companion object {
        fun fromId(id: String?): VoiceOrbThemePreset {
            if (id.isNullOrBlank()) return AUTO
            return entries.firstOrNull { it.id.equals(id, ignoreCase = true) || it.name.equals(id, ignoreCase = true) }
                ?: AUTO
        }
    }
}

enum class HistoryFilter(val label: String) {
    SEMUA("Semua"),
    OBROLAN("Obrolan"),
    STUDIO("Studio"),
    PIN("Pin")
}

enum class MessageRole { USER, ASSISTANT }
enum class MessageFeedback { NONE, HELPFUL, NEEDS_WORK }

data class NawakStrings(
    val tagline: String,
    val taglineShort: String,
    val newChat: String,
    val greetingTitle: String,
    val heroChatTitle: String,
    val heroStudioTitle: String,
    val composerPlaceholder: String,
    val studioPromptShort: String,
    val studioPlaceholder: String,
    val searchHistoryPlaceholder: String,
    val settingsTitle: String,
    val listeningLabel: String,
    val startPromptSuggestion: String,
    val heroStudioSubtitle: String
)

fun stringsFor(lang: LanguageCode): NawakStrings = when (lang) {
    LanguageCode.ID -> NawakStrings(
        tagline = "Satu Nawak, Sejuta Akal. Ngobrol Santai, Eksekusi Cepat!",
        taglineShort = "Satu Nawak, Sejuta Akal",
        newChat = "Obrolan baru",
        greetingTitle = "Hai, Nawak",
        heroChatTitle = "Ada yang bisa saya bantu hari ini?",
        heroStudioTitle = "Ada yang bisa saya bantu?",
        composerPlaceholder = "Tanya NawakAi...",
        studioPromptShort = "Deskripsikan tugas...",
        studioPlaceholder = "Tulis instruksi NawakStudio...",
        searchHistoryPlaceholder = "Cari obrolan...",
        settingsTitle = "Pengaturan",
        listeningLabel = "Aku dengerin, Nawak...",
        startPromptSuggestion = "Susun rencana peluncuran produk digital",
        heroStudioSubtitle = "NawakStudio · 3 Agen Paralel Siap Eksekusi"
    )
    LanguageCode.EN -> NawakStrings(
        tagline = "One Companion, Endless Ingenuity. Casual Chat, Fast Execution!",
        taglineShort = "One Companion, Endless Ideas",
        newChat = "New chat",
        greetingTitle = "Hi, Nawak",
        heroChatTitle = "How may I help you today?",
        heroStudioTitle = "How can I help you?",
        composerPlaceholder = "Ask NawakAi...",
        studioPromptShort = "Describe studio task...",
        studioPlaceholder = "Write NawakStudio instruction...",
        searchHistoryPlaceholder = "Search chats...",
        settingsTitle = "Settings",
        listeningLabel = "Listening closely, Nawak...",
        startPromptSuggestion = "Draft a digital product launch plan",
        heroStudioSubtitle = "NawakStudio · 3-Agent Parallel Ready"
    )
    LanguageCode.JV -> NawakStrings(
        tagline = "Siji Nawak, Sejuta Akal. Ngobrol Santai, Eksekusi Cepet!",
        taglineShort = "Siji Nawak, Sejuta Akal",
        newChat = "Obrolan anyar",
        greetingTitle = "Halo, Nawak",
        heroChatTitle = "Ana sing bisa dakrewangi dina iki?",
        heroStudioTitle = "Ana sing bisa dakrewangi?",
        composerPlaceholder = "Takon NawakAi...",
        studioPromptShort = "Jlentrehno tugas studio...",
        studioPlaceholder = "Tulis instruksi NawakStudio...",
        searchHistoryPlaceholder = "Golek obrolan...",
        settingsTitle = "Setelan",
        listeningLabel = "Aku ngrungokno, Nawak...",
        startPromptSuggestion = "Gawe rencana peluncuran produk digital",
        heroStudioSubtitle = "NawakStudio · 3 Agen Paralel Siap Eksekusi"
    )
}

data class PlanStepItem(
    val number: String,
    val title: String,
    val subtitle: String
)

data class GroundingSourceItem(
    val title: String,
    val uri: String
)

data class PreviewMessage(
    val id: String,
    val role: MessageRole,
    val text: String,
    val timestamp: String,
    val modelLabel: String? = null,
    val latencyMs: Long? = null,
    val steps: List<PlanStepItem> = emptyList(),
    val groundingSources: List<GroundingSourceItem> = emptyList(),
    val attachmentLabel: String? = null,
    val isStreaming: Boolean = false,
    val hasError: Boolean = false,
    val feedback: MessageFeedback = MessageFeedback.NONE
)

data class ConversationItem(
    val id: String,
    val title: String,
    val mode: BottomSwitchMode,
    val pinned: Boolean,
    val bucket: String,
    val messages: List<PreviewMessage>
)

data class WorkspaceProjectItem(
    val id: String,
    val name: String,
    val subtitle: String,
    val status: String,
    val brief: String,
    val paletteBadge: String = "Aurora Pink"
)

data class SavedPromptItem(
    val id: String,
    val title: String,
    val prompt: String,
    val systemInstruction: String
)

data class SkillModuleItem(
    val id: String,
    val name: String,
    val description: String,
    val category: String,
    val active: Boolean,
    val instruction: String
)

data class StudioAgentResultItem(
    val id: String,
    val label: String,
    val model: String,
    val latencyMs: Long,
    val text: String,
    val sources: List<GroundingSourceItem> = emptyList()
)

object NawakPreviewDefaults {
    val defaultLaunchSteps = listOf(
        PlanStepItem("01", "Persiapan & validasi", "Target pengguna · riset · positioning"),
        PlanStepItem("02", "Build & soft launch", "MVP · uji terbatas · feedback awal"),
        PlanStepItem("03", "Launch & optimasi", "Rilis penuh · pantau metrik · iterasi")
    )

    val defaultWorkspaces = listOf(
        WorkspaceProjectItem(
            id = "ws-wargakita",
            name = "WargaKITA App (v1.16)",
            subtitle = "Kolaborasi Tim & UI",
            status = "Aktif",
            brief = "Aplikasi komunitas warga dengan fitur laporan cepat dan jadwal ronda.",
            paletteBadge = "Rose"
        ),
        WorkspaceProjectItem(
            id = "ws-nawakai",
            name = "NawakAi Phase 02",
            subtitle = "Model & Integrasi API",
            status = "Pengembangan",
            brief = "Asisten AI multi-platform NawakAi dengan Gemini API, NawakStudio & OmniBrain.",
            paletteBadge = "Aurora Pink"
        ),
        WorkspaceProjectItem(
            id = "ws-horor",
            name = "Konten Horor FBiohazardID",
            subtitle = "Skrip & Storyboard",
            status = "Draf",
            brief = "Narasi cerita misteri atmosferik dengan hook pembuka kuat.",
            paletteBadge = "Violet"
        )
    )

    val defaultSavedPrompts = listOf(
        SavedPromptItem(
            id = "tpl-1",
            title = "Template Ideasi Konten",
            prompt = "Buatkan 3 konsep konten peluncuran fitur baru NawakAi dengan hook pembuka yang kuat.",
            systemInstruction = "Susun dengan format hook, isi ringkas, dan CTA yang jelas."
        ),
        SavedPromptItem(
            id = "tpl-2",
            title = "Optimasi Kode & Arsitektur",
            prompt = "Audit bottleneck performa backend async dan susun langkah optimasi yang terukur.",
            systemInstruction = "Fokus pada konkurensi, streaming SSE, dan error handling yang tangguh."
        )
    )

    val defaultSkills = listOf(
        SkillModuleItem("sk-malang", "Malang Slang Buddy", "Asisten bahasa slang khas Malang (walikan) yang akrab.", "Kreatif", true, "Gunakan sapaan akrab Malang (Nawak/Kera) secara natural bila sesuai konteks."),
        SkillModuleItem("sk-kotlin", "Kotlin & Compose Architect", "Ahli visual, UI, & arsitektur Android Material 3 modern.", "Coding", true, "Prioritaskan arsitektur bersih, komponen modular, dan aksesibilitas tinggi."),
        SkillModuleItem("sk-omni", "OmniRoute Parallel Helper", "Optimasi rute paralel, 6-factor scoring, & circuit breaker.", "Coding", true, "Sertakan strategi konkurensi, latensi rendah, dan fallback yang aman."),
        SkillModuleItem("sk-hook", "Content & Gaming Hook", "Merancang hook tulisan seru dan analisis tren kreatif.", "Kreatif", false, "Buka dengan hook 1 kalimat yang memancing rasa ingin tahu pembaca."),
        SkillModuleItem("sk-warga", "WargaKITA Sync", "Menghubungkan konteks komunitas & jadwal kegiatan warga.", "Produktivitas", false, "Format informasi komunitas secara ringkas, sopan, dan mudah dibaca.")
    )

    val sampleAttachments = listOf(
        "Nawakai-Concept-Blueprint.md",
        "WargaKITA-Roadmap.txt",
        "Android-17-Notes.md"
    )

    fun initialConversations(): List<ConversationItem> = listOf(
        ConversationItem(
            id = "conv-launch",
            title = "Rencana peluncuran produk",
            mode = BottomSwitchMode.OBROLAN,
            pinned = true,
            bucket = "Hari Ini",
            messages = listOf(
                PreviewMessage(
                    id = "msg-1",
                    role = MessageRole.USER,
                    text = "Bantu aku menyusun rencana peluncuran produk digital.",
                    timestamp = "09:41"
                ),
                PreviewMessage(
                    id = "msg-2",
                    role = MessageRole.ASSISTANT,
                    text = "Tentu, kita bagi rencana peluncuran menjadi tiga tahap agar eksekusinya terukur:",
                    timestamp = "09:41",
                    modelLabel = "gemini-4-hydrogen",
                    latencyMs = 142,
                    steps = defaultLaunchSteps
                )
            )
        ),
        ConversationItem(
            id = "conv-omni",
            title = "Debug OmniRoute API",
            mode = BottomSwitchMode.STUDIO,
            pinned = false,
            bucket = "Hari Ini",
            messages = listOf(
                PreviewMessage(
                    id = "msg-3",
                    role = MessageRole.USER,
                    text = "Bandingkan arsitektur 3-agent parallel dengan circuit breaker.",
                    timestamp = "08:15"
                )
            )
        ),
        ConversationItem(
            id = "conv-campaign",
            title = "Campaign concept",
            mode = BottomSwitchMode.OBROLAN,
            pinned = false,
            bucket = "Minggu Ini",
            messages = emptyList()
        ),
        ConversationItem(
            id = "conv-ronda",
            title = "Jadwal Ronda WargaKITA",
            mode = BottomSwitchMode.OBROLAN,
            pinned = false,
            bucket = "Minggu Ini",
            messages = emptyList()
        )
    )
}

fun classifyWindowWidthDp(widthDp: Float): NawakWindowSizeClass = when {
    widthDp < 600f -> NawakWindowSizeClass.COMPACT
    widthDp < 840f -> NawakWindowSizeClass.MEDIUM
    else -> NawakWindowSizeClass.EXPANDED
}

fun filterConversations(
    items: List<ConversationItem>,
    query: String,
    filter: HistoryFilter
): List<ConversationItem> {
    val q = query.trim().lowercase()
    return items.filter { c ->
        val matchesType = when (filter) {
            HistoryFilter.SEMUA -> true
            HistoryFilter.OBROLAN -> c.mode == BottomSwitchMode.OBROLAN
            HistoryFilter.STUDIO -> c.mode == BottomSwitchMode.STUDIO
            HistoryFilter.PIN -> c.pinned
        }
        val matchesQuery = q.isEmpty() ||
            c.title.lowercase().contains(q) ||
            c.messages.any { it.text.lowercase().contains(q) }
        matchesType && matchesQuery
    }.sortedByDescending { it.pinned }
}

class NawakLocalStore(context: Context) {
    private val prefs = context.getSharedPreferences("nawakai_phase02_prefs", Context.MODE_PRIVATE)

    fun loadServerUrl(): String = prefs.getString("server_url", "") ?: ""
    fun saveServerUrl(url: String) = prefs.edit().putString("server_url", url.trim()).apply()

    fun loadOnboardingDone(): Boolean = prefs.getBoolean("onboarding_done", false)
    fun saveOnboardingDone(done: Boolean) = prefs.edit().putBoolean("onboarding_done", done).apply()
    fun loadAutoInstallApk(): Boolean = prefs.getBoolean("auto_install_apk", true)
    fun saveAutoInstallApk(enabled: Boolean) = prefs.edit().putBoolean("auto_install_apk", enabled).apply()

    fun loadLanguage(): LanguageCode {
        val code = prefs.getString("language", "id")
        return LanguageCode.entries.firstOrNull { it.code == code } ?: LanguageCode.ID
    }
    fun saveLanguage(lang: LanguageCode) = prefs.edit().putString("language", lang.code).apply()

    fun loadPersonality(): PersonalityMode {
        val id = prefs.getString("personality", "humble")
        return PersonalityMode.entries.firstOrNull { it.id == id } ?: PersonalityMode.HUMBLE
    }
    fun savePersonality(p: PersonalityMode) = prefs.edit().putString("personality", p.id).apply()

    fun loadThemeMode(): NawakThemeMode {
        val name = prefs.getString("theme_mode", NawakThemeMode.DARK.name)
        return NawakThemeMode.entries.firstOrNull { it.name == name } ?: NawakThemeMode.DARK
    }
    fun saveThemeMode(mode: NawakThemeMode) = prefs.edit().putString("theme_mode", mode.name).apply()

    fun loadPalette(): NawakLauncherPalette {
        val name = prefs.getString("palette", NawakLauncherPalette.HYPER_LAVENDER.name)
        return NawakLauncherPalette.fromStoredName(name)
    }

    fun loadExpression(): NawakExpression = NawakExpression.fromId(prefs.getString("expression", "hopeful"))
    fun saveExpression(expr: NawakExpression) = prefs.edit().putString("expression", expr.id).apply()

    fun loadVoiceOrbTheme(): VoiceOrbThemePreset = VoiceOrbThemePreset.fromId(prefs.getString("voice_orb_theme", "auto"))
    fun saveVoiceOrbTheme(preset: VoiceOrbThemePreset) = prefs.edit().putString("voice_orb_theme", preset.id).apply()
    fun savePalette(p: NawakLauncherPalette) = prefs.edit().putString("palette", p.name).apply()

    fun loadSurfaceStyle(): NawakSurfaceStyle {
        val name = prefs.getString("surface_style", NawakSurfaceStyle.KACA.name)
        return NawakSurfaceStyle.entries.firstOrNull { it.name == name } ?: NawakSurfaceStyle.KACA
    }
    fun saveSurfaceStyle(s: NawakSurfaceStyle) = prefs.edit().putString("surface_style", s.name).apply()

    fun loadActiveWorkspaceId(): String = prefs.getString("active_workspace_id", "ws-nawakai") ?: "ws-nawakai"
    fun saveActiveWorkspaceId(id: String) = prefs.edit().putString("active_workspace_id", id).apply()

    fun loadWorkspaces(): List<WorkspaceProjectItem> {
        val raw = prefs.getString("workspaces_json", null) ?: return NawakPreviewDefaults.defaultWorkspaces
        return runCatching {
            val arr = JSONArray(raw)
            val list = (0 until arr.length()).map { idx ->
                val obj = arr.getJSONObject(idx)
                WorkspaceProjectItem(
                    id = obj.getString("id"),
                    name = obj.getString("name"),
                    subtitle = obj.optString("subtitle", "Proyek Kustom"),
                    status = obj.optString("status", "Aktif"),
                    brief = obj.optString("brief", ""),
                    paletteBadge = obj.optString("paletteBadge", "Aurora Pink")
                )
            }
            list.ifEmpty { NawakPreviewDefaults.defaultWorkspaces }
        }.getOrElse { NawakPreviewDefaults.defaultWorkspaces }
    }

    fun saveWorkspaces(items: List<WorkspaceProjectItem>) {
        val arr = JSONArray()
        items.forEach { ws ->
            arr.put(JSONObject().apply {
                put("id", ws.id)
                put("name", ws.name)
                put("subtitle", ws.subtitle)
                put("status", ws.status)
                put("brief", ws.brief)
                put("paletteBadge", ws.paletteBadge)
            })
        }
        prefs.edit().putString("workspaces_json", arr.toString()).apply()
    }

    fun loadActiveSkills(defaultList: List<SkillModuleItem>): List<SkillModuleItem> {
        val fullRaw = prefs.getString("skills_json", null)
        if (fullRaw != null) {
            val parsed = runCatching {
                val arr = JSONArray(fullRaw)
                (0 until arr.length()).map { idx ->
                    val obj = arr.getJSONObject(idx)
                    SkillModuleItem(
                        id = obj.getString("id"),
                        name = obj.getString("name"),
                        description = obj.optString("description", ""),
                        category = obj.optString("category", "Kreatif"),
                        active = obj.optBoolean("active", true),
                        instruction = obj.optString("instruction", "")
                    )
                }
            }.getOrNull()
            if (!parsed.isNullOrEmpty()) return parsed
        }
        val raw = prefs.getString("active_skills", null) ?: return defaultList
        val activeIds = runCatching {
            val arr = JSONArray(raw)
            (0 until arr.length()).map { arr.getString(it) }.toSet()
        }.getOrNull() ?: return defaultList
        return defaultList.map { it.copy(active = activeIds.contains(it.id)) }
    }

    fun saveActiveSkills(skills: List<SkillModuleItem>) {
        val idArr = JSONArray()
        val fullArr = JSONArray()
        skills.forEach { skill ->
            if (skill.active) idArr.put(skill.id)
            fullArr.put(JSONObject().apply {
                put("id", skill.id)
                put("name", skill.name)
                put("description", skill.description)
                put("category", skill.category)
                put("active", skill.active)
                put("instruction", skill.instruction)
            })
        }
        prefs.edit()
            .putString("active_skills", idArr.toString())
            .putString("skills_json", fullArr.toString())
            .apply()
    }

    fun loadConversations(): List<ConversationItem> {
        val raw = prefs.getString("conversations_json", null) ?: return NawakPreviewDefaults.initialConversations()
        return runCatching {
            val arr = JSONArray(raw)
            (0 until arr.length()).map { idx ->
                val obj = arr.getJSONObject(idx)
                val msgsArr = obj.optJSONArray("messages") ?: JSONArray()
                val msgs = (0 until msgsArr.length()).map { mIdx ->
                    val mObj = msgsArr.getJSONObject(mIdx)
                    val stepsArr = mObj.optJSONArray("steps")
                    val steps = if (stepsArr != null) {
                        (0 until stepsArr.length()).map { sIdx ->
                            val sObj = stepsArr.getJSONObject(sIdx)
                            PlanStepItem(
                                number = sObj.optString("number", "01"),
                                title = sObj.optString("title", ""),
                                subtitle = sObj.optString("subtitle", "")
                            )
                        }
                    } else {
                        emptyList()
                    }
                    val srcArr = mObj.optJSONArray("groundingSources")
                    val sources = if (srcArr != null) {
                        (0 until srcArr.length()).mapNotNull { gIdx ->
                            val gObj = srcArr.optJSONObject(gIdx) ?: return@mapNotNull null
                            val uri = gObj.optString("uri", "")
                            if (uri.isBlank()) null else GroundingSourceItem(
                                title = gObj.optString("title", uri),
                                uri = uri
                            )
                        }
                    } else {
                        emptyList()
                    }
                    val feedbackName = mObj.optString("feedback", MessageFeedback.NONE.name)
                    val feedback = MessageFeedback.entries.firstOrNull { it.name == feedbackName } ?: MessageFeedback.NONE
                    PreviewMessage(
                        id = mObj.getString("id"),
                        role = MessageRole.valueOf(mObj.getString("role")),
                        text = mObj.getString("text"),
                        timestamp = mObj.optString("timestamp", "Baru saja"),
                        modelLabel = mObj.optString("modelLabel", "").ifBlank { null },
                        latencyMs = if (mObj.has("latencyMs")) mObj.getLong("latencyMs") else null,
                        steps = steps,
                        groundingSources = sources,
                        attachmentLabel = mObj.optString("attachmentLabel", "").ifBlank { null },
                        isStreaming = false,
                        hasError = mObj.optBoolean("hasError", false),
                        feedback = feedback
                    )
                }
                ConversationItem(
                    id = obj.getString("id"),
                    title = obj.getString("title"),
                    mode = BottomSwitchMode.valueOf(obj.optString("mode", "OBROLAN")),
                    pinned = obj.optBoolean("pinned", false),
                    bucket = obj.optString("bucket", "Hari Ini"),
                    messages = msgs
                )
            }
        }.getOrElse { NawakPreviewDefaults.initialConversations() }
    }

    fun saveConversations(items: List<ConversationItem>) {
        val arr = JSONArray()
        items.take(40).forEach { conv ->
            val obj = JSONObject()
            obj.put("id", conv.id)
            obj.put("title", conv.title)
            obj.put("mode", conv.mode.name)
            obj.put("pinned", conv.pinned)
            obj.put("bucket", conv.bucket)
            val msgsArr = JSONArray()
            conv.messages.takeLast(50).forEach { msg ->
                val mObj = JSONObject()
                mObj.put("id", msg.id)
                mObj.put("role", msg.role.name)
                mObj.put("text", msg.text)
                mObj.put("timestamp", msg.timestamp)
                if (msg.modelLabel != null) mObj.put("modelLabel", msg.modelLabel)
                if (msg.latencyMs != null) mObj.put("latencyMs", msg.latencyMs)
                if (msg.attachmentLabel != null) mObj.put("attachmentLabel", msg.attachmentLabel)
                if (msg.hasError) mObj.put("hasError", true)
                if (msg.feedback != MessageFeedback.NONE) mObj.put("feedback", msg.feedback.name)
                if (msg.steps.isNotEmpty()) {
                    val stepsArr = JSONArray()
                    msg.steps.forEach { step ->
                        stepsArr.put(JSONObject().apply {
                            put("number", step.number)
                            put("title", step.title)
                            put("subtitle", step.subtitle)
                        })
                    }
                    mObj.put("steps", stepsArr)
                }
                if (msg.groundingSources.isNotEmpty()) {
                    val srcArr = JSONArray()
                    msg.groundingSources.forEach { src ->
                        srcArr.put(JSONObject().apply {
                            put("title", src.title)
                            put("uri", src.uri)
                        })
                    }
                    mObj.put("groundingSources", srcArr)
                }
                msgsArr.put(mObj)
            }
            obj.put("messages", msgsArr)
            arr.put(obj)
        }
        prefs.edit().putString("conversations_json", arr.toString()).apply()
    }
}
