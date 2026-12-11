package com.nawakai.fsw.ui

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Apps
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.BookmarkBorder
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Code
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.FolderOpen
import androidx.compose.material.icons.filled.GraphicEq
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Image
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Language
import androidx.compose.material.icons.filled.Layers
import androidx.compose.material.icons.filled.LightMode
import androidx.compose.material.icons.filled.Link
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.MoreHoriz
import androidx.compose.material.icons.filled.NorthEast
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Palette
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.PushPin
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.Storage
import androidx.compose.material.icons.filled.ThumbDownOffAlt
import androidx.compose.material.icons.filled.ThumbUpOffAlt
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Slider
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.rememberDrawerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.nawakai.fsw.R
import com.nawakai.fsw.data.NawakRecommendationEngine
import com.nawakai.fsw.data.NawakUserPrefs
import com.nawakai.fsw.ui.theme.LocalNawakColors
import com.nawakai.fsw.ui.theme.MaterialYouSeedPresets
import com.nawakai.fsw.ui.theme.NawakPalette
import com.nawakai.fsw.ui.theme.NawakThemeMode
import kotlinx.coroutines.launch
import kotlin.random.Random

private enum class WorkDestination { CHAT, STUDIO }

private data class ChatTurn(
    val id: String,
    val prompt: String,
    val destination: WorkDestination,
    val routingReason: String,
    val attachmentTag: String? = null,
    val artifactName: String? = null,
    val feedback: String? = null
)

private data class ConversationThread(
    val id: String,
    val title: String,
    val previewPrompt: String,
    val turns: List<ChatTurn> = emptyList()
)

private data class StudioProjectItem(
    val id: String,
    val title: String,
    val category: String,
    val summary: String,
    val status: String
)

private data class HomeHistoryEntry(
    val isProject: Boolean,
    val id: String,
    val title: String,
    val subtitle: String
)

private data class AgentTaskItem(
    val id: String,
    val title: String,
    val surface: String,
    val status: String,
    val summary: String
)

private data class LibrarySavedItem(
    val id: String,
    val title: String,
    val category: String,
    val preview: String
)

private enum class StudioInnerTab(val label: String) {
    BRIEF("Brief"),
    FILES("Files"),
    PREVIEW("Preview"),
    ACTIVITY("Activity")
}

private enum class VoiceSessionState(val title: String, val hint: String) {
    IDLE("Siap mendengarkan", "Ketuk mikrofon untuk mulai percakapan suara (simulasi)."),
    LISTENING("Mendengarkan...", "Bicara santai — orb bereaksi mengikuti simulasi suara."),
    SPEAKING("Nawak menjawab...", "Membacakan ringkasan & ide workspace untukmu."),
    PAUSED("Sesi dijeda", "Ketuk play untuk melanjutkan interaksi suara.")
}

private enum class Destination(val label: String) {
    HOME("Beranda"),
    CHAT("NawakNgobrol"),
    STUDIO("NawakStudio"),
    VOICE("NawakVoice"),
    LIBRARY("Pustaka"),
    SKILLS("Skills"),
    TASKS("Tasks & Agents"),
    HISTORY("History"),
    SETTINGS("Settings"),
    PROFILE("Profile")
}

private enum class SettingsSubPage(val title: String) {
    ROOT("Settings"),
    THEME("Personalization"),
    ACCOUNT("Account & Profile"),
    ICON("Ikon Aplikasi"),
    LANGUAGE("App Language"),
    VOICE("Voice Preferences"),
    NOTIFICATIONS("Notifications"),
    DATA("Data Controls"),
    PRIVACY("Privacy & Permissions"),
    CONNECTED("Connected Services"),
    ABOUT("About NawakAi")
}

private fun previewRoute(prompt: String): Pair<WorkDestination, String> {
    val normalized = prompt.lowercase()
    val studioKeywords = listOf(
        "buat aplikasi", "aplikasi android", "buat apk", "file apk", "website",
        "web app", "buat game", "game android", "project", "proyek", "coding",
        "debug kode", "debug aplikasi", "repository", "github", "program", "programming"
    )
    val requiresStudio = studioKeywords.any(normalized::contains)
    return if (requiresStudio) {
        WorkDestination.STUDIO to "Ringkasan arsitektur (Simulasi Lokal):\n\n- Alur utama: Menghubungkan workspace NawakStudio & Material 3 Expressive.\n- Rekomendasi UI: Gunakan adaptive scaffold dengan top header tunggal dan floating input.\n- Tindak lanjut: Buka tab Preview atau lanjutkan editing file project."
    } else {
        WorkDestination.CHAT to "Ringkasan terstruktur (Contoh Preview Lokal):\n\n- Inti Bahasan: Penyelarasan alur kerja percakapan dan workspace project dalam satu konteks.\n- Keputusan Utama: Fokus pada respons cepat, ringkas, dan dapat ditindaklanjuti.\n- Tindak Lanjut: Salin hasil atau lanjutkan diskusi langsung di NawakNgobrol."
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun NawakApp(
    prefs: NawakUserPrefs,
    onUpdatePrefs: (NawakUserPrefs) -> Unit,
    onReplayOnboarding: () -> Unit
) {
    val drawerState = rememberDrawerState(DrawerValue.Closed)
    val scope = rememberCoroutineScope()
    val extended = LocalNawakColors.current

    var destination by remember { mutableStateOf(Destination.HOME) }
    var settingsSubPage by remember { mutableStateOf(SettingsSubPage.ROOT) }
    var studioInWorkspace by remember { mutableStateOf(false) }
    var drawerSearch by remember { mutableStateOf("") }
    var drawerSearchOpen by remember { mutableStateOf(false) }
    var accountPopoverOpen by remember { mutableStateOf(false) }
    var chatMenuOpen by remember { mutableStateOf(false) }
    var draft by remember { mutableStateOf("") }
    var selectedAttachment by remember { mutableStateOf<String?>(null) }
    var showUpdateDialog by remember { mutableStateOf(false) }
    var statusBanner by remember { mutableStateOf<String?>(null) }

    var threads by remember {
        mutableStateOf(
            listOf(
                ConversationThread(
                    id = "conv-caption-ig",
                    title = "Caption peluncuran kopi lokal",
                    previewPrompt = "Buatkan 3 variasi caption Instagram yang hangat untuk kedai kopi spesialti...",
                    turns = listOf(
                        ChatTurn(
                            id = "turn-1",
                            prompt = "Buatkan 3 variasi caption Instagram yang hangat untuk kedai kopi spesialti lokal.",
                            destination = WorkDestination.CHAT,
                            routingReason = "Berikut 3 variasi caption hangat dengan gaya bercerita khas Malang & ajakan mampir sore.",
                            artifactName = "Caption-Kopi-Lokal.md"
                        )
                    )
                ),
                ConversationThread(
                    id = "conv-ringkas-pdf",
                    title = "Ringkasan PDF Riset UX",
                    previewPrompt = "Tiga temuan utama dari dokumen pengujian navigasi mobile...",
                    turns = listOf(
                        ChatTurn(
                            id = "turn-2",
                            prompt = "Ringkas poin utama dokumen PDF riset pengguna mobile.",
                            destination = WorkDestination.CHAT,
                            routingReason = "Dokumen diringkas menjadi 5 temuan utama, hambatan onboarding, dan prioritas perbaikan.",
                            artifactName = "Ringkasan-UX-Mobile.md"
                        )
                    )
                ),
                ConversationThread(
                    id = "conv-android17-ui",
                    title = "Konsep UI Android 17 Material You",
                    previewPrompt = "Susun token warna dinamis Material 3 Expressive untuk Android 17...",
                    turns = listOf(
                        ChatTurn(
                            id = "turn-3",
                            prompt = "Buatkan konsep adaptasi tema Material You untuk Android 17 SDK 37.",
                            destination = WorkDestination.STUDIO,
                            routingReason = "MaterialExpressiveTheme + dynamic seed wallpaper Android 17 siap diterapkan di seluruh layar."
                        )
                    )
                ),
                ConversationThread(
                    id = "conv-fokus-harian",
                    title = "Tips fokus 90 menit harian",
                    previewPrompt = "Jadwal kerja fokus 90 menit dengan blok istirahat terukur...",
                    turns = listOf(
                        ChatTurn(
                            id = "turn-4",
                            prompt = "Beri jadwal kerja fokus 90 menit yang realistis supaya tugas penting cepat selesai.",
                            destination = WorkDestination.CHAT,
                            routingReason = "Blok fokus 90/20 disusun mulai pukul 08:30 untuk tugas prioritas tinggi tanpa distraksi notifikasi."
                        )
                    )
                )
            )
        )
    }

    var projects by remember {
        mutableStateOf(
            listOf(
                StudioProjectItem("p1", "NawakHabit Android", "ANDROID", "In progress · ANDROID", "In progress"),
                StudioProjectItem("p2", "FinTrack Mini", "WEB", "Ready · WEB", "Ready")
            )
        )
    }
    var selectedProjectId by remember { mutableStateOf(projects.first().id) }

    var tasks by remember {
        mutableStateOf(
            listOf(
                AgentTaskItem("t1", "Sinkronisasi Material You SDK 37", "Studio", "Waiting for approval", "Menunggu persetujuan penyesuaian token wallpaper."),
                AgentTaskItem("t2", "Riset UI Navigasi ChatGPT Drawer", "Ngobrol", "Completed", "Struktur drawer & pin history telah diterapkan."),
                AgentTaskItem("t3", "Simulasi Transkrip Voice", "Voice", "Queued", "Siap memproses input suara lokal.")
            )
        )
    }

    var libraryItems by remember {
        mutableStateOf(
            listOf(
                LibrarySavedItem("lib-1", "Caption-Kopi-Lokal.md", "Dokumen", "3 variasi caption Instagram hangat untuk kampanye akhir pekan."),
                LibrarySavedItem("lib-2", "Material-You-Android17.kt", "Kode", "Token MaterialExpressiveTheme + dynamic seed Android 17."),
                LibrarySavedItem("lib-3", "Brief-NawakHabit.txt", "Rencana", "Milestone mingguan aplikasi pelacak kebiasaan Android 17.")
            )
        )
    }

    var activeThreadId by remember { mutableStateOf<String?>(null) }
    var emptyVisitKey by remember { mutableIntStateOf(0) }

    val sentMessages = remember(threads, activeThreadId) {
        threads.firstOrNull { it.id == activeThreadId }?.turns ?: emptyList()
    }

    fun startNewChat(prefillPrompt: String = "") {
        activeThreadId = null
        draft = prefillPrompt
        selectedAttachment = null
        emptyVisitKey++
        destination = Destination.CHAT
    }

    fun sendPrompt(prompt: String, clickedShortcutId: String? = null) {
        val route = previewRoute(prompt)
        val turn = ChatTurn(
            id = "turn-${System.currentTimeMillis()}",
            prompt = prompt,
            destination = route.first,
            routingReason = route.second,
            attachmentTag = selectedAttachment,
            artifactName = "Ringkasan-Preview.md"
        )
        val updatedPrefs = NawakRecommendationEngine.recordInteraction(prefs, prompt, clickedShortcutId)
        onUpdatePrefs(updatedPrefs)

        val currentId = activeThreadId
        if (currentId != null && threads.any { it.id == currentId }) {
            threads = threads.map { t ->
                if (t.id == currentId) t.copy(turns = t.turns + turn) else t
            }
        } else {
            val newId = "conv-${System.currentTimeMillis()}"
            val newTitle = prompt.take(36).let { if (prompt.length > 36) "$it…" else it }
            val created = ConversationThread(
                id = newId,
                title = newTitle,
                previewPrompt = prompt,
                turns = listOf(turn)
            )
            threads = listOf(created) + threads
            activeThreadId = newId
        }
        draft = ""
        selectedAttachment = null
    }

    fun togglePin(threadId: String) {
        val next = if (prefs.pinnedChatIds.contains(threadId)) {
            prefs.pinnedChatIds - threadId
        } else {
            prefs.pinnedChatIds + threadId
        }
        onUpdatePrefs(prefs.copy(pinnedChatIds = next))
    }

    fun navigateTo(dest: Destination) {
        if (dest == Destination.SETTINGS) {
            settingsSubPage = SettingsSubPage.ROOT
        }
        if (dest == Destination.STUDIO) {
            studioInWorkspace = false
        }
        if (dest == Destination.CHAT && activeThreadId == null) {
            emptyVisitKey++
        }
        destination = dest
    }

    fun handleBackNavigation(): Boolean {
        return when {
            showUpdateDialog -> {
                showUpdateDialog = false
                true
            }
            chatMenuOpen -> {
                chatMenuOpen = false
                true
            }
            accountPopoverOpen -> {
                accountPopoverOpen = false
                true
            }
            drawerState.isOpen -> {
                scope.launch { drawerState.close() }
                true
            }
            destination == Destination.SETTINGS && settingsSubPage != SettingsSubPage.ROOT -> {
                settingsSubPage = SettingsSubPage.ROOT
                true
            }
            destination == Destination.STUDIO && studioInWorkspace -> {
                studioInWorkspace = false
                true
            }
            destination != Destination.HOME -> {
                destination = Destination.HOME
                true
            }
            else -> false
        }
    }

    val canInterceptBack = showUpdateDialog ||
        chatMenuOpen ||
        accountPopoverOpen ||
        drawerState.isOpen ||
        (destination == Destination.SETTINGS && settingsSubPage != SettingsSubPage.ROOT) ||
        (destination == Destination.STUDIO && studioInWorkspace) ||
        destination != Destination.HOME

    // Global predictive-back guard: step cleanly overlays -> drawer -> subpages -> Home; never exit prematurely
    BackHandler(enabled = canInterceptBack) {
        handleBackNavigation()
    }

    val filteredThreads = remember(threads, drawerSearch) {
        val q = drawerSearch.trim().lowercase()
        if (q.isEmpty()) threads else threads.filter {
            it.title.lowercase().contains(q) || it.previewPrompt.lowercase().contains(q)
        }
    }
    val pinnedThreads = remember(filteredThreads, prefs.pinnedChatIds) {
        filteredThreads.filter { prefs.pinnedChatIds.contains(it.id) }
    }
    val unpinnedThreads = remember(filteredThreads, prefs.pinnedChatIds) {
        filteredThreads.filter { !prefs.pinnedChatIds.contains(it.id) }
    }

    val userDisplay = prefs.nickname.ifBlank { "Nawak" }
    val userInitial = userDisplay.first().uppercaseChar().toString()
    val pendingTasksCount = tasks.count { it.status == "Waiting for approval" || it.status == "Queued" }

    ModalNavigationDrawer(
        drawerState = drawerState,
        drawerContent = {
            ModalDrawerSheet(
                drawerContainerColor = extended.navigationContainer,
                drawerTonalElevation = 0.dp,
                modifier = Modifier.width(320.dp)
            ) {
                Box(Modifier.fillMaxSize()) {
                    Column(
                        Modifier
                            .fillMaxSize()
                            .padding(bottom = 84.dp)
                    ) {
                        // Drawer Header: Brand + Search + Theme Switch + Close
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(start = 16.dp, end = 10.dp, top = 16.dp, bottom = 10.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            NawakMark(Modifier.size(30.dp))
                            Spacer(Modifier.width(10.dp))
                            Text(
                                "NawakAi",
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.weight(1f)
                            )
                            Surface(
                                shape = CircleShape,
                                color = MaterialTheme.colorScheme.surfaceContainerHigh,
                                modifier = Modifier
                                    .size(36.dp)
                                    .clip(CircleShape)
                                    .clickable { drawerSearchOpen = !drawerSearchOpen }
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(Icons.Default.Search, contentDescription = "Cari obrolan", modifier = Modifier.size(18.dp))
                                }
                            }
                            Spacer(Modifier.width(6.dp))
                            Surface(
                                shape = CircleShape,
                                color = MaterialTheme.colorScheme.surfaceContainerHigh,
                                modifier = Modifier
                                    .size(36.dp)
                                    .clip(CircleShape)
                                    .clickable {
                                        val nextMode = if (prefs.themeMode == NawakThemeMode.DARK) NawakThemeMode.LIGHT else NawakThemeMode.DARK
                                        onUpdatePrefs(prefs.copy(themeMode = nextMode))
                                    }
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(
                                        if (prefs.themeMode == NawakThemeMode.DARK) Icons.Default.LightMode else Icons.Default.DarkMode,
                                        contentDescription = "Ubah mode terang atau gelap",
                                        modifier = Modifier.size(18.dp)
                                    )
                                }
                            }
                            Spacer(Modifier.width(6.dp))
                            Surface(
                                shape = CircleShape,
                                color = MaterialTheme.colorScheme.surfaceContainerHigh,
                                modifier = Modifier
                                    .size(36.dp)
                                    .clip(CircleShape)
                                    .clickable { scope.launch { drawerState.close() } }
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(Icons.Default.Close, contentDescription = "Tutup menu", modifier = Modifier.size(18.dp))
                                }
                            }
                        }

                        AnimatedVisibility(visible = drawerSearchOpen) {
                            OutlinedTextField(
                                value = drawerSearch,
                                onValueChange = { drawerSearch = it },
                                placeholder = { Text("Cari riwayat obrolan...", style = MaterialTheme.typography.bodySmall) },
                                singleLine = true,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 14.dp, vertical = 6.dp),
                                shape = RoundedCornerShape(14.dp),
                                trailingIcon = {
                                    if (drawerSearch.isNotEmpty()) {
                                        IconButton(onClick = { drawerSearch = "" }) {
                                            Icon(Icons.Default.Close, contentDescription = "Hapus pencarian", modifier = Modifier.size(16.dp))
                                        }
                                    }
                                }
                            )
                        }

                        Column(
                            Modifier
                                .weight(1f)
                                .verticalScroll(rememberScrollState())
                                .padding(horizontal = 12.dp, vertical = 4.dp)
                        ) {
                            DrawerEntry("Beranda", Icons.Default.Home, destination == Destination.HOME, extended.navigationSelected) {
                                navigateTo(Destination.HOME)
                                scope.launch { drawerState.close() }
                            }
                            DrawerEntry("NawakNgobrol", Icons.Default.Edit, destination == Destination.CHAT, extended.navigationSelected) {
                                navigateTo(Destination.CHAT)
                                scope.launch { drawerState.close() }
                            }
                            DrawerEntry("NawakStudio", Icons.Default.FolderOpen, destination == Destination.STUDIO, extended.navigationSelected) {
                                navigateTo(Destination.STUDIO)
                                scope.launch { drawerState.close() }
                            }
                            DrawerEntry("NawakVoice", Icons.Default.GraphicEq, destination == Destination.VOICE, extended.navigationSelected) {
                                navigateTo(Destination.VOICE)
                                scope.launch { drawerState.close() }
                            }
                            DrawerEntry("Pustaka", Icons.Default.BookmarkBorder, destination == Destination.LIBRARY, extended.navigationSelected) {
                                navigateTo(Destination.LIBRARY)
                                scope.launch { drawerState.close() }
                            }
                            DrawerEntry("Jelajahi Skills", Icons.Default.Apps, destination == Destination.SKILLS, extended.navigationSelected) {
                                navigateTo(Destination.SKILLS)
                                scope.launch { drawerState.close() }
                            }
                            DrawerEntry(
                                label = "Tugas & Aktivitas",
                                icon = Icons.Default.CheckCircle,
                                selected = destination == Destination.TASKS,
                                selectedContainer = extended.navigationSelected,
                                badgeCount = pendingTasksCount
                            ) {
                                navigateTo(Destination.TASKS)
                                scope.launch { drawerState.close() }
                            }
                            DrawerEntry("Riwayat", Icons.Default.History, destination == Destination.HISTORY, extended.navigationSelected) {
                                navigateTo(Destination.HISTORY)
                                scope.launch { drawerState.close() }
                            }
                            DrawerEntry("Sesuaikan", Icons.Default.Tune, destination == Destination.SETTINGS, extended.navigationSelected) {
                                navigateTo(Destination.SETTINGS)
                                scope.launch { drawerState.close() }
                            }

                            if (pinnedThreads.isNotEmpty()) {
                                Spacer(Modifier.height(14.dp))
                                Text(
                                    "Disematkan",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    fontWeight = FontWeight.SemiBold,
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp)
                                )
                                pinnedThreads.forEach { thread ->
                                    DrawerThreadRow(
                                        title = thread.title,
                                        pinned = true,
                                        selected = destination == Destination.CHAT && activeThreadId == thread.id,
                                        onOpen = {
                                            activeThreadId = thread.id
                                            destination = Destination.CHAT
                                            scope.launch { drawerState.close() }
                                        },
                                        onTogglePin = { togglePin(thread.id) }
                                    )
                                }
                            }

                            Spacer(Modifier.height(12.dp))
                            Text(
                                "Obrolan",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                fontWeight = FontWeight.SemiBold,
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp)
                            )
                            if (unpinnedThreads.isEmpty()) {
                                Text(
                                    if (drawerSearch.isNotBlank()) "Tidak ada obrolan yang cocok." else "Semua obrolan disematkan atau belum ada obrolan baru.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.78f),
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
                                )
                            } else {
                                unpinnedThreads.forEach { thread ->
                                    DrawerThreadRow(
                                        title = thread.title,
                                        pinned = false,
                                        selected = destination == Destination.CHAT && activeThreadId == thread.id,
                                        onOpen = {
                                            activeThreadId = thread.id
                                            destination = Destination.CHAT
                                            scope.launch { drawerState.close() }
                                        },
                                        onTogglePin = { togglePin(thread.id) }
                                    )
                                }
                            }
                        }
                    }

                    // Completely transparent floating bottom bar (no gradient backdrop, no outer halo on initial circle)
                    Column(
                        modifier = Modifier
                            .align(Alignment.BottomCenter)
                            .fillMaxWidth()
                            .background(Color.Transparent)
                            .padding(horizontal = 14.dp, vertical = 14.dp)
                    ) {
                        AnimatedVisibility(visible = accountPopoverOpen) {
                            Surface(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(bottom = 10.dp),
                                shape = RoundedCornerShape(18.dp),
                                color = MaterialTheme.colorScheme.surfaceContainerLow,
                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                shadowElevation = 4.dp
                            ) {
                                Column(Modifier.padding(6.dp)) {
                                    DrawerMiniAction(
                                        label = "${prefs.nickname.ifBlank { "Pengguna Lokal" }} · Profil",
                                        icon = Icons.Default.Person
                                    ) {
                                        accountPopoverOpen = false
                                        navigateTo(Destination.PROFILE)
                                        scope.launch { drawerState.close() }
                                    }
                                    DrawerMiniAction(
                                        label = "Personalisasi & Tema Material You",
                                        icon = Icons.Default.Palette
                                    ) {
                                        accountPopoverOpen = false
                                        settingsSubPage = SettingsSubPage.THEME
                                        destination = Destination.SETTINGS
                                        scope.launch { drawerState.close() }
                                    }
                                    DrawerMiniAction(
                                        label = "Tentang NawakAi (v0.5.0-beta)",
                                        icon = Icons.Default.Info
                                    ) {
                                        accountPopoverOpen = false
                                        settingsSubPage = SettingsSubPage.ABOUT
                                        destination = Destination.SETTINGS
                                        scope.launch { drawerState.close() }
                                    }
                                }
                            }
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Button(
                                onClick = {
                                    accountPopoverOpen = false
                                    startNewChat()
                                    scope.launch { drawerState.close() }
                                },
                                shape = CircleShape,
                                contentPadding = PaddingValues(horizontal = 20.dp, vertical = 12.dp)
                            ) {
                                Icon(Icons.Default.Edit, contentDescription = null, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.width(8.dp))
                                Text("Obrolan", fontWeight = FontWeight.SemiBold)
                            }

                            Box(
                                modifier = Modifier
                                    .size(44.dp)
                                    .clip(CircleShape)
                                    .background(MaterialTheme.colorScheme.primary)
                                    .clickable { accountPopoverOpen = !accountPopoverOpen },
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    userInitial,
                                    style = MaterialTheme.typography.labelLarge,
                                    fontWeight = FontWeight.Bold,
                                    color = MaterialTheme.colorScheme.onPrimary
                                )
                            }
                        }
                    }
                }
            }
        }
    ) {
        Scaffold(
            containerColor = MaterialTheme.colorScheme.background,
            topBar = {
                when (destination) {
                    Destination.HOME, Destination.CHAT -> {
                        // Home and Chat render their own clean floating/minimal headers for 100% Web Parity
                    }
                    else -> {
                        val isNestedSettings = destination == Destination.SETTINGS && settingsSubPage != SettingsSubPage.ROOT
                        val isNestedStudio = destination == Destination.STUDIO && studioInWorkspace
                        val selectedProjTitle = projects.firstOrNull { it.id == selectedProjectId }?.title ?: "Project"

                        TopAppBar(
                            navigationIcon = {
                                IconButton(onClick = { handleBackNavigation() }) {
                                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Kembali")
                                }
                            },
                            title = {
                                if (isNestedSettings) {
                                    Column {
                                        Text(
                                            "Settings",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                                            maxLines = 1
                                        )
                                        Text(
                                            settingsSubPage.title,
                                            style = MaterialTheme.typography.titleMedium,
                                            fontWeight = FontWeight.Bold,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                } else if (isNestedStudio) {
                                    Column {
                                        Text(
                                            "NawakStudio",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                                            maxLines = 1
                                        )
                                        Text(
                                            selectedProjTitle,
                                            style = MaterialTheme.typography.titleMedium,
                                            fontWeight = FontWeight.Bold,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                } else {
                                    Text(
                                        destination.label,
                                        style = MaterialTheme.typography.titleMedium,
                                        fontWeight = FontWeight.Bold,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                            },
                            actions = {
                                IconButton(
                                    onClick = {
                                        val nextMode = if (prefs.themeMode == NawakThemeMode.DARK) NawakThemeMode.LIGHT else NawakThemeMode.DARK
                                        onUpdatePrefs(prefs.copy(themeMode = nextMode))
                                    }
                                ) {
                                    Icon(
                                        if (prefs.themeMode == NawakThemeMode.DARK) Icons.Default.LightMode else Icons.Default.DarkMode,
                                        contentDescription = "Ubah mode tema"
                                    )
                                }
                                Button(
                                    onClick = { startNewChat() },
                                    shape = CircleShape,
                                    contentPadding = PaddingValues(horizontal = 14.dp, vertical = 6.dp),
                                    modifier = Modifier.padding(end = 10.dp)
                                ) {
                                    Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text("Baru", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold)
                                }
                            },
                            colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background)
                        )
                    }
                }
            }
        ) { inner ->
            Box(
                Modifier
                    .fillMaxSize()
                    .then(
                        if (destination == Destination.HOME || destination == Destination.CHAT) {
                            Modifier.systemBarsPadding()
                        } else {
                            Modifier.padding(inner)
                        }
                    )
            ) {
                AnimatedContent(
                    targetState = destination,
                    transitionSpec = {
                        fadeIn(tween(if (prefs.reducedMotion) 0 else 200)) togetherWith
                            fadeOut(tween(if (prefs.reducedMotion) 0 else 140))
                    },
                    label = "dest-content"
                ) { target ->
                    when (target) {
                        Destination.HOME -> HomeScreen(
                            prefs = prefs,
                            threads = threads,
                            projects = projects,
                            onOpenDrawer = { scope.launch { drawerState.open() } },
                            onToggleTheme = {
                                val nextMode = if (prefs.themeMode == NawakThemeMode.DARK) NawakThemeMode.LIGHT else NawakThemeMode.DARK
                                onUpdatePrefs(prefs.copy(themeMode = nextMode))
                            },
                            onOpenProfile = { navigateTo(Destination.PROFILE) },
                            onNavigate = { navigateTo(it) },
                            onStartNewChat = { startNewChat() },
                            onOpenThread = { threadId ->
                                activeThreadId = threadId
                                destination = Destination.CHAT
                            },
                            onOpenProject = { projId ->
                                selectedProjectId = projId
                                studioInWorkspace = true
                                destination = Destination.STUDIO
                            }
                        )

                        Destination.CHAT -> {
                            val activeTitle = threads.firstOrNull { it.id == activeThreadId }?.title
                            ChatScreen(
                                prefs = prefs,
                                activeThreadId = activeThreadId,
                                activeThreadTitle = activeTitle,
                                emptyVisitKey = emptyVisitKey,
                                draft = draft,
                                onDraft = { draft = it },
                                selectedAttachment = selectedAttachment,
                                onSelectAttachment = { selectedAttachment = it },
                                messages = sentMessages,
                                reducedMotion = prefs.reducedMotion,
                                chatMenuOpen = chatMenuOpen,
                                onChatMenuOpen = { chatMenuOpen = it },
                                onBack = { handleBackNavigation() },
                                onStartNewChat = { startNewChat() },
                                onOpenSettings = {
                                    settingsSubPage = SettingsSubPage.ROOT
                                    destination = Destination.SETTINGS
                                },
                                onOpenDrawer = { scope.launch { drawerState.open() } },
                                onSend = { sendPrompt(it) },
                                onPickShortcut = { id, promptText -> sendPrompt(promptText, id) },
                                onCopy = { statusBanner = "Teks disalin ke clipboard." },
                                onVoice = { destination = Destination.VOICE },
                                onOpenSkills = { destination = Destination.SKILLS },
                                onOpenStudio = {
                                    studioInWorkspace = true
                                    destination = Destination.STUDIO
                                }
                            )
                        }

                        Destination.STUDIO -> StudioScreen(
                            projects = projects,
                            selectedProjectId = selectedProjectId,
                            inWorkspace = studioInWorkspace,
                            reducedMotion = prefs.reducedMotion,
                            onSelectProject = { projId ->
                                selectedProjectId = projId
                                studioInWorkspace = true
                            },
                            onCreateProject = { title, category ->
                                val created = StudioProjectItem(
                                    id = "p-${System.currentTimeMillis()}",
                                    title = title.trim(),
                                    category = category.uppercase(),
                                    summary = "Draft · ${category.uppercase()}",
                                    status = "Draft"
                                )
                                projects = listOf(created) + projects
                                selectedProjectId = created.id
                                studioInWorkspace = true
                            }
                        )

                        Destination.VOICE -> VoiceScreen(
                            reducedMotion = prefs.reducedMotion,
                            onSendToChat = { text ->
                                startNewChat(text)
                                sendPrompt(text)
                            },
                            onSendToStudio = {
                                studioInWorkspace = true
                                destination = Destination.STUDIO
                            }
                        )

                        Destination.LIBRARY -> LibraryScreen(
                            items = libraryItems,
                            onDelete = { id -> libraryItems = libraryItems.filterNot { it.id == id } },
                            onTryInChat = { item -> startNewChat("Bahas artifact ${item.title}: ${item.preview}") }
                        )

                        Destination.SKILLS -> SkillsScreen(
                            onTryInChat = { prompt -> startNewChat(prompt) }
                        )

                        Destination.TASKS -> TasksScreen(
                            tasks = tasks,
                            onApprove = { id ->
                                tasks = tasks.map { if (it.id == id) it.copy(status = "Completed") else it }
                            },
                            onCancel = { id ->
                                tasks = tasks.map { if (it.id == id) it.copy(status = "Cancelled") else it }
                            }
                        )

                        Destination.HISTORY -> HistoryScreen(
                            threads = threads,
                            onOpenThread = { threadId ->
                                activeThreadId = threadId
                                destination = Destination.CHAT
                            },
                            onDeleteThread = { threadId ->
                                threads = threads.filterNot { it.id == threadId }
                                if (activeThreadId == threadId) activeThreadId = null
                            }
                        )

                        Destination.PROFILE -> ProfileScreen(
                            prefs = prefs,
                            conversationCount = threads.size,
                            projectCount = projects.size,
                            onUpdatePrefs = onUpdatePrefs,
                            onOpenPersonalization = {
                                settingsSubPage = SettingsSubPage.THEME
                                destination = Destination.SETTINGS
                            }
                        )

                        Destination.SETTINGS -> SettingsScreen(
                            prefs = prefs,
                            subPage = settingsSubPage,
                            onSubPage = { settingsSubPage = it },
                            onUpdatePrefs = onUpdatePrefs,
                            onReplayOnboarding = onReplayOnboarding,
                            onOpenUpdateDialog = { showUpdateDialog = true }
                        )
                    }
                }

                AnimatedVisibility(
                    visible = statusBanner != null,
                    modifier = Modifier
                        .align(Alignment.TopCenter)
                        .padding(top = 64.dp),
                    enter = fadeIn(),
                    exit = fadeOut()
                ) {
                    statusBanner?.let { msg ->
                        LaunchedEffect(msg) {
                            kotlinx.coroutines.delay(1800)
                            statusBanner = null
                        }
                        Surface(
                            shape = CircleShape,
                            color = MaterialTheme.colorScheme.inverseSurface,
                            shadowElevation = 4.dp
                        ) {
                            Text(
                                msg,
                                color = MaterialTheme.colorScheme.inverseOnSurface,
                                style = MaterialTheme.typography.labelMedium,
                                modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp)
                            )
                        }
                    }
                }
            }
        }
    }

    if (showUpdateDialog) {
        AlertDialog(
            onDismissRequest = { showUpdateDialog = false },
            title = { Text("Pembaruan Aplikasi (Simulasi)") },
            text = { Text("Kamu berada di build v0.5.0-beta · Android 17 (SDK 37). Pemeriksaan OTA pada Phase 1 masih berupa simulasi lokal.") },
            confirmButton = {
                TextButton(onClick = { showUpdateDialog = false }) { Text("Mengerti") }
            }
        )
    }
}

@Composable
private fun DrawerEntry(
    label: String,
    icon: ImageVector,
    selected: Boolean,
    selectedContainer: Color,
    badgeCount: Int = 0,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 2.dp)
            .clip(RoundedCornerShape(14.dp))
            .background(if (selected) selectedContainer else Color.Transparent)
            .clickable(onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 11.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(
            icon,
            contentDescription = null,
            tint = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.size(20.dp)
        )
        Spacer(Modifier.width(12.dp))
        Text(
            label,
            modifier = Modifier.weight(1f),
            style = MaterialTheme.typography.bodyMedium,
            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium,
            color = if (selected) MaterialTheme.colorScheme.onSurface else MaterialTheme.colorScheme.onSurfaceVariant
        )
        if (badgeCount > 0) {
            Box(
                modifier = Modifier
                    .clip(CircleShape)
                    .background(MaterialTheme.colorScheme.tertiaryContainer)
                    .padding(horizontal = 7.dp, vertical = 2.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    badgeCount.toString(),
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.onTertiaryContainer
                )
            }
        }
    }
}

@Composable
private fun DrawerThreadRow(
    title: String,
    pinned: Boolean,
    selected: Boolean,
    onOpen: () -> Unit,
    onTogglePin: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 2.dp)
            .clip(RoundedCornerShape(12.dp))
            .background(if (selected) MaterialTheme.colorScheme.secondaryContainer else Color.Transparent)
            .clickable(onClick = onOpen)
            .padding(start = 12.dp, end = 4.dp, top = 6.dp, bottom = 6.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        if (pinned) {
            Icon(
                Icons.Default.Edit,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.size(15.dp)
            )
            Spacer(Modifier.width(10.dp))
        }
        Text(
            title,
            modifier = Modifier.weight(1f),
            style = MaterialTheme.typography.bodyMedium,
            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
        IconButton(onClick = onTogglePin, modifier = Modifier.size(34.dp)) {
            Icon(
                Icons.Default.PushPin,
                contentDescription = if (pinned) "Lepas sematkan" else "Sematkan ke atas",
                tint = if (pinned) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.5f),
                modifier = Modifier.size(15.dp)
            )
        }
    }
}

@Composable
private fun DrawerMiniAction(
    label: String,
    icon: ImageVector,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(icon, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(18.dp))
        Spacer(Modifier.width(10.dp))
        Text(label, style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.Medium, maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
}

@Composable
private fun HomeScreen(
    prefs: NawakUserPrefs,
    threads: List<ConversationThread>,
    projects: List<StudioProjectItem>,
    onOpenDrawer: () -> Unit,
    onToggleTheme: () -> Unit,
    onOpenProfile: () -> Unit,
    onNavigate: (Destination) -> Unit,
    onStartNewChat: () -> Unit,
    onOpenThread: (String) -> Unit,
    onOpenProject: (String) -> Unit
) {
    val extended = LocalNawakColors.current
    val displayName = prefs.nickname.ifBlank { "Nawak" }
    val userInitial = displayName.first().uppercaseChar().toString()
    val headlineText = if (prefs.language == "en") {
        "How may I help\nyou today?"
    } else {
        "Bagaimana Nawak bisa\nmembantu hari ini?"
    }

    val historyEntries = remember(threads, projects) {
        val convEntries = threads.map { HomeHistoryEntry(false, it.id, it.title, it.previewPrompt) }
        val projEntries = projects.map { HomeHistoryEntry(true, it.id, it.title, it.summary) }
        val picked = mutableListOf<HomeHistoryEntry>()
        val maxConv = minOf(convEntries.size, if (projEntries.isNotEmpty()) 3 else 4)
        picked.addAll(convEntries.take(maxConv))
        val maxProj = minOf(projEntries.size, 4 - picked.size)
        picked.addAll(projEntries.take(maxProj))
        if (picked.size < 4 && convEntries.size > maxConv) {
            picked.addAll(convEntries.drop(maxConv).take(4 - picked.size))
        }
        picked.take(4)
    }

    Column(
        Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 18.dp, vertical = 10.dp)
    ) {
        // Clean Home Header matching Web Preview 100%
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Surface(
                modifier = Modifier
                    .size(42.dp)
                    .clip(CircleShape)
                    .clickable(onClick = onOpenDrawer),
                shape = CircleShape,
                color = MaterialTheme.colorScheme.surfaceContainerLow,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(Icons.Default.Menu, contentDescription = "Buka menu navigasi", modifier = Modifier.size(20.dp))
                }
            }

            Row(
                modifier = Modifier
                    .clip(CircleShape)
                    .clickable(onClick = onOpenProfile)
                    .padding(horizontal = 10.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    "Hi, $displayName",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Medium
                )
                Spacer(Modifier.width(8.dp))
                NawakMark(Modifier.size(24.dp))
            }

            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Surface(
                    modifier = Modifier
                        .size(40.dp)
                        .clip(CircleShape)
                        .clickable(onClick = onToggleTheme),
                    shape = CircleShape,
                    color = MaterialTheme.colorScheme.surfaceContainerLow,
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            if (prefs.themeMode == NawakThemeMode.DARK) Icons.Default.LightMode else Icons.Default.DarkMode,
                            contentDescription = "Ubah tema terang atau gelap",
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }
                Box(
                    modifier = Modifier
                        .size(40.dp)
                        .clip(CircleShape)
                        .background(MaterialTheme.colorScheme.primary)
                        .clickable(onClick = onOpenProfile),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        userInitial,
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.onPrimary
                    )
                }
            }
        }

        Spacer(Modifier.height(16.dp))

        Text(
            headlineText,
            style = MaterialTheme.typography.headlineMedium,
            fontWeight = FontWeight.Bold,
            lineHeight = 32.sp,
            color = MaterialTheme.colorScheme.onBackground
        )
        Spacer(Modifier.height(4.dp))
        Text(
            "Satu asisten terpadu untuk NawakVoice, NawakNgobrol, dan NawakStudio · Android 17",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )

        Spacer(Modifier.height(16.dp))

        // Asymmetric 2-Column Bento Grid matching Web Preview
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(IntrinsicSize.Min),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            // Left Tall Card: NawakVoice
            Surface(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxHeight()
                    .clip(RoundedCornerShape(24.dp))
                    .clickable { onNavigate(Destination.VOICE) },
                color = extended.bentoVoiceBg,
                shape = RoundedCornerShape(24.dp)
            ) {
                Column(
                    Modifier
                        .fillMaxSize()
                        .padding(15.dp),
                    verticalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(
                        Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Top
                    ) {
                        Box(
                            Modifier
                                .size(38.dp)
                                .clip(CircleShape)
                                .background(extended.bentoVoiceFg.copy(alpha = 0.14f)),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(Icons.Default.GraphicEq, null, tint = extended.bentoVoiceFg, modifier = Modifier.size(19.dp))
                        }
                        Icon(Icons.Default.NorthEast, null, tint = extended.bentoVoiceFg.copy(alpha = 0.8f), modifier = Modifier.size(18.dp))
                    }
                    Column(Modifier.padding(top = 28.dp)) {
                        Text(
                            "NawakVoice",
                            style = MaterialTheme.typography.labelMedium,
                            color = extended.bentoVoiceFg.copy(alpha = 0.8f)
                        )
                        Spacer(Modifier.height(2.dp))
                        Text(
                            "Bicara dengan Nawak",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            lineHeight = 22.sp,
                            color = extended.bentoVoiceFg
                        )
                    }
                }
            }

            // Right Stacked Cards: Ngobrol + Studio
            Column(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(22.dp))
                        .clickable(onClick = onStartNewChat),
                    color = extended.bentoNgobrolBg,
                    shape = RoundedCornerShape(22.dp)
                ) {
                    Column(Modifier.padding(14.dp)) {
                        Row(
                            Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Box(
                                Modifier
                                    .size(34.dp)
                                    .clip(CircleShape)
                                    .background(extended.bentoNgobrolFg.copy(alpha = 0.12f)),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(Icons.Default.Edit, null, tint = extended.bentoNgobrolFg, modifier = Modifier.size(16.dp))
                            }
                            Icon(Icons.Default.NorthEast, null, tint = extended.bentoNgobrolFg.copy(alpha = 0.8f), modifier = Modifier.size(16.dp))
                        }
                        Spacer(Modifier.height(10.dp))
                        Text(
                            "Ngobrol dengan Nawak",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold,
                            lineHeight = 18.sp,
                            color = extended.bentoNgobrolFg
                        )
                        Spacer(Modifier.height(2.dp))
                        Text(
                            "Tulis, ringkas & tanya jawab",
                            style = MaterialTheme.typography.labelSmall,
                            color = extended.bentoNgobrolFg.copy(alpha = 0.82f)
                        )
                    }
                }

                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(22.dp))
                        .clickable { onNavigate(Destination.STUDIO) },
                    color = extended.bentoStudioBg,
                    shape = RoundedCornerShape(22.dp)
                ) {
                    Column(Modifier.padding(14.dp)) {
                        Row(
                            Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Box(
                                Modifier
                                    .size(34.dp)
                                    .clip(CircleShape)
                                    .background(extended.bentoStudioFg.copy(alpha = 0.12f)),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(Icons.Default.Layers, null, tint = extended.bentoStudioFg, modifier = Modifier.size(16.dp))
                            }
                            Icon(Icons.Default.NorthEast, null, tint = extended.bentoStudioFg.copy(alpha = 0.8f), modifier = Modifier.size(16.dp))
                        }
                        Spacer(Modifier.height(10.dp))
                        Text(
                            "Bangun di Studio",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold,
                            lineHeight = 18.sp,
                            color = extended.bentoStudioFg
                        )
                        Spacer(Modifier.height(2.dp))
                        Text(
                            "Android, web & project kode",
                            style = MaterialTheme.typography.labelSmall,
                            color = extended.bentoStudioFg.copy(alpha = 0.82f)
                        )
                    }
                }
            }
        }

        Spacer(Modifier.height(10.dp))

        // Secondary 2-Column Strip (Skills Catalog & Tasks & Agents)
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Surface(
                modifier = Modifier
                    .weight(1f)
                    .clip(RoundedCornerShape(16.dp))
                    .clickable { onNavigate(Destination.SKILLS) },
                color = MaterialTheme.colorScheme.surfaceContainerLow,
                shape = RoundedCornerShape(16.dp),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
            ) {
                Row(
                    Modifier.padding(horizontal = 12.dp, vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                        Icon(Icons.Default.AutoAwesome, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(7.dp))
                        Text("Skills Catalog", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Medium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                    Icon(Icons.Default.NorthEast, null, tint = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(15.dp))
                }
            }

            Surface(
                modifier = Modifier
                    .weight(1f)
                    .clip(RoundedCornerShape(16.dp))
                    .clickable { onNavigate(Destination.TASKS) },
                color = MaterialTheme.colorScheme.surfaceContainerLow,
                shape = RoundedCornerShape(16.dp),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
            ) {
                Row(
                    Modifier.padding(horizontal = 12.dp, vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                        Icon(Icons.Default.CheckCircle, null, tint = extended.success, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(7.dp))
                        Text("Tasks & Agents", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Medium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                    Icon(Icons.Default.NorthEast, null, tint = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(15.dp))
                }
            }
        }

        Spacer(Modifier.height(18.dp))

        // History Section (>= 4 items)
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text("History", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            TextButton(onClick = { onNavigate(Destination.HISTORY) }) {
                Text("See all", color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold)
            }
        }

        Spacer(Modifier.height(4.dp))

        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            historyEntries.forEach { item ->
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(18.dp))
                        .clickable {
                            if (item.isProject) onOpenProject(item.id) else onOpenThread(item.id)
                        },
                    shape = RoundedCornerShape(18.dp),
                    color = MaterialTheme.colorScheme.surfaceContainerLow,
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                ) {
                    Row(
                        Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(
                            Modifier
                                .size(38.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .background(
                                    if (item.isProject) MaterialTheme.colorScheme.tertiaryContainer
                                    else MaterialTheme.colorScheme.primaryContainer
                                ),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                if (item.isProject) Icons.Default.Layers else Icons.Default.Edit,
                                contentDescription = null,
                                tint = if (item.isProject) MaterialTheme.colorScheme.onTertiaryContainer else MaterialTheme.colorScheme.onPrimaryContainer,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                        Spacer(Modifier.width(12.dp))
                        Column(Modifier.weight(1f)) {
                            Text(
                                item.title,
                                style = MaterialTheme.typography.bodyMedium,
                                fontWeight = FontWeight.SemiBold,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                item.subtitle,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        Spacer(Modifier.width(8.dp))
                        Icon(Icons.Default.NorthEast, null, tint = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(16.dp))
                    }
                }
            }
        }
        Spacer(Modifier.height(16.dp))
    }
}

@Composable
private fun ChatScreen(
    prefs: NawakUserPrefs,
    activeThreadId: String?,
    activeThreadTitle: String?,
    emptyVisitKey: Int,
    draft: String,
    onDraft: (String) -> Unit,
    selectedAttachment: String?,
    onSelectAttachment: (String?) -> Unit,
    messages: List<ChatTurn>,
    reducedMotion: Boolean,
    chatMenuOpen: Boolean,
    onChatMenuOpen: (Boolean) -> Unit,
    onBack: () -> Unit,
    onStartNewChat: () -> Unit,
    onOpenSettings: () -> Unit,
    onOpenDrawer: () -> Unit,
    onSend: (String) -> Unit,
    onPickShortcut: (String, String) -> Unit,
    onCopy: () -> Unit,
    onVoice: () -> Unit,
    onOpenSkills: () -> Unit,
    onOpenStudio: () -> Unit
) {
    val extended = LocalNawakColors.current
    val clipboard = LocalClipboardManager.current
    val listState = rememberLazyListState()
    var showAttachMenu by remember { mutableStateOf(false) }

    // Auto-scramble every time Ngobrol empty screen is opened (no manual "Acak" button)
    val shuffleNonce = remember(activeThreadId, emptyVisitKey) { Random.nextInt(100000) }
    val (habitSummary, zigZagRows) = remember(prefs.habitInteractionCount, prefs.habitCategoryScores, shuffleNonce) {
        NawakRecommendationEngine.getAdaptiveZigZagRows(prefs, shuffleNonce)
    }

    LaunchedEffect(messages.size) {
        if (messages.isNotEmpty()) {
            if (reducedMotion) listState.scrollToItem(messages.lastIndex)
            else listState.animateScrollToItem(messages.lastIndex)
        }
    }

    Box(
        Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .imePadding()
    ) {
        Column(Modifier.fillMaxSize()) {
            // Minimal Floating Header matching Web NgobrolView
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Surface(
                    modifier = Modifier
                        .size(40.dp)
                        .clip(CircleShape)
                        .clickable(onClick = onBack),
                    shape = CircleShape,
                    color = MaterialTheme.colorScheme.surfaceContainerLow,
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Kembali", modifier = Modifier.size(19.dp))
                    }
                }

                if (activeThreadTitle != null && messages.isNotEmpty()) {
                    Surface(
                        shape = CircleShape,
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                        modifier = Modifier.weight(1f, fill = false).padding(horizontal = 12.dp)
                    ) {
                        Text(
                            activeThreadTitle,
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 7.dp),
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.Medium,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                } else {
                    Spacer(Modifier.weight(1f))
                }

                Box {
                    Surface(
                        modifier = Modifier
                            .size(40.dp)
                            .clip(CircleShape)
                            .clickable { onChatMenuOpen(true) },
                        shape = CircleShape,
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(Icons.Default.MoreHoriz, contentDescription = "Opsi obrolan", modifier = Modifier.size(19.dp))
                        }
                    }
                    DropdownMenu(expanded = chatMenuOpen, onDismissRequest = { onChatMenuOpen(false) }) {
                        DropdownMenuItem(
                            text = { Text("Obrolan Baru") },
                            leadingIcon = { Icon(Icons.Default.Edit, null) },
                            onClick = {
                                onChatMenuOpen(false)
                                onStartNewChat()
                            }
                        )
                        DropdownMenuItem(
                            text = { Text("Buka Menu Navigasi") },
                            leadingIcon = { Icon(Icons.Default.Menu, null) },
                            onClick = {
                                onChatMenuOpen(false)
                                onOpenDrawer()
                            }
                        )
                        DropdownMenuItem(
                            text = { Text("Pengaturan") },
                            leadingIcon = { Icon(Icons.Default.Settings, null) },
                            onClick = {
                                onChatMenuOpen(false)
                                onOpenSettings()
                            }
                        )
                    }
                }
            }

            if (messages.isEmpty()) {
                Column(
                    Modifier
                        .weight(1f)
                        .fillMaxWidth()
                        .verticalScroll(rememberScrollState())
                        .padding(start = 18.dp, end = 18.dp, bottom = 110.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Spacer(Modifier.height(10.dp))
                    NawakMark(Modifier.size(46.dp))
                    Spacer(Modifier.height(14.dp))
                    Text(
                        "Halo, ${prefs.nickname.ifBlank { "Nawak" }}\nAda yang bisa dibantu?",
                        style = MaterialTheme.typography.headlineSmall,
                        fontWeight = FontWeight.Bold,
                        lineHeight = 30.sp,
                        textAlign = TextAlign.Center
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        "NawakNgobrol · Preview mode · Simulasi lokal",
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        style = MaterialTheme.typography.bodySmall,
                        textAlign = TextAlign.Center
                    )
                    Spacer(Modifier.height(18.dp))
                    Text(
                        habitSummary,
                        modifier = Modifier.fillMaxWidth(),
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Spacer(Modifier.height(10.dp))

                    // Auto-scrambled Adaptive Zig-Zag Pills (no manual Acak button)
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        zigZagRows.forEach { row ->
                            val extraStart = when (row.alignMode) {
                                1 -> 22.dp
                                else -> 0.dp
                            }
                            val extraEnd = when (row.alignMode) {
                                0 -> 14.dp
                                else -> 0.dp
                            }
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(start = extraStart, end = extraEnd),
                                horizontalArrangement = when (row.alignMode) {
                                    0 -> Arrangement.spacedBy(10.dp)
                                    1 -> Arrangement.spacedBy(10.dp, Alignment.End)
                                    else -> Arrangement.spacedBy(10.dp, Alignment.CenterHorizontally)
                                },
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                row.items.forEachIndexed { idx, candidate ->
                                    val yStagger = if ((row.alignMode + idx) % 2 == 0) (-2).dp else 2.dp
                                    Surface(
                                        modifier = Modifier
                                            .offset(y = yStagger)
                                            .clip(RoundedCornerShape(24.dp))
                                            .clickable { onPickShortcut(candidate.id, candidate.prompt) },
                                        shape = RoundedCornerShape(24.dp),
                                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                                    ) {
                                        Text(
                                            candidate.label,
                                            modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp),
                                            style = MaterialTheme.typography.bodySmall,
                                            fontWeight = FontWeight.Medium,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                }
                            }
                        }
                    }

                    Spacer(Modifier.height(22.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Topik populer", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
                        TextButton(onClick = onOpenSkills) {
                            Text("Lihat semua", color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelMedium)
                        }
                    }
                    SuggestionCard(
                        Icons.Default.Edit,
                        "Penulisan & Ide",
                        "Susun caption, artikel singkat, dan variasi gaya bahasa."
                    ) {
                        onDraft("Buatkan 3 variasi caption hangat untuk produk lokal.")
                    }
                    SuggestionCard(
                        Icons.Default.AutoAwesome,
                        "Dokumen & Kreativitas",
                        "Ringkas PDF panjang atau rancang konsep visual poster."
                    ) {
                        onDraft("Ringkas dokumen riset UX menjadi 5 poin aksi.")
                    }
                }
            } else {
                LazyColumn(
                    state = listState,
                    modifier = Modifier.weight(1f).fillMaxWidth(),
                    contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 8.dp, bottom = 114.dp),
                    verticalArrangement = Arrangement.spacedBy(18.dp)
                ) {
                    itemsIndexed(messages, key = { _, item -> item.id }) { _, msg ->
                        Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            // User right bubble
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                                Surface(
                                    shape = RoundedCornerShape(22.dp, 22.dp, 6.dp, 22.dp),
                                    color = extended.chatUserBubble
                                ) {
                                    Column(Modifier.padding(horizontal = 16.dp, vertical = 11.dp)) {
                                        if (msg.attachmentTag != null) {
                                            Text(
                                                msg.attachmentTag,
                                                style = MaterialTheme.typography.labelSmall,
                                                color = extended.onChatUserBubble.copy(alpha = 0.85f)
                                            )
                                            Spacer(Modifier.height(3.dp))
                                        }
                                        Text(
                                            msg.prompt,
                                            color = extended.onChatUserBubble,
                                            style = MaterialTheme.typography.bodyMedium
                                        )
                                    }
                                }
                            }

                            // Cardless/unboxed Assistant Response matching Web Preview
                            Column(
                                modifier = Modifier.fillMaxWidth(),
                                verticalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    NawakMark(Modifier.size(22.dp))
                                    Spacer(Modifier.width(8.dp))
                                    Text(
                                        "NawakAi",
                                        style = MaterialTheme.typography.labelMedium,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        fontWeight = FontWeight.Medium
                                    )
                                }
                                Text(
                                    msg.routingReason,
                                    style = MaterialTheme.typography.bodyMedium,
                                    lineHeight = 22.sp,
                                    color = MaterialTheme.colorScheme.onBackground
                                )
                                if (msg.artifactName != null) {
                                    Surface(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .clip(RoundedCornerShape(16.dp))
                                            .clickable(onClick = onOpenStudio),
                                        shape = RoundedCornerShape(16.dp),
                                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                                    ) {
                                        Row(
                                            Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Icon(Icons.Default.Description, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(20.dp))
                                            Spacer(Modifier.width(12.dp))
                                            Column(Modifier.weight(1f)) {
                                                Text(msg.artifactName, style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.SemiBold)
                                                Text("Poin keputusan utama & daftar tindak lanjut.", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                            }
                                            Icon(Icons.Default.ChevronRight, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                                        }
                                    }
                                }
                                Row(
                                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    IconButton(onClick = {}, modifier = Modifier.size(32.dp)) {
                                        Icon(Icons.Default.ThumbUpOffAlt, contentDescription = "Suka", tint = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(17.dp))
                                    }
                                    IconButton(onClick = {}, modifier = Modifier.size(32.dp)) {
                                        Icon(Icons.Default.ThumbDownOffAlt, contentDescription = "Kurang sesuai", tint = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(17.dp))
                                    }
                                    IconButton(
                                        onClick = {
                                            clipboard.setText(AnnotatedString(msg.routingReason))
                                            onCopy()
                                        },
                                        modifier = Modifier.size(32.dp)
                                    ) {
                                        Icon(Icons.Default.ContentCopy, contentDescription = "Salin", tint = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(17.dp))
                                    }
                                    IconButton(onClick = onVoice, modifier = Modifier.size(32.dp)) {
                                        Icon(Icons.Default.VolumeUp, contentDescription = "Bacakan", tint = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(17.dp))
                                    }
                                    IconButton(onClick = { onSend(msg.prompt) }, modifier = Modifier.size(32.dp)) {
                                        Icon(Icons.Default.Refresh, contentDescription = "Ulangi", tint = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(17.dp))
                                    }
                                }
                                Text(
                                    "NawakAi (Preview lokal) · Harap tinjau kembali hasilnya.",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.72f)
                                )
                            }
                        }
                    }
                }
            }
        }

        // Completely transparent floating bottom composer bar (detached + circle & dynamic expanding capsule)
        Column(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .background(Color.Transparent)
                .padding(horizontal = 16.dp, vertical = 12.dp)
        ) {
            AnimatedVisibility(visible = showAttachMenu) {
                Row(
                    Modifier
                        .fillMaxWidth()
                        .padding(bottom = 8.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    AttachOptionChip("Foto", Icons.Default.Image) {
                        onSelectAttachment("Lampiran: Foto (Simulasi)")
                        showAttachMenu = false
                    }
                    AttachOptionChip("Dokumen", Icons.Default.Description) {
                        onSelectAttachment("Lampiran: Dokumen (Simulasi)")
                        showAttachMenu = false
                    }
                    AttachOptionChip("Studio", Icons.Default.FolderOpen) {
                        onSelectAttachment("Lampiran: Brief Studio")
                        showAttachMenu = false
                    }
                }
            }

            if (selectedAttachment != null) {
                Row(
                    Modifier
                        .padding(bottom = 6.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(MaterialTheme.colorScheme.secondaryContainer)
                        .padding(horizontal = 10.dp, vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(selectedAttachment, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSecondaryContainer)
                    Spacer(Modifier.width(6.dp))
                    Icon(
                        Icons.Default.Close,
                        contentDescription = "Hapus lampiran",
                        modifier = Modifier
                            .size(15.dp)
                            .clickable { onSelectAttachment(null) },
                        tint = MaterialTheme.colorScheme.onSecondaryContainer
                    )
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.Bottom
            ) {
                // Detached '+' circle button
                Surface(
                    modifier = Modifier
                        .size(48.dp)
                        .clip(CircleShape)
                        .clickable { showAttachMenu = !showAttachMenu },
                    shape = CircleShape,
                    color = extended.composerSurface,
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                    shadowElevation = 2.dp
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            if (showAttachMenu) Icons.Default.Close else Icons.Default.Add,
                            contentDescription = "Menu lampiran",
                            tint = MaterialTheme.colorScheme.onSurface,
                            modifier = Modifier.size(21.dp)
                        )
                    }
                }

                // Detached dynamic growing capsule chatbox
                Surface(
                    modifier = Modifier.weight(1f),
                    shape = RoundedCornerShape(26.dp),
                    color = extended.composerSurface,
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                    shadowElevation = 2.dp
                ) {
                    Row(
                        Modifier
                            .fillMaxWidth()
                            .padding(start = 16.dp, end = 6.dp, top = 5.dp, bottom = 5.dp),
                        verticalAlignment = Alignment.Bottom
                    ) {
                        BasicTextField(
                            value = draft,
                            onValueChange = onDraft,
                            modifier = Modifier
                                .weight(1f)
                                .padding(vertical = 8.dp),
                            minLines = 1,
                            maxLines = 6,
                            cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
                            textStyle = MaterialTheme.typography.bodyMedium.copy(
                                color = MaterialTheme.colorScheme.onSurface,
                                lineHeight = 20.sp
                            ),
                            decorationBox = { innerTextField ->
                                Box(Modifier.fillMaxWidth()) {
                                    if (draft.isEmpty()) {
                                        Text(
                                            "Tanya Nawak...",
                                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                                            style = MaterialTheme.typography.bodyMedium
                                        )
                                    }
                                    innerTextField()
                                }
                            }
                        )
                        IconButton(onClick = onVoice, modifier = Modifier.size(38.dp)) {
                            Icon(Icons.Default.Mic, contentDescription = "NawakVoice", tint = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(20.dp))
                        }
                        Surface(
                            modifier = Modifier
                                .size(38.dp)
                                .clip(CircleShape)
                                .clickable {
                                    if (draft.isNotBlank()) onSend(draft.trim())
                                    else onVoice()
                                },
                            shape = CircleShape,
                            color = if (draft.isNotBlank()) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceContainerHigh
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(
                                    if (draft.isNotBlank()) Icons.AutoMirrored.Filled.Send else Icons.Default.GraphicEq,
                                    contentDescription = if (draft.isNotBlank()) "Kirim" else "NawakVoice",
                                    tint = if (draft.isNotBlank()) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun AttachOptionChip(label: String, icon: ImageVector, onClick: () -> Unit) {
    Surface(
        modifier = Modifier
            .clip(RoundedCornerShape(16.dp))
            .clickable(onClick = onClick),
        color = MaterialTheme.colorScheme.primaryContainer,
        shape = RoundedCornerShape(16.dp),
        shadowElevation = 2.dp
    ) {
        Row(Modifier.padding(horizontal = 12.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(icon, null, tint = MaterialTheme.colorScheme.onPrimaryContainer, modifier = Modifier.size(16.dp))
            Spacer(Modifier.width(6.dp))
            Text(label, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onPrimaryContainer)
        }
    }
}

@Composable
private fun SuggestionCard(icon: ImageVector, title: String, subtitle: String, onClick: () -> Unit = {}) {
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .padding(bottom = 9.dp)
            .clip(RoundedCornerShape(18.dp))
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(18.dp),
        color = MaterialTheme.colorScheme.surfaceContainerLow,
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
    ) {
        Row(Modifier.padding(15.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier
                    .size(36.dp)
                    .clip(CircleShape)
                    .background(MaterialTheme.colorScheme.primaryContainer),
                contentAlignment = Alignment.Center
            ) {
                Icon(icon, null, tint = MaterialTheme.colorScheme.onPrimaryContainer, modifier = Modifier.size(18.dp))
            }
            Spacer(Modifier.width(13.dp))
            Column(Modifier.weight(1f)) {
                Text(title, fontWeight = FontWeight.Medium, style = MaterialTheme.typography.bodyMedium)
                Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}

@Composable
private fun StudioScreen(
    projects: List<StudioProjectItem>,
    selectedProjectId: String,
    inWorkspace: Boolean,
    reducedMotion: Boolean,
    onSelectProject: (String) -> Unit,
    onCreateProject: (String, String) -> Unit
) {
    val extended = LocalNawakColors.current
    val selectedProject = projects.firstOrNull { it.id == selectedProjectId } ?: projects.first()
    var activeTab by remember { mutableStateOf(StudioInnerTab.BRIEF) }
    var showCreateDialog by remember { mutableStateOf(false) }
    var newTitle by remember { mutableStateOf("") }
    var newCategory by remember { mutableStateOf("Android App") }
    var simBuildCount by remember { mutableIntStateOf(0) }

    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp)
    ) {
        if (!inWorkspace) {
            Text("Wujudkan ide\njadi sesuatu.", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
            Text("Workspace untuk merancang project Android, website, atau game.", modifier = Modifier.padding(top = 6.dp), color = MaterialTheme.colorScheme.onSurfaceVariant)

            Spacer(Modifier.height(16.dp))
            Button(
                onClick = { showCreateDialog = true },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp),
                shape = RoundedCornerShape(18.dp)
            ) {
                Icon(Icons.Default.Add, null)
                Spacer(Modifier.width(8.dp))
                Text("Buat Project Baru")
            }

            Spacer(Modifier.height(18.dp))
            Text("Project Aktif", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
            Spacer(Modifier.height(10.dp))

            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                projects.forEach { proj ->
                    Surface(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(18.dp))
                            .clickable { onSelectProject(proj.id) },
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        shape = RoundedCornerShape(18.dp),
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                    ) {
                        Row(
                            Modifier.padding(16.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Box(
                                Modifier
                                    .size(42.dp)
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(MaterialTheme.colorScheme.tertiaryContainer),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(Icons.Default.Layers, null, tint = MaterialTheme.colorScheme.onTertiaryContainer)
                            }
                            Spacer(Modifier.width(12.dp))
                            Column(Modifier.weight(1f)) {
                                Text(proj.title, fontWeight = FontWeight.Bold)
                                Text(proj.summary, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            Icon(Icons.Default.ChevronRight, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }
        } else {
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                StudioInnerTab.entries.forEach { tab ->
                    val active = activeTab == tab
                    Surface(
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(12.dp))
                            .clickable { activeTab = tab },
                        color = if (active) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceContainerLow,
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Box(Modifier.padding(vertical = 9.dp), contentAlignment = Alignment.Center) {
                            Text(
                                tab.label,
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.SemiBold,
                                color = if (active) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            }

            Spacer(Modifier.height(12.dp))
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainerLow,
                shape = RoundedCornerShape(20.dp),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
            ) {
                AnimatedContent(
                    targetState = activeTab to selectedProject.id,
                    transitionSpec = { fadeIn(tween(if (reducedMotion) 0 else 180)) togetherWith fadeOut(tween(if (reducedMotion) 0 else 120)) },
                    label = "studio-tab"
                ) { (tab, _) ->
                    Column(Modifier.padding(16.dp)) {
                        when (tab) {
                            StudioInnerTab.FILES -> {
                                Text("Struktur File (${selectedProject.title})", fontWeight = FontWeight.SemiBold)
                                Spacer(Modifier.height(8.dp))
                                listOf("MainActivity.kt", "Theme.kt", "NawakApp.kt", "AndroidManifest.xml").forEach { f ->
                                    Row(Modifier.padding(vertical = 5.dp), verticalAlignment = Alignment.CenterVertically) {
                                        Icon(Icons.Default.Code, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(16.dp))
                                        Spacer(Modifier.width(8.dp))
                                        Text(f, style = MaterialTheme.typography.bodyMedium)
                                    }
                                }
                            }
                            StudioInnerTab.BRIEF -> {
                                Text("Brief & Rencana", fontWeight = FontWeight.SemiBold)
                                Spacer(Modifier.height(6.dp))
                                Text(selectedProject.summary, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                Spacer(Modifier.height(10.dp))
                                Text("Milestone 1: Android 17 Material You & M3 Expressive · Simulasi", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                            }
                            StudioInnerTab.PREVIEW -> {
                                Text("Demo Build Preview", fontWeight = FontWeight.SemiBold)
                                Spacer(Modifier.height(6.dp))
                                Text("Simulasi pratinjau berjalan #${simBuildCount + 1} untuk ${selectedProject.title}.", style = MaterialTheme.typography.bodyMedium)
                                Spacer(Modifier.height(10.dp))
                                FilledTonalButton(onClick = { simBuildCount++ }) {
                                    Icon(Icons.Default.PlayArrow, null, modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text("Jalankan Simulasi Build")
                                }
                                Spacer(Modifier.height(6.dp))
                                Text(
                                    "Demo build — kompilasi APK rilis dilakukan melalui CI workflow.",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = extended.warning
                                )
                            }
                            StudioInnerTab.ACTIVITY -> {
                                Text("Riwayat Aktivitas", fontWeight = FontWeight.SemiBold)
                                Spacer(Modifier.height(6.dp))
                                Text("• Workspace ${selectedProject.title} siap dilanjutkan (${selectedProject.category}).", style = MaterialTheme.typography.bodySmall)
                            }
                        }
                    }
                }
            }
        }
    }

    if (showCreateDialog) {
        AlertDialog(
            onDismissRequest = { showCreateDialog = false },
            title = { Text("Buat Project Baru") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = newTitle,
                        onValueChange = { newTitle = it },
                        label = { Text("Nama project") },
                        singleLine = true
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf("Android", "Web", "Game").forEach { cat ->
                            val picked = newCategory == cat
                            FilledTonalButton(onClick = { newCategory = cat }) {
                                Text(if (picked) "✓ $cat" else cat, style = MaterialTheme.typography.labelSmall)
                            }
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        if (newTitle.isNotBlank()) {
                            onCreateProject(newTitle, newCategory)
                            newTitle = ""
                            showCreateDialog = false
                        }
                    }
                ) { Text("Buat") }
            },
            dismissButton = {
                TextButton(onClick = { showCreateDialog = false }) { Text("Batal") }
            }
        )
    }
}

@Composable
private fun VoiceScreen(
    reducedMotion: Boolean,
    onSendToChat: (String) -> Unit,
    onSendToStudio: () -> Unit
) {
    var voiceState by remember { mutableStateOf(VoiceSessionState.IDLE) }
    var transcript by remember { mutableStateOf("Ketuk mikrofon atau orb untuk menguji interaksi NawakVoice.") }

    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        VoiceOrb(
            state = voiceState,
            reducedMotion = reducedMotion,
            modifier = Modifier
                .size(210.dp)
                .clickable {
                    voiceState = when (voiceState) {
                        VoiceSessionState.IDLE -> VoiceSessionState.LISTENING
                        VoiceSessionState.LISTENING -> VoiceSessionState.SPEAKING
                        VoiceSessionState.SPEAKING -> VoiceSessionState.PAUSED
                        VoiceSessionState.PAUSED -> VoiceSessionState.IDLE
                    }
                    transcript = when (voiceState) {
                        VoiceSessionState.LISTENING -> "“Buatkan rencana fitur aplikasi Android minggu ini...”"
                        VoiceSessionState.SPEAKING -> "“Siap! Nawak telah menyiapkan ringkasan milestone.”"
                        VoiceSessionState.PAUSED -> "Sesi suara dijeda."
                        VoiceSessionState.IDLE -> "Ketuk mikrofon atau orb untuk menguji interaksi NawakVoice."
                    }
                }
        )

        Spacer(Modifier.height(22.dp))
        Text(voiceState.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
        Spacer(Modifier.height(6.dp))
        Text(
            transcript,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            style = MaterialTheme.typography.bodyMedium,
            textAlign = TextAlign.Center
        )

        Spacer(Modifier.height(22.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
            FilledIconButton(
                onClick = {
                    voiceState = if (voiceState == VoiceSessionState.LISTENING) VoiceSessionState.SPEAKING else VoiceSessionState.LISTENING
                    transcript = if (voiceState == VoiceSessionState.LISTENING) {
                        "Mendengarkan input suara simulasi..."
                    } else {
                        "NawakVoice merespons selaras dengan tema Material You aktif."
                    }
                },
                modifier = Modifier.size(64.dp),
                shape = CircleShape,
                colors = IconButtonDefaults.filledIconButtonColors(
                    containerColor = MaterialTheme.colorScheme.primary,
                    contentColor = MaterialTheme.colorScheme.onPrimary
                )
            ) {
                Icon(
                    if (voiceState == VoiceSessionState.LISTENING) Icons.Default.Pause else Icons.Default.Mic,
                    contentDescription = "Mulai atau jeda NawakVoice",
                    modifier = Modifier.size(28.dp)
                )
            }

            if (voiceState != VoiceSessionState.IDLE) {
                OutlinedButton(
                    onClick = {
                        voiceState = VoiceSessionState.IDLE
                        transcript = "Ketuk mikrofon atau orb untuk menguji interaksi NawakVoice."
                    },
                    shape = RoundedCornerShape(18.dp)
                ) {
                    Icon(Icons.Default.Refresh, null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Reset")
                }
            }
        }

        Spacer(Modifier.height(18.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilledTonalButton(onClick = { onSendToChat("Lanjutkan hasil transkrip NawakVoice: $transcript") }) {
                Text("Kirim ke Ngobrol", style = MaterialTheme.typography.labelMedium)
            }
            OutlinedButton(onClick = onSendToStudio) {
                Text("Buka Studio", style = MaterialTheme.typography.labelMedium)
            }
        }
    }
}

@Composable
private fun VoiceOrb(
    state: VoiceSessionState,
    reducedMotion: Boolean,
    modifier: Modifier = Modifier
) {
    val extended = LocalNawakColors.current
    val transition = rememberInfiniteTransition(label = "voice-orb")
    val pulse by transition.animateFloat(
        initialValue = 0.94f,
        targetValue = when (state) {
            VoiceSessionState.LISTENING -> 1.09f
            VoiceSessionState.SPEAKING -> 1.06f
            else -> 1.01f
        },
        animationSpec = infiniteRepeatable(
            tween(
                durationMillis = if (reducedMotion) 4000 else if (state == VoiceSessionState.LISTENING) 1100 else 2200,
                easing = FastOutSlowInEasing
            ),
            RepeatMode.Reverse
        ),
        label = "pulse"
    )

    val animatedBase by animateColorAsState(extended.voiceOrbBase, tween(300), label = "orb-base")
    val animatedHighlight by animateColorAsState(extended.voiceOrbHighlight, tween(300), label = "orb-hi")
    val animatedRibbon by animateColorAsState(extended.voiceOrbRibbon, tween(300), label = "orb-rib")

    Canvas(modifier) {
        val center = Offset(size.width / 2, size.height / 2)
        val scale = if (reducedMotion) 1f else pulse
        val radius = size.minDimension * 0.35f * scale

        drawCircle(
            color = extended.voiceOrbGlow,
            radius = radius * 1.55f,
            center = center
        )
        drawCircle(
            brush = Brush.radialGradient(
                listOf(animatedHighlight, animatedBase, animatedRibbon, Color.Transparent),
                center = center,
                radius = radius * 1.32f
            ),
            radius = radius,
            center = center
        )
        drawCircle(
            brush = Brush.radialGradient(
                listOf(animatedRibbon.copy(alpha = 0.85f), animatedBase.copy(alpha = 0.92f)),
                center = center + Offset(radius * 0.16f, radius * 0.16f),
                radius = radius * 0.88f
            ),
            radius = radius * 0.66f,
            center = center
        )
        drawCircle(
            color = animatedHighlight.copy(alpha = 0.32f),
            radius = size.minDimension * 0.46f,
            center = center,
            style = Stroke(width = 1.5.dp.toPx())
        )
    }
}

@Composable
private fun LibraryScreen(
    items: List<LibrarySavedItem>,
    onDelete: (String) -> Unit,
    onTryInChat: (LibrarySavedItem) -> Unit
) {
    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Text("Artifact, dokumen, dan cuplikan kode tersimpan lokal.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        items.forEach { item ->
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .clickable { onTryInChat(item) },
                shape = RoundedCornerShape(18.dp),
                color = MaterialTheme.colorScheme.surfaceContainerLow,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
            ) {
                Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Default.Description, null, tint = MaterialTheme.colorScheme.primary)
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text(item.title, fontWeight = FontWeight.SemiBold)
                        Text("${item.category} · ${item.preview}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 2, overflow = TextOverflow.Ellipsis)
                    }
                    IconButton(onClick = { onDelete(item.id) }) {
                        Icon(Icons.Default.DeleteOutline, contentDescription = "Hapus", tint = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
        }
    }
}

@Composable
private fun SkillsScreen(onTryInChat: (String) -> Unit) {
    val groups = remember {
        listOf(
            "Everyday" to listOf(
                "Writing assistant" to "Draft email, ringkas dokumen, dan susun ide rapi.",
                "PDF & documents" to "Buat dan rapikan struktur dokumen kerja.",
                "Research" to "Kumpulkan poin penting dan ringkasan terstruktur.",
                "Translator" to "Terjemahkan teks dengan menjaga konteks."
            ),
            "Creative" to listOf(
                "Image creator" to "Ubah prompt menjadi arahan visual.",
                "Presentation maker" to "Susun outline presentasi yang jernih."
            ),
            "Developer" to listOf(
                "Android app builder" to "Rancang, bangun, dan uji UI Android Compose.",
                "Website builder" to "Bangun antarmuka website modern & responsif.",
                "Debug & QA" to "Periksa kode, tata letak, dan konsistensi komponen."
            )
        )
    }
    var search by remember { mutableStateOf("") }
    var activeSkill by remember { mutableStateOf<Pair<String, String>?>(null) }

    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp)
    ) {
        Text("Skills that get work done", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        Text("Kemampuan siap pakai untuk NawakNgobrol dan NawakStudio.", modifier = Modifier.padding(top = 4.dp), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.height(14.dp))
        OutlinedTextField(
            value = search,
            onValueChange = { search = it },
            placeholder = { Text("Cari skill...") },
            singleLine = true,
            leadingIcon = { Icon(Icons.Default.Search, null) },
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp)
        )
        Spacer(Modifier.height(16.dp))

        groups.forEach { (groupName, list) ->
            val filtered = list.filter { it.first.contains(search, ignoreCase = true) || it.second.contains(search, ignoreCase = true) }
            if (filtered.isNotEmpty()) {
                Text(groupName, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.primary)
                Spacer(Modifier.height(8.dp))
                filtered.forEach { skill ->
                    SuggestionCard(Icons.Default.AutoAwesome, skill.first, skill.second) {
                        activeSkill = skill
                    }
                }
                Spacer(Modifier.height(10.dp))
            }
        }
    }

    activeSkill?.let { skill ->
        AlertDialog(
            onDismissRequest = { activeSkill = null },
            title = { Text(skill.first) },
            text = { Text("${skill.second}\n\nKetuk Gunakan untuk langsung mencoba skill ini di NawakNgobrol.") },
            confirmButton = {
                TextButton(onClick = {
                    val prompt = "Gunakan skill ${skill.first}: ${skill.second}"
                    activeSkill = null
                    onTryInChat(prompt)
                }) { Text("Gunakan di Ngobrol") }
            },
            dismissButton = {
                TextButton(onClick = { activeSkill = null }) { Text("Tutup") }
            }
        )
    }
}

@Composable
private fun TasksScreen(
    tasks: List<AgentTaskItem>,
    onApprove: (String) -> Unit,
    onCancel: (String) -> Unit
) {
    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Text("Konteks Tugas Terpadu (Voice · Ngobrol · Studio)", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        tasks.forEach { tk ->
            Surface(
                shape = RoundedCornerShape(18.dp),
                color = MaterialTheme.colorScheme.surfaceContainerLow,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
            ) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Text(tk.title, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                        Surface(
                            shape = CircleShape,
                            color = MaterialTheme.colorScheme.secondaryContainer
                        ) {
                            Text(tk.status, style = MaterialTheme.typography.labelSmall, modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp), color = MaterialTheme.colorScheme.onSecondaryContainer)
                        }
                    }
                    Text("${tk.surface} · ${tk.summary}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    if (tk.status == "Waiting for approval" || tk.status == "Queued") {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            FilledTonalButton(onClick = { onApprove(tk.id) }) { Text("Setujui") }
                            OutlinedButton(onClick = { onCancel(tk.id) }) { Text("Batalkan") }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun HistoryScreen(
    threads: List<ConversationThread>,
    onOpenThread: (String) -> Unit,
    onDeleteThread: (String) -> Unit
) {
    var query by remember { mutableStateOf("") }
    val filtered = remember(threads, query) {
        val q = query.trim().lowercase()
        if (q.isEmpty()) threads else threads.filter { it.title.lowercase().contains(q) || it.previewPrompt.lowercase().contains(q) }
    }
    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            placeholder = { Text("Cari riwayat percakapan...") },
            singleLine = true,
            leadingIcon = { Icon(Icons.Default.Search, null) },
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp)
        )
        filtered.forEach { conv ->
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .clickable { onOpenThread(conv.id) },
                shape = RoundedCornerShape(18.dp),
                color = MaterialTheme.colorScheme.surfaceContainerLow,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
            ) {
                Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Default.Edit, null, tint = MaterialTheme.colorScheme.primary)
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text(conv.title, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text(conv.previewPrompt, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                    IconButton(onClick = { onDeleteThread(conv.id) }) {
                        Icon(Icons.Default.DeleteOutline, contentDescription = "Hapus", tint = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
        }
    }
}

@Composable
private fun ProfileScreen(
    prefs: NawakUserPrefs,
    conversationCount: Int,
    projectCount: Int,
    onUpdatePrefs: (NawakUserPrefs) -> Unit,
    onOpenPersonalization: () -> Unit
) {
    val displayName = prefs.nickname.ifBlank { "Nawak" }
    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Surface(
            shape = RoundedCornerShape(24.dp),
            color = MaterialTheme.colorScheme.surfaceContainerLow,
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
        ) {
            Row(Modifier.padding(18.dp), verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier
                        .size(56.dp)
                        .clip(CircleShape)
                        .background(MaterialTheme.colorScheme.primary),
                    contentAlignment = Alignment.Center
                ) {
                    Text(displayName.first().uppercaseChar().toString(), color = MaterialTheme.colorScheme.onPrimary, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                }
                Spacer(Modifier.width(14.dp))
                Column(Modifier.weight(1f)) {
                    Text(displayName, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    Text("Pengguna Lokal · $conversationCount Obrolan · $projectCount Project", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }

        OutlinedTextField(
            value = prefs.nickname,
            onValueChange = { onUpdatePrefs(prefs.copy(nickname = it)) },
            label = { Text("Nama panggilan") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp)
        )

        FilledTonalButton(onClick = onOpenPersonalization, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(16.dp)) {
            Icon(Icons.Default.Palette, null)
            Spacer(Modifier.width(8.dp))
            Text("Buka Personalisasi & Material You")
        }
    }
}

@Composable
private fun SettingsScreen(
    prefs: NawakUserPrefs,
    subPage: SettingsSubPage,
    onSubPage: (SettingsSubPage) -> Unit,
    onUpdatePrefs: (NawakUserPrefs) -> Unit,
    onReplayOnboarding: () -> Unit,
    onOpenUpdateDialog: () -> Unit
) {
    val extended = LocalNawakColors.current

    when (subPage) {
        SettingsSubPage.ROOT -> {
            Column(
                Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 18.dp, vertical = 12.dp)
            ) {
                Surface(
                    color = MaterialTheme.colorScheme.surfaceContainerLow,
                    shape = RoundedCornerShape(22.dp),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                ) {
                    Column {
                        SettingsActionRow(
                            "Personalization",
                            "${prefs.themeMode.label} · ${prefs.palette.label} · ${prefs.iconVariant}",
                            Icons.Default.Palette
                        ) { onSubPage(SettingsSubPage.THEME) }
                        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                        SettingsActionRow(
                            "Account & Profile",
                            prefs.nickname.ifBlank { "Pengguna Lokal" },
                            Icons.Default.Person
                        ) { onSubPage(SettingsSubPage.ACCOUNT) }
                        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                        SettingsActionRow(
                            "App Language",
                            if (prefs.language == "id") "Bahasa Indonesia" else "English",
                            Icons.Default.Language
                        ) { onSubPage(SettingsSubPage.LANGUAGE) }
                        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                        SettingsActionRow(
                            "Ikon Aplikasi",
                            prefs.iconVariant,
                            Icons.Default.Apps
                        ) { onSubPage(SettingsSubPage.ICON) }
                        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                        SettingsActionRow(
                            "Voice Preferences",
                            "${prefs.preferredVoice} (${"%.1f".format(java.util.Locale.US, prefs.speechRate)}x)",
                            Icons.Default.Mic
                        ) { onSubPage(SettingsSubPage.VOICE) }
                        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                        SettingsActionRow(
                            "Notifications",
                            if (prefs.notificationsEnabled) "Aktif (Simulasi)" else "Nonaktif",
                            Icons.Default.Notifications
                        ) { onSubPage(SettingsSubPage.NOTIFICATIONS) }
                        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                        SettingsActionRow(
                            "Data Controls",
                            "Preferensi & memori lokal",
                            Icons.Default.Storage
                        ) { onSubPage(SettingsSubPage.DATA) }
                        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                        SettingsActionRow(
                            "Privacy & Permissions",
                            "Kontrol izin perangkat",
                            Icons.Default.Shield
                        ) { onSubPage(SettingsSubPage.PRIVACY) }
                        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                        SettingsActionRow(
                            "Connected Services",
                            "Semua layanan belum terhubung",
                            Icons.Default.Link
                        ) { onSubPage(SettingsSubPage.CONNECTED) }
                        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                        SettingsActionRow(
                            "About NawakAi",
                            "v0.5.0-beta · Android 17 (SDK 37)",
                            Icons.Default.Info
                        ) { onSubPage(SettingsSubPage.ABOUT) }
                    }
                }

                Spacer(Modifier.height(14.dp))
                Surface(
                    color = MaterialTheme.colorScheme.surfaceContainerLow,
                    shape = RoundedCornerShape(22.dp),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                ) {
                    Column(Modifier.padding(16.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            NawakMark(Modifier.size(44.dp))
                            Spacer(Modifier.width(12.dp))
                            Column(Modifier.weight(1f)) {
                                Text("NawakAi vNext", fontWeight = FontWeight.Bold)
                                Text("v0.5.0-beta · Android 17 (SDK 37)", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                        Spacer(Modifier.height(12.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            FilledTonalButton(onClick = onOpenUpdateDialog, modifier = Modifier.weight(1f)) {
                                Text("Check for updates")
                            }
                            OutlinedButton(onClick = onReplayOnboarding) {
                                Text("Onboarding")
                            }
                        }
                    }
                }
                Spacer(Modifier.height(20.dp))
            }
        }

        SettingsSubPage.THEME -> {
            Column(
                Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(18.dp)
            ) {
                Surface(
                    color = MaterialTheme.colorScheme.surfaceContainerLow,
                    shape = RoundedCornerShape(22.dp),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                ) {
                    Column(Modifier.padding(16.dp)) {
                        Text("Appearance", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                        Text("Pilih tampilan terang, gelap, atau ikuti tema sistem perangkat.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Spacer(Modifier.height(12.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                            NawakThemeMode.entries.forEach { mode ->
                                val selected = prefs.themeMode == mode
                                Surface(
                                    modifier = Modifier
                                        .weight(1f)
                                        .clip(RoundedCornerShape(16.dp))
                                        .clickable { onUpdatePrefs(prefs.copy(themeMode = mode)) },
                                    shape = RoundedCornerShape(16.dp),
                                    color = if (selected) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainer,
                                    border = BorderStroke(1.5.dp, if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant)
                                ) {
                                    Box(Modifier.padding(vertical = 12.dp), contentAlignment = Alignment.Center) {
                                        Text(
                                            mode.label,
                                            fontWeight = FontWeight.SemiBold,
                                            style = MaterialTheme.typography.labelLarge,
                                            color = if (selected) MaterialTheme.colorScheme.onPrimaryContainer else MaterialTheme.colorScheme.onSurface
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                Spacer(Modifier.height(14.dp))
                Surface(
                    color = MaterialTheme.colorScheme.surfaceContainerLow,
                    shape = RoundedCornerShape(22.dp),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                ) {
                    Column(Modifier.padding(16.dp)) {
                        Text("Tema & Palet Aplikasi", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                        Spacer(Modifier.height(4.dp))
                        Text("Setiap palet mengadaptasi background, permukaan, tombol, chat, Studio, dan Voice.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Spacer(Modifier.height(12.dp))
                        NawakPalette.entries.forEach { palette ->
                            val selected = prefs.palette == palette
                            Surface(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(bottom = 8.dp)
                                    .clip(RoundedCornerShape(18.dp))
                                    .clickable {
                                        onUpdatePrefs(prefs.copy(palette = palette, dynamicColor = palette == NawakPalette.MATERIAL_YOU))
                                    },
                                shape = RoundedCornerShape(18.dp),
                                color = if (selected) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainer,
                                border = BorderStroke(
                                    if (selected) 1.5.dp else 1.dp,
                                    if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant
                                )
                            ) {
                                Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                                    Row(horizontalArrangement = Arrangement.spacedBy((-6).dp)) {
                                        palette.swatchColors.take(4).forEach { hex ->
                                            Box(Modifier.size(22.dp).clip(CircleShape).background(hex))
                                        }
                                    }
                                    Spacer(Modifier.width(12.dp))
                                    Column(Modifier.weight(1f)) {
                                        Text(palette.label, fontWeight = FontWeight.SemiBold)
                                        Text(palette.subtitle, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    }
                                    if (selected) Icon(Icons.Default.Check, null, tint = MaterialTheme.colorScheme.primary)
                                }
                            }
                        }

                        if (prefs.dynamicColor || prefs.palette == NawakPalette.MATERIAL_YOU) {
                            Spacer(Modifier.height(8.dp))
                            Text("Warna Wallpaper Seed (Material You · Android 17)", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Spacer(Modifier.height(8.dp))
                            Row(
                                modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                MaterialYouSeedPresets.forEach { preset ->
                                    val activeSeed = prefs.dynamicSeedHex.equals(preset.hex, ignoreCase = true)
                                    Surface(
                                        modifier = Modifier
                                            .clip(CircleShape)
                                            .clickable { onUpdatePrefs(prefs.copy(dynamicSeedHex = preset.hex, palette = NawakPalette.MATERIAL_YOU, dynamicColor = true)) },
                                        shape = CircleShape,
                                        color = if (activeSeed) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainer,
                                        border = BorderStroke(1.dp, if (activeSeed) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant)
                                    ) {
                                        Row(Modifier.padding(horizontal = 10.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                                            Box(Modifier.size(12.dp).clip(CircleShape).background(preset.color))
                                            Spacer(Modifier.width(6.dp))
                                            Text(preset.label, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Medium)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                Spacer(Modifier.height(14.dp))
                Surface(
                    color = MaterialTheme.colorScheme.surfaceContainerLow,
                    shape = RoundedCornerShape(22.dp),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                ) {
                    Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text("Kurangi Animasi (Reduced Motion)", fontWeight = FontWeight.SemiBold)
                            Text("Mematikan animasi transisi berat.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        Switch(checked = prefs.reducedMotion, onCheckedChange = { onUpdatePrefs(prefs.copy(reducedMotion = it)) })
                    }
                }
                Spacer(Modifier.height(20.dp))
            }
        }

        SettingsSubPage.ACCOUNT -> {
            Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                OutlinedTextField(
                    value = prefs.nickname,
                    onValueChange = { onUpdatePrefs(prefs.copy(nickname = it)) },
                    label = { Text("Nama panggilan") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(16.dp)
                )
                Text("Preferensi nama tersimpan lokal di perangkat.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }

        SettingsSubPage.ICON -> {
            val variants = listOf("Default Master", "Sky Mist", "Slate Obsidian", "Twilight Orchid", "Elan Burgundy", "Fae Opal Glass")
            Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp)) {
                variants.forEach { variant ->
                    val picked = prefs.iconVariant == variant
                    Surface(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(bottom = 8.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .clickable { onUpdatePrefs(prefs.copy(iconVariant = variant)) },
                        shape = RoundedCornerShape(16.dp),
                        color = if (picked) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainerLow,
                        border = BorderStroke(1.dp, if (picked) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant)
                    ) {
                        Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                            NawakMark(Modifier.size(40.dp))
                            Spacer(Modifier.width(12.dp))
                            Text(variant, modifier = Modifier.weight(1f), fontWeight = FontWeight.Medium)
                            if (picked) Icon(Icons.Default.Check, null, tint = MaterialTheme.colorScheme.primary)
                        }
                    }
                }
            }
        }

        SettingsSubPage.LANGUAGE -> {
            Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp)) {
                listOf("id" to "Bahasa Indonesia", "en" to "English").forEach { (code, name) ->
                    val picked = prefs.language == code
                    Surface(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(bottom = 8.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .clickable { onUpdatePrefs(prefs.copy(language = code)) },
                        shape = RoundedCornerShape(16.dp),
                        color = if (picked) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainerLow,
                        border = BorderStroke(1.dp, if (picked) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant)
                    ) {
                        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                            Text(name, modifier = Modifier.weight(1f), fontWeight = FontWeight.Medium)
                            if (picked) Icon(Icons.Default.Check, null, tint = MaterialTheme.colorScheme.primary)
                        }
                    }
                }
            }
        }

        SettingsSubPage.VOICE -> {
            Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text("Gaya Suara NawakVoice", fontWeight = FontWeight.Bold)
                listOf("Nawak Warm", "Nawak Clear", "Nawak Studio").forEach { v ->
                    val picked = prefs.preferredVoice == v
                    Surface(
                        modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).clickable { onUpdatePrefs(prefs.copy(preferredVoice = v)) },
                        color = if (picked) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainerLow,
                        border = BorderStroke(1.dp, if (picked) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant)
                    ) {
                        Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                            Text(v, modifier = Modifier.weight(1f), fontWeight = FontWeight.Medium)
                            if (picked) Icon(Icons.Default.Check, null, tint = MaterialTheme.colorScheme.primary)
                        }
                    }
                }
                Text("Kecepatan bicara: ${"%.1f".format(java.util.Locale.US, prefs.speechRate)}x", fontWeight = FontWeight.Medium)
                Slider(value = prefs.speechRate, onValueChange = { onUpdatePrefs(prefs.copy(speechRate = it)) }, valueRange = 0.7f..1.4f)
            }
        }

        SettingsSubPage.NOTIFICATIONS -> {
            Column(Modifier.fillMaxSize().padding(20.dp)) {
                Surface(shape = RoundedCornerShape(18.dp), color = MaterialTheme.colorScheme.surfaceContainerLow, border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)) {
                    Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text("Notifikasi Tugas & Ringkasan", fontWeight = FontWeight.SemiBold)
                            Text("Status simulasi lokal pada perangkat.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        Switch(checked = prefs.notificationsEnabled, onCheckedChange = { onUpdatePrefs(prefs.copy(notificationsEnabled = it)) })
                    }
                }
            }
        }

        SettingsSubPage.DATA -> {
            Column(Modifier.fillMaxSize().padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Surface(shape = RoundedCornerShape(18.dp), color = MaterialTheme.colorScheme.surfaceContainerLow, border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)) {
                    Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text("Memory Personal Lokal", fontWeight = FontWeight.SemiBold)
                            Text("Menyesuaikan rekomendasi prompt secara lokal.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        Switch(checked = prefs.memoryEnabled, onCheckedChange = { onUpdatePrefs(prefs.copy(memoryEnabled = it)) })
                    }
                }
                OutlinedButton(
                    onClick = { onUpdatePrefs(prefs.copy(habitCategoryScores = emptyMap(), habitLastClickedIds = emptyList(), habitInteractionCount = 0)) },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Reset Cache Rekomendasi")
                }
            }
        }

        SettingsSubPage.PRIVACY -> {
            Column(Modifier.fillMaxSize().padding(20.dp)) {
                Text("NawakAi menjaga seluruh data uji pada penyimpanan lokal perangkat dan hanya meminta izin mikrofon atau notifikasi saat fitur terkait digunakan.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }

        SettingsSubPage.CONNECTED -> {
            Column(Modifier.fillMaxSize().padding(20.dp)) {
                Text("Semua layanan cloud/eksternal belum terhubung pada versi Phase 1 Beta.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }

        SettingsSubPage.ABOUT -> {
            Column(
                Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(20.dp)
            ) {
                NawakMark(Modifier.size(64.dp))
                Spacer(Modifier.height(14.dp))
                Text("NawakAi vNext", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                Text("v0.5.0-beta · Android 17 (SDK 37) · Material 3 Expressive", color = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(Modifier.height(16.dp))
                Text(
                    "Rilis 0.5.0-beta menyelaraskan tampilan 100% antara Preview, Web, dan Android APK dengan Material You dinamis Android 17, drawer ChatGPT-style transparan, floating composer dinamis, serta navigasi Back penuh.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}

@Composable
private fun SettingsActionRow(
    title: String,
    subtitle: String,
    icon: ImageVector,
    onClick: () -> Unit
) {
    Row(
        Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(horizontal = 16.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(icon, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(22.dp))
        Spacer(Modifier.width(14.dp))
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Medium)
            Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Icon(Icons.Default.ChevronRight, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun NawakMark(modifier: Modifier = Modifier) {
    Image(
        painter = painterResource(id = R.drawable.ic_nawak_launcher),
        contentDescription = "NawakAi",
        modifier = modifier.clip(RoundedCornerShape(14.dp)),
        contentScale = ContentScale.Crop
    )
}
