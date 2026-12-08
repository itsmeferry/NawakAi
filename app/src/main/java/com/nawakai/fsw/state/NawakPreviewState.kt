package com.nawakai.fsw.state

import android.content.Context
import com.nawakai.fsw.theme.NawakLauncherPalette
import com.nawakai.fsw.theme.NawakSurfaceStyle
import com.nawakai.fsw.theme.NawakThemeMode
import org.json.JSONArray
import org.json.JSONObject

enum class NawakWindowSizeClass(val label: String, val maxContentWidthDp: Int) {
    COMPACT("Compact", 600),
    MEDIUM("Medium", 900),
    EXPANDED("Expanded", 1120)
}

fun classifyWindowWidthDp(widthDp: Float): NawakWindowSizeClass = when {
    widthDp < 600f -> NawakWindowSizeClass.COMPACT
    widthDp < 840f -> NawakWindowSizeClass.MEDIUM
    else -> NawakWindowSizeClass.EXPANDED
}

enum class NawakDestination(val label: String) {
    HOME("Home Hub"),
    OBROLAN("Obrolan"),
    STUDIO("NawakStudio"),
    WORKSPACE("Workspace"),
    EXPLORE_SKILLS("Skills"),
    OMNIBRAIN("OmniBrain"),
    HISTORY("Riwayat"),
    SETTINGS("Pengaturan"),
    PROFILE("Profil & Akun")
}

enum class BottomSwitchMode(val label: String) {
    OBROLAN("Obrolan"),
    STUDIO("Studio")
}

enum class LanguageCode(val code: String, val shortLabel: String) {
    ID("id", "ID"),
    EN("en", "EN"),
    JV("jv", "JV");

    companion object {
        fun fromCode(raw: String?): LanguageCode =
            entries.firstOrNull { it.code.equals(raw, true) } ?: ID
    }
}

enum class PersonalityMode(val id: String, val label: String, val desc: String, val moodText: String) {
    HUMBLE("humble", "Humble & Ramah", "Membumi, sopan, hangat, dan solutif.", "Hangat, santun, siap bantu pelan-pelan"),
    CERIA("ceria", "Ceria & Funny", "Enerjik, santai, dengan humor ringan khas Nawak.", "Asyik, penuh energi, dan selalu positif!"),
    STUDIO("studio", "Mode Serius Studio", "Padat, teknis, fokus arsitektur dan eksekusi.", "Fokus arsitektur, padat, & siap eksekusi");

    companion object {
        fun fromId(raw: String?): PersonalityMode =
            entries.firstOrNull { it.id.equals(raw, true) } ?: HUMBLE
    }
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
            return entries.firstOrNull {
                it.id.equals(id, ignoreCase = true) || it.name.equals(id, ignoreCase = true)
            } ?: HOPEFUL
        }
    }
}

enum class AgentPersona(
    val id: String,
    val nameLabel: String,
    val shortLabel: String,
    val role: String,
    val mood: String,
    val expression: NawakExpression
) {
    NAWAK_PRO(
        id = "nawak-pro",
        nameLabel = "Nawak Pro",
        shortLabel = "Nawak",
        role = "Asisten Harian",
        mood = "Hopeful",
        expression = NawakExpression.HOPEFUL
    ),
    DEEP_THINK(
        id = "deep-think",
        nameLabel = "DeepThink",
        shortLabel = "Deep",
        role = "Penalaran Mendalam",
        mood = "Curious",
        expression = NawakExpression.CURIOUS
    ),
    STUDIO_3X(
        id = "studio-3x",
        nameLabel = "Studio 3x",
        shortLabel = "Studio",
        role = "3 Agen Paralel",
        mood = "Joyful",
        expression = NawakExpression.JOYFUL
    ),
    CODING_PRO(
        id = "coding-pro",
        nameLabel = "Coding Pro",
        shortLabel = "Code",
        role = "Arsitek & Kode",
        mood = "Proud",
        expression = NawakExpression.PROUD
    );

    companion object {
        fun fromId(raw: String?): AgentPersona =
            entries.firstOrNull { it.id.equals(raw, true) || it.name.equals(raw, true) } ?: STUDIO_3X
    }
}

enum class StudioAgentMode(
    val id: String,
    val label: String,
    val shortLabel: String,
    val title: String,
    val desc: String
) {
    DEFAULT(
        id = "default",
        label = "Studio Default",
        shortLabel = "DEFAULT",
        title = "Default Mode",
        desc = "Eksekusi langsung dan respons cepat."
    ),
    PLAN(
        id = "plan",
        label = "Plan Architecture",
        shortLabel = "PLAN",
        title = "Plan Mode",
        desc = "Susun cetak biru, langkah, dan arsitektur dahulu."
    ),
    MAX(
        id = "max",
        label = "Max 3x Parallel",
        shortLabel = "MAX",
        title = "Max 3x Parallel",
        desc = "Planner + Researcher + Executor berjalan bersamaan."
    );

    companion object {
        fun fromId(raw: String?): StudioAgentMode =
            entries.firstOrNull { it.id.equals(raw, true) || it.name.equals(raw, true) } ?: MAX
    }
}

enum class DockDestination(val id: String, val label: String, val destination: NawakDestination) {
    HOME("home", "Home", NawakDestination.HOME),
    OBROLAN("obrolan", "Obrolan", NawakDestination.OBROLAN),
    STUDIO("studio", "Studio", NawakDestination.STUDIO),
    WORKSPACE("workspace", "Workspace", NawakDestination.WORKSPACE),
    SKILLS("explore_skills", "Skills", NawakDestination.EXPLORE_SKILLS),
    SETTINGS("settings", "Setelan", NawakDestination.SETTINGS);

    companion object {
        val defaultDock: List<DockDestination> = listOf(HOME, OBROLAN, STUDIO, WORKSPACE)

        fun fromIds(ids: List<String>): List<DockDestination> {
            val mapped = ids.mapNotNull { id -> entries.firstOrNull { it.id == id } }.distinct()
            return if (mapped.size in 2..5) mapped else defaultDock
        }
    }
}

enum class DockStyleMode(val id: String, val label: String) {
    GLASS("glass", "Glass Blur"),
    SOLID("solid", "Solid M3");

    companion object {
        fun fromId(raw: String?): DockStyleMode =
            entries.firstOrNull { it.id.equals(raw, true) } ?: GLASS
    }
}

enum class DockLabelMode(val id: String, val label: String) {
    ICON_LABEL("icon_label", "Icon + Label"),
    ICON_ONLY("icon_only", "Icon Ringkas");

    companion object {
        fun fromId(raw: String?): DockLabelMode =
            entries.firstOrNull { it.id.equals(raw, true) } ?: ICON_LABEL
    }
}

enum class VisualAnswerMode(val id: String, val label: String) {
    DEFAULT("default", "Default"),
    RINGKAS("ringkas", "Ringkas"),
    SELALU_KARTU("selalu_kartu", "Selalu Kartu");

    companion object {
        fun fromId(raw: String?): VisualAnswerMode =
            entries.firstOrNull { it.id.equals(raw, true) } ?: DEFAULT
    }
}

enum class VoiceOrbMode { IDLE, LISTENING, THINKING, SPEAKING }

enum class VoiceOrbThemePreset(val id: String, val label: String) {
    AUTO("auto", "Auto"),
    LAVENDER_INDIGO("lavenderIndigo", "Lavender"),
    DEEP_VIOLET_BLUE("deepVioletBlue", "Deep Violet"),
    GOLDENROD_AMBER("goldenrodAmber", "Amber"),
    NEON_NEBULA("neonNebula", "Nebula");

    companion object {
        fun fromId(id: String?): VoiceOrbThemePreset {
            if (id.isNullOrBlank()) return AUTO
            return entries.firstOrNull {
                it.id.equals(id, ignoreCase = true) || it.name.equals(id, ignoreCase = true)
            } ?: AUTO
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
        heroChatTitle = "Ada yang bisa Nawak bantu hari ini?",
        heroStudioTitle = "Build your ideas with NawakAi",
        composerPlaceholder = "Tanya Nawak apa saja...",
        studioPromptShort = "Deskripsikan aplikasi atau tugas...",
        studioPlaceholder = "Tulis instruksi NawakStudio...",
        searchHistoryPlaceholder = "Cari obrolan...",
        settingsTitle = "Umum",
        listeningLabel = "I'm Listening",
        startPromptSuggestion = "Bantu saya menyusun jadwal produk Android 17 NawakAi.",
        heroStudioSubtitle = "NawakStudio · 3 Agen Paralel Siap Eksekusi"
    )
    LanguageCode.EN -> NawakStrings(
        tagline = "One Companion, Endless Ingenuity. Casual Chat, Fast Execution!",
        taglineShort = "One Companion, Endless Ideas",
        newChat = "New chat",
        greetingTitle = "Hi, Nawak",
        heroChatTitle = "How may I help you today?",
        heroStudioTitle = "Build your ideas with NawakAi",
        composerPlaceholder = "Ask Nawak anything...",
        studioPromptShort = "Describe an app and let NawakAi do the rest...",
        studioPlaceholder = "Write NawakStudio prompt...",
        searchHistoryPlaceholder = "Search chats...",
        settingsTitle = "General",
        listeningLabel = "I'm Listening",
        startPromptSuggestion = "Help organize our NawakAi Android 17 launch milestones.",
        heroStudioSubtitle = "NawakStudio · 3 Parallel Agents Ready"
    )
    LanguageCode.JV -> NawakStrings(
        tagline = "Siji Nawak, Sejuta Akal. Ngobrol Santai, Eksekusi Cepet!",
        taglineShort = "Siji Nawak, Sejuta Akal",
        newChat = "Obrolan anyar",
        greetingTitle = "Sugeng rawuh, Nawak",
        heroChatTitle = "Ana sing isa dibantu Nawak dina iki?",
        heroStudioTitle = "Bangun ide bareng NawakAi",
        composerPlaceholder = "Takon Nawak apa wae...",
        studioPromptShort = "Jelasna tugas utawa aplikasi...",
        studioPlaceholder = "Tulis instruksi NawakStudio...",
        searchHistoryPlaceholder = "Goleki obrolan...",
        settingsTitle = "Setelan",
        listeningLabel = "Nawak ngrungokne...",
        startPromptSuggestion = "Tulung gawekna jadwal peluncuran Android 17 NawakAi.",
        heroStudioSubtitle = "NawakStudio · 3 Agen Paralel Siap Jalan"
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
    val timestamp: String = "Baru saja",
    val modelLabel: String? = null,
    val agentLabel: String? = null,
    val liveStatus: String? = null,
    val latencyMs: Long? = null,
    val steps: List<PlanStepItem> = emptyList(),
    val codeLang: String? = null,
    val codeTitle: String? = null,
    val codeText: String? = null,
    val noteText: String? = null,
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
    val paletteBadge: String
)

data class WorkspaceConnectorItem(
    val id: String,
    val name: String,
    val detail: String,
    val scope: String,
    val connected: Boolean
)

data class MemoryEntryItem(
    val id: String,
    val title: String,
    val items: String,
    val updated: String
)

data class SavedPromptItem(
    val id: String,
    val title: String,
    val text: String
)

data class SkillModuleItem(
    val id: String,
    val name: String,
    val description: String,
    val category: String,
    val badge: String = "Aktif",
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

object NawakPreviewDefaults {
    const val DEFAULT_SERVER_URL = "https://ais-pre-vvw732466b7q5i4veoohot-1008634731190.asia-southeast1.run.app"

    val quickStarterChips = listOf(
        "Ringkas target peluncuran NawakAi Android 17 minggu ini.",
        "Buatkan komponen Material 3 Expressive untuk Android 17 + Kotlin Compose.",
        "Aktifkan 3 agen NawakStudio untuk audit UI/UX 9 layar NawakAi."
    )

    val studioStarterChips = listOf(
        "Bangun UI Mockup 01–09 selaras",
        "Audit 13 Palet WCAG AA",
        "Sinkronkan VoiceOrb 3D"
    )

    val sampleAttachments = listOf(
        "Roadmap_NawakAi_v0.3.2.md",
        "UI_Mockup_01_09_Spec.pdf",
        "Android17_Palette_Tokens.json",
        "Catatan_Sprint_Malang.txt"
    )

    val defaultWorkspaces = listOf(
        WorkspaceProjectItem(
            id = "ws-nawakai",
            name = "NawakAi Android 17",
            subtitle = "Material 3 Expressive · 13 Palet",
            status = "Aktif",
            brief = "Asisten AI personal NawakAi dengan 9 layar mockup terpadu, VoiceOrb 3D, dan OmniRoute.",
            paletteBadge = "Signature White"
        ),
        WorkspaceProjectItem(
            id = "ws-wargakita",
            name = "WargaKITA App",
            subtitle = "Komunitas & Jadwal Ronda",
            status = "Aktif",
            brief = "Aplikasi kolaborasi warga dengan laporan cepat dan jadwal terstruktur.",
            paletteBadge = "Crimson Coral"
        ),
        WorkspaceProjectItem(
            id = "ws-nashira",
            name = "NASHIRA & Portofolio",
            subtitle = "Skrip & Arsitektur Produk",
            status = "Draf",
            brief = "Dokumentasi produk lintas perangkat dan automasi pipeline rilis.",
            paletteBadge = "Hyper Lavender"
        )
    )

    val defaultConnectors = listOf(
        WorkspaceConnectorItem("drive", "Google Drive", "14 dokumen & aset UI tersinkron", "Scoped Picker API 37", true),
        WorkspaceConnectorItem("gmail", "Gmail Workspace", "Ringkasan inbox & draf otomatis", "OAuth 2.0 Terbatas", true),
        WorkspaceConnectorItem("calendar", "Google Calendar", "Jadwal sprint & pengingat rilis", "Sinkron Real-Time", true),
        WorkspaceConnectorItem("keep", "Google Keep", "Catatan suara NawakLive & ide cepat", "Terhubung", false),
        WorkspaceConnectorItem("termux", "Termux Bridge", "Eksekusi skrip & git lokal Android", "SSH / Localhost", true)
    )

    val defaultMemories = listOf(
        MemoryEntryItem(
            id = "mem-1",
            title = "Gaya Desain NawakAi",
            items = "Material 3 Expressive, sudut 24–28dp, tombol full-pill, kontras WCAG AA >= 4.5:1",
            updated = "Baru saja"
        ),
        MemoryEntryItem(
            id = "mem-2",
            title = "Stack Utama Pengembang",
            items = "Kotlin Jetpack Compose, Express TypeScript + Vite, OmniRoute 3x Multi-Agent",
            updated = "Hari ini"
        )
    )

    val defaultSavedPrompts = listOf(
        SavedPromptItem(
            id = "sp-1",
            title = "Audit Tema 13 Palet",
            text = "Audit seluruh palet #01 sampai #13 pada mode Light dan Dark agar memenuhi rasio kontras WCAG AA >= 4.5:1."
        ),
        SavedPromptItem(
            id = "sp-2",
            title = "Rangkum Sprint NawakStudio",
            text = "Susun ringkasan progres NawakStudio 3x dan langkah rilis APK v0.3.2."
        )
    )

    val defaultSkills = listOf(
        SkillModuleItem(
            id = "sk-style",
            name = "Match My Writing Style",
            description = "Selaraskan nada tulisan hangat, lugas, dan bernuansa personal.",
            category = "Kreatif",
            badge = "Bawaan",
            active = true,
            instruction = "Gunakan gaya bahasa santun, hangat, dan to the point sesuai kebiasaan pengguna."
        ),
        SkillModuleItem(
            id = "sk-meeting",
            name = "Prep for Meetings",
            description = "Ringkas poin agenda, keputusan, dan tindak lanjut sebelum rapat.",
            category = "Produktivitas",
            badge = "Populer",
            active = true,
            instruction = "Rangkum poin utama, risiko, dan daftar tugas konkret berdasar catatan."
        ),
        SkillModuleItem(
            id = "sk-compose",
            name = "Compose M3 Expressive Architect",
            description = "Hasilkan komponen Jetpack Compose sesuai token NawakTheme & kontras AA.",
            category = "Coding",
            badge = "Android 17",
            active = true,
            instruction = "Gunakan NawakTheme, spring physics, edge-to-edge, dan komponen Compose modular."
        ),
        SkillModuleItem(
            id = "sk-qa",
            name = "WCAG AA Contrast Auditor",
            description = "Verifikasi rasio kontras warna Light & Dark minimal 4.5:1.",
            category = "Dev",
            badge = "Audit",
            active = false,
            instruction = "Periksa keterbacaan teks, chip, tombol dock, dan permukaan kartu di Light & Dark."
        )
    )

    val defaultLaunchSteps = listOf(
        PlanStepItem("01", "Selaraskan Theme Engine", "13 Palet Launcher + WCAG AA >= 4.5:1"),
        PlanStepItem("02", "Finalisasi 9 Layar Mockup", "Onboarding sampai Profile terhubung penuh"),
        PlanStepItem("03", "Build & Rilis APK v0.3.2", "CI GitHub Actions + Self-Updater in-app")
    )

    fun initialConversations(): List<ConversationItem> = listOf(
        ConversationItem(
            id = "conv-launch",
            title = "Tema Material 3 Expressive Android 17",
            mode = BottomSwitchMode.OBROLAN,
            pinned = true,
            bucket = "Hari Ini",
            messages = listOf(
                PreviewMessage(
                    id = "msg-1",
                    role = MessageRole.USER,
                    text = "Buatkan komponen tombol kapsul Material 3 Expressive pakai spring physics untuk NawakAi!",
                    timestamp = "09:40"
                ),
                PreviewMessage(
                    id = "msg-2",
                    role = MessageRole.ASSISTANT,
                    text = "Siap, Nawak! Ini komponen tombol kapsul Material 3 Expressive dengan sentuhan spring physics dan sudut kapsul penuh:",
                    timestamp = "09:41",
                    modelLabel = "Nawak Pro",
                    agentLabel = "Coding Pro",
                    liveStatus = "Auto-Combo OmniRoute",
                    latencyMs = 142,
                    codeLang = "kotlin",
                    codeTitle = "NawakButton.kt",
                    codeText = "@Composable\nfun NawakExpressiveButton(\n    label: String,\n    onClick: () -> Unit\n) {\n    Button(\n        onClick = onClick,\n        shape = CircleShape,\n        colors = ButtonDefaults.buttonColors(\n            containerColor = MaterialTheme.colorScheme.primary\n        )\n    ) {\n        Text(label, fontWeight = FontWeight.Bold)\n    }\n}",
                    noteText = "Pastikan corner radius dock memakai 28dp / CircleShape dan motion spring damping 0.78f agar konsisten dengan Mockup 01–09.",
                    steps = defaultLaunchSteps
                )
            )
        ),
        ConversationItem(
            id = "conv-omni",
            title = "Audit OmniRoute 3x Multi-Agent",
            mode = BottomSwitchMode.STUDIO,
            pinned = true,
            bucket = "Hari Ini",
            messages = listOf(
                PreviewMessage(
                    id = "msg-3",
                    role = MessageRole.USER,
                    text = "Jalankan 3 agen paralel untuk audit seluruh 9 layar NawakAi sebelum rilis APK v0.3.2.",
                    timestamp = "08:15"
                )
            )
        ),
        ConversationItem(
            id = "conv-voice",
            title = "Catatan Voice NawakLive — Layout Bersih",
            mode = BottomSwitchMode.OBROLAN,
            pinned = false,
            bucket = "Kemarin",
            messages = listOf(
                PreviewMessage(
                    id = "msg-4",
                    role = MessageRole.USER,
                    text = "Catatkan pengingat cepat: klien suka layout bersih dan UI Android 17 yang bermakna.",
                    timestamp = "Kemarin"
                )
            )
        ),
        ConversationItem(
            id = "conv-ronda",
            title = "Jadwal Ronda & Workspace WargaKITA",
            mode = BottomSwitchMode.OBROLAN,
            pinned = false,
            bucket = "Minggu Ini",
            messages = emptyList()
        )
    )
}

class NawakLocalStore(context: Context) {
    private val prefs = context.getSharedPreferences("nawakai_phase02_prefs", Context.MODE_PRIVATE)

    fun loadServerUrl(): String {
        val raw = prefs.getString("server_url", null)
        return if (raw.isNullOrBlank()) NawakPreviewDefaults.DEFAULT_SERVER_URL else raw
    }

    fun saveServerUrl(url: String) = prefs.edit().putString("server_url", url.trim()).apply()

    fun loadOnboardingDone(): Boolean = prefs.getBoolean("onboarding_done", false)
    fun saveOnboardingDone(done: Boolean) = prefs.edit().putBoolean("onboarding_done", done).apply()

    fun loadAutoInstallApk(): Boolean = prefs.getBoolean("auto_install_apk", true)
    fun saveAutoInstallApk(enabled: Boolean) = prefs.edit().putBoolean("auto_install_apk", enabled).apply()

    fun loadNickname(): String = prefs.getString("nickname", "Ferri") ?: "Ferri"
    fun saveNickname(name: String) = prefs.edit().putString("nickname", name.trim().ifBlank { "Ferri" }).apply()

    fun loadProfileHandle(): String =
        prefs.getString("profile_handle", "@nawakai.companion · Malang, ID")
            ?: "@nawakai.companion · Malang, ID"

    fun saveProfileHandle(handle: String) =
        prefs.edit().putString("profile_handle", handle.trim().ifBlank { "@nawakai.companion" }).apply()

    fun loadGoogleConnected(): Boolean = prefs.getBoolean("google_connected", true)
    fun saveGoogleConnected(v: Boolean) = prefs.edit().putBoolean("google_connected", v).apply()

    fun loadCrossDeviceHandoff(): Boolean = prefs.getBoolean("cross_device_handoff", true)
    fun saveCrossDeviceHandoff(v: Boolean) = prefs.edit().putBoolean("cross_device_handoff", v).apply()

    fun loadHapticFeedback(): Boolean = prefs.getBoolean("haptic_feedback", true)
    fun saveHapticFeedback(v: Boolean) = prefs.edit().putBoolean("haptic_feedback", v).apply()

    fun loadHomeSuggestions(): Boolean = prefs.getBoolean("home_suggestions", true)
    fun saveHomeSuggestions(v: Boolean) = prefs.edit().putBoolean("home_suggestions", v).apply()

    fun loadVisualAnswerMode(): VisualAnswerMode =
        VisualAnswerMode.fromId(prefs.getString("visual_answer_mode", VisualAnswerMode.DEFAULT.id))

    fun saveVisualAnswerMode(mode: VisualAnswerMode) =
        prefs.edit().putString("visual_answer_mode", mode.id).apply()

    fun loadAgentPersona(): AgentPersona =
        AgentPersona.fromId(prefs.getString("agent_persona", AgentPersona.STUDIO_3X.id))

    fun saveAgentPersona(persona: AgentPersona) =
        prefs.edit().putString("agent_persona", persona.id).apply()

    fun loadStudioMode(): StudioAgentMode =
        StudioAgentMode.fromId(prefs.getString("studio_mode", StudioAgentMode.MAX.id))

    fun saveStudioMode(mode: StudioAgentMode) =
        prefs.edit().putString("studio_mode", mode.id).apply()

    fun loadDockItems(): List<DockDestination> {
        val raw = prefs.getString("dock_items_json", null) ?: return DockDestination.defaultDock
        return runCatching {
            val arr = JSONArray(raw)
            val ids = (0 until arr.length()).map { arr.optString(it) }
            DockDestination.fromIds(ids)
        }.getOrElse { DockDestination.defaultDock }
    }

    fun saveDockItems(items: List<DockDestination>) {
        val arr = JSONArray()
        items.forEach { arr.put(it.id) }
        prefs.edit().putString("dock_items_json", arr.toString()).apply()
    }

    fun loadDockStyle(): DockStyleMode =
        DockStyleMode.fromId(prefs.getString("dock_style", DockStyleMode.GLASS.id))

    fun saveDockStyle(style: DockStyleMode) =
        prefs.edit().putString("dock_style", style.id).apply()

    fun loadDockLabelMode(): DockLabelMode =
        DockLabelMode.fromId(prefs.getString("dock_label_mode", DockLabelMode.ICON_LABEL.id))

    fun saveDockLabelMode(mode: DockLabelMode) =
        prefs.edit().putString("dock_label_mode", mode.id).apply()

    fun loadLanguage(): LanguageCode =
        LanguageCode.fromCode(prefs.getString("language", LanguageCode.ID.code))

    fun saveLanguage(lang: LanguageCode) = prefs.edit().putString("language", lang.code).apply()

    fun loadPersonality(): PersonalityMode =
        PersonalityMode.fromId(prefs.getString("personality", PersonalityMode.HUMBLE.id))

    fun savePersonality(p: PersonalityMode) = prefs.edit().putString("personality", p.id).apply()

    fun loadThemeMode(): NawakThemeMode =
        NawakThemeMode.fromId(prefs.getString("theme_mode", NawakThemeMode.DARK.id))

    fun saveThemeMode(mode: NawakThemeMode) = prefs.edit().putString("theme_mode", mode.id).apply()

    fun loadPalette(): NawakLauncherPalette =
        NawakLauncherPalette.fromStoredName(prefs.getString("palette", NawakLauncherPalette.AURORA_SIGNATURE.name))

    fun savePalette(p: NawakLauncherPalette) = prefs.edit().putString("palette", p.name).apply()

    fun loadSurfaceStyle(): NawakSurfaceStyle =
        NawakSurfaceStyle.fromId(prefs.getString("surface_style", NawakSurfaceStyle.KACA.id))

    fun saveSurfaceStyle(s: NawakSurfaceStyle) = prefs.edit().putString("surface_style", s.id).apply()

    fun loadExpression(): NawakExpression =
        NawakExpression.fromId(prefs.getString("expression", NawakExpression.HOPEFUL.id))

    fun saveExpression(expr: NawakExpression) = prefs.edit().putString("expression", expr.id).apply()

    fun loadVoiceOrbTheme(): VoiceOrbThemePreset =
        VoiceOrbThemePreset.fromId(prefs.getString("voice_orb_theme", VoiceOrbThemePreset.AUTO.id))

    fun saveVoiceOrbTheme(preset: VoiceOrbThemePreset) =
        prefs.edit().putString("voice_orb_theme", preset.id).apply()

    fun loadActiveWorkspaceId(): String =
        prefs.getString("active_workspace_id", "ws-nawakai") ?: "ws-nawakai"

    fun saveActiveWorkspaceId(id: String) =
        prefs.edit().putString("active_workspace_id", id).apply()

    fun loadWorkspaces(): List<WorkspaceProjectItem> {
        val raw = prefs.getString("workspaces_json", null) ?: return NawakPreviewDefaults.defaultWorkspaces
        return runCatching {
            val arr = JSONArray(raw)
            (0 until arr.length()).map { i ->
                val o = arr.getJSONObject(i)
                WorkspaceProjectItem(
                    id = o.getString("id"),
                    name = o.getString("name"),
                    subtitle = o.optString("subtitle", ""),
                    status = o.optString("status", "Aktif"),
                    brief = o.optString("brief", ""),
                    paletteBadge = o.optString("paletteBadge", "Signature White")
                )
            }
        }.getOrElse { NawakPreviewDefaults.defaultWorkspaces }
    }

    fun saveWorkspaces(items: List<WorkspaceProjectItem>) {
        val arr = JSONArray()
        items.forEach { w ->
            arr.put(JSONObject().apply {
                put("id", w.id)
                put("name", w.name)
                put("subtitle", w.subtitle)
                put("status", w.status)
                put("brief", w.brief)
                put("paletteBadge", w.paletteBadge)
            })
        }
        prefs.edit().putString("workspaces_json", arr.toString()).apply()
    }

    fun loadConnectors(): List<WorkspaceConnectorItem> {
        val raw = prefs.getString("connectors_json", null) ?: return NawakPreviewDefaults.defaultConnectors
        return runCatching {
            val arr = JSONArray(raw)
            (0 until arr.length()).map { i ->
                val o = arr.getJSONObject(i)
                WorkspaceConnectorItem(
                    id = o.getString("id"),
                    name = o.getString("name"),
                    detail = o.optString("detail", ""),
                    scope = o.optString("scope", ""),
                    connected = o.optBoolean("connected", false)
                )
            }
        }.getOrElse { NawakPreviewDefaults.defaultConnectors }
    }

    fun saveConnectors(items: List<WorkspaceConnectorItem>) {
        val arr = JSONArray()
        items.forEach { c ->
            arr.put(JSONObject().apply {
                put("id", c.id)
                put("name", c.name)
                put("detail", c.detail)
                put("scope", c.scope)
                put("connected", c.connected)
            })
        }
        prefs.edit().putString("connectors_json", arr.toString()).apply()
    }

    fun loadMemories(): List<MemoryEntryItem> {
        val raw = prefs.getString("memories_json", null) ?: return NawakPreviewDefaults.defaultMemories
        return runCatching {
            val arr = JSONArray(raw)
            (0 until arr.length()).map { i ->
                val o = arr.getJSONObject(i)
                MemoryEntryItem(
                    id = o.getString("id"),
                    title = o.getString("title"),
                    items = o.optString("items", ""),
                    updated = o.optString("updated", "Hari ini")
                )
            }
        }.getOrElse { NawakPreviewDefaults.defaultMemories }
    }

    fun saveMemories(items: List<MemoryEntryItem>) {
        val arr = JSONArray()
        items.forEach { m ->
            arr.put(JSONObject().apply {
                put("id", m.id)
                put("title", m.title)
                put("items", m.items)
                put("updated", m.updated)
            })
        }
        prefs.edit().putString("memories_json", arr.toString()).apply()
    }

    fun loadActiveSkills(defaultList: List<SkillModuleItem>): List<SkillModuleItem> {
        val raw = prefs.getString("skills_json", null) ?: return defaultList
        return runCatching {
            val arr = JSONArray(raw)
            if (arr.length() == 0) return defaultList
            (0 until arr.length()).map { idx ->
                val o = arr.getJSONObject(idx)
                SkillModuleItem(
                    id = o.getString("id"),
                    name = o.getString("name"),
                    description = o.optString("description", ""),
                    category = o.optString("category", "Produktivitas"),
                    badge = o.optString("badge", "Aktif"),
                    active = o.optBoolean("active", true),
                    instruction = o.optString("instruction", "")
                )
            }
        }.getOrElse {
            val activeIds = raw.split(',').filter { it.isNotBlank() }.toSet()
            defaultList.map { it.copy(active = activeIds.contains(it.id)) }
        }
    }

    fun saveActiveSkills(skills: List<SkillModuleItem>) {
        val arr = JSONArray()
        skills.forEach { s ->
            arr.put(JSONObject().apply {
                put("id", s.id)
                put("name", s.name)
                put("description", s.description)
                put("category", s.category)
                put("badge", s.badge)
                put("active", s.active)
                put("instruction", s.instruction)
            })
        }
        prefs.edit().putString("skills_json", arr.toString()).apply()
    }

    fun loadConversations(): List<ConversationItem> {
        val raw = prefs.getString("conversations_json", null) ?: return NawakPreviewDefaults.initialConversations()
        return runCatching {
            val arr = JSONArray(raw)
            if (arr.length() == 0) return NawakPreviewDefaults.initialConversations()
            (0 until arr.length()).map { idx ->
                val obj = arr.getJSONObject(idx)
                val msgsArr = obj.getJSONArray("messages")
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
                        agentLabel = mObj.optString("agentLabel", "").ifBlank { null },
                        liveStatus = mObj.optString("liveStatus", "").ifBlank { null },
                        latencyMs = if (mObj.has("latencyMs")) mObj.getLong("latencyMs") else null,
                        steps = steps,
                        codeLang = mObj.optString("codeLang", "").ifBlank { null },
                        codeTitle = mObj.optString("codeTitle", "").ifBlank { null },
                        codeText = mObj.optString("codeText", "").ifBlank { null },
                        noteText = mObj.optString("noteText", "").ifBlank { null },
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
                if (msg.agentLabel != null) mObj.put("agentLabel", msg.agentLabel)
                if (msg.liveStatus != null) mObj.put("liveStatus", msg.liveStatus)
                if (msg.latencyMs != null) mObj.put("latencyMs", msg.latencyMs)
                if (msg.codeLang != null) mObj.put("codeLang", msg.codeLang)
                if (msg.codeTitle != null) mObj.put("codeTitle", msg.codeTitle)
                if (msg.codeText != null) mObj.put("codeText", msg.codeText)
                if (msg.noteText != null) mObj.put("noteText", msg.noteText)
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

    fun exportBackupJsonString(): String {
        val root = JSONObject().apply {
            put("app", "NawakAi")
            put("version", "0.3.2")
            put("nickname", loadNickname())
            put("handle", loadProfileHandle())
            put("palette", loadPalette().name)
            put("themeMode", loadThemeMode().name)
            put("language", loadLanguage().code)
            put("conversations", JSONArray(prefs.getString("conversations_json", "[]") ?: "[]"))
            put("workspaces", JSONArray(prefs.getString("workspaces_json", "[]") ?: "[]"))
            put("skills", JSONArray(prefs.getString("skills_json", "[]") ?: "[]"))
            put("memories", JSONArray(prefs.getString("memories_json", "[]") ?: "[]"))
        }
        return root.toString(2)
    }

    fun resetSessionToOnboarding() {
        prefs.edit()
            .putBoolean("onboarding_done", false)
            .putBoolean("google_connected", false)
            .apply()
    }
}
