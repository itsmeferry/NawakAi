package com.nawakai.fsw

import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.AttachFile
import androidx.compose.material.icons.filled.ChatBubbleOutline
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.ErrorOutline
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.SmartToy
import androidx.compose.material.icons.filled.ThumbDown
import androidx.compose.material.icons.filled.ThumbUp
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material.icons.filled.WifiOff
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.InputChip
import androidx.compose.material3.InputChipDefaults
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedCard
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.PrimaryTabRow
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        setContent { NawakPreviewRoot() }
    }
}

@Composable
fun NawakPreviewRoot() {
    var themeMode by rememberSaveable { mutableStateOf(NawakThemeMode.SYSTEM) }
    NawakTheme(themeMode = themeMode) {
        NawakPreviewApp(
            themeMode = themeMode,
            onThemeModeChange = { themeMode = it }
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun NawakPreviewApp(
    themeMode: NawakThemeMode = NawakThemeMode.SYSTEM,
    onThemeModeChange: (NawakThemeMode) -> Unit = {}
) {
    var destination by rememberSaveable { mutableStateOf(NawakDestination.CHAT) }
    var overflowExpanded by remember { mutableStateOf(false) }
    var skillsSheetVisible by remember { mutableStateOf(false) }
    var attachmentDialogVisible by remember { mutableStateOf(false) }
    var aboutDialogVisible by remember { mutableStateOf(false) }

    var showOffline by rememberSaveable { mutableStateOf(false) }
    var showError by rememberSaveable { mutableStateOf(false) }
    var systemState by rememberSaveable { mutableStateOf(SystemPreviewState.EMPTY) }

    var messages by remember { mutableStateOf(NawakPreviewDefaults.initialMessages()) }
    var draft by rememberSaveable { mutableStateOf("") }
    var selectedAttachment by remember { mutableStateOf<AttachmentDraft?>(null) }
    var selectedSkill by rememberSaveable { mutableStateOf(NawakPreviewDefaults.sampleSkills.first()) }
    var isStreaming by remember { mutableStateOf(false) }
    var streamingTargetId by remember { mutableStateOf<String?>(null) }
    var messageCounter by rememberSaveable { mutableIntStateOf(3) }

    val snackbarHostState = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    val notify: (String) -> Unit = { text ->
        scope.launch {
            snackbarHostState.currentSnackbarData?.dismiss()
            snackbarHostState.showSnackbar(text)
        }
    }

    // Back button behavior for overlays and secondary tabs
    BackHandler(enabled = skillsSheetVisible || attachmentDialogVisible || aboutDialogVisible || destination != NawakDestination.CHAT) {
        when {
            aboutDialogVisible -> aboutDialogVisible = false
            attachmentDialogVisible -> attachmentDialogVisible = false
            skillsSheetVisible -> skillsSheetVisible = false
            destination != NawakDestination.CHAT -> destination = NawakDestination.CHAT
        }
    }

    // Coroutine-driven simulated response streaming (local preview only)
    LaunchedEffect(streamingTargetId, isStreaming) {
        val targetId = streamingTargetId
        if (!isStreaming || targetId == null) return@LaunchedEffect
        val targetMsg = messages.firstOrNull { it.id == targetId } ?: return@LaunchedEffect
        val fullText = targetMsg.text
        val chunks = listOf(0.28f, 0.58f, 0.84f, 1.0f)
        for (fraction in chunks) {
            if (!isStreaming) break
            val endIndex = (fullText.length * fraction).toInt().coerceIn(1, fullText.length)
            messages = messages.map {
                if (it.id == targetId) {
                    it.copy(
                        text = fullText.substring(0, endIndex),
                        isStreaming = fraction < 1.0f
                    )
                } else it
            }
            if (fraction < 1.0f) delay(320L)
        }
        messages = messages.map { if (it.id == targetId) it.copy(text = fullText, isStreaming = false) else it }
        isStreaming = false
        streamingTargetId = null
    }

    fun sendLocalPreviewMessage(customText: String? = null) {
        val textToSend = (customText ?: draft).trim()
        if (textToSend.isBlank()) {
            notify("Tulis pesan preview terlebih dahulu")
            return
        }
        if (showOffline) {
            notify("Mode offline aktif — pesan tetap tersimpan di draft lokal")
            return
        }
        val userId = "msg-${messageCounter++}"
        val aiId = "msg-${messageCounter++}"
        val attachment = selectedAttachment
        val simulatedFullReply = buildSimulatedAssistantReply(textToSend, attachment)

        val userMsg = PreviewMessage(
            id = userId,
            role = MessageRole.USER,
            text = textToSend,
            timestamp = "Just now · Local",
            attachmentLabel = attachment?.fileName
        )
        val aiMsg = PreviewMessage(
            id = aiId,
            role = MessageRole.ASSISTANT,
            text = simulatedFullReply,
            timestamp = "Just now · Preview stream",
            isStreaming = true
        )
        messages = messages + userMsg + aiMsg
        if (customText == null) {
            draft = ""
            selectedAttachment = null
        }
        streamingTargetId = aiId
        isStreaming = true
    }

    fun retryMessage(messageId: String) {
        val existing = messages.firstOrNull { it.id == messageId } ?: return
        messages = messages.map {
            if (it.id == messageId) {
                it.copy(
                    text = existing.text,
                    hasError = false,
                    isStreaming = true,
                    timestamp = "Retried · Local preview"
                )
            } else it
        }
        streamingTargetId = messageId
        isStreaming = true
        notify("Mengulang simulasi respons lokal")
    }

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val windowClass = classifyWindowWidthDp(maxWidth.value)
        val compact = windowClass == NawakWindowSizeClass.COMPACT
        val expanded = windowClass == NawakWindowSizeClass.EXPANDED
        val gutter = when (windowClass) {
            NawakWindowSizeClass.COMPACT -> 16.dp
            NawakWindowSizeClass.MEDIUM -> 24.dp
            NawakWindowSizeClass.EXPANDED -> 32.dp
        }

        Scaffold(
            contentWindowInsets = WindowInsets(0, 0, 0, 0),
            topBar = {
                TopAppBar(
                    title = {
                        Column(verticalArrangement = Arrangement.spacedBy(1.dp)) {
                            Text("NawakAi", fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text(
                                text = "${windowClass.label} · Phase 01 Preview",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    },
                    actions = {
                        IconButton(
                            onClick = { skillsSheetVisible = true },
                            modifier = Modifier.minimumInteractiveComponentSize()
                        ) {
                            Icon(Icons.Default.Tune, contentDescription = "Buka bottom sheet skill & tema")
                        }
                        Box {
                            IconButton(
                                onClick = { overflowExpanded = true },
                                modifier = Modifier.minimumInteractiveComponentSize().testTag("overflow_menu_btn")
                            ) {
                                Icon(Icons.Default.MoreVert, contentDescription = "Buka menu lainnya")
                            }
                            DropdownMenu(
                                expanded = overflowExpanded,
                                onDismissRequest = { overflowExpanded = false }
                            ) {
                                DropdownMenuItem(
                                    text = { Text("Tentang Phase 01 Preview") },
                                    leadingIcon = { Icon(Icons.Default.Info, contentDescription = null) },
                                    onClick = {
                                        overflowExpanded = false
                                        aboutDialogVisible = true
                                    }
                                )
                                DropdownMenuItem(
                                    text = { Text(if (showOffline) "Nonaktifkan simulasi offline" else "Simulasikan offline") },
                                    leadingIcon = { Icon(Icons.Default.WifiOff, contentDescription = null) },
                                    onClick = {
                                        overflowExpanded = false
                                        showOffline = !showOffline
                                        systemState = if (showOffline) SystemPreviewState.OFFLINE else SystemPreviewState.EMPTY
                                        notify(if (showOffline) "Simulasi offline aktif" else "Simulasi offline dimatikan")
                                    }
                                )
                                DropdownMenuItem(
                                    text = { Text(if (showError) "Pulihkan status error" else "Simulasikan error") },
                                    leadingIcon = { Icon(Icons.Default.ErrorOutline, contentDescription = null) },
                                    onClick = {
                                        overflowExpanded = false
                                        showError = !showError
                                        systemState = if (showError) SystemPreviewState.ERROR else SystemPreviewState.EMPTY
                                        notify(if (showError) "Simulasi error aktif (draft aman)" else "Status error dipulihkan")
                                    }
                                )
                                DropdownMenuItem(
                                    text = { Text("Kosongkan percakapan (Empty)") },
                                    leadingIcon = { Icon(Icons.Default.Refresh, contentDescription = null) },
                                    onClick = {
                                        overflowExpanded = false
                                        isStreaming = false
                                        messages = emptyList()
                                        destination = NawakDestination.CHAT
                                        notify("Percakapan demo dikosongkan")
                                    }
                                )
                            }
                        }
                    }
                )
            },
            snackbarHost = { SnackbarHost(snackbarHostState) },
            bottomBar = {
                if (compact) {
                    NavigationBar {
                        NavigationBarItem(
                            selected = destination == NawakDestination.CHAT,
                            onClick = { destination = NawakDestination.CHAT },
                            icon = { Icon(Icons.Default.ChatBubbleOutline, contentDescription = null) },
                            label = { Text("Chat", maxLines = 1, overflow = TextOverflow.Ellipsis) }
                        )
                        NavigationBarItem(
                            selected = destination == NawakDestination.UI_KIT,
                            onClick = { destination = NawakDestination.UI_KIT },
                            icon = { Icon(Icons.Default.Home, contentDescription = null) },
                            label = { Text("UI Kit", maxLines = 1, overflow = TextOverflow.Ellipsis) }
                        )
                        NavigationBarItem(
                            selected = destination == NawakDestination.STATES,
                            onClick = { destination = NawakDestination.STATES },
                            icon = { Icon(Icons.Default.Tune, contentDescription = null) },
                            label = { Text("States", maxLines = 1, overflow = TextOverflow.Ellipsis) }
                        )
                    }
                }
            }
        ) { innerPadding ->
            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding)
            ) {
                if (!compact) {
                    NavigationRail(
                        header = {
                            Surface(
                                shape = RoundedCornerShape(16.dp),
                                color = MaterialTheme.colorScheme.primaryContainer,
                                modifier = Modifier
                                    .padding(top = 8.dp, bottom = 12.dp)
                                    .size(48.dp)
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(
                                        Icons.Default.SmartToy,
                                        contentDescription = "NawakAi icon placeholder",
                                        tint = MaterialTheme.colorScheme.onPrimaryContainer
                                    )
                                }
                            }
                        }
                    ) {
                        NavigationRailItem(
                            selected = destination == NawakDestination.CHAT,
                            onClick = { destination = NawakDestination.CHAT },
                            icon = { Icon(Icons.Default.ChatBubbleOutline, contentDescription = null) },
                            label = { Text("Chat", maxLines = 1) }
                        )
                        NavigationRailItem(
                            selected = destination == NawakDestination.UI_KIT,
                            onClick = { destination = NawakDestination.UI_KIT },
                            icon = { Icon(Icons.Default.Home, contentDescription = null) },
                            label = { Text("UI Kit", maxLines = 1) }
                        )
                        NavigationRailItem(
                            selected = destination == NawakDestination.STATES,
                            onClick = { destination = NawakDestination.STATES },
                            icon = { Icon(Icons.Default.Tune, contentDescription = null) },
                            label = { Text("States", maxLines = 1) }
                        )
                    }
                }

                Box(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxHeight(),
                    contentAlignment = Alignment.TopCenter
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .widthIn(max = windowClass.maxContentWidthDp.dp)
                            .fillMaxHeight()
                            .padding(horizontal = gutter)
                    ) {
                        if (showOffline || showError) {
                            StatusBanner(
                                offline = showOffline,
                                error = showError,
                                onRecover = {
                                    showOffline = false
                                    showError = false
                                    systemState = SystemPreviewState.EMPTY
                                    notify("Status simulasi dipulihkan")
                                }
                            )
                        }

                        when (destination) {
                            NawakDestination.CHAT -> ConversationWorkspace(
                                messages = messages,
                                draft = draft,
                                onDraftChange = { draft = it },
                                selectedAttachment = selectedAttachment,
                                onRemoveAttachment = { selectedAttachment = null },
                                onOpenAttachmentDialog = { attachmentDialogVisible = true },
                                isStreaming = isStreaming,
                                onStopStreaming = {
                                    isStreaming = false
                                    messages = messages.map { it.copy(isStreaming = false) }
                                    notify("Simulasi streaming dihentikan")
                                },
                                onSend = { sendLocalPreviewMessage() },
                                onStarterClick = { starter -> sendLocalPreviewMessage(starter) },
                                onResetConversation = { messages = NawakPreviewDefaults.initialMessages() },
                                onRetryMessage = { id -> retryMessage(id) },
                                onFeedbackMessage = { id, fb ->
                                    messages = messages.map { if (it.id == id) it.copy(feedback = fb) else it }
                                    notify(
                                        when (fb) {
                                            MessageFeedback.HELPFUL -> "Feedback lokal: Bermanfaat"
                                            MessageFeedback.NEEDS_WORK -> "Feedback lokal: Perlu perbaikan"
                                            MessageFeedback.NONE -> "Feedback direset"
                                        }
                                    )
                                },
                                onMarkMessageError = { id ->
                                    messages = messages.map { if (it.id == id) it.copy(hasError = !it.hasError) else it }
                                },
                                onNotify = notify,
                                expanded = expanded
                            )

                            NawakDestination.UI_KIT -> ComponentGallery(
                                themeMode = themeMode,
                                onThemeModeChange = onThemeModeChange,
                                selectedSkill = selectedSkill,
                                onSkillChange = { selectedSkill = it },
                                onOpenSheet = { skillsSheetVisible = true },
                                onOpenMenu = { overflowExpanded = true },
                                onOpenDialog = { aboutDialogVisible = true },
                                onOpenAttachment = { attachmentDialogVisible = true },
                                onJumpToChat = { destination = NawakDestination.CHAT },
                                onNotify = notify,
                                twoColumn = !compact
                            )

                            NawakDestination.STATES -> StateGallery(
                                activeState = systemState,
                                onStateSelect = { state ->
                                    systemState = state
                                    showOffline = state == SystemPreviewState.OFFLINE
                                    showError = state == SystemPreviewState.ERROR
                                },
                                onRetry = {
                                    showOffline = false
                                    showError = false
                                    systemState = SystemPreviewState.EMPTY
                                    notify("Retry lokal berhasil (draft tetap aman)")
                                },
                                onRestoreChat = {
                                    messages = NawakPreviewDefaults.initialMessages()
                                    destination = NawakDestination.CHAT
                                }
                            )
                        }
                    }
                }
            }
        }
    }

    if (skillsSheetVisible) {
        val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        ModalBottomSheet(
            onDismissRequest = { skillsSheetVisible = false },
            sheetState = sheetState
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .navigationBarsPadding()
                    .padding(horizontal = 24.dp, vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(
                    "Skill & workspace preview",
                    style = MaterialTheme.typography.headlineSmall,
                    modifier = Modifier.semantics { heading() }
                )
                Text(
                    "Bottom sheet preview dengan drag handle, safe-area inset, dan pilihan chip lokal. Tidak terhubung ke agent-itsmefsw runtime.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    NawakPreviewDefaults.sampleSkills.forEach { skill ->
                        val selected = selectedSkill == skill
                        FilterChip(
                            selected = selected,
                            onClick = {
                                selectedSkill = skill
                                notify("$skill dipilih (preview lokal)")
                            },
                            label = { Text(skill, maxLines = 1) },
                            leadingIcon = if (selected) {
                                { Icon(Icons.Default.Check, contentDescription = null, modifier = Modifier.size(FilterChipDefaults.IconSize)) }
                            } else null
                        )
                    }
                }
                Button(
                    onClick = { skillsSheetVisible = false },
                    modifier = Modifier.fillMaxWidth().minimumInteractiveComponentSize()
                ) {
                    Text("Selesai")
                }
                Spacer(Modifier.height(8.dp))
            }
        }
    }

    if (attachmentDialogVisible) {
        AlertDialog(
            onDismissRequest = { attachmentDialogVisible = false },
            title = { Text("Attachment placeholder (Preview)") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        "Pilih contoh lampiran untuk menguji chip di composer. Tidak ada file picker sistem atau upload ke server pada Phase 01.",
                        style = MaterialTheme.typography.bodyMedium
                    )
                    NawakPreviewDefaults.sampleAttachments.forEach { att ->
                        OutlinedCard(
                            onClick = {
                                selectedAttachment = att
                                attachmentDialogVisible = false
                                notify("Lampiran placeholder dipilih: ${att.fileName}")
                            },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                modifier = Modifier.padding(12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Icon(Icons.Default.AttachFile, contentDescription = null)
                                Column {
                                    Text(att.fileName, fontWeight = FontWeight.Medium)
                                    Text(att.sizeLabel, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                            }
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = { attachmentDialogVisible = false }) { Text("Tutup") }
            }
        )
    }

    if (aboutDialogVisible) {
        AlertDialog(
            onDismissRequest = { aboutDialogVisible = false },
            title = { Text("Preview Phase 01 — NawakAi") },
            text = {
                Text(
                    "Aplikasi ini adalah Android Compose UI validation harness (com.nawakai.fsw). Gemini API, Firebase, Auth, penyimpanan riwayat, upload file, dan eksekusi Skills belum diaktifkan."
                )
            },
            confirmButton = {
                TextButton(onClick = { aboutDialogVisible = false }) { Text("Mengerti") }
            }
        )
    }
}

@Composable
private fun StatusBanner(offline: Boolean, error: Boolean, onRecover: () -> Unit) {
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .padding(top = 6.dp, bottom = 6.dp)
            .semantics { liveRegion = LiveRegionMode.Polite },
        shape = RoundedCornerShape(14.dp),
        color = if (error) MaterialTheme.colorScheme.errorContainer else MaterialTheme.colorScheme.secondaryContainer
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(
                imageVector = if (offline) Icons.Default.WifiOff else Icons.Default.ErrorOutline,
                contentDescription = null,
                tint = if (error) MaterialTheme.colorScheme.onErrorContainer else MaterialTheme.colorScheme.onSecondaryContainer
            )
            Spacer(Modifier.width(10.dp))
            Text(
                text = if (offline) "Offline preview aktif · tidak ada sinkronisasi cloud" else "Error preview aktif · draft tetap terjaga",
                style = MaterialTheme.typography.bodySmall,
                color = if (error) MaterialTheme.colorScheme.onErrorContainer else MaterialTheme.colorScheme.onSecondaryContainer,
                modifier = Modifier.weight(1f)
            )
            TextButton(onClick = onRecover) { Text("Pulihkan") }
        }
    }
}

@Composable
private fun ConversationWorkspace(
    messages: List<PreviewMessage>,
    draft: String,
    onDraftChange: (String) -> Unit,
    selectedAttachment: AttachmentDraft?,
    onRemoveAttachment: () -> Unit,
    onOpenAttachmentDialog: () -> Unit,
    isStreaming: Boolean,
    onStopStreaming: () -> Unit,
    onSend: () -> Unit,
    onStarterClick: (String) -> Unit,
    onResetConversation: () -> Unit,
    onRetryMessage: (String) -> Unit,
    onFeedbackMessage: (String, MessageFeedback) -> Unit,
    onMarkMessageError: (String) -> Unit,
    onNotify: (String) -> Unit,
    expanded: Boolean
) {
    val listState = rememberLazyListState()
    LaunchedEffect(messages.size) {
        if (messages.isNotEmpty()) {
            listState.animateScrollToItem(messages.lastIndex)
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .imePadding()
            .padding(bottom = 12.dp)
    ) {
        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth(),
            contentAlignment = Alignment.TopCenter
        ) {
            if (messages.isEmpty()) {
                Column(
                    modifier = Modifier
                        .widthIn(max = if (expanded) 720.dp else 900.dp)
                        .fillMaxWidth()
                        .verticalScroll(rememberScrollState())
                        .padding(vertical = 24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Surface(
                        shape = RoundedCornerShape(20.dp),
                        color = MaterialTheme.colorScheme.primaryContainer,
                        modifier = Modifier.size(64.dp)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                Icons.Default.SmartToy,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.onPrimaryContainer,
                                modifier = Modifier.size(30.dp)
                            )
                        }
                    }
                    Text(
                        "Belum ada percakapan",
                        style = MaterialTheme.typography.headlineSmall,
                        modifier = Modifier.semantics { heading() }
                    )
                    Text(
                        "Pilih prompt contoh atau ketik pesan di bawah untuk melihat preview percakapan lokal.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        NawakPreviewDefaults.starterPrompts.forEach { prompt ->
                            AssistChip(onClick = { onStarterClick(prompt) }, label = { Text(prompt) })
                        }
                    }
                    TextButton(onClick = onResetConversation) {
                        Text("Muat ulang contoh percakapan")
                    }
                }
            } else {
                LazyColumn(
                    state = listState,
                    modifier = Modifier
                        .widthIn(max = if (expanded) 720.dp else 900.dp)
                        .fillMaxSize(),
                    contentPadding = PaddingValues(vertical = 12.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            Text(
                                "Conversation",
                                style = MaterialTheme.typography.headlineSmall,
                                modifier = Modifier.semantics { heading() }
                            )
                            Text(
                                "Local-only UI preview · No Gemini/API requests are sent.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                    items(messages, key = { it.id }) { msg ->
                        MessageBubbleCard(
                            message = msg,
                            onRetry = { onRetryMessage(msg.id) },
                            onFeedback = { fb -> onFeedbackMessage(msg.id, fb) },
                            onToggleError = { onMarkMessageError(msg.id) },
                            onNotify = onNotify
                        )
                    }
                }
            }
        }

        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
        Spacer(Modifier.height(8.dp))

        Box(modifier = Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
            Surface(
                modifier = Modifier
                    .widthIn(max = if (expanded) 720.dp else 900.dp)
                    .fillMaxWidth(),
                shape = RoundedCornerShape(24.dp),
                color = MaterialTheme.colorScheme.surfaceContainerHigh,
                tonalElevation = 1.dp
            ) {
                Column(
                    modifier = Modifier.padding(10.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    if (selectedAttachment != null) {
                        InputChip(
                            selected = true,
                            onClick = onRemoveAttachment,
                            label = {
                                Text(
                                    "${selectedAttachment.fileName} (preview)",
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            },
                            leadingIcon = {
                                Icon(
                                    Icons.Default.AttachFile,
                                    contentDescription = null,
                                    modifier = Modifier.size(InputChipDefaults.IconSize)
                                )
                            },
                            trailingIcon = {
                                Icon(
                                    Icons.Default.Close,
                                    contentDescription = "Hapus lampiran placeholder",
                                    modifier = Modifier.size(InputChipDefaults.IconSize)
                                )
                            }
                        )
                    }

                    OutlinedTextField(
                        value = draft,
                        onValueChange = onDraftChange,
                        modifier = Modifier.fillMaxWidth().testTag("composer_input"),
                        minLines = 1,
                        maxLines = 5,
                        placeholder = { Text("Message NawakAi…") },
                        shape = RoundedCornerShape(18.dp)
                    )

                    Row(verticalAlignment = Alignment.CenterVertically) {
                        IconButton(
                            onClick = onOpenAttachmentDialog,
                            modifier = Modifier.minimumInteractiveComponentSize()
                        ) {
                            Icon(Icons.Default.AttachFile, contentDescription = "Tambahkan lampiran placeholder")
                        }
                        Text(
                            "Attachment · preview only",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Spacer(Modifier.weight(1f))
                        if (isStreaming) {
                            TextButton(onClick = onStopStreaming) { Text("Stop") }
                        }
                        FilledIconButton(
                            onClick = onSend,
                            enabled = draft.isNotBlank() && !isStreaming,
                            modifier = Modifier.minimumInteractiveComponentSize().testTag("send_btn")
                        ) {
                            Icon(Icons.AutoMirrored.Filled.Send, contentDescription = "Kirim pesan preview")
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun MessageBubbleCard(
    message: PreviewMessage,
    onRetry: () -> Unit,
    onFeedback: (MessageFeedback) -> Unit,
    onToggleError: () -> Unit,
    onNotify: (String) -> Unit
) {
    val clipboard = LocalClipboardManager.current
    var moreExpanded by remember { mutableStateOf(false) }
    val isUser = message.role == MessageRole.USER

    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = if (isUser) Arrangement.End else Arrangement.Start
    ) {
        Surface(
            modifier = Modifier.widthIn(max = if (isUser) 460.dp else 640.dp),
            shape = RoundedCornerShape(22.dp),
            color = when {
                message.hasError -> MaterialTheme.colorScheme.errorContainer
                isUser -> MaterialTheme.colorScheme.primaryContainer
                else -> MaterialTheme.colorScheme.surfaceContainerLow
            }
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    if (!isUser) {
                        Surface(
                            shape = RoundedCornerShape(10.dp),
                            color = MaterialTheme.colorScheme.primaryContainer,
                            modifier = Modifier.size(30.dp)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(
                                    Icons.Default.SmartToy,
                                    contentDescription = null,
                                    tint = MaterialTheme.colorScheme.onPrimaryContainer,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                        }
                        Spacer(Modifier.width(8.dp))
                    }
                    Column(Modifier.weight(1f)) {
                        Text(
                            text = if (isUser) "Owner / User" else "NawakAi",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.SemiBold,
                            color = if (isUser) MaterialTheme.colorScheme.onPrimaryContainer else MaterialTheme.colorScheme.onSurface
                        )
                        Text(
                            text = message.timestamp,
                            style = MaterialTheme.typography.labelSmall,
                            color = if (isUser) MaterialTheme.colorScheme.onPrimaryContainer else MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    if (message.isStreaming) {
                        CircularProgressIndicator(
                            modifier = Modifier
                                .size(16.dp)
                                .semantics {
                                    liveRegion = LiveRegionMode.Polite
                                    contentDescription = "Sedang mengetik respons preview"
                                },
                            strokeWidth = 2.dp
                        )
                    }
                }

                if (message.attachmentLabel != null) {
                    Surface(
                        shape = RoundedCornerShape(10.dp),
                        color = MaterialTheme.colorScheme.surfaceContainerHighest
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Icon(Icons.Default.AttachFile, contentDescription = null, modifier = Modifier.size(14.dp))
                            Text(
                                "${message.attachmentLabel} · placeholder",
                                style = MaterialTheme.typography.labelSmall
                            )
                        }
                    }
                }

                Text(
                    text = if (message.hasError) {
                        "Simulasi error pesan: respons belum selesai dimuat. Tekan Retry untuk mengulang secara lokal."
                    } else {
                        message.text
                    },
                    style = MaterialTheme.typography.bodyLarge,
                    color = when {
                        message.hasError -> MaterialTheme.colorScheme.onErrorContainer
                        isUser -> MaterialTheme.colorScheme.onPrimaryContainer
                        else -> MaterialTheme.colorScheme.onSurface
                    }
                )

                if (message.isStreaming) {
                    LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
                }

                if (!isUser) {
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(2.dp)
                    ) {
                        TextButton(
                            onClick = {
                                clipboard.setText(AnnotatedString(message.text))
                                onNotify("Pesan preview disalin ke clipboard")
                            }
                        ) {
                            Icon(Icons.Default.ContentCopy, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Copy")
                        }
                        TextButton(onClick = onRetry) {
                            Icon(Icons.Default.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Retry")
                        }
                        IconButton(
                            onClick = {
                                val next = if (message.feedback == MessageFeedback.HELPFUL) MessageFeedback.NONE else MessageFeedback.HELPFUL
                                onFeedback(next)
                            },
                            modifier = Modifier.minimumInteractiveComponentSize()
                        ) {
                            Icon(
                                Icons.Default.ThumbUp,
                                contentDescription = "Tandai bermanfaat",
                                tint = if (message.feedback == MessageFeedback.HELPFUL) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        IconButton(
                            onClick = {
                                val next = if (message.feedback == MessageFeedback.NEEDS_WORK) MessageFeedback.NONE else MessageFeedback.NEEDS_WORK
                                onFeedback(next)
                            },
                            modifier = Modifier.minimumInteractiveComponentSize()
                        ) {
                            Icon(
                                Icons.Default.ThumbDown,
                                contentDescription = "Tandai perlu perbaikan",
                                tint = if (message.feedback == MessageFeedback.NEEDS_WORK) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Box {
                            IconButton(
                                onClick = { moreExpanded = true },
                                modifier = Modifier.minimumInteractiveComponentSize()
                            ) {
                                Icon(Icons.Default.MoreVert, contentDescription = "Aksi pesan lainnya")
                            }
                            DropdownMenu(expanded = moreExpanded, onDismissRequest = { moreExpanded = false }) {
                                DropdownMenuItem(
                                    text = { Text("Copy text") },
                                    onClick = {
                                        moreExpanded = false
                                        clipboard.setText(AnnotatedString(message.text))
                                        onNotify("Pesan disalin")
                                    }
                                )
                                DropdownMenuItem(
                                    text = { Text("Retry simulation") },
                                    onClick = {
                                        moreExpanded = false
                                        onRetry()
                                    }
                                )
                                DropdownMenuItem(
                                    text = { Text(if (message.hasError) "Clear simulated error" else "Simulate error state") },
                                    onClick = {
                                        moreExpanded = false
                                        onToggleError()
                                    }
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ComponentGallery(
    themeMode: NawakThemeMode,
    onThemeModeChange: (NawakThemeMode) -> Unit,
    selectedSkill: String,
    onSkillChange: (String) -> Unit,
    onOpenSheet: () -> Unit,
    onOpenMenu: () -> Unit,
    onOpenDialog: () -> Unit,
    onOpenAttachment: () -> Unit,
    onJumpToChat: () -> Unit,
    onNotify: (String) -> Unit,
    twoColumn: Boolean
) {
    var kitTabIndex by rememberSaveable { mutableIntStateOf(0) }
    var sampleInput by rememberSaveable { mutableStateOf("NawakAi workspace") }
    var errorInput by rememberSaveable { mutableStateOf("email-tidak-valid") }
    var loadingDemo by remember { mutableStateOf(false) }

    val kitTabs = listOf("Controls & Inputs", "Overlays & Tabs", "Progress & A11y")

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Text(
                "Component foundation",
                style = MaterialTheme.typography.headlineSmall,
                modifier = Modifier.semantics { heading() }
            )
            Text(
                "Material 3 Expressive · Aurora Signature fallback & Android 12+ Dynamic Color",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        item {
            CoverageCard("Theme preview mode", "Segmented control · Dynamic Color vs deterministic Aurora fallback") {
                val dynamicAvailable = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
                val modes = if (dynamicAvailable) NawakThemeMode.entries else listOf(NawakThemeMode.SYSTEM, NawakThemeMode.LIGHT, NawakThemeMode.DARK)
                SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                    modes.forEachIndexed { idx, mode ->
                        SegmentedButton(
                            shape = SegmentedButtonDefaults.itemShape(index = idx, count = modes.size),
                            selected = themeMode == mode,
                            onClick = {
                                onThemeModeChange(mode)
                                onNotify("Tema preview: ${mode.label}")
                            },
                            label = { Text(mode.label, maxLines = 1, overflow = TextOverflow.Ellipsis) }
                        )
                    }
                }
            }
        }

        item {
            PrimaryTabRow(selectedTabIndex = kitTabIndex) {
                kitTabs.forEachIndexed { index, title ->
                    Tab(
                        selected = kitTabIndex == index,
                        onClick = { kitTabIndex = index },
                        text = { Text(title, maxLines = 1, overflow = TextOverflow.Ellipsis) }
                    )
                }
            }
        }

        when (kitTabIndex) {
            0 -> {
                item {
                    CoverageCard("Buttons & loading state", "Filled, Tonal, Outlined, Text, Disabled, Loading") {
                        Row(
                            modifier = Modifier.horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Button(onClick = { loadingDemo = !loadingDemo; onNotify("Primary action") }) {
                                if (loadingDemo) {
                                    CircularProgressIndicator(Modifier.size(16.dp), strokeWidth = 2.dp, color = MaterialTheme.colorScheme.onPrimary)
                                    Spacer(Modifier.width(8.dp))
                                    Text("Loading...")
                                } else {
                                    Text("Primary")
                                }
                            }
                            FilledTonalButton(onClick = { onNotify("Tonal action") }) { Text("Tonal") }
                            OutlinedButton(onClick = { onNotify("Outlined action") }) { Text("Outlined") }
                            TextButton(onClick = { onNotify("Text action") }) { Text("Text") }
                            Button(onClick = {}, enabled = false) { Text("Disabled") }
                        }
                    }
                }
                item {
                    CoverageCard("Selection chips", "Selected, unselected, and disabled states") {
                        Row(
                            modifier = Modifier.horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            NawakPreviewDefaults.sampleSkills.forEach { skill ->
                                val selected = selectedSkill == skill
                                FilterChip(
                                    selected = selected,
                                    onClick = { onSkillChange(skill) },
                                    label = { Text(skill) },
                                    leadingIcon = if (selected) {
                                        { Icon(Icons.Default.Check, contentDescription = null, modifier = Modifier.size(FilterChipDefaults.IconSize)) }
                                    } else null
                                )
                            }
                            FilterChip(selected = false, onClick = {}, enabled = false, label = { Text("Disabled") })
                        }
                    }
                }
                item {
                    CoverageCard("Text fields", "Standard, validation error, and disabled inputs") {
                        OutlinedTextField(
                            value = sampleInput,
                            onValueChange = { sampleInput = it },
                            label = { Text("Workspace name") },
                            modifier = Modifier.fillMaxWidth()
                        )
                        OutlinedTextField(
                            value = errorInput,
                            onValueChange = { errorInput = it },
                            isError = !errorInput.contains("@"),
                            label = { Text("Verification input") },
                            supportingText = {
                                Text(if (!errorInput.contains("@")) "Format perlu mengandung '@'" else "Format valid (preview)")
                            },
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }
            }

            1 -> {
                item {
                    if (twoColumn) {
                        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                Box(Modifier.weight(1f)) {
                                    CoverageCard("Bottom sheet", "ModalBottomSheet dengan drag handle & safe insets") {
                                        Button(onClick = onOpenSheet) { Text("Buka bottom sheet") }
                                    }
                                }
                                Box(Modifier.weight(1f)) {
                                    CoverageCard("Overflow & dialogs", "DropdownMenu dan AlertDialog preview") {
                                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                            OutlinedButton(onClick = onOpenMenu) { Text("Menu") }
                                            FilledTonalButton(onClick = onOpenDialog) { Text("Dialog") }
                                        }
                                    }
                                }
                            }
                            CoverageCard("Attachment & conversation", "Placeholder lampiran & navigasi ke workspace chat") {
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    OutlinedButton(onClick = onOpenAttachment) {
                                        Icon(Icons.Default.AttachFile, contentDescription = null)
                                        Spacer(Modifier.width(6.dp))
                                        Text("Attachment demo")
                                    }
                                    Button(onClick = onJumpToChat) { Text("Buka Chat") }
                                }
                            }
                        }
                    } else {
                        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            CoverageCard("Bottom sheet", "ModalBottomSheet dengan drag handle & safe insets") {
                                Button(onClick = onOpenSheet) { Text("Buka bottom sheet") }
                            }
                            CoverageCard("Overflow & dialogs", "DropdownMenu dan AlertDialog preview") {
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    OutlinedButton(onClick = onOpenMenu) { Text("Overflow menu") }
                                    FilledTonalButton(onClick = onOpenDialog) { Text("About dialog") }
                                }
                            }
                            CoverageCard("Attachment & conversation", "Placeholder lampiran & navigasi ke workspace chat") {
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    OutlinedButton(onClick = onOpenAttachment) {
                                        Icon(Icons.Default.AttachFile, contentDescription = null)
                                        Spacer(Modifier.width(6.dp))
                                        Text("Attachment demo")
                                    }
                                    Button(onClick = onJumpToChat) { Text("Buka Chat") }
                                }
                            }
                        }
                    }
                }
            }

            else -> {
                item {
                    CoverageCard("Progress & skeleton", "Determinate, indeterminate, dan placeholder skeleton") {
                        Text("Determinate progress (68%)", style = MaterialTheme.typography.labelMedium)
                        LinearProgressIndicator(progress = { 0.68f }, modifier = Modifier.fillMaxWidth())
                        Spacer(Modifier.height(6.dp))
                        Text("Indeterminate streaming", style = MaterialTheme.typography.labelMedium)
                        LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
                        Spacer(Modifier.height(8.dp))
                        repeat(3) { idx ->
                            Surface(
                                modifier = Modifier
                                    .fillMaxWidth(fraction = listOf(1f, 0.82f, 0.6f)[idx])
                                    .height(12.dp),
                                color = MaterialTheme.colorScheme.surfaceVariant,
                                shape = RoundedCornerShape(8.dp)
                            ) {}
                        }
                    }
                }
                item {
                    CoverageCard("Snackbar notification", "Non-blocking transient feedback") {
                        Button(onClick = { onNotify("Snackbar preview · aksi tetap lokal") }) {
                            Text("Tampilkan Snackbar")
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun StateGallery(
    activeState: SystemPreviewState,
    onStateSelect: (SystemPreviewState) -> Unit,
    onRetry: () -> Unit,
    onRestoreChat: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text(
            "System states",
            style = MaterialTheme.typography.headlineSmall,
            modifier = Modifier.semantics { heading() }
        )
        Text(
            "Uji Empty, Loading, Error, dan Offline secara interaktif.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )

        SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
            SystemPreviewState.entries.forEachIndexed { idx, state ->
                SegmentedButton(
                    shape = SegmentedButtonDefaults.itemShape(index = idx, count = SystemPreviewState.entries.size),
                    selected = activeState == state,
                    onClick = { onStateSelect(state) },
                    label = { Text(state.label, maxLines = 1, overflow = TextOverflow.Ellipsis) }
                )
            }
        }

        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Simulasi Offline aktif")
            Spacer(Modifier.weight(1f))
            Switch(
                checked = activeState == SystemPreviewState.OFFLINE,
                onCheckedChange = { checked ->
                    onStateSelect(if (checked) SystemPreviewState.OFFLINE else SystemPreviewState.EMPTY)
                }
            )
        }

        when (activeState) {
            SystemPreviewState.EMPTY -> StateCard(
                title = "Belum ada percakapan",
                description = "Mulai percakapan baru untuk melihat riwayat demo di sini.",
                action = "Buka contoh percakapan",
                onClick = onRestoreChat,
                icon = Icons.Default.ChatBubbleOutline
            )
            SystemPreviewState.LOADING -> CoverageCard(
                title = "Menyiapkan workspace…",
                subtitle = "Skeleton & progress placeholder tanpa mengklaim data sudah dimuat."
            ) {
                LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
                repeat(3) { idx ->
                    Surface(
                        modifier = Modifier
                            .fillMaxWidth(fraction = listOf(1f, 0.85f, 0.62f)[idx])
                            .height(14.dp),
                        color = MaterialTheme.colorScheme.surfaceVariant,
                        shape = RoundedCornerShape(8.dp)
                    ) {}
                }
            }
            SystemPreviewState.ERROR -> StateCard(
                title = "Terjadi kendala preview",
                description = "Simulasi error aktif. Draft pengguna tidak dihapus saat terjadi error.",
                action = "Coba lagi",
                onClick = onRetry,
                icon = Icons.Default.ErrorOutline
            )
            SystemPreviewState.OFFLINE -> StateCard(
                title = "Kamu sedang offline",
                description = "Simulasi offline aktif. Tidak ada sinkronisasi cloud atau panggilan AI.",
                action = "Periksa & pulihkan",
                onClick = onRetry,
                icon = Icons.Default.WifiOff
            )
        }
    }
}

@Composable
private fun CoverageCard(
    title: String,
    subtitle: String,
    content: @Composable ColumnScope.() -> Unit
) {
    ElevatedCard(modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(22.dp)) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            content()
        }
    }
}

@Composable
private fun StateCard(
    title: String,
    description: String,
    action: String,
    onClick: () -> Unit,
    icon: androidx.compose.ui.graphics.vector.ImageVector
) {
    ElevatedCard(shape = RoundedCornerShape(24.dp)) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = MaterialTheme.colorScheme.secondaryContainer,
                modifier = Modifier.size(64.dp)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(
                        imageVector = icon,
                        contentDescription = null,
                        modifier = Modifier.size(30.dp),
                        tint = MaterialTheme.colorScheme.onSecondaryContainer
                    )
                }
            }
            Text(title, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            Text(description, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Button(onClick = onClick, modifier = Modifier.minimumInteractiveComponentSize()) { Text(action) }
        }
    }
}
