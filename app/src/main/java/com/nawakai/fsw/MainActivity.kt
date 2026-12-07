package com.nawakai.fsw

import android.Manifest
import android.content.pm.PackageManager
import android.graphics.BitmapFactory
import android.os.Bundle
import android.util.LruCache
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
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
import androidx.compose.foundation.Canvas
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
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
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
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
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
import androidx.compose.material.icons.outlined.Explore
import androidx.compose.material.icons.outlined.FavoriteBorder
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.Keyboard
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.outlined.Menu
import androidx.compose.material.icons.outlined.Mic
import androidx.compose.material.icons.outlined.MicOff
import androidx.compose.material.icons.outlined.MoreVert
import androidx.compose.material.icons.outlined.OpenInNew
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
import androidx.compose.material3.rememberDrawerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.LifecycleOwner
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Job
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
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
            var expression by remember { mutableStateOf(store.loadExpression()) }
            var voiceOrbTheme by remember { mutableStateOf(store.loadVoiceOrbTheme()) }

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
                    expression = expression,
                    voiceOrbTheme = voiceOrbTheme,
                    onThemeModeChange = {
                        themeMode = it
                        store.saveThemeMode(it)
                    },
                    onPaletteChange = {
                        palette = it
                        store.savePalette(it)
                        NawakAiIconSwitcher.applyTheme(context, it)
                    },
                    onSurfaceStyleChange = {
                        surfaceStyle = it
                        store.saveSurfaceStyle(it)
                    },
                    onExpressionChange = {
                        expression = it
                        store.saveExpression(it)
                    },
                    onVoiceOrbThemeChange = {
                        voiceOrbTheme = it
                        store.saveVoiceOrbTheme(it)
                    }
                )
            }
        }
    }
}

private object NawakExpressionBitmapCache {
    private val cache = LruCache<String, ImageBitmap>(48)

    fun get(key: String): ImageBitmap? = cache.get(key)

    fun put(key: String, bmp: ImageBitmap) {
        cache.put(key, bmp)
    }
}

@Composable
private fun NawakLauncherAvatar(
    size: Dp,
    palette: NawakLauncherPalette = NawakLauncherPalette.HYPER_LAVENDER,
    expression: NawakExpression = NawakExpression.DEFAULT,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val cacheKey = "${palette.assetKey}/${expression.id}"
    var exprBitmap by remember(cacheKey) {
        mutableStateOf(
            if (expression == NawakExpression.DEFAULT) null else NawakExpressionBitmapCache.get(cacheKey)
        )
    }

    LaunchedEffect(cacheKey) {
        if (expression != NawakExpression.DEFAULT && exprBitmap == null) {
            val loaded = withContext(Dispatchers.IO) {
                runCatching {
                    context.assets.open("expressions/${palette.assetKey}/${expression.id}.webp").use { stream ->
                        BitmapFactory.decodeStream(stream)?.asImageBitmap()
                    }
                }.getOrNull()
            }
            if (loaded != null) {
                NawakExpressionBitmapCache.put(cacheKey, loaded)
                exprBitmap = loaded
            }
        }
    }

    val bmp = exprBitmap
    if (bmp != null) {
        Image(
            bitmap = bmp,
            contentDescription = "NawakAi Mascot (${expression.label})",
            contentScale = ContentScale.Fit,
            modifier = modifier.size(size)
        )
    } else {
        Image(
            painter = painterResource(id = palette.mascotDrawableRes),
            contentDescription = "NawakAi Mascot",
            contentScale = ContentScale.Fit,
            modifier = modifier.size(size)
        )
    }
}

@Composable
private fun NawakArrowUpRightIcon(tint: Color, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val sw = size.minDimension * 0.13f
        val stroke = Stroke(width = sw, cap = StrokeCap.Round, join = StrokeJoin.Round)
        val w = size.width
        val h = size.height
        drawLine(tint, Offset(w * 0.24f, h * 0.76f), Offset(w * 0.76f, h * 0.24f), strokeWidth = sw, cap = StrokeCap.Round)
        val head = Path().apply {
            moveTo(w * 0.34f, h * 0.24f)
            lineTo(w * 0.76f, h * 0.24f)
            lineTo(w * 0.76f, h * 0.66f)
        }
        drawPath(head, color = tint, style = stroke)
    }
}

@Composable
private fun NawakSquarePenIcon(tint: Color, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val strokeWidth = size.minDimension * 0.105f
        val stroke = Stroke(width = strokeWidth, cap = StrokeCap.Round, join = StrokeJoin.Round)
        val w = size.width
        val h = size.height
        val boxPath = Path().apply {
            moveTo(w * 0.50f, h * 0.16f)
            lineTo(w * 0.22f, h * 0.16f)
            quadraticTo(w * 0.14f, h * 0.16f, w * 0.14f, h * 0.24f)
            lineTo(w * 0.14f, h * 0.78f)
            quadraticTo(w * 0.14f, h * 0.86f, w * 0.22f, h * 0.86f)
            lineTo(w * 0.76f, h * 0.86f)
            quadraticTo(w * 0.84f, h * 0.86f, w * 0.84f, h * 0.78f)
            lineTo(w * 0.84f, h * 0.50f)
        }
        drawPath(path = boxPath, color = tint, style = stroke)
        val penPath = Path().apply {
            moveTo(w * 0.77f, h * 0.13f)
            lineTo(w * 0.87f, h * 0.23f)
            lineTo(w * 0.48f, h * 0.62f)
            lineTo(w * 0.36f, h * 0.64f)
            lineTo(w * 0.38f, h * 0.52f)
            close()
        }
        drawPath(path = penPath, color = tint, style = stroke)
    }
}

@Composable
private fun NawakPinToggleIcon(pinned: Boolean, tint: Color, modifier: Modifier = Modifier) {
    Box(modifier = modifier, contentAlignment = Alignment.Center) {
        Icon(
            Icons.Outlined.PushPin,
            contentDescription = null,
            tint = tint,
            modifier = Modifier.fillMaxSize()
        )
        if (pinned) {
            Canvas(modifier = Modifier.fillMaxSize()) {
                drawLine(
                    color = tint,
                    start = Offset(size.width * 0.15f, size.height * 0.15f),
                    end = Offset(size.width * 0.85f, size.height * 0.85f),
                    strokeWidth = size.minDimension * 0.11f,
                    cap = StrokeCap.Round
                )
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun NawakAiPhase02App(
    store: NawakLocalStore,
    themeMode: NawakThemeMode,
    palette: NawakLauncherPalette,
    surfaceStyle: NawakSurfaceStyle,
    expression: NawakExpression,
    voiceOrbTheme: VoiceOrbThemePreset,
    onThemeModeChange: (NawakThemeMode) -> Unit,
    onPaletteChange: (NawakLauncherPalette) -> Unit,
    onSurfaceStyleChange: (NawakSurfaceStyle) -> Unit,
    onExpressionChange: (NawakExpression) -> Unit,
    onVoiceOrbThemeChange: (VoiceOrbThemePreset) -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val snackbarHostState = remember { SnackbarHostState() }
    val clipboard = LocalClipboardManager.current
    val uriHandler = LocalUriHandler.current
    val installedVersion = remember { NawakApkUpdater.getInstalledVersionName(context) }

    var language by remember { mutableStateOf(store.loadLanguage()) }
    var personality by remember { mutableStateOf(store.loadPersonality()) }
    var serverUrl by remember { mutableStateOf(store.loadServerUrl()) }
    var showOnboarding by remember { mutableStateOf(!store.loadOnboardingDone()) }

    var destination by rememberSaveable { mutableStateOf(NawakDestination.OBROLAN) }
    var bottomMode by rememberSaveable { mutableStateOf(BottomSwitchMode.OBROLAN) }
    var modeConfirmed by rememberSaveable { mutableStateOf(false) }

    var conversations by remember { mutableStateOf(store.loadConversations()) }
    var activeConvId by rememberSaveable { mutableStateOf("") }

    var workspaces by remember { mutableStateOf(store.loadWorkspaces()) }
    var activeWorkspaceId by rememberSaveable { mutableStateOf(store.loadActiveWorkspaceId()) }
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
    val composerFocusRequester = remember { FocusRequester() }
    val t = stringsFor(language)

    val activeConversation = if (activeConvId.isNotBlank()) conversations.firstOrNull { it.id == activeConvId } else null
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
            val result = NawakApkUpdater.checkLatestRelease(installedVersion)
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
        activeConvId = ""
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
                                groundingSources = if (result.ok) result.groundingSources else emptyList(),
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
                    NawakLauncherAvatar(size = 32.dp, palette = palette)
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

            // Collapsible Instant Search & 4-Column Quick Filters matching Web
            AnimatedVisibility(visible = searchOpen) {
                Column(
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 4.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Surface(
                        shape = CircleShape,
                        color = MaterialTheme.colorScheme.surface,
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(38.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier
                                .fillMaxSize()
                                .padding(horizontal = 12.dp)
                        ) {
                            Icon(
                                Icons.Outlined.Search,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.size(15.dp)
                            )
                            Spacer(Modifier.width(8.dp))
                            Box(modifier = Modifier.weight(1f), contentAlignment = Alignment.CenterStart) {
                                if (historyQuery.isEmpty()) {
                                    Text(
                                        t.searchHistoryPlaceholder,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                                BasicTextField(
                                    value = historyQuery,
                                    onValueChange = { historyQuery = it },
                                    singleLine = true,
                                    textStyle = MaterialTheme.typography.bodySmall.copy(
                                        color = MaterialTheme.colorScheme.onSurface
                                    ),
                                    cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
                                    modifier = Modifier.fillMaxWidth()
                                )
                            }
                            if (historyQuery.isNotBlank()) {
                                Icon(
                                    Icons.Outlined.Close,
                                    contentDescription = "Bersihkan pencarian",
                                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier
                                        .size(16.dp)
                                        .clickable { historyQuery = "" }
                                )
                            }
                        }
                    }

                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = MaterialTheme.colorScheme.surfaceContainer,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(4.dp),
                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            HistoryFilter.entries.forEach { f ->
                                val selected = historyFilter == f
                                Surface(
                                    onClick = { historyFilter = f },
                                    shape = RoundedCornerShape(8.dp),
                                    color = if (selected) MaterialTheme.colorScheme.surface else Color.Transparent,
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(28.dp)
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Text(
                                            f.label,
                                            style = MaterialTheme.typography.labelSmall,
                                            fontWeight = FontWeight.Medium,
                                            color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                                            maxLines = 1
                                        )
                                    }
                                }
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
                                    NawakPinToggleIcon(
                                        pinned = true,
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
                                    NawakPinToggleIcon(
                                        pinned = false,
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
                    NawakSquarePenIcon(
                        tint = MaterialTheme.colorScheme.onPrimary,
                        modifier = Modifier.size(15.dp)
                    )
                    Spacer(Modifier.width(7.dp))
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
    fun StudioPanelContent(showHeader: Boolean = true) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(bottom = 20.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            if (showHeader) {
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text("NawakStudio", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                    Text(
                        "Eksekusi 3 agen paralel dengan kontrol System Instruction, JSON Schema, dan Search Grounding.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }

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
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }

            Surface(
                shape = RoundedCornerShape(24.dp),
                color = MaterialTheme.colorScheme.surfaceContainer,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Opsi Eksekusi", style = MaterialTheme.typography.titleSmall)
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f).padding(end = 10.dp)) {
                            Text("JSON Schema", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium)
                            Text(
                                "Format terstruktur untuk ringkasan dan poin aksi",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Switch(checked = studioJsonSchema, onCheckedChange = { studioJsonSchema = it })
                    }
                    HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.6f))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f).padding(end = 10.dp)) {
                            Text("Grounding (Google Search)", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium)
                            Text(
                                "Sertakan referensi web terbaru saat JSON Schema nonaktif",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Switch(checked = studioGrounding, onCheckedChange = { studioGrounding = it })
                    }
                }
            }

            OutlinedTextField(
                value = studioPrompt,
                onValueChange = { studioPrompt = it },
                placeholder = { Text(t.studioPlaceholder) },
                minLines = 3,
                shape = RoundedCornerShape(22.dp),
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
                } else {
                    Icon(Icons.Outlined.AutoAwesome, contentDescription = null, modifier = Modifier.size(16.dp))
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
                    shape = RoundedCornerShape(24.dp),
                    color = MaterialTheme.colorScheme.surface,
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(agent.label, style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary)
                            Text(
                                "${agent.model} · ${agent.latencyMs}ms",
                                style = MaterialTheme.typography.labelSmall,
                                fontFamily = FontFamily.Monospace,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Text(agent.text, style = MaterialTheme.typography.bodySmall)
                        if (agent.sources.isNotEmpty()) {
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                agent.sources.forEach { src ->
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                                        modifier = Modifier.clickable {
                                            runCatching { uriHandler.openUri(src.uri) }
                                        }
                                    ) {
                                        Text(
                                            src.title,
                                            style = MaterialTheme.typography.labelSmall,
                                            color = MaterialTheme.colorScheme.tertiary,
                                            textDecoration = TextDecoration.Underline,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                        Icon(
                                            Icons.Outlined.OpenInNew,
                                            contentDescription = null,
                                            tint = MaterialTheme.colorScheme.tertiary,
                                            modifier = Modifier.size(12.dp)
                                        )
                                    }
                                }
                            }
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Surface(
                                onClick = {
                                    clipboard.setText(AnnotatedString(agent.text))
                                    showSnack("Disalin ke clipboard")
                                },
                                shape = CircleShape,
                                color = Color.Transparent,
                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                                ) {
                                    Icon(
                                        Icons.Outlined.ContentCopy,
                                        contentDescription = null,
                                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                        modifier = Modifier.size(13.dp)
                                    )
                                    Text(
                                        "Salin",
                                        style = MaterialTheme.typography.labelMedium,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                            }
                            if (showHeader) {
                                Surface(
                                    onClick = {
                                        destination = NawakDestination.OBROLAN
                                        bottomMode = BottomSwitchMode.OBROLAN
                                        draft = agent.text.take(320)
                                    },
                                    shape = CircleShape,
                                    color = Color.Transparent,
                                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                                ) {
                                    Text(
                                        "Kirim ke Obrolan",
                                        style = MaterialTheme.typography.labelMedium,
                                        color = MaterialTheme.colorScheme.primary,
                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                                    )
                                }
                            }
                        }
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
                                .padding(horizontal = 16.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                                modifier = Modifier.weight(1f)
                            ) {
                                if (!usePersistentSidebar) {
                                    IconButton(
                                        onClick = { scope.launch { drawerState.open() } },
                                        modifier = Modifier.size(40.dp)
                                    ) {
                                        Icon(Icons.Outlined.Menu, contentDescription = "Buka menu geser")
                                    }
                                }
                                Text(
                                    headerTitle,
                                    style = MaterialTheme.typography.titleMedium,
                                    fontSize = 15.sp,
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
                                        color = MaterialTheme.colorScheme.surface,
                                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.8f)),
                                        modifier = Modifier.size(36.dp)
                                    ) {
                                        Box(contentAlignment = Alignment.Center) {
                                            NawakSquarePenIcon(
                                                tint = MaterialTheme.colorScheme.onSurface,
                                                modifier = Modifier.size(16.dp)
                                            )
                                        }
                                    }
                                }

                                Surface(
                                    onClick = { showVoiceLive = true },
                                    shape = CircleShape,
                                    color = MaterialTheme.colorScheme.surface,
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
                        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.7f))
                    }
                },
                bottomBar = {
                    if (destination == NawakDestination.OBROLAN) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .navigationBarsPadding()
                                .imePadding()
                                .padding(start = 16.dp, end = 16.dp, top = 6.dp, bottom = 14.dp),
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
                                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    BottomSwitchMode.entries.forEach { mode ->
                                        val selected = bottomMode == mode
                                        Surface(
                                            onClick = { bottomMode = mode },
                                            shape = CircleShape,
                                            color = if (selected) {
                                                MaterialTheme.colorScheme.surfaceContainer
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
                                                fontWeight = FontWeight.Medium,
                                                color = if (selected) MaterialTheme.colorScheme.onSurface else MaterialTheme.colorScheme.onSurfaceVariant,
                                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp)
                                            )
                                        }
                                    }
                                }
                            }

                            // Gemini-Style Compact Concentric Capsule Chatbox (54dp height matching Web)
                            val hasText = draft.isNotBlank()
                            Surface(
                                shape = if (activeAttachment != null) RoundedCornerShape(26.dp) else CircleShape,
                                color = MaterialTheme.colorScheme.surfaceContainer,
                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.45f)),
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

                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                                        modifier = Modifier.heightIn(min = 42.dp)
                                    ) {
                                        IconButton(
                                            onClick = { showAttachmentDialog = true },
                                            modifier = Modifier.size(42.dp)
                                        ) {
                                            Icon(
                                                Icons.Outlined.Add,
                                                contentDescription = "Tambah lampiran",
                                                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                                modifier = Modifier.size(20.dp)
                                            )
                                        }

                                        Box(
                                            modifier = Modifier
                                                .weight(1f)
                                                .heightIn(min = 42.dp)
                                                .padding(horizontal = 4.dp),
                                            contentAlignment = Alignment.CenterStart
                                        ) {
                                            if (draft.isEmpty()) {
                                                Text(
                                                    if (bottomMode == BottomSwitchMode.STUDIO) t.studioPromptShort else t.composerPlaceholder,
                                                    maxLines = 1,
                                                    overflow = TextOverflow.Ellipsis,
                                                    fontSize = 15.sp,
                                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                                )
                                            }
                                            BasicTextField(
                                                value = draft,
                                                onValueChange = { draft = it },
                                                singleLine = true,
                                                textStyle = MaterialTheme.typography.bodyLarge.copy(
                                                    fontSize = 15.sp,
                                                    color = MaterialTheme.colorScheme.onSurface
                                                ),
                                                cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
                                                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),
                                                keyboardActions = KeyboardActions(onSend = { sendChatPrompt() }),
                                                modifier = Modifier
                                                    .fillMaxWidth()
                                                    .focusRequester(composerFocusRequester)
                                            )
                                        }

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
                        val isDarkUi = themeMode == NawakThemeMode.DARK || (themeMode == NawakThemeMode.SYSTEM && isSystemInDarkTheme())
                        val auraColor = MaterialTheme.colorScheme.primary

                        // Subtle Android 17 Ambient Aura & Top-Right Contour Curves (Image 4 Style)
                        Canvas(modifier = Modifier.fillMaxSize()) {
                            drawCircle(
                                brush = Brush.radialGradient(
                                    colorStops = arrayOf(
                                        0f to auraColor.copy(alpha = 0.16f),
                                        0.7f to Color.Transparent
                                    ),
                                    center = Offset(size.width * 0.5f, -size.height * 0.05f),
                                    radius = size.maxDimension * 0.65f
                                )
                            )
                            val contourStroke = Stroke(width = 1.dp.toPx())
                            for (i in 0..5) {
                                val startX = size.width * (0.48f + i * 0.04f)
                                val endY = size.height * (0.12f + i * 0.025f)
                                val p = Path().apply {
                                    moveTo(startX, -12f)
                                    cubicTo(
                                        startX + size.width * 0.10f,
                                        size.height * 0.07f,
                                        startX + size.width * 0.16f,
                                        size.height * 0.15f,
                                        size.width + 12f,
                                        endY
                                    )
                                }
                                drawPath(
                                    path = p,
                                    color = auraColor.copy(alpha = 0.20f),
                                    style = contourStroke
                                )
                            }
                        }

                        Box(
                            modifier = Modifier
                                .widthIn(max = 740.dp)
                                .fillMaxSize()
                                .padding(horizontal = 16.dp)
                        ) {
                            when (destination) {
                                NawakDestination.OBROLAN -> {
                                    if (isEmptyChat) {
                                        Crossfade(
                                            targetState = bottomMode,
                                            animationSpec = tween(220),
                                            label = "heroCrossfade"
                                        ) { mode ->
                                            if (mode == BottomSwitchMode.OBROLAN) {
                                                val bento1Bg = if (isDarkUi) palette.bento1Dark else palette.bento1Light
                                                val bento1Fg = if (isDarkUi) palette.bento1FgDark else palette.bento1FgLight
                                                val bento2Bg = if (isDarkUi) palette.bento2Dark else palette.bento2Light
                                                val bento2Fg = if (isDarkUi) palette.bento2FgDark else palette.bento2FgLight
                                                val bento3Bg = if (isDarkUi) palette.bento3Dark else palette.bento3Light
                                                val bento3Fg = if (isDarkUi) palette.bento3FgDark else palette.bento3FgLight

                                                Column(
                                                    modifier = Modifier
                                                        .fillMaxSize()
                                                        .verticalScroll(rememberScrollState())
                                                        .padding(top = 10.dp, bottom = 16.dp),
                                                    verticalArrangement = Arrangement.spacedBy(16.dp)
                                                ) {
                                                    // Greeting Header Row (Image 4 Top Section)
                                                    Row(
                                                        modifier = Modifier.fillMaxWidth(),
                                                        horizontalArrangement = Arrangement.SpaceBetween,
                                                        verticalAlignment = Alignment.CenterVertically
                                                    ) {
                                                        Row(
                                                            verticalAlignment = Alignment.CenterVertically,
                                                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                                                            modifier = Modifier.weight(1f)
                                                        ) {
                                                            NawakLauncherAvatar(size = 36.dp, palette = palette, expression = expression)
                                                            Column {
                                                                Text(
                                                                    "${t.greetingTitle} 👋",
                                                                    style = MaterialTheme.typography.titleSmall,
                                                                    fontWeight = FontWeight.Bold
                                                                )
                                                                Text(
                                                                    "${t.taglineShort} · ${activeWorkspace.name}",
                                                                    style = MaterialTheme.typography.labelSmall,
                                                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                                                    maxLines = 1,
                                                                    overflow = TextOverflow.Ellipsis
                                                                )
                                                            }
                                                        }
                                                        Surface(
                                                            onClick = { destination = NawakDestination.SETTINGS },
                                                            shape = CircleShape,
                                                            color = MaterialTheme.colorScheme.surfaceContainer,
                                                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                                            modifier = Modifier.size(36.dp)
                                                        ) {
                                                            Box(contentAlignment = Alignment.Center) {
                                                                Text(
                                                                    "IF",
                                                                    style = MaterialTheme.typography.labelMedium,
                                                                    fontWeight = FontWeight.Bold
                                                                )
                                                            }
                                                        }
                                                    }

                                                    // Headline
                                                    Text(
                                                        t.heroChatTitle,
                                                        style = MaterialTheme.typography.headlineSmall.copy(
                                                            fontSize = 27.sp,
                                                            lineHeight = 33.sp
                                                        ),
                                                        fontWeight = FontWeight.Bold,
                                                        modifier = Modifier.semantics { heading() }
                                                    )

                                                    // Asymmetric 1 + 2 Android 17 Rounded Bento Grid (Image 4)
                                                    Row(
                                                        modifier = Modifier.fillMaxWidth(),
                                                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                                                    ) {
                                                        Surface(
                                                            onClick = { showVoiceLive = true },
                                                            shape = RoundedCornerShape(28.dp),
                                                            color = bento1Bg,
                                                            modifier = Modifier
                                                                .weight(1f)
                                                                .height(178.dp)
                                                        ) {
                                                            Column(
                                                                modifier = Modifier
                                                                    .fillMaxSize()
                                                                    .padding(16.dp),
                                                                verticalArrangement = Arrangement.SpaceBetween
                                                            ) {
                                                                Row(
                                                                    modifier = Modifier.fillMaxWidth(),
                                                                    horizontalArrangement = Arrangement.SpaceBetween,
                                                                    verticalAlignment = Alignment.CenterVertically
                                                                ) {
                                                                    Box(
                                                                        modifier = Modifier
                                                                            .size(36.dp)
                                                                            .clip(CircleShape)
                                                                            .background(Color.Black.copy(alpha = 0.14f)),
                                                                        contentAlignment = Alignment.Center
                                                                    ) {
                                                                        Icon(
                                                                            Icons.Outlined.GraphicEq,
                                                                            contentDescription = null,
                                                                            tint = bento1Fg,
                                                                            modifier = Modifier.size(18.dp)
                                                                        )
                                                                    }
                                                                    NawakArrowUpRightIcon(
                                                                        tint = bento1Fg.copy(alpha = 0.85f),
                                                                        modifier = Modifier.size(18.dp)
                                                                    )
                                                                }
                                                                Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
                                                                    Text(
                                                                        if (language == LanguageCode.EN) "Talk with Nawak" else "Bicara dengan Nawak",
                                                                        style = MaterialTheme.typography.titleMedium,
                                                                        fontSize = 17.sp,
                                                                        lineHeight = 21.sp,
                                                                        fontWeight = FontWeight.Bold,
                                                                        color = bento1Fg
                                                                    )
                                                                    Text(
                                                                        "NawakLive Voice",
                                                                        style = MaterialTheme.typography.labelSmall,
                                                                        color = bento1Fg.copy(alpha = 0.78f)
                                                                    )
                                                                }
                                                            }
                                                        }

                                                        Column(
                                                            modifier = Modifier
                                                                .weight(1f)
                                                                .height(178.dp),
                                                            verticalArrangement = Arrangement.spacedBy(10.dp)
                                                        ) {
                                                            Surface(
                                                                onClick = { composerFocusRequester.requestFocus() },
                                                                shape = RoundedCornerShape(24.dp),
                                                                color = bento2Bg,
                                                                modifier = Modifier
                                                                    .fillMaxWidth()
                                                                    .weight(1f)
                                                            ) {
                                                                Column(
                                                                    modifier = Modifier
                                                                        .fillMaxSize()
                                                                        .padding(14.dp),
                                                                    verticalArrangement = Arrangement.SpaceBetween
                                                                ) {
                                                                    Row(
                                                                        modifier = Modifier.fillMaxWidth(),
                                                                        horizontalArrangement = Arrangement.SpaceBetween,
                                                                        verticalAlignment = Alignment.CenterVertically
                                                                    ) {
                                                                        Box(
                                                                            modifier = Modifier
                                                                                .size(28.dp)
                                                                                .clip(CircleShape)
                                                                                .background(Color.Black.copy(alpha = 0.14f)),
                                                                            contentAlignment = Alignment.Center
                                                                        ) {
                                                                            Icon(
                                                                                Icons.Outlined.ChatBubbleOutline,
                                                                                contentDescription = null,
                                                                                tint = bento2Fg,
                                                                                modifier = Modifier.size(14.dp)
                                                                            )
                                                                        }
                                                                        NawakArrowUpRightIcon(
                                                                            tint = bento2Fg.copy(alpha = 0.85f),
                                                                            modifier = Modifier.size(16.dp)
                                                                        )
                                                                    }
                                                                    Text(
                                                                        if (language == LanguageCode.EN) "Smart Chat" else "Obrolan Pintar",
                                                                        style = MaterialTheme.typography.titleSmall,
                                                                        fontWeight = FontWeight.Bold,
                                                                        color = bento2Fg,
                                                                        maxLines = 1,
                                                                        overflow = TextOverflow.Ellipsis
                                                                    )
                                                                }
                                                            }

                                                            Surface(
                                                                onClick = {
                                                                    bottomMode = BottomSwitchMode.STUDIO
                                                                    modeConfirmed = true
                                                                    destination = NawakDestination.STUDIO
                                                                },
                                                                shape = RoundedCornerShape(24.dp),
                                                                color = bento3Bg,
                                                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.7f)),
                                                                modifier = Modifier
                                                                    .fillMaxWidth()
                                                                    .weight(1f)
                                                            ) {
                                                                Column(
                                                                    modifier = Modifier
                                                                        .fillMaxSize()
                                                                        .padding(14.dp),
                                                                    verticalArrangement = Arrangement.SpaceBetween
                                                                ) {
                                                                    Row(
                                                                        modifier = Modifier.fillMaxWidth(),
                                                                        horizontalArrangement = Arrangement.SpaceBetween,
                                                                        verticalAlignment = Alignment.CenterVertically
                                                                    ) {
                                                                        Box(
                                                                            modifier = Modifier
                                                                                .size(28.dp)
                                                                                .clip(CircleShape)
                                                                                .background(Color.White.copy(alpha = 0.12f)),
                                                                            contentAlignment = Alignment.Center
                                                                        ) {
                                                                            Icon(
                                                                                Icons.Outlined.AutoAwesome,
                                                                                contentDescription = null,
                                                                                tint = bento3Fg,
                                                                                modifier = Modifier.size(14.dp)
                                                                            )
                                                                        }
                                                                        NawakArrowUpRightIcon(
                                                                            tint = bento3Fg.copy(alpha = 0.85f),
                                                                            modifier = Modifier.size(16.dp)
                                                                        )
                                                                    }
                                                                    Text(
                                                                        "NawakStudio 3-Agen",
                                                                        style = MaterialTheme.typography.titleSmall,
                                                                        fontWeight = FontWeight.Bold,
                                                                        color = bento3Fg,
                                                                        maxLines = 1,
                                                                        overflow = TextOverflow.Ellipsis
                                                                    )
                                                                }
                                                            }
                                                        }
                                                    }

                                                    // Quick Suggestion Chip
                                                    Surface(
                                                        onClick = { sendChatPrompt(t.startPromptSuggestion) },
                                                        shape = CircleShape,
                                                        color = MaterialTheme.colorScheme.surface,
                                                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.8f))
                                                    ) {
                                                        Row(
                                                            verticalAlignment = Alignment.CenterVertically,
                                                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                                                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 9.dp)
                                                        ) {
                                                            Text(
                                                                "01",
                                                                style = MaterialTheme.typography.labelMedium,
                                                                fontWeight = FontWeight.Bold,
                                                                color = MaterialTheme.colorScheme.primary
                                                            )
                                                            Text(
                                                                t.startPromptSuggestion,
                                                                style = MaterialTheme.typography.labelMedium,
                                                                color = MaterialTheme.colorScheme.onSurface,
                                                                maxLines = 1,
                                                                overflow = TextOverflow.Ellipsis
                                                            )
                                                        }
                                                    }

                                                    // History + Lihat semua (Image 4 Bottom Section)
                                                    if (conversations.isNotEmpty()) {
                                                        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                                            Row(
                                                                modifier = Modifier.fillMaxWidth(),
                                                                horizontalArrangement = Arrangement.SpaceBetween,
                                                                verticalAlignment = Alignment.CenterVertically
                                                            ) {
                                                                Text(
                                                                    "History",
                                                                    style = MaterialTheme.typography.titleSmall,
                                                                    fontWeight = FontWeight.Bold
                                                                )
                                                                Text(
                                                                    if (language == LanguageCode.EN) "See all" else "Lihat semua",
                                                                    style = MaterialTheme.typography.labelMedium,
                                                                    fontWeight = FontWeight.SemiBold,
                                                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                                                    modifier = Modifier
                                                                        .clip(CircleShape)
                                                                        .clickable { destination = NawakDestination.HISTORY }
                                                                        .padding(horizontal = 6.dp, vertical = 4.dp)
                                                                )
                                                            }

                                                            conversations.take(3).forEachIndexed { idx, conv ->
                                                                val badgeBg = when (idx) {
                                                                    0 -> bento1Bg
                                                                    1 -> bento2Bg
                                                                    else -> MaterialTheme.colorScheme.primaryContainer
                                                                }
                                                                val badgeFg = when (idx) {
                                                                    0 -> bento1Fg
                                                                    1 -> bento2Fg
                                                                    else -> MaterialTheme.colorScheme.onPrimaryContainer
                                                                }
                                                                Surface(
                                                                    onClick = { selectConversation(conv) },
                                                                    shape = RoundedCornerShape(22.dp),
                                                                    color = MaterialTheme.colorScheme.surface,
                                                                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.75f)),
                                                                    modifier = Modifier.fillMaxWidth()
                                                                ) {
                                                                    Row(
                                                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                                                                        verticalAlignment = Alignment.CenterVertically,
                                                                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                                                                    ) {
                                                                        Box(
                                                                            modifier = Modifier
                                                                                .size(34.dp)
                                                                                .clip(CircleShape)
                                                                                .background(badgeBg),
                                                                            contentAlignment = Alignment.Center
                                                                        ) {
                                                                            Icon(
                                                                                when {
                                                                                    conv.mode == BottomSwitchMode.STUDIO -> Icons.Outlined.AutoAwesome
                                                                                    idx == 0 -> Icons.Outlined.GraphicEq
                                                                                    else -> Icons.Outlined.ChatBubbleOutline
                                                                                },
                                                                                contentDescription = null,
                                                                                tint = badgeFg,
                                                                                modifier = Modifier.size(16.dp)
                                                                            )
                                                                        }
                                                                        Column(modifier = Modifier.weight(1f)) {
                                                                            Text(
                                                                                conv.title,
                                                                                style = MaterialTheme.typography.bodySmall,
                                                                                fontWeight = FontWeight.SemiBold,
                                                                                maxLines = 1,
                                                                                overflow = TextOverflow.Ellipsis
                                                                            )
                                                                            Text(
                                                                                "${conv.mode.label} · ${conv.bucket}",
                                                                                style = MaterialTheme.typography.labelSmall,
                                                                                color = MaterialTheme.colorScheme.onSurfaceVariant
                                                                            )
                                                                        }
                                                                        Icon(
                                                                            Icons.Outlined.MoreVert,
                                                                            contentDescription = null,
                                                                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                                                            modifier = Modifier.size(18.dp)
                                                                        )
                                                                    }
                                                                }
                                                            }
                                                        }
                                                    }
                                                }
                                            } else {
                                                Box(
                                                    modifier = Modifier
                                                        .fillMaxSize()
                                                        .padding(vertical = 24.dp),
                                                    contentAlignment = Alignment.Center
                                                ) {
                                                    Column(
                                                        horizontalAlignment = Alignment.CenterHorizontally,
                                                        verticalArrangement = Arrangement.spacedBy(14.dp),
                                                        modifier = Modifier
                                                            .widthIn(max = 420.dp)
                                                            .padding(horizontal = 8.dp)
                                                    ) {
                                                        NawakLauncherAvatar(size = 56.dp, palette = palette, expression = expression)
                                                        Text(
                                                            t.heroStudioTitle,
                                                            style = MaterialTheme.typography.headlineSmall,
                                                            fontWeight = FontWeight.Bold,
                                                            textAlign = TextAlign.Center,
                                                            modifier = Modifier.semantics { heading() }
                                                        )
                                                        Text(
                                                            t.heroStudioSubtitle,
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
                                                                border = BorderStroke(1.dp, if (studioJsonSchema) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.75f))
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
                                                                border = BorderStroke(1.dp, if (studioGrounding) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.75f))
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
                                                                    bottomMode = BottomSwitchMode.STUDIO
                                                                    modeConfirmed = true
                                                                    destination = NawakDestination.STUDIO
                                                                },
                                                                shape = CircleShape,
                                                                color = MaterialTheme.colorScheme.surface,
                                                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.75f))
                                                            ) {
                                                                Text(
                                                                    "Buka Panel",
                                                                    style = MaterialTheme.typography.labelMedium,
                                                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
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
                                                            val msgExpr = when {
                                                                m.isStreaming -> NawakExpression.CURIOUS
                                                                m.hasError -> NawakExpression.FRUSTRATED
                                                                m.feedback == MessageFeedback.HELPFUL -> NawakExpression.PROUD
                                                                m.feedback == MessageFeedback.NEEDS_WORK -> NawakExpression.UNSETTLED
                                                                else -> expression
                                                            }
                                                            NawakLauncherAvatar(size = 28.dp, palette = palette, expression = msgExpr)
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
                                                        if (m.groundingSources.isNotEmpty()) {
                                                            FlowRow(
                                                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                                                                verticalArrangement = Arrangement.spacedBy(6.dp)
                                                            ) {
                                                                m.groundingSources.forEach { src ->
                                                                    Row(
                                                                        verticalAlignment = Alignment.CenterVertically,
                                                                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                                                                        modifier = Modifier.clickable {
                                                                            runCatching { uriHandler.openUri(src.uri) }
                                                                        }
                                                                    ) {
                                                                        Text(
                                                                            src.title,
                                                                            style = MaterialTheme.typography.labelSmall,
                                                                            color = MaterialTheme.colorScheme.tertiary,
                                                                            textDecoration = TextDecoration.Underline,
                                                                            maxLines = 1,
                                                                            overflow = TextOverflow.Ellipsis
                                                                        )
                                                                        Icon(
                                                                            Icons.Outlined.OpenInNew,
                                                                            contentDescription = null,
                                                                            tint = MaterialTheme.colorScheme.tertiary,
                                                                            modifier = Modifier.size(12.dp)
                                                                        )
                                                                    }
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
                                    var showNewWsForm by rememberSaveable { mutableStateOf(false) }
                                    var newWsName by rememberSaveable { mutableStateOf("") }
                                    var newWsSubtitle by rememberSaveable { mutableStateOf("") }
                                    var newWsBrief by rememberSaveable { mutableStateOf("") }
                                    Column(
                                        modifier = Modifier
                                            .fillMaxSize()
                                            .verticalScroll(rememberScrollState())
                                            .padding(vertical = 12.dp),
                                        verticalArrangement = Arrangement.spacedBy(12.dp)
                                    ) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Column(modifier = Modifier.weight(1f).padding(end = 8.dp)) {
                                                Text("Workspace", style = MaterialTheme.typography.headlineSmall)
                                                Text(
                                                    "${workspaces.size} Proyek Aktif · Tersimpan di perangkat",
                                                    style = MaterialTheme.typography.bodySmall,
                                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                                )
                                            }
                                            OutlinedButton(
                                                onClick = { showNewWsForm = !showNewWsForm },
                                                shape = CircleShape
                                            ) {
                                                Icon(Icons.Outlined.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                                                Spacer(Modifier.width(4.dp))
                                                Text("Proyek Baru")
                                            }
                                        }

                                        AnimatedVisibility(visible = showNewWsForm) {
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
                                                    Text("Tambah Proyek Workspace", style = MaterialTheme.typography.titleSmall)
                                                    OutlinedTextField(
                                                        value = newWsName,
                                                        onValueChange = { newWsName = it },
                                                        placeholder = { Text("Nama proyek (mis. Katalog Produk)") },
                                                        singleLine = true,
                                                        shape = RoundedCornerShape(16.dp),
                                                        modifier = Modifier.fillMaxWidth()
                                                    )
                                                    OutlinedTextField(
                                                        value = newWsSubtitle,
                                                        onValueChange = { newWsSubtitle = it },
                                                        placeholder = { Text("Subjudul (mis. Desain & Konten)") },
                                                        singleLine = true,
                                                        shape = RoundedCornerShape(16.dp),
                                                        modifier = Modifier.fillMaxWidth()
                                                    )
                                                    OutlinedTextField(
                                                        value = newWsBrief,
                                                        onValueChange = { newWsBrief = it },
                                                        placeholder = { Text("Ringkasan konteks proyek untuk sesi obrolan...") },
                                                        minLines = 2,
                                                        maxLines = 3,
                                                        shape = RoundedCornerShape(16.dp),
                                                        modifier = Modifier.fillMaxWidth()
                                                    )
                                                    Row(
                                                        modifier = Modifier.fillMaxWidth(),
                                                        horizontalArrangement = Arrangement.End
                                                    ) {
                                                        TextButton(onClick = { showNewWsForm = false }) { Text("Batal") }
                                                        Spacer(Modifier.width(8.dp))
                                                        Button(
                                                            enabled = newWsName.isNotBlank() && newWsBrief.isNotBlank(),
                                                            onClick = {
                                                                val item = WorkspaceProjectItem(
                                                                    id = "ws-${System.currentTimeMillis()}",
                                                                    name = newWsName.trim(),
                                                                    subtitle = newWsSubtitle.trim().ifEmpty { "Proyek Kustom" },
                                                                    status = "Aktif",
                                                                    brief = newWsBrief.trim(),
                                                                    paletteBadge = "Aurora Pink"
                                                                )
                                                                val next = listOf(item) + workspaces
                                                                workspaces = next
                                                                store.saveWorkspaces(next)
                                                                activeWorkspaceId = item.id
                                                                store.saveActiveWorkspaceId(item.id)
                                                                newWsName = ""
                                                                newWsSubtitle = ""
                                                                newWsBrief = ""
                                                                showNewWsForm = false
                                                                showSnack("Proyek ${item.name} ditambahkan")
                                                            },
                                                            shape = CircleShape
                                                        ) {
                                                            Text("Simpan Proyek")
                                                        }
                                                    }
                                                }
                                            }
                                        }

                                        workspaces.forEach { ws ->
                                            val isSelected = ws.id == activeWorkspaceId
                                            Surface(
                                                onClick = {
                                                    activeWorkspaceId = ws.id
                                                    store.saveActiveWorkspaceId(ws.id)
                                                    showSnack("Proyek aktif: ${ws.name}")
                                                },
                                                shape = RoundedCornerShape(24.dp),
                                                color = if (isSelected) MaterialTheme.colorScheme.surface else MaterialTheme.colorScheme.surfaceContainer,
                                                border = BorderStroke(
                                                    if (isSelected) 2.dp else 1.dp,
                                                    if (isSelected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant
                                                ),
                                                modifier = Modifier.fillMaxWidth()
                                            ) {
                                                Column(modifier = Modifier.padding(16.dp)) {
                                                    Row(
                                                        modifier = Modifier.fillMaxWidth(),
                                                        horizontalArrangement = Arrangement.SpaceBetween,
                                                        verticalAlignment = Alignment.CenterVertically
                                                    ) {
                                                        Text(ws.name, style = MaterialTheme.typography.titleSmall)
                                                        Text(
                                                            if (isSelected) "Dipilih · ${ws.status}" else ws.status,
                                                            style = MaterialTheme.typography.labelSmall,
                                                            fontWeight = FontWeight.SemiBold,
                                                            color = MaterialTheme.colorScheme.primary
                                                        )
                                                    }
                                                    Text(
                                                        "${ws.subtitle} · ${ws.paletteBadge}",
                                                        style = MaterialTheme.typography.bodySmall,
                                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                                    )
                                                    Spacer(Modifier.height(6.dp))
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
                                                        Text(
                                                            tpl.prompt,
                                                            maxLines = 1,
                                                            overflow = TextOverflow.Ellipsis,
                                                            style = MaterialTheme.typography.bodySmall,
                                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                                        )
                                                    }
                                                    Button(
                                                        onClick = {
                                                            studioSystemInstruction = tpl.systemInstruction
                                                            studioPrompt = tpl.prompt
                                                            bottomMode = BottomSwitchMode.STUDIO
                                                            modeConfirmed = true
                                                            destination = NawakDestination.STUDIO
                                                            runStudio(tpl.prompt)
                                                        },
                                                        shape = CircleShape
                                                    ) {
                                                        Text("Jalankan di Studio ↗", style = MaterialTheme.typography.labelMedium)
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }

                                NawakDestination.EXPLORE_SKILLS -> {
                                    var skillFilter by rememberSaveable { mutableStateOf("Semua") }
                                    var showAddSkill by rememberSaveable { mutableStateOf(false) }
                                    var newSkillName by rememberSaveable { mutableStateOf("") }
                                    var newSkillCategory by rememberSaveable { mutableStateOf("Kreatif") }
                                    var newSkillDesc by rememberSaveable { mutableStateOf("") }
                                    var newSkillInstruction by rememberSaveable { mutableStateOf("") }
                                    val activeCount = skills.count { it.active }
                                    Column(
                                        modifier = Modifier
                                            .fillMaxSize()
                                            .verticalScroll(rememberScrollState())
                                            .padding(vertical = 12.dp),
                                        verticalArrangement = Arrangement.spacedBy(12.dp)
                                    ) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Column(modifier = Modifier.weight(1f).padding(end = 8.dp)) {
                                                Text("Workspace Skills", style = MaterialTheme.typography.headlineSmall)
                                                Text(
                                                    "$activeCount skill aktif disuntikkan ke konteks Obrolan & Studio",
                                                    style = MaterialTheme.typography.bodySmall,
                                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                                )
                                            }
                                            OutlinedButton(
                                                onClick = { showAddSkill = !showAddSkill },
                                                shape = CircleShape
                                            ) {
                                                Icon(Icons.Outlined.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                                                Spacer(Modifier.width(4.dp))
                                                Text("Skill Baru")
                                            }
                                        }

                                        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                            listOf("Semua", "Aktif", "Coding", "Kreatif").forEach { tab ->
                                                val labelText = if (tab == "Aktif") "Aktif ($activeCount)" else tab
                                                FilterChip(
                                                    selected = skillFilter == tab,
                                                    onClick = { skillFilter = tab },
                                                    label = { Text(labelText) }
                                                )
                                            }
                                        }

                                        AnimatedVisibility(visible = showAddSkill) {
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
                                                    Text("Tambah Skill Baru", style = MaterialTheme.typography.titleSmall)
                                                    OutlinedTextField(
                                                        value = newSkillName,
                                                        onValueChange = { newSkillName = it },
                                                        placeholder = { Text("Nama skill") },
                                                        singleLine = true,
                                                        shape = RoundedCornerShape(16.dp),
                                                        modifier = Modifier.fillMaxWidth()
                                                    )
                                                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                                        listOf("Kreatif", "Coding", "Produktivitas").forEach { cat ->
                                                            FilterChip(
                                                                selected = newSkillCategory == cat,
                                                                onClick = { newSkillCategory = cat },
                                                                label = { Text(cat) }
                                                            )
                                                        }
                                                    }
                                                    OutlinedTextField(
                                                        value = newSkillDesc,
                                                        onValueChange = { newSkillDesc = it },
                                                        placeholder = { Text("Deskripsi singkat") },
                                                        singleLine = true,
                                                        shape = RoundedCornerShape(16.dp),
                                                        modifier = Modifier.fillMaxWidth()
                                                    )
                                                    OutlinedTextField(
                                                        value = newSkillInstruction,
                                                        onValueChange = { newSkillInstruction = it },
                                                        placeholder = { Text("Instruksi sistem untuk skill ini...") },
                                                        minLines = 2,
                                                        maxLines = 3,
                                                        shape = RoundedCornerShape(16.dp),
                                                        modifier = Modifier.fillMaxWidth()
                                                    )
                                                    Row(
                                                        modifier = Modifier.fillMaxWidth(),
                                                        horizontalArrangement = Arrangement.End
                                                    ) {
                                                        TextButton(onClick = { showAddSkill = false }) { Text("Batal") }
                                                        Spacer(Modifier.width(8.dp))
                                                        Button(
                                                            enabled = newSkillName.isNotBlank() && newSkillInstruction.isNotBlank(),
                                                            onClick = {
                                                                val item = SkillModuleItem(
                                                                    id = "sk-${System.currentTimeMillis()}",
                                                                    name = newSkillName.trim(),
                                                                    description = newSkillDesc.trim().ifEmpty { newSkillInstruction.trim() },
                                                                    category = newSkillCategory,
                                                                    active = true,
                                                                    instruction = newSkillInstruction.trim()
                                                                )
                                                                val next = listOf(item) + skills
                                                                skills = next
                                                                store.saveActiveSkills(next)
                                                                newSkillName = ""
                                                                newSkillDesc = ""
                                                                newSkillInstruction = ""
                                                                showAddSkill = false
                                                                showSnack("Skill ${item.name} aktif")
                                                            },
                                                            shape = CircleShape
                                                        ) {
                                                            Text("Tambah Skill")
                                                        }
                                                    }
                                                }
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
                                                color = if (skill.active) MaterialTheme.colorScheme.surface else MaterialTheme.colorScheme.surfaceContainer,
                                                border = BorderStroke(
                                                    1.dp,
                                                    if (skill.active) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant
                                                ),
                                                modifier = Modifier.fillMaxWidth()
                                            ) {
                                                Row(
                                                    modifier = Modifier.padding(16.dp),
                                                    verticalAlignment = Alignment.CenterVertically,
                                                    horizontalArrangement = Arrangement.SpaceBetween
                                                ) {
                                                    Column(modifier = Modifier.weight(1f).padding(end = 12.dp)) {
                                                        Text(
                                                            "${skill.category} · ${if (skill.active) "Aktif" else "Nonaktif"}",
                                                            style = MaterialTheme.typography.labelSmall,
                                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                                        )
                                                        Spacer(Modifier.height(2.dp))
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
                                    var omniStatus by remember { mutableStateOf<OmniBrainStatusResult?>(null) }
                                    var loadingOmni by remember { mutableStateOf(false) }
                                    var rotatingOmni by remember { mutableStateOf(false) }

                                    LaunchedEffect(destination, serverUrl) {
                                        if (destination == NawakDestination.OMNIBRAIN && serverUrl.isNotBlank()) {
                                            loadingOmni = true
                                            val st = NawakApiClient.fetchOmniBrainStatus(serverUrl)
                                            if (st.ok) omniStatus = st
                                            loadingOmni = false
                                        }
                                    }

                                    Column(
                                        modifier = Modifier
                                            .fillMaxSize()
                                            .verticalScroll(rememberScrollState())
                                            .padding(vertical = 12.dp),
                                        verticalArrangement = Arrangement.spacedBy(12.dp)
                                    ) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Column(modifier = Modifier.weight(1f).padding(end = 8.dp)) {
                                                Text("OmniBrain", style = MaterialTheme.typography.headlineSmall)
                                                Text(
                                                    omniStatus?.gateway ?: "agent-itsmefsw gateway & NawakAi Server Bridge",
                                                    style = MaterialTheme.typography.bodySmall,
                                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                                )
                                            }
                                            OutlinedButton(
                                                enabled = !loadingOmni && serverUrl.isNotBlank(),
                                                onClick = {
                                                    loadingOmni = true
                                                    scope.launch {
                                                        val st = NawakApiClient.fetchOmniBrainStatus(serverUrl)
                                                        loadingOmni = false
                                                        if (st.ok) {
                                                            omniStatus = st
                                                        } else {
                                                            probeStatus = st.error
                                                        }
                                                    }
                                                },
                                                shape = CircleShape
                                            ) {
                                                Icon(Icons.Outlined.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                                                Spacer(Modifier.width(4.dp))
                                                Text(if (loadingOmni) "..." else "Segarkan")
                                            }
                                        }

                                        // 2x2 Live Telemetry Grid matching Web Preview
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                                        ) {
                                            Surface(
                                                shape = RoundedCornerShape(24.dp),
                                                color = MaterialTheme.colorScheme.surface,
                                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                                modifier = Modifier.weight(1f)
                                            ) {
                                                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                                    Text("Circuit Breaker", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                                    Text(
                                                        omniStatus?.circuitState ?: "CLOSED",
                                                        style = MaterialTheme.typography.titleMedium,
                                                        fontFamily = FontFamily.Monospace,
                                                        color = MaterialTheme.colorScheme.primary
                                                    )
                                                }
                                            }
                                            Surface(
                                                shape = RoundedCornerShape(24.dp),
                                                color = MaterialTheme.colorScheme.surface,
                                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                                modifier = Modifier.weight(1f)
                                            ) {
                                                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                                    Text("Rata-rata Latensi", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                                    Text(
                                                        "${omniStatus?.avgLatencyMs ?: 142} ms",
                                                        style = MaterialTheme.typography.titleMedium,
                                                        fontFamily = FontFamily.Monospace
                                                    )
                                                }
                                            }
                                        }
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                                        ) {
                                            Surface(
                                                shape = RoundedCornerShape(24.dp),
                                                color = MaterialTheme.colorScheme.surface,
                                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                                modifier = Modifier.weight(1f)
                                            ) {
                                                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                                    Text("Skor Auto-Combo", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                                    Text(
                                                        "${omniStatus?.comboScore ?: 0.94}",
                                                        style = MaterialTheme.typography.titleMedium,
                                                        fontFamily = FontFamily.Monospace
                                                    )
                                                }
                                            }
                                            Surface(
                                                shape = RoundedCornerShape(24.dp),
                                                color = MaterialTheme.colorScheme.surface,
                                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                                modifier = Modifier.weight(1f)
                                            ) {
                                                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                                    Text("MCP Tools", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                                    Text(
                                                        "${omniStatus?.mcpToolsCount ?: 25} aktif",
                                                        style = MaterialTheme.typography.titleMedium,
                                                        fontFamily = FontFamily.Monospace
                                                    )
                                                }
                                            }
                                        }

                                        Surface(
                                            shape = RoundedCornerShape(24.dp),
                                            color = MaterialTheme.colorScheme.surfaceContainer,
                                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                            modifier = Modifier.fillMaxWidth()
                                        ) {
                                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                                Row(
                                                    modifier = Modifier.fillMaxWidth(),
                                                    horizontalArrangement = Arrangement.SpaceBetween,
                                                    verticalAlignment = Alignment.CenterVertically
                                                ) {
                                                    Column(modifier = Modifier.weight(1f).padding(end = 8.dp)) {
                                                        Text("Auto-Combo 6-Factor Routing", style = MaterialTheme.typography.titleSmall)
                                                        Text(
                                                            "Jalur aktif: ${omniStatus?.activeRoute ?: "Primary · Gemini Hydrogen"}",
                                                            style = MaterialTheme.typography.bodySmall,
                                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                                        )
                                                    }
                                                    Button(
                                                        enabled = !rotatingOmni && serverUrl.isNotBlank(),
                                                        onClick = {
                                                            rotatingOmni = true
                                                            scope.launch {
                                                                val st = NawakApiClient.resetOmniBrainCircuit(serverUrl)
                                                                rotatingOmni = false
                                                                if (st.ok) {
                                                                    omniStatus = st
                                                                    showSnack("Rute OmniBrain diputar")
                                                                } else {
                                                                    probeStatus = st.error
                                                                }
                                                            }
                                                        },
                                                        shape = CircleShape
                                                    ) {
                                                        Text(if (rotatingOmni) "Memutar..." else "Putar Rute")
                                                    }
                                                }
                                                Text(
                                                    "0.25(Health) + 0.20(Quota) + 0.20(CostInv) + 0.15(LatencyInv) + 0.10(TaskFit) + 0.10(Stability)",
                                                    style = MaterialTheme.typography.bodySmall,
                                                    fontFamily = FontFamily.Monospace,
                                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                                )
                                                LinearProgressIndicator(
                                                    progress = { (omniStatus?.comboScore ?: 0.94).toFloat().coerceIn(0f, 1f) },
                                                    modifier = Modifier.fillMaxWidth()
                                                )
                                            }
                                        }

                                        Surface(
                                            shape = RoundedCornerShape(24.dp),
                                            color = MaterialTheme.colorScheme.surfaceContainer,
                                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                            modifier = Modifier.fillMaxWidth()
                                        ) {
                                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                                Text("URL Server NawakAi / OmniRoute", style = MaterialTheme.typography.titleSmall)
                                                Text(
                                                    "Masukkan URL HTTPS NawakAi Web Preview untuk menyinkronkan Obrolan, NawakStudio, & NawakLive.",
                                                    style = MaterialTheme.typography.bodySmall,
                                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                                )
                                                OutlinedTextField(
                                                    value = serverUrl,
                                                    onValueChange = {
                                                        serverUrl = it
                                                        store.saveServerUrl(it)
                                                    },
                                                    placeholder = { Text("https://app-url-kamu.run.app") },
                                                    singleLine = true,
                                                    shape = CircleShape,
                                                    modifier = Modifier.fillMaxWidth()
                                                )
                                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                                    Button(
                                                        enabled = !probing,
                                                        onClick = {
                                                            probing = true
                                                            scope.launch {
                                                                val res = NawakApiClient.probeServer(serverUrl)
                                                                if (res.ok) {
                                                                    val st = NawakApiClient.fetchOmniBrainStatus(serverUrl)
                                                                    if (st.ok) omniStatus = st
                                                                }
                                                                probing = false
                                                                probeStatus = res.message
                                                            }
                                                        },
                                                        shape = CircleShape
                                                    ) {
                                                        Text(if (probing) "Mengecek..." else "Cek Koneksi")
                                                    }
                                                }
                                                if (probeStatus != null) {
                                                    Text(probeStatus.orEmpty(), style = MaterialTheme.typography.bodySmall)
                                                }
                                            }
                                        }

                                        val events = omniStatus?.recentEvents.orEmpty()
                                        if (events.isNotEmpty()) {
                                            Surface(
                                                shape = RoundedCornerShape(24.dp),
                                                color = MaterialTheme.colorScheme.surface,
                                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                                modifier = Modifier.fillMaxWidth()
                                            ) {
                                                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                                    Text("Log Permintaan Terakhir", style = MaterialTheme.typography.titleSmall)
                                                    events.take(6).forEach { ev ->
                                                        Row(
                                                            modifier = Modifier.fillMaxWidth(),
                                                            horizontalArrangement = Arrangement.SpaceBetween,
                                                            verticalAlignment = Alignment.CenterVertically
                                                        ) {
                                                            Text(
                                                                "${ev.endpoint} · ${ev.model}",
                                                                style = MaterialTheme.typography.bodySmall,
                                                                fontFamily = FontFamily.Monospace,
                                                                maxLines = 1,
                                                                overflow = TextOverflow.Ellipsis,
                                                                modifier = Modifier.weight(1f).padding(end = 8.dp)
                                                            )
                                                            Text(
                                                                "${if (ev.ok) "OK" else "ERR"} · ${ev.latencyMs}ms",
                                                                style = MaterialTheme.typography.labelSmall,
                                                                fontFamily = FontFamily.Monospace,
                                                                color = MaterialTheme.colorScheme.onSurfaceVariant
                                                            )
                                                        }
                                                    }
                                                }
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
                                                NawakLauncherAvatar(size = 42.dp, palette = palette, expression = expression)
                                                Column {
                                                    Text(t.settingsTitle, style = MaterialTheme.typography.headlineSmall)
                                                    Text(
                                                        "NawakAi v$installedVersion · itsmefsw",
                                                        style = MaterialTheme.typography.bodySmall,
                                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                                    )
                                                }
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

                                        // 13 Palet Launcher Resmi v3 + Material You Dinamis (with Activity-Alias Icon Switcher)
                                        Surface(
                                            shape = RoundedCornerShape(28.dp),
                                            color = MaterialTheme.colorScheme.surfaceContainer,
                                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                            modifier = Modifier.fillMaxWidth()
                                        ) {
                                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                                                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                                    Text("Tema & Ikon Launcher v3", style = MaterialTheme.typography.titleSmall)
                                                    Text(
                                                        "13 Palet 600 DPI + Material You · Aktif: ${palette.label}",
                                                        style = MaterialTheme.typography.bodySmall,
                                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                                    )
                                                }
                                                NawakLauncherPalette.entries.chunked(4).forEach { rowItems ->
                                                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                                        rowItems.forEach { p ->
                                                            val selected = palette == p
                                                            Surface(
                                                                onClick = {
                                                                    onPaletteChange(p)
                                                                    scope.launch {
                                                                        snackbarHostState.showSnackbar("Tema & ikon launcher diubah ke ${p.label}")
                                                                    }
                                                                },
                                                                shape = RoundedCornerShape(18.dp),
                                                                color = if (selected) MaterialTheme.colorScheme.surface else Color.Transparent,
                                                                border = if (selected) BorderStroke(1.5.dp, MaterialTheme.colorScheme.primary) else null,
                                                                modifier = Modifier.weight(1f)
                                                            ) {
                                                                Column(
                                                                    horizontalAlignment = Alignment.CenterHorizontally,
                                                                    modifier = Modifier.padding(vertical = 8.dp, horizontal = 3.dp)
                                                                ) {
                                                                    Box(
                                                                        modifier = Modifier
                                                                            .size(42.dp)
                                                                            .clip(CircleShape)
                                                                            .background(
                                                                                Brush.linearGradient(
                                                                                    listOf(p.swatch, p.swatchAccent)
                                                                                )
                                                                            )
                                                                            .then(
                                                                                if (selected) Modifier.border(2.dp, MaterialTheme.colorScheme.primary, CircleShape) else Modifier
                                                                            ),
                                                                        contentAlignment = Alignment.Center
                                                                    ) {
                                                                        NawakLauncherAvatar(size = 30.dp, palette = p)
                                                                    }
                                                                    Spacer(Modifier.height(5.dp))
                                                                    Text(
                                                                        p.shortLabel,
                                                                        style = MaterialTheme.typography.labelSmall,
                                                                        fontSize = 10.5.sp,
                                                                        fontWeight = FontWeight.SemiBold,
                                                                        textAlign = TextAlign.Center,
                                                                        maxLines = 1,
                                                                        overflow = TextOverflow.Ellipsis
                                                                    )
                                                                }
                                                            }
                                                        }
                                                        repeat(4 - rowItems.size) {
                                                            Spacer(Modifier.weight(1f))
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

                                        // 12 Ekspresi NawakAi v3
                                        Surface(
                                            shape = RoundedCornerShape(28.dp),
                                            color = MaterialTheme.colorScheme.surfaceContainer,
                                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                            modifier = Modifier.fillMaxWidth()
                                        ) {
                                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                                    Text("Ekspresi NawakAi (12 Ekspresi)", style = MaterialTheme.typography.titleSmall)
                                                    Text(
                                                        "Otomatis mengikuti palet aktif · Aktif: ${expression.label}",
                                                        style = MaterialTheme.typography.bodySmall,
                                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                                    )
                                                }
                                                NawakExpression.selectables.chunked(4).forEach { rowExprs ->
                                                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                                        rowExprs.forEach { expr ->
                                                            val selected = expression == expr
                                                            Surface(
                                                                onClick = { onExpressionChange(expr) },
                                                                shape = RoundedCornerShape(16.dp),
                                                                color = if (selected) MaterialTheme.colorScheme.surface else MaterialTheme.colorScheme.surface.copy(alpha = 0.55f),
                                                                border = BorderStroke(
                                                                    1.dp,
                                                                    if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant
                                                                ),
                                                                modifier = Modifier.weight(1f)
                                                            ) {
                                                                Column(
                                                                    horizontalAlignment = Alignment.CenterHorizontally,
                                                                    modifier = Modifier.padding(vertical = 8.dp, horizontal = 4.dp)
                                                                ) {
                                                                    NawakLauncherAvatar(size = 40.dp, palette = palette, expression = expr)
                                                                    Spacer(Modifier.height(4.dp))
                                                                    Text(
                                                                        expr.label,
                                                                        style = MaterialTheme.typography.labelSmall,
                                                                        fontSize = 10.5.sp,
                                                                        fontWeight = FontWeight.SemiBold,
                                                                        maxLines = 1,
                                                                        overflow = TextOverflow.Ellipsis
                                                                    )
                                                                }
                                                            }
                                                        }
                                                    }
                                                }
                                            }
                                        }

                                        // Tema Voice Orb 3D
                                        Surface(
                                            shape = RoundedCornerShape(24.dp),
                                            color = MaterialTheme.colorScheme.surfaceContainer,
                                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                            modifier = Modifier.fillMaxWidth()
                                        ) {
                                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                                Text("Tema Voice Orb 3D (NawakLive)", style = MaterialTheme.typography.titleSmall)
                                                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                                    VoiceOrbThemePreset.entries.forEach { preset ->
                                                        FilterChip(
                                                            selected = voiceOrbTheme == preset,
                                                            onClick = { onVoiceOrbThemeChange(preset) },
                                                            label = { Text(preset.label) }
                                                        )
                                                    }
                                                }
                                            }
                                        }

                                        // Kepribadian NawakAi (dengan deskripsi lengkap sesuai Web Preview)
                                        Surface(
                                            shape = RoundedCornerShape(24.dp),
                                            color = MaterialTheme.colorScheme.surfaceContainer,
                                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                            modifier = Modifier.fillMaxWidth()
                                        ) {
                                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                                Text("Kepribadian NawakAi", style = MaterialTheme.typography.titleSmall)
                                                PersonalityMode.entries.forEach { p ->
                                                    val active = personality == p
                                                    Surface(
                                                        onClick = {
                                                            personality = p
                                                            store.savePersonality(p)
                                                        },
                                                        shape = RoundedCornerShape(16.dp),
                                                        color = if (active) MaterialTheme.colorScheme.surface else MaterialTheme.colorScheme.surface.copy(alpha = 0.55f),
                                                        border = BorderStroke(
                                                            1.dp,
                                                            if (active) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant
                                                        ),
                                                        modifier = Modifier.fillMaxWidth()
                                                    ) {
                                                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                                                            Text(
                                                                p.label,
                                                                style = MaterialTheme.typography.labelLarge,
                                                                fontWeight = FontWeight.Bold,
                                                                color = MaterialTheme.colorScheme.primary
                                                            )
                                                            Text(
                                                                p.desc,
                                                                style = MaterialTheme.typography.bodySmall,
                                                                color = MaterialTheme.colorScheme.onSurfaceVariant
                                                            )
                                                        }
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
                                                            "Versi terpasang: v$installedVersion • ${apkCheckResult.message}",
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
                                StudioPanelContent(showHeader = false)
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
                Box(
                    modifier = Modifier
                        .width(1.dp)
                        .fillMaxHeight()
                        .background(MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.8f))
                )
                Box(modifier = Modifier.weight(1f).fillMaxHeight()) {
                    MainWorkspaceScaffold()
                }
            }
        } else {
            ModalNavigationDrawer(
                drawerState = drawerState,
                drawerContent = {
                    ModalDrawerSheet(
                        modifier = Modifier.width(304.dp),
                        drawerShape = RectangleShape,
                        drawerContainerColor = MaterialTheme.colorScheme.surfaceContainerLow,
                        drawerTonalElevation = 0.dp,
                        windowInsets = WindowInsets(0, 0, 0, 0)
                    ) {
                        Row(modifier = Modifier.fillMaxSize()) {
                            Box(modifier = Modifier.weight(1f).fillMaxHeight()) {
                                DrawerBody(showCloseButton = true)
                            }
                            Box(
                                modifier = Modifier
                                    .width(1.dp)
                                    .fillMaxHeight()
                                    .background(MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.8f))
                            )
                        }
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
                        val onbExpr = when (personality) {
                            PersonalityMode.HUMBLE -> NawakExpression.HOPEFUL
                            PersonalityMode.CERIA -> NawakExpression.JOYFUL
                            PersonalityMode.STUDIO -> NawakExpression.CURIOUS
                        }
                        NawakLauncherAvatar(size = 104.dp, palette = palette, expression = onbExpr)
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
                        Text("Jelajahi OmniBrain")
                    }
                }
            }
        }

        // Sound-Reactive Animated Voice Launcher Overlay (Image 5)
        if (showVoiceLive) {
            var voiceMuted by remember { mutableStateOf(false) }
            var voiceInput by remember { mutableStateOf("") }
            var voiceReply by remember { mutableStateOf("") }
            var voiceBusy by remember { mutableStateOf(false) }
            var micAmplitude by remember { mutableFloatStateOf(0f) }
            var micBands by remember { mutableStateOf(VoiceAudioBands()) }
            var hasMicPermission by remember {
                mutableStateOf(
                    ContextCompat.checkSelfPermission(
                        context,
                        Manifest.permission.RECORD_AUDIO
                    ) == PackageManager.PERMISSION_GRANTED
                )
            }
            val voiceInputFocusRequester = remember { FocusRequester() }
            val micPermLauncher = rememberLauncherForActivityResult(
                ActivityResultContracts.RequestPermission()
            ) { granted ->
                hasMicPermission = granted
            }

            LaunchedEffect(showVoiceLive) {
                if (!hasMicPermission) {
                    micPermLauncher.launch(Manifest.permission.RECORD_AUDIO)
                }
            }

            LaunchedEffect(showVoiceLive, voiceMuted, hasMicPermission) {
                collectMicAudioBands(
                    context = context,
                    active = showVoiceLive && !voiceMuted && hasMicPermission
                ) { bands ->
                    micBands = bands
                    micAmplitude = bands.volume
                }
            }

            val sendVoiceTurn = {
                val q = voiceInput.trim()
                if (q.isNotEmpty() && !voiceBusy) {
                    voiceBusy = true
                    scope.launch {
                        val res = NawakApiClient.sendLiveTurn(
                            baseUrlRaw = serverUrl,
                            transcript = q,
                            personality = personality,
                            language = language,
                            workspaceBrief = activeWorkspace.brief
                        )
                        voiceBusy = false
                        voiceReply = if (res.ok && res.reply.isNotBlank()) {
                            res.reply
                        } else {
                            res.error ?: "Gagal memproses NawakLive."
                        }
                    }
                }
            }

            val livePillBg = palette.bento1Dark
            val livePillFg = palette.bento1FgDark

            Surface(
                color = Color(0xFF070510).copy(alpha = 0.98f),
                modifier = Modifier
                    .fillMaxSize()
                    .border(
                        width = 4.dp,
                        brush = Brush.linearGradient(
                            listOf(palette.orb1, palette.orb2, palette.orb3)
                        ),
                        shape = RectangleShape
                    )
            ) {
                Box(modifier = Modifier.fillMaxSize()) {
                    // Subtle contour wave curve on top-right
                    Canvas(modifier = Modifier.fillMaxSize()) {
                        val contourStroke = Stroke(width = 1.dp.toPx())
                        for (i in 0..5) {
                            val sx = size.width * (0.48f + i * 0.04f)
                            val ey = size.height * (0.12f + i * 0.025f)
                            val p = Path().apply {
                                moveTo(sx, -12f)
                                cubicTo(
                                    sx + size.width * 0.10f,
                                    size.height * 0.07f,
                                    sx + size.width * 0.16f,
                                    size.height * 0.15f,
                                    size.width + 12f,
                                    ey
                                )
                            }
                            drawPath(
                                path = p,
                                color = palette.orb1.copy(alpha = 0.22f),
                                style = contourStroke
                            )
                        }
                    }

                    Column(
                        modifier = Modifier
                            .fillMaxSize()
                            .statusBarsPadding()
                            .navigationBarsPadding()
                            .imePadding()
                            .padding(horizontal = 22.dp, vertical = 20.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Surface(
                                shape = CircleShape,
                                color = livePillBg
                            ) {
                                Text(
                                    "NawakLive",
                                    style = MaterialTheme.typography.labelMedium,
                                    fontWeight = FontWeight.Bold,
                                    color = livePillFg,
                                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 6.dp)
                                )
                            }
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(8.dp)
                                        .clip(CircleShape)
                                        .background(
                                            when {
                                                voiceMuted -> Color(0xFF71717A)
                                                voiceBusy -> palette.orb3
                                                else -> Color(0xFF34D399)
                                            }
                                        )
                                )
                                Text(
                                    when {
                                        voiceBusy -> "Berpikir..."
                                        voiceMuted -> "Siaga · Mikrofon dibisukan"
                                        else -> "Online · Mendengarkan"
                                    },
                                    style = MaterialTheme.typography.labelSmall,
                                    color = Color.White.copy(alpha = 0.78f)
                                )
                            }
                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(6.dp, Alignment.CenterHorizontally),
                                verticalArrangement = Arrangement.spacedBy(4.dp)
                            ) {
                                VoiceOrbThemePreset.entries.forEach { preset ->
                                    val selected = voiceOrbTheme == preset
                                    Surface(
                                        onClick = { onVoiceOrbThemeChange(preset) },
                                        shape = CircleShape,
                                        color = if (selected) Color.White.copy(alpha = 0.20f) else Color.White.copy(alpha = 0.06f),
                                        border = BorderStroke(
                                            1.dp,
                                            if (selected) Color.White.copy(alpha = 0.42f) else Color.Transparent
                                        )
                                    ) {
                                        Text(
                                            preset.label,
                                            style = MaterialTheme.typography.labelSmall,
                                            fontSize = 10.5.sp,
                                            color = if (selected) Color.White else Color.White.copy(alpha = 0.65f),
                                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                        )
                                    }
                                }
                            }
                        }

                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(14.dp),
                            modifier = Modifier.widthIn(max = 480.dp)
                        ) {
                            val orbMode = when {
                                voiceBusy -> VoiceOrbMode.THINKING
                                voiceMuted -> VoiceOrbMode.IDLE
                                else -> VoiceOrbMode.LISTENING
                            }
                            NawakVoiceOrb(
                                amplitude = micAmplitude,
                                bands = micBands,
                                mode = orbMode,
                                orbTheme = voiceOrbTheme,
                                speaking = voiceBusy,
                                muted = voiceMuted,
                                palette = palette,
                                size = 256.dp
                            )
                            Text(
                                if (voiceInput.isBlank()) t.listeningLabel else voiceInput,
                                style = MaterialTheme.typography.titleLarge,
                                fontSize = 20.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = Color.White.copy(alpha = 0.94f),
                                textAlign = TextAlign.Center
                            )
                            if (voiceReply.isNotBlank()) {
                                Surface(
                                    shape = RoundedCornerShape(24.dp),
                                    color = Color.White.copy(alpha = 0.08f),
                                    border = BorderStroke(1.dp, Color.White.copy(alpha = 0.14f)),
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Text(
                                        voiceReply,
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = Color.White.copy(alpha = 0.92f),
                                        modifier = Modifier.padding(16.dp),
                                        textAlign = TextAlign.Center
                                    )
                                }
                            }
                        }

                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(16.dp),
                            modifier = Modifier.widthIn(max = 460.dp).fillMaxWidth()
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Surface(
                                    shape = CircleShape,
                                    color = Color.White.copy(alpha = 0.08f),
                                    border = BorderStroke(1.dp, Color.White.copy(alpha = 0.16f)),
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(46.dp)
                                ) {
                                    Box(
                                        contentAlignment = Alignment.CenterStart,
                                        modifier = Modifier.padding(horizontal = 16.dp)
                                    ) {
                                        if (voiceInput.isEmpty()) {
                                            Text(
                                                "Ucapkan / ketik perintah suara...",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = Color.White.copy(alpha = 0.48f),
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                        }
                                        BasicTextField(
                                            value = voiceInput,
                                            onValueChange = { voiceInput = it },
                                            singleLine = true,
                                            textStyle = MaterialTheme.typography.bodyMedium.copy(color = Color.White),
                                            cursorBrush = SolidColor(palette.orb1),
                                            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),
                                            keyboardActions = KeyboardActions(onSend = { sendVoiceTurn() }),
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .focusRequester(voiceInputFocusRequester)
                                        )
                                    }
                                }
                                Surface(
                                    onClick = { sendVoiceTurn() },
                                    enabled = !voiceBusy && voiceInput.isNotBlank(),
                                    shape = CircleShape,
                                    color = if (!voiceBusy && voiceInput.isNotBlank()) livePillBg else livePillBg.copy(alpha = 0.45f),
                                    modifier = Modifier.size(44.dp)
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Icon(
                                            Icons.Outlined.ArrowUpward,
                                            contentDescription = "Kirim Voice",
                                            tint = livePillFg,
                                            modifier = Modifier.size(18.dp)
                                        )
                                    }
                                }
                                if (voiceInput.isNotBlank()) {
                                    OutlinedButton(
                                        onClick = {
                                            val q = voiceInput.trim()
                                            voiceInput = ""
                                            showVoiceLive = false
                                            sendChatPrompt(q)
                                        },
                                        shape = CircleShape,
                                        border = BorderStroke(1.dp, Color.White.copy(alpha = 0.2f)),
                                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 0.dp),
                                        modifier = Modifier.height(44.dp)
                                    ) {
                                        Text("Ke Obrolan", style = MaterialTheme.typography.labelMedium, color = Color.White)
                                    }
                                }
                            }

                            Row(
                                horizontalArrangement = Arrangement.spacedBy(24.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Surface(
                                    onClick = { voiceInputFocusRequester.requestFocus() },
                                    shape = CircleShape,
                                    color = Color.White.copy(alpha = 0.08f),
                                    border = BorderStroke(1.dp, Color.White.copy(alpha = 0.14f)),
                                    modifier = Modifier.size(48.dp)
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Icon(
                                            Icons.Outlined.Keyboard,
                                            contentDescription = "Ketik perintah",
                                            tint = Color.White.copy(alpha = 0.86f)
                                        )
                                    }
                                }

                                Box(contentAlignment = Alignment.Center) {
                                    Box(
                                        modifier = Modifier
                                            .size(84.dp)
                                            .scale(1f + micAmplitude * 0.25f)
                                            .border(1.dp, palette.orb1.copy(alpha = 0.35f), CircleShape)
                                    )
                                    Surface(
                                        onClick = {
                                            if (voiceMuted && !hasMicPermission) {
                                                micPermLauncher.launch(Manifest.permission.RECORD_AUDIO)
                                            }
                                            voiceMuted = !voiceMuted
                                        },
                                        shape = CircleShape,
                                        color = if (voiceMuted) Color.White.copy(alpha = 0.14f) else livePillBg,
                                        modifier = Modifier.size(64.dp)
                                    ) {
                                        Box(contentAlignment = Alignment.Center) {
                                            Icon(
                                                if (voiceMuted) Icons.Outlined.MicOff else Icons.Outlined.Mic,
                                                contentDescription = "Mute",
                                                tint = if (voiceMuted) Color.White else livePillFg,
                                                modifier = Modifier.size(26.dp)
                                            )
                                        }
                                    }
                                }

                                Surface(
                                    onClick = { showVoiceLive = false },
                                    shape = CircleShape,
                                    color = Color.White.copy(alpha = 0.08f),
                                    border = BorderStroke(1.dp, Color.White.copy(alpha = 0.14f)),
                                    modifier = Modifier.size(48.dp)
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Icon(
                                            Icons.Outlined.Close,
                                            contentDescription = "Tutup Voice Live",
                                            tint = Color.White.copy(alpha = 0.86f)
                                        )
                                    }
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
