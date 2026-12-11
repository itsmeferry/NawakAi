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

    fun generateLocalResponse(prompt: String, attachments: List<AttachmentItem> = emptyList()): GeneratedChatPayload {
        val lower = prompt.lowercase()
        val hasPdf = attachments.any { it.type == "pdf" } || lower.contains("pdf") || lower.contains("ringkas")
        val hasCode = attachments.any { it.type == "code" } ||
            lower.contains("kode") || lower.contains("kotlin") || lower.contains("compose") || lower.contains("bug")
        val isPoster = lower.contains("poster") || lower.contains("gambar") || lower.contains("visual")
        val stamp = System.currentTimeMillis()

        return when {
            hasPdf -> GeneratedChatPayload(
                content = "Berikut ringkasan terstruktur untuk \"$prompt\" (Preview mode lokal):\n\n1. Inti Keputusan: Menjaga fokus alur utama pengguna tetap sederhana dan konsisten lintas layar.\n2. Risiko Utama: Ketergantungan izin atau jaringan harus memiliki fallback lokal yang aman.\n3. Langkah Lanjut: Anda dapat menyimpan ringkasan ini ke Library atau mengubahnya menjadi tugas di NawakStudio.",
                artifact = ArtifactSummary(
                    id = "art-$stamp",
                    title = "Ringkasan Dokumen.md",
                    kind = "document",
                    summary = "3 poin keputusan utama + rekomendasi langkah berikutnya.",
                    previewContent = "# Ringkasan Dokumen\n\nPrompt: $prompt\n\n- Inti keputusan dipetakan\n- Risiko & mitigasi dicatat\n- Siap diekspor ke JSON/Markdown"
                )
            )
            hasCode -> GeneratedChatPayload(
                content = "Saya sudah menganalisis konteks teknis untuk \"$prompt\".\n\nRekomendasi cepat:\n- Pisahkan state UI dan logika routing agar mudah diuji.\n- Gunakan token semantik tema aktif sehingga komponen langsung beradaptasi di mode terang & gelap.\n- Jika perlu mengedit beberapa file sekaligus, pilih menu Lanjutkan di NawakStudio.",
                codeBlock = CodeBlock(
                    language = "kotlin",
                    code = "@Composable\nfun NawakQuickActionCard(title: String, onRun: () -> Unit) {\n    ElevatedCard(onClick = onRun) {\n        Text(text = title, modifier = Modifier.padding(16.dp))\n    }\n}"
                ),
                artifact = ArtifactSummary(
                    id = "art-$stamp",
                    title = "Snippet Komponen.kt",
                    kind = "code",
                    summary = "Contoh komponen Material 3 Expressive yang siap dilanjutkan di NawakStudio.",
                    previewContent = "NawakQuickActionCard.kt\n- Material 3 Expressive\n- Theme-aware surface"
                )
            )
            isPoster -> GeneratedChatPayload(
                content = "Konsep visual untuk \"$prompt\":\n\n• Komposisi: Fokus tipografi besar di 1/3 atas dengan ruang napas luas.\n• Warna: Memanfaatkan warna primer & container dari tema pilihan Anda.\n• CTA: Pill button tunggal di bagian bawah agar seimbang dengan hierarki visual.",
                artifact = ArtifactSummary(
                    id = "art-$stamp",
                    title = "Arahan Konsep Poster.txt",
                    kind = "image",
                    summary = "Panduan tata letak, tipografi, dan palet warna sesuai tema aktif.",
                    previewContent = "Visual Direction\nPrompt: $prompt\nLayout: Expressive Editorial Card"
                )
            )
            else -> GeneratedChatPayload(
                content = "Berikut respons untuk \"$prompt\":\n\n• Langkah 1: Mulai dengan struktur inti yang ringkas dan jelas untuk audiens Anda.\n• Langkah 2: Pastikan tiap bagian punya satu pesan utama agar mudah dipindai di layar ponsel.\n• Langkah 3: Anda bisa menyalin hasil ini, mendengarkannya lewat fitur Bacakan, meminta regenerasi, atau melanjutkan ke NawakStudio jika butuh workspace multi-file."
            )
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
