package com.nawakai.fsw.data

data class RoutingResult(
    val destination: String, // "NGOBROL" | "STUDIO" | "NEEDS_CLARIFICATION"
    val reason: String,
    val confidence: Float,
    val suggestedSkills: List<String>,
    val requiresApproval: Boolean,
    val approvalReason: String? = null,
    val taskPlan: List<String>,
    val executionMode: String = "PREVIEW_ONLY",
    val clarificationPrompt: String? = null
)

data class GeneratedChatPayload(
    val content: String,
    val thinkingSteps: List<ThinkingStep> = emptyList(),
    val thinkingSummary: String = "Menampilkan proses berpikir",
    val imagePreviewLabel: String? = null,
    val artifact: ArtifactSummary? = null,
    val codeBlock: CodeBlock? = null
)

object NawakIntentRouter {
    private val highImpactRegex = Regex(
        "\\b(publish|deploy|release|hapus permanen|delete all|drop table|transfer|bayar|spend|kirim email|send message|push to main|merge main)\\b",
        RegexOption.IGNORE_CASE
    )
    private val studioRegex = Regex(
        "\\b(aplikasi android|android app|apk|jetpack compose|kotlin|website|web app|toko online|e-commerce|portofolio|portfolio|game|platformer|multi-?file|perbaiki bug|fix bug|debug|scaffold|dashboard app|kode project|code workspace)\\b",
        RegexOption.IGNORE_CASE
    )
    private val ngobrolRegex = Regex(
        "\\b(caption|instagram|sosmed|artikel|tulis|write|ringkas|summarize|summary|pdf|dokumen|document|poster|gambar|image|ilustrasi|brainstorm|riset|research|jelaskan|explain|email draft|terjemahkan|translate)\\b",
        RegexOption.IGNORE_CASE
    )
    private val ambiguousRegex = Regex(
        "^(bantu saya|help me|tolong|halo|hi|test|cek|mulai|apa saja|\\?+)$",
        RegexOption.IGNORE_CASE
    )
    private val explainRegex = Regex(
        "\\b(jelaskan|apa itu|perbedaan|explain|ringkas|tips)\\b",
        RegexOption.IGNORE_CASE
    )
    private val buildActionRegex = Regex(
        "\\b(buat aplikasi|bangun website|buat website|buat game|scaffold|perbaiki bug)\\b",
        RegexOption.IGNORE_CASE
    )
    private val pdfSummaryRegex = Regex("\\b(pdf|ringkas|summarize)\\b", RegexOption.IGNORE_CASE)
    private val posterVisualRegex = Regex("\\b(poster|gambar|image|ilustrasi)\\b", RegexOption.IGNORE_CASE)

    fun routeIntent(
        text: String,
        attachments: List<AttachmentItem> = emptyList(),
        forcedMode: String? = null
    ): RoutingResult {
        val cleanText = text.trim()
        val lower = cleanText.lowercase()
        val hasCodeAttachment = attachments.any { it.type == "code" }
        val requiresApproval = highImpactRegex.containsMatchIn(lower)
        val approvalReason = if (requiresApproval) {
            "Permintaan menyebut aksi berdampak tinggi (publikasi/hapus/eksternal). Konfirmasi eksplisit wajib sebelum dijalankan."
        } else null

        if (forcedMode == "NGOBROL" || forcedMode == "STUDIO") {
            val isStudio = forcedMode == "STUDIO"
            return RoutingResult(
                destination = forcedMode,
                reason = if (isStudio) {
                    "Diarahkan ke NawakStudio berdasarkan pilihan manual Anda untuk workspace project multi-file."
                } else {
                    "Diarahkan ke NawakNgobrol berdasarkan pilihan manual Anda untuk percakapan dan hasil cepat."
                },
                confidence = 1.0f,
                suggestedSkills = if (isStudio) listOf("skill-android-scaffold", "skill-code-debug") else listOf("skill-copywriter", "skill-pdf-summary"),
                requiresApproval = requiresApproval,
                approvalReason = approvalReason,
                taskPlan = if (isStudio) {
                    listOf(
                        "Analisis tujuan & arsitektur project",
                        "Siapkan struktur file & template lokal",
                        "Tampilkan pratinjau & simulasi log build"
                    )
                } else {
                    listOf(
                        "Pahami konteks & lampiran pengguna",
                        "Susun draf atau ringkasan terstruktur",
                        "Sajikan hasil dengan opsi tindak lanjut"
                    )
                }
            )
        }

        if (cleanText.length < 4 || ambiguousRegex.containsMatchIn(cleanText)) {
            return RoutingResult(
                destination = "NEEDS_CLARIFICATION",
                reason = "Permintaan masih terlalu umum untuk memilih antara obrolan cepat (Ngobrol) atau pembangunan project (Studio).",
                confidence = 0.42f,
                suggestedSkills = listOf("skill-research", "skill-task-planner"),
                requiresApproval = false,
                taskPlan = listOf("Minta satu klarifikasi singkat kepada pengguna"),
                clarificationPrompt = "Apakah Anda ingin membuat konten/ringkasan cepat di NawakNgobrol, atau membangun aplikasi/website di NawakStudio?"
            )
        }

        val asksExplanationOnly = explainRegex.containsMatchIn(lower) && !buildActionRegex.containsMatchIn(lower)
        val matchesStudio = !asksExplanationOnly && (studioRegex.containsMatchIn(lower) || hasCodeAttachment)
        val matchesNgobrol = ngobrolRegex.containsMatchIn(lower)

        var destination = "NGOBROL"
        var reason = "Permintaan cocok untuk respons cepat, penulisan, atau analisis ringan di NawakNgobrol (aturan lokal preview)."
        var confidence = 0.78f
        var suggestedSkills = listOf("skill-copywriter", "skill-research")
        var taskPlan = listOf(
            "Intent Analyst memetakan permintaan ke NawakNgobrol",
            "Ngobrol Specialist menyusun respons bebas-alur & artifact lokal",
            "QA Reviewer menandai output sebagai Preview mode"
        )

        if (matchesStudio && !matchesNgobrol) {
            destination = "STUDIO"
            reason = "Permintaan membutuhkan pembuatan atau perbaikan project terstruktur (kode, file tree, dan pratinjau) di NawakStudio."
            confidence = 0.91f
            suggestedSkills = listOf("skill-android-scaffold", "skill-web-builder", "skill-code-debug")
            taskPlan = listOf(
                "Intent Analyst mengklasifikasikan tugas pembangunan project",
                "Planner menyusun daftar file demo & arsitektur",
                "Studio Engineer menyiapkan workspace & simulasi preview"
            )
        } else if (matchesStudio && matchesNgobrol) {
            if (buildActionRegex.containsMatchIn(lower)) {
                destination = "STUDIO"
                reason = "Fokus utama kalimat adalah membangun produk digital multi-file, sehingga diarahkan ke NawakStudio."
                confidence = 0.85f
                suggestedSkills = listOf("skill-web-builder", "skill-android-scaffold")
                taskPlan = listOf(
                    "Identifikasi tipe project & tujuan utama",
                    "Buat struktur file awal di NawakStudio",
                    "Tampilkan rencana kerja & pratinjau interaktif"
                )
            }
        } else if (pdfSummaryRegex.containsMatchIn(lower)) {
            suggestedSkills = listOf("skill-pdf-summary", "skill-doc-writer")
            reason = "Permintaan ringkasan atau dokumen lebih tepat ditangani di NawakNgobrol dengan kartu artifact."
            confidence = 0.89f
        } else if (posterVisualRegex.containsMatchIn(lower)) {
            suggestedSkills = listOf("skill-image-concept", "skill-copywriter")
            reason = "Permintaan konsep visual atau poster diarahkan ke NawakNgobrol dengan pratinjau konsep lokal."
            confidence = 0.87f
        } else if (cleanText.split(Regex("\\s+")).size <= 2 && !matchesNgobrol && !matchesStudio) {
            return RoutingResult(
                destination = "NEEDS_CLARIFICATION",
                reason = "Konteks singkat ini bisa berarti diskusi ringan atau pembuatan project. Perlu satu klarifikasi.",
                confidence = 0.51f,
                suggestedSkills = listOf("skill-research"),
                requiresApproval = false,
                taskPlan = listOf("Tanyakan workspace tujuan kepada pengguna"),
                clarificationPrompt = "Untuk \"$cleanText\", apakah Anda ingin berdiskusi di Ngobrol atau membuka workspace project di Studio?"
            )
        }

        return RoutingResult(
            destination = destination,
            reason = reason,
            confidence = confidence,
            suggestedSkills = suggestedSkills,
            requiresApproval = requiresApproval,
            approvalReason = approvalReason,
            taskPlan = taskPlan
        )
    }

    fun buildThinkingSteps(
        prompt: String,
        attachments: List<AttachmentItem> = emptyList(),
        toolMode: String? = null,
        personalIntelligence: Boolean = true,
        nickname: String = "Sahabat Nawak"
    ): List<ThinkingStep> {
        val clean = prompt.trim()
        val lower = clean.lowercase()
        val wantsInspection = Regex("\\b(check|cek|periksa|lihat|analisis|analisa|review|audit|baca)\\b", RegexOption.IGNORE_CASE).containsMatchIn(lower)
        val wordCount = clean.split(Regex("\\s+")).filter { it.isNotBlank() }.size
        if (wantsInspection && attachments.isEmpty() && wordCount <= 5) {
            return listOf(
                ThinkingStep(
                    id = "step-1",
                    kind = "intent",
                    title = "Memeriksa konteks permintaan \"$clean\"",
                    detail = "Mencari berkas, gambar, atau tautan yang dilampirkan pada pesan."
                ),
                ThinkingStep(
                    id = "step-2",
                    kind = "context",
                    title = "Memeriksa lampiran & isi ruang kerja lokal",
                    detail = "Tidak ditemukan lampiran foto, dokumen, maupun potongan kode yang disematkan."
                ),
                ThinkingStep(
                    id = "step-3",
                    kind = "compose",
                    title = "Menyusun klarifikasi singkat yang siap ditindaklanjuti",
                    detail = "Meminta pengguna melampirkan berkas atau menempelkan materi lewat tombol +."
                )
            )
        }

        val steps = mutableListOf(
            ThinkingStep(
                id = "step-1",
                kind = "intent",
                title = "Memahami maksud & tujuan permintaan",
                detail = "Menganalisis pesan \"${clean.take(56)}${if (clean.length > 56) "…" else ""}\" untuk menentukan struktur jawaban terbaik."
            )
        )

        if (attachments.isNotEmpty()) {
            steps.add(
                ThinkingStep(
                    id = "step-2",
                    kind = "context",
                    title = "Memeriksa ${attachments.size} lampiran tersemat",
                    detail = "Mengambil ringkasan dari ${attachments.joinToString(", ") { it.name }}."
                )
            )
        } else if (personalIntelligence) {
            steps.add(
                ThinkingStep(
                    id = "step-2",
                    kind = "context",
                    title = "Menyelaraskan dengan Kecerdasan Personal lokal",
                    detail = "Menggunakan gaya ringkas & preferensi lokal untuk $nickname."
                )
            )
        } else {
            steps.add(
                ThinkingStep(
                    id = "step-2",
                    kind = "context",
                    title = "Mengorganisasi poin penting & referensi lokal",
                    detail = "Menentukan langkah kerja yang relevan tanpa klaim model eksternal."
                )
            )
        }

        when (toolMode) {
            "image" -> steps.add(
                ThinkingStep(
                    id = "step-3",
                    kind = "tool",
                    title = "Merancang konsep visual & komposisi warna",
                    detail = "Menyesuaikan palet tema Material You & tata letak fokus visual."
                )
            )
            "canvas" -> steps.add(
                ThinkingStep(
                    id = "step-3",
                    kind = "tool",
                    title = "Menyiapkan struktur Canvas & kode awal",
                    detail = "Membentuk draf artifact yang bisa langsung dilanjutkan ke NawakStudio."
                )
            )
            "research" -> steps.add(
                ThinkingStep(
                    id = "step-3",
                    kind = "tool",
                    title = "Menyusun laporan Deep Research terstruktur",
                    detail = "Memecah topik menjadi ringkasan eksekutif, temuan inti, dan rekomendasi."
                )
            )
            "learning" -> steps.add(
                ThinkingStep(
                    id = "step-3",
                    kind = "tool",
                    title = "Menyusun panduan pembelajaran bertahap",
                    detail = "Membagi materi menjadi konsep dasar, contoh konkret, dan latihan singkat."
                )
            )
            else -> steps.add(
                ThinkingStep(
                    id = "step-3",
                    kind = "compose",
                    title = "Merapikan draf jawaban & tindak lanjut",
                    detail = "Memformat hasil ke poin terstruktur agar mudah dibaca, disalin, atau dibacakan."
                )
            )
        }
        return steps
    }

    fun generateLocalResponse(
        prompt: String,
        attachments: List<AttachmentItem> = emptyList(),
        toolMode: String? = null,
        personalIntelligence: Boolean = true,
        nickname: String = "Sahabat Nawak"
    ): GeneratedChatPayload {
        val clean = prompt.trim()
        val lower = clean.lowercase()
        val routing = routeIntent(clean, attachments = attachments)
        val thinkingSteps = buildThinkingSteps(clean, attachments, toolMode, personalIntelligence, nickname)
        val stamp = System.currentTimeMillis()

        val wantsInspection = Regex("\\b(check|cek|periksa|lihat|analisis|analisa|review|audit|baca)\\b", RegexOption.IGNORE_CASE).containsMatchIn(lower)
        val wordCount = clean.split(Regex("\\s+")).filter { it.isNotBlank() }.size
        if (wantsInspection && attachments.isEmpty() && wordCount <= 5) {
            return GeneratedChatPayload(
                thinkingSteps = thinkingSteps,
                thinkingSummary = "Belum ada dokumen atau gambar terlampir",
                content = "Sepertinya file, gambar, tautan, atau teksnya belum terlampir di pesan kamu.\n\nSilakan ketuk tombol + di kiri bawah untuk melampirkan foto, dokumen, atau tempelkan apa yang ingin dicek, nanti langsung saya periksa."
            )
        }

        val attachmentNote = if (attachments.isNotEmpty()) {
            "\n\nLampiran yang terbaca (lokal): ${attachments.joinToString(", ") { "`${it.name}` (${it.sizeLabel})" }}."
        } else {
            ""
        }

        val summary = "Menampilkan proses berpikir · ${thinkingSteps.size} langkah"
        val hasPdf = attachments.any { it.type == "pdf" } || lower.contains("pdf") || lower.contains("ringkas")
        val hasCode = attachments.any { it.type == "code" } ||
            lower.contains("kode") || lower.contains("kotlin") || lower.contains("compose") || lower.contains("bug")
        val isPoster = toolMode == "image" || lower.contains("poster") || lower.contains("gambar") || lower.contains("visual")

        return when {
            toolMode == "research" -> {
                val content = "**Laporan Deep Research — $clean**$attachmentNote\n\n1. **Ringkasan Eksekutif**\nFokus utama diarahkan pada konsistensi arsitektur, ketahanan state lokal, dan kejelasan pengalaman pengguna lintas layar.\n\n2. **Temuan Utama**\n• Pemisahan aturan routing dan state lokal menjaga respons tetap deterministik & mudah diuji.\n• Dukungan tema Material You (Android 17) memastikan kontras dan identitas visual seragam.\n\n3. **Rekomendasi Aksi**\nVerifikasi alur utama melalui draf artifact terlampir sebelum masuk ke tahap produksi."
                GeneratedChatPayload(
                    content = content,
                    thinkingSteps = thinkingSteps,
                    thinkingSummary = summary,
                    artifact = ArtifactSummary("art-$stamp", "Deep-Research-Report.md", "document", "Laporan riset terstruktur + rekomendasi implementasi.", content)
                )
            }
            toolMode == "learning" -> {
                val content = "**Pembelajaran Terpandu — $clean**$attachmentNote\n\n• **Langkah 1 · Konsep Dasar**: Pahami tujuan inti dan batasan masalah sebelum menulis solusi.\n• **Langkah 2 · Contoh Praktis**: Pecah pekerjaan menjadi unit kecil yang mudah diverifikasi satu per satu.\n• **Langkah 3 · Latihan Cek Mandiri**: Coba terapkan pada satu studi kasus kecil terlebih dulu. Mau lanjut ke bagian mana?"
                GeneratedChatPayload(
                    content = content,
                    thinkingSteps = thinkingSteps,
                    thinkingSummary = summary
                )
            }
            toolMode == "canvas" || routing.destination == "STUDIO" || hasCode -> {
                val safeTopic = clean.replace("\"", "'").take(40)
                val content = "Workspace **Canvas / NawakStudio** siap disusun untuk permintaan ini.$attachmentNote\n\nSaya menyiapkan kerangka struktur awalnya di bawah—Anda dapat langsung membukanya sebagai proyek interaktif lewat opsi **Lanjutkan di NawakStudio**."
                GeneratedChatPayload(
                    content = content,
                    thinkingSteps = thinkingSteps,
                    thinkingSummary = summary,
                    codeBlock = CodeBlock(
                        language = "kotlin",
                        code = "// Kerangka Canvas NawakAi\ndata class NawakCanvasSpec(\n  val topic: String = \"$safeTopic\",\n  val surface: String = \"NawakStudio\"\n)"
                    ),
                    artifact = ArtifactSummary("art-$stamp", "Canvas-Draft-Spec.md", "code", "Kerangka kerja Canvas siap lanjut ke Studio.", content)
                )
            }
            isPoster -> {
                val content = "Konsep visual telah dirancang sesuai palet **Material You** aktif:$attachmentNote\n\n• **Komposisi**: Headline kontras tinggi di sepertiga atas, objek fokus simetris di tengah, dan CTA ringkas di bagian bawah.\n• **Nuansa Warna**: Latar bersih dengan aksen dinamis mengikuti tema aktif perangkat."
                GeneratedChatPayload(
                    content = content,
                    thinkingSteps = thinkingSteps,
                    thinkingSummary = summary,
                    imagePreviewLabel = "Pratinjau Konsep Visual Lokal (Material 3 Expressive Layout)"
                )
            }
            lower.contains("caption") || lower.contains("instagram") -> {
                val content = "Berikut 3 variasi caption siap pakai untuk permintaan Anda:$attachmentNote\n\n1. **Ringkas & Hangat**\n\"Mulai hari dengan langkah kecil yang konsisten. Cerita baru selalu berawal dari kebiasaan sederhana.\"\n\n2. **Informatif**\n\"Dirancang untuk alur kerja yang lebih tenang—satu tempat untuk ide, catatan, dan eksekusi.\"\n\n3. **Ajakan Interaksi**\n\"Bagian mana yang paling sering Anda kerjakan lebih dulu pagi ini? Tulis di kolom komentar.\""
                GeneratedChatPayload(
                    content = content,
                    thinkingSteps = thinkingSteps,
                    thinkingSummary = summary,
                    artifact = ArtifactSummary("art-$stamp", "Draf-Caption-Sosmed.md", "document", "3 variasi copywriting + saran call-to-action.", content)
                )
            }
            hasPdf || attachments.isNotEmpty() -> {
                val content = "Ringkasan terstruktur siap ditinjau:$attachmentNote\n\n• **Inti Bahasan**: Penyelarasan konteks percakapan, lampiran pengguna, dan rencana tindak lanjut.\n• **Keputusan Utama**: Sorot prioritas terpenting yang langsung dapat dieksekusi.\n• **Tindak Lanjut**: Buka kartu artifact di bawah atau simpan ke Library lokal."
                GeneratedChatPayload(
                    content = content,
                    thinkingSteps = thinkingSteps,
                    thinkingSummary = summary,
                    artifact = ArtifactSummary("art-$stamp", "Ringkasan-Dokumen.md", "document", "Poin keputusan utama & daftar tindak lanjut.", content)
                )
            }
            else -> {
                val content = "Berikut rangkuman terstruktur untuk: **$clean**$attachmentNote\n\n• **Inti Permintaan**: Menyusun langkah konkret yang ringkas, terarah, dan langsung siap dipakai.\n• **Langkah Eksekusi**: Gunakan hasil di bawah untuk langsung diterapkan, atau ketuk **Salin** / **Bacakan** sesuai kebutuhan.\n• **Tindak Lanjut**: Bila butuh pengembangan multi-file atau prototipe UI, lanjutkan percakapan ini ke **NawakStudio**."
                GeneratedChatPayload(
                    content = content,
                    thinkingSteps = thinkingSteps,
                    thinkingSummary = summary
                )
            }
        }
    }

    fun scaffoldFilesForType(type: String, name: String, goal: String): Pair<List<StudioFile>, List<String>> {
        val safeName = name.ifBlank { "NawakApp" }.replace(Regex("[^a-zA-Z0-9]"), "")
        return when (type) {
            "android" -> listOf(
                StudioFile("app/src/main/java/com/nawak/app/MainActivity.kt", "kotlin", "// $name — Android 17 Compose Starter\nclass MainActivity : ComponentActivity() {\n  // Goal: $goal\n}"),
                StudioFile("app/src/main/java/com/nawak/app/ui/HomeScreen.kt", "kotlin", "@Composable\nfun HomeScreen() {\n  Text(\"$name\")\n}"),
                StudioFile("README.md", "markdown", "# $name\n\n$goal")
            ) to listOf(
                "Siapkan theme Material You & Compose",
                "Bangun layar utama & alur navigasi",
                "Validasi interaksi state lokal"
            )
            "web" -> listOf(
                StudioFile("src/App.tsx", "tsx", "export default function App() {\n  return <main><h1>$name</h1><p>$goal</p></main>;\n}"),
                StudioFile("src/styles/theme.css", "css", ":root {\n  --brand-accent: #1786b4;\n}")
            ) to listOf(
                "Susun layout responsif mobile-first",
                "Pasang komponen interaktif & data demo",
                "Uji simulasi bundle web"
            )
            "game" -> listOf(
                StudioFile("src/game/loop.ts", "ts", "export function updateFrame(dt: number) {\n  // $name 2D Loop — $goal\n}"),
                StudioFile("src/game/levels.json", "json", "{\n  \"level1\": { \"obstacles\": 4, \"collectibles\": 12 }\n}")
            ) to listOf(
                "Buat canvas game loop 60fps & kontrol sentuh",
                "Tambahkan skor, level, dan status selesai",
                "Verifikasi pratinjau game lokal"
            )
            "import" -> listOf(
                StudioFile("IMPORT_AUDIT.md", "markdown", "# Audit Project: $name\n\nTujuan: $goal\nStatus: Diimpor lokal."),
                StudioFile("src/index.ts", "ts", "// Entry point project impor: $safeName")
            ) to listOf(
                "Inspeksi struktur berkas & dependensi",
                "Petakan bug atau peningkatan prioritas",
                "Siapkan checklist eksekusi bertahap"
            )
            else -> listOf(
                StudioFile("src/main.ts", "ts", "// $name ($safeName)\nconsole.log('Workspace ready');"),
                StudioFile("README.md", "markdown", "# $name\n\n$goal")
            ) to listOf(
                "Inisialisasi berkas utama & utilitas",
                "Susun tes lokal & validasi tipe",
                "Review struktur kode"
            )
        }
    }
}
