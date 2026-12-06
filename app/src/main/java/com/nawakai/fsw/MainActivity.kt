package com.nawakai.fsw

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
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
import androidx.compose.material.icons.outlined.ArrowUpward
import androidx.compose.material.icons.outlined.AttachFile
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.ChatBubbleOutline
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.EditNote
import androidx.compose.material.icons.outlined.Explore
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.outlined.Menu
import androidx.compose.material.icons.outlined.Mic
import androidx.compose.material.icons.outlined.MicOff
import androidx.compose.material.icons.outlined.MoreVert
import androidx.compose.material.icons.outlined.Psychology
import androidx.compose.material.icons.outlined.PushPin
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.Share
import androidx.compose.material.icons.outlined.ThumbDown
import androidx.compose.material.icons.outlined.ThumbUp
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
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
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.SystemUpdate
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.LifecycleOwner
import java.io.File
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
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
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch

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

    var showOverflowMenu by remember { mutableStateOf(false) }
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

    BackHandler(enabled = drawerState.isOpen || showVoiceLive) {
        if (showVoiceLive) {
            showVoiceLive = false
        } else {
            scope.launch { drawerState.close() }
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
        val id = "conv-${System.currentTimeMillis()}"
        val fresh = ConversationItem(
            id = id,
            title = t.newChat,
            mode = bottomMode,
            pinned = false,
            bucket = "Hari Ini",
            messages = emptyList()
        )
        persistConvs(listOf(fresh) + conversations)
        activeConvId = id
        destination = NawakDestination.OBROLAN
        scope.launch { drawerState.close() }
    }

    fun runStudio(overridePrompt: String? = null) {
        val targetPrompt = (overridePrompt ?: studioPrompt).trim()
        if (targetPrompt.isEmpty() || studioRunning) return
        studioRunning = true
        studioError = null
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
            destination = NawakDestination.STUDIO
            runStudio(clean)
            return
        }

        val targetId = activeConversation?.id ?: "conv-${System.currentTimeMillis()}".also { newId ->
            val created = ConversationItem(newId, clean.take(40), BottomSwitchMode.OBROLAN, false, "Hari Ini", emptyList())
            persistConvs(listOf(created) + conversations)
            activeConvId = newId
        }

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

        val priorHistory = activeConversation?.messages.orEmpty()
        val withPending = conversations.map { c ->
            if (c.id != targetId) c else c.copy(
                title = if (c.messages.isEmpty()) clean.take(40) else c.title,
                messages = c.messages + userMsg + placeholder
            )
        }
        persistConvs(withPending)

        if (rawPrompt == null) draft = ""
        activeAttachment = null
        destination = NawakDestination.OBROLAN
        scope.launch { drawerState.close() }
        isStreaming = true

        scope.launch {
            listState.animateScrollToItem((activeConversation?.messages?.size ?: 0) + 1)
            val result = NawakApiClient.streamChat(
                baseUrlRaw = serverUrl,
                prompt = clean,
                history = priorHistory,
                personality = personality,
                language = language,
                workspaceBrief = "${activeWorkspace.name} — ${activeWorkspace.brief}",
                activeSkills = skills.filter { it.active }.map { "${it.name}: ${it.instruction}" },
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
            val finalized = conversations.map { c ->
                if (c.id != targetId) c else c.copy(
                    messages = c.messages.map { m ->
                        if (m.id != replyId) m else m.copy(
                            isStreaming = false,
                            hasError = !result.ok,
                            text = if (result.ok) result.text.ifBlank { m.text } else (result.error ?: "Gagal terhubung ke server."),
                            modelLabel = result.model,
                            latencyMs = result.latencyMs,
                            timestamp = "Baru saja"
                        )
                    }
                )
            }
            persistConvs(finalized)
        }
    }

    @Composable
    fun DrawerBody(showCloseButton: Boolean) {
        val filtered = remember(conversations, historyQuery, historyFilter) {
            filterConversations(conversations, historyQuery, historyFilter)
        }

        Column(
            modifier = Modifier
                .fillMaxHeight()
                .background(MaterialTheme.colorScheme.surfaceContainerLow)
                .statusBarsPadding()
                .navigationBarsPadding()
                .padding(16.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth().padding(bottom = 14.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.weight(1f)
                ) {
                    NawakLauncherAvatar(size = 38.dp)
                    Column {
                        Text("NawakAi", style = MaterialTheme.typography.titleMedium)
                        Text(
                            t.taglineShort,
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
                if (showCloseButton) {
                    IconButton(onClick = { scope.launch { drawerState.close() } }) {
                        Icon(Icons.Outlined.Close, contentDescription = "Tutup menu")
                    }
                }
            }

            Button(
                onClick = { startNewChat() },
                shape = CircleShape,
                modifier = Modifier.fillMaxWidth().height(46.dp)
            ) {
                Icon(Icons.Outlined.EditNote, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text("+ ${t.newChat}", maxLines = 1)
            }

            Spacer(Modifier.height(12.dp))

            Column(
                modifier = Modifier.weight(1f).verticalScroll(rememberScrollState()),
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
                            if (dest == NawakDestination.OBROLAN) bottomMode = BottomSwitchMode.OBROLAN
                            if (dest == NawakDestination.STUDIO) bottomMode = BottomSwitchMode.STUDIO
                            scope.launch { drawerState.close() }
                        },
                        shape = CircleShape,
                        color = if (selected) MaterialTheme.colorScheme.surfaceContainerLowest else Color.Transparent,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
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
                                fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
                                color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface
                            )
                        }
                    }
                }

                HorizontalDivider(modifier = Modifier.padding(vertical = 10.dp))

                // Instant History Search (Mockup 04)
                OutlinedTextField(
                    value = historyQuery,
                    onValueChange = { historyQuery = it },
                    placeholder = { Text(t.searchHistoryPlaceholder, style = MaterialTheme.typography.bodySmall) },
                    leadingIcon = { Icon(Icons.Outlined.Search, contentDescription = null, modifier = Modifier.size(16.dp)) },
                    singleLine = true,
                    shape = CircleShape,
                    modifier = Modifier.fillMaxWidth()
                )

                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    modifier = Modifier.padding(top = 8.dp)
                ) {
                    HistoryFilter.entries.forEach { f ->
                        FilterChip(
                            selected = historyFilter == f,
                            onClick = { historyFilter = f },
                            label = { Text(f.label, style = MaterialTheme.typography.labelSmall) }
                        )
                    }
                }

                listOf("Hari Ini", "Minggu Ini").forEach { bucketName ->
                    val group = filtered.filter { it.bucket == bucketName }
                    if (group.isNotEmpty()) {
                        Text(
                            bucketName,
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(start = 8.dp, top = 10.dp, bottom = 4.dp)
                        )
                        group.take(4).forEach { conv ->
                            Surface(
                                onClick = {
                                    activeConvId = conv.id
                                    bottomMode = conv.mode
                                    destination = if (conv.mode == BottomSwitchMode.STUDIO) NawakDestination.STUDIO else NawakDestination.OBROLAN
                                    scope.launch { drawerState.close() }
                                },
                                shape = CircleShape,
                                color = if (conv.id == activeConvId) MaterialTheme.colorScheme.surfaceContainerLowest else Color.Transparent,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text(
                                        conv.title,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                        style = MaterialTheme.typography.bodySmall,
                                        modifier = Modifier.weight(1f)
                                    )
                                    if (conv.pinned) {
                                        Icon(
                                            Icons.Outlined.PushPin,
                                            contentDescription = "Pinned",
                                            tint = MaterialTheme.colorScheme.primary,
                                            modifier = Modifier.size(13.dp)
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }

            HorizontalDivider(modifier = Modifier.padding(vertical = 8.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(
                    "itsmefsw • v0.2.2 • API 36",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                val darkNow = themeMode == NawakThemeMode.DARK || (themeMode == NawakThemeMode.SYSTEM && isSystemInDarkTheme())
                IconButton(onClick = {
                    onThemeModeChange(if (darkNow) NawakThemeMode.LIGHT else NawakThemeMode.DARK)
                }) {
                    Icon(
                        if (darkNow) Icons.Outlined.LightMode else Icons.Outlined.DarkMode,
                        contentDescription = "Toggle tema"
                    )
                }
            }
        }
    }

    @Composable
    fun StudioPanelContent() {
        Column(
            modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()),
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
                modifier = Modifier.fillMaxWidth().height(46.dp)
            ) {
                if (studioRunning) {
                    CircularProgressIndicator(modifier = Modifier.size(16.dp), strokeWidth = 2.dp, color = MaterialTheme.colorScheme.onPrimary)
                    Spacer(Modifier.width(8.dp))
                }
                Text(if (studioRunning) "Menjalankan 3 Agen Paralel..." else "Run 3 Agents Parallel")
            }

            if (studioError != null) {
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = MaterialTheme.colorScheme.errorContainer
                ) {
                    Text(
                        studioError.orEmpty(),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onErrorContainer,
                        modifier = Modifier.padding(12.dp)
                    )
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
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .statusBarsPadding()
                            .height(56.dp)
                            .padding(horizontal = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            if (!usePersistentSidebar) {
                                IconButton(onClick = { scope.launch { drawerState.open() } }) {
                                    Icon(Icons.Outlined.Menu, contentDescription = "Buka menu geser")
                                }
                            }
                            Row(
                                modifier = Modifier
                                    .clip(CircleShape)
                                    .clickable {
                                        destination = NawakDestination.OBROLAN
                                        bottomMode = BottomSwitchMode.OBROLAN
                                    }
                                    .padding(horizontal = 8.dp, vertical = 4.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                NawakLauncherAvatar(size = 28.dp)
                                Text("NawakAi", style = MaterialTheme.typography.titleMedium)
                            }
                        }

                        Row(verticalAlignment = Alignment.CenterVertically) {
                            val darkNow = themeMode == NawakThemeMode.DARK || (themeMode == NawakThemeMode.SYSTEM && isSystemInDarkTheme())
                            IconButton(onClick = {
                                onThemeModeChange(if (darkNow) NawakThemeMode.LIGHT else NawakThemeMode.DARK)
                            }) {
                                Icon(
                                    if (darkNow) Icons.Outlined.LightMode else Icons.Outlined.DarkMode,
                                    contentDescription = "Ubah tema"
                                )
                            }
                            Box {
                                IconButton(onClick = { showOverflowMenu = true }) {
                                    Icon(Icons.Outlined.MoreVert, contentDescription = "Menu lainnya")
                                }
                                DropdownMenu(expanded = showOverflowMenu, onDismissRequest = { showOverflowMenu = false }) {
                                    DropdownMenuItem(
                                        text = { Text("+ ${t.newChat}") },
                                        onClick = {
                                            showOverflowMenu = false
                                            startNewChat()
                                        }
                                    )
                                    DropdownMenuItem(
                                        text = { Text("Buka NawakLive") },
                                        onClick = {
                                            showOverflowMenu = false
                                            showVoiceLive = true
                                        }
                                    )
                                    DropdownMenuItem(
                                        text = { Text("Handoff / Bagikan") },
                                        onClick = {
                                            showOverflowMenu = false
                                            val summary = activeConversation?.messages?.joinToString("\n") { "${it.role}: ${it.text}" }
                                                ?: t.tagline
                                            NawakSystemIntegration.shareHandoffSummary(context, "Sesi NawakAi", summary)
                                        }
                                    )
                                }
                            }
                        }
                    }
                },
                bottomBar = {
                    if (destination == NawakDestination.OBROLAN || destination == NawakDestination.STUDIO) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .navigationBarsPadding()
                                .imePadding()
                                .padding(horizontal = 16.dp, vertical = 10.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            // Strictly 2 Options: Obrolan | Studio (Blueprint §2.1 & Mockup 01/09)
                            Surface(
                                shape = CircleShape,
                                color = MaterialTheme.colorScheme.surfaceContainerLow,
                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                            ) {
                                Row(modifier = Modifier.padding(4.dp), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                    BottomSwitchMode.entries.forEach { mode ->
                                        val selected = bottomMode == mode
                                        Surface(
                                            onClick = {
                                                bottomMode = mode
                                                destination = if (mode == BottomSwitchMode.STUDIO) NawakDestination.STUDIO else NawakDestination.OBROLAN
                                            },
                                            shape = CircleShape,
                                            color = if (selected) MaterialTheme.colorScheme.primary else Color.Transparent
                                        ) {
                                            Text(
                                                mode.label,
                                                style = MaterialTheme.typography.labelLarge,
                                                color = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                                                modifier = Modifier.padding(horizontal = 22.dp, vertical = 7.dp)
                                            )
                                        }
                                    }
                                }
                            }

                            Spacer(Modifier.height(8.dp))

                            Surface(
                                shape = RoundedCornerShape(28.dp),
                                color = MaterialTheme.colorScheme.surfaceContainer,
                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                modifier = Modifier.widthIn(max = 740.dp).fillMaxWidth()
                            ) {
                                Column(modifier = Modifier.padding(horizontal = 8.dp, vertical = 6.dp)) {
                                    if (activeAttachment != null) {
                                        Surface(
                                            shape = CircleShape,
                                            color = MaterialTheme.colorScheme.primaryContainer,
                                            modifier = Modifier.padding(start = 8.dp, bottom = 4.dp)
                                        ) {
                                            Row(
                                                verticalAlignment = Alignment.CenterVertically,
                                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                            ) {
                                                Text(activeAttachment.orEmpty(), style = MaterialTheme.typography.labelSmall)
                                                Spacer(Modifier.width(4.dp))
                                                Icon(
                                                    Icons.Outlined.Close,
                                                    contentDescription = "Hapus lampiran",
                                                    modifier = Modifier.size(14.dp).clickable { activeAttachment = null }
                                                )
                                            }
                                        }
                                    }
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        IconButton(onClick = { showAttachmentDialog = true }) {
                                            Icon(Icons.Outlined.AttachFile, contentDescription = "Tambah lampiran")
                                        }
                                        TextField(
                                            value = if (destination == NawakDestination.STUDIO) studioPrompt else draft,
                                            onValueChange = {
                                                if (destination == NawakDestination.STUDIO) studioPrompt = it else draft = it
                                            },
                                            placeholder = {
                                                Text(
                                                    if (bottomMode == BottomSwitchMode.STUDIO) t.studioPlaceholder else t.composerPlaceholder,
                                                    maxLines = 1,
                                                    overflow = TextOverflow.Ellipsis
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
                                        IconButton(onClick = { showVoiceLive = true }) {
                                            Icon(Icons.Outlined.Mic, contentDescription = "Buka NawakLive")
                                        }
                                        Surface(
                                            onClick = {
                                                if (destination == NawakDestination.STUDIO) runStudio() else sendChatPrompt()
                                            },
                                            shape = CircleShape,
                                            color = MaterialTheme.colorScheme.primary,
                                            modifier = Modifier.size(42.dp)
                                        ) {
                                            Box(contentAlignment = Alignment.Center) {
                                                Icon(
                                                    Icons.Outlined.ArrowUpward,
                                                    contentDescription = "Kirim pesan",
                                                    tint = MaterialTheme.colorScheme.onPrimary
                                                )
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
                        modifier = Modifier.weight(1f).fillMaxHeight(),
                        contentAlignment = Alignment.TopCenter
                    ) {
                        Box(modifier = Modifier.widthIn(max = 740.dp).fillMaxSize().padding(horizontal = 16.dp)) {
                            when (destination) {
                                NawakDestination.OBROLAN -> {
                                    val msgs = activeConversation?.messages.orEmpty()
                                    LazyColumn(
                                        state = listState,
                                        contentPadding = PaddingValues(top = 8.dp, bottom = 20.dp),
                                        verticalArrangement = Arrangement.spacedBy(16.dp),
                                        modifier = Modifier.fillMaxSize()
                                    ) {
                                        item {
                                            Column {
                                                Text(
                                                    t.greetingTitle,
                                                    style = MaterialTheme.typography.headlineSmall,
                                                    modifier = Modifier.semantics { heading() }
                                                )
                                                Text(
                                                    t.taglineShort,
                                                    style = MaterialTheme.typography.bodyMedium,
                                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                                )
                                            }
                                        }
                                        if (msgs.isEmpty()) {
                                            item {
                                                Surface(
                                                    onClick = { sendChatPrompt("Bantu aku menyusun rencana peluncuran produk digital.") },
                                                    shape = RoundedCornerShape(24.dp),
                                                    color = MaterialTheme.colorScheme.surfaceContainer,
                                                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                                    modifier = Modifier.fillMaxWidth()
                                                ) {
                                                    Column(modifier = Modifier.padding(16.dp)) {
                                                        Text("01 Persiapan & validasi", style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary)
                                                        Text("Mulai obrolan pertama dengan NawakAi", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                                    }
                                                }
                                            }
                                        } else {
                                            items(msgs, key = { it.id }) { m ->
                                                if (m.role == MessageRole.USER) {
                                                    Column(
                                                        modifier = Modifier.fillMaxWidth(),
                                                        horizontalAlignment = Alignment.End
                                                    ) {
                                                        Text("User", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(end = 8.dp, bottom = 4.dp))
                                                        Surface(
                                                            shape = RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp, bottomStart = 24.dp, bottomEnd = 6.dp),
                                                            color = MaterialTheme.colorScheme.primaryContainer,
                                                            modifier = Modifier.widthIn(max = 310.dp)
                                                        ) {
                                                            Text(
                                                                m.text,
                                                                style = MaterialTheme.typography.bodyLarge,
                                                                color = MaterialTheme.colorScheme.onPrimaryContainer,
                                                                modifier = Modifier.padding(horizontal = 18.dp, vertical = 12.dp)
                                                            )
                                                        }
                                                    }
                                                } else {
                                                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                                            NawakLauncherAvatar(size = 28.dp)
                                                            Text("NawakAi", style = MaterialTheme.typography.titleSmall)
                                                        }
                                                        Text(
                                                            if (m.text.isEmpty() && m.isStreaming) "Menyusun jawaban..." else m.text,
                                                            style = MaterialTheme.typography.bodyLarge,
                                                            color = if (m.hasError) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurface
                                                        )
                                                        m.steps.forEach { step ->
                                                            Surface(
                                                                shape = RoundedCornerShape(20.dp),
                                                                color = MaterialTheme.colorScheme.surfaceContainer,
                                                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                                                modifier = Modifier.fillMaxWidth()
                                                            ) {
                                                                Column(modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp)) {
                                                                    Text("${step.number} ${step.title}", style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary)
                                                                    Text(step.subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                                                }
                                                            }
                                                        }
                                                        if (m.modelLabel != null && !m.isStreaming) {
                                                            Text(
                                                                "${m.modelLabel} · ${m.latencyMs ?: 0}ms",
                                                                style = MaterialTheme.typography.labelSmall,
                                                                color = MaterialTheme.colorScheme.onSurfaceVariant
                                                            )
                                                        }
                                                        if (!m.isStreaming) {
                                                            Row(horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                                                                IconButton(onClick = {
                                                                    clipboard.setText(AnnotatedString(m.text))
                                                                    showSnack("Disalin ke clipboard")
                                                                }) {
                                                                    Icon(Icons.Outlined.ContentCopy, contentDescription = "Salin", modifier = Modifier.size(16.dp))
                                                                }
                                                                IconButton(onClick = { showSnack("Feedback membantu dicatat") }) {
                                                                    Icon(Icons.Outlined.ThumbUp, contentDescription = "Membantu", modifier = Modifier.size(16.dp))
                                                                }
                                                                IconButton(onClick = { showSnack("Feedback perbaikan dicatat") }) {
                                                                    Icon(Icons.Outlined.ThumbDown, contentDescription = "Perlu perbaikan", modifier = Modifier.size(16.dp))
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
                                    StudioPanelContent()
                                }

                                NawakDestination.WORKSPACE -> {
                                    Column(
                                        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()),
                                        verticalArrangement = Arrangement.spacedBy(12.dp)
                                    ) {
                                        Text("Workspace", style = MaterialTheme.typography.headlineSmall)
                                        Text("${workspaces.size} Proyek Aktif · Lokal", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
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
                                        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()),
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
                                        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()),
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
                                        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()),
                                        verticalArrangement = Arrangement.spacedBy(10.dp)
                                    ) {
                                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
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
                                        filtered.forEach { conv ->
                                            Surface(
                                                shape = RoundedCornerShape(20.dp),
                                                color = MaterialTheme.colorScheme.surfaceContainer,
                                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                                modifier = Modifier.fillMaxWidth()
                                            ) {
                                                Row(
                                                    modifier = Modifier
                                                        .clickable {
                                                            activeConvId = conv.id
                                                            bottomMode = conv.mode
                                                            destination = if (conv.mode == BottomSwitchMode.STUDIO) NawakDestination.STUDIO else NawakDestination.OBROLAN
                                                        }
                                                        .padding(14.dp),
                                                    verticalAlignment = Alignment.CenterVertically
                                                ) {
                                                    Column(modifier = Modifier.weight(1f)) {
                                                        Text(conv.title, style = MaterialTheme.typography.titleSmall)
                                                        Text("${conv.mode.label} · ${conv.messages.size} pesan", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                                    }
                                                    IconButton(onClick = {
                                                        persistConvs(conversations.map { if (it.id == conv.id) it.copy(pinned = !it.pinned) else it })
                                                    }) {
                                                        Icon(Icons.Outlined.PushPin, contentDescription = "Pin", tint = if (conv.pinned) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant)
                                                    }
                                                    IconButton(onClick = {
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
                                        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()),
                                        verticalArrangement = Arrangement.spacedBy(14.dp)
                                    ) {
                                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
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

                                        // 5 Palet Launcher (Mockup 10)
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
                                                            modifier = Modifier.clickable { onPaletteChange(p) }.padding(4.dp)
                                                        ) {
                                                            Box(
                                                                modifier = Modifier
                                                                    .size(34.dp)
                                                                    .clip(CircleShape)
                                                                    .background(p.primaryLight)
                                                                    .then(
                                                                        if (palette == p) Modifier.border(2.5.dp, MaterialTheme.colorScheme.onSurface, CircleShape) else Modifier
                                                                    )
                                                            )
                                                            Spacer(Modifier.height(4.dp))
                                                            Text(p.label, style = MaterialTheme.typography.labelSmall, maxLines = 1)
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

                                        // Kepribadian (Mockup 10)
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
                                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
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

                    // Foldable 2-Pane Split right Studio pane on Expanded tablets/foldables (Mockup 07 & 16)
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

        // Onboarding Overlay (Mockup 13)
        if (showOnboarding) {
            Surface(
                color = MaterialTheme.colorScheme.background.copy(alpha = 0.97f),
                modifier = Modifier.fillMaxSize()
            ) {
                Column(
                    modifier = Modifier.fillMaxSize().padding(28.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center
                ) {
                    NawakLauncherAvatar(size = 96.dp)
                    Spacer(Modifier.height(16.dp))
                    Text("Halo, aku NawakAi!", style = MaterialTheme.typography.headlineSmall, textAlign = TextAlign.Center)
                    Spacer(Modifier.height(6.dp))
                    Text(t.tagline, style = MaterialTheme.typography.bodyMedium, textAlign = TextAlign.Center, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Spacer(Modifier.height(20.dp))
                    Text("Pilih Karakter Awal", style = MaterialTheme.typography.titleSmall)
                    Spacer(Modifier.height(10.dp))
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
                    Spacer(Modifier.height(24.dp))
                    Button(
                        onClick = {
                            store.saveOnboardingDone(true)
                            showOnboarding = false
                        },
                        shape = CircleShape,
                        modifier = Modifier.fillMaxWidth().height(48.dp)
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
                        modifier = Modifier.fillMaxWidth().height(46.dp)
                    ) {
                        Text("Hubungkan OmniRoute (agent-itsmefsw)")
                    }
                }
            }
        }

        // Siri-Style Voice Live Overlay (Mockup 14)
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
                    modifier = Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding().padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.SpaceBetween
                ) {
                    Text("NawakLive", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)

                    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("Aurora Ink", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Text(
                            if (voiceInput.isBlank()) "Jadwalkan rapat warga besok jam 8 malam..." else voiceInput,
                            style = MaterialTheme.typography.headlineSmall,
                            textAlign = TextAlign.Center
                        )
                    }

                    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(14.dp)) {
                        Box(
                            modifier = Modifier
                                .size(98.dp)
                                .clip(CircleShape)
                                .background(
                                    Brush.radialGradient(
                                        listOf(Color(0xFFF472B6).copy(alpha = 0.45f), Color(0xFF38BDF8).copy(alpha = 0.2f), Color.Transparent)
                                    )
                                ),
                            contentAlignment = Alignment.Center
                        ) {
                            NawakLauncherAvatar(size = 64.dp)
                        }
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
