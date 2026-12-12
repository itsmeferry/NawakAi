package com.nawakai.fsw.ui

import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.Chat
import androidx.compose.material.icons.automirrored.outlined.HelpOutline
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.ChatBubbleOutline
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.EditNote
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.GridView
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Layers
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.outlined.Menu
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.PushPin
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.SystemUpdate
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberDrawerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.nawakai.fsw.BuildConfig
import com.nawakai.fsw.data.AgentEvent
import com.nawakai.fsw.data.AppUpdateInfo
import com.nawakai.fsw.data.ArtifactSummary
import com.nawakai.fsw.data.AttachmentItem
import com.nawakai.fsw.data.ChatMessage
import com.nawakai.fsw.data.Conversation
import com.nawakai.fsw.data.LibraryItem
import com.nawakai.fsw.data.NawakDemoSeed
import com.nawakai.fsw.data.NawakIntentRouter
import com.nawakai.fsw.data.NawakPreferencesStore
import com.nawakai.fsw.data.NawakRecommendationEngine
import com.nawakai.fsw.data.NawakRoute
import com.nawakai.fsw.data.NawakStateStore
import com.nawakai.fsw.data.NawakUserPrefs
import com.nawakai.fsw.data.PersistedAppState
import com.nawakai.fsw.data.PlanStep
import com.nawakai.fsw.data.RoutingResult
import com.nawakai.fsw.data.SettingsSection
import com.nawakai.fsw.data.SharedTask
import com.nawakai.fsw.data.StudioProject
import com.nawakai.fsw.data.ThinkingStep
import com.nawakai.fsw.peripherals.NawakFileHelper
import com.nawakai.fsw.peripherals.NawakNotificationHelper
import com.nawakai.fsw.peripherals.NawakSpeechController
import com.nawakai.fsw.peripherals.NawakUpdater
import com.nawakai.fsw.ui.components.NawakAppIcon
import com.nawakai.fsw.ui.components.NawakArtifactPreviewSheet
import com.nawakai.fsw.ui.theme.LocalNawakColors
import com.nawakai.fsw.ui.theme.NawakThemeMode
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.io.File

private data class DrawerNavItem(
    val route: NawakRoute,
    val label: String,
    val icon: ImageVector,
    val badge: String? = null
)

@Composable
fun NawakApp(
    prefs: NawakUserPrefs,
    onUpdatePrefs: (NawakUserPrefs) -> Unit,
    onReplayOnboarding: () -> Unit,
    openUpdaterSignal: Int = 0
) {
    val cs = MaterialTheme.colorScheme
    val ext = LocalNawakColors.current
    val ctx = LocalContext.current
    val clipboard = LocalClipboardManager.current
    val scope = rememberCoroutineScope()

    val stateStore = remember { NawakStateStore(ctx) }
    val initialState = remember { stateStore.load(prefs.saveLocalHistory) }

    var route by remember { mutableStateOf(NawakRoute.HOME) }
    val routeHistory = remember { mutableStateListOf<NawakRoute>() }
    var settingsSection by remember { mutableStateOf(SettingsSection.PERSONALIZATION) }
    var studioViewMode by remember { mutableStateOf("list") } // "list" | "workspace"

    var conversations by remember { mutableStateOf(initialState.conversations) }
    var activeConversationId by remember { mutableStateOf(initialState.activeConversationId) }
    var projects by remember { mutableStateOf(initialState.projects) }
    var activeProjectId by remember { mutableStateOf(initialState.activeProjectId) }
    var tasks by remember { mutableStateOf(initialState.tasks) }
    var activeTaskId by remember { mutableStateOf(initialState.activeTaskId) }
    var library by remember { mutableStateOf(initialState.library) }

    var draftComposerText by remember { mutableStateOf("") }
    var activeToolMode by remember { mutableStateOf<String?>(null) }
    var isGeneratingReply by remember { mutableStateOf(false) }
    var liveThinkingSteps by remember { mutableStateOf<List<ThinkingStep>>(emptyList()) }
    var activeThinkingStepIndex by remember { mutableIntStateOf(0) }
    var generationJob by remember { mutableStateOf<Job?>(null) }

    var updateInfo by remember { mutableStateOf<AppUpdateInfo?>(null) }
    var isCheckingUpdate by remember { mutableStateOf(false) }
    var updateStatusLabel by remember { mutableStateOf("Siap memeriksa rilis terbaru") }
    var updaterDialogOpen by remember { mutableStateOf(false) }
    var updateBannerDismissed by remember { mutableStateOf(false) }
    var isDownloadingApk by remember { mutableStateOf(false) }
    var downloadFraction by remember { mutableFloatStateOf(0f) }
    var downloadedBytes by remember { mutableLongStateOf(0L) }
    var totalApkBytes by remember { mutableLongStateOf(0L) }
    var downloadedApkFile by remember { mutableStateOf<File?>(null) }
    var pendingInstallFile by remember { mutableStateOf<File?>(null) }

    var previewArtifact by remember { mutableStateOf<ArtifactSummary?>(null) }
    var speakingMessageId by remember { mutableStateOf<String?>(null) }
    var drawerSearchOpen by remember { mutableStateOf(false) }
    var drawerSearchQuery by remember { mutableStateOf("") }
    var accountPopoverOpen by remember { mutableStateOf(false) }

    val drawerState = rememberDrawerState(DrawerValue.Closed)
    val snackbarHostState = remember { SnackbarHostState() }

    val speechController = remember {
        NawakSpeechController(ctx) { activeUtterance ->
            speakingMessageId = activeUtterance
        }
    }

    DisposableEffect(Unit) {
        onDispose {
            speechController.release()
        }
    }

    // Auto-persist workspace state when local history is enabled
    LaunchedEffect(
        conversations,
        activeConversationId,
        projects,
        activeProjectId,
        tasks,
        activeTaskId,
        library,
        prefs.saveLocalHistory
    ) {
        if (prefs.saveLocalHistory) {
            stateStore.save(
                PersistedAppState(
                    conversations = conversations,
                    activeConversationId = activeConversationId,
                    projects = projects,
                    activeProjectId = activeProjectId,
                    tasks = tasks,
                    activeTaskId = activeTaskId,
                    library = library
                )
            )
        }
    }

    fun showToast(msg: String) {
        scope.launch {
            snackbarHostState.currentSnackbarData?.dismiss()
            snackbarHostState.showSnackbar(msg)
        }
    }

    val unknownSourcesLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) {
        val file = pendingInstallFile
        if (file != null && file.exists() && NawakUpdater.canInstallPackages(ctx)) {
            pendingInstallFile = null
            try {
                ctx.startActivity(NawakUpdater.buildInstallApkIntent(ctx, file))
            } catch (_: Throwable) {
                showToast("Gagal membuka installer APK.")
            }
        }
    }

    fun checkForUpdates(manual: Boolean) {
        if (isCheckingUpdate) return
        scope.launch {
            isCheckingUpdate = true
            updateStatusLabel = "Memeriksa rilis terbaru..."
            val res = NawakUpdater.fetchLatestRelease()
            isCheckingUpdate = false
            res.onSuccess { info ->
                updateInfo = info
                if (info.isNewer) {
                    updateStatusLabel = "Pembaruan v${info.latestVersion} tersedia"
                    updateBannerDismissed = false
                    NawakUpdater.postUpdateNotification(ctx, info, prefs)
                    if (manual) updaterDialogOpen = true
                } else {
                    updateStatusLabel = "Sudah memakai versi terbaru (v${NawakUpdater.currentVersion()})"
                    if (manual) showToast("NawakAi v${NawakUpdater.currentVersion()} sudah paling baru.")
                }
            }.onFailure { err ->
                updateStatusLabel = "Gagal cek rilis: ${err.message ?: "periksa koneksi"}"
                if (manual) showToast(updateStatusLabel)
            }
        }
    }

    LaunchedEffect(prefs.autoCheckUpdates) {
        if (prefs.autoCheckUpdates && updateInfo == null) {
            delay(1400L)
            checkForUpdates(manual = false)
        }
    }

    LaunchedEffect(openUpdaterSignal) {
        if (openUpdaterSignal > 0) {
            updaterDialogOpen = true
            if (updateInfo == null) {
                checkForUpdates(manual = false)
            }
        }
    }

    fun navigateTo(next: NawakRoute, section: SettingsSection? = null) {
        if (section != null) settingsSection = section
        if (next != route) {
            routeHistory.add(route)
            if (routeHistory.size > 16) routeHistory.removeAt(0)
            route = next
        }
        scope.launch { drawerState.close() }
        accountPopoverOpen = false
    }

    fun goBack(): Boolean {
        if (previewArtifact != null) {
            previewArtifact = null
            return true
        }
        if (accountPopoverOpen) {
            accountPopoverOpen = false
            return true
        }
        if (drawerState.isOpen) {
            scope.launch { drawerState.close() }
            return true
        }
        if (route == NawakRoute.SETTINGS_DETAIL) {
            route = NawakRoute.SETTINGS
            return true
        }
        if (route == NawakRoute.STUDIO && studioViewMode == "workspace") {
            studioViewMode = "list"
            return true
        }
        if (route != NawakRoute.HOME) {
            val prev = if (routeHistory.isNotEmpty()) routeHistory.removeAt(routeHistory.lastIndex) else NawakRoute.HOME
            route = prev
            return true
        }
        return false
    }

    // System Back Button & Predictive Back Handler (never quits prematurely on subroutes!)
    BackHandler(
        enabled = previewArtifact != null || accountPopoverOpen || drawerState.isOpen || route != NawakRoute.HOME
    ) {
        goBack()
    }

    fun toggleDarkLight() {
        val nextMode = if (ext.isDark) NawakThemeMode.LIGHT else NawakThemeMode.DARK
        onUpdatePrefs(prefs.copy(themeMode = nextMode))
    }

    fun createNewChat(prefillPrompt: String = "", openImmediately: Boolean = true): String {
        val newId = "conv-${System.currentTimeMillis()}"
        val newConv = Conversation(
            id = newId,
            title = if (prefillPrompt.isNotBlank()) prefillPrompt.take(42) else "Obrolan Baru",
            updatedAt = "Baru saja",
            previewText = prefillPrompt.ifBlank { "Mulai percakapan dengan NawakNgobrol..." },
            originSurface = "Ngobrol",
            pinned = false,
            messages = emptyList()
        )
        conversations = listOf(newConv) + conversations
        activeConversationId = newId
        draftComposerText = prefillPrompt
        if (openImmediately) navigateTo(NawakRoute.NGOBROL)
        return newId
    }

    fun addLibraryItem(item: LibraryItem) {
        library = listOf(item) + library.filterNot { it.id == item.id }
    }

    fun sendMessage(
        convId: String,
        text: String,
        attachments: List<AttachmentItem>,
        simulateError: Boolean,
        candidateId: String?
    ) {
        val trimmed = text.trim()
        if (trimmed.isEmpty() && attachments.isEmpty()) return

        val nextPrefs = NawakRecommendationEngine.recordSignal(prefs, trimmed, candidateId)
        onUpdatePrefs(nextPrefs)

        val userMsg = ChatMessage(
            id = "u-${System.currentTimeMillis()}",
            role = "user",
            content = trimmed,
            createdAt = "Baru saja",
            attachments = attachments,
            toolMode = activeToolMode
        )
        val firstLineTitle = trimmed.take(42)
        conversations = conversations.map { c ->
            if (c.id == convId) {
                val updatedMsgs = c.messages + userMsg
                c.copy(
                    title = if (c.messages.isEmpty()) firstLineTitle else c.title,
                    previewText = trimmed.take(90),
                    updatedAt = "Baru saja",
                    messages = updatedMsgs
                )
            } else c
        }
        val usedTool = activeToolMode
        val steps = NawakIntentRouter.buildThinkingSteps(
            prompt = trimmed,
            attachments = attachments,
            toolMode = usedTool,
            personalIntelligence = prefs.personalIntelligence,
            nickname = prefs.effectiveName
        )
        draftComposerText = ""

        generationJob?.cancel()
        liveThinkingSteps = steps
        activeThinkingStepIndex = 0
        isGeneratingReply = true
        generationJob = scope.launch {
            for (idx in 1 until steps.size) {
                delay(if (prefs.reducedMotion) 60L else 360L)
                activeThinkingStepIndex = idx
            }
            delay(if (prefs.reducedMotion) 60L else 280L)
            isGeneratingReply = false
            liveThinkingSteps = emptyList()
            activeThinkingStepIndex = 0
            val aiMsg = if (simulateError) {
                ChatMessage(
                    id = "a-${System.currentTimeMillis()}",
                    role = "assistant",
                    content = "Simulasi error: Gagal terhubung ke modul pemrosesan lokal. Ketuk Coba ulang.",
                    createdAt = "Baru saja",
                    status = "error",
                    isPreview = true
                )
            } else {
                val payload = NawakIntentRouter.generateLocalResponse(
                    prompt = trimmed,
                    attachments = attachments,
                    toolMode = usedTool,
                    personalIntelligence = prefs.personalIntelligence,
                    nickname = prefs.effectiveName
                )
                payload.artifact?.let { art ->
                    addLibraryItem(
                        LibraryItem(
                            id = "lib-${art.id}",
                            title = art.title,
                            kind = art.kind,
                            sourceSurface = "Ngobrol",
                            createdAt = "Baru saja",
                            sizeLabel = "1.8 KB",
                            content = art.previewContent
                        )
                    )
                }
                ChatMessage(
                    id = "a-${System.currentTimeMillis()}",
                    role = "assistant",
                    content = payload.content,
                    createdAt = "Baru saja",
                    thinkingSteps = payload.thinkingSteps,
                    thinkingSummary = payload.thinkingSummary,
                    toolMode = usedTool,
                    imagePreviewLabel = payload.imagePreviewLabel,
                    artifact = payload.artifact,
                    codeBlock = payload.codeBlock,
                    status = "done",
                    isPreview = true
                )
            }
            conversations = conversations.map { c ->
                if (c.id == convId) c.copy(messages = c.messages + aiMsg) else c
            }
        }
    }

    fun createRoutedTask(
        prompt: String,
        originSurface: String,
        routing: RoutingResult,
        attachments: List<AttachmentItem> = emptyList()
    ): Pair<String?, String?> {
        val clean = prompt.trim()
        val taskId = "task-${System.currentTimeMillis()}"
        var convId: String? = null
        var projId: String? = null

        if (routing.destination == "STUDIO") {
            val inferType = when {
                clean.contains("android", true) || clean.contains("apk", true) -> "android"
                clean.contains("game", true) -> "game"
                else -> "web"
            }
            val (files, steps) = NawakIntentRouter.scaffoldFilesForType(inferType, clean.take(28).ifBlank { "NawakProject" }, clean)
            val newProj = StudioProject(
                id = "proj-${System.currentTimeMillis()}",
                name = clean.take(30).ifBlank { "Studio Task" },
                type = inferType,
                goal = clean,
                template = "Routed from $originSurface",
                status = if (routing.requiresApproval) "Needs review" else "In progress",
                updatedAt = "Baru saja",
                linkedTaskId = taskId,
                planSteps = steps,
                files = files,
                logs = listOf("[$originSurface Router] Workspace project disiapkan otomatis.")
            )
            projects = listOf(newProj) + projects
            activeProjectId = newProj.id
            projId = newProj.id
        } else {
            val id = createNewChat(openImmediately = false)
            val userMsg = ChatMessage("u-${System.currentTimeMillis()}", "user", clean, "Baru saja", attachments)
            val payload = NawakIntentRouter.generateLocalResponse(
                prompt = clean,
                attachments = attachments,
                toolMode = activeToolMode,
                personalIntelligence = prefs.personalIntelligence,
                nickname = prefs.effectiveName
            )
            val aiMsg = ChatMessage(
                id = "a-${System.currentTimeMillis() + 1}",
                role = "assistant",
                content = payload.content,
                createdAt = "Baru saja",
                thinkingSteps = payload.thinkingSteps,
                thinkingSummary = payload.thinkingSummary,
                imagePreviewLabel = payload.imagePreviewLabel,
                artifact = payload.artifact,
                codeBlock = payload.codeBlock,
                isPreview = true
            )
            conversations = conversations.map { c ->
                if (c.id == id) {
                    c.copy(
                        title = clean.take(40),
                        previewText = clean,
                        originSurface = originSurface,
                        linkedTaskId = taskId,
                        messages = listOf(userMsg, aiMsg)
                    )
                } else c
            }
            draftComposerText = ""
            convId = id
        }

        val newTask = SharedTask(
            id = taskId,
            title = clean.take(48),
            prompt = clean,
            originSurface = originSurface,
            destination = routing.destination,
            status = if (routing.requiresApproval) "Waiting for approval" else "Completed",
            createdAt = "Baru saja",
            requiresApproval = routing.requiresApproval,
            approvalReason = routing.approvalReason,
            conversationId = convId,
            projectId = projId,
            planSteps = routing.taskPlan.map { PlanStep(it, !routing.requiresApproval) },
            agentTimeline = listOf(
                AgentEvent("ag-${System.currentTimeMillis()}", "$originSurface Router", "Mengklasifikasikan intent ke ${routing.destination}.", "Baru saja", "done"),
                AgentEvent("ag-${System.currentTimeMillis() + 1}", "QA Reviewer", if (routing.requiresApproval) "Menunggu konfirmasi pengguna." else "Selesai dijalankan lokal.", "Baru saja", if (routing.requiresApproval) "waiting" else "done")
            )
        )
        tasks = listOf(newTask) + tasks
        activeTaskId = taskId

        if (routing.requiresApproval) {
            NawakNotificationHelper.postTaskNotification(
                ctx,
                prefs,
                "Persetujuan Tugas Diperlukan",
                newTask.title,
                taskId.hashCode()
            )
        }
        return convId to projId
    }

    val pendingApprovalCount = tasks.count { it.status == "Waiting for approval" }
    val activeConv = conversations.firstOrNull { it.id == activeConversationId } ?: conversations.firstOrNull()
    val activeProj = projects.firstOrNull { it.id == activeProjectId } ?: projects.firstOrNull()

    val drawerItems = listOf(
        DrawerNavItem(NawakRoute.HOME, "Beranda", Icons.Outlined.Home),
        DrawerNavItem(NawakRoute.NGOBROL, "NawakNgobrol", Icons.AutoMirrored.Outlined.Chat),
        DrawerNavItem(NawakRoute.STUDIO, "NawakStudio", Icons.Outlined.Layers),
        DrawerNavItem(NawakRoute.VOICE, "NawakVoice", Icons.Outlined.GraphicEq),
        DrawerNavItem(NawakRoute.LIBRARY, "Pustaka", Icons.Outlined.FolderOpen),
        DrawerNavItem(NawakRoute.SKILLS, "Jelajahi Skills", Icons.Outlined.GridView),
        DrawerNavItem(
            NawakRoute.TASKS,
            "Tugas & Aktivitas",
            Icons.Outlined.CheckCircle,
            badge = if (pendingApprovalCount > 0) pendingApprovalCount.toString() else null
        ),
        DrawerNavItem(NawakRoute.HISTORY, "Riwayat", Icons.Outlined.History),
        DrawerNavItem(NawakRoute.SETTINGS, "Sesuaikan", Icons.Outlined.Tune)
    )

    val filteredDrawerConvs = remember(conversations, drawerSearchQuery) {
        if (drawerSearchQuery.isBlank()) conversations
        else conversations.filter { it.title.contains(drawerSearchQuery, ignoreCase = true) || it.previewText.contains(drawerSearchQuery, ignoreCase = true) }
    }
    val pinnedConvs = filteredDrawerConvs.filter { it.pinned }
    val recentConvs = filteredDrawerConvs.filter { !it.pinned }

    val showShellTopBar = route !in listOf(NawakRoute.HOME, NawakRoute.NGOBROL, NawakRoute.VOICE)
    val subHeaderPair: Pair<String, String>? = when {
        route == NawakRoute.SETTINGS_DETAIL -> "Settings" to settingsSection.titleId
        route == NawakRoute.STUDIO && studioViewMode == "workspace" && activeProj != null -> "NawakStudio" to activeProj.name
        else -> null
    }

    ModalNavigationDrawer(
        drawerState = drawerState,
        drawerContent = {
            ModalDrawerSheet(
                drawerShape = RectangleShape,
                drawerContainerColor = ext.navigationContainer,
                drawerContentColor = cs.onSurface,
                modifier = Modifier.width(312.dp)
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .statusBarsPadding()
                        .navigationBarsPadding()
                ) {
                    Column(modifier = Modifier.fillMaxSize()) {
                        // ChatGPT-style Drawer Header
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 16.dp, vertical = 12.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(12.dp))
                                        .clickable { navigateTo(NawakRoute.HOME) }
                                        .padding(vertical = 4.dp),
                                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    NawakAppIcon(styleId = prefs.appIconStyle, size = 28.dp)
                                    Text("NawakAi", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                                }

                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Surface(
                                        onClick = {
                                            drawerSearchOpen = !drawerSearchOpen
                                            if (!drawerSearchOpen) drawerSearchQuery = ""
                                        },
                                        shape = CircleShape,
                                        color = if (drawerSearchOpen) cs.primaryContainer else cs.surfaceContainerHigh,
                                        modifier = Modifier.size(38.dp)
                                    ) {
                                        Box(contentAlignment = Alignment.Center) {
                                            Icon(Icons.Outlined.Search, "Cari", modifier = Modifier.size(18.dp))
                                        }
                                    }
                                    Surface(
                                        onClick = ::toggleDarkLight,
                                        shape = CircleShape,
                                        color = cs.surfaceContainerHigh,
                                        modifier = Modifier.size(38.dp)
                                    ) {
                                        Box(contentAlignment = Alignment.Center) {
                                            Icon(if (ext.isDark) Icons.Outlined.LightMode else Icons.Outlined.DarkMode, "Tema", modifier = Modifier.size(18.dp))
                                        }
                                    }
                                    Surface(
                                        onClick = { scope.launch { drawerState.close() } },
                                        shape = CircleShape,
                                        color = cs.surfaceContainerHigh,
                                        modifier = Modifier.size(38.dp)
                                    ) {
                                        Box(contentAlignment = Alignment.Center) {
                                            Icon(Icons.Outlined.Close, "Tutup", modifier = Modifier.size(18.dp))
                                        }
                                    }
                                }
                            }

                            if (drawerSearchOpen) {
                                OutlinedTextField(
                                    value = drawerSearchQuery,
                                    onValueChange = { drawerSearchQuery = it },
                                    placeholder = { Text("Cari obrolan...") },
                                    leadingIcon = { Icon(Icons.Outlined.Search, null, modifier = Modifier.size(18.dp)) },
                                    trailingIcon = if (drawerSearchQuery.isNotEmpty()) {
                                        {
                                            IconButton(onClick = { drawerSearchQuery = "" }) {
                                                Icon(Icons.Outlined.Close, null, modifier = Modifier.size(16.dp))
                                            }
                                        }
                                    } else null,
                                    singleLine = true,
                                    shape = CircleShape,
                                    modifier = Modifier.fillMaxWidth()
                                )
                            }
                        }

                        // Scrollable Nav + Pinned + Recent Chats
                        LazyColumn(
                            modifier = Modifier
                                .weight(1f)
                                .fillMaxWidth(),
                            contentPadding = PaddingValues(start = 12.dp, end = 12.dp, bottom = 84.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            items(drawerItems, key = { it.route.id }) { item ->
                                val active = route == item.route || (item.route == NawakRoute.SETTINGS && route == NawakRoute.SETTINGS_DETAIL)
                                Surface(
                                    onClick = { navigateTo(item.route) },
                                    shape = RoundedCornerShape(14.dp),
                                    color = if (active) ext.navigationSelected else Color.Transparent,
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
                                            Icon(
                                                item.icon,
                                                null,
                                                tint = if (active) cs.primary else cs.onSurfaceVariant,
                                                modifier = Modifier.size(19.dp)
                                            )
                                            Text(
                                                text = item.label,
                                                style = MaterialTheme.typography.titleSmall,
                                                color = if (active) cs.onSurface else cs.onSurfaceVariant
                                            )
                                        }
                                        item.badge?.let { badgeText ->
                                            Surface(shape = CircleShape, color = ext.warningContainer) {
                                                Text(
                                                    text = badgeText,
                                                    style = MaterialTheme.typography.labelSmall,
                                                    color = ext.onWarningContainer,
                                                    fontWeight = FontWeight.Bold,
                                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp)
                                                )
                                            }
                                        }
                                    }
                                }
                            }

                            if (pinnedConvs.isNotEmpty()) {
                                item {
                                    Text(
                                        text = "Disematkan",
                                        style = MaterialTheme.typography.labelMedium,
                                        color = cs.onSurfaceVariant,
                                        modifier = Modifier.padding(start = 12.dp, top = 14.dp, bottom = 4.dp)
                                    )
                                }
                                items(pinnedConvs, key = { "pin-${it.id}" }) { conv ->
                                    val selected = route == NawakRoute.NGOBROL && conv.id == activeConv?.id
                                    Surface(
                                        onClick = {
                                            activeConversationId = conv.id
                                            navigateTo(NawakRoute.NGOBROL)
                                        },
                                        shape = RoundedCornerShape(12.dp),
                                        color = if (selected) ext.navigationSelected else Color.Transparent,
                                        modifier = Modifier.fillMaxWidth()
                                    ) {
                                        Row(
                                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                                                Icon(Icons.Outlined.ChatBubbleOutline, null, tint = cs.primary, modifier = Modifier.size(16.dp))
                                                Text(conv.title, style = MaterialTheme.typography.bodySmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                            }
                                            IconButton(
                                                onClick = {
                                                    conversations = conversations.map { if (it.id == conv.id) it.copy(pinned = false) else it }
                                                },
                                                modifier = Modifier.size(28.dp)
                                            ) {
                                                Icon(Icons.Outlined.PushPin, "Lepas sematan", tint = cs.primary, modifier = Modifier.size(14.dp))
                                            }
                                        }
                                    }
                                }
                            }

                            item {
                                Text(
                                    text = "Obrolan",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = cs.onSurfaceVariant,
                                    modifier = Modifier.padding(start = 12.dp, top = 12.dp, bottom = 4.dp)
                                )
                            }
                            items(recentConvs, key = { "rec-${it.id}" }) { conv ->
                                val selected = route == NawakRoute.NGOBROL && conv.id == activeConv?.id
                                Surface(
                                    onClick = {
                                        activeConversationId = conv.id
                                        navigateTo(NawakRoute.NGOBROL)
                                    },
                                    shape = RoundedCornerShape(12.dp),
                                    color = if (selected) ext.navigationSelected else Color.Transparent,
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Text(
                                            text = conv.title,
                                            style = MaterialTheme.typography.bodySmall,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                            modifier = Modifier.weight(1f)
                                        )
                                        IconButton(
                                            onClick = {
                                                conversations = conversations.map { if (it.id == conv.id) it.copy(pinned = true) else it }
                                            },
                                            modifier = Modifier.size(28.dp)
                                        ) {
                                            Icon(Icons.Outlined.PushPin, "Sematkan", tint = cs.onSurfaceVariant, modifier = Modifier.size(14.dp))
                                        }
                                    }
                                }
                            }
                        }
                    }

                    // Transparent Floating Bottom Bar inside Drawer (Obrolan Pill + Account Initial Circle)
                    Row(
                        modifier = Modifier
                            .align(Alignment.BottomCenter)
                            .fillMaxWidth()
                            .background(Color.Transparent)
                            .padding(horizontal = 14.dp, vertical = 12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Surface(
                            onClick = { createNewChat() },
                            shape = CircleShape,
                            color = cs.primary,
                            contentColor = cs.onPrimary,
                            shadowElevation = 4.dp
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 18.dp, vertical = 11.dp),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(Icons.Outlined.EditNote, null, modifier = Modifier.size(18.dp))
                                Text("Obrolan", style = MaterialTheme.typography.labelLarge)
                            }
                        }

                        Surface(
                            onClick = { accountPopoverOpen = !accountPopoverOpen },
                            shape = CircleShape,
                            color = cs.primaryContainer,
                            contentColor = cs.onPrimaryContainer,
                            border = BorderStroke(1.dp, cs.outlineVariant),
                            shadowElevation = 3.dp,
                            modifier = Modifier.size(42.dp)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Text(
                                    text = prefs.effectiveName.first().uppercase(),
                                    style = MaterialTheme.typography.titleSmall,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        }
                    }

                    // Popover Menu from Account Circle
                    if (accountPopoverOpen) {
                        Surface(
                            shape = RoundedCornerShape(18.dp),
                            color = cs.surfaceContainerHigh,
                            border = BorderStroke(1.dp, cs.outlineVariant),
                            shadowElevation = 6.dp,
                            modifier = Modifier
                                .align(Alignment.BottomEnd)
                                .padding(end = 14.dp, bottom = 64.dp)
                                .width(230.dp)
                        ) {
                            Column(modifier = Modifier.padding(8.dp)) {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(12.dp))
                                        .clickable { navigateTo(NawakRoute.PROFILE) }
                                        .padding(10.dp),
                                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(Icons.Outlined.Person, null, modifier = Modifier.size(18.dp))
                                    Text("Profil (${prefs.effectiveName})", style = MaterialTheme.typography.labelLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                }
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(12.dp))
                                        .clickable { navigateTo(NawakRoute.SETTINGS) }
                                        .padding(10.dp),
                                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(Icons.Outlined.Settings, null, modifier = Modifier.size(18.dp))
                                    Text("Settings", style = MaterialTheme.typography.labelLarge)
                                }
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(12.dp))
                                        .clickable { navigateTo(NawakRoute.ABOUT) }
                                        .padding(10.dp),
                                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(Icons.AutoMirrored.Outlined.HelpOutline, null, modifier = Modifier.size(18.dp))
                                    Text("Bantuan & Masukan", style = MaterialTheme.typography.labelLarge)
                                }
                                HorizontalDivider(modifier = Modifier.padding(vertical = 4.dp), color = cs.outlineVariant.copy(alpha = 0.5f))
                                Text(
                                    text = "NawakAi v${BuildConfig.VERSION_NAME} · Android 17",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = cs.onSurfaceVariant,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                )
                            }
                        }
                    }
                }
            }
        }
    ) {
        Scaffold(
            snackbarHost = { SnackbarHost(snackbarHostState) },
            containerColor = cs.background,
            topBar = {
                if (showShellTopBar) {
                    // Unified single-back TopBar matching fixed Settings Header
                    Surface(
                        color = cs.surface,
                        border = BorderStroke(0.5.dp, ext.divider)
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .statusBarsPadding()
                                .padding(horizontal = 12.dp, vertical = 10.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.weight(1f)
                            ) {
                                IconButton(
                                    onClick = {
                                        if (subHeaderPair != null || route != NawakRoute.HOME) {
                                            goBack()
                                        } else {
                                            scope.launch { drawerState.open() }
                                        }
                                    },
                                    modifier = Modifier.size(40.dp)
                                ) {
                                    Icon(
                                        imageVector = Icons.AutoMirrored.Outlined.ArrowBack,
                                        contentDescription = "Kembali",
                                        tint = cs.onSurface,
                                        modifier = Modifier.size(21.dp)
                                    )
                                }

                                if (subHeaderPair != null) {
                                    Column {
                                        Text(
                                            text = subHeaderPair.first,
                                            style = MaterialTheme.typography.labelSmall,
                                            color = cs.onSurfaceVariant
                                        )
                                        Text(
                                            text = subHeaderPair.second,
                                            style = MaterialTheme.typography.titleMedium,
                                            fontWeight = FontWeight.Bold,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                } else {
                                    val title = when (route) {
                                        NawakRoute.STUDIO -> "NawakStudio"
                                        NawakRoute.TASKS -> "Tasks & Activity"
                                        NawakRoute.SKILLS -> "Skills Catalog"
                                        NawakRoute.LIBRARY -> "Library & Files"
                                        NawakRoute.HISTORY -> "History"
                                        NawakRoute.SETTINGS -> "Settings"
                                        NawakRoute.PROFILE -> "Profile"
                                        NawakRoute.ABOUT -> "Help & About"
                                        else -> "NawakAi"
                                    }
                                    Text(title, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                                }
                            }

                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                if (subHeaderPair == null) {
                                    IconButton(
                                        onClick = { scope.launch { drawerState.open() } },
                                        modifier = Modifier.size(38.dp)
                                    ) {
                                        Icon(Icons.Outlined.Menu, "Menu", tint = cs.onSurface, modifier = Modifier.size(20.dp))
                                    }
                                }
                                IconButton(
                                    onClick = ::toggleDarkLight,
                                    modifier = Modifier.size(38.dp)
                                ) {
                                    Icon(
                                        if (ext.isDark) Icons.Outlined.LightMode else Icons.Outlined.DarkMode,
                                        "Tema",
                                        tint = cs.onSurface,
                                        modifier = Modifier.size(20.dp)
                                    )
                                }
                                Surface(
                                    onClick = { createNewChat() },
                                    shape = CircleShape,
                                    color = cs.primary,
                                    contentColor = cs.onPrimary
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 13.dp, vertical = 8.dp),
                                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Icon(Icons.Outlined.Add, null, modifier = Modifier.size(16.dp))
                                        Text("Baru", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        ) { innerPadding ->
            val rootMod = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .then(if (!showShellTopBar) Modifier.statusBarsPadding() else Modifier)
                .navigationBarsPadding()

            Box(modifier = rootMod) {
                when (route) {
                    NawakRoute.HOME -> HomeScreen(
                        prefs = prefs,
                        conversations = conversations,
                        projects = projects,
                        onOpenDrawer = { scope.launch { drawerState.open() } },
                        onToggleDarkLight = ::toggleDarkLight,
                        onOpenRoute = { navigateTo(it) },
                        onNewChat = { createNewChat() },
                        onOpenConversation = { id ->
                            activeConversationId = id
                            navigateTo(NawakRoute.NGOBROL)
                        },
                        onOpenProject = { id ->
                            activeProjectId = id
                            studioViewMode = "workspace"
                            navigateTo(NawakRoute.STUDIO)
                        }
                    )

                    NawakRoute.NGOBROL -> ChatScreen(
                        prefs = prefs,
                        activeConversation = activeConv,
                        allConversations = conversations,
                        projects = projects,
                        library = library,
                        draftText = draftComposerText,
                        onDraftChange = { draftComposerText = it },
                        activeToolMode = activeToolMode,
                        onSelectToolMode = { activeToolMode = it },
                        onUpdatePrefs = onUpdatePrefs,
                        isGenerating = isGeneratingReply,
                        liveThinkingSteps = liveThinkingSteps,
                        activeThinkingStepIndex = activeThinkingStepIndex,
                        speakingMessageId = speakingMessageId,
                        speechController = speechController,
                        onBack = { goBack() },
                        onNewChat = { createNewChat() },
                        onOpenVoice = { navigateTo(NawakRoute.VOICE) },
                        onOpenSkills = { navigateTo(NawakRoute.SKILLS) },
                        onTogglePin = { cid ->
                            conversations = conversations.map { if (it.id == cid) it.copy(pinned = !it.pinned) else it }
                        },
                        onSendMessage = { text, atts, simErr, candId ->
                            val targetId = activeConv?.id ?: createNewChat(openImmediately = false)
                            sendMessage(targetId, text, atts, simErr, candId)
                        },
                        onStopGenerating = {
                            generationJob?.cancel()
                            isGeneratingReply = false
                            liveThinkingSteps = emptyList()
                            activeThinkingStepIndex = 0
                        },
                        onRetryLast = { cid ->
                            val c = conversations.firstOrNull { it.id == cid }
                            val lastUser = c?.messages?.lastOrNull { it.role == "user" }
                            if (lastUser != null) {
                                conversations = conversations.map { item ->
                                    if (item.id == cid) item.copy(messages = item.messages.dropLast(1)) else item
                                }
                                sendMessage(cid, lastUser.content, lastUser.attachments, false, null)
                            }
                        },
                        onRegenerate = { cid, msgId ->
                            val c = conversations.firstOrNull { it.id == cid } ?: return@ChatScreen
                            val idx = c.messages.indexOfFirst { it.id == msgId }
                            val prevUser = c.messages.take(idx).lastOrNull { it.role == "user" }
                            if (prevUser != null) {
                                val regen = NawakIntentRouter.generateLocalResponse(
                                    prompt = prevUser.content,
                                    attachments = prevUser.attachments,
                                    toolMode = prevUser.toolMode,
                                    personalIntelligence = prefs.personalIntelligence,
                                    nickname = prefs.effectiveName
                                )
                                conversations = conversations.map { conv ->
                                    if (conv.id == cid) {
                                        conv.copy(
                                            messages = conv.messages.map { m ->
                                                if (m.id == msgId) m.copy(
                                                    content = "${regen.content}\n\n(Diperbarui ulang secara lokal)",
                                                    thinkingSteps = regen.thinkingSteps,
                                                    thinkingSummary = regen.thinkingSummary,
                                                    imagePreviewLabel = regen.imagePreviewLabel,
                                                    artifact = regen.artifact,
                                                    codeBlock = regen.codeBlock
                                                ) else m
                                            }
                                        )
                                    } else conv
                                }
                            }
                        },
                        onFeedback = { cid, msgId, fb ->
                            conversations = conversations.map { conv ->
                                if (conv.id == cid) {
                                    conv.copy(messages = conv.messages.map { m -> if (m.id == msgId) m.copy(feedback = fb) else m })
                                } else conv
                            }
                        },
                        onEscalateToStudio = { snippet ->
                            val routing = NawakIntentRouter.routeIntent(snippet, forcedMode = "STUDIO")
                            createRoutedTask("Lanjutan Studio: ${snippet.take(80)}", "Ngobrol", routing)
                            studioViewMode = "workspace"
                            navigateTo(NawakRoute.STUDIO)
                        },
                        onPreviewArtifact = { previewArtifact = it },
                        onShowToast = ::showToast
                    )

                    NawakRoute.STUDIO -> StudioScreen(
                        projects = projects,
                        activeProject = activeProj,
                        studioViewMode = studioViewMode,
                        tasks = tasks,
                        onChangeViewMode = { studioViewMode = it },
                        onSelectProject = { activeProjectId = it },
                        onCreateProject = { name, type, goal, template, planSteps ->
                            val (files, _) = NawakIntentRouter.scaffoldFilesForType(type, name, goal)
                            val newProj = StudioProject(
                                id = "proj-${System.currentTimeMillis()}",
                                name = name,
                                type = type,
                                goal = goal,
                                template = template,
                                status = "Draft",
                                updatedAt = "Baru saja",
                                planSteps = planSteps,
                                files = files,
                                logs = listOf("[Studio] Project \"$name\" dibuat di perangkat.")
                            )
                            projects = listOf(newProj) + projects
                            activeProjectId = newProj.id
                            studioViewMode = "workspace"
                        },
                        onUpdateFileContent = { pid, path, content ->
                            projects = projects.map { p ->
                                if (p.id == pid) p.copy(files = p.files.map { f -> if (f.path == path) f.copy(content = content) else f }) else p
                            }
                        },
                        onAddFile = { pid, path, lang, content ->
                            projects = projects.map { p ->
                                if (p.id == pid) p.copy(files = p.files + com.nawakai.fsw.data.StudioFile(path, lang, content)) else p
                            }
                        },
                        onUpdateGoal = { pid, goal ->
                            projects = projects.map { p -> if (p.id == pid) p.copy(goal = goal) else p }
                        },
                        onRunBuild = { pid ->
                            projects = projects.map { p ->
                                if (p.id == pid) {
                                    p.copy(
                                        buildState = "ready",
                                        status = "Build ready",
                                        updatedAt = "Baru saja",
                                        logs = p.logs + "[Build Simulasi] Verifikasi Android 17 Compose & web selesai (lokal)."
                                    )
                                } else p
                            }
                            showToast("Build simulasi selesai!")
                        },
                        onOpenTasks = { tid ->
                            activeTaskId = tid
                            navigateTo(NawakRoute.TASKS)
                        },
                        onExportJson = {
                            val json = stateStore.exportFullJson(
                                PersistedAppState(conversations, activeConversationId, projects, activeProjectId, tasks, activeTaskId, library),
                                prefs
                            )
                            if (!NawakFileHelper.shareJsonExport(ctx, json)) {
                                clipboard.setText(AnnotatedString(json))
                                showToast("JSON disalin ke papan klip.")
                            }
                        },
                        onShowToast = ::showToast
                    )

                    NawakRoute.VOICE -> VoiceScreen(
                        prefs = prefs,
                        speechController = speechController,
                        onBack = { goBack() },
                        onRouteResultReady = { prompt, routing, _ ->
                            createRoutedTask(prompt, "Voice", routing)
                        },
                        onOpenNgobrolWithConv = { cid ->
                            if (cid != null) activeConversationId = cid
                            navigateTo(NawakRoute.NGOBROL)
                        },
                        onOpenStudioWithProj = { pid ->
                            if (pid != null) activeProjectId = pid
                            studioViewMode = "workspace"
                            navigateTo(NawakRoute.STUDIO)
                        },
                        onShowToast = ::showToast
                    )

                    NawakRoute.TASKS -> TasksScreen(
                        tasks = tasks,
                        onApproveTask = { tid ->
                            tasks = tasks.map { tk ->
                                if (tk.id == tid) {
                                    tk.copy(
                                        status = "Completed",
                                        requiresApproval = false,
                                        planSteps = tk.planSteps.map { it.copy(done = true) },
                                        agentTimeline = tk.agentTimeline + AgentEvent("ag-${System.currentTimeMillis()}", "User Approval", "Disetujui & dieksekusi.", "Baru saja", "done")
                                    )
                                } else tk
                            }
                            showToast("Tugas disetujui dan dilanjutkan.")
                        },
                        onCancelTask = { tid ->
                            tasks = tasks.map { tk ->
                                if (tk.id == tid) tk.copy(status = "Cancelled") else tk
                            }
                        },
                        onRetryTask = { tid ->
                            tasks = tasks.map { tk ->
                                if (tk.id == tid) tk.copy(status = "Completed") else tk
                            }
                        },
                        onOpenTarget = { tk ->
                            if (tk.destination == "STUDIO" && tk.projectId != null) {
                                activeProjectId = tk.projectId
                                studioViewMode = "workspace"
                                navigateTo(NawakRoute.STUDIO)
                            } else {
                                if (tk.conversationId != null) activeConversationId = tk.conversationId
                                navigateTo(NawakRoute.NGOBROL)
                            }
                        }
                    )

                    NawakRoute.SKILLS -> SkillsCatalogScreen(
                        onUseSkill = { skill ->
                            when (skill.targetSurface) {
                                "studio" -> navigateTo(NawakRoute.STUDIO)
                                "voice" -> navigateTo(NawakRoute.VOICE)
                                else -> createNewChat(prefillPrompt = skill.samplePrompt)
                            }
                        }
                    )

                    NawakRoute.LIBRARY -> LibraryScreen(
                        library = library,
                        onPreviewArtifact = { previewArtifact = it },
                        onDeleteItem = { lid ->
                            library = library.filterNot { it.id == lid }
                            showToast("Item pustaka dihapus.")
                        }
                    )

                    NawakRoute.HISTORY -> HistoryScreen(
                        conversations = conversations,
                        projects = projects,
                        onOpenConversation = { cid ->
                            activeConversationId = cid
                            navigateTo(NawakRoute.NGOBROL)
                        },
                        onOpenProject = { pid ->
                            activeProjectId = pid
                            studioViewMode = "workspace"
                            navigateTo(NawakRoute.STUDIO)
                        },
                        onTogglePinConversation = { cid ->
                            conversations = conversations.map { if (it.id == cid) it.copy(pinned = !it.pinned) else it }
                        },
                        onDeleteConversation = { cid ->
                            conversations = conversations.filterNot { it.id == cid }
                            if (activeConversationId == cid) activeConversationId = conversations.firstOrNull()?.id
                        }
                    )

                    NawakRoute.SETTINGS -> SettingsMainScreen(
                        prefs = prefs,
                        updateInfo = updateInfo,
                        isCheckingUpdate = isCheckingUpdate,
                        updateStatusLabel = updateStatusLabel,
                        onCheckUpdates = { checkForUpdates(manual = true) },
                        onOpenUpdaterSheet = { updaterDialogOpen = true },
                        onOpenSection = { sec -> navigateTo(NawakRoute.SETTINGS_DETAIL, sec) },
                        onReplayOnboarding = onReplayOnboarding,
                        onShowToast = ::showToast
                    )

                    NawakRoute.SETTINGS_DETAIL -> SettingsDetailScreen(
                        section = settingsSection,
                        prefs = prefs,
                        speechController = speechController,
                        updateInfo = updateInfo,
                        isCheckingUpdate = isCheckingUpdate,
                        updateStatusLabel = updateStatusLabel,
                        onCheckUpdates = { checkForUpdates(manual = true) },
                        onOpenUpdaterSheet = { updaterDialogOpen = true },
                        onUpdatePrefs = onUpdatePrefs,
                        onReplayOnboarding = onReplayOnboarding,
                        onExportJson = {
                            val json = stateStore.exportFullJson(
                                PersistedAppState(conversations, activeConversationId, projects, activeProjectId, tasks, activeTaskId, library),
                                prefs
                            )
                            if (!NawakFileHelper.shareJsonExport(ctx, json)) {
                                clipboard.setText(AnnotatedString(json))
                                showToast("Data JSON disalin ke papan klip.")
                            }
                        },
                        onClearAllDemoData = {
                            stateStore.clearAll()
                            NawakPreferencesStore(ctx).clearAll()
                            conversations = NawakDemoSeed.initialConversations
                            activeConversationId = NawakDemoSeed.initialConversations.firstOrNull()?.id
                            projects = NawakDemoSeed.initialProjects
                            activeProjectId = NawakDemoSeed.initialProjects.firstOrNull()?.id
                            tasks = NawakDemoSeed.initialTasks
                            activeTaskId = NawakDemoSeed.initialTasks.firstOrNull()?.id
                            library = NawakDemoSeed.initialLibrary
                            onUpdatePrefs(NawakUserPrefs(onboardingCompleted = true))
                            showToast("Seluruh data demo telah direset bersih.")
                        },
                        onOpenAboutHelp = { navigateTo(NawakRoute.ABOUT) },
                        onShowToast = ::showToast
                    )

                    NawakRoute.PROFILE -> ProfileScreen(
                        prefs = prefs,
                        onUpdatePrefs = onUpdatePrefs,
                        onNavigateRoute = { r, sec -> navigateTo(r, sec) },
                        onReplayOnboarding = onReplayOnboarding,
                        onShowToast = ::showToast
                    )

                    NawakRoute.ABOUT -> AboutHelpScreen(
                        prefs = prefs,
                        onSubmitFeedback = { msg ->
                            onUpdatePrefs(prefs.copy(feedbackDrafts = prefs.feedbackDrafts + msg))
                        },
                        onShowToast = ::showToast
                    )
                }

                // Dismissible In-App OTA Update Banner when a newer GitHub Release exists
                val newerUpdate = updateInfo?.takeIf { it.isNewer && !updateBannerDismissed }
                if (newerUpdate != null) {
                    Surface(
                        onClick = { updaterDialogOpen = true },
                        shape = RoundedCornerShape(18.dp),
                        color = cs.primaryContainer,
                        contentColor = cs.onPrimaryContainer,
                        border = BorderStroke(1.dp, cs.primary.copy(alpha = 0.4f)),
                        shadowElevation = 6.dp,
                        modifier = Modifier
                            .align(Alignment.TopCenter)
                            .padding(horizontal = 12.dp, vertical = 8.dp)
                            .fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Outlined.SystemUpdate, null, tint = cs.primary, modifier = Modifier.size(20.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    "Pembaruan NawakAi v${newerUpdate.latestVersion} Tersedia",
                                    style = MaterialTheme.typography.labelLarge,
                                    fontWeight = FontWeight.Bold
                                )
                                Text(
                                    "Ketuk untuk unduh & pasang APK langsung di aplikasi.",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = cs.onPrimaryContainer.copy(alpha = 0.85f)
                                )
                            }
                            IconButton(
                                onClick = { updateBannerDismissed = true },
                                modifier = Modifier.size(28.dp)
                            ) {
                                Icon(Icons.Outlined.Close, "Tutup banner", modifier = Modifier.size(16.dp))
                            }
                        }
                    }
                }
            }
        }
    }

    if (updaterDialogOpen) {
        val info = updateInfo
        val curVer = NawakUpdater.currentVersion()
        AlertDialog(
            onDismissRequest = { if (!isDownloadingApk) updaterDialogOpen = false },
            icon = { Icon(Icons.Outlined.SystemUpdate, null, tint = cs.primary) },
            title = {
                Text(
                    if (info?.isNewer == true) "Pembaruan v${info.latestVersion}"
                    else "Pembaruan Aplikasi NawakAi"
                )
            },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(
                        "Versi terpasang: v$curVer · Android 17 (SDK 37)",
                        style = MaterialTheme.typography.labelMedium,
                        color = cs.onSurfaceVariant
                    )
                    Text(updateStatusLabel, style = MaterialTheme.typography.bodySmall)
                    if (info != null) {
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = cs.surfaceContainerLow,
                            border = BorderStroke(1.dp, cs.outlineVariant),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(
                                modifier = Modifier.padding(12.dp),
                                verticalArrangement = Arrangement.spacedBy(4.dp)
                            ) {
                                Text(info.releaseName.ifBlank { info.tagName }, style = MaterialTheme.typography.titleSmall)
                                if (info.apkSizeBytes > 0L) {
                                    val mb = String.format(java.util.Locale.US, "%.1f MB", info.apkSizeBytes / (1024f * 1024f))
                                    Text("Ukuran APK: $mb", style = MaterialTheme.typography.labelSmall, color = cs.primary)
                                }
                                if (info.notes.isNotBlank()) {
                                    Text(
                                        info.notes.take(260),
                                        style = MaterialTheme.typography.bodySmall,
                                        color = cs.onSurfaceVariant,
                                        maxLines = 5,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                            }
                        }
                    }
                    if (isDownloadingApk) {
                        val mbDone = String.format(java.util.Locale.US, "%.1f", downloadedBytes / (1024f * 1024f))
                        val mbTot = if (totalApkBytes > 0L) String.format(java.util.Locale.US, "%.1f MB", totalApkBytes / (1024f * 1024f)) else "..."
                        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            LinearProgressIndicator(
                                progress = { downloadFraction },
                                modifier = Modifier.fillMaxWidth()
                            )
                            Text(
                                "Mengunduh APK: $mbDone MB / $mbTot (${(downloadFraction * 100).toInt()}%)",
                                style = MaterialTheme.typography.labelSmall,
                                color = cs.onSurfaceVariant
                            )
                        }
                    } else if (downloadedApkFile?.exists() == true) {
                        Text(
                            "APK siap dipasang dari cache lokal.",
                            style = MaterialTheme.typography.labelMedium,
                            color = ext.success
                        )
                    }
                }
            },
            confirmButton = {
                val apkUrl = info?.apkDownloadUrl
                when {
                    isDownloadingApk -> Unit
                    downloadedApkFile?.exists() == true -> {
                        Button(onClick = {
                            val file = downloadedApkFile ?: return@Button
                            if (NawakUpdater.canInstallPackages(ctx)) {
                                try {
                                    ctx.startActivity(NawakUpdater.buildInstallApkIntent(ctx, file))
                                } catch (_: Throwable) {
                                    showToast("Gagal membuka installer APK.")
                                }
                            } else {
                                pendingInstallFile = file
                                showToast("Izinkan pemasangan aplikasi dari NawakAi lalu kembali.")
                                unknownSourcesLauncher.launch(NawakUpdater.buildUnknownSourcesIntent(ctx))
                            }
                        }) {
                            Icon(Icons.Outlined.Download, null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Pasang APK")
                        }
                    }
                    info?.isNewer == true && apkUrl != null -> {
                        Button(onClick = {
                            scope.launch {
                                isDownloadingApk = true
                                downloadFraction = 0f
                                downloadedBytes = 0L
                                totalApkBytes = info.apkSizeBytes
                                val res = NawakUpdater.downloadApkToCache(ctx, apkUrl) { frac, dl, tot ->
                                    downloadFraction = frac
                                    downloadedBytes = dl
                                    totalApkBytes = tot
                                }
                                isDownloadingApk = false
                                res.onSuccess { apkFile ->
                                    downloadedApkFile = apkFile
                                    if (NawakUpdater.canInstallPackages(ctx)) {
                                        try {
                                            ctx.startActivity(NawakUpdater.buildInstallApkIntent(ctx, apkFile))
                                        } catch (_: Throwable) {
                                            showToast("APK tersimpan; ketuk Pasang APK.")
                                        }
                                    } else {
                                        pendingInstallFile = apkFile
                                        showToast("Aktifkan izin sumber tak dikenal untuk memasang pembaruan.")
                                        unknownSourcesLauncher.launch(NawakUpdater.buildUnknownSourcesIntent(ctx))
                                    }
                                }.onFailure { err ->
                                    showToast(err.message ?: "Gagal mengunduh APK pembaruan.")
                                }
                            }
                        }) {
                            Icon(Icons.Outlined.Download, null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Unduh & Pasang")
                        }
                    }
                    else -> {
                        Button(onClick = { checkForUpdates(manual = true) }, enabled = !isCheckingUpdate) {
                            Text(if (isCheckingUpdate) "Memeriksa..." else "Periksa Ulang")
                        }
                    }
                }
            },
            dismissButton = {
                TextButton(
                    onClick = { updaterDialogOpen = false },
                    enabled = !isDownloadingApk
                ) {
                    Text("Tutup")
                }
            }
        )
    }

    previewArtifact?.let { art ->
        NawakArtifactPreviewSheet(
            artifact = art,
            onDismiss = { previewArtifact = null },
            onCopy = { txt ->
                clipboard.setText(AnnotatedString(txt))
                showToast("Isi artifact disalin.")
            },
            onSaveToLibrary = { item ->
                addLibraryItem(
                    LibraryItem(
                        id = "lib-${item.id}",
                        title = item.title,
                        kind = item.kind,
                        sourceSurface = "Ngobrol",
                        createdAt = "Baru saja",
                        sizeLabel = "2.0 KB",
                        content = item.previewContent
                    )
                )
                showToast("Disimpan ke Pustaka.")
            }
        )
    }
}
