package com.nawakai.fsw

enum class NawakWindowSizeClass(val label: String, val maxContentWidthDp: Int) {
    COMPACT("Compact", 600),
    MEDIUM("Medium", 900),
    EXPANDED("Expanded", 1120)
}

enum class NawakDestination(val label: String) {
    CHAT("Chat"),
    UI_KIT("UI Kit"),
    STATES("States")
}

enum class MessageRole { USER, ASSISTANT }

enum class MessageFeedback { NONE, HELPFUL, NEEDS_WORK }

enum class SystemPreviewState(val label: String) {
    EMPTY("Empty"),
    LOADING("Loading"),
    ERROR("Error"),
    OFFLINE("Offline")
}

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
    val attachmentLabel: String? = null,
    val isStreaming: Boolean = false,
    val hasError: Boolean = false,
    val feedback: MessageFeedback = MessageFeedback.NONE
)

object NawakPreviewDefaults {
    val sampleSkills = listOf("Research", "Writing", "Coding", "Summary")
    val starterPrompts = listOf(
        "Rangkum checklist Phase 01",
        "Jelaskan Aurora Signature tokens",
        "Uji tata letak responsif"
    )
    val sampleAttachments = listOf(
        AttachmentDraft("att-1", "phase-01-spec.pdf", "240 KB · placeholder"),
        AttachmentDraft("att-2", "aurora-launcher-notes.txt", "12 KB · placeholder")
    )

    fun initialMessages(): List<PreviewMessage> = listOf(
        PreviewMessage(
            id = "msg-1",
            role = MessageRole.USER,
            text = "Bantu siapkan ringkasan fondasi UI Phase 01 NawakAi.",
            timestamp = "09:41 · Local preview"
        ),
        PreviewMessage(
            id = "msg-2",
            role = MessageRole.ASSISTANT,
            text = "Hai! Aku NawakAi. Ini adalah workspace preview Phase 01 dengan palet Aurora Signature, navigasi adaptif, dan aksi pesan lokal—belum terhubung ke Gemini API atau backend.",
            timestamp = "09:41 · Preview assistant"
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
    return "Preview respons lokal untuk: \"${prompt.trim()}\".$attachNote Komponen UI berjalan secara lokal tanpa panggilan jaringan atau AI."
}
