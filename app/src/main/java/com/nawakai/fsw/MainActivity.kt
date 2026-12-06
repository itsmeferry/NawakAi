package com.nawakai.fsw

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.ArrowUpward
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Bolt
import androidx.compose.material.icons.outlined.ChatBubbleOutline
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.EditNote
import androidx.compose.material.icons.outlined.Explore
import androidx.compose.material.icons.outlined.FavoriteBorder
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.outlined.Menu
import androidx.compose.material.icons.outlined.Mic
import androidx.compose.material.icons.outlined.MicOff
import androidx.compose.material.icons.outlined.Psychology
import androidx.compose.material.icons.outlined.PushPin
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.Share
import androidx.compose.material.icons.outlined.Stop
import androidx.compose.material.icons.outlined.SystemUpdate
import androidx.compose.material.icons.outlined.ThumbDown
import androidx.compose.material.icons.outlined.ThumbUp
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TextField
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.material3.rememberDrawerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.LifecycleOwner
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch
import java.io.File

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        setContent {
            val context = LocalContext.current
            val store = remember { NawakLocalStore(context) }

            var themeMode by remember { mutableStateOf(store.loadThemeMode()) }
            var palette by remember { mutableStateOf(store.loadPalette()) }
            var surfaceStyle by remember { mutableStateOf(store.loadSurfaceStyle()) }

            NawakTheme(
                themeMode = themeMode,
                palette = palette,
                surfaceStyle = surfaceStyle
            ) {
                NawakAiPhase02App(
                    store = store,
                    themeMode = themeMode,
                    palette = palette,
                    surfaceStyle = surfaceStyle,
                    onThemeModeChange = {
                        themeMode = it
                        store.saveThemeMode(it)
                    },
                    onPaletteChange = {
                        palette = it
                        store.savePalette(it)
                    },
                    onSurfaceStyleChange = {
                        surfaceStyle = it
                        store.saveSurfaceStyle(it)
                    }
                )
            }
        }
    }
}

@Composable
private fun NawakLauncherAvatar(size: Dp, modifier: Modifier = Modifier) {
    Image(
        painter = painterResource(id = R.drawable.nawakai_mascot_foreground),
        contentDescription = "Ikon resmi NawakAi Aurora Signature",
        contentScale = ContentScale.Fit,
        modifier = modifier.size(size)
    )
}

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun NawakAiPhase02App(
    store: NawakLocalStore,
    themeMode: NawakThemeMode,
    palette: NawakLauncherPalette,
    surfaceStyle: NawakSurfaceStyle,
    onThemeModeChange: (NawakThemeMode) -> Unit,
    onPaletteChange: (NawakLauncherPalette) -> Unit,
    onSurfaceStyleChange: (NawakSurfaceStyle) -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val snackbarHostState = remember { SnackbarHostState() }
    val clipboard = LocalClipboardManager.current

    var language by remember { mutableStateOf(store.loadLanguage()) }
    var personality by remember { mutableStateOf(store.loadPersonality()) }
    var serverUrl by remember { mutableStateOf(store.loadServerUrl()) }
    var showOnboarding by remember { mutableStateOf(!store.loadOnboardingDone()) }

    var destination by rememberSaveable { mutableStateOf(NawakDestination.OBROLAN) }
    var bottomMode by rememberSaveable { mutableStateOf(BottomSwitchMode.OBROLAN) }
    var modeConfirmed by rememberSaveable { mutableStateOf(false) }

    var conversations by remember { mutableStateOf(store.loadConversations()) }
    var activeConvId by rememberSaveable { mutableStateOf(conversations.firstOrNull()?.id ?: "conv-launch") }

    var workspaces by remember { mutableStateOf(NawakPreviewDefaults.defaultWorkspaces) }
    var activeWorkspaceId by rememberSaveable { mutableStateOf("ws-nawakai") }
    var skills by remember { mutableStateOf(store.loadActiveSkills(NawakPreviewDefaults.defaultSkills)) }

    var historyQuery by rememberSaveable { mutableStateOf("") }
    var historyFilter by rememberSaveable { mutableStateOf(HistoryFilter.SEMUA) }

    var draft by rememberSaveable { mutableStateOf("") }
    var activeAttachment by remember { mutableStateOf<String?>(null) }
    var isStreaming by remember { mutableStateOf(false) }
    var streamJob by remember { mutableStateOf<Job?>(null) }

    var studioSystemInstruction by rememberSaveable {
        mutableStateOf("Fokus pada eksekusi teknis yang bersih, terukur, dan ramah pengguna.")
    }
    var studioPrompt by rememberSaveable {
        mutableStateOf("Susun strategi peluncuran fitur baru NawakAi.")
    }
    var studioJsonSchema by rememberSaveable { mutableStateOf(false) }
    var studioGrounding by rememberSaveable { mutableStateOf(false) }
    var studioRunning by remember { mutableStateOf(false) }
    var studioError by remember { mutableStateOf<String?>(null) }
    var studioResults by remember { mutableStateOf<List<StudioAgentResultItem>>(emptyList()) }

    var showAttachmentDialog by remember { mutableStateOf(false) }
    var showVoiceLive by remember { mutableStateOf(false) }
    var autoInstallApk by remember { mutableStateOf(store.loadAutoInstallApk()) }
    var checkingApkUpdate by remember { mutableStateOf(false) }
    var apkCheckResult by remember {
        mutableStateOf(
            NawakApkCheckResult(
                status = NawakApkCheckStatus.IDLE,
                message = "Ketuk Cek Update untuk memeriksa rilis GitHub."
            )
        )
    }
    var apkDownloadProgress by remember { mutableStateOf(NawakApkDownloadProgress()) }
    var downloadedApkFile by remember { mutableStateOf<File?>(null) }
    var pendingPermissionApkFile by remember { mutableStateOf<File?>(null) }

    val drawerState = rememberDrawerState(DrawerValue.Closed)
    val listState = rememberLazyListState()
    val t = stringsFor(language)

    val activeConversation = conversations.firstOrNull { it.id == activeConvId } ?: conversations.firstOrNull()
    val activeWorkspace = workspaces.firstOrNull { it.id == activeWorkspaceId } ?: workspaces.first()
    val isEmptyChat = activeConversation == null || activeConversation.messages.isEmpty()
    val showModeSwitcher = destination == NawakDestination.OBROLAN && isEmptyChat && !isStreaming && !modeConfirmed

    BackHandler(enabled = drawerState.isOpen || showVoiceLive) {
        if (showVoiceLive) {
            showVoiceLive = false
        } else {
            scope.launch { drawerState.close() }
        }
    }

    fun cancelActiveStream() {
        streamJob?.cancel()
        streamJob = null
        if (isStreaming) {
            isStreaming = false
            val updated = conversations.map { c ->
                c.copy(
                    messages = c.messages.map { m ->
                        if (m.isStreaming) {
                            m.copy(
                                isStreaming = false,
                                text = m.text.ifBlank { "Respons dihentikan." },
                                timestamp = "Baru saja"
                            )
                        } else {
                            m
                        }
                    }
                )
            }
            conversations = updated
            store.saveConversations(updated)
        }
    }

    fun runApkCheck(autoProceedInstall: Boolean = false) {
        if (checkingApkUpdate) return
        checkingApkUpdate = true
        scope.launch {
            val result = NawakApkUpdater.checkLatestRelease(NawakApkUpdater.CURRENT_VERSION)
            apkCheckResult = result
            checkingApkUpdate = false
            val release = result.release
            if (autoProceedInstall && result.status == NawakApkCheckStatus.UPDATE_AVAILABLE && release != null) {
                if (!apkDownloadProgress.active) {
                    apkDownloadProgress = NawakApkDownloadProgress(active = true, percent = 0, totalBytes = release.apkSizeBytes)
                    val dl = NawakApkUpdater.downloadApkToCache(context, release) { prog ->
                        apkDownloadProgress = prog
                    }
                    dl.onSuccess { file ->
                        downloadedApkFile = file
                        if (autoInstallApk) {
                            when (NawakApkUpdater.installApkFile(context, file)) {
                                NawakApkInstallOutcome.LAUNCHED ->
                                    snackbarHostState.showSnackbar("Membuka installer APK v${release.version}...")
                                NawakApkInstallOutcome.NEEDS_PERMISSION -> {
                                    pendingPermissionApkFile = file
                                    snackbarHostState.showSnackbar("Aktifkan izin pasang aplikasi untuk melanjutkan Auto-Install.")
                                }
                                NawakApkInstallOutcome.ERROR ->
                                    snackbarHostState.showSnackbar("Gagal membuka installer APK.")
                            }
                        }
                    }.onFailure { err ->
                        apkDownloadProgress = NawakApkDownloadProgress(active = false)
                        snackbarHostState.showSnackbar(err.message ?: "Gagal mengunduh APK.")
                    }
                }
            }
        }
    }

    fun startApkDownloadAndInstall() {
        val release = apkCheckResult.release ?: return
        if (apkDownloadProgress.active) return
        scope.launch {
            apkDownloadProgress = NawakApkDownloadProgress(active = true, percent = 0, totalBytes = release.apkSizeBytes)
            val dl = NawakApkUpdater.downloadApkToCache(context, release) { prog ->
                apkDownloadProgress = prog
            }
            dl.onSuccess { file ->
                downloadedApkFile = file
                if (autoInstallApk) {
                    when (NawakApkUpdater.installApkFile(context, file)) {
                        NawakApkInstallOutcome.LAUNCHED ->
                            snackbarHostState.showSnackbar("Pemasangan otomatis v${release.version} dijalankan...")
                        NawakApkInstallOutcome.NEEDS_PERMISSION -> {
                            pendingPermissionApkFile = file
                            snackbarHostState.showSnackbar("Izinkan sumber aplikasi ini untuk Auto-Install APK.")
                        }
                        NawakApkInstallOutcome.ERROR ->
                            snackbarHostState.showSnackbar("Gagal menjalankan installer APK.")
                    }
                } else {
                    snackbarHostState.showSnackbar("APK siap dipasang dari menu Settings.")
                }
            }.onFailure { err ->
                apkDownloadProgress = NawakApkDownloadProgress(active = false)
                snackbarHostState.showSnackbar(err.message ?: "Gagal mengunduh APK.")
            }
        }
    }

    LaunchedEffect(Unit) {
        runApkCheck(autoProceedInstall = false)
    }

    DisposableEffect(context) {
        val owner = context as? LifecycleOwner
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                val pending = pendingPermissionApkFile
                if (pending != null && pending.exists() && NawakApkUpdater.canInstallPackages(context)) {
                    pendingPermissionApkFile = null
                    NawakApkUpdater.installApkFile(context, pending)
                }
            }
        }
        owner?.lifecycle?.addObserver(observer)
        onDispose { owner?.lifecycle?.removeObserver(observer) }
    }

    fun showSnack(msg: String) {
        scope.launch { snackbarHostState.showSnackbar(msg) }
    }

    fun persistConvs(updated: List<ConversationItem>) {
        conversations = updated
        store.saveConversations(updated)
    }

    fun startNewChat() {
        cancelActiveStream()
        val id = "conv-${System.currentTimeMillis()}"
        val fresh = ConversationItem(
            id = id,
            title = t.newChat,
            mode = BottomSwitchMode.OBROLAN,
            pinned = false,
            bucket = "Hari Ini",
            messages = emptyList()
        )
        persistConvs(listOf(fresh) + conversations)
        activeConvId = id
        destination = NawakDestination.OBROLAN
        bottomMode = BottomSwitchMode.OBROLAN
        modeConfirmed = false
        activeAttachment = null
        scope.launch { drawerState.close() }
    }

    fun selectConversation(conv: ConversationItem) {
        if (conv.id != activeConvId) {
            cancelActiveStream()
        }
        activeConvId = conv.id
        bottomMode = conv.mode
        destination = if (conv.mode == BottomSwitchMode.STUDIO) NawakDestination.STUDIO else NawakDestination.OBROLAN
        modeConfirmed = conv.messages.isNotEmpty() || conv.mode == BottomSwitchMode.STUDIO
        scope.launch { drawerState.close() }
    }

    fun runStudio(overridePrompt: String? = null) {
        val targetPrompt = (overridePrompt ?: studioPrompt).trim()
        if (targetPrompt.isEmpty() || studioRunning) return
        studioRunning = true
        studioError = null
        modeConfirmed = true
        NawakSystemIntegration.postStudioProgressNotification(context, "NawakStudio Parallel", 1, 3, false)
        scope.launch {
            val res = NawakApiClient.runStudioParallel(
                baseUrlRaw = serverUrl,
                prompt = targetPrompt,
                systemInstruction = studioSystemInstruction,
                useJsonSchema = studioJsonSchema,
                useGrounding = studioGrounding,
                language = language
            )
            studioRunning = false
            if (res.ok) {
                studioResults = res.agents
                NawakSystemIntegration.postStudioProgressNotification(context, "NawakStudio Parallel", 3, 3, true)
            } else {
                studioError = res.error
                NawakSystemIntegration.postStudioProgressNotification(context, "NawakStudio", 3, 3, true)
            }
        }
    }

    fun sendChatPrompt(rawPrompt: String? = null) {
        val clean = (rawPrompt ?: draft).trim()
        if (clean.isEmpty() || isStreaming) return

        if (bottomMode == BottomSwitchMode.STUDIO && destination == NawakDestination.OBROLAN) {
            studioPrompt = clean
            if (rawPrompt == null) draft = ""
            modeConfirmed = true
            destination = NawakDestination.STUDIO
            runStudio(clean)
            return
        }

        val currentActive = activeConversation
        val targetId: String
        val priorHistory: List<PreviewMessage>
        val userMsg = PreviewMessage(
            id = "u-${System.currentTimeMillis()}",
            role = MessageRole.USER,
            text = clean,
            timestamp = "Baru saja",
            attachmentLabel = activeAttachment
        )
        val replyId = "a-${System.currentTimeMillis() + 1}"
        val placeholder = PreviewMessage(
            id = replyId,
            role = MessageRole.ASSISTANT,
            text = "",
            timestamp = "Menyusun...",
            isStreaming = true
        )

        if (currentActive == null) {
            targetId = "conv-${System.currentTimeMillis()}"
            priorHistory = emptyList()
            val created = ConversationItem(
                id = targetId,
                title = clean.take(44),
                mode = BottomSwitchMode.OBROLAN,
                pinned = false,
                bucket = "Hari Ini",
                messages = listOf(userMsg, placeholder)
            )
            persistConvs(listOf(created) + conversations)
            activeConvId = targetId
        } else {
            targetId = currentActive.id
            priorHistory = currentActive.messages
            val withPending = conversations.map { c ->
                if (c.id != targetId) c else c.copy(
                    title = if (c.messages.isEmpty()) clean.take(44) else c.title,
                    messages = c.messages + userMsg + placeholder
                )
            }
            persistConvs(withPending)
        }

        val attachmentUsed = activeAttachment.orEmpty()
        if (rawPrompt == null) draft = ""
        activeAttachment = null
        modeConfirmed = true
        destination = NawakDestination.OBROLAN
        scope.launch { drawerState.close() }
        isStreaming = true

        streamJob = scope.launch {
            try {
                val targetConv = conversations.firstOrNull { it.id == targetId }
                val targetIdx = ((targetConv?.messages?.size ?: 1) - 1).coerceAtLeast(0)
                listState.animateScrollToItem(targetIdx)

                val result = NawakApiClient.streamChat(
                    baseUrlRaw = serverUrl,
                    prompt = clean,
                    history = priorHistory,
                    personality = personality,
                    language = language,
                    workspaceBrief = "${activeWorkspace.name} — ${activeWorkspace.brief}",
                    activeSkills = skills.filter { it.active }.map { "${it.name}: ${it.instruction}" },
                    attachmentLabel = attachmentUsed,
                    onDelta = { partial ->
                        conversations = conversations.map { c ->
                            if (c.id != targetId) c else c.copy(
                                messages = c.messages.map { m ->
                                    if (m.id == replyId) m.copy(text = partial) else m
                                }
                            )
                        }
                    }
                )
                isStreaming = false
                streamJob = null
                val finalized = conversations.map { c ->
                    if (c.id != targetId) c else c.copy(
                        messages = c.messages.map { m ->
                            if (m.id != replyId) m else m.copy(
                                isStreaming = false,
                                hasError = !result.ok && !result.cancelled,
                                text = when {
                                    result.ok -> result.text.ifBlank { m.text.ifBlank { "Respons kosong diterima." } }
                                    result.cancelled -> result.text.ifBlank { m.text.ifBlank { "Respons dihentikan." } }
                                    else -> result.error ?: "Gagal terhubung ke server."
                                },
                                modelLabel = if (result.ok) result.model else null,
                                latencyMs = if (result.ok) result.latencyMs else null,
                                timestamp = "Baru saja"
                            )
                        }
                    )
                }
                persistConvs(finalized)
            } catch (_: CancellationException) {
                isStreaming = false
                streamJob = null
                val stopped = conversations.map { c ->
                    if (c.id != targetId) c else c.copy(
                        messages = c.messages.map { m ->
                            if (m.id != replyId) m else m.copy(
                                isStreaming = false,
                                text = m.text.ifBlank { "Respons dihentikan." },
                                timestamp = "Baru saja"
                            )
                        }
                    )
                }
                persistConvs(stopped)
            }
        }
    }

    @Composable
    fun DrawerBody(showCloseButton: Boolean) {
        var searchOpen by rememberSaveable { mutableStateOf(historyQuery.isNotBlank()) }
        var showAllPinned by rememberSaveable { mutableStateOf(false) }

        val filtered = remember(conversations, historyQuery, historyFilter) {
            filterConversations(conversations, historyQuery, historyFilter)
        }
        val pinnedConversations = remember(filtered) { filtered.filter { it.pinned } }
        val unpinnedConversations = remember(filtered) { filtered.filter { !it.pinned } }
        val visiblePinned = if (showAllPinned) pinnedConversations else pinnedConversations.take(4)

        val darkNow = themeMode == NawakThemeMode.DARK || (themeMode == NawakThemeMode.SYSTEM && isSystemInDarkTheme())

        Column(
            modifier = Modifier
                .fillMaxHeight()
                .background(MaterialTheme.colorScheme.surfaceContainerLow)
                .statusBarsPadding()
                .navigationBarsPadding()
        ) {
            // ChatGPT-Inspired Clean Header: Mascot + NawakAi + Search Icon + Close
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.weight(1f)
                ) {
                    NawakLauncherAvatar(size = 30.dp)
                    Text(
                        "NawakAi",
                        style = MaterialTheme.typography.titleMedium,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }

                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                    Surface(
                        onClick = {
                            val next = !searchOpen
                            searchOpen = next
                            if (!next) {
                                historyQuery = ""
                                historyFilter = HistoryFilter.SEMUA
                            }
                        },
                        shape = CircleShape,
                        color = if (searchOpen) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surface,
                        border = BorderStroke(
                            1.dp,
                            if (searchOpen) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.7f)
                        ),
                        modifier = Modifier.size(38.dp)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                Icons.Outlined.Search,
                                contentDescription = "Cari obrolan",
                                tint = if (searchOpen) MaterialTheme.colorScheme.onPrimaryContainer else MaterialTheme.colorScheme.onSurface,
                                modifier = Modifier.size(17.dp)
                            )
                        }
                    }

                    if (showCloseButton) {
                        Surface(
                            onClick = { scope.launch { drawerState.close() } },
                            shape = CircleShape,
                            color = Color.Transparent,
                            modifier = Modifier.size(38.dp)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(
                                    Icons.Outlined.Close,
                                    contentDescription = "Tutup menu",
                                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                        }
                    }
                }
            }

            // Collapsible Instant Search & Filter Chips
            AnimatedVisibility(visible = searchOpen) {
                Column(
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 4.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedTextField(
                        value = historyQuery,
                        onValueChange = { historyQuery = it },
                        placeholder = { Text(t.searchHistoryPlaceholder, style = MaterialTheme.typography.bodySmall) },
                        leadingIcon = { Icon(Icons.Outlined.Search, contentDescription = null, modifier = Modifier.size(16.dp)) },
                        trailingIcon = {
                            if (historyQuery.isNotBlank()) {
                                IconButton(onClick = { historyQuery = "" }) {
                                    Icon(Icons.Outlined.Close, contentDescription = "Bersihkan pencarian", modifier = Modifier.size(15.dp))
                                }
                            }
                        },
                        singleLine = true,
                        shape = CircleShape,
                        modifier = Modifier.fillMaxWidth()
                    )
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        HistoryFilter.entries.forEach { f ->
                            val selected = historyFilter == f
                            Surface(
                                onClick = { historyFilter = f },
                                shape = CircleShape,
                                color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surface,
                                border = BorderStroke(
                                    1.dp,
                                    if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant
                                )
                            ) {
                                Text(
                                    f.label,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                                )
                            }
                        }
                    }
                }
            }

            // Scrollable Navigation + Disematkan + Obrolan
            Column(
                modifier = Modifier
                    .weight(1f)
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 10.dp, vertical = 6.dp),
                verticalArrangement = Arrangement.spacedBy(2.dp)
            ) {
                val navSpecs = listOf(
                    Triple(NawakDestination.OBROLAN, "Obrolan", Icons.Outlined.ChatBubbleOutline),
                    Triple(NawakDestination.STUDIO, "NawakStudio", Icons.Outlined.AutoAwesome),
                    Triple(NawakDestination.WORKSPACE, "Workspace", Icons.Outlined.FolderOpen),
                    Triple(NawakDestination.EXPLORE_SKILLS, "Explore skills", Icons.Outlined.Explore),
                    Triple(NawakDestination.OMNIBRAIN, "OmniBrain", Icons.Outlined.Psychology),
                    Triple(NawakDestination.HISTORY, "History", Icons.Outlined.History),
                    Triple(NawakDestination.SETTINGS, "Settings", Icons.Outlined.Settings)
                )

                navSpecs.forEach { (dest, label, icon) ->
                    val selected = destination == dest
                    Surface(
                        onClick = {
                            destination = dest
                            if (dest == NawakDestination.OBROLAN) {
                                bottomMode = BottomSwitchMode.OBROLAN
                                if (isEmptyChat) modeConfirmed = false
                            }
                            if (dest == NawakDestination.STUDIO) {
                                bottomMode = BottomSwitchMode.STUDIO
                                modeConfirmed = true
                            }
                            scope.launch { drawerState.close() }
                        },
                        shape = RoundedCornerShape(16.dp),
                        color = if (selected) MaterialTheme.colorScheme.surface else Color.Transparent,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            Icon(
                                icon,
                                contentDescription = null,
                                tint = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.size(18.dp)
                            )
                            Text(
                                label,
                                style = MaterialTheme.typography.bodyMedium,
                                fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium,
                                color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }

                // Section 1: Disematkan (Pinned)
                if (pinnedConversations.isNotEmpty()) {
                    Spacer(Modifier.height(14.dp))
                    Text(
                        "Disematkan",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.SemiBold,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp)
                    )
                    visiblePinned.forEach { conv ->
                        val active = conv.id == activeConvId && destination == NawakDestination.OBROLAN
                        Surface(
                            onClick = { selectConversation(conv) },
                            shape = RoundedCornerShape(16.dp),
                            color = if (active) MaterialTheme.colorScheme.surface else Color.Transparent,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                modifier = Modifier.padding(start = 12.dp, end = 4.dp, top = 4.dp, bottom = 4.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(
                                    if (conv.mode == BottomSwitchMode.STUDIO) Icons.Outlined.AutoAwesome else Icons.Outlined.ChatBubbleOutline,
                                    contentDescription = null,
                                    tint = if (conv.mode == BottomSwitchMode.STUDIO) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(Modifier.width(10.dp))
                                Text(
                                    conv.title,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                    style = MaterialTheme.typography.bodySmall,
                                    fontSize = 13.sp,
                                    fontWeight = if (active) FontWeight.SemiBold else FontWeight.Normal,
                                    color = MaterialTheme.colorScheme.onSurface,
                                    modifier = Modifier.weight(1f)
                                )
                                IconButton(
                                    onClick = {
                                        persistConvs(conversations.map { if (it.id == conv.id) it.copy(pinned = false) else it })
                                    },
                                    modifier = Modifier.size(34.dp)
                                ) {
                                    Icon(
                                        Icons.Outlined.PushPin,
                                        contentDescription = "Lepas sematan ${conv.title}",
                                        tint = MaterialTheme.colorScheme.primary,
                                        modifier = Modifier.size(15.dp)
                                    )
                                }
                            }
                        }
                    }
                    if (pinnedConversations.size > 4) {
                        TextButton(
                            onClick = { showAllPinned = !showAllPinned },
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp)
                        ) {
                            Text(
                                if (showAllPinned) "Sembunyikan" else "Tampilkan lainnya",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }

                // Section 2: Obrolan (Unpinned Recent Chats)
                Spacer(Modifier.height(14.dp))
                Text(
                    "Obrolan",
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.SemiBold,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp)
                )
                if (unpinnedConversations.isNotEmpty()) {
                    unpinnedConversations.forEach { conv ->
                        val active = conv.id == activeConvId && destination == NawakDestination.OBROLAN
                        Surface(
                            onClick = { selectConversation(conv) },
                            shape = RoundedCornerShape(16.dp),
                            color = if (active) MaterialTheme.colorScheme.surface else Color.Transparent,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                modifier = Modifier.padding(start = 12.dp, end = 4.dp, top = 4.dp, bottom = 4.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    conv.title,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                    style = MaterialTheme.typography.bodySmall,
                                    fontSize = 13.sp,
                                    fontWeight = if (active) FontWeight.SemiBold else FontWeight.Normal,
                                    color = if (active) MaterialTheme.colorScheme.onSurface else MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.weight(1f)
                                )
                                IconButton(
                                    onClick = {
                                        persistConvs(conversations.map { if (it.id == conv.id) it.copy(pinned = true) else it })
                                    },
                                    modifier = Modifier.size(34.dp)
                                ) {
                                    Icon(
                                        Icons.Outlined.PushPin,
                                        contentDescription = "Sematkan ${conv.title}",
                                        tint = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.65f),
                                        modifier = Modifier.size(15.dp)
                                    )
                                }
                            }
                        }
                    }
                } else {
                    Text(
                        if (filtered.isEmpty()) "Tidak ada obrolan yang cocok." else "Semua obrolan disematkan.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                    )
                }
            }

            // Sticky Bottom Dock: [Obrolan baru] pill + Theme Toggle + [IF] Profile Badge
            HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.7f))
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 12.dp, vertical = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Button(
                    onClick = { startNewChat() },
                    shape = CircleShape,
                    contentPadding = PaddingValues(horizontal = 14.dp, vertical = 8.dp),
                    modifier = Modifier.height(40.dp)
                ) {
                    Icon(Icons.Outlined.EditNote, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(
                        t.newChat,
                        style = MaterialTheme.typography.labelLarge,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }

                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                    Surface(
                        onClick = { onThemeModeChange(if (darkNow) NawakThemeMode.LIGHT else NawakThemeMode.DARK) },
                        shape = CircleShape,
                        color = MaterialTheme.colorScheme.surface,
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.7f)),
                        modifier = Modifier.size(36.dp)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                if (darkNow) Icons.Outlined.LightMode else Icons.Outlined.DarkMode,
                                contentDescription = if (darkNow) "Aktifkan mode terang" else "Aktifkan mode gelap",
                                modifier = Modifier.size(17.dp)
                            )
                        }
                    }

                    Surface(
                        onClick = {
                            destination = NawakDestination.SETTINGS
                            scope.launch { drawerState.close() }
                        },
                        shape = CircleShape,
                        color = MaterialTheme.colorScheme.secondaryContainer,
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                        modifier = Modifier.size(36.dp)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Text(
                                "IF",
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.Bold,
                                color = MaterialTheme.colorScheme.onSecondaryContainer
                            )
                        }
                    }
                }
            }
        }
    }

    @Composable
    fun StudioPanelContent() {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Surface(
                shape = RoundedCornerShape(24.dp),
                color = MaterialTheme.colorScheme.surfaceContainer,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("System Instruction", style = MaterialTheme.typography.titleSmall)
                    OutlinedTextField(
                        value = studioSystemInstruction,
                        onValueChange = { studioSystemInstruction = it },
                        minLines = 2,
                        maxLines = 4,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }

            Surface(
                shape = RoundedCornerShape(24.dp),
                color = MaterialTheme.colorScheme.surfaceContainer,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Fitur Tambahan", style = MaterialTheme.typography.titleSmall)
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("JSON Schema", style = MaterialTheme.typography.bodySmall)
                        Switch(checked = studioJsonSchema, onCheckedChange = { studioJsonSchema = it })
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Grounding (Search)", style = MaterialTheme.typography.bodySmall)
                        Switch(checked = studioGrounding, onCheckedChange = { studioGrounding = it })
                    }
                }
            }

            OutlinedTextField(
                value = studioPrompt,
                onValueChange = { studioPrompt = it },
                placeholder = { Text(t.studioPlaceholder) },
                minLines = 2,
                shape = RoundedCornerShape(20.dp),
                modifier = Modifier.fillMaxWidth()
            )

            Button(
                onClick = { runStudio() },
                enabled = !studioRunning && studioPrompt.isNotBlank(),
                shape = CircleShape,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(46.dp)
            ) {
                if (studioRunning) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(16.dp),
                        strokeWidth = 2.dp,
                        color = MaterialTheme.colorScheme.onPrimary
                    )
                    Spacer(Modifier.width(8.dp))
                }
                Text(if (studioRunning) "Menjalankan 3 Agen Paralel..." else "Run 3 Agents Parallel")
            }

            if (studioError != null) {
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = MaterialTheme.colorScheme.errorContainer
                ) {
                    Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(
                            studioError.orEmpty(),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onErrorContainer
                        )
                        if (serverUrl.isBlank()) {
                            OutlinedButton(onClick = { destination = NawakDestination.OMNIBRAIN }) {
                                Text("Atur Server di OmniBrain")
                            }
                        }
                    }
                }
            }

            studioResults.forEach { agent ->
                Surface(
                    shape = RoundedCornerShape(22.dp),
                    color = MaterialTheme.colorScheme.surfaceContainer,
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(agent.label, style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary)
                            Text(
                                "${agent.model} · ${agent.latencyMs}ms",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Text(agent.text, style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }
    }

    val headerTitle = when (destination) {
        NawakDestination.OBROLAN -> activeConversation?.title ?: "NawakAi"
        NawakDestination.STUDIO -> "NawakStudio"
        NawakDestination.WORKSPACE -> "Workspace"
        NawakDestination.EXPLORE_SKILLS -> "Explore skills"
        NawakDestination.OMNIBRAIN -> "OmniBrain"
        NawakDestination.HISTORY -> "History"
        NawakDestination.SETTINGS -> t.settingsTitle
    }

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val sizeClass = classifyWindowWidthDp(maxWidth.value)
        val usePersistentSidebar = sizeClass != NawakWindowSizeClass.COMPACT
        val showFoldableSplit = sizeClass == NawakWindowSizeClass.EXPANDED && destination == NawakDestination.OBROLAN

        @Composable
        fun MainWorkspaceScaffold() {
            Scaffold(
                containerColor = MaterialTheme.colorScheme.background,
                snackbarHost = { SnackbarHost(snackbarHostState) },
                topBar = {
                    Column {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .statusBarsPadding()
                                .height(56.dp)
                                .padding(horizontal = 12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                modifier = Modifier.weight(1f)
                            ) {
                                if (!usePersistentSidebar) {
                                    IconButton(onClick = { scope.launch { drawerState.open() } }) {
                                        Icon(Icons.Outlined.Menu, contentDescription = "Buka menu geser")
                                    }
                                }
                                Text(
                                    headerTitle,
                                    style = MaterialTheme.typography.titleMedium,
                                    fontWeight = FontWeight.Bold,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }

                            Row(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                if ((destination == NawakDestination.OBROLAN && !isEmptyChat) || destination == NawakDestination.STUDIO) {
                                    Surface(
                                        onClick = { startNewChat() },
                                        shape = CircleShape,
                                        color = MaterialTheme.colorScheme.surface.copy(alpha = 0.85f),
                                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.8f)),
                                        modifier = Modifier.size(36.dp)
                                    ) {
                                        Box(contentAlignment = Alignment.Center) {
                                            Icon(
                                                Icons.Outlined.EditNote,
                                                contentDescription = t.newChat,
                                                modifier = Modifier.size(16.dp)
                                            )
                                        }
                                    }
                                }

                                Surface(
                                    onClick = { showVoiceLive = true },
                                    shape = CircleShape,
                                    color = MaterialTheme.colorScheme.surface.copy(alpha = 0.85f),
                                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.8f))
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                                    ) {
                                        Icon(
                                            Icons.Outlined.GraphicEq,
                                            contentDescription = null,
                                            tint = MaterialTheme.colorScheme.primary,
                                            modifier = Modifier.size(15.dp)
                                        )
                                        Text(
                                            "NawakLive",
                                            style = MaterialTheme.typography.labelMedium,
                                            fontWeight = FontWeight.SemiBold,
                                            maxLines = 1
                                        )
                                    }
                                }
                            }
                        }
                        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.6f))
                    }
                },
                bottomBar = {
                    if (destination == NawakDestination.OBROLAN) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .navigationBarsPadding()
                                .imePadding()
                                .padding(horizontal = 16.dp, vertical = 10.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            // Compact Transparent Auto-Hiding Mode Switcher (Obrolan | Studio)
                            AnimatedVisibility(
                                visible = showModeSwitcher,
                                enter = fadeIn(tween(180)),
                                exit = fadeOut(tween(150))
                            ) {
                                Row(
                                    modifier = Modifier.padding(bottom = 10.dp),
                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    BottomSwitchMode.entries.forEach { mode ->
                                        val selected = bottomMode == mode
                                        Surface(
                                            onClick = { bottomMode = mode },
                                            shape = CircleShape,
                                            color = if (selected) {
                                                MaterialTheme.colorScheme.surfaceContainer.copy(alpha = 0.85f)
                                            } else {
                                                Color.Transparent
                                            },
                                            border = if (selected) {
                                                BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.55f))
                                            } else {
                                                null
                                            }
                                        ) {
                                            Text(
                                                mode.label,
                                                style = MaterialTheme.typography.labelMedium,
                                                fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium,
                                                color = if (selected) MaterialTheme.colorScheme.onSurface else MaterialTheme.colorScheme.onSurfaceVariant,
                                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp)
                                            )
                                        }
                                    }
                                }
                            }

                            // Gemini-Style Concentric Capsule Chatbox
                            val hasText = draft.isNotBlank()
                            Surface(
                                shape = if (activeAttachment != null) RoundedCornerShape(26.dp) else CircleShape,
                                color = MaterialTheme.colorScheme.surfaceContainer,
                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.5f)),
                                modifier = Modifier
                                    .widthIn(max = 740.dp)
                                    .fillMaxWidth()
                            ) {
                                Column(
                                    modifier = Modifier.padding(
                                        start = 8.dp,
                                        end = 6.dp,
                                        top = if (activeAttachment != null) 10.dp else 6.dp,
                                        bottom = 6.dp
                                    )
                                ) {
                                    if (activeAttachment != null) {
                                        Surface(
                                            shape = CircleShape,
                                            color = MaterialTheme.colorScheme.primaryContainer,
                                            modifier = Modifier.padding(start = 8.dp, bottom = 6.dp)
                                        ) {
                                            Row(
                                                verticalAlignment = Alignment.CenterVertically,
                                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                            ) {
                                                Text(
                                                    activeAttachment.orEmpty(),
                                                    style = MaterialTheme.typography.labelSmall,
                                                    color = MaterialTheme.colorScheme.onPrimaryContainer
                                                )
                                                Spacer(Modifier.width(4.dp))
                                                Icon(
                                                    Icons.Outlined.Close,
                                                    contentDescription = "Hapus lampiran",
                                                    tint = MaterialTheme.colorScheme.onPrimaryContainer,
                                                    modifier = Modifier
                                                        .size(14.dp)
                                                        .clickable { activeAttachment = null }
                                                )
                                            }
                                        }
                                    }

                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        IconButton(
                                            onClick = { showAttachmentDialog = true },
                                            modifier = Modifier.size(42.dp)
                                        ) {
                                            Icon(
                                                Icons.Outlined.Add,
                                                contentDescription = "Tambah lampiran",
                                                tint = MaterialTheme.colorScheme.onSurfaceVariant
                                            )
                                        }

                                        TextField(
                                            value = draft,
                                            onValueChange = { draft = it },
                                            placeholder = {
                                                Text(
                                                    if (bottomMode == BottomSwitchMode.STUDIO) t.studioPromptShort else t.composerPlaceholder,
                                                    maxLines = 1,
                                                    overflow = TextOverflow.Ellipsis,
                                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                                )
                                            },
                                            colors = TextFieldDefaults.colors(
                                                focusedContainerColor = Color.Transparent,
                                                unfocusedContainerColor = Color.Transparent,
                                                focusedIndicatorColor = Color.Transparent,
                                                unfocusedIndicatorColor = Color.Transparent
                                            ),
                                            singleLine = true,
                                            modifier = Modifier.weight(1f)
                                        )

                                        IconButton(
                                            onClick = { showVoiceLive = true },
                                            modifier = Modifier.size(42.dp)
                                        ) {
                                            Icon(
                                                Icons.Outlined.Mic,
                                                contentDescription = "Input suara NawakLive",
                                                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                                modifier = Modifier.size(20.dp)
                                            )
                                        }

                                        when {
                                            isStreaming -> {
                                                Surface(
                                                    onClick = { cancelActiveStream() },
                                                    shape = CircleShape,
                                                    color = MaterialTheme.colorScheme.surfaceContainerHigh,
                                                    modifier = Modifier.size(42.dp)
                                                ) {
                                                    Box(contentAlignment = Alignment.Center) {
                                                        Icon(
                                                            Icons.Outlined.Stop,
                                                            contentDescription = "Hentikan respons",
                                                            tint = MaterialTheme.colorScheme.onSurface,
                                                            modifier = Modifier.size(18.dp)
                                                        )
                                                    }
                                                }
                                            }
                                            hasText -> {
                                                Surface(
                                                    onClick = { sendChatPrompt() },
                                                    shape = CircleShape,
                                                    color = MaterialTheme.colorScheme.primary,
                                                    modifier = Modifier.size(42.dp)
                                                ) {
                                                    Box(contentAlignment = Alignment.Center) {
                                                        Icon(
                                                            Icons.Outlined.ArrowUpward,
                                                            contentDescription = "Kirim",
                                                            tint = MaterialTheme.colorScheme.onPrimary,
                                                            modifier = Modifier.size(20.dp)
                                                        )
                                                    }
                                                }
                                            }
                                            else -> {
                                                Surface(
                                                    onClick = { showVoiceLive = true },
                                                    shape = CircleShape,
                                                    color = MaterialTheme.colorScheme.primary.copy(alpha = 0.18f),
                                                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.25f)),
                                                    modifier = Modifier.size(42.dp)
                                                ) {
                                                    Box(contentAlignment = Alignment.Center) {
                                                        Icon(
                                                            Icons.Outlined.GraphicEq,
                                                            contentDescription = "Buka NawakLive",
                                                            tint = MaterialTheme.colorScheme.primary,
                                                            modifier = Modifier.size(20.dp)
                                                        )
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            ) { innerPadding ->
                Row(modifier = Modifier.fillMaxSize().padding(innerPadding)) {
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxHeight(),
                        contentAlignment = Alignment.TopCenter
                    ) {
                        Box(
                            modifier = Modifier
                                .widthIn(max = 740.dp)
                                .fillMaxSize()
                                .padding(horizontal = 16.dp)
                        ) {
                            when (destination) {
                                NawakDestination.OBROLAN -> {
                                    if (isEmptyChat) {
                                        // Centered Empty Hero matching Web Preview
                                        Box(
                                            modifier = Modifier
                                                .fillMaxSize()
                                                .padding(vertical = 24.dp),
                                            contentAlignment = Alignment.Center
                                        ) {
                                            Crossfade(
                                                targetState = bottomMode,
                                                animationSpec = tween(220),
                                                label = "heroCrossfade"
                                            ) { mode ->
                                                Column(
                                                    horizontalAlignment = Alignment.CenterHorizontally,
                                                    verticalArrangement = Arrangement.spacedBy(14.dp),
                                                    modifier = Modifier
                                                        .widthIn(max = 420.dp)
                                                        .padding(horizontal = 8.dp)
                                                ) {
                                                    if (mode == BottomSwitchMode.OBROLAN) {
                                                        NawakLauncherAvatar(size = 52.dp)
                                                        Text(
                                                            t.heroChatTitle,
                                                            style = MaterialTheme.typography.headlineSmall,
                                                            fontWeight = FontWeight.Bold,
                                                            textAlign = TextAlign.Center,
                                                            modifier = Modifier.semantics { heading() }
                                                        )
                                                        Text(
                                                            "${t.taglineShort} · ${activeWorkspace.name}",
                                                            style = MaterialTheme.typography.bodySmall,
                                                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                                                            textAlign = TextAlign.Center
                                                        )
                                                        Surface(
                                                            onClick = { sendChatPrompt(t.startPromptSuggestion) },
                                                            shape = CircleShape,
                                                            color = MaterialTheme.colorScheme.surface,
                                                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                                                        ) {
                                                            Text(
                                                                t.startPromptSuggestion,
                                                                style = MaterialTheme.typography.labelMedium,
                                                                color = MaterialTheme.colorScheme.onSurface,
                                                                textAlign = TextAlign.Center,
                                                                modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp)
                                                            )
                                                        }
                                                    } else {
                                                        Surface(
                                                            shape = CircleShape,
                                                            color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.7f),
                                                            modifier = Modifier.size(48.dp)
                                                        ) {
                                                            Box(contentAlignment = Alignment.Center) {
                                                                Icon(
                                                                    Icons.Outlined.AutoAwesome,
                                                                    contentDescription = null,
                                                                    tint = MaterialTheme.colorScheme.onPrimaryContainer,
                                                                    modifier = Modifier.size(22.dp)
                                                                )
                                                            }
                                                        }
                                                        Text(
                                                            t.heroStudioTitle,
                                                            style = MaterialTheme.typography.headlineSmall,
                                                            fontWeight = FontWeight.Bold,
                                                            textAlign = TextAlign.Center,
                                                            modifier = Modifier.semantics { heading() }
                                                        )
                                                        Text(
                                                            "NawakStudio · 3-Agent Parallel · ${activeWorkspace.name}",
                                                            style = MaterialTheme.typography.bodySmall,
                                                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                                                            textAlign = TextAlign.Center
                                                        )
                                                        FlowRow(
                                                            horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
                                                            verticalArrangement = Arrangement.spacedBy(8.dp)
                                                        ) {
                                                            Surface(
                                                                onClick = { studioJsonSchema = !studioJsonSchema },
                                                                shape = CircleShape,
                                                                color = if (studioJsonSchema) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surface,
                                                                border = BorderStroke(1.dp, if (studioJsonSchema) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant)
                                                            ) {
                                                                Text(
                                                                    "JSON Schema",
                                                                    style = MaterialTheme.typography.labelMedium,
                                                                    color = if (studioJsonSchema) MaterialTheme.colorScheme.onPrimaryContainer else MaterialTheme.colorScheme.onSurfaceVariant,
                                                                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp)
                                                                )
                                                            }
                                                            Surface(
                                                                onClick = { studioGrounding = !studioGrounding },
                                                                shape = CircleShape,
                                                                color = if (studioGrounding) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surface,
                                                                border = BorderStroke(1.dp, if (studioGrounding) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant)
                                                            ) {
                                                                Text(
                                                                    "Google Search",
                                                                    style = MaterialTheme.typography.labelMedium,
                                                                    color = if (studioGrounding) MaterialTheme.colorScheme.onPrimaryContainer else MaterialTheme.colorScheme.onSurfaceVariant,
                                                                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp)
                                                                )
                                                            }
                                                            Surface(
                                                                onClick = {
                                                                    modeConfirmed = true
                                                                    destination = NawakDestination.STUDIO
                                                                },
                                                                shape = CircleShape,
                                                                color = MaterialTheme.colorScheme.surface,
                                                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                                                            ) {
                                                                Text(
                                                                    "Buka Panel",
                                                                    style = MaterialTheme.typography.labelMedium,
                                                                    color = MaterialTheme.colorScheme.onSurface,
                                                                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp)
                                                                )
                                                            }
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    } else {
                                        val msgs = activeConversation?.messages.orEmpty()
                                        LazyColumn(
                                            state = listState,
                                            contentPadding = PaddingValues(top = 12.dp, bottom = 20.dp),
                                            verticalArrangement = Arrangement.spacedBy(18.dp),
                                            modifier = Modifier.fillMaxSize()
                                        ) {
                                            items(msgs, key = { it.id }) { m ->
                                                if (m.role == MessageRole.USER) {
                                                    Column(
                                                        modifier = Modifier.fillMaxWidth(),
                                                        horizontalAlignment = Alignment.End
                                                    ) {
                                                        Text(
                                                            if (m.attachmentLabel != null) "User · ${m.attachmentLabel}" else "User",
                                                            style = MaterialTheme.typography.labelSmall,
                                                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                                                            modifier = Modifier.padding(end = 6.dp, bottom = 4.dp)
                                                        )
                                                        Surface(
                                                            shape = RoundedCornerShape(
                                                                topStart = 24.dp,
                                                                topEnd = 24.dp,
                                                                bottomStart = 24.dp,
                                                                bottomEnd = 6.dp
                                                            ),
                                                            color = MaterialTheme.colorScheme.primaryContainer,
                                                            modifier = Modifier.widthIn(max = 520.dp)
                                                        ) {
                                                            Text(
                                                                m.text,
                                                                style = MaterialTheme.typography.bodyMedium,
                                                                color = MaterialTheme.colorScheme.onPrimaryContainer,
                                                                modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp)
                                                            )
                                                        }
                                                    }
                                                } else {
                                                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                                        Row(
                                                            verticalAlignment = Alignment.CenterVertically,
                                                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                                                        ) {
                                                            NawakLauncherAvatar(size = 28.dp)
                                                            Text("NawakAi", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                                                        }
                                                        Text(
                                                            m.text.ifBlank { if (m.isStreaming) "Menyusun jawaban..." else "" },
                                                            style = MaterialTheme.typography.bodyLarge,
                                                            color = if (m.hasError) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurface
                                                        )
                                                        if (m.hasError && serverUrl.isBlank()) {
                                                            OutlinedButton(onClick = { destination = NawakDestination.OMNIBRAIN }) {
                                                                Text("Atur URL Server di OmniBrain")
                                                            }
                                                        }
                                                        m.steps.forEach { step ->
                                                            Surface(
                                                                shape = RoundedCornerShape(24.dp),
                                                                color = MaterialTheme.colorScheme.surface,
                                                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                                                modifier = Modifier.fillMaxWidth()
                                                            ) {
                                                                Column(modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp)) {
                                                                    Text(
                                                                        "${step.number} ${step.title}",
                                                                        style = MaterialTheme.typography.titleSmall,
                                                                        color = MaterialTheme.colorScheme.primary
                                                                    )
                                                                    Text(
                                                                        step.subtitle,
                                                                        style = MaterialTheme.typography.bodySmall,
                                                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                                                    )
                                                                }
                                                            }
                                                        }
                                                        if (!m.isStreaming) {
                                                            Row(
                                                                modifier = Modifier.fillMaxWidth(),
                                                                horizontalArrangement = Arrangement.SpaceBetween,
                                                                verticalAlignment = Alignment.CenterVertically
                                                            ) {
                                                                Text(
                                                                    if (m.modelLabel != null) "${m.modelLabel} · ${m.latencyMs ?: 0}ms" else m.timestamp,
                                                                    style = MaterialTheme.typography.labelSmall,
                                                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                                                )
                                                                Row(horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                                                                    IconButton(onClick = {
                                                                        clipboard.setText(AnnotatedString(m.text))
                                                                        showSnack("Disalin ke clipboard")
                                                                    }) {
                                                                        Icon(Icons.Outlined.ContentCopy, contentDescription = "Salin", modifier = Modifier.size(16.dp))
                                                                    }
                                                                    IconButton(onClick = {
                                                                        val updated = conversations.map { c ->
                                                                            if (c.id != activeConvId) c else c.copy(
                                                                                messages = c.messages.map { msg ->
                                                                                    if (msg.id == m.id) msg.copy(feedback = MessageFeedback.HELPFUL) else msg
                                                                                }
                                                                            )
                                                                        }
                                                                        persistConvs(updated)
                                                                        showSnack("Feedback membantu dicatat")
                                                                    }) {
                                                                        Icon(
                                                                            Icons.Outlined.ThumbUp,
                                                                            contentDescription = "Membantu",
                                                                            tint = if (m.feedback == MessageFeedback.HELPFUL) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                                                                            modifier = Modifier.size(16.dp)
                                                                        )
                                                                    }
                                                                    IconButton(onClick = {
                                                                        val updated = conversations.map { c ->
                                                                            if (c.id != activeConvId) c else c.copy(
                                                                                messages = c.messages.map { msg ->
                                                                                    if (msg.id == m.id) msg.copy(feedback = MessageFeedback.NEEDS_WORK) else msg
                                                                                }
                                                                            )
                                                                        }
                                                                        persistConvs(updated)
                                                                        showSnack("Catatan perbaikan disimpan")
                                                                    }) {
                                                                        Icon(
                                                                            Icons.Outlined.ThumbDown,
                                                                            contentDescription = "Perlu perbaikan",
                                                                            tint = if (m.feedback == MessageFeedback.NEEDS_WORK) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                                                                            modifier = Modifier.size(16.dp)
                                                                        )
                                                                    }
                                                                }
                                                            }
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }

                                NawakDestination.STUDIO -> {
                                    Box(modifier = Modifier.fillMaxSize().padding(top = 12.dp)) {
                                        StudioPanelContent()
                                    }
                                }

                                NawakDestination.WORKSPACE -> {
                                    Column(
                                        modifier = Modifier
                                            .fillMaxSize()
                                            .verticalScroll(rememberScrollState())
                                            .padding(vertical = 12.dp),
                                        verticalArrangement = Arrangement.spacedBy(12.dp)
                                    ) {
                                        Text("Workspace", style = MaterialTheme.typography.headlineSmall)
                                        Text("${workspaces.size} Proyek Aktif · Tersimpan di perangkat", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                        workspaces.forEach { ws ->
                                            val isSelected = ws.id == activeWorkspaceId
                                            Surface(
                                                onClick = {
                                                    activeWorkspaceId = ws.id
                                                    showSnack("Proyek aktif: ${ws.name}")
                                                },
                                                shape = RoundedCornerShape(24.dp),
                                                color = MaterialTheme.colorScheme.surfaceContainer,
                                                border = BorderStroke(if (isSelected) 2.dp else 1.dp, if (isSelected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant),
                                                modifier = Modifier.fillMaxWidth()
                                            ) {
                                                Column(modifier = Modifier.padding(16.dp)) {
                                                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                                        Text(ws.name, style = MaterialTheme.typography.titleSmall)
                                                        Text(ws.status, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                                                    }
                                                    Text(ws.subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                                    Spacer(Modifier.height(4.dp))
                                                    Text(ws.brief, style = MaterialTheme.typography.bodySmall)
                                                }
                                            }
                                        }
                                        Text("Prompt Tersimpan & Template", style = MaterialTheme.typography.titleMedium)
                                        NawakPreviewDefaults.defaultSavedPrompts.forEach { tpl ->
                                            Surface(
                                                shape = RoundedCornerShape(20.dp),
                                                color = MaterialTheme.colorScheme.surfaceContainer,
                                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                                modifier = Modifier.fillMaxWidth()
                                            ) {
                                                Row(
                                                    modifier = Modifier.padding(14.dp),
                                                    verticalAlignment = Alignment.CenterVertically,
                                                    horizontalArrangement = Arrangement.SpaceBetween
                                                ) {
                                                    Column(modifier = Modifier.weight(1f).padding(end = 8.dp)) {
                                                        Text(tpl.title, style = MaterialTheme.typography.titleSmall)
                                                        Text(tpl.prompt, maxLines = 1, overflow = TextOverflow.Ellipsis, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                                    }
                                                    Button(onClick = {
                                                        studioSystemInstruction = tpl.systemInstruction
                                                        studioPrompt = tpl.prompt
                                                        bottomMode = BottomSwitchMode.STUDIO
                                                        modeConfirmed = true
                                                        destination = NawakDestination.STUDIO
                                                        runStudio(tpl.prompt)
                                                    }) {
                                                        Text("Studio ↗")
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }

                                NawakDestination.EXPLORE_SKILLS -> {
                                    var skillFilter by rememberSaveable { mutableStateOf("Semua") }
                                    Column(
                                        modifier = Modifier
                                            .fillMaxSize()
                                            .verticalScroll(rememberScrollState())
                                            .padding(vertical = 12.dp),
                                        verticalArrangement = Arrangement.spacedBy(12.dp)
                                    ) {
                                        Text("Workspace Skills", style = MaterialTheme.typography.headlineSmall)
                                        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                            listOf("Semua", "Aktif", "Coding", "Kreatif").forEach { tab ->
                                                FilterChip(
                                                    selected = skillFilter == tab,
                                                    onClick = { skillFilter = tab },
                                                    label = { Text(tab) }
                                                )
                                            }
                                        }
                                        skills.filter {
                                            when (skillFilter) {
                                                "Aktif" -> it.active
                                                "Coding", "Kreatif" -> it.category == skillFilter
                                                else -> true
                                            }
                                        }.forEach { skill ->
                                            Surface(
                                                shape = RoundedCornerShape(24.dp),
                                                color = MaterialTheme.colorScheme.surfaceContainer,
                                                border = BorderStroke(1.dp, if (skill.active) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant),
                                                modifier = Modifier.fillMaxWidth()
                                            ) {
                                                Row(
                                                    modifier = Modifier.padding(16.dp),
                                                    verticalAlignment = Alignment.CenterVertically,
                                                    horizontalArrangement = Arrangement.SpaceBetween
                                                ) {
                                                    Column(modifier = Modifier.weight(1f).padding(end = 12.dp)) {
                                                        Text(skill.name, style = MaterialTheme.typography.titleSmall)
                                                        Text(skill.description, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                                    }
                                                    Switch(
                                                        checked = skill.active,
                                                        onCheckedChange = { checked ->
                                                            val next = skills.map { if (it.id == skill.id) it.copy(active = checked) else it }
                                                            skills = next
                                                            store.saveActiveSkills(next)
                                                        }
                                                    )
                                                }
                                            }
                                        }
                                    }
                                }

                                NawakDestination.OMNIBRAIN -> {
                                    var probeStatus by remember { mutableStateOf<String?>(null) }
                                    var probing by remember { mutableStateOf(false) }
                                    Column(
                                        modifier = Modifier
                                            .fillMaxSize()
                                            .verticalScroll(rememberScrollState())
                                            .padding(vertical = 12.dp),
                                        verticalArrangement = Arrangement.spacedBy(12.dp)
                                    ) {
                                        Text("OmniBrain", style = MaterialTheme.typography.headlineSmall)
                                        Text("agent-itsmefsw gateway & NawakAi Server Bridge", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)

                                        Surface(
                                            shape = RoundedCornerShape(24.dp),
                                            color = MaterialTheme.colorScheme.surfaceContainer,
                                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                            modifier = Modifier.fillMaxWidth()
                                        ) {
                                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                                Text("URL Server NawakAi / OmniRoute", style = MaterialTheme.typography.titleSmall)
                                                OutlinedTextField(
                                                    value = serverUrl,
                                                    onValueChange = {
                                                        serverUrl = it
                                                        store.saveServerUrl(it)
                                                    },
                                                    placeholder = { Text("https://app-url-kamu.run.app") },
                                                    singleLine = true,
                                                    modifier = Modifier.fillMaxWidth()
                                                )
                                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                                    Button(
                                                        enabled = !probing,
                                                        onClick = {
                                                            probing = true
                                                            scope.launch {
                                                                val res = NawakApiClient.probeServer(serverUrl)
                                                                probing = false
                                                                probeStatus = res.message
                                                            }
                                                        }
                                                    ) {
                                                        Text(if (probing) "Mengecek..." else "Cek Koneksi")
                                                    }
                                                }
                                                if (probeStatus != null) {
                                                    Text(probeStatus.orEmpty(), style = MaterialTheme.typography.bodySmall)
                                                }
                                            }
                                        }

                                        Surface(
                                            shape = RoundedCornerShape(24.dp),
                                            color = MaterialTheme.colorScheme.surfaceContainer,
                                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                            modifier = Modifier.fillMaxWidth()
                                        ) {
                                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                                Text("Auto-Combo 6-Factor Formula", style = MaterialTheme.typography.titleSmall)
                                                Text(
                                                    "0.25(Health) + 0.20(Quota) + 0.20(CostInv) + 0.15(LatencyInv) + 0.10(TaskFit) + 0.10(Stability)",
                                                    style = MaterialTheme.typography.bodySmall,
                                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                                )
                                                LinearProgressIndicator(progress = { 0.92f }, modifier = Modifier.fillMaxWidth())
                                            }
                                        }
                                    }
                                }

                                NawakDestination.HISTORY -> {
                                    val filtered = filterConversations(conversations, historyQuery, historyFilter)
                                    Column(
                                        modifier = Modifier
                                            .fillMaxSize()
                                            .verticalScroll(rememberScrollState())
                                            .padding(vertical = 12.dp),
                                        verticalArrangement = Arrangement.spacedBy(10.dp)
                                    ) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Text("History", style = MaterialTheme.typography.headlineSmall)
                                            Button(onClick = { startNewChat() }) { Text("+ ${t.newChat}") }
                                        }
                                        OutlinedTextField(
                                            value = historyQuery,
                                            onValueChange = { historyQuery = it },
                                            placeholder = { Text(t.searchHistoryPlaceholder) },
                                            singleLine = true,
                                            shape = CircleShape,
                                            modifier = Modifier.fillMaxWidth()
                                        )
                                        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                            HistoryFilter.entries.forEach { f ->
                                                FilterChip(
                                                    selected = historyFilter == f,
                                                    onClick = { historyFilter = f },
                                                    label = { Text(f.label) }
                                                )
                                            }
                                        }
                                        filtered.forEach { conv ->
                                            Surface(
                                                shape = RoundedCornerShape(20.dp),
                                                color = MaterialTheme.colorScheme.surfaceContainer,
                                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                                modifier = Modifier.fillMaxWidth()
                                            ) {
                                                Row(
                                                    modifier = Modifier
                                                        .clickable { selectConversation(conv) }
                                                        .padding(14.dp),
                                                    verticalAlignment = Alignment.CenterVertically
                                                ) {
                                                    Column(modifier = Modifier.weight(1f)) {
                                                        Text(conv.title, style = MaterialTheme.typography.titleSmall)
                                                        Text(
                                                            "${conv.mode.label} · ${conv.messages.size} pesan · ${conv.bucket}",
                                                            style = MaterialTheme.typography.bodySmall,
                                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                                        )
                                                    }
                                                    IconButton(onClick = {
                                                        persistConvs(conversations.map { if (it.id == conv.id) it.copy(pinned = !it.pinned) else it })
                                                    }) {
                                                        Icon(
                                                            Icons.Outlined.PushPin,
                                                            contentDescription = "Pin",
                                                            tint = if (conv.pinned) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant
                                                        )
                                                    }
                                                    IconButton(onClick = {
                                                        if (conv.id == activeConvId) cancelActiveStream()
                                                        val next = conversations.filterNot { it.id == conv.id }
                                                        persistConvs(next)
                                                        if (activeConvId == conv.id) activeConvId = next.firstOrNull()?.id.orEmpty()
                                                    }) {
                                                        Icon(Icons.Outlined.DeleteOutline, contentDescription = "Hapus")
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }

                                NawakDestination.SETTINGS -> {
                                    Column(
                                        modifier = Modifier
                                            .fillMaxSize()
                                            .verticalScroll(rememberScrollState())
                                            .padding(vertical = 12.dp),
                                        verticalArrangement = Arrangement.spacedBy(14.dp)
                                    ) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                                NawakLauncherAvatar(size = 36.dp)
                                                Text(t.settingsTitle, style = MaterialTheme.typography.headlineSmall)
                                            }
                                            Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                                LanguageCode.entries.forEach { lang ->
                                                    FilterChip(
                                                        selected = language == lang,
                                                        onClick = {
                                                            language = lang
                                                            store.saveLanguage(lang)
                                                        },
                                                        label = { Text(lang.shortLabel) }
                                                    )
                                                }
                                            }
                                        }

                                        // 5 Palet Launcher (Aurora Signature)
                                        Surface(
                                            shape = RoundedCornerShape(24.dp),
                                            color = MaterialTheme.colorScheme.surfaceContainer,
                                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                            modifier = Modifier.fillMaxWidth()
                                        ) {
                                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                                                Text("Tema & Palet Launcher", style = MaterialTheme.typography.titleSmall)
                                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                                    NawakLauncherPalette.entries.forEach { p ->
                                                        Column(
                                                            horizontalAlignment = Alignment.CenterHorizontally,
                                                            modifier = Modifier
                                                                .weight(1f)
                                                                .clickable { onPaletteChange(p) }
                                                                .padding(4.dp)
                                                        ) {
                                                            Box(
                                                                modifier = Modifier
                                                                    .size(36.dp)
                                                                    .clip(CircleShape)
                                                                    .background(p.primaryLight)
                                                                    .then(
                                                                        if (palette == p) Modifier.border(2.5.dp, MaterialTheme.colorScheme.onSurface, CircleShape) else Modifier
                                                                    ),
                                                                contentAlignment = Alignment.Center
                                                            ) {
                                                                if (palette == p) {
                                                                    Icon(
                                                                        Icons.Outlined.Check,
                                                                        contentDescription = null,
                                                                        tint = Color.White,
                                                                        modifier = Modifier.size(16.dp)
                                                                    )
                                                                }
                                                            }
                                                            Spacer(Modifier.height(4.dp))
                                                            Text(
                                                                p.shortLabel,
                                                                style = MaterialTheme.typography.labelSmall,
                                                                fontSize = 10.5.sp,
                                                                textAlign = TextAlign.Center,
                                                                maxLines = 1
                                                            )
                                                        }
                                                    }
                                                }
                                                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                                    NawakThemeMode.entries.forEach { m ->
                                                        FilterChip(selected = themeMode == m, onClick = { onThemeModeChange(m) }, label = { Text(m.label) })
                                                    }
                                                    NawakSurfaceStyle.entries.forEach { s ->
                                                        FilterChip(selected = surfaceStyle == s, onClick = { onSurfaceStyleChange(s) }, label = { Text(s.label) })
                                                    }
                                                }
                                            }
                                        }

                                        // Kepribadian
                                        Surface(
                                            shape = RoundedCornerShape(24.dp),
                                            color = MaterialTheme.colorScheme.surfaceContainer,
                                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                            modifier = Modifier.fillMaxWidth()
                                        ) {
                                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                                Text("Kepribadian", style = MaterialTheme.typography.titleSmall)
                                                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                                    PersonalityMode.entries.forEach { p ->
                                                        FilterChip(
                                                            selected = personality == p,
                                                            onClick = {
                                                                personality = p
                                                                store.savePersonality(p)
                                                            },
                                                            label = { Text(p.label) }
                                                        )
                                                    }
                                                }
                                            }
                                        }

                                        // Menu Update APK & Auto-Install
                                        Surface(
                                            shape = RoundedCornerShape(24.dp),
                                            color = MaterialTheme.colorScheme.surfaceContainer,
                                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                            modifier = Modifier.fillMaxWidth()
                                        ) {
                                            Column(
                                                modifier = Modifier.padding(16.dp),
                                                verticalArrangement = Arrangement.spacedBy(10.dp)
                                            ) {
                                                Row(
                                                    verticalAlignment = Alignment.CenterVertically,
                                                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                                                ) {
                                                    Icon(
                                                        Icons.Outlined.SystemUpdate,
                                                        contentDescription = null,
                                                        tint = MaterialTheme.colorScheme.primary
                                                    )
                                                    Column(modifier = Modifier.weight(1f)) {
                                                        Text(
                                                            "Update APK & Auto-Install",
                                                            style = MaterialTheme.typography.titleSmall
                                                        )
                                                        Text(
                                                            "Versi terpasang: v${NawakApkUpdater.CURRENT_VERSION} • ${apkCheckResult.message}",
                                                            style = MaterialTheme.typography.bodySmall,
                                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                                        )
                                                    }
                                                }
                                                val rel = apkCheckResult.release
                                                if (rel != null) {
                                                    Surface(
                                                        shape = RoundedCornerShape(16.dp),
                                                        color = MaterialTheme.colorScheme.surface,
                                                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                                        modifier = Modifier.fillMaxWidth()
                                                    ) {
                                                        Column(
                                                            modifier = Modifier.padding(12.dp),
                                                            verticalArrangement = Arrangement.spacedBy(4.dp)
                                                        ) {
                                                            Row(
                                                                modifier = Modifier.fillMaxWidth(),
                                                                horizontalArrangement = Arrangement.SpaceBetween
                                                            ) {
                                                                Text(
                                                                    rel.title,
                                                                    style = MaterialTheme.typography.labelLarge,
                                                                    color = MaterialTheme.colorScheme.primary
                                                                )
                                                                Text(
                                                                    NawakApkUpdater.formatSizeMb(rel.apkSizeBytes),
                                                                    style = MaterialTheme.typography.labelSmall,
                                                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                                                )
                                                            }
                                                            Text(
                                                                rel.releaseNotes,
                                                                style = MaterialTheme.typography.bodySmall,
                                                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                                                maxLines = 4,
                                                                overflow = TextOverflow.Ellipsis
                                                            )
                                                        }
                                                    }
                                                }
                                                if (apkDownloadProgress.active || apkDownloadProgress.percent == 100) {
                                                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                                        Row(
                                                            modifier = Modifier.fillMaxWidth(),
                                                            horizontalArrangement = Arrangement.SpaceBetween
                                                        ) {
                                                            Text(
                                                                if (apkDownloadProgress.active) "Mengunduh APK..." else "Unduhan selesai",
                                                                style = MaterialTheme.typography.labelMedium
                                                            )
                                                            Text(
                                                                "${apkDownloadProgress.percent}% (${NawakApkUpdater.formatSizeMb(apkDownloadProgress.downloadedBytes)})",
                                                                style = MaterialTheme.typography.labelMedium
                                                            )
                                                        }
                                                        LinearProgressIndicator(
                                                            progress = { apkDownloadProgress.percent / 100f },
                                                            modifier = Modifier.fillMaxWidth()
                                                        )
                                                    }
                                                }
                                                Row(
                                                    modifier = Modifier.fillMaxWidth(),
                                                    horizontalArrangement = Arrangement.SpaceBetween,
                                                    verticalAlignment = Alignment.CenterVertically
                                                ) {
                                                    Column(modifier = Modifier.weight(1f)) {
                                                        Text(
                                                            "Auto-Install setelah unduh",
                                                            style = MaterialTheme.typography.bodySmall,
                                                            fontWeight = FontWeight.SemiBold
                                                        )
                                                        Text(
                                                            "Buka installer Android otomatis begitu APK selesai diunduh.",
                                                            style = MaterialTheme.typography.labelSmall,
                                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                                        )
                                                    }
                                                    Switch(
                                                        checked = autoInstallApk,
                                                        onCheckedChange = { enabled ->
                                                            autoInstallApk = enabled
                                                            store.saveAutoInstallApk(enabled)
                                                        }
                                                    )
                                                }
                                                FlowRow(
                                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                                    verticalArrangement = Arrangement.spacedBy(8.dp)
                                                ) {
                                                    OutlinedButton(
                                                        onClick = { runApkCheck(autoProceedInstall = false) },
                                                        enabled = !checkingApkUpdate && !apkDownloadProgress.active
                                                    ) {
                                                        if (checkingApkUpdate) {
                                                            CircularProgressIndicator(modifier = Modifier.size(15.dp), strokeWidth = 2.dp)
                                                        } else {
                                                            Icon(Icons.Outlined.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                                                        }
                                                        Spacer(Modifier.width(6.dp))
                                                        Text(if (checkingApkUpdate) "Mengecek..." else "Cek Update APK")
                                                    }
                                                    if (rel != null) {
                                                        Button(
                                                            onClick = { startApkDownloadAndInstall() },
                                                            enabled = !apkDownloadProgress.active
                                                        ) {
                                                            Icon(Icons.Outlined.Download, contentDescription = null, modifier = Modifier.size(16.dp))
                                                            Spacer(Modifier.width(6.dp))
                                                            Text(
                                                                if (apkDownloadProgress.active) "Mengunduh ${apkDownloadProgress.percent}%"
                                                                else if (apkCheckResult.status == NawakApkCheckStatus.UPDATE_AVAILABLE) "Update & Auto-Install v${rel.version}"
                                                                else "Unduh Ulang v${rel.version}"
                                                            )
                                                        }
                                                    }
                                                    val readyApk = downloadedApkFile
                                                    if (readyApk != null && readyApk.exists()) {
                                                        OutlinedButton(
                                                            onClick = {
                                                                val res = NawakApkUpdater.installApkFile(context, readyApk)
                                                                if (res == NawakApkInstallOutcome.NEEDS_PERMISSION) {
                                                                    pendingPermissionApkFile = readyApk
                                                                }
                                                            }
                                                        ) {
                                                            Text("Pasang APK")
                                                        }
                                                    }
                                                }
                                            }
                                        }

                                        // Shortcuts: OmniBrain, Onboarding, Handoff
                                        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                            Button(onClick = { destination = NawakDestination.OMNIBRAIN }) { Text("OmniBrain") }
                                            OutlinedButton(onClick = { showOnboarding = true }) { Text("Onboarding") }
                                            OutlinedButton(onClick = {
                                                NawakSystemIntegration.shareHandoffSummary(context, "NawakAi Handoff", t.tagline)
                                            }) {
                                                Icon(Icons.Outlined.Share, contentDescription = null, modifier = Modifier.size(16.dp))
                                                Spacer(Modifier.width(4.dp))
                                                Text("Handoff")
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    // Foldable 2-Pane Split right Studio pane on Expanded tablets/foldables
                    if (showFoldableSplit) {
                        Box(
                            modifier = Modifier
                                .width(340.dp)
                                .fillMaxHeight()
                                .background(MaterialTheme.colorScheme.surfaceContainerLow)
                                .padding(14.dp)
                        ) {
                            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("NawakStudio", style = MaterialTheme.typography.titleMedium)
                                StudioPanelContent()
                            }
                        }
                    }
                }
            }
        }

        if (usePersistentSidebar) {
            Row(modifier = Modifier.fillMaxSize()) {
                Box(modifier = Modifier.width(276.dp).fillMaxHeight()) {
                    DrawerBody(showCloseButton = false)
                }
                Box(modifier = Modifier.weight(1f).fillMaxHeight()) {
                    MainWorkspaceScaffold()
                }
            }
        } else {
            ModalNavigationDrawer(
                drawerState = drawerState,
                drawerContent = {
                    ModalDrawerSheet(modifier = Modifier.width(296.dp)) {
                        DrawerBody(showCloseButton = true)
                    }
                }
            ) {
                MainWorkspaceScaffold()
            }
        }

        // Interactive Onboarding Overlay (Clean floating mascot + 3 uniform character cards)
        if (showOnboarding) {
            val infiniteTransition = rememberInfiniteTransition(label = "onboardingMascotFloat")
            val floatY by infiniteTransition.animateFloat(
                initialValue = 0f,
                targetValue = if (personality == PersonalityMode.CERIA) -6f else -3.5f,
                animationSpec = infiniteRepeatable(
                    animation = tween(if (personality == PersonalityMode.CERIA) 900 else 1500),
                    repeatMode = RepeatMode.Reverse
                ),
                label = "floatY"
            )
            Surface(
                color = MaterialTheme.colorScheme.background.copy(alpha = 0.97f),
                modifier = Modifier.fillMaxSize()
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .statusBarsPadding()
                        .navigationBarsPadding()
                        .verticalScroll(rememberScrollState())
                        .padding(horizontal = 24.dp, vertical = 28.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center
                ) {
                    Box(modifier = Modifier.offset(y = floatY.dp)) {
                        NawakLauncherAvatar(size = 96.dp)
                    }
                    Spacer(Modifier.height(14.dp))
                    Text("Halo, aku NawakAi!", style = MaterialTheme.typography.headlineSmall, textAlign = TextAlign.Center)
                    Spacer(Modifier.height(6.dp))
                    Text(t.tagline, style = MaterialTheme.typography.bodyMedium, textAlign = TextAlign.Center, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Spacer(Modifier.height(6.dp))
                    Crossfade(targetState = personality, label = "personalityMood") { mode ->
                        Text(
                            mode.moodText,
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.SemiBold,
                            color = MaterialTheme.colorScheme.primary,
                            textAlign = TextAlign.Center
                        )
                    }
                    Spacer(Modifier.height(18.dp))
                    Text("Pilih Karakter Awal", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Spacer(Modifier.height(10.dp))

                    Column(
                        modifier = Modifier.widthIn(max = 420.dp).fillMaxWidth(),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        PersonalityMode.entries.forEach { p ->
                            val selected = personality == p
                            val icon = when (p) {
                                PersonalityMode.HUMBLE -> Icons.Outlined.FavoriteBorder
                                PersonalityMode.CERIA -> Icons.Outlined.AutoAwesome
                                PersonalityMode.STUDIO -> Icons.Outlined.Bolt
                            }
                            Surface(
                                onClick = {
                                    personality = p
                                    store.savePersonality(p)
                                },
                                shape = RoundedCornerShape(18.dp),
                                color = if (selected) MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.55f) else MaterialTheme.colorScheme.surface,
                                border = BorderStroke(
                                    1.dp,
                                    if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant
                                ),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                                ) {
                                    Surface(
                                        shape = RoundedCornerShape(12.dp),
                                        color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceContainer,
                                        modifier = Modifier.size(36.dp)
                                    ) {
                                        Box(contentAlignment = Alignment.Center) {
                                            Icon(
                                                icon,
                                                contentDescription = null,
                                                tint = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                                                modifier = Modifier.size(18.dp)
                                            )
                                        }
                                    }
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(p.label, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                                        Text(
                                            p.desc,
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                    Box(
                                        modifier = Modifier
                                            .size(20.dp)
                                            .clip(CircleShape)
                                            .background(if (selected) MaterialTheme.colorScheme.primary else Color.Transparent)
                                            .border(
                                                1.5.dp,
                                                if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant,
                                                CircleShape
                                            ),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        if (selected) {
                                            Icon(
                                                Icons.Outlined.Check,
                                                contentDescription = null,
                                                tint = MaterialTheme.colorScheme.onPrimary,
                                                modifier = Modifier.size(12.dp)
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }

                    Spacer(Modifier.height(22.dp))
                    Button(
                        onClick = {
                            store.saveOnboardingDone(true)
                            showOnboarding = false
                        },
                        shape = CircleShape,
                        modifier = Modifier
                            .widthIn(max = 420.dp)
                            .fillMaxWidth()
                            .height(48.dp)
                    ) {
                        Text("Mulai Ngobrol")
                    }
                    Spacer(Modifier.height(8.dp))
                    OutlinedButton(
                        onClick = {
                            store.saveOnboardingDone(true)
                            showOnboarding = false
                            destination = NawakDestination.OMNIBRAIN
                        },
                        shape = CircleShape,
                        modifier = Modifier
                            .widthIn(max = 420.dp)
                            .fillMaxWidth()
                            .height(46.dp)
                    ) {
                        Text("Hubungkan OmniRoute (agent-itsmefsw)")
                    }
                }
            }
        }

        // Siri-Style Voice Live Overlay
        if (showVoiceLive) {
            var voiceMuted by remember { mutableStateOf(false) }
            var voiceInput by remember { mutableStateOf("") }
            Surface(
                color = MaterialTheme.colorScheme.background.copy(alpha = 0.96f),
                modifier = Modifier
                    .fillMaxSize()
                    .border(
                        width = 6.dp,
                        brush = Brush.linearGradient(
                            listOf(Color(0xFFF472B6), Color(0xFFA78BFA), Color(0xFF38BDF8))
                        ),
                        shape = RoundedCornerShape(24.dp)
                    )
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .statusBarsPadding()
                        .navigationBarsPadding()
                        .padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.SpaceBetween
                ) {
                    Text("NawakLive", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)

                    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("Aurora Signature", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Text(
                            if (voiceInput.isBlank()) "Jadwalkan rapat warga besok jam 8 malam..." else voiceInput,
                            style = MaterialTheme.typography.headlineSmall,
                            textAlign = TextAlign.Center
                        )
                    }

                    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(14.dp)) {
                        NawakLauncherAvatar(size = 72.dp)
                        Text(if (voiceMuted) "Mikrofon dibisukan" else t.listeningLabel, style = MaterialTheme.typography.bodyMedium)
                        OutlinedTextField(
                            value = voiceInput,
                            onValueChange = { voiceInput = it },
                            placeholder = { Text("Ucapkan / ketik perintah suara...") },
                            singleLine = true,
                            shape = CircleShape,
                            trailingIcon = {
                                IconButton(onClick = {
                                    if (voiceInput.isNotBlank()) {
                                        val q = voiceInput
                                        voiceInput = ""
                                        showVoiceLive = false
                                        sendChatPrompt(q)
                                    }
                                }) {
                                    Icon(Icons.Outlined.ArrowUpward, contentDescription = "Kirim Voice")
                                }
                            },
                            modifier = Modifier.fillMaxWidth()
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(20.dp)) {
                            Surface(
                                onClick = { voiceMuted = !voiceMuted },
                                shape = CircleShape,
                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                modifier = Modifier.size(54.dp)
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(if (voiceMuted) Icons.Outlined.MicOff else Icons.Outlined.Mic, contentDescription = "Mute")
                                }
                            }
                            Surface(
                                onClick = { showVoiceLive = false },
                                shape = CircleShape,
                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                modifier = Modifier.size(54.dp)
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(Icons.Outlined.Close, contentDescription = "Tutup Voice Live")
                                }
                            }
                        }
                    }
                }
            }
        }

        if (showAttachmentDialog) {
            AlertDialog(
                onDismissRequest = { showAttachmentDialog = false },
                title = { Text("Lampirkan Konteks") },
                text = {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        NawakPreviewDefaults.sampleAttachments.forEach { file ->
                            OutlinedButton(
                                onClick = {
                                    activeAttachment = file
                                    showAttachmentDialog = false
                                },
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Text(file)
                            }
                        }
                    }
                },
                confirmButton = {
                    TextButton(onClick = { showAttachmentDialog = false }) { Text("Tutup") }
                }
            )
        }
    }
}
