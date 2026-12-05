package com.nawakai.fsw

enum class NawakWindowSizeClass(val label: String, val maxContentWidthDp: Int) {
    COMPACT("Compact", 600),
    MEDIUM("Medium", 900),
    EXPANDED("Expanded", 1120)
}

enum class NawakDestination(val label: String) {
    CHAT("Obrolan"),
    WORKSPACE("Workspace"),
    EXPLORE_SKILLS("Explore skills"),
    HISTORY("History"),
    SETTINGS("Settings")
}

enum class MessageRole { USER, ASSISTANT }

enum class MessageFeedback { NONE, HELPFUL, NEEDS_WORK }

enum class SystemPreviewState(val label: String) {
    EMPTY("Empty"),
    LOADING("Loading"),
    ERROR("Error"),
    OFFLINE("Offline")
}

data class PlanStepItem(
    val number: String,
    val title: String,
    val subtitle: String
)

data class StarterCardItem(
    val id: String,
    val title: String,
    val subtitle: String,
    val prompt: String,
    val isSkyAccent: Boolean = false
)

data class RecentHistoryItem(
    val id: String,
    val title: String,
    val category: String,
    val updatedAt: String
)

data class AttachmentDraft(
    val id: String,
    val fileName: String,
    val sizeLabel: String
)

data class PreviewMessage(
    val id: String,
    val role: MessageRole,
    val text: String,
    val timestamp: String,
    val steps: List<PlanStepItem> = emptyList(),
    val attachmentLabel: String? = null,
    val isStreaming: Boolean = false,
    val hasError: Boolean = false,
    val feedback: MessageFeedback = MessageFeedback.NONE
)

object NawakPreviewDefaults {
    val sampleSkills = listOf("Research", "Writing", "Coding", "Summary")

    val starterCards = listOf(
        StarterCardItem(
            id = "idea",
            title = "✦ Buat ide konten",
            subtitle = "Mulai dari brief sederhana",
            prompt = "Buat ide konten peluncuran produk digital NawakAi."
        ),
        StarterCardItem(
            id = "research",
            title = "⌘ Riset & rangkum",
            subtitle = "Ubah informasi jadi insight",
            prompt = "Riset & rangkum kebutuhan utama rilis NawakAi.",
            isSkyAccent = true
        )
    )

    val starterPrompts = listOf(
        "Bantu susun rencana peluncuran produk digital.",
        "Jelaskan token Aurora Signature",
        "Uji tata letak responsif"
    )

    val defaultLaunchSteps = listOf(
        PlanStepItem("01", "Persiapan & validasi", "Target pengguna · riset · positioning"),
        PlanStepItem("02", "Build & soft launch", "MVP · uji terbatas · feedback"),
        PlanStepItem("03", "Launch & optimasi", "Rilis · pantau · iterasi")
    )

    val recentConversations = listOf(
        RecentHistoryItem("hist-1", "Campaign concept", "Creative · Workspace", "Hari ini · 09:41"),
        RecentHistoryItem("hist-2", "Web3 research notes", "Research · Summary", "Kemarin · 16:20"),
        RecentHistoryItem("hist-3", "Product roadmap", "Planning · Launch", "Senin · 10:08")
    )

    val sampleAttachments = listOf(
        AttachmentDraft("att-1", "phase-01-spec.pdf", "240 KB · placeholder"),
        AttachmentDraft("att-2", "aurora-launcher-notes.txt", "12 KB · placeholder")
    )

    fun initialMessages(): List<PreviewMessage> = listOf(
        PreviewMessage(
            id = "msg-1",
            role = MessageRole.USER,
            text = "Bantu susun rencana peluncuran produk digital.",
            timestamp = "09:41 · Local preview"
        ),
        PreviewMessage(
            id = "msg-2",
            role = MessageRole.ASSISTANT,
            text = "Tentu. Kita bagi menjadi tiga tahap agar terukur:",
            timestamp = "09:41 · NawakAi Preview",
            steps = defaultLaunchSteps
        )
    )
}

fun classifyWindowWidthDp(widthDp: Float): NawakWindowSizeClass = when {
    widthDp < 600f -> NawakWindowSizeClass.COMPACT
    widthDp < 840f -> NawakWindowSizeClass.MEDIUM
    else -> NawakWindowSizeClass.EXPANDED
}

fun buildSimulatedAssistantReply(prompt: String, attachment: AttachmentDraft?): String {
    val attachNote = if (attachment != null) " Lampiran placeholder '${attachment.fileName}' ikut ditandai (tanpa upload)." else ""
    return "Tentu. Ringkasan rencana lokal untuk: \"${prompt.trim()}\".$attachNote Semua langkah berjalan lokal tanpa koneksi backend atau AI."
}
