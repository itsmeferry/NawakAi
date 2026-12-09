package com.nawakai.fsw

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.OpenableColumns
import android.speech.tts.TextToSpeech
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.Crossfade
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.Scaffold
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
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.unit.dp
import androidx.core.content.FileProvider
import com.nawakai.fsw.components.BottomDockBar
import com.nawakai.fsw.components.DockCustomizerSheet
import com.nawakai.fsw.screens.ApkUpdateDialog
import com.nawakai.fsw.screens.AttachmentPickerDialog
import com.nawakai.fsw.screens.ChatScreen
import com.nawakai.fsw.screens.HistoryExplorerScreen
import com.nawakai.fsw.screens.HomeHubScreen
import com.nawakai.fsw.screens.NawakDrawerContent
import com.nawakai.fsw.screens.OnboardingScreen
import com.nawakai.fsw.screens.ProfileScreen
import com.nawakai.fsw.screens.SettingsScreen
import com.nawakai.fsw.screens.StudioScreen
import com.nawakai.fsw.screens.VoiceLiveScreen
import com.nawakai.fsw.screens.WorkspaceSkillsScreen
import com.nawakai.fsw.screens.WorkspaceSkillsTab
import com.nawakai.fsw.state.BottomSwitchMode
import com.nawakai.fsw.state.ConversationItem
import com.nawakai.fsw.state.DisplayDensity
import com.nawakai.fsw.state.DockDestination
import com.nawakai.fsw.state.FlowGenerateKind
import com.nawakai.fsw.state.HistoryFilter
import com.nawakai.fsw.state.LanguageCode
import com.nawakai.fsw.state.MemoryEntryItem
import com.nawakai.fsw.state.MessageFeedback
import com.nawakai.fsw.state.MessageRole
import com.nawakai.fsw.state.NawakCoreMode
import com.nawakai.fsw.state.NawakDestination
import com.nawakai.fsw.state.NawakLocalStore
import com.nawakai.fsw.state.NawakPreviewDefaults
import com.nawakai.fsw.state.NawakWindowSizeClass
import com.nawakai.fsw.state.PreviewMessage
import com.nawakai.fsw.state.StudioBuildResultData
import com.nawakai.fsw.state.classifyWindowWidthDp
import com.nawakai.fsw.state.stringsFor
import com.nawakai.fsw.theme.NawakLauncherPalette
import com.nawakai.fsw.theme.NawakTheme
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch
import java.io.File
import java.util.Base64
import java.util.Locale

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            NawakAiRootApp()
        }
    }
}

private fun resolveDisplayName(context: Context, uri: Uri): String {
    return runCatching {
        context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
            val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
            if (idx >= 0 && cursor.moveToFirst()) {
                cursor.getString(idx)
            } else null
        }
    }.getOrNull()?.takeIf { it.isNotBlank() } ?: uri.lastPathSegment ?: "Lampiran_NawakAi"
}

@Composable
fun NawakAiRootApp() {
    val context = LocalContext.current
    val haptic = LocalHapticFeedback.current
    val scope = rememberCoroutineScope()
    val store = remember(context) { NawakLocalStore(context) }

    var showOnboarding by remember { mutableStateOf(!store.loadOnboardingDone()) }
    var serverUrl by remember { mutableStateOf(store.loadServerUrl()) }
    var lanAccessEnabled by remember { mutableStateOf(store.loadLanAccessEnabled()) }
    var lanServerUrl by remember { mutableStateOf(store.loadLanServerUrl()) }
    var appBubbles by remember { mutableStateOf(store.loadAppBubbles()) }
    var liveUpdates by remember { mutableStateOf(store.loadLiveUpdates()) }
    var handoffApi by remember { mutableStateOf(store.loadHandoffApi()) }

    var nickname by remember { mutableStateOf(store.loadNickname()) }
    var profileHandle by remember { mutableStateOf(store.loadProfileHandle()) }
    var googleConnected by remember { mutableStateOf(store.loadGoogleConnected()) }
    var crossDeviceHandoff by remember { mutableStateOf(store.loadCrossDeviceHandoff()) }
    var hapticFeedback by remember { mutableStateOf(store.loadHapticFeedback()) }
    var homeSuggestions by remember { mutableStateOf(store.loadHomeSuggestions()) }
    var visualAnswerMode by remember { mutableStateOf(store.loadVisualAnswerMode()) }
    var autoInstallApk by remember { mutableStateOf(store.loadAutoInstallApk()) }

    var language by remember { mutableStateOf(store.loadLanguage()) }
    var personality by remember { mutableStateOf(store.loadPersonality()) }
    var themeMode by remember { mutableStateOf(store.loadThemeMode()) }
    var palette by remember { mutableStateOf(store.loadPalette()) }
    var surfaceStyle by remember { mutableStateOf(store.loadSurfaceStyle()) }
    var displayDensity by remember { mutableStateOf(store.loadDisplayDensity()) }
    var expression by remember { mutableStateOf(store.loadExpression()) }
    var agentPersona by remember { mutableStateOf(store.loadAgentPersona()) }
    var studioMode by remember { mutableStateOf(store.loadStudioMode()) }
    var voiceOrbTheme by remember { mutableStateOf(store.loadVoiceOrbTheme()) }

    var dockItems by remember { mutableStateOf(store.loadDockItems()) }
    var dockStyle by remember { mutableStateOf(store.loadDockStyle()) }
    var dockLabelMode by remember { mutableStateOf(store.loadDockLabelMode()) }

    var destination by rememberSaveable { mutableStateOf(NawakDestination.OBROLAN) }
    var workspaceInitialTab by rememberSaveable { mutableStateOf(WorkspaceSkillsTab.SKILLS) }
    var showVoiceLive by rememberSaveable { mutableStateOf(false) }
    var showDockCustomizer by rememberSaveable { mutableStateOf(false) }
    var showAttachmentDialog by rememberSaveable { mutableStateOf(false) }
    var showApkDialog by rememberSaveable { mutableStateOf(false) }

    var conversations by remember { mutableStateOf(store.loadConversations()) }
    var activeConvId by rememberSaveable { mutableStateOf("") }
    var historyQuery by rememberSaveable { mutableStateOf("") }
    var historyFilter by rememberSaveable { mutableStateOf(HistoryFilter.SEMUA) }

    var workspaces by remember { mutableStateOf(store.loadWorkspaces()) }
    var activeWorkspaceId by remember { mutableStateOf(store.loadActiveWorkspaceId()) }
    var connectors by remember { mutableStateOf(store.loadConnectors()) }
    var memories by remember { mutableStateOf(store.loadMemories()) }
    var skills by remember { mutableStateOf(store.loadActiveSkills(NawakPreviewDefaults.defaultSkills)) }
    var pickedFiles by remember { mutableStateOf<List<String>>(emptyList()) }

    var chatDraft by rememberSaveable { mutableStateOf("") }
    var activeAttachment by rememberSaveable { mutableStateOf<String?>(null) }
    var isStreaming by remember { mutableStateOf(false) }
    var streamJob by remember { mutableStateOf<Job?>(null) }

    var studioPrompt by rememberSaveable { mutableStateOf("") }
    var studioSystemInstruction by rememberSaveable {
        mutableStateOf("Selaraskan output dengan Desain Sistem NawakAi Material 3 Expressive & WCAG AA.")
    }
    var studioJsonSchema by rememberSaveable { mutableStateOf(false) }
    var studioGrounding by rememberSaveable { mutableStateOf(true) }
    var studioRunning by remember { mutableStateOf(false) }
    var studioError by remember { mutableStateOf<String?>(null) }
    var studioBuildResult by remember { mutableStateOf<StudioBuildResultData?>(null) }
    var studioAttachment by rememberSaveable { mutableStateOf<String?>(null) }

    val installedVersion = remember(context) { NawakApkUpdater.getInstalledVersionName(context) }
    var checkingApkUpdate by remember { mutableStateOf(false) }
    var apkCheckResult by remember {
        mutableStateOf(NawakApkCheckResult(NawakApkCheckStatus.IDLE))
    }
    var apkDownloadProgress by remember { mutableStateOf(NawakApkDownloadProgress()) }

    val drawerState = rememberDrawerState(DrawerValue.Closed)
    val strings = remember(language) { stringsFor(language) }

    val activeWorkspace = remember(workspaces, activeWorkspaceId) {
        workspaces.firstOrNull { it.id == activeWorkspaceId } ?: workspaces.firstOrNull()
    }
    val activeConversation = remember(conversations, activeConvId) {
        conversations.firstOrNull { it.id == activeConvId }
    }

    // Android Text-to-Speech engine for Chat & VoiceLive read-aloud
    val ttsRef = remember { arrayOfNulls<TextToSpeech>(1) }
    DisposableEffect(context) {
        var engine: TextToSpeech? = null
        engine = TextToSpeech(context) { status ->
            if (status == TextToSpeech.SUCCESS) {
                engine?.language = when (language) {
                    LanguageCode.EN -> Locale.US
                    else -> Locale("id", "ID")
                }
            }
        }
        ttsRef[0] = engine
        onDispose {
            engine.stop()
            engine.shutdown()
            ttsRef[0] = null
        }
    }

    LaunchedEffect(language) {
        ttsRef[0]?.language = when (language) {
            LanguageCode.EN -> Locale.US
            else -> Locale("id", "ID")
        }
    }

    fun triggerHaptic() {
        if (hapticFeedback) {
            haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
        }
    }

    fun speakText(text: String) {
        val clean = text.trim()
        if (clean.isEmpty()) return
        ttsRef[0]?.speak(clean, TextToSpeech.QUEUE_FLUSH, null, "nawak-tts-${System.currentTimeMillis()}")
    }

    fun stopSpeech() {
        ttsRef[0]?.stop()
    }

    fun copyToClipboard(text: String) {
        val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
        cm?.setPrimaryClip(ClipData.newPlainText("NawakAi", text))
        triggerHaptic()
        Toast.makeText(context, "Disalin ke clipboard", Toast.LENGTH_SHORT).show()
    }

    fun persistConvs(next: List<ConversationItem>) {
        conversations = next
        store.saveConversations(next)
    }

    fun applyPaletteChange(nextPalette: NawakLauncherPalette) {
        palette = nextPalette
        store.savePalette(nextPalette)
        NawakAiIconSwitcher.applyTheme(context, nextPalette)
        triggerHaptic()
    }

    fun checkApkUpdates(openModalIfAvailable: Boolean = false) {
        if (checkingApkUpdate) return
        checkingApkUpdate = true
        scope.launch {
            val res = NawakApkUpdater.checkLatestRelease(installedVersion)
            apkCheckResult = res
            checkingApkUpdate = false
            if (openModalIfAvailable && res.status == NawakApkCheckStatus.UPDATE_AVAILABLE) {
                showApkDialog = true
            }
        }
    }

    fun downloadAndInstallApk(release: NawakApkReleaseInfo) {
        if (apkDownloadProgress.active) return
        scope.launch {
            apkDownloadProgress = NawakApkDownloadProgress(active = true, percent = 1, downloadedBytes = 0L, totalBytes = release.apkSizeBytes)
            val result = NawakApkUpdater.downloadApkToCache(context, release) { progress ->
                apkDownloadProgress = progress
            }
            apkDownloadProgress = NawakApkDownloadProgress(active = false)
            result.onSuccess { file ->
                if (autoInstallApk) {
                    val outcome = NawakApkUpdater.installApkFile(context, file)
                    if (outcome == NawakApkInstallOutcome.NEEDS_PERMISSION) {
                        Toast.makeText(context, "Izinkan pemasangan APK dari sumber NawakAi", Toast.LENGTH_LONG).show()
                    } else if (outcome == NawakApkInstallOutcome.ERROR) {
                        Toast.makeText(context, "Gagal membuka installer APK", Toast.LENGTH_SHORT).show()
                    }
                } else {
                    Toast.makeText(context, "APK tersimpan di cache: ${file.name}", Toast.LENGTH_LONG).show()
                }
            }.onFailure { err ->
                Toast.makeText(context, "Unduhan gagal: ${err.message}", Toast.LENGTH_LONG).show()
            }
        }
    }

    fun exportBackupJson() {
        val json = store.exportBackupJsonString()
        runCatching {
            val dir = File(context.cacheDir, "updates").apply { if (!exists()) mkdirs() }
            val outFile = File(dir, "nawakai-backup-v$installedVersion.json")
            outFile.writeText(json, Charsets.UTF_8)
            val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", outFile)
            val shareIntent = Intent(Intent.ACTION_SEND).apply {
                type = "application/json"
                putExtra(Intent.EXTRA_STREAM, uri)
                putExtra(Intent.EXTRA_SUBJECT, "NawakAi Backup v$installedVersion")
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            context.startActivity(Intent.createChooser(shareIntent, "Ekspor Backup NawakAi"))
        }.onFailure {
            NawakSystemIntegration.shareHandoffSummary(context, "NawakAi Backup JSON", json)
        }
    }

    val scopedPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenMultipleDocuments()
    ) { uris ->
        if (uris.isNotEmpty()) {
            val names = uris.map { resolveDisplayName(context, it) }
            pickedFiles = (names + pickedFiles).distinct().take(12)
            val joined = names.joinToString(", ")
            if (destination == NawakDestination.STUDIO) {
                studioAttachment = joined
            } else {
                activeAttachment = joined
            }
            triggerHaptic()
            Toast.makeText(context, "${names.size} file dipilih via Scoped Picker", Toast.LENGTH_SHORT).show()
        }
    }

    LaunchedEffect(Unit) {
        val configuredKeys = listOf(BuildConfig.GEMINI_KEYS, store.loadGeminiKeys())
            .flatMap { raw -> raw.split(',', ';', '\n', ' ') }
            .map { it.trim() }
            .filter { it.isNotBlank() }
            .distinct()
        OmniBrainCore.configureKeys(configuredKeys)
        if (!showOnboarding) {
            checkApkUpdates(openModalIfAvailable = false)
        }
    }

    fun runStudioBuild(overridePrompt: String? = null) {
        val targetPrompt = (overridePrompt ?: studioPrompt).trim()
        if (targetPrompt.isEmpty() || studioRunning) return
        val composedPrompt = buildString {
            append("[Mode: ").append(studioMode.title).append("] ")
            if (!studioAttachment.isNullOrBlank()) {
                append("[Lampiran: ").append(studioAttachment).append("] ")
            }
            append(targetPrompt)
        }
        studioRunning = true
        studioError = null
        if (liveUpdates) {
            NawakSystemIntegration.postStudioProgressNotification(context, "NawakStudio · ${studioMode.label}", 1, 3, false)
        }
        scope.launch {
            val res = NawakApiClient.buildStudioProject(
                baseUrlRaw = serverUrl,
                lanEnabled = lanAccessEnabled,
                lanUrlRaw = lanServerUrl,
                prompt = composedPrompt,
                systemInstruction = studioSystemInstruction,
                mode = studioMode,
                language = language,
                previousSummary = studioBuildResult?.summary.orEmpty()
            )
            studioRunning = false
            if (res.ok && res.result != null) {
                studioBuildResult = res.result
                if (liveUpdates) {
                    NawakSystemIntegration.postStudioProgressNotification(context, res.result.appTitle, 3, 3, true)
                }
            } else {
                studioError = res.error ?: "Gagal membangun proyek NawakStudio."
                if (liveUpdates) {
                    NawakSystemIntegration.postStudioProgressNotification(context, "NawakStudio", 3, 3, true)
                }
            }
        }
    }

    fun sendChatPrompt(rawPrompt: String? = null, flowKind: FlowGenerateKind? = null) {
        val clean = (rawPrompt ?: chatDraft).trim()
        if (clean.isEmpty() || isStreaming) return

        val currentActive = activeConversation
        val targetId: String
        val priorHistory: List<PreviewMessage>

        val userMsg = PreviewMessage(
            id = "u-${System.currentTimeMillis()}",
            role = MessageRole.USER,
            text = clean,
            timestamp = "Baru saja",
            attachmentLabel = activeAttachment ?: flowKind?.badgeLabel
        )
        val replyId = "a-${System.currentTimeMillis() + 1}"
        val placeholder = PreviewMessage(
            id = replyId,
            role = MessageRole.ASSISTANT,
            text = "",
            timestamp = "Menyusun...",
            modelLabel = agentPersona.nameLabel,
            agentLabel = if (flowKind != null) "Google Flow" else "NawakNgobrol",
            liveStatus = if (flowKind == FlowGenerateKind.VIDEO) "Merender video Flow..."
            else if (flowKind == FlowGenerateKind.IMAGE) "Melukis gambar..."
            else if (flowKind == FlowGenerateKind.PDF) "Menyusun PDF..."
            else "Menyusun...",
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
        if (rawPrompt == null) chatDraft = ""
        activeAttachment = null
        destination = NawakDestination.OBROLAN
        scope.launch { drawerState.close() }
        isStreaming = true
        triggerHaptic()

        streamJob = scope.launch {
            try {
                if (flowKind != null) {
                    if (liveUpdates) {
                        NawakSystemIntegration.postStudioProgressNotification(context, flowKind.badgeLabel, 1, 2, false)
                    }
                    val res = NawakApiClient.generateFlowMedia(
                        baseUrlRaw = serverUrl,
                        lanEnabled = lanAccessEnabled,
                        lanUrlRaw = lanServerUrl,
                        prompt = clean,
                        kind = flowKind,
                        language = language,
                        personality = personality
                    )
                    val finalList = conversations.map { c ->
                        if (c.id != targetId) c else c.copy(
                            messages = c.messages.map { m ->
                                if (m.id != replyId) m else m.copy(
                                    text = if (res.ok) res.summary.ifBlank { "Berhasil dibuat!" }
                                    else (res.error ?: "Gagal memproses permintaan Google Flow."),
                                    timestamp = "Baru saja",
                                    agentLabel = "Google Flow",
                                    liveStatus = when {
                                        !res.ok -> "Gagal"
                                        res.media != null -> "Siap diunduh"
                                        else -> "Info Google Flow"
                                    },
                                    media = res.media,
                                    groundingSources = res.groundingSources,
                                    isStreaming = false,
                                    hasError = !res.ok
                                )
                            }
                        )
                    }
                    persistConvs(finalList)
                    if (liveUpdates) {
                        NawakSystemIntegration.postStudioProgressNotification(context, flowKind.badgeLabel, 2, 2, true)
                    }
                } else {
                    val brief = activeWorkspace?.let { "${it.name}: ${it.brief}" }.orEmpty()
                    val activeSkillNames = skills.filter { it.active }.map { "${it.name}: ${it.instruction}" }
                    val result = NawakApiClient.streamChat(
                        baseUrlRaw = serverUrl,
                        lanEnabled = lanAccessEnabled,
                        lanUrlRaw = lanServerUrl,
                        prompt = clean,
                        history = priorHistory,
                        personality = personality,
                        language = language,
                        workspaceBrief = brief,
                        activeSkills = activeSkillNames,
                        attachmentLabel = attachmentUsed,
                        onDelta = { partial ->
                            conversations = conversations.map { c ->
                                if (c.id != targetId) c else c.copy(
                                    messages = c.messages.map { m ->
                                        if (m.id != replyId) m else m.copy(text = partial, isStreaming = true)
                                    }
                                )
                            }
                        }
                    )
                    val finalText = result.text.ifBlank {
                        result.error ?: "Belum bisa terhubung ke server NawakAi."
                    }
                    val finalList = conversations.map { c ->
                        if (c.id != targetId) c else c.copy(
                            messages = c.messages.map { m ->
                                if (m.id != replyId) m else m.copy(
                                    text = finalText,
                                    timestamp = "Baru saja",
                                    agentLabel = "NawakNgobrol",
                                    liveStatus = if (result.ok) "Siap membantu" else "Terputus",
                                    modelLabel = result.model?.takeIf { it.isNotBlank() } ?: agentPersona.nameLabel,
                                    latencyMs = result.latencyMs,
                                    groundingSources = result.groundingSources,
                                    isStreaming = false,
                                    hasError = !result.ok
                                )
                            }
                        )
                    }
                    persistConvs(finalList)
                }
            } finally {
                isStreaming = false
            }
        }
    }

    fun startNewChat() {
        streamJob?.cancel()
        isStreaming = false
        activeConvId = ""
        chatDraft = ""
        activeAttachment = null
        destination = NawakDestination.OBROLAN
        scope.launch { drawerState.close() }
    }

    fun handleSwitchCoreMode(mode: NawakCoreMode) {
        triggerHaptic()
        when (mode) {
            NawakCoreMode.NGOBROL -> destination = NawakDestination.OBROLAN
            NawakCoreMode.STUDIO -> destination = NawakDestination.STUDIO
            NawakCoreMode.LIVE -> showVoiceLive = true
        }
    }

    fun handleVoiceDispatchAction(targetMode: String, actionType: String, actionPrompt: String) {
        stopSpeech()
        showVoiceLive = false
        if (targetMode == "studio") {
            destination = NawakDestination.STUDIO
            studioPrompt = actionPrompt
            runStudioBuild(actionPrompt)
        } else {
            val flowKind = when (actionType.lowercase()) {
                "image" -> FlowGenerateKind.IMAGE
                "video" -> FlowGenerateKind.VIDEO
                "pdf" -> FlowGenerateKind.PDF
                else -> null
            }
            destination = NawakDestination.OBROLAN
            sendChatPrompt(actionPrompt, flowKind)
        }
    }

    BackHandler(
        enabled = showVoiceLive || showDockCustomizer || showAttachmentDialog || showApkDialog ||
            drawerState.isOpen || destination != NawakDestination.OBROLAN
    ) {
        when {
            showVoiceLive -> {
                stopSpeech()
                showVoiceLive = false
            }
            showDockCustomizer -> showDockCustomizer = false
            showAttachmentDialog -> showAttachmentDialog = false
            showApkDialog -> showApkDialog = false
            drawerState.isOpen -> scope.launch { drawerState.close() }
            destination != NawakDestination.OBROLAN -> destination = NawakDestination.OBROLAN
        }
    }

    NawakTheme(
        themeMode = themeMode,
        palette = palette,
        surfaceStyle = surfaceStyle,
        displayDensity = displayDensity
    ) {
        if (showOnboarding) {
            OnboardingScreen(
                nickname = nickname,
                onChangeNickname = {
                    nickname = it
                    store.saveNickname(it)
                },
                language = language,
                onChangeLanguage = {
                    language = it
                    store.saveLanguage(it)
                },
                themeMode = themeMode,
                onChangeThemeMode = {
                    themeMode = it
                    store.saveThemeMode(it)
                },
                palette = palette,
                onChangePalette = ::applyPaletteChange,
                agentPersona = agentPersona,
                onChangeAgentPersona = {
                    agentPersona = it
                    expression = it.expression
                    store.saveAgentPersona(it)
                    store.saveExpression(it.expression)
                },
                onGoogleConnect = {
                    googleConnected = true
                    store.saveGoogleConnected(true)
                    Toast.makeText(context, "Google Workspace terhubung (OAuth Terbatas)", Toast.LENGTH_SHORT).show()
                },
                onFinish = {
                    store.saveOnboardingDone(true)
                    showOnboarding = false
                    destination = NawakDestination.OBROLAN
                    checkApkUpdates(openModalIfAvailable = false)
                }
            )
            return@NawakTheme
        }

        BoxWithConstraints(
            modifier = Modifier
                .fillMaxSize()
                .background(MaterialTheme.colorScheme.background)
        ) {
            val sizeClass = classifyWindowWidthDp(maxWidth.value)
            val usePersistentDrawer = sizeClass == NawakWindowSizeClass.EXPANDED
            val showBottomDock = destination in setOf(
                NawakDestination.HOME,
                NawakDestination.WORKSPACE,
                NawakDestination.EXPLORE_SKILLS,
                NawakDestination.HISTORY,
                NawakDestination.SETTINGS,
                NawakDestination.PROFILE
            )

            @Composable
            fun DrawerPane(showClose: Boolean) {
                NawakDrawerContent(
                    destination = destination,
                    nickname = nickname,
                    palette = palette,
                    conversations = conversations,
                    activeConvId = activeConvId,
                    historyQuery = historyQuery,
                    onHistoryQueryChange = { historyQuery = it },
                    onSelectDestination = { next ->
                        triggerHaptic()
                        when (next) {
                            NawakDestination.WORKSPACE -> workspaceInitialTab = WorkspaceSkillsTab.WORKSPACE
                            NawakDestination.EXPLORE_SKILLS -> workspaceInitialTab = WorkspaceSkillsTab.SKILLS
                            else -> Unit
                        }
                        destination = next
                        scope.launch { drawerState.close() }
                    },
                    onOpenLive = {
                        scope.launch { drawerState.close() }
                        showVoiceLive = true
                    },
                    onNewChat = ::startNewChat,
                    onSelectConversation = { conv ->
                        activeConvId = conv.id
                        destination = if (conv.mode == BottomSwitchMode.STUDIO) {
                            NawakDestination.STUDIO
                        } else {
                            NawakDestination.OBROLAN
                        }
                        scope.launch { drawerState.close() }
                    },
                    onTogglePin = { id ->
                        val next = conversations.map { if (it.id == id) it.copy(pinned = !it.pinned) else it }
                        persistConvs(next)
                    },
                    strings = strings,
                    showCloseButton = showClose,
                    onClose = { scope.launch { drawerState.close() } }
                )
            }

            @Composable
            fun MainWorkspaceScaffold() {
                Scaffold(
                    containerColor = MaterialTheme.colorScheme.background,
                    contentWindowInsets = WindowInsets(0, 0, 0, 0),
                    bottomBar = {
                        if (showBottomDock) {
                            Box(
                                contentAlignment = Alignment.Center,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .navigationBarsPadding()
                                    .padding(horizontal = 16.dp, vertical = 10.dp)
                            ) {
                                BottomDockBar(
                                    items = dockItems,
                                    activeDestination = destination,
                                    dockStyle = dockStyle,
                                    labelMode = dockLabelMode,
                                    onSelect = { dock ->
                                        triggerHaptic()
                                        if (dock.destination == NawakDestination.WORKSPACE) {
                                            workspaceInitialTab = WorkspaceSkillsTab.WORKSPACE
                                        } else if (dock.destination == NawakDestination.EXPLORE_SKILLS) {
                                            workspaceInitialTab = WorkspaceSkillsTab.SKILLS
                                        }
                                        destination = dock.destination
                                    },
                                    onOpenCustomizer = { showDockCustomizer = true },
                                    modifier = Modifier.widthIn(max = 620.dp)
                                )
                            }
                        }
                    }
                ) { innerPadding ->
                    val contentModifier = Modifier
                        .fillMaxSize()
                        .statusBarsPadding()
                        .padding(innerPadding)
                        .let { mod ->
                            if (destination == NawakDestination.STUDIO) mod.navigationBarsPadding() else mod
                        }
                    Box(
                        contentAlignment = Alignment.TopCenter,
                        modifier = contentModifier
                    ) {
                        Box(
                            modifier = Modifier
                                .fillMaxSize()
                                .widthIn(max = sizeClass.maxContentWidthDp.dp)
                        ) {
                            Crossfade(targetState = destination, label = "nawak-screen-nav") { currentDest ->
                                when (currentDest) {
                                    NawakDestination.HOME -> HomeHubScreen(
                                        nickname = nickname,
                                        palette = palette,
                                        agentPersona = agentPersona,
                                        onChangeAgentPersona = {
                                            agentPersona = it
                                            expression = it.expression
                                            store.saveAgentPersona(it)
                                            store.saveExpression(it.expression)
                                            triggerHaptic()
                                        },
                                        workspaces = workspaces,
                                        skills = skills,
                                        conversations = conversations,
                                        crossDeviceHandoff = crossDeviceHandoff,
                                        homeSuggestions = homeSuggestions,
                                        onOpenDrawer = { scope.launch { drawerState.open() } },
                                        onOpenProfile = { destination = NawakDestination.PROFILE },
                                        onOpenLive = { showVoiceLive = true },
                                        onOpenDestination = { next ->
                                            when (next) {
                                                NawakDestination.WORKSPACE -> workspaceInitialTab = WorkspaceSkillsTab.WORKSPACE
                                                NawakDestination.EXPLORE_SKILLS -> workspaceInitialTab = WorkspaceSkillsTab.SKILLS
                                                else -> Unit
                                            }
                                            destination = next
                                        },
                                        onSelectConversation = { conv ->
                                            activeConvId = conv.id
                                            destination = if (conv.mode == BottomSwitchMode.STUDIO) {
                                                NawakDestination.STUDIO
                                            } else {
                                                NawakDestination.OBROLAN
                                            }
                                        },
                                        onQuickPrompt = { promptText ->
                                            sendChatPrompt(promptText, null)
                                        }
                                    )

                                    NawakDestination.OBROLAN -> ChatScreen(
                                        nickname = nickname,
                                        language = language,
                                        palette = palette,
                                        expression = expression,
                                        agentPersona = agentPersona,
                                        onChangeAgentPersona = {
                                            agentPersona = it
                                            expression = it.expression
                                            store.saveAgentPersona(it)
                                            store.saveExpression(it.expression)
                                        },
                                        conversation = activeConversation,
                                        workspaces = workspaces,
                                        activeWorkspaceId = activeWorkspaceId,
                                        onSelectWorkspaceId = {
                                            activeWorkspaceId = it
                                            store.saveActiveWorkspaceId(it)
                                        },
                                        draft = chatDraft,
                                        onDraftChange = { chatDraft = it },
                                        activeAttachment = activeAttachment,
                                        onClearAttachment = { activeAttachment = null },
                                        onOpenAttachmentPicker = { showAttachmentDialog = true },
                                        isStreaming = isStreaming,
                                        onSend = { prompt, kind -> sendChatPrompt(prompt, kind) },
                                        onStopStreaming = {
                                            streamJob?.cancel()
                                            isStreaming = false
                                        },
                                        onNewChat = ::startNewChat,
                                        onSwitchCoreMode = ::handleSwitchCoreMode,
                                        onOpenDrawer = { scope.launch { drawerState.open() } },
                                        onOpenProfile = { destination = NawakDestination.PROFILE },
                                        onOpenLive = { showVoiceLive = true },
                                        onCopy = ::copyToClipboard,
                                        onRegenerate = { prevPrompt -> sendChatPrompt(prevPrompt, null) },
                                        onSpeakText = ::speakText,
                                        onFeedback = { msgId, fb ->
                                            val updated = conversations.map { c ->
                                                if (c.id != activeConvId) c else c.copy(
                                                    messages = c.messages.map { m ->
                                                        if (m.id == msgId) m.copy(feedback = fb) else m
                                                    }
                                                )
                                            }
                                            persistConvs(updated)
                                        },
                                        onHandoffShare = {
                                            val text = activeConversation?.messages?.lastOrNull()?.text.orEmpty()
                                            NawakSystemIntegration.shareHandoffSummary(
                                                context,
                                                activeConversation?.title ?: "NawakAi Sesi",
                                                text.ifBlank { "Lanjutkan obrolan NawakAi" }
                                            )
                                        }
                                    )

                                    NawakDestination.STUDIO -> StudioScreen(
                                        palette = palette,
                                        studioMode = studioMode,
                                        onChangeStudioMode = {
                                            studioMode = it
                                            store.saveStudioMode(it)
                                        },
                                        prompt = studioPrompt,
                                        onPromptChange = { studioPrompt = it },
                                        systemInstruction = studioSystemInstruction,
                                        onSystemInstructionChange = { studioSystemInstruction = it },
                                        useJsonSchema = studioJsonSchema,
                                        onToggleJsonSchema = { studioJsonSchema = it },
                                        useGrounding = studioGrounding,
                                        onToggleGrounding = { studioGrounding = it },
                                        running = studioRunning,
                                        error = studioError,
                                        buildResult = studioBuildResult,
                                        activeWorkspace = activeWorkspace,
                                        attachmentName = studioAttachment,
                                        onSelectAttachment = { studioAttachment = it },
                                        onLaunchScopedPicker = { scopedPickerLauncher.launch(arrayOf("*/*")) },
                                        onRunStudio = ::runStudioBuild,
                                        onResetToIdle = {
                                            studioPrompt = ""
                                            studioBuildResult = null
                                            studioError = null
                                            studioAttachment = null
                                        },
                                        onSwitchCoreMode = ::handleSwitchCoreMode,
                                        onOpenDrawer = { scope.launch { drawerState.open() } },
                                        onOpenVoiceLive = { showVoiceLive = true },
                                        onCopyText = ::copyToClipboard,
                                        onApplyToChat = { text ->
                                            chatDraft = text
                                            destination = NawakDestination.OBROLAN
                                        },
                                        onExportHtml = { title, html ->
                                            val slug = title.lowercase()
                                                .replace(Regex("[^a-z0-9]+"), "-")
                                                .trim('-')
                                                .ifBlank { "nawakai-studio" }
                                            val encoded = Base64.getEncoder().encodeToString(html.toByteArray(Charsets.UTF_8))
                                            NawakSystemIntegration.downloadMediaToDownloads(
                                                context = context,
                                                url = "data:text/html;base64,$encoded",
                                                filename = "$slug.html",
                                                mimeType = "text/html"
                                            )
                                        }
                                    )

                                    NawakDestination.WORKSPACE,
                                    NawakDestination.EXPLORE_SKILLS -> WorkspaceSkillsScreen(
                                        initialTab = workspaceInitialTab,
                                        palette = palette,
                                        skills = skills,
                                        onToggleSkill = { skillId ->
                                            val next = skills.map { s ->
                                                if (s.id == skillId) s.copy(active = !s.active) else s
                                            }
                                            skills = next
                                            store.saveActiveSkills(next)
                                        },
                                        onAddSkill = { created ->
                                            val next = listOf(created) + skills
                                            skills = next
                                            store.saveActiveSkills(next)
                                        },
                                        connectors = connectors,
                                        onToggleConnector = { id ->
                                            val next = connectors.map { c ->
                                                if (c.id == id) c.copy(connected = !c.connected) else c
                                            }
                                            connectors = next
                                            store.saveConnectors(next)
                                        },
                                        workspaces = workspaces,
                                        activeWorkspaceId = activeWorkspaceId,
                                        onSelectWorkspace = { ws ->
                                            activeWorkspaceId = ws.id
                                            store.saveActiveWorkspaceId(ws.id)
                                            Toast.makeText(context, "Workspace aktif: ${ws.name}", Toast.LENGTH_SHORT).show()
                                        },
                                        memories = memories,
                                        pickedFiles = pickedFiles,
                                        onSyncMemories = {
                                            val newMem = MemoryEntryItem(
                                                id = "mem-${System.currentTimeMillis()}",
                                                title = "Sinkronisasi Workspace ${activeWorkspace?.name ?: "NawakAi"}",
                                                items = "Preferensi: ${palette.label}, Bahasa ${language.shortLabel}, ${skills.count { it.active }} skill aktif.",
                                                updated = "Baru saja"
                                            )
                                            val next = (listOf(newMem) + memories).take(8)
                                            memories = next
                                            store.saveMemories(next)
                                            Toast.makeText(context, "Memori disinkronkan", Toast.LENGTH_SHORT).show()
                                        },
                                        onLaunchScopedPicker = {
                                            scopedPickerLauncher.launch(arrayOf("*/*"))
                                        },
                                        onBack = { destination = NawakDestination.OBROLAN }
                                    )

                                    NawakDestination.HISTORY -> HistoryExplorerScreen(
                                        conversations = conversations,
                                        query = historyQuery,
                                        onQueryChange = { historyQuery = it },
                                        filter = historyFilter,
                                        onFilterChange = { historyFilter = it },
                                        onSelectConversation = { conv ->
                                            activeConvId = conv.id
                                            destination = if (conv.mode == BottomSwitchMode.STUDIO) {
                                                NawakDestination.STUDIO
                                            } else {
                                                NawakDestination.OBROLAN
                                            }
                                        },
                                        onTogglePin = { id ->
                                            val next = conversations.map { if (it.id == id) it.copy(pinned = !it.pinned) else it }
                                            persistConvs(next)
                                        },
                                        onBack = { destination = NawakDestination.OBROLAN },
                                        strings = strings
                                    )

                                    NawakDestination.SETTINGS -> SettingsScreen(
                                        nickname = nickname,
                                        onNicknameChange = {
                                            nickname = it
                                            store.saveNickname(it)
                                        },
                                        language = language,
                                        onLanguageChange = {
                                            language = it
                                            store.saveLanguage(it)
                                        },
                                        palette = palette,
                                        onPaletteChange = ::applyPaletteChange,
                                        expression = expression,
                                        onExpressionChange = {
                                            expression = it
                                            store.saveExpression(it)
                                        },
                                        voiceOrbTheme = voiceOrbTheme,
                                        onVoiceOrbThemeChange = {
                                            voiceOrbTheme = it
                                            store.saveVoiceOrbTheme(it)
                                        },
                                        themeMode = themeMode,
                                        onThemeModeChange = {
                                            themeMode = it
                                            store.saveThemeMode(it)
                                        },
                                        surfaceStyle = surfaceStyle,
                                        onSurfaceStyleChange = {
                                            surfaceStyle = it
                                            store.saveSurfaceStyle(it)
                                        },
                                        displayDensity = displayDensity,
                                        onDisplayDensityChange = {
                                            displayDensity = it
                                            store.saveDisplayDensity(it)
                                        },
                                        personality = personality,
                                        onPersonalityChange = {
                                            personality = it
                                            store.savePersonality(it)
                                        },
                                        hapticFeedback = hapticFeedback,
                                        onToggleHapticFeedback = {
                                            hapticFeedback = it
                                            store.saveHapticFeedback(it)
                                        },
                                        visualAnswerMode = visualAnswerMode,
                                        onVisualAnswerModeChange = {
                                            visualAnswerMode = it
                                            store.saveVisualAnswerMode(it)
                                        },
                                        homeSuggestions = homeSuggestions,
                                        onToggleHomeSuggestions = {
                                            homeSuggestions = it
                                            store.saveHomeSuggestions(it)
                                        },
                                        appBubbles = appBubbles,
                                        onToggleAppBubbles = {
                                            appBubbles = it
                                            store.saveAppBubbles(it)
                                        },
                                        liveUpdates = liveUpdates,
                                        onToggleLiveUpdates = {
                                            liveUpdates = it
                                            store.saveLiveUpdates(it)
                                        },
                                        handoffApi = handoffApi,
                                        onToggleHandoffApi = {
                                            handoffApi = it
                                            store.saveHandoffApi(it)
                                        },
                                        lanAccessEnabled = lanAccessEnabled,
                                        onToggleLanAccessEnabled = {
                                            lanAccessEnabled = it
                                            store.saveLanAccessEnabled(it)
                                        },
                                        lanServerUrl = lanServerUrl,
                                        onLanServerUrlChange = {
                                            lanServerUrl = it
                                            store.saveLanServerUrl(it)
                                        },
                                        autoInstallApk = autoInstallApk,
                                        onToggleAutoInstallApk = {
                                            autoInstallApk = it
                                            store.saveAutoInstallApk(it)
                                        },
                                        installedVersion = installedVersion,
                                        checkingApkUpdate = checkingApkUpdate,
                                        apkCheckResult = apkCheckResult,
                                        onCheckApkUpdate = { checkApkUpdates(openModalIfAvailable = true) },
                                        onOpenApkModal = { showApkDialog = true },
                                        onOpenDestination = { next ->
                                            if (next == NawakDestination.WORKSPACE) {
                                                workspaceInitialTab = WorkspaceSkillsTab.WORKSPACE
                                            }
                                            destination = next
                                        },
                                        onOpenDockCustomizer = { showDockCustomizer = true },
                                        onShowOnboarding = { showOnboarding = true },
                                        onHandoffShare = {
                                            NawakSystemIntegration.shareHandoffSummary(
                                                context,
                                                "NawakAi Setup v$installedVersion",
                                                "Tema: ${palette.label}, Bahasa: ${language.shortLabel}"
                                            )
                                        },
                                        onBack = { destination = NawakDestination.OBROLAN },
                                        strings = strings
                                    )

                                    NawakDestination.PROFILE -> ProfileScreen(
                                        nickname = nickname,
                                        handle = profileHandle,
                                        palette = palette,
                                        googleConnected = googleConnected,
                                        crossDeviceHandoff = crossDeviceHandoff,
                                        onUpdateProfile = { newNick, newHandle ->
                                            nickname = newNick
                                            profileHandle = newHandle
                                            store.saveNickname(newNick)
                                            store.saveProfileHandle(newHandle)
                                        },
                                        onToggleGoogleConnected = {
                                            val next = !googleConnected
                                            googleConnected = next
                                            store.saveGoogleConnected(next)
                                        },
                                        onToggleCrossDeviceHandoff = {
                                            crossDeviceHandoff = it
                                            store.saveCrossDeviceHandoff(it)
                                        },
                                        onExportBackupJson = ::exportBackupJson,
                                        onResetAndSignOut = {
                                            store.resetSessionToOnboarding()
                                            conversations = store.loadConversations()
                                            activeConvId = ""
                                            showOnboarding = true
                                        },
                                        onBack = { destination = NawakDestination.OBROLAN }
                                    )
                                }
                            }
                        }
                    }
                }
            }

            if (usePersistentDrawer) {
                Row(modifier = Modifier.fillMaxSize()) {
                    Box(
                        modifier = Modifier
                            .width(284.dp)
                            .fillMaxHeight()
                    ) {
                        DrawerPane(showClose = false)
                    }
                    Spacer(modifier = Modifier.width(1.dp))
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxHeight()
                    ) {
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
                            DrawerPane(showClose = true)
                        }
                    }
                ) {
                    MainWorkspaceScaffold()
                }
            }

            if (showVoiceLive) {
                VoiceLiveScreen(
                    serverUrl = serverUrl,
                    lanAccessEnabled = lanAccessEnabled,
                    lanServerUrl = lanServerUrl,
                    personality = personality,
                    language = language,
                    workspaceBrief = activeWorkspace?.let { "${it.name}: ${it.brief}" }.orEmpty(),
                    palette = palette,
                    orbTheme = voiceOrbTheme,
                    onOrbThemeChange = {
                        voiceOrbTheme = it
                        store.saveVoiceOrbTheme(it)
                    },
                    onSpeakText = ::speakText,
                    onStopSpeech = ::stopSpeech,
                    onSendToChat = { transcript ->
                        showVoiceLive = false
                        sendChatPrompt(transcript, null)
                    },
                    onDispatchAction = ::handleVoiceDispatchAction,
                    onClose = {
                        stopSpeech()
                        showVoiceLive = false
                    }
                )
            }

            if (showDockCustomizer) {
                DockCustomizerSheet(
                    items = dockItems,
                    dockStyle = dockStyle,
                    labelMode = dockLabelMode,
                    onChangeItems = { next ->
                        val sanitized = DockDestination.fromIds(next.map { it.id })
                        dockItems = sanitized
                        store.saveDockItems(sanitized)
                    },
                    onChangeDockStyle = {
                        dockStyle = it
                        store.saveDockStyle(it)
                    },
                    onChangeLabelMode = {
                        dockLabelMode = it
                        store.saveDockLabelMode(it)
                    },
                    onDismiss = { showDockCustomizer = false }
                )
            }

            if (showAttachmentDialog) {
                AttachmentPickerDialog(
                    onPickLabel = { label ->
                        activeAttachment = label
                        showAttachmentDialog = false
                        triggerHaptic()
                    },
                    onLaunchScopedPicker = {
                        showAttachmentDialog = false
                        scopedPickerLauncher.launch(arrayOf("*/*"))
                    },
                    onDismiss = { showAttachmentDialog = false }
                )
            }

            if (showApkDialog) {
                ApkUpdateDialog(
                    installedVersion = installedVersion,
                    checkResult = apkCheckResult,
                    checking = checkingApkUpdate,
                    downloadProgress = apkDownloadProgress,
                    onCheckAgain = { checkApkUpdates(openModalIfAvailable = false) },
                    onDownloadAndInstall = ::downloadAndInstallApk,
                    onDismiss = { showApkDialog = false }
                )
            }
        }
    }
}
