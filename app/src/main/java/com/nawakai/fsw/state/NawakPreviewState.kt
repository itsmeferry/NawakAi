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
    OBROLAN("NawakNgobrol"),
    STUDIO("NawakStudio"),
    WORKSPACE("Workspace"),
    EXPLORE_SKILLS("Skills"),
    HISTORY("Riwayat"),
    SETTINGS("Setelan"),
    PROFILE("Profil & Akun")
}

enum class NawakCoreMode(val id: String, val label: String, val subtitle: String) {
    NGOBROL("ngobrol", "NawakNgobrol", "Obrolan, Gambar, Video & PDF"),
    STUDIO("studio", "NawakStudio", "Bangun Web, App & Game"),
    LIVE("live", "NawakLive", "Asisten Suara 3D Langsung")
}

enum class FlowGenerateKind(val id: String, val label: String, val badgeLabel: String) {
    IMAGE("image", "Buat Gambar", "Google Flow · Gambar"),
    VIDEO("video", "Video Google Flow", "Google Flow · Video"),
    PDF("pdf", "Susun Dokumen PDF", "Buat Dokumen PDF")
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
        nameLabel = "Nawak Santai",
        shortLabel = "Santai",
        role = "Cepat & Ringkas",
        mood = "Hopeful",
        expression = NawakExpression.HOPEFUL
    ),
    DEEP_THINK(
        id = "deep-think",
        nameLabel = "Nawak Mikir",
        shortLabel = "Mikir",
        role = "Analisis Mendalam",
        mood = "Curious",
        expression = NawakExpression.CURIOUS
    ),
    STUDIO_3X(
        id = "studio-3x",
        nameLabel = "Nawak Studio",
        shortLabel = "Studio",
        role = "Builder & Arsitektur",
        mood = "Joyful",
        expression = NawakExpression.JOYFUL
    ),
    CODING_PRO(
        id = "coding-pro",
        nameLabel = "Nawak Koding",
        shortLabel = "Koding",
        role = "Kotlin · Compose · TS",
        mood = "Proud",
        expression = NawakExpression.PROUD
    );

    companion object {
        fun fromId(raw: String?): AgentPersona =
            entries.firstOrNull { it.id.equals(raw, true) || it.name.equals(raw, true) } ?: NAWAK_PRO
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
        label = "Default",
        shortLabel = "DEFAULT",
        title = "Default Mode",
        desc = "Langsung bangun & ubah kode seketika."
    ),
    PLAN(
        id = "plan",
        label = "Plan",
        shortLabel = "PLAN",
        title = "Planner Mode",
        desc = "Rancang arsitektur & alur sebelum menulis kode."
    ),
    MAX(
        id = "max",
        label = "Max 3x",
        shortLabel = "MAX",
        title = "3-Agent Parallel (Max)",
        desc = "Planner, Researcher & Executor berjalan paralel."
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
        val defaultDock: List<DockDestination> = listOf(OBROLAN, STUDIO, WORKSPACE, SETTINGS)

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

enum class DisplayDensity(val id: String, val label: String) {
    COMFORTABLE("comfortable", "Comfortable"),
    COMPACT("compact", "Compact");

    companion object {
        fun fromId(raw: String?): DisplayDensity =
            entries.firstOrNull { it.id.equals(raw, true) || it.name.equals(raw, true) } ?: COMFORTABLE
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
    AUTO("auto", "Ikuti Palet"),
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
        newChat = "Percakapan baru",
        greetingTitle = "Hai",
        heroChatTitle = "Ada yang bisa Nawak bantu hari ini?",
        heroStudioTitle = "Build your ideas with NawakAi",
        composerPlaceholder = "Tanya Nawak apa saja...",
        studioPromptShort = "Deskripsikan website, aplikasi, atau game...",
        studioPlaceholder = "Tulis instruksi NawakStudio...",
        searchHistoryPlaceholder = "Cari riwayat obrolan...",
        settingsTitle = "Umum",
        listeningLabel = "I'm Listening",
        startPromptSuggestion = "Buat fungsi Jetpack Compose untuk kartu Aurora.",
        heroStudioSubtitle = "NawakStudio · Preview & Code Siap Bangun"
    )
    LanguageCode.EN -> NawakStrings(
        tagline = "One Companion, Endless Ingenuity. Casual Chat, Fast Execution!",
        taglineShort = "One Companion, Endless Ideas",
        newChat = "New chat",
        greetingTitle = "Hi",
        heroChatTitle = "How may I help you today?",
        heroStudioTitle = "Build your ideas with NawakAi",
        composerPlaceholder = "Ask Nawak anything...",
        studioPromptShort = "Describe a website, app, or game...",
        studioPlaceholder = "Write NawakStudio prompt...",
        searchHistoryPlaceholder = "Search conversations...",
        settingsTitle = "General",
        listeningLabel = "I'm Listening",
        startPromptSuggestion = "Write a Jetpack Compose card with Aurora palette.",
        heroStudioSubtitle = "NawakStudio · Live Preview & Code Builder"
    )
    LanguageCode.JV -> NawakStrings(
        tagline = "Siji Nawak, Sejuta Akal. Ngobrol Santai, Eksekusi Cepet!",
        taglineShort = "Siji Nawak, Sejuta Akal",
        newChat = "Obrolan anyar",
        greetingTitle = "Sugeng rawuh",
        heroChatTitle = "Ana sing isa dibantu Nawak dina iki?",
        heroStudioTitle = "Bangun ide bareng NawakAi",
        composerPlaceholder = "Takon Nawak apa wae...",
        studioPromptShort = "Jelasna aplikasi utawa game...",
        studioPlaceholder = "Tulis instruksi NawakStudio...",
        searchHistoryPlaceholder = "Goleki riwayat obrolan...",
        settingsTitle = "Setelan",
        listeningLabel = "Nawak ngrungokne...",
        startPromptSuggestion = "Gawekna kartu Compose Material 3 Expressive.",
        heroStudioSubtitle = "NawakStudio · Preview & Code Siap Jalan"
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

data class MediaAttachmentData(
    val kind: String,
    val url: String,
    val filename: String,
    val title: String? = null,
    val mimeType: String? = null,
    val sizeBytes: Long? = null,
    val pageCount: Int? = null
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
    val media: MediaAttachmentData? = null,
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

data class StudioBuildFileItem(
    val path: String,
    val language: String,
    val content: String
)

data class StudioAgentNoteItem(
    val id: String,
    val label: String,
    val summary: String
)

data class StudioBuildResultData(
    val appTitle: String,
    val summary: String,
    val previewHtml: String,
    val files: List<StudioBuildFileItem> = emptyList(),
    val agentNotes: List<StudioAgentNoteItem> = emptyList()
)

data class ChatFlowStarterItem(
    val id: String,
    val label: String,
    val flowKind: FlowGenerateKind?,
    val prompt: String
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

    val chatFlowStarters = listOf(
        ChatFlowStarterItem(
            id = "starter-chat",
            label = "Diskusi Ide & Koding",
            flowKind = null,
            prompt = "Buat fungsi Jetpack Compose Material 3 Expressive untuk kartu Aurora"
        ),
        ChatFlowStarterItem(
            id = "starter-image",
            label = "Buat Gambar",
            flowKind = FlowGenerateKind.IMAGE,
            prompt = "Ilustrasi maskot robot mungil futuristik memegang kopi hangat di meja kerja Malang saat pagi cerah"
        ),
        ChatFlowStarterItem(
            id = "starter-video",
            label = "Video Google Flow",
            flowKind = FlowGenerateKind.VIDEO,
            prompt = "Animasi sinematik robot mungil menyapa dari layar kaca neon bergradasi aurora di malam hari"
        ),
        ChatFlowStarterItem(
            id = "starter-pdf",
            label = "Susun Dokumen PDF",
            flowKind = FlowGenerateKind.PDF,
            prompt = "Ringkasan rencana produk dan arsitektur aplikasi mobile modern NawakAi"
        )
    )

    val quickStarterChips = listOf(
        "Ringkas target peluncuran NawakAi Android 17 minggu ini.",
        "Buatkan komponen Material 3 Expressive untuk Android 17 + Kotlin Compose.",
        "Buat rencana fitur Google Flow & Live Updates untuk aplikasi Android."
    )

    val studioStarterChips = listOf(
        "Buatkan aplikasi Android 17 Material 3 Expressive lengkap dengan Live Updates.",
        "Analisis dan urutkan komponen UI NawakAi beserta skor kontras WCAG AA.",
        "Buat game 2D HTML5 Canvas responsif sentuh dengan skor tersimpan."
    )

    val sampleAttachments = listOf(
        "Roadmap_NawakAi_v0.4.0.md",
        "Screenshot_NawakAi_Android17.png",
        "Android17_Palette_Tokens.json",
        "Catatan_Sprint_Malang.txt"
    )

    val defaultWorkspaces = listOf(
        WorkspaceProjectItem(
            id = "ws-nawakai",
            name = "NawakAi Android 17",
            subtitle = "Material 3 Expressive & API 37",
            status = "Aktif",
            brief = "Asisten AI personal NawakAi dengan 13 Palet Launcher, Google Flow media/PDF, NawakStudio & VoiceOrb 3D.",
            paletteBadge = "Signature White"
        ),
        WorkspaceProjectItem(
            id = "ws-wargakita",
            name = "WargaKITA App",
            subtitle = "Kolaborasi Tim & UI",
            status = "Aktif",
            brief = "Aplikasi komunitas warga dengan fitur laporan cepat dan jadwal ronda.",
            paletteBadge = "Crimson Coral"
        ),
        WorkspaceProjectItem(
            id = "ws-nashira",
            name = "NASHIRA & Portofolio",
            subtitle = "Skrip & Storyboard",
            status = "Draf",
            brief = "Proyek showcase dan dokumentasi sistem lintas perangkat itsmefsw.",
            paletteBadge = "Electric Violet"
        )
    )

    val defaultConnectors = listOf(
        WorkspaceConnectorItem("conn-drive", "Google Drive", "Sinkron spesifikasi & dokumen proyek", "Terhubung · Scoped Picker", true),
        WorkspaceConnectorItem("conn-gmail", "Gmail", "Ringkas thread email penting otomatis", "Siap OAuth Terbatas", true),
        WorkspaceConnectorItem("conn-cal", "Google Calendar", "Kelola jadwal sprint & pengingat", "Terhubung · Events", true),
        WorkspaceConnectorItem("conn-keep", "Google Keep & Tasks", "Catatan cepat suara dari NawakLive", "Aktif Real-time", true),
        WorkspaceConnectorItem("conn-git", "Termux / Local Git", "Akses repo lokal untuk NawakStudio", "Perlu Izin Lokal", false)
    )

    val defaultMemories = listOf(
        MemoryEntryItem(
            id = "mem-1",
            title = "Proyek Utama Aktif",
            items = "NawakAi (Android 17), WargaKITA, NASHIRA, Portofolio itsmefsw",
            updated = "Diperbarui hari ini"
        ),
        MemoryEntryItem(
            id = "mem-2",
            title = "Preferensi Desain & UI",
            items = "Material 3 Expressive, 13 Palet Resmi Launcher, WCAG AA >= 4.5:1",
            updated = "Terkunci"
        ),
        MemoryEntryItem(
            id = "mem-3",
            title = "Stack Aplikasi Utama",
            items = "Kotlin Jetpack Compose, Express TypeScript + Vite PWA, Google Flow",
            updated = "Selaras"
        )
    )

    val defaultSkills = listOf(
        SkillModuleItem(
            id = "sk-writing",
            name = "Match My Writing Style",
            description = "Menyesuaikan gaya bahasa draf agar persis seperti tulisanmu.",
            category = "Kreatif",
            badge = "Always-On",
            active = true,
            instruction = "Gunakan nada bahasa personal yang santai, ramah ala Nawak Malang, dan langsung ke inti."
        ),
        SkillModuleItem(
            id = "sk-meetings",
            name = "Prep for Meetings",
            description = "Memindai catatan rapat untuk ringkasan TL;DR 30 detik.",
            category = "Produktivitas",
            badge = "Workspace",
            active = true,
            instruction = "Ringkas rapat menjadi poin keputusan, PIC, dan tenggat dalam 30 detik baca."
        ),
        SkillModuleItem(
            id = "sk-energy",
            name = "Focus My Energy",
            description = "Menyesuaikan daftar tugas dengan level fokus saat ini.",
            category = "Produktivitas",
            badge = "Harian",
            active = true,
            instruction = "Urutkan prioritas tugas dari beban kognitif ringan ke berat."
        ),
        SkillModuleItem(
            id = "sk-compose",
            name = "Android 17 Expressive Architect",
            description = "Menulis kode Kotlin & Jetpack Compose sesuai Material 3 Expressive.",
            category = "Dev",
            badge = "API 37",
            active = true,
            instruction = "Gunakan token NawakTheme, edge-to-edge, dan komponen Compose modular."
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
        PlanStepItem("01", "Selaraskan 3 Mode Inti", "NawakNgobrol + Studio + Live"),
        PlanStepItem("02", "Google Flow Media & PDF", "Gambar, Video & Dokumen siap unduh"),
        PlanStepItem("03", "Build & Rilis APK v0.4.0", "Android 17 (API 37) Self-Updater")
    )

    fun initialConversations(): List<ConversationItem> = listOf(
        ConversationItem(
            id = "conv-launch",
            title = "Token Warna Aurora Android 17",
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
                    text = "Siap, Nawak! Ini komponen tombol kapsul Material 3 Expressive dengan sudut kapsul penuh dan warna dinamis Android 17:",
                    timestamp = "09:41",
                    modelLabel = "Nawak Santai",
                    agentLabel = "NawakNgobrol",
                    liveStatus = "Siap membantu",
                    latencyMs = 142,
                    codeLang = "kotlin",
                    codeTitle = "NawakButton.kt",
                    codeText = "@Composable\nfun NawakExpressiveButton(\n    label: String,\n    onClick: () -> Unit\n) {\n    Button(\n        onClick = onClick,\n        shape = CircleShape,\n        colors = ButtonDefaults.buttonColors(\n            containerColor = MaterialTheme.colorScheme.primary\n        )\n    ) {\n        Text(label, fontWeight = FontWeight.Bold)\n    }\n}",
                    noteText = "Corner radius dock memakai 28dp / CircleShape dengan warna palet aktif agar selaras di Android & Web.",
                    steps = defaultLaunchSteps
                )
            )
        ),
        ConversationItem(
            id = "conv-studio-3x",
            title = "Rancang UI Android 17 NawakAi & palet",
            mode = BottomSwitchMode.STUDIO,
            pinned = true,
            bucket = "Hari Ini",
            messages = listOf(
                PreviewMessage(
                    id = "msg-3",
                    role = MessageRole.USER,
                    text = "Rapikan NawakStudio dengan Live Preview dan Code Editor agar selaras di Android 17 & Web.",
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
            bucket = "7 Hari Terakhir",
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

    fun loadLanAccessEnabled(): Boolean = prefs.getBoolean("lan_access_enabled", false)
    fun saveLanAccessEnabled(v: Boolean) = prefs.edit().putBoolean("lan_access_enabled", v).apply()

    fun loadLanServerUrl(): String = prefs.getString("lan_server_url", "") ?: ""
    fun saveLanServerUrl(url: String) = prefs.edit().putString("lan_server_url", url.trim()).apply()

    fun loadGeminiKeys(): String = prefs.getString("gemini_keys", "") ?: ""
    fun saveGeminiKeys(raw: String) = prefs.edit().putString("gemini_keys", raw.trim()).apply()

    fun loadAppBubbles(): Boolean = prefs.getBoolean("android17_app_bubbles", true)
    fun saveAppBubbles(v: Boolean) = prefs.edit().putBoolean("android17_app_bubbles", v).apply()

    fun loadLiveUpdates(): Boolean = prefs.getBoolean("android17_live_updates", true)
    fun saveLiveUpdates(v: Boolean) = prefs.edit().putBoolean("android17_live_updates", v).apply()

    fun loadHandoffApi(): Boolean = prefs.getBoolean("android17_handoff_api", true)
    fun saveHandoffApi(v: Boolean) = prefs.edit().putBoolean("android17_handoff_api", v).apply()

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
        AgentPersona.fromId(prefs.getString("agent_persona", AgentPersona.NAWAK_PRO.id))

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

    fun loadDisplayDensity(): DisplayDensity =
        DisplayDensity.fromId(prefs.getString("display_density", DisplayDensity.COMFORTABLE.id))

    fun saveDisplayDensity(density: DisplayDensity) = prefs.edit().putString("display_density", density.id).apply()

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
                    val mediaObj = mObj.optJSONObject("media")
                    val media = if (mediaObj != null) {
                        val url = mediaObj.optString("url", "")
                        if (url.isNotBlank()) {
                            MediaAttachmentData(
                                kind = mediaObj.optString("kind", "pdf"),
                                url = url,
                                filename = mediaObj.optString("filename", "nawakai-file"),
                                title = mediaObj.optString("title", "").ifBlank { null },
                                mimeType = mediaObj.optString("mimeType", "").ifBlank { null },
                                sizeBytes = if (mediaObj.has("sizeBytes")) mediaObj.optLong("sizeBytes") else null,
                                pageCount = if (mediaObj.has("pageCount")) mediaObj.optInt("pageCount") else null
                            )
                        } else null
                    } else null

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
                        latencyMs = if (mObj.has("latencyMs")) mObj.optLong("latencyMs") else null,
                        steps = steps,
                        codeLang = mObj.optString("codeLang", "").ifBlank { null },
                        codeTitle = mObj.optString("codeTitle", "").ifBlank { null },
                        codeText = mObj.optString("codeText", "").ifBlank { null },
                        noteText = mObj.optString("noteText", "").ifBlank { null },
                        groundingSources = sources,
                        attachmentLabel = mObj.optString("attachmentLabel", "").ifBlank { null },
                        media = media,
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
                if (msg.media != null) {
                    mObj.put("media", JSONObject().apply {
                        put("kind", msg.media.kind)
                        put("url", msg.media.url)
                        put("filename", msg.media.filename)
                        if (msg.media.title != null) put("title", msg.media.title)
                        if (msg.media.mimeType != null) put("mimeType", msg.media.mimeType)
                        if (msg.media.sizeBytes != null) put("sizeBytes", msg.media.sizeBytes)
                        if (msg.media.pageCount != null) put("pageCount", msg.media.pageCount)
                    })
                }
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
            put("version", "0.4.0")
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
