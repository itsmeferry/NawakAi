@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)

package com.nawakai.fsw.ui

import android.Manifest
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.Send
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.AttachFile
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.BookmarkBorder
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.Image
import androidx.compose.material.icons.outlined.Layers
import androidx.compose.material.icons.outlined.Mic
import androidx.compose.material.icons.outlined.MoreHoriz
import androidx.compose.material.icons.outlined.MoreVert
import androidx.compose.material.icons.outlined.PushPin
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Stop
import androidx.compose.material.icons.outlined.ThumbDown
import androidx.compose.material.icons.outlined.ThumbUp
import androidx.compose.material.icons.outlined.VolumeUp
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.nawakai.fsw.data.ArtifactSummary
import com.nawakai.fsw.data.AttachmentItem
import com.nawakai.fsw.data.Conversation
import com.nawakai.fsw.data.LibraryItem
import com.nawakai.fsw.data.NawakDemoSeed
import com.nawakai.fsw.data.NawakRecommendationEngine
import com.nawakai.fsw.data.NawakUserPrefs
import com.nawakai.fsw.data.SkillItem
import com.nawakai.fsw.data.StudioProject
import com.nawakai.fsw.peripherals.NawakFileHelper
import com.nawakai.fsw.peripherals.NawakPermissionHelper
import com.nawakai.fsw.peripherals.NawakSpeechController
import com.nawakai.fsw.ui.components.NawakAppIcon
import com.nawakai.fsw.ui.components.NawakCodeBlockCard
import com.nawakai.fsw.ui.components.NawakSurfaceCard
import com.nawakai.fsw.ui.theme.LocalNawakColors
import kotlin.random.Random

@Composable
fun ChatScreen(
    prefs: NawakUserPrefs,
    activeConversation: Conversation?,
    allConversations: List<Conversation>,
    projects: List<StudioProject>,
    library: List<LibraryItem>,
    draftText: String,
    onDraftChange: (String) -> Unit,
    isGenerating: Boolean,
    speakingMessageId: String?,
    speechController: NawakSpeechController,
    onBack: () -> Unit,
    onNewChat: () -> Unit,
    onOpenVoice: () -> Unit,
    onOpenSkills: () -> Unit,
    onTogglePin: (String) -> Unit,
    onSendMessage: (text: String, attachments: List<AttachmentItem>, simulateError: Boolean, candidateId: String?) -> Unit,
    onStopGenerating: () -> Unit,
    onRetryLast: (String) -> Unit,
    onRegenerate: (String, String) -> Unit,
    onFeedback: (String, String, String?) -> Unit,
    onEscalateToStudio: (String) -> Unit,
    onPreviewArtifact: (ArtifactSummary) -> Unit,
    onShowToast: (String) -> Unit
) {
    val cs = MaterialTheme.colorScheme
    val ext = LocalNawakColors.current
    val ctx = LocalContext.current
    val clipboard = LocalClipboardManager.current

    var attachMenuOpen by remember { mutableStateOf(false) }
    var sampleSheetOpen by remember { mutableStateOf(false) }
    var librarySheetOpen by remember { mutableStateOf(false) }
    var topMenuOpen by remember { mutableStateOf(false) }
    var simulateErrorMode by remember { mutableStateOf(false) }
    var openMessageMenuId by remember { mutableStateOf<String?>(null) }
    var composerMultiLine by remember { mutableStateOf(false) }
    var isDictating by remember { mutableStateOf(false) }
    val pendingAttachments = remember { mutableStateListOf<AttachmentItem>() }

    // Auto-scramble every time empty screen opens
    val emptyKey = activeConversation?.id ?: "empty"
    val scrambleSeed = remember(emptyKey) { Random.nextInt(1, 9999) }
    val (zigZagRows, habitSummary) = remember(
        scrambleSeed,
        prefs.focusAreas,
        prefs.habitInteractionCount,
        allConversations.size,
        projects.size
    ) {
        NawakRecommendationEngine.buildZigZagRows(
            prefs = prefs,
            scrambleSeed = scrambleSeed,
            conversationSnippets = allConversations.take(4).map { "${it.title} ${it.previewText}" },
            projectNames = projects.take(4).map { it.name }
        )
    }

    val photoPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri: Uri? ->
        if (uri != null) {
            pendingAttachments.add(NawakFileHelper.readAttachmentFromUri(ctx, uri))
            attachMenuOpen = false
        }
    }

    val docPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri: Uri? ->
        if (uri != null) {
            pendingAttachments.add(NawakFileHelper.readAttachmentFromUri(ctx, uri))
            attachMenuOpen = false
        }
    }

    val micPermLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            isDictating = true
            val ok = speechController.startDictation(
                languageCode = prefs.resolvedLanguage(),
                onPartial = { partial -> onDraftChange(partial) },
                onFinal = { text ->
                    onDraftChange(if (draftText.isBlank()) text else "$draftText $text")
                    isDictating = false
                },
                onError = { err ->
                    isDictating = false
                    onShowToast(err)
                }
            )
            if (!ok) {
                isDictating = false
                onShowToast("Layanan dikte suara belum tersedia di perangkat ini.")
            }
        } else {
            onShowToast("Izin mikrofon diperlukan untuk dikte suara.")
        }
    }

    val messages = activeConversation?.messages.orEmpty()
    val hasMessages = messages.isNotEmpty()
    val listState = rememberLazyListState()

    LaunchedEffect(messages.size, isGenerating) {
        if (messages.isNotEmpty()) {
            listState.animateScrollToItem(messages.size - 1)
        }
    }

    val plusRotation by animateFloatAsState(
        targetValue = if (attachMenuOpen) 45f else 0f,
        label = "plus_rot"
    )

    val displayName = prefs.effectiveName
    val featuredSkills: List<SkillItem> = remember { NawakDemoSeed.skillsCatalog.take(6) }

    fun submitCurrent(candidateId: String? = null) {
        val trimmed = draftText.trim()
        if (trimmed.isEmpty() && pendingAttachments.isEmpty()) return
        val effective = trimmed.ifEmpty { "Tolong bantu proses lampiran berikut." }
        val atts = pendingAttachments.toList()
        pendingAttachments.clear()
        attachMenuOpen = false
        onSendMessage(effective, atts, simulateErrorMode, candidateId)
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(cs.background)
            .imePadding()
    ) {
        // Soft radial top glow matching NgobrolView
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(220.dp)
                .background(
                    Brush.radialGradient(
                        colors = listOf(
                            cs.primaryContainer.copy(alpha = if (ext.isDark) 0.24f else 0.44f),
                            Color.Transparent
                        ),
                        radius = 700f
                    )
                )
        )

        Column(modifier = Modifier.fillMaxSize()) {
            // Top Bar (Back circle | Title | + New & Menu)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 12.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Surface(
                    onClick = onBack,
                    shape = CircleShape,
                    color = ext.cardSurface(cs.surfaceContainerLow, 0.88f),
                    border = BorderStroke(1.dp, cs.outlineVariant),
                    modifier = Modifier.size(40.dp)
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(Icons.AutoMirrored.Outlined.ArrowBack, contentDescription = "Kembali", modifier = Modifier.size(19.dp))
                    }
                }

                Column(
                    modifier = Modifier
                        .weight(1f)
                        .padding(horizontal = 8.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Text(
                        text = if (hasMessages && activeConversation != null) activeConversation.title else "NawakNgobrol",
                        style = MaterialTheme.typography.titleSmall,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    if (simulateErrorMode) {
                        Text(
                            text = "Simulasi Error Aktif",
                            style = MaterialTheme.typography.labelSmall,
                            color = cs.error
                        )
                    }
                }

                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    if (hasMessages) {
                        Surface(
                            onClick = onNewChat,
                            shape = CircleShape,
                            color = ext.cardSurface(cs.surfaceContainerLow, 0.88f),
                            border = BorderStroke(1.dp, cs.outlineVariant),
                            modifier = Modifier.size(40.dp)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(Icons.Outlined.Add, contentDescription = "Obrolan baru", modifier = Modifier.size(19.dp))
                            }
                        }
                    }
                    Box {
                        Surface(
                            onClick = { topMenuOpen = true },
                            shape = CircleShape,
                            color = ext.cardSurface(cs.surfaceContainerLow, 0.88f),
                            border = BorderStroke(1.dp, cs.outlineVariant),
                            modifier = Modifier.size(40.dp)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(Icons.Outlined.MoreVert, contentDescription = "Menu", modifier = Modifier.size(19.dp))
                            }
                        }
                        DropdownMenu(
                            expanded = topMenuOpen,
                            onDismissRequest = { topMenuOpen = false }
                        ) {
                            if (activeConversation != null) {
                                DropdownMenuItem(
                                    text = { Text(if (activeConversation.pinned) "Lepas sematan" else "Sematkan obrolan") },
                                    leadingIcon = { Icon(Icons.Outlined.PushPin, null) },
                                    onClick = {
                                        topMenuOpen = false
                                        onTogglePin(activeConversation.id)
                                    }
                                )
                            }
                            DropdownMenuItem(
                                text = { Text(if (simulateErrorMode) "Matikan Uji Error & Retry" else "Aktifkan Uji Error & Retry") },
                                leadingIcon = { Icon(Icons.Outlined.Refresh, null) },
                                onClick = {
                                    topMenuOpen = false
                                    simulateErrorMode = !simulateErrorMode
                                    onShowToast(if (simulateErrorMode) "Mode uji error diaktifkan." else "Mode uji error dimatikan.")
                                }
                            )
                        }
                    }
                }
            }

            // Content Stream or Empty State
            if (!hasMessages) {
                LazyColumn(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxWidth(),
                    contentPadding = PaddingValues(horizontal = 16.dp, vertical = 10.dp),
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    item {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(top = 6.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            NawakAppIcon(styleId = prefs.appIconStyle, size = 54.dp)
                            Text(
                                text = "Halo, $displayName\nAda yang bisa dibantu?",
                                style = MaterialTheme.typography.headlineMedium,
                                textAlign = TextAlign.Center
                            )
                            Text(
                                text = "NawakNgobrol · Preview mode · Local simulation",
                                style = MaterialTheme.typography.labelSmall,
                                color = cs.onSurfaceVariant
                            )
                            Text(
                                text = habitSummary,
                                style = MaterialTheme.typography.labelSmall,
                                color = cs.primary
                            )
                        }
                    }

                    // 3 Zig-Zag Staggered Shortcut Rows (auto-scrambled, no manual Acak button)
                    item {
                        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            zigZagRows.forEach { row ->
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = when (row.alignMode) {
                                        0 -> Arrangement.Start
                                        1 -> Arrangement.End
                                        else -> Arrangement.Center
                                    }
                                ) {
                                    Row(
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        row.items.forEach { cand ->
                                            Surface(
                                                onClick = {
                                                    onSendMessage(cand.prompt, emptyList(), simulateErrorMode, cand.id)
                                                },
                                                shape = RoundedCornerShape(999.dp),
                                                color = ext.cardSurface(cs.surfaceContainerLow, 0.88f),
                                                border = BorderStroke(1.dp, cs.outlineVariant)
                                            ) {
                                                Text(
                                                    text = cand.label,
                                                    style = MaterialTheme.typography.labelMedium,
                                                    maxLines = 1,
                                                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    // Topik Populer + Lihat semua -> 2-column grid cards
                    item {
                        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text("Topik populer", style = MaterialTheme.typography.titleMedium)
                                TextButton(onClick = onOpenSkills) {
                                    Text("Lihat semua", style = MaterialTheme.typography.labelMedium, color = cs.primary)
                                }
                            }
                            featuredSkills.chunked(2).forEach { pair ->
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    pair.forEach { skill ->
                                        NawakSurfaceCard(
                                            onClick = {
                                                onSendMessage(skill.samplePrompt, emptyList(), simulateErrorMode, skill.id)
                                            },
                                            shape = RoundedCornerShape(18.dp),
                                            modifier = Modifier.weight(1f)
                                        ) {
                                            Column(
                                                modifier = Modifier.padding(12.dp),
                                                verticalArrangement = Arrangement.spacedBy(8.dp)
                                            ) {
                                                Box(
                                                    modifier = Modifier
                                                        .size(32.dp)
                                                        .clip(CircleShape)
                                                        .background(cs.primaryContainer),
                                                    contentAlignment = Alignment.Center
                                                ) {
                                                    Icon(
                                                        Icons.Outlined.AutoAwesome,
                                                        contentDescription = null,
                                                        tint = cs.onPrimaryContainer,
                                                        modifier = Modifier.size(16.dp)
                                                    )
                                                }
                                                Text(
                                                    text = skill.name,
                                                    style = MaterialTheme.typography.titleSmall,
                                                    maxLines = 1,
                                                    overflow = TextOverflow.Ellipsis
                                                )
                                                Text(
                                                    text = skill.shortDescription,
                                                    style = MaterialTheme.typography.bodySmall,
                                                    color = cs.onSurfaceVariant,
                                                    maxLines = 2,
                                                    overflow = TextOverflow.Ellipsis
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                    item { Spacer(Modifier.height(12.dp)) }
                }
            } else {
                LazyColumn(
                    state = listState,
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxWidth(),
                    contentPadding = PaddingValues(horizontal = 16.dp, vertical = 10.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    items(messages, key = { it.id }) { msg ->
                        if (msg.role == "user") {
                            Column(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalAlignment = Alignment.End,
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                if (msg.attachments.isNotEmpty()) {
                                    Row(
                                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                                        modifier = Modifier.horizontalScroll(rememberScrollState())
                                    ) {
                                        msg.attachments.forEach { att ->
                                            Surface(
                                                shape = RoundedCornerShape(12.dp),
                                                color = cs.secondaryContainer
                                            ) {
                                                Row(
                                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                                    verticalAlignment = Alignment.CenterVertically
                                                ) {
                                                    Icon(Icons.Outlined.AttachFile, null, modifier = Modifier.size(14.dp))
                                                    Text(
                                                        text = "${att.name} · ${att.sizeLabel}",
                                                        style = MaterialTheme.typography.labelSmall,
                                                        maxLines = 1
                                                    )
                                                }
                                            }
                                        }
                                    }
                                }
                                Surface(
                                    shape = RoundedCornerShape(20.dp, 20.dp, 6.dp, 20.dp),
                                    color = ext.chatUserBubble,
                                    contentColor = ext.onChatUserBubble,
                                    modifier = Modifier.fillMaxWidth(0.86f)
                                ) {
                                    Text(
                                        text = msg.content,
                                        style = MaterialTheme.typography.bodyMedium,
                                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp)
                                    )
                                }
                            }
                        } else {
                            // Cardless Assistant Editorial Prose matching NgobrolView
                            Column(
                                modifier = Modifier.fillMaxWidth(),
                                verticalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                if (msg.status == "error") {
                                    Surface(
                                        shape = RoundedCornerShape(16.dp),
                                        color = cs.errorContainer,
                                        border = BorderStroke(1.dp, cs.error.copy(alpha = 0.4f)),
                                        modifier = Modifier.fillMaxWidth()
                                    ) {
                                        Row(
                                            modifier = Modifier.padding(14.dp),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Text(
                                                text = msg.content,
                                                style = MaterialTheme.typography.bodySmall,
                                                color = cs.onErrorContainer,
                                                modifier = Modifier.weight(1f)
                                            )
                                            Spacer(Modifier.width(8.dp))
                                            OutlinedButton(
                                                onClick = { activeConversation?.let { onRetryLast(it.id) } },
                                                shape = RoundedCornerShape(12.dp)
                                            ) {
                                                Text("Coba ulang")
                                            }
                                        }
                                    }
                                } else {
                                    Text(
                                        text = msg.content,
                                        style = MaterialTheme.typography.bodyLarge,
                                        color = cs.onBackground
                                    )
                                }

                                msg.codeBlock?.let { cb ->
                                    NawakCodeBlockCard(
                                        codeBlock = cb,
                                        onCopy = { code ->
                                            clipboard.setText(AnnotatedString(code))
                                            onShowToast("Kode disalin ke papan klip.")
                                        }
                                    )
                                }

                                msg.artifact?.let { art ->
                                    NawakSurfaceCard(
                                        onClick = { onPreviewArtifact(art) },
                                        shape = RoundedCornerShape(16.dp),
                                        modifier = Modifier.fillMaxWidth()
                                    ) {
                                        Row(
                                            modifier = Modifier.padding(12.dp),
                                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Box(
                                                modifier = Modifier
                                                    .size(36.dp)
                                                    .clip(RoundedCornerShape(10.dp))
                                                    .background(cs.primaryContainer),
                                                contentAlignment = Alignment.Center
                                            ) {
                                                Icon(Icons.Outlined.Description, null, tint = cs.onPrimaryContainer, modifier = Modifier.size(18.dp))
                                            }
                                            Column(modifier = Modifier.weight(1f)) {
                                                Text(art.title, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                                Text(art.summary, style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                            }
                                            Text("Lihat", style = MaterialTheme.typography.labelMedium, color = cs.primary)
                                        }
                                    }
                                }

                                // Working Action Row: Like, Dislike, Copy, TTS Bacakan, Regenerate, More (Escalate to Studio)
                                if (msg.status != "error") {
                                    Row(
                                        horizontalArrangement = Arrangement.spacedBy(2.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        IconButton(
                                            onClick = {
                                                val convId = activeConversation?.id ?: return@IconButton
                                                val next = if (msg.feedback == "like") null else "like"
                                                onFeedback(convId, msg.id, next)
                                            },
                                            modifier = Modifier.size(36.dp)
                                        ) {
                                            Icon(
                                                Icons.Outlined.ThumbUp,
                                                contentDescription = "Suka",
                                                tint = if (msg.feedback == "like") cs.primary else cs.onSurfaceVariant,
                                                modifier = Modifier.size(17.dp)
                                            )
                                        }
                                        IconButton(
                                            onClick = {
                                                val convId = activeConversation?.id ?: return@IconButton
                                                val next = if (msg.feedback == "dislike") null else "dislike"
                                                onFeedback(convId, msg.id, next)
                                            },
                                            modifier = Modifier.size(36.dp)
                                        ) {
                                            Icon(
                                                Icons.Outlined.ThumbDown,
                                                contentDescription = "Kurang tepat",
                                                tint = if (msg.feedback == "dislike") cs.error else cs.onSurfaceVariant,
                                                modifier = Modifier.size(17.dp)
                                            )
                                        }
                                        IconButton(
                                            onClick = {
                                                clipboard.setText(AnnotatedString(msg.content))
                                                onShowToast("Respons disalin.")
                                            },
                                            modifier = Modifier.size(36.dp)
                                        ) {
                                            Icon(Icons.Outlined.ContentCopy, "Salin", tint = cs.onSurfaceVariant, modifier = Modifier.size(17.dp))
                                        }
                                        val isSpeakingThis = speakingMessageId == msg.id
                                        IconButton(
                                            onClick = {
                                                if (isSpeakingThis) {
                                                    speechController.stopSpeaking()
                                                } else {
                                                    val ok = speechController.speak(msg.id, msg.content, prefs)
                                                    if (!ok) onShowToast("Text-to-Speech sedang bersiap...")
                                                }
                                            },
                                            modifier = Modifier.size(36.dp)
                                        ) {
                                            Icon(
                                                Icons.Outlined.VolumeUp,
                                                contentDescription = "Bacakan",
                                                tint = if (isSpeakingThis) cs.primary else cs.onSurfaceVariant,
                                                modifier = Modifier.size(17.dp)
                                            )
                                        }
                                        IconButton(
                                            onClick = {
                                                activeConversation?.let { onRegenerate(it.id, msg.id) }
                                            },
                                            modifier = Modifier.size(36.dp)
                                        ) {
                                            Icon(Icons.Outlined.Refresh, "Regenerasi", tint = cs.onSurfaceVariant, modifier = Modifier.size(17.dp))
                                        }
                                        Box {
                                            IconButton(
                                                onClick = { openMessageMenuId = msg.id },
                                                modifier = Modifier.size(36.dp)
                                            ) {
                                                Icon(Icons.Outlined.MoreHoriz, "Opsi lain", tint = cs.onSurfaceVariant, modifier = Modifier.size(17.dp))
                                            }
                                            DropdownMenu(
                                                expanded = openMessageMenuId == msg.id,
                                                onDismissRequest = { openMessageMenuId = null }
                                            ) {
                                                DropdownMenuItem(
                                                    text = { Text("Lanjutkan di NawakStudio") },
                                                    leadingIcon = { Icon(Icons.Outlined.Layers, null) },
                                                    onClick = {
                                                        openMessageMenuId = null
                                                        onEscalateToStudio(msg.content)
                                                    }
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    if (isGenerating) {
                        item {
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(vertical = 6.dp)
                            ) {
                                CircularProgressIndicator(modifier = Modifier.size(16.dp), strokeWidth = 2.dp)
                                Text(
                                    text = "Menyusun jawaban...",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = cs.onSurfaceVariant
                                )
                            }
                        }
                    }
                }
            }

            // Transparent Gemini-style Expanding Composer Tray
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color.Transparent)
                    .padding(horizontal = 14.dp, vertical = 10.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                if (pendingAttachments.isNotEmpty()) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        pendingAttachments.forEach { att ->
                            Surface(
                                shape = RoundedCornerShape(14.dp),
                                color = cs.secondaryContainer,
                                border = BorderStroke(1.dp, cs.outlineVariant)
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Icon(Icons.Outlined.AttachFile, null, modifier = Modifier.size(14.dp))
                                    Text("${att.name} (${att.sizeLabel})", style = MaterialTheme.typography.labelSmall)
                                    Icon(
                                        Icons.Outlined.Close,
                                        contentDescription = "Hapus",
                                        modifier = Modifier
                                            .size(14.dp)
                                            .clickable { pendingAttachments.remove(att) }
                                    )
                                }
                            }
                        }
                    }
                }

                val isExpandedLayout = composerMultiLine || draftText.contains('\n') || draftText.length > 44
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.Bottom
                ) {
                    // Separated + / × Circle Button
                    Surface(
                        onClick = { attachMenuOpen = !attachMenuOpen },
                        shape = CircleShape,
                        color = if (attachMenuOpen) cs.primaryContainer else ext.composerSurface,
                        border = BorderStroke(1.dp, if (attachMenuOpen) cs.primary else cs.outlineVariant),
                        shadowElevation = 2.dp,
                        modifier = Modifier.size(46.dp)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                imageVector = Icons.Outlined.Add,
                                contentDescription = "Tambah lampiran",
                                tint = if (attachMenuOpen) cs.onPrimaryContainer else cs.onSurface,
                                modifier = Modifier
                                    .size(22.dp)
                                    .rotate(plusRotation)
                            )
                        }
                    }

                    // Dynamic 1-row <-> 2-row Expanding Capsule Composer
                    Surface(
                        shape = RoundedCornerShape(if (isExpandedLayout) 24.dp else 999.dp),
                        color = ext.composerSurface,
                        border = BorderStroke(1.dp, cs.outlineVariant),
                        shadowElevation = 2.dp,
                        modifier = Modifier.weight(1f)
                    ) {
                        val fieldModifier = Modifier
                            .fillMaxWidth()
                            .heightIn(min = 24.dp, max = 140.dp)
                            .padding(horizontal = 4.dp, vertical = 4.dp)

                        val canSend = draftText.isNotBlank() || pendingAttachments.isNotEmpty()

                        if (!isExpandedLayout) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(start = 14.dp, end = 6.dp, top = 4.dp, bottom = 4.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(4.dp)
                            ) {
                                Box(modifier = Modifier.weight(1f)) {
                                    if (draftText.isEmpty()) {
                                        Text(
                                            text = if (isDictating) "Mendengarkan suara..." else "Tanya Nawak...",
                                            style = MaterialTheme.typography.bodyMedium,
                                            color = if (isDictating) cs.primary else cs.onSurfaceVariant.copy(alpha = 0.72f)
                                        )
                                    }
                                    BasicTextField(
                                        value = draftText,
                                        onValueChange = onDraftChange,
                                        textStyle = MaterialTheme.typography.bodyMedium.copy(color = cs.onSurface),
                                        cursorBrush = SolidColor(cs.primary),
                                        maxLines = 5,
                                        onTextLayout = { res -> composerMultiLine = res.lineCount > 1 },
                                        modifier = fieldModifier
                                    )
                                }

                                IconButton(
                                    onClick = {
                                        if (isDictating) {
                                            speechController.stopDictation()
                                            isDictating = false
                                        } else if (NawakPermissionHelper.hasMicPermission(ctx)) {
                                            micPermLauncher.launch(Manifest.permission.RECORD_AUDIO)
                                        } else {
                                            micPermLauncher.launch(Manifest.permission.RECORD_AUDIO)
                                        }
                                    },
                                    modifier = Modifier.size(36.dp)
                                ) {
                                    Icon(
                                        Icons.Outlined.Mic,
                                        contentDescription = "Dikte suara",
                                        tint = if (isDictating) cs.primary else cs.onSurfaceVariant,
                                        modifier = Modifier.size(19.dp)
                                    )
                                }

                                Surface(
                                    onClick = {
                                        when {
                                            isGenerating -> onStopGenerating()
                                            canSend -> submitCurrent()
                                            else -> onOpenVoice()
                                        }
                                    },
                                    shape = CircleShape,
                                    color = if (isGenerating) cs.errorContainer else if (canSend) cs.primary else cs.primaryContainer,
                                    contentColor = if (isGenerating) cs.onErrorContainer else if (canSend) cs.onPrimary else cs.onPrimaryContainer,
                                    modifier = Modifier.size(36.dp)
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Icon(
                                            imageVector = when {
                                                isGenerating -> Icons.Outlined.Stop
                                                canSend -> Icons.AutoMirrored.Outlined.Send
                                                else -> Icons.Outlined.GraphicEq
                                            },
                                            contentDescription = "Kirim atau buka suara",
                                            modifier = Modifier.size(18.dp)
                                        )
                                    }
                                }
                            }
                        } else {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 14.dp, vertical = 10.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Box(modifier = Modifier.fillMaxWidth()) {
                                    if (draftText.isEmpty()) {
                                        Text(
                                            text = if (isDictating) "Mendengarkan suara..." else "Tanya Nawak...",
                                            style = MaterialTheme.typography.bodyMedium,
                                            color = if (isDictating) cs.primary else cs.onSurfaceVariant.copy(alpha = 0.72f)
                                        )
                                    }
                                    BasicTextField(
                                        value = draftText,
                                        onValueChange = onDraftChange,
                                        textStyle = MaterialTheme.typography.bodyMedium.copy(color = cs.onSurface),
                                        cursorBrush = SolidColor(cs.primary),
                                        maxLines = 6,
                                        onTextLayout = { res -> composerMultiLine = res.lineCount > 1 },
                                        modifier = fieldModifier
                                    )
                                }
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.End,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    IconButton(
                                        onClick = {
                                            if (isDictating) {
                                                speechController.stopDictation()
                                                isDictating = false
                                            } else {
                                                micPermLauncher.launch(Manifest.permission.RECORD_AUDIO)
                                            }
                                        },
                                        modifier = Modifier.size(36.dp)
                                    ) {
                                        Icon(
                                            Icons.Outlined.Mic,
                                            contentDescription = "Dikte suara",
                                            tint = if (isDictating) cs.primary else cs.onSurfaceVariant,
                                            modifier = Modifier.size(19.dp)
                                        )
                                    }
                                    Spacer(Modifier.width(4.dp))
                                    Surface(
                                        onClick = {
                                            when {
                                                isGenerating -> onStopGenerating()
                                                canSend -> submitCurrent()
                                                else -> onOpenVoice()
                                            }
                                        },
                                        shape = CircleShape,
                                        color = if (isGenerating) cs.errorContainer else if (canSend) cs.primary else cs.primaryContainer,
                                        contentColor = if (isGenerating) cs.onErrorContainer else if (canSend) cs.onPrimary else cs.onPrimaryContainer,
                                        modifier = Modifier.size(38.dp)
                                    ) {
                                        Box(contentAlignment = Alignment.Center) {
                                            Icon(
                                                imageVector = when {
                                                    isGenerating -> Icons.Outlined.Stop
                                                    canSend -> Icons.AutoMirrored.Outlined.Send
                                                    else -> Icons.Outlined.GraphicEq
                                                },
                                                contentDescription = "Kirim",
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
        }

        // Dimmed Scrim & 4 Stacked Vertical Pill Buttons above + matching NgobrolView
        AnimatedVisibility(
            visible = attachMenuOpen,
            modifier = Modifier.fillMaxSize()
        ) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color.Black.copy(alpha = 0.28f))
                    .clickable(
                        interactionSource = remember { MutableInteractionSource() },
                        indication = null
                    ) { attachMenuOpen = false }
            ) {
                Column(
                    modifier = Modifier
                        .align(Alignment.BottomStart)
                        .padding(start = 14.dp, bottom = 74.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    val items = listOf(
                        Triple("Pilih Sampel", Icons.Outlined.AutoAwesome) {
                            attachMenuOpen = false
                            sampleSheetOpen = true
                        },
                        Triple("Tambah Foto", Icons.Outlined.Image) {
                            photoPicker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                        },
                        Triple("Unggah Berkas", Icons.Outlined.AttachFile) {
                            docPicker.launch(arrayOf("*/*"))
                        },
                        Triple("Cari di Library", Icons.Outlined.FolderOpen) {
                            attachMenuOpen = false
                            librarySheetOpen = true
                        }
                    )
                    items.forEach { (label, icon, action) ->
                        Surface(
                            onClick = action,
                            shape = CircleShape,
                            color = cs.surfaceContainerHigh,
                            border = BorderStroke(1.dp, cs.outlineVariant),
                            shadowElevation = 4.dp
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Icon(icon, null, tint = cs.primary, modifier = Modifier.size(18.dp))
                                Text(label, style = MaterialTheme.typography.labelLarge)
                            }
                        }
                    }
                }
            }
        }
    }

    if (sampleSheetOpen) {
        ModalBottomSheet(
            onDismissRequest = { sampleSheetOpen = false },
            containerColor = cs.surfaceContainerLow
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp)
                    .padding(bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text("Pilih Sampel Lampiran", style = MaterialTheme.typography.titleMedium)
                NawakDemoSeed.sampleAttachments.forEach { sample ->
                    NawakSurfaceCard(
                        onClick = {
                            pendingAttachments.add(sample)
                            sampleSheetOpen = false
                        },
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text("${sample.name} · ${sample.sizeLabel}", style = MaterialTheme.typography.titleSmall)
                            Text(sample.previewSummary, style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                        }
                    }
                }
            }
        }
    }

    if (librarySheetOpen) {
        ModalBottomSheet(
            onDismissRequest = { librarySheetOpen = false },
            containerColor = cs.surfaceContainerLow
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp)
                    .padding(bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text("Cari di Pustaka Lokal", style = MaterialTheme.typography.titleMedium)
                if (library.isEmpty()) {
                    Text("Pustaka masih kosong.", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                } else {
                    library.forEach { lib ->
                        NawakSurfaceCard(
                            onClick = {
                                pendingAttachments.add(
                                    AttachmentItem(
                                        id = "att-lib-${lib.id}",
                                        name = lib.title,
                                        type = if (lib.kind == "code") "code" else if (lib.kind == "image") "image" else "text",
                                        sizeLabel = lib.sizeLabel,
                                        previewSummary = lib.content.take(120)
                                    )
                                )
                                librarySheetOpen = false
                            },
                            shape = RoundedCornerShape(16.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(modifier = Modifier.padding(14.dp)) {
                                Text(lib.title, style = MaterialTheme.typography.titleSmall)
                                Text("${lib.kind.uppercase()} · ${lib.sizeLabel}", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                            }
                        }
                    }
                }
            }
        }
    }
}
