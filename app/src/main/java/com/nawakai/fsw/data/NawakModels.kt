package com.nawakai.fsw.data

enum class NawakRoute(val id: String) {
    HOME("home"),
    VOICE("voice"),
    NGOBROL("ngobrol"),
    STUDIO("studio"),
    TASKS("tasks"),
    SKILLS("skills"),
    LIBRARY("library"),
    HISTORY("history"),
    SETTINGS("settings"),
    SETTINGS_DETAIL("settings_detail"),
    PROFILE("profile"),
    ABOUT("about")
}

enum class SettingsSection(val id: String, val titleId: String, val titleEn: String) {
    PERSONALIZATION("personalization", "Personalization", "Personalization"),
    ACCOUNT("account", "Account & Profile", "Account & Profile"),
    LANGUAGE("language", "Language", "Language"),
    VOICE("voice", "Voice Preferences", "Voice Preferences"),
    PRIVACY("privacy", "Privacy & Permissions", "Privacy & Permissions"),
    DATA("data", "Data Controls", "Data Controls"),
    NOTIFICATIONS("notifications", "Notifications", "Notifications"),
    ABOUT("about", "About & Release Info", "About & Release Info")
}

data class AttachmentItem(
    val id: String,
    val name: String,
    val type: String, // "pdf" | "image" | "code" | "text"
    val sizeLabel: String,
    val previewSummary: String,
    val localUri: String? = null
)

data class ThinkingStep(
    val id: String,
    val title: String,
    val detail: String,
    val kind: String = "intent" // "intent" | "context" | "tool" | "compose"
)

data class AppUpdateInfo(
    val latestVersion: String,
    val tagName: String,
    val releaseName: String,
    val releaseUrl: String,
    val apkDownloadUrl: String?,
    val apkSizeBytes: Long,
    val notes: String,
    val publishedAt: String,
    val isNewer: Boolean
)

data class ArtifactSummary(
    val id: String,
    val title: String,
    val kind: String, // "document" | "code" | "image" | "brief"
    val summary: String,
    val previewContent: String
)

data class CodeBlock(
    val language: String,
    val code: String
)

data class ChatMessage(
    val id: String,
    val role: String, // "user" | "assistant"
    val content: String,
    val createdAt: String,
    val attachments: List<AttachmentItem> = emptyList(),
    val thinkingSteps: List<ThinkingStep> = emptyList(),
    val thinkingSummary: String? = null,
    val toolMode: String? = null,
    val imagePreviewLabel: String? = null,
    val artifact: ArtifactSummary? = null,
    val codeBlock: CodeBlock? = null,
    val status: String = "done", // "sending" | "done" | "error"
    val feedback: String? = null, // "like" | "dislike" | null
    val isPreview: Boolean = false
)

data class Conversation(
    val id: String,
    val title: String,
    val updatedAt: String,
    val previewText: String,
    val originSurface: String, // "Voice" | "Ngobrol" | "Studio"
    val pinned: Boolean = false,
    val linkedTaskId: String? = null,
    val messages: List<ChatMessage> = emptyList()
)

data class StudioFile(
    val path: String,
    val language: String,
    val content: String
)

data class StudioProject(
    val id: String,
    val name: String,
    val type: String, // "android" | "web" | "game" | "code" | "import"
    val goal: String,
    val template: String,
    val status: String, // "Draft" | "In progress" | "Needs review" | "Build ready"
    val updatedAt: String,
    val linkedTaskId: String? = null,
    val buildState: String = "idle", // "idle" | "running" | "ready"
    val planSteps: List<String> = emptyList(),
    val files: List<StudioFile> = emptyList(),
    val logs: List<String> = emptyList()
)

data class PlanStep(
    val label: String,
    val done: Boolean
)

data class AgentEvent(
    val id: String,
    val agent: String,
    val action: String,
    val timestamp: String,
    val state: String // "done" | "active" | "waiting" | "error"
)

data class SharedTask(
    val id: String,
    val title: String,
    val prompt: String,
    val originSurface: String, // "Voice" | "Ngobrol" | "Studio"
    val destination: String, // "NGOBROL" | "STUDIO"
    val status: String, // "Planning" | "Waiting for approval" | "Executing" | "Completed" | "Error" | "Cancelled"
    val createdAt: String,
    val requiresApproval: Boolean = false,
    val approvalReason: String? = null,
    val conversationId: String? = null,
    val projectId: String? = null,
    val artifactId: String? = null,
    val planSteps: List<PlanStep> = emptyList(),
    val agentTimeline: List<AgentEvent> = emptyList()
)

data class SkillItem(
    val id: String,
    val name: String,
    val shortDescription: String,
    val fullDescription: String,
    val category: String,
    val availability: String, // "Built-in" | "Preview" | "Coming soon"
    val targetSurface: String, // "ngobrol" | "studio" | "voice"
    val samplePrompt: String,
    val iconKey: String
)

data class LibraryItem(
    val id: String,
    val title: String,
    val kind: String, // "document" | "code" | "image" | "brief"
    val sourceSurface: String, // "Ngobrol" | "Studio" | "Voice"
    val createdAt: String,
    val sizeLabel: String,
    val content: String
)

object NawakDemoSeed {
    val sampleAttachments = listOf(
        AttachmentItem(
            id = "att-pdf-brief",
            name = "Q4-Product-Brief.pdf",
            type = "pdf",
            sizeLabel = "1.4 MB",
            previewSummary = "Ringkasan 8 halaman roadmap peluncuran fitur mobile dan target metrik pengguna."
        ),
        AttachmentItem(
            id = "att-img-wireframe",
            name = "Home-Layout-Sketch.png",
            type = "image",
            sizeLabel = "640 KB",
            previewSummary = "Sketsa UI layar beranda dengan composer mengambang dan navigasi bersih."
        ),
        AttachmentItem(
            id = "att-code-screen",
            name = "DashboardScreen.kt",
            type = "code",
            sizeLabel = "18 KB",
            previewSummary = "Komponen Jetpack Compose Material 3 dengan state hoisting dan tab navigasi."
        )
    )

    val initialConversations = listOf(
        Conversation(
            id = "conv-caption-ig",
            title = "Caption peluncuran kopi lokal",
            updatedAt = "Baru saja",
            previewText = "Buatkan 3 variasi caption Instagram yang hangat untuk kedai kopi spesialti...",
            originSurface = "Ngobrol",
            pinned = true,
            linkedTaskId = "task-voice-caption",
            messages = listOf(
                ChatMessage(
                    id = "m-1",
                    role = "user",
                    content = "Tolong buat caption Instagram untuk peluncuran menu kopi susu gula aren terbaru.",
                    createdAt = "09:12"
                ),
                ChatMessage(
                    id = "m-2",
                    role = "assistant",
                    content = "Berikut tiga opsi caption yang bisa langsung dipakai sesuai karakter audiens Anda:\n\n1. Hangat & Santai\n\"Pagi yang pelan butuh teman yang pas. Kenalan sama Aren Klasik—perpaduan espresso roast medium dan gula aren organik yang lembut di setiap tegukan.\"\n\n2. Singkat & Modern\n\"Seduhan baru, rasa yang akrab. Aren Klasik sudah tersedia di bar mulai hari ini.\"\n\n3. Storytelling\n\"Dari petani aren lokal langsung ke cangkir pagi Anda. Kami meracik keseimbangan manis alami tanpa menutup karakter biji kopi pilihan.\"",
                    createdAt = "09:12",
                    isPreview = true,
                    artifact = ArtifactSummary(
                        id = "art-caption-doc",
                        title = "Draf Caption Peluncuran.md",
                        kind = "document",
                        summary = "3 variasi copywriting Instagram + saran hashtag lokal.",
                        previewContent = "# Draf Caption Peluncuran\n\n## Opsi 1 (Hangat)\nPagi yang pelan butuh teman yang pas...\n\n## Saran Tagar\n#KopiLokal #ArenKlasik #SeduhPagi"
                    )
                )
            )
        ),
        Conversation(
            id = "conv-pdf-summary",
            title = "Ringkasan PDF Riset UX",
            updatedAt = "Kemarin",
            previewText = "Tiga temuan utama dari dokumen pengujian navigasi mobile...",
            originSurface = "Ngobrol",
            pinned = false,
            messages = listOf(
                ChatMessage(
                    id = "m-3",
                    role = "user",
                    content = "Ringkas PDF ini menjadi poin keputusan utama untuk tim produk.",
                    createdAt = "16:40",
                    attachments = listOf(sampleAttachments[0])
                ),
                ChatMessage(
                    id = "m-4",
                    role = "assistant",
                    content = "Berdasarkan lampiran demo `Q4-Product-Brief.pdf`, berikut ringkasan eksekutifnya:\n\n- Fokus utama Q4 adalah menyatukan alur percakapan dan workspace project dalam satu konteks tugas.\n- Pengguna mobile lebih cepat menyelesaikan tugas saat tombol utama berada di zona jangkauan ibu jari (bawah 40% layar).\n- Konfirmasi eksplisit sebelum aksi berdampak tinggi meningkatkan kepercayaan pengguna hingga fase uji coba.",
                    createdAt = "16:40",
                    isPreview = true,
                    codeBlock = CodeBlock(
                        language = "json",
                        code = "{\n  \"topPriority\": \"Unified Task Context\",\n  \"targetPlatforms\": [\"Android Native\", \"Responsive Web Preview\"],\n  \"safetyGate\": \"Explicit user confirmation\"\n}"
                    )
                )
            )
        ),
        Conversation(
            id = "conv-android17-ui",
            title = "Konsep UI Android 17 Material You",
            updatedAt = "2 hari lalu",
            previewText = "Susun token warna dinamis Material 3 Expressive untuk Android 17...",
            originSurface = "Ngobrol",
            pinned = false,
            messages = listOf(
                ChatMessage(
                    id = "m-5",
                    role = "user",
                    content = "Buatkan konsep adaptasi tema Material You untuk Android 17 SDK 37.",
                    createdAt = "11:20"
                ),
                ChatMessage(
                    id = "m-6",
                    role = "assistant",
                    content = "Tema Material You pada Android 17 (API 37) memadukan warna primer dinamis dari wallpaper pengguna dengan MaterialExpressiveTheme agar tombol, bubble chat, dan permukaan kartu terasa hidup namun tetap nyaman dibaca.",
                    createdAt = "11:20",
                    isPreview = true
                )
            )
        ),
        Conversation(
            id = "conv-focus-daily",
            title = "Tips fokus 90 menit harian",
            updatedAt = "3 hari lalu",
            previewText = "Susun jadwal kerja mendalam 90 menit dengan jeda pemulihan terukur...",
            originSurface = "Voice",
            pinned = false,
            messages = listOf(
                ChatMessage(
                    id = "m-7",
                    role = "user",
                    content = "Berikan pola jadwal fokus 90 menit untuk kerja mendalam pagi hari.",
                    createdAt = "08:05"
                ),
                ChatMessage(
                    id = "m-8",
                    role = "assistant",
                    content = "Berikut pola 90 menit fokus penuh yang ramah energi:\n\n1. Menit 0–10: Tentukan satu target keluaran spesifik dan senyapkan notifikasi.\n2. Menit 10–80: Eksekusi tanpa berpindah konteks.\n3. Menit 80–90: Catat langkah berikutnya lalu ambil jeda 15 menit menjauh dari layar.",
                    createdAt = "08:05",
                    isPreview = true
                )
            )
        )
    )

    val initialProjects = listOf(
        StudioProject(
            id = "proj-nawak-tracker",
            name = "NawakHabit Android",
            type = "android",
            goal = "Aplikasi Android Kotlin + Jetpack Compose dengan layar login, dashboard kebiasaan harian, dan pengingat lokal.",
            template = "Material 3 Expressive Starter",
            status = "In progress",
            updatedAt = "10 menit lalu",
            linkedTaskId = "task-studio-android",
            buildState = "idle",
            planSteps = listOf(
                "Siapkan theme & design tokens Material 3 Expressive",
                "Bangun layar Login & validasi form lokal",
                "Buat Dashboard kebiasaan dengan kartu progres harian",
                "Verifikasi state preview & struktur navigasi"
            ),
            files = listOf(
                StudioFile(
                    path = "app/src/main/java/com/nawak/habit/MainActivity.kt",
                    language = "kotlin",
                    content = "package com.nawak.habit\n\nimport android.os.Bundle\nimport androidx.activity.ComponentActivity\nimport androidx.activity.compose.setContent\nimport androidx.compose.material3.Surface\n\nclass MainActivity : ComponentActivity() {\n  override fun onCreate(savedInstanceState: Bundle?) {\n    super.onCreate(savedInstanceState)\n    setContent {\n      NawakHabitTheme {\n        Surface {\n          HabitAppNavHost()\n        }\n      }\n    }\n  }\n}"
                ),
                StudioFile(
                    path = "app/src/main/java/com/nawak/habit/ui/DashboardScreen.kt",
                    language = "kotlin",
                    content = "@Composable\nfun DashboardScreen(onOpenDetail: (String) -> Unit) {\n  Column(modifier = Modifier.fillMaxSize().padding(20.dp)) {\n    Text(\"Selamat pagi\", style = MaterialTheme.typography.headlineMedium)\n    Spacer(Modifier.height(16.dp))\n    HabitSummaryCard(completed = 3, total = 5)\n  }\n}"
                ),
                StudioFile(
                    path = "README.md",
                    language = "markdown",
                    content = "# NawakHabit Android (Demo Workspace)\n\nFile ini adalah contoh lokal di NawakStudio Phase 1.\nBuild APK belum terhubung ke Android build farm."
                )
            ),
            logs = listOf(
                "[Studio Preview] Project template Material 3 Expressive dimuat.",
                "[Planner] 4 langkah rencana kerja siap ditinjau."
            )
        ),
        StudioProject(
            id = "proj-toko-kopi",
            name = "Katalog Kopi Nusantara",
            type = "web",
            goal = "Website etalase & pemesanan sederhana untuk roastery lokal dengan keranjang belanja.",
            template = "Modern Storefront Web",
            status = "Build ready",
            updatedAt = "2 jam lalu",
            buildState = "ready",
            planSteps = listOf(
                "Susun halaman hero & daftar varian biji kopi",
                "Tambahkan filter tingkat sangrai & keranjang lokal",
                "Uji responsivitas mobile dan desktop"
            ),
            files = listOf(
                StudioFile(
                    path = "src/App.tsx",
                    language = "tsx",
                    content = "export function CoffeeStorePreview() {\n  return (\n    <main className=\"p-6 max-w-4xl mx-auto\">\n      <h1 className=\"text-3xl font-bold\">Roastery Nusantara</h1>\n      <p className=\"text-slate-600 mt-2\">Single origin pilihan minggu ini.</p>\n    </main>\n  );\n}"
                ),
                StudioFile(
                    path = "src/data/beans.json",
                    language = "json",
                    content = "[\n  { \"name\": \"Gayo Wine Process\", \"roast\": \"Medium\", \"price\": 95000 },\n  { \"name\": \"Toraja Sapan\", \"roast\": \"Medium-Dark\", \"price\": 88000 }\n]"
                )
            ),
            logs = listOf(
                "[Studio Preview] Struktur storefront web dibuat.",
                "[Demo Build] Simulasi bundle web selesai (Preview lokal)."
            )
        )
    )

    val initialTasks = listOf(
        SharedTask(
            id = "task-voice-caption",
            title = "Caption peluncuran kopi lokal",
            prompt = "Buatkan caption Instagram untuk menu kopi susu gula aren terbaru",
            originSurface = "Voice",
            destination = "NGOBROL",
            status = "Completed",
            createdAt = "Hari ini, 09:12",
            requiresApproval = false,
            conversationId = "conv-caption-ig",
            artifactId = "lib-caption-doc",
            planSteps = listOf(
                PlanStep("Transkripsi perintah suara", true),
                PlanStep("Klasifikasi intent ke NawakNgobrol", true),
                PlanStep("Susun 3 variasi caption & tagar", true)
            ),
            agentTimeline = listOf(
                AgentEvent("ag-1", "Voice Interface Agent", "Menerima input suara dan menghasilkan transkrip bersih.", "09:11", "done"),
                AgentEvent("ag-2", "Intent Analyst", "Mengklasifikasikan ke NawakNgobrol (kebutuhan copywriting cepat).", "09:11", "done"),
                AgentEvent("ag-3", "Ngobrol Specialist", "Menyusun 3 opsi caption dan menyimpan artifact draf lokal.", "09:12", "done")
            )
        ),
        SharedTask(
            id = "task-studio-android",
            title = "Aplikasi Android NawakHabit (Login & Dashboard)",
            prompt = "Buat aplikasi Android dengan login dan dashboard kebiasaan harian",
            originSurface = "Studio",
            destination = "STUDIO",
            status = "Waiting for approval",
            createdAt = "Hari ini, 08:45",
            requiresApproval = true,
            approvalReason = "Menunggu persetujuan rencana arsitektur 4 tahap sebelum simulasi build.",
            projectId = "proj-nawak-tracker",
            planSteps = listOf(
                PlanStep("Pemetaan arsitektur Compose & Material 3", true),
                PlanStep("Pembuatan file MainActivity.kt & DashboardScreen.kt", true),
                PlanStep("Persetujuan rencana & simulasi build demo", false)
            ),
            agentTimeline = listOf(
                AgentEvent("ag-4", "Orchestrator", "Membuka konteks tugas bersama untuk NawakStudio.", "08:45", "done"),
                AgentEvent("ag-5", "Planner", "Menyusun 4 langkah kerja dan struktur folder Kotlin.", "08:46", "done"),
                AgentEvent("ag-6", "Studio Engineer", "Menunggu konfirmasi pengguna untuk melanjutkan simulasi build.", "08:47", "waiting")
            )
        )
    )

    val initialLibrary = listOf(
        LibraryItem(
            id = "lib-caption-doc",
            title = "Draf Caption Peluncuran.md",
            kind = "document",
            sourceSurface = "Voice",
            createdAt = "Hari ini, 09:12",
            sizeLabel = "2.1 KB",
            content = "# Draf Caption Peluncuran\n\n1. Hangat & Santai:\n\"Pagi yang pelan butuh teman yang pas. Kenalan sama Aren Klasik...\"\n\n2. Singkat & Modern:\n\"Seduhan baru, rasa yang akrab.\""
        ),
        LibraryItem(
            id = "lib-habit-brief",
            title = "Brief Arsitektur NawakHabit.json",
            kind = "brief",
            sourceSurface = "Studio",
            createdAt = "Hari ini, 08:45",
            sizeLabel = "4.8 KB",
            content = "{\n  \"project\": \"NawakHabit Android\",\n  \"ui\": \"Jetpack Compose Material 3 Expressive\",\n  \"screens\": [\"Login\", \"Dashboard\", \"HabitDetail\"]\n}"
        ),
        LibraryItem(
            id = "lib-poster-concept",
            title = "Konsep Poster Komunitas.txt",
            kind = "image",
            sourceSurface = "Ngobrol",
            createdAt = "Kemarin",
            sizeLabel = "1.3 KB",
            content = "Arahan Visual:\n- Latar: Sky Cloud Mist (#E1F2FA)\n- Aksen: Sky Cerulean (#0F5E83) & Twilight Periwinkle (#87A7D0)\n- Tipografi: Plus Jakarta Sans Bold untuk headline"
        )
    )

    val skillsCatalog = listOf(
        SkillItem("skill-copywriter", "Social & Brand Copywriter", "Susun caption, pengumuman produk, dan variasi nada komunikasi.", "Membantu menulis caption media sosial, copy landing page, serta variasi gaya bahasa yang ringkas dan alami.", "Writing & Communication", "Built-in", "ngobrol", "Buatkan 3 variasi caption Instagram yang hangat untuk peluncuran produk baru.", "pen"),
        SkillItem("skill-doc-writer", "Structured Document Drafter", "Ubah catatan mentah menjadi proposal, memo, atau dokumen rapi.", "Mengubah poin-poin acak menjadi struktur dokumen yang siap dibaca atau diekspor sebagai draf lokal.", "Documents & PDF", "Built-in", "ngobrol", "Susun catatan rapat berikut menjadi memo keputusan 1 halaman.", "doc"),
        SkillItem("skill-pdf-summary", "PDF & File Summarizer", "Ekstrak inti keputusan, risiko, dan tindak lanjut dari lampiran.", "Meringkas dokumen panjang menjadi daftar keputusan dan pertanyaan lanjutan di NawakNgobrol.", "Documents & PDF", "Preview", "ngobrol", "Ringkas PDF ini menjadi 5 poin tindakan untuk tim minggu ini.", "search"),
        SkillItem("skill-research", "Topic & Market Explorer", "Peta konsep cepat, perbandingan opsi, dan daftar pertanyaan riset.", "Membantu memahami topik baru secara terstruktur dengan ringkasan pro/kontra (mode lokal).", "Research & Learning", "Preview", "ngobrol", "Bandingkan arsitektur aplikasi offline-first vs cloud-first untuk produktivitas.", "compass"),
        SkillItem("skill-image-concept", "Poster & Visual Concept", "Rancang arahan visual, palet warna, dan tata letak poster.", "Menyusun konsep poster, hierarki tipografi, dan komposisi warna sebelum aset dibuat.", "Image & Creativity", "Preview", "ngobrol", "Buat konsep poster acara komunitas teknologi dengan nuansa minimalis modern.", "image"),
        SkillItem("skill-task-planner", "Daily Focus & Task Breakdown", "Pecah target besar menjadi langkah harian yang realistis.", "Menyusun rencana kerja bertahap lengkap dengan prioritas dan estimasi durasi.", "Productivity", "Built-in", "ngobrol", "Pecah rencana peluncuran MVP 2 minggu menjadi checklist harian.", "check"),
        SkillItem("skill-android-scaffold", "Android Compose Scaffolder", "Siapkan struktur layar Kotlin & Jetpack Compose Material 3.", "Membuat kerangka project Android beserta file layar, state dasar, dan rencana kerja di NawakStudio.", "Coding & Development", "Preview", "studio", "Buat aplikasi Android dengan login dan dashboard kebiasaan harian.", "phone"),
        SkillItem("skill-web-builder", "Responsive Web Workspace", "Bangun struktur web app, toko online, atau portofolio multi-file.", "Menyiapkan project web interaktif di NawakStudio dengan editor file lokal dan tab pratinjau.", "Coding & Development", "Preview", "studio", "Bangun website toko online kopi lokal dengan katalog dan keranjang.", "globe"),
        SkillItem("skill-code-debug", "Multi-File Bug Investigator", "Telusuri akar masalah dan rencana perbaikan lintas file.", "Menganalisis file project di NawakStudio untuk memetakan langkah perbaikan secara bertahap.", "Coding & Development", "Coming soon", "studio", "Perbaiki bug navigasi pada project multi-file ini.", "bug"),
        SkillItem("skill-data-matrix", "Table & KPI Structurer", "Rapikan data mentah menjadi ringkasan metrik dan tabel perbandingan.", "Menyusun data operasional menjadi tabel perbandingan yang bersih tanpa klaim analitik palsu.", "Data & Analysis", "Preview", "ngobrol", "Bantu susun tabel perbandingan 3 paket langganan untuk halaman harga.", "chart"),
        SkillItem("skill-voice-command", "Voice-to-Workflow Router", "Mulai tugas lewat suara dan arahkan otomatis ke Ngobrol atau Studio.", "Antarmuka suara terpadu yang membaca intent dan meneruskan konteks tugas ke workspace tujuan.", "Voice & Accessibility", "Preview", "voice", "Halo Nawak, buatkan ringkasan PDF dan siapkan drafnya.", "mic"),
        SkillItem("skill-read-aloud", "Accessible Audio Summary", "Bacakan ringkasan hasil kerja dengan kontrol jeda dan kecepatan.", "Membantu pengguna meninjau hasil tulisan secara auditori lewat Android TextToSpeech.", "Voice & Accessibility", "Built-in", "voice", "Bacakan hasil ringkasan rapat pagi ini dengan tempo santai.", "volume")
    )

    val agentRoles = listOf(
        "Orchestrator" to "Mengkoordinasikan tujuan lintas permukaan Voice, Ngobrol, dan Studio.",
        "Voice Interface Agent" to "Memproses mikrofon, speech-to-text, dan respons audio ramah.",
        "Intent Analyst" to "Menentukan rute NGOBROL, STUDIO, atau NEEDS_CLARIFICATION.",
        "Planner" to "Menyusun rencana kerja bertahap sebelum implementasi.",
        "Ngobrol Specialist" to "Menghasilkan draf teks, ringkasan, dan artifact cepat.",
        "Studio Engineer" to "Mengelola kode multi-file, struktur project, dan simulasi build.",
        "Skill & Tool Router" to "Memilih skill relevan dari katalog terpadu.",
        "Memory & Library Curator" to "Menyimpan artifact penting ke Library & cache kebiasaan.",
        "QA & Safety Reviewer" to "Menegakkan gerbang persetujuan aksi berdampak tinggi."
    )
}
