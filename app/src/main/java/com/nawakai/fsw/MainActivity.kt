package com.nawakai.fsw

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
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
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.ArrowUpward
import androidx.compose.material.icons.outlined.AttachFile
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.ChatBubbleOutline
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.EditNote
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.outlined.Menu
import androidx.compose.material.icons.outlined.MoreVert
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.Stop
import androidx.compose.material.icons.outlined.ThumbDown
import androidx.compose.material.icons.outlined.ThumbUp
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.InputChip
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.OutlinedButton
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
import androidx.compose.material3.TextField
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.material3.rememberDrawerState
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        setContent {
            var themeMode by rememberSaveable { mutableStateOf(NawakThemeMode.LIGHT) }
            NawakTheme(themeMode = themeMode) {
                NawakAiPhase01Screen(
                    themeMode = themeMode,
                    onThemeModeChange = { themeMode = it }
                )
            }
        }
    }
}

@Composable
private fun NawakLauncherAvatar(
    size: Dp,
    cornerRadius: Dp = 12.dp,
    modifier: Modifier = Modifier
) {
    // Transparent foreground layer per PHASE-01-RESPONSIVE-LAUNCHER-TRANSPARENCY-REVIEW-001.md
    // Do not paint a black rectangle behind the official foreground mascot inside the app UI.
    Surface(
        modifier = modifier.size(size),
        shape = RoundedCornerShape(cornerRadius),
        color = Color.Transparent
    ) {
        Image(
            painter = painterResource(id = R.mipmap.ic_launcher_foreground),
            contentDescription = "Ikon resmi NawakAi Aurora Signature",
            contentScale = ContentScale.Fit,
            modifier = Modifier.fillMaxSize()
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun NawakAiPhase01Screen(
    themeMode: NawakThemeMode,
    onThemeModeChange: (NawakThemeMode) -> Unit
) {
    var destination by rememberSaveable { mutableStateOf(NawakDestination.CHAT) }
    var draft by rememberSaveable { mutableStateOf("") }
    var activeAttachment by remember { mutableStateOf<AttachmentDraft?>(null) }
    var messages by remember { mutableStateOf(NawakPreviewDefaults.initialMessages()) }
    var isStreaming by remember { mutableStateOf(false) }
    var isOffline by rememberSaveable { mutableStateOf(false) }
    var showErrorBanner by rememberSaveable { mutableStateOf(false) }
    var selectedSkills by remember { mutableStateOf(setOf("Research", "Summary")) }
    var showSkillsSheet by remember { mutableStateOf(false) }
    var showOverflowMenu by remember { mutableStateOf(false) }
    var showAboutDialog by remember { mutableStateOf(false) }
    var showAttachmentDialog by remember { mutableStateOf(false) }
    var selectedSettingsTab by rememberSaveable { mutableIntStateOf(0) }
    var previewSystemState by rememberSaveable { mutableStateOf(SystemPreviewState.EMPTY) }
    var simulatedLoadingButton by remember { mutableStateOf(false) }

    val drawerState = rememberDrawerState(initialValue = DrawerValue.Closed)
    val snackbarHostState = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    val clipboard = LocalClipboardManager.current
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val listState = rememberLazyListState()
    var streamingJob by remember { mutableStateOf<Job?>(null) }

    BackHandler(
        enabled = drawerState.isOpen || showSkillsSheet || showAttachmentDialog || showAboutDialog || destination != NawakDestination.CHAT
    ) {
        when {
            drawerState.isOpen -> scope.launch { drawerState.close() }
            showSkillsSheet -> showSkillsSheet = false
            showAttachmentDialog -> showAttachmentDialog = false
            showAboutDialog -> showAboutDialog = false
            destination != NawakDestination.CHAT -> destination = NawakDestination.CHAT
        }
    }

    fun showMessage(text: String) {
        scope.launch {
            snackbarHostState.currentSnackbarData?.dismiss()
            snackbarHostState.showSnackbar(text)
        }
    }

    fun startNewChat(clearToEmpty: Boolean = false) {
        streamingJob?.cancel()
        isStreaming = false
        messages = if (clearToEmpty) emptyList() else NawakPreviewDefaults.initialMessages()
        activeAttachment = null
        draft = ""
        destination = NawakDestination.CHAT
        scope.launch { drawerState.close() }
        showMessage(if (clearToEmpty) "Obrolan baru siap (lokal)" else "Percakapan contoh dimuat")
    }

    fun cancelStreaming() {
        streamingJob?.cancel()
        streamingJob = null
        isStreaming = false
        messages = messages.map { msg ->
            if (msg.isStreaming) {
                msg.copy(
                    isStreaming = false,
                    text = if (msg.text.isBlank()) "Respons dihentikan (preview lokal)." else "${msg.text} [Dihentikan]"
                )
            } else msg
        }
        showMessage("Simulasi streaming dihentikan")
    }

    fun triggerLocalSend(customPrompt: String? = null) {
        val textToSend = (customPrompt ?: draft).trim()
        if (textToSend.isEmpty()) return

        if (isOffline) {
            showErrorBanner = true
            showMessage("Offline: pesan tidak dapat dikirim pada mode offline.")
            return
        }

        val attachedForMessage = activeAttachment
        val userMsg = PreviewMessage(
            id = "u-${System.currentTimeMillis()}",
            role = MessageRole.USER,
            text = textToSend,
            timestamp = "Baru saja · Lokal",
            attachmentLabel = attachedForMessage?.fileName
        )
        val assistantId = "a-${System.currentTimeMillis() + 1}"
        val assistantPlaceholder = PreviewMessage(
            id = assistantId,
            role = MessageRole.ASSISTANT,
            text = "",
            timestamp = "Menyusun · Preview",
            isStreaming = true
        )

        messages = messages + userMsg + assistantPlaceholder
        if (customPrompt == null) draft = ""
        activeAttachment = null
        showErrorBanner = false
        destination = NawakDestination.CHAT
        isStreaming = true

        streamingJob?.cancel()
        streamingJob = scope.launch {
            drawerState.close()
            listState.animateScrollToItem((messages.size - 1).coerceAtLeast(0))
            val fullReply = buildSimulatedAssistantReply(textToSend, attachedForMessage)
            val chunks = fullReply.split(" ")
            val acc = StringBuilder()
            for (word in chunks) {
                delay(40)
                if (acc.isNotEmpty()) acc.append(' ')
                acc.append(word)
                val partial = acc.toString()
                messages = messages.map { m ->
                    if (m.id == assistantId) m.copy(text = partial) else m
                }
            }
            messages = messages.map { m ->
                if (m.id == assistantId) {
                    m.copy(
                        isStreaming = false,
                        timestamp = "Baru saja · NawakAi Preview",
                        steps = NawakPreviewDefaults.defaultLaunchSteps
                    )
                } else m
            }
            isStreaming = false
        }
    }

    fun retryAssistantMessage(msgId: String) {
        val idxMsg = messages.indexOfFirst { it.id == msgId }
        val priorPrompt = if (idxMsg > 0) messages[idxMsg - 1].text else "Bantu susun rencana peluncuran produk digital."
        messages = messages.map { m ->
            if (m.id == msgId) {
                m.copy(
                    hasError = false,
                    text = buildSimulatedAssistantReply(priorPrompt, null),
                    timestamp = "Diulang · NawakAi Preview",
                    steps = NawakPreviewDefaults.defaultLaunchSteps
                )
            } else m
        }
        showMessage("Respons lokal diulang")
    }

    @Composable
    fun NavigationMenuContent(
        modifier: Modifier = Modifier,
        headerSubtitle: String
    ) {
        Column(
            modifier = modifier
                .fillMaxHeight()
                .padding(horizontal = 16.dp, vertical = 18.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.padding(horizontal = 4.dp, vertical = 4.dp)
            ) {
                NawakLauncherAvatar(size = 38.dp, cornerRadius = 10.dp)
                Column {
                    Text(
                        text = "NawakAi",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = headerSubtitle,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }

            // Gemini-style pill "Percakapan baru"
            Button(
                onClick = { startNewChat(clearToEmpty = true) },
                shape = CircleShape,
                colors = ButtonDefaults.buttonColors(
                    containerColor = MaterialTheme.colorScheme.primary,
                    contentColor = MaterialTheme.colorScheme.onPrimary
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .minimumInteractiveComponentSize()
            ) {
                Icon(Icons.Outlined.EditNote, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text("Percakapan baru", fontWeight = FontWeight.SemiBold)
            }

            Spacer(Modifier.height(4.dp))

            val drawerDestinations = listOf(
                NawakDestination.CHAT to Icons.Outlined.ChatBubbleOutline,
                NawakDestination.EXPLORE_SKILLS to Icons.Outlined.AutoAwesome,
                NawakDestination.HISTORY to Icons.Outlined.History,
                NawakDestination.SETTINGS to Icons.Outlined.Settings
            )
            drawerDestinations.forEach { (item, icon) ->
                val selected = destination == item
                Surface(
                    onClick = {
                        destination = item
                        scope.launch { drawerState.close() }
                    },
                    shape = CircleShape,
                    color = if (selected) MaterialTheme.colorScheme.surfaceContainerLowest else Color.Transparent,
                    modifier = Modifier
                        .fillMaxWidth()
                        .minimumInteractiveComponentSize()
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Icon(
                            imageVector = icon,
                            contentDescription = null,
                            tint = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.size(19.dp)
                        )
                        Text(
                            text = if (item == NawakDestination.CHAT) "Obrolan" else item.label,
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium,
                            color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
            }

            HorizontalDivider(modifier = Modifier.padding(vertical = 6.dp))

            Text(
                text = "Semua",
                style = MaterialTheme.typography.labelMedium,
                fontWeight = FontWeight.SemiBold,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(horizontal = 12.dp)
            )

            Column(
                modifier = Modifier
                    .weight(1f)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(2.dp)
            ) {
                NawakPreviewDefaults.recentConversations.forEach { conv ->
                    Surface(
                        onClick = {
                            if (conv.id == "hist-3") {
                                startNewChat(clearToEmpty = false)
                            } else {
                                triggerLocalSend("Ringkas topik: ${conv.title}")
                            }
                        },
                        shape = CircleShape,
                        color = Color.Transparent,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = conv.title,
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurface,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                        )
                    }
                }
            }

            HorizontalDivider()

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 4.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.weight(1f)
                ) {
                    Surface(
                        shape = CircleShape,
                        color = MaterialTheme.colorScheme.primaryContainer,
                        modifier = Modifier.size(32.dp)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Text(
                                text = "I",
                                style = MaterialTheme.typography.labelLarge,
                                fontWeight = FontWeight.Bold,
                                color = MaterialTheme.colorScheme.onPrimaryContainer
                            )
                        }
                    }
                    Column {
                        Text(
                            text = "itsmefsw",
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.SemiBold
                        )
                        Text(
                            text = "Phase 01 Preview",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
                IconButton(
                    onClick = {
                        val nextMode = if (themeMode == NawakThemeMode.DARK) NawakThemeMode.LIGHT else NawakThemeMode.DARK
                        onThemeModeChange(nextMode)
                    }
                ) {
                    Icon(
                        imageVector = if (themeMode == NawakThemeMode.DARK) Icons.Outlined.LightMode else Icons.Outlined.DarkMode,
                        contentDescription = "Ganti tema"
                    )
                }
            }
        }
    }

    BoxWithConstraints(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.surface)
    ) {
        val availableWidthDp = maxWidth.value.toInt()
        val windowSizeClass = classifyWindowWidthDp(maxWidth.value)
        val isCompact = windowSizeClass == NawakWindowSizeClass.COMPACT
        val isExpanded = windowSizeClass == NawakWindowSizeClass.EXPANDED

        ModalNavigationDrawer(
            drawerState = drawerState,
            gesturesEnabled = isCompact,
            drawerContent = {
                ModalDrawerSheet(
                    drawerContainerColor = MaterialTheme.colorScheme.surfaceContainerLow,
                    modifier = Modifier.width(296.dp)
                ) {
                    NavigationMenuContent(
                        modifier = Modifier.statusBarsPadding().navigationBarsPadding(),
                        headerSubtitle = "Aurora Signature"
                    )
                }
            }
        ) {
            Scaffold(
                modifier = Modifier.fillMaxSize(),
                containerColor = MaterialTheme.colorScheme.surface,
                snackbarHost = { SnackbarHost(hostState = snackbarHostState) }
            ) { innerPadding ->
                Row(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding)
                ) {
                    // Persistent rounded rail on Tablet & Desktop matching Mockup 1
                    if (!isCompact) {
                        Surface(
                            modifier = Modifier
                                .padding(start = 12.dp, top = 12.dp, bottom = 12.dp)
                                .width(if (isExpanded) 268.dp else 232.dp)
                                .fillMaxHeight()
                                .statusBarsPadding(),
                            shape = RoundedCornerShape(24.dp),
                            color = MaterialTheme.colorScheme.surfaceContainerLow,
                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                        ) {
                            NavigationMenuContent(
                                headerSubtitle = "${windowSizeClass.label} ($availableWidthDp dp)"
                            )
                        }
                    }

                    // Clean Main Chat & Workspace Canvas (Gemini-style uncluttered header & chat)
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxHeight(),
                        contentAlignment = Alignment.TopCenter
                    ) {
                        Column(
                            modifier = Modifier
                                .fillMaxHeight()
                                .widthIn(max = windowSizeClass.maxContentWidthDp.dp)
                                .padding(horizontal = if (isCompact) 14.dp else 24.dp)
                        ) {
                            // Minimalist Top App Bar (Menu slide toggle + Transparent NawakAi Mascot + Skills + Overflow)
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(top = 6.dp, bottom = 4.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    if (isCompact) {
                                        IconButton(onClick = { scope.launch { drawerState.open() } }) {
                                            Icon(Icons.Outlined.Menu, contentDescription = "Buka menu geser")
                                        }
                                    }
                                    NawakLauncherAvatar(size = 30.dp, cornerRadius = 8.dp)
                                    Text(
                                        text = when (destination) {
                                            NawakDestination.CHAT -> "NawakAi"
                                            else -> destination.label
                                        },
                                        style = MaterialTheme.typography.titleMedium,
                                        fontWeight = FontWeight.Bold,
                                        modifier = Modifier.semantics { heading() }
                                    )
                                    Surface(
                                        shape = CircleShape,
                                        color = MaterialTheme.colorScheme.secondaryContainer.copy(alpha = 0.65f)
                                    ) {
                                        Text(
                                            text = "Aurora",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = MaterialTheme.colorScheme.onSecondaryContainer,
                                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                                        )
                                    }
                                }

                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(2.dp)
                                ) {
                                    IconButton(onClick = { showSkillsSheet = true }) {
                                        Icon(Icons.Outlined.Tune, contentDescription = "Buka skill preview")
                                    }
                                    IconButton(onClick = { startNewChat(clearToEmpty = true) }) {
                                        Icon(Icons.Outlined.EditNote, contentDescription = "Percakapan baru")
                                    }
                                    Box {
                                        IconButton(onClick = { showOverflowMenu = true }) {
                                            Icon(Icons.Outlined.MoreVert, contentDescription = "Menu lainnya")
                                        }
                                        OverflowMenuContent(
                                            expanded = showOverflowMenu,
                                            onDismiss = { showOverflowMenu = false },
                                            onNewChat = {
                                                showOverflowMenu = false
                                                startNewChat(clearToEmpty = false)
                                            },
                                            onOpenSkills = {
                                                showOverflowMenu = false
                                                showSkillsSheet = true
                                            },
                                            onClearChat = {
                                                showOverflowMenu = false
                                                messages = emptyList()
                                                showMessage("Percakapan preview dibersihkan")
                                            },
                                            onShowAbout = {
                                                showOverflowMenu = false
                                                showAboutDialog = true
                                            }
                                        )
                                    }
                                }
                            }

                            if (isOffline) {
                                StatusBanner(
                                    text = "Offline preview — pesan tetap lokal tanpa sinkronisasi cloud.",
                                    isError = false,
                                    actionLabel = "Online",
                                    onAction = { isOffline = false }
                                )
                            }
                            if (showErrorBanner) {
                                StatusBanner(
                                    text = "Simulasi error aktif — draf pesan tetap tersimpan.",
                                    isError = true,
                                    actionLabel = "Coba lagi",
                                    onAction = {
                                        showErrorBanner = false
                                        isOffline = false
                                        showMessage("State pulih (lokal)")
                                    }
                                )
                            }

                            when (destination) {
                                NawakDestination.CHAT -> {
                                    ChatWorkspaceView(
                                        messages = messages,
                                        draft = draft,
                                        activeAttachment = activeAttachment,
                                        isStreaming = isStreaming,
                                        listState = listState,
                                        onDraftChange = { draft = it },
                                        onSend = { triggerLocalSend() },
                                        onStarterSelect = { triggerLocalSend(it) },
                                        onStopStreaming = { cancelStreaming() },
                                        onOpenAttachmentDialog = { showAttachmentDialog = true },
                                        onRemoveAttachment = { activeAttachment = null },
                                        onCopyMessage = { text ->
                                            clipboard.setText(AnnotatedString(text))
                                            showMessage("Teks disalin ke clipboard")
                                        },
                                        onRetryMessage = { msgId -> retryAssistantMessage(msgId) },
                                        onFeedbackChange = { msgId, feedback ->
                                            messages = messages.map { m ->
                                                if (m.id == msgId) m.copy(feedback = feedback) else m
                                            }
                                        },
                                        onRestoreInitial = { startNewChat(clearToEmpty = false) },
                                        onOpenSkills = { showSkillsSheet = true },
                                        onOpenHistory = { destination = NawakDestination.HISTORY }
                                    )
                                }

                                NawakDestination.EXPLORE_SKILLS -> {
                                    ExploreSkillsView(
                                        selectedSkills = selectedSkills,
                                        onToggleSkill = { skill ->
                                            selectedSkills = if (skill in selectedSkills) selectedSkills - skill else selectedSkills + skill
                                        },
                                        onApplyPrompt = { prompt -> triggerLocalSend(prompt) },
                                        onOpenSheet = { showSkillsSheet = true }
                                    )
                                }

                                NawakDestination.HISTORY -> {
                                    HistoryWorkspaceView(
                                        onOpenConversation = { title ->
                                            destination = NawakDestination.CHAT
                                            showMessage("Membuka preview: $title")
                                        },
                                        onStartNewChat = { startNewChat(clearToEmpty = false) }
                                    )
                                }

                                NawakDestination.SETTINGS -> {
                                    SettingsAndGalleryView(
                                        themeMode = themeMode,
                                        onThemeModeChange = onThemeModeChange,
                                        isOffline = isOffline,
                                        onOfflineToggle = { isOffline = it },
                                        showErrorBanner = showErrorBanner,
                                        onErrorToggle = { showErrorBanner = it },
                                        selectedTab = selectedSettingsTab,
                                        onTabSelect = { selectedSettingsTab = it },
                                        previewState = previewSystemState,
                                        onPreviewStateChange = { previewSystemState = it },
                                        simulatedLoadingButton = simulatedLoadingButton,
                                        onTriggerLoading = {
                                            scope.launch {
                                                simulatedLoadingButton = true
                                                delay(900)
                                                simulatedLoadingButton = false
                                                showMessage("Simulasi loading selesai")
                                            }
                                        },
                                        onOpenDialog = { showAboutDialog = true },
                                        onShowSnackbar = { showMessage("Snackbar preview Aurora Signature aktif") },
                                        isTwoColumn = !isCompact
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showSkillsSheet) {
        ModalBottomSheet(
            onDismissRequest = { showSkillsSheet = false },
            sheetState = sheetState
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .navigationBarsPadding()
                    .padding(horizontal = 20.dp, vertical = 8.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(
                    text = "Explore skills (Preview lokal)",
                    style = MaterialTheme.typography.titleLarge,
                    modifier = Modifier.semantics { heading() }
                )
                Text(
                    text = "Pilih skill preview UI Phase 01 tanpa eksekusi agent atau jaringan.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    NawakPreviewDefaults.sampleSkills.forEach { skill ->
                        FilterChip(
                            selected = skill in selectedSkills,
                            onClick = {
                                selectedSkills = if (skill in selectedSkills) {
                                    selectedSkills - skill
                                } else {
                                    selectedSkills + skill
                                }
                            },
                            label = { Text(skill) }
                        )
                    }
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.End
                ) {
                    Button(
                        onClick = {
                            showSkillsSheet = false
                            showMessage("Skill aktif: ${selectedSkills.joinToString().ifEmpty { "None" }}")
                        }
                    ) {
                        Text("Selesai")
                    }
                }
            }
        }
    }

    if (showAttachmentDialog) {
        AlertDialog(
            onDismissRequest = { showAttachmentDialog = false },
            title = { Text("Attachment placeholder") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        "Preview saja — tidak mengunggah berkas atau mengirim ke backend.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    NawakPreviewDefaults.sampleAttachments.forEach { sample ->
                        OutlinedButton(
                            onClick = {
                                activeAttachment = sample
                                showAttachmentDialog = false
                                showMessage("Lampiran placeholder dipilih: ${sample.fileName}")
                            },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Icon(Icons.Outlined.AttachFile, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(8.dp))
                            Text("${sample.fileName} (${sample.sizeLabel})")
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = { showAttachmentDialog = false }) {
                    Text("Tutup")
                }
            }
        )
    }

    if (showAboutDialog) {
        AlertDialog(
            onDismissRequest = { showAboutDialog = false },
            title = { Text("Preview Phase 01 — NawakAi") },
            text = {
                Text(
                    "Build fondasi UI Phase 01 berbasis palet Aurora Signature serta paket ikon resmi com.nawakai.fsw. Belum terhubung ke Gemini API, database, atau Phase 02."
                )
            },
            confirmButton = {
                TextButton(onClick = { showAboutDialog = false }) {
                    Text("Tutup")
                }
            }
        )
    }
}

@Composable
private fun OverflowMenuContent(
    expanded: Boolean,
    onDismiss: () -> Unit,
    onNewChat: () -> Unit,
    onOpenSkills: () -> Unit,
    onClearChat: () -> Unit,
    onShowAbout: () -> Unit
) {
    DropdownMenu(expanded = expanded, onDismissRequest = onDismiss) {
        DropdownMenuItem(text = { Text("New chat") }, onClick = onNewChat)
        DropdownMenuItem(text = { Text("Explore skills") }, onClick = onOpenSkills)
        DropdownMenuItem(text = { Text("Clear preview chat") }, onClick = onClearChat)
        DropdownMenuItem(text = { Text("Tentang Phase 01") }, onClick = onShowAbout)
    }
}

@Composable
private fun StatusBanner(
    text: String,
    isError: Boolean,
    actionLabel: String,
    onAction: () -> Unit
) {
    val bg = if (isError) MaterialTheme.colorScheme.errorContainer else MaterialTheme.colorScheme.tertiaryContainer
    val fg = if (isError) MaterialTheme.colorScheme.onErrorContainer else MaterialTheme.colorScheme.onTertiaryContainer

    Surface(
        shape = RoundedCornerShape(14.dp),
        color = bg,
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 4.dp)
            .semantics { liveRegion = LiveRegionMode.Polite }
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Text(
                text = text,
                style = MaterialTheme.typography.bodySmall,
                color = fg,
                modifier = Modifier.weight(1f)
            )
            TextButton(onClick = onAction) {
                Text(actionLabel, color = fg, fontWeight = FontWeight.SemiBold)
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ColumnScope.ChatWorkspaceView(
    messages: List<PreviewMessage>,
    draft: String,
    activeAttachment: AttachmentDraft?,
    isStreaming: Boolean,
    listState: androidx.compose.foundation.lazy.LazyListState,
    onDraftChange: (String) -> Unit,
    onSend: () -> Unit,
    onStarterSelect: (String) -> Unit,
    onStopStreaming: () -> Unit,
    onOpenAttachmentDialog: () -> Unit,
    onRemoveAttachment: () -> Unit,
    onCopyMessage: (String) -> Unit,
    onRetryMessage: (String) -> Unit,
    onFeedbackChange: (String, MessageFeedback) -> Unit,
    onRestoreInitial: () -> Unit,
    onOpenSkills: () -> Unit,
    onOpenHistory: () -> Unit
) {
    LazyColumn(
        state = listState,
        modifier = Modifier
            .weight(1f)
            .fillMaxWidth(),
        contentPadding = PaddingValues(vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item(key = "hero-greeting") {
            Column(
                modifier = Modifier.widthIn(max = 720.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                Text(
                    text = "Selamat datang kembali",
                    style = MaterialTheme.typography.headlineSmall,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.semantics { heading() }
                )
                Text(
                    text = "Ada yang bisa kita kerjakan hari ini?",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }

        if (messages.isEmpty()) {
            item(key = "empty-state-hub") {
                Column(
                    modifier = Modifier.widthIn(max = 720.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    NawakPreviewDefaults.starterCards.forEach { card ->
                        Surface(
                            onClick = { onStarterSelect(card.prompt) },
                            shape = RoundedCornerShape(24.dp),
                            color = if (card.isSkyAccent) {
                                MaterialTheme.colorScheme.tertiaryContainer.copy(alpha = 0.6f)
                            } else {
                                MaterialTheme.colorScheme.secondaryContainer.copy(alpha = 0.7f)
                            },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(
                                modifier = Modifier.padding(18.dp),
                                verticalArrangement = Arrangement.spacedBy(4.dp)
                            ) {
                                Text(
                                    text = card.title,
                                    style = MaterialTheme.typography.titleMedium,
                                    fontWeight = FontWeight.SemiBold
                                )
                                Text(
                                    text = card.subtitle,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                    }

                    OutlinedButton(
                        onClick = onRestoreInitial,
                        shape = CircleShape
                    ) {
                        Text("Muat contoh percakapan")
                    }
                }
            }
        } else {
            items(messages, key = { it.id }) { msg ->
                var itemMenuOpen by remember { mutableStateOf(false) }

                if (msg.role == MessageRole.USER) {
                    // Gemini-style ultra-rounded pill chat bubble
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.End
                    ) {
                        Surface(
                            shape = RoundedCornerShape(
                                topStart = 24.dp,
                                topEnd = 24.dp,
                                bottomStart = 24.dp,
                                bottomEnd = 6.dp
                            ),
                            color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.58f),
                            modifier = Modifier.widthIn(max = 520.dp)
                        ) {
                            Column(
                                modifier = Modifier.padding(horizontal = 18.dp, vertical = 12.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                msg.attachmentLabel?.let { label ->
                                    Text(
                                        text = "Lampiran: $label",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                }
                                Text(
                                    text = msg.text,
                                    style = MaterialTheme.typography.bodyLarge,
                                    color = MaterialTheme.colorScheme.onSurface
                                )
                            }
                        }
                    }
                } else {
                    // Clean open Gemini-style assistant response + Mockup 1 rounded step cards
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .widthIn(max = 720.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            NawakLauncherAvatar(size = 28.dp, cornerRadius = 8.dp)
                            Text(
                                text = "NawakAi",
                                style = MaterialTheme.typography.labelLarge,
                                fontWeight = FontWeight.Bold
                            )
                            if (msg.isStreaming) {
                                CircularProgressIndicator(modifier = Modifier.size(14.dp), strokeWidth = 2.dp)
                            }
                        }

                        if (msg.isStreaming) {
                            LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
                        }

                        Text(
                            text = if (msg.text.isEmpty() && msg.isStreaming) "Menyusun rencana..." else msg.text,
                            style = MaterialTheme.typography.bodyLarge
                        )

                        msg.steps.forEach { step ->
                            Surface(
                                shape = RoundedCornerShape(20.dp),
                                color = MaterialTheme.colorScheme.surfaceContainerLow,
                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Column(
                                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp),
                                    verticalArrangement = Arrangement.spacedBy(2.dp)
                                ) {
                                    Text(
                                        text = "${step.number} ${step.title}",
                                        style = MaterialTheme.typography.titleSmall,
                                        fontWeight = FontWeight.SemiBold,
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                    Text(
                                        text = step.subtitle,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                            }
                        }

                        if (!msg.isStreaming) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(2.dp)
                            ) {
                                IconButton(onClick = { onCopyMessage(msg.text) }) {
                                    Icon(Icons.Outlined.ContentCopy, contentDescription = "Salin pesan", modifier = Modifier.size(18.dp))
                                }
                                IconButton(onClick = { onRetryMessage(msg.id) }) {
                                    Icon(Icons.Outlined.Refresh, contentDescription = "Ulangi pesan", modifier = Modifier.size(18.dp))
                                }
                                IconButton(onClick = {
                                    val next = if (msg.feedback == MessageFeedback.HELPFUL) MessageFeedback.NONE else MessageFeedback.HELPFUL
                                    onFeedbackChange(msg.id, next)
                                }) {
                                    Icon(
                                        Icons.Outlined.ThumbUp,
                                        contentDescription = "Respons membantu",
                                        tint = if (msg.feedback == MessageFeedback.HELPFUL) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                                        modifier = Modifier.size(18.dp)
                                    )
                                }
                                IconButton(onClick = {
                                    val next = if (msg.feedback == MessageFeedback.NEEDS_WORK) MessageFeedback.NONE else MessageFeedback.NEEDS_WORK
                                    onFeedbackChange(msg.id, next)
                                }) {
                                    Icon(
                                        Icons.Outlined.ThumbDown,
                                        contentDescription = "Perlu perbaikan",
                                        tint = if (msg.feedback == MessageFeedback.NEEDS_WORK) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurfaceVariant,
                                        modifier = Modifier.size(18.dp)
                                    )
                                }
                                Box {
                                    IconButton(onClick = { itemMenuOpen = true }) {
                                        Icon(Icons.Outlined.MoreVert, contentDescription = "Aksi lainnya", modifier = Modifier.size(18.dp))
                                    }
                                    DropdownMenu(
                                        expanded = itemMenuOpen,
                                        onDismissRequest = { itemMenuOpen = false }
                                    ) {
                                        DropdownMenuItem(
                                            text = { Text("Salin teks") },
                                            onClick = {
                                                itemMenuOpen = false
                                                onCopyMessage(msg.text)
                                            }
                                        )
                                        DropdownMenuItem(
                                            text = { Text("Ulangi simulasi") },
                                            onClick = {
                                                itemMenuOpen = false
                                                onRetryMessage(msg.id)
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
    }

    // Subtle Gemini-style mode pills ("Obrolan", "Skills", "History") above floating pill composer
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .widthIn(max = 720.dp)
            .imePadding()
            .padding(bottom = 10.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Surface(
                shape = CircleShape,
                color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.65f)
            ) {
                Text(
                    text = "Obrolan",
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.SemiBold,
                    color = MaterialTheme.colorScheme.onPrimaryContainer,
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp)
                )
            }
            Surface(
                onClick = onOpenSkills,
                shape = CircleShape,
                color = MaterialTheme.colorScheme.surfaceContainerLow
            ) {
                Text(
                    text = "Skills",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp)
                )
            }
            Surface(
                onClick = onOpenHistory,
                shape = CircleShape,
                color = MaterialTheme.colorScheme.surfaceContainerLow
            ) {
                Text(
                    text = "History",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp)
                )
            }
        }

        // Gemini-style Floating Ultra-Rounded Pill Composer (borderless TextField + Circular ↑ button)
        Surface(
            shape = RoundedCornerShape(28.dp),
            color = MaterialTheme.colorScheme.surfaceContainerLow,
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(
                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                if (activeAttachment != null) {
                    FlowRow(modifier = Modifier.padding(horizontal = 4.dp)) {
                        InputChip(
                            selected = true,
                            onClick = onRemoveAttachment,
                            label = { Text("${activeAttachment.fileName} (preview)") },
                            trailingIcon = {
                                Icon(Icons.Outlined.Close, contentDescription = "Hapus lampiran", modifier = Modifier.size(16.dp))
                            }
                        )
                    }
                }

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    IconButton(onClick = onOpenAttachmentDialog) {
                        Icon(Icons.Outlined.AttachFile, contentDescription = "Tambah lampiran placeholder")
                    }

                    TextField(
                        value = draft,
                        onValueChange = onDraftChange,
                        placeholder = { Text("Tulis pesan untuk NawakAi...") },
                        maxLines = 4,
                        colors = TextFieldDefaults.colors(
                            focusedContainerColor = Color.Transparent,
                            unfocusedContainerColor = Color.Transparent,
                            disabledContainerColor = Color.Transparent,
                            focusedIndicatorColor = Color.Transparent,
                            unfocusedIndicatorColor = Color.Transparent,
                            disabledIndicatorColor = Color.Transparent
                        ),
                        modifier = Modifier.weight(1f)
                    )

                    if (isStreaming) {
                        Surface(
                            onClick = onStopStreaming,
                            shape = CircleShape,
                            color = MaterialTheme.colorScheme.errorContainer,
                            modifier = Modifier.minimumInteractiveComponentSize()
                        ) {
                            Box(
                                modifier = Modifier.size(42.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(
                                    Icons.Outlined.Stop,
                                    contentDescription = "Hentikan simulasi streaming",
                                    tint = MaterialTheme.colorScheme.onErrorContainer
                                )
                            }
                        }
                    } else {
                        val canSend = draft.isNotBlank()
                        Surface(
                            onClick = { if (canSend) onSend() },
                            enabled = canSend,
                            shape = CircleShape,
                            color = if (canSend) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceContainerHigh,
                            modifier = Modifier.minimumInteractiveComponentSize()
                        ) {
                            Box(
                                modifier = Modifier.size(42.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(
                                    Icons.Outlined.ArrowUpward,
                                    contentDescription = "Kirim pesan lokal",
                                    tint = if (canSend) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ExploreSkillsView(
    selectedSkills: Set<String>,
    onToggleSkill: (String) -> Unit,
    onApplyPrompt: (String) -> Unit,
    onOpenSheet: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text(
            text = "Template & Skill Cepat",
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.Bold,
            modifier = Modifier.semantics { heading() }
        )

        NawakPreviewDefaults.starterCards.forEach { card ->
            Surface(
                onClick = { onApplyPrompt(card.prompt) },
                shape = RoundedCornerShape(18.dp),
                color = if (card.isSkyAccent) {
                    MaterialTheme.colorScheme.tertiaryContainer.copy(alpha = 0.55f)
                } else {
                    MaterialTheme.colorScheme.secondaryContainer.copy(alpha = 0.65f)
                },
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Text(card.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                    Text(card.subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }

        Surface(
            shape = RoundedCornerShape(18.dp),
            color = MaterialTheme.colorScheme.surfaceContainerLow,
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text("Skill Preview Aktif", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    NawakPreviewDefaults.sampleSkills.forEach { skill ->
                        FilterChip(
                            selected = skill in selectedSkills,
                            onClick = { onToggleSkill(skill) },
                            label = { Text(skill) }
                        )
                    }
                    FilterChip(
                        selected = false,
                        enabled = false,
                        onClick = {},
                        label = { Text("Cloud Sync (Phase 02)") }
                    )
                }
                OutlinedButton(onClick = onOpenSheet) {
                    Text("Buka ModalBottomSheet Skills")
                }
            }
        }
    }
}

@Composable
private fun HistoryWorkspaceView(
    onOpenConversation: (String) -> Unit,
    onStartNewChat: () -> Unit
) {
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
            Text(
                text = "Recent conversations",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
                modifier = Modifier.semantics { heading() }
            )
            FilledTonalButton(onClick = onStartNewChat) {
                Icon(Icons.Outlined.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(6.dp))
                Text("New chat")
            }
        }

        NawakPreviewDefaults.recentConversations.forEach { item ->
            Surface(
                onClick = { onOpenConversation(item.title) },
                shape = RoundedCornerShape(16.dp),
                color = MaterialTheme.colorScheme.surfaceContainerLow,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Text(item.title, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
                    Text(
                        "${item.category} · ${item.updatedAt}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
private fun SettingsAndGalleryView(
    themeMode: NawakThemeMode,
    onThemeModeChange: (NawakThemeMode) -> Unit,
    isOffline: Boolean,
    onOfflineToggle: (Boolean) -> Unit,
    showErrorBanner: Boolean,
    onErrorToggle: (Boolean) -> Unit,
    selectedTab: Int,
    onTabSelect: (Int) -> Unit,
    previewState: SystemPreviewState,
    onPreviewStateChange: (SystemPreviewState) -> Unit,
    simulatedLoadingButton: Boolean,
    onTriggerLoading: () -> Unit,
    onOpenDialog: () -> Unit,
    onShowSnackbar: () -> Unit,
    isTwoColumn: Boolean
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
            NawakThemeMode.entries.forEachIndexed { index, mode ->
                SegmentedButton(
                    selected = themeMode == mode,
                    onClick = { onThemeModeChange(mode) },
                    shape = SegmentedButtonDefaults.itemShape(index, NawakThemeMode.entries.size),
                    label = { Text(mode.label, maxLines = 1, overflow = TextOverflow.Ellipsis) }
                )
            }
        }

        PrimaryTabRow(selectedTabIndex = selectedTab) {
            listOf("Controls", "States", "Tokens").forEachIndexed { index, title ->
                Tab(
                    selected = selectedTab == index,
                    onClick = { onTabSelect(index) },
                    text = { Text(title, maxLines = 1, overflow = TextOverflow.Ellipsis) }
                )
            }
        }

        when (selectedTab) {
            0 -> {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Surface(
                        shape = RoundedCornerShape(18.dp),
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                        modifier = Modifier.weight(1f)
                    ) {
                        Column(
                            modifier = Modifier.padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Text("Actions & Dialogs", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
                            Button(onClick = onTriggerLoading, enabled = !simulatedLoadingButton) {
                                if (simulatedLoadingButton) {
                                    CircularProgressIndicator(modifier = Modifier.size(16.dp), strokeWidth = 2.dp)
                                    Spacer(Modifier.width(8.dp))
                                }
                                Text(if (simulatedLoadingButton) "Loading..." else "Simulasi Loading")
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                FilledTonalButton(onClick = onOpenDialog) { Text("Dialog") }
                                OutlinedButton(onClick = onShowSnackbar) { Text("Snackbar") }
                            }
                        }
                    }

                    if (isTwoColumn) {
                        Surface(
                            shape = RoundedCornerShape(18.dp),
                            color = MaterialTheme.colorScheme.surfaceContainerLow,
                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                            modifier = Modifier.weight(1f)
                        ) {
                            Column(
                                modifier = Modifier.padding(16.dp),
                                verticalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Text("Quick Switches", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text("Offline Mode")
                                    Switch(checked = isOffline, onCheckedChange = onOfflineToggle)
                                }
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text("Error Banner")
                                    Switch(checked = showErrorBanner, onCheckedChange = onErrorToggle)
                                }
                            }
                        }
                    }
                }
            }

            1 -> {
                SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                    SystemPreviewState.entries.forEachIndexed { index, item ->
                        SegmentedButton(
                            selected = previewState == item,
                            onClick = { onPreviewStateChange(item) },
                            shape = SegmentedButtonDefaults.itemShape(index, SystemPreviewState.entries.size),
                            label = { Text(item.label, maxLines = 1) }
                        )
                    }
                }
                Surface(
                    shape = RoundedCornerShape(18.dp),
                    color = MaterialTheme.colorScheme.surfaceContainerLow,
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        when (previewState) {
                            SystemPreviewState.EMPTY -> Text("Empty State: siap memilih prompt awal secara lokal.")
                            SystemPreviewState.LOADING -> {
                                Text("Skeleton & Progress State")
                                LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth(0.75f)
                                        .height(14.dp)
                                        .clip(RoundedCornerShape(8.dp))
                                        .background(MaterialTheme.colorScheme.surfaceContainerHighest)
                                )
                            }
                            SystemPreviewState.ERROR -> {
                                Text("Error State: koneksi preview gagal (simulasi lokal).", color = MaterialTheme.colorScheme.error)
                            }
                            SystemPreviewState.OFFLINE -> {
                                Text("Offline State: perubahan tetap disimpan di memori preview.")
                            }
                        }
                    }
                }
            }

            else -> {
                Surface(
                    shape = RoundedCornerShape(18.dp),
                    color = MaterialTheme.colorScheme.surfaceContainerLow,
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Text("Aurora Signature Tokens + Official Launcher", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
                        HorizontalDivider()
                        Text(
                            "Primary #B83280 · Pearl #FAF5FF · Ink #181622 · Sky #0284C7 · Official Adaptive Mipmaps Active (129 resources)",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        AssistChip(
                            onClick = onOpenDialog,
                            label = { Text("com.nawakai.fsw · Phase 01 Preview") }
                        )
                    }
                }
            }
        }
    }
}
