package com.nawakai.fsw.screens

import android.graphics.Bitmap
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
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
import androidx.compose.material.icons.automirrored.outlined.VolumeUp
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.ArrowUpward
import androidx.compose.material.icons.outlined.AttachFile
import androidx.compose.material.icons.outlined.ChatBubbleOutline
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.Image
import androidx.compose.material.icons.outlined.Link
import androidx.compose.material.icons.outlined.Movie
import androidx.compose.material.icons.outlined.PlayArrow
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Share
import androidx.compose.material.icons.outlined.Stop
import androidx.compose.material.icons.outlined.ThumbDown
import androidx.compose.material.icons.outlined.ThumbUp
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.nawakai.fsw.NawakApiClient
import com.nawakai.fsw.NawakSystemIntegration
import com.nawakai.fsw.components.CodeBlockCard
import com.nawakai.fsw.components.NawakExpressiveTopBar
import com.nawakai.fsw.components.NawakMascotAvatar
import com.nawakai.fsw.components.NawakRichMarkdownText
import com.nawakai.fsw.state.AgentPersona
import com.nawakai.fsw.state.ConversationItem
import com.nawakai.fsw.state.FlowGenerateKind
import com.nawakai.fsw.state.LanguageCode
import com.nawakai.fsw.state.MediaAttachmentData
import com.nawakai.fsw.state.MessageFeedback
import com.nawakai.fsw.state.MessageRole
import com.nawakai.fsw.state.NawakCoreMode
import com.nawakai.fsw.state.NawakExpression
import com.nawakai.fsw.state.NawakPreviewDefaults
import com.nawakai.fsw.state.PreviewMessage
import com.nawakai.fsw.state.WorkspaceProjectItem
import com.nawakai.fsw.theme.LocalNawakColors
import com.nawakai.fsw.theme.NawakLauncherPalette
import java.util.Calendar

private fun dynamicTimeGreeting(language: LanguageCode, nickname: String): String {
    val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
    return when (language) {
        LanguageCode.EN -> when (hour) {
            in 5..11 -> "Good morning, $nickname"
            in 12..16 -> "Good afternoon, $nickname"
            in 17..20 -> "Good evening, $nickname"
            else -> "Good night, $nickname"
        }
        LanguageCode.JV -> when (hour) {
            in 5..10 -> "Sugeng enjang, $nickname"
            in 11..14 -> "Sugeng siang, $nickname"
            in 15..18 -> "Sugeng sonten, $nickname"
            else -> "Sugeng dalu, $nickname"
        }
        LanguageCode.ID -> when (hour) {
            in 5..10 -> "Selamat pagi, $nickname"
            in 11..14 -> "Selamat siang, $nickname"
            in 15..18 -> "Selamat sore, $nickname"
            else -> "Selamat malam, $nickname"
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ChatScreen(
    nickname: String,
    palette: NawakLauncherPalette,
    expression: NawakExpression,
    agentPersona: AgentPersona,
    onChangeAgentPersona: (AgentPersona) -> Unit,
    conversation: ConversationItem?,
    workspaces: List<WorkspaceProjectItem>,
    activeWorkspaceId: String,
    onSelectWorkspaceId: (String) -> Unit,
    draft: String,
    onDraftChange: (String) -> Unit,
    activeAttachment: String?,
    onClearAttachment: () -> Unit,
    onOpenAttachmentPicker: () -> Unit,
    isStreaming: Boolean,
    onSend: (String?, FlowGenerateKind?) -> Unit,
    onStopStreaming: () -> Unit,
    onNewChat: () -> Unit,
    onSwitchCoreMode: (NawakCoreMode) -> Unit,
    onOpenDrawer: () -> Unit,
    onOpenProfile: () -> Unit,
    onOpenLive: () -> Unit,
    onCopy: (String) -> Unit,
    onSpeakText: (String) -> Unit,
    onFeedback: (String, MessageFeedback) -> Unit,
    onHandoffShare: () -> Unit,
    language: LanguageCode = LanguageCode.ID,
    onRegenerate: (String) -> Unit = {}
) {
    val ext = LocalNawakColors.current
    val d = ext.density
    val context = LocalContext.current
    val uriHandler = LocalUriHandler.current
    val listState = rememberLazyListState()
    var plusMenuOpen by remember { mutableStateOf(false) }
    var wsMenuOpen by remember { mutableStateOf(false) }
    var selectedFlowKind by rememberSaveable { mutableStateOf<FlowGenerateKind?>(null) }

    val messages = conversation?.messages.orEmpty()
    val activeWorkspace = workspaces.firstOrNull { it.id == activeWorkspaceId } ?: workspaces.firstOrNull()

    LaunchedEffect(messages.size, messages.lastOrNull()?.text?.length) {
        if (messages.isNotEmpty()) {
            listState.animateScrollToItem(messages.lastIndex)
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .imePadding()
    ) {
        // LastChat-inspired Clean Top Bar: ≡ left, Expressive Mode Pill center, + New Chat right
        NawakExpressiveTopBar(
            activeMode = NawakCoreMode.NGOBROL,
            palette = palette,
            expression = expression,
            onOpenDrawer = onOpenDrawer,
            onSwitchCoreMode = onSwitchCoreMode,
            onNewAction = onNewChat,
            newActionDescription = "Percakapan baru",
            agentPersona = agentPersona,
            onChangeAgentPersona = onChangeAgentPersona
        )

        // Conversation Body or Dynamic Empty State
        if (messages.isEmpty()) {
            LazyColumn(
                verticalArrangement = Arrangement.spacedBy(d.sectionSpacing),
                contentPadding = PaddingValues(horizontal = 18.dp, vertical = 14.dp),
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
            ) {
                item {
                    Spacer(Modifier.height(14.dp))
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        NawakMascotAvatar(
                            size = 76.dp,
                            palette = palette,
                            expression = agentPersona.expression,
                            framed = true,
                            frameSize = 94.dp,
                            frameCorner = 28.dp
                        )
                        Text(
                            text = dynamicTimeGreeting(language, nickname),
                            style = MaterialTheme.typography.headlineMedium,
                            fontWeight = FontWeight.Bold,
                            textAlign = TextAlign.Center
                        )
                        Text(
                            text = "Ngobrol santai, buat gambar, video Google Flow, atau susun dokumen PDF.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.padding(horizontal = 12.dp)
                        )
                    }
                    Spacer(Modifier.height(12.dp))
                }

                // 4 Quick Prompt Cards (2x2 M3 Expressive Grid)
                item {
                    val starters = NawakPreviewDefaults.chatFlowStarters
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        starters.chunked(2).forEach { pair ->
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                pair.forEach { starter ->
                                    val starterIcon = when (starter.flowKind) {
                                        FlowGenerateKind.IMAGE -> Icons.Outlined.Image
                                        FlowGenerateKind.VIDEO -> Icons.Outlined.Movie
                                        FlowGenerateKind.PDF -> Icons.Outlined.Description
                                        null -> Icons.Outlined.ChatBubbleOutline
                                    }
                                    Surface(
                                        onClick = { onSend(starter.prompt, starter.flowKind) },
                                        shape = RoundedCornerShape(22.dp),
                                        color = MaterialTheme.colorScheme.surfaceContainerLow.copy(alpha = ext.glassAlpha),
                                        border = BorderStroke(1.dp, ext.cardBorder.copy(alpha = 0.75f)),
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        Column(
                                            verticalArrangement = Arrangement.spacedBy(8.dp),
                                            modifier = Modifier.padding(d.cardPadding)
                                        ) {
                                            Surface(
                                                shape = RoundedCornerShape(12.dp),
                                                color = MaterialTheme.colorScheme.primaryContainer,
                                                modifier = Modifier.size(34.dp)
                                            ) {
                                                Box(contentAlignment = Alignment.Center) {
                                                    Icon(
                                                        imageVector = starterIcon,
                                                        contentDescription = null,
                                                        tint = MaterialTheme.colorScheme.onPrimaryContainer,
                                                        modifier = Modifier.size(18.dp)
                                                    )
                                                }
                                            }
                                            Text(
                                                text = starter.label,
                                                style = MaterialTheme.typography.titleSmall,
                                                fontWeight = FontWeight.Bold,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                            Text(
                                                text = starter.prompt,
                                                style = MaterialTheme.typography.bodySmall,
                                                color = MaterialTheme.colorScheme.onSurfaceVariant,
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
            }
        } else {
            LazyColumn(
                state = listState,
                verticalArrangement = Arrangement.spacedBy(d.messageSpacing),
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 14.dp),
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
            ) {
                items(messages, key = { it.id }) { msg ->
                    if (msg.role == MessageRole.USER) {
                        // LastChat-style Right-Aligned Pill Bubble with Soft Palette Accent
                        Row(
                            horizontalArrangement = Arrangement.End,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Surface(
                                shape = RoundedCornerShape(
                                    topStart = d.bubbleCorner,
                                    topEnd = d.bubbleCorner,
                                    bottomStart = d.bubbleCorner,
                                    bottomEnd = 6.dp
                                ),
                                color = MaterialTheme.colorScheme.primaryContainer,
                                contentColor = MaterialTheme.colorScheme.onPrimaryContainer,
                                modifier = Modifier.fillMaxWidth(0.84f)
                            ) {
                                Column(
                                    verticalArrangement = Arrangement.spacedBy(4.dp),
                                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp)
                                ) {
                                    if (!msg.attachmentLabel.isNullOrBlank()) {
                                        Text(
                                            text = "Lampiran · ${msg.attachmentLabel}",
                                            style = MaterialTheme.typography.labelSmall,
                                            fontWeight = FontWeight.SemiBold,
                                            color = MaterialTheme.colorScheme.primary
                                        )
                                    }
                                    Text(
                                        text = msg.text,
                                        style = MaterialTheme.typography.bodyLarge
                                    )
                                }
                            }
                        }
                    } else {
                        // LastChat-style Full-Width Clean AI Message (No heavy box)
                        val msgIdx = messages.indexOf(msg)
                        val prevUserPrompt = messages.take(msgIdx)
                            .lastOrNull { it.role == MessageRole.USER }
                            ?.text
                            .orEmpty()

                        AssistantMessageCleanBlock(
                            msg = msg,
                            palette = palette,
                            expression = agentPersona.expression,
                            onCopy = onCopy,
                            onRegenerate = {
                                if (prevUserPrompt.isNotBlank()) {
                                    onRegenerate(prevUserPrompt)
                                }
                            },
                            canRegenerate = prevUserPrompt.isNotBlank() && !isStreaming,
                            onSpeakText = onSpeakText,
                            onFeedback = onFeedback,
                            onOpenUrl = { url -> runCatching { uriHandler.openUri(url) } },
                            onDownloadMedia = { media ->
                                NawakSystemIntegration.downloadMediaToDownloads(
                                    context,
                                    media.url,
                                    media.filename,
                                    media.mimeType
                                )
                            },
                            onOpenMedia = { media ->
                                NawakSystemIntegration.openMedia(
                                    context,
                                    media.url,
                                    media.filename,
                                    media.mimeType
                                )
                            },
                            onHandoffShare = onHandoffShare
                        )
                    }
                }
            }
        }

        // LastChat Floating Rounded Capsule Bottom Composer
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = d.composerOuterPadding, vertical = 10.dp)
        ) {
            Surface(
                shape = RoundedCornerShape(28.dp),
                color = MaterialTheme.colorScheme.surfaceContainerHigh.copy(alpha = if (ext.glassAlpha < 1f) 0.94f else 1f),
                tonalElevation = 3.dp,
                shadowElevation = 4.dp,
                border = BorderStroke(1.dp, ext.cardBorder),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = d.composerInnerPadding)
                ) {
                    // Attachment / Context Chip Bar above Input
                    AnimatedVisibility(visible = activeAttachment != null || selectedFlowKind != null || activeWorkspace != null) {
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier
                                .fillMaxWidth()
                                .horizontalScroll(rememberScrollState())
                        ) {
                            Box {
                                Surface(
                                    onClick = { wsMenuOpen = true },
                                    shape = CircleShape,
                                    color = MaterialTheme.colorScheme.surface,
                                    border = BorderStroke(1.dp, ext.cardBorder.copy(alpha = 0.7f))
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(5.dp),
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                                    ) {
                                        Icon(Icons.Outlined.FolderOpen, contentDescription = null, modifier = Modifier.size(13.dp))
                                        Text(
                                            text = activeWorkspace?.name ?: "Workspace",
                                            style = MaterialTheme.typography.labelSmall,
                                            fontWeight = FontWeight.SemiBold,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                }
                                DropdownMenu(expanded = wsMenuOpen, onDismissRequest = { wsMenuOpen = false }) {
                                    workspaces.forEach { ws ->
                                        DropdownMenuItem(
                                            text = {
                                                Text(
                                                    text = ws.name,
                                                    fontWeight = if (ws.id == activeWorkspaceId) FontWeight.Bold else FontWeight.Normal
                                                )
                                            },
                                            onClick = {
                                                onSelectWorkspaceId(ws.id)
                                                wsMenuOpen = false
                                            }
                                        )
                                    }
                                }
                            }

                            selectedFlowKind?.let { kind ->
                                Surface(
                                    shape = CircleShape,
                                    color = MaterialTheme.colorScheme.primaryContainer
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(5.dp),
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                                    ) {
                                        Text(
                                            text = kind.label,
                                            style = MaterialTheme.typography.labelSmall,
                                            fontWeight = FontWeight.Bold,
                                            color = MaterialTheme.colorScheme.onPrimaryContainer
                                        )
                                        Icon(
                                            imageVector = Icons.Outlined.Close,
                                            contentDescription = "Hapus mode",
                                            tint = MaterialTheme.colorScheme.onPrimaryContainer,
                                            modifier = Modifier
                                                .size(13.dp)
                                                .clickable { selectedFlowKind = null }
                                        )
                                    }
                                }
                            }

                            activeAttachment?.let { att ->
                                Surface(
                                    shape = CircleShape,
                                    color = MaterialTheme.colorScheme.secondaryContainer
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(5.dp),
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                                    ) {
                                        Icon(Icons.Outlined.AttachFile, contentDescription = null, modifier = Modifier.size(13.dp))
                                        Text(
                                            text = att,
                                            style = MaterialTheme.typography.labelSmall,
                                            fontWeight = FontWeight.Medium,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                        Icon(
                                            imageVector = Icons.Outlined.Close,
                                            contentDescription = "Hapus lampiran",
                                            modifier = Modifier
                                                .size(13.dp)
                                                .clickable { onClearAttachment() }
                                        )
                                    }
                                }
                            }
                        }
                    }

                    // Auto-Expanding Input
                    BasicTextField(
                        value = draft,
                        onValueChange = onDraftChange,
                        maxLines = 5,
                        textStyle = MaterialTheme.typography.bodyLarge.copy(
                            color = MaterialTheme.colorScheme.onSurface
                        ),
                        cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
                        decorationBox = { inner ->
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 4.dp, vertical = 2.dp)
                            ) {
                                if (draft.isEmpty()) {
                                    Text(
                                        text = when (selectedFlowKind) {
                                            FlowGenerateKind.IMAGE -> "Deskripsikan gambar yang ingin dibuat..."
                                            FlowGenerateKind.VIDEO -> "Deskripsikan video Google Flow..."
                                            FlowGenerateKind.PDF -> "Deskripsikan isi dokumen PDF..."
                                            null -> "Tanya Nawak apa saja..."
                                        },
                                        style = MaterialTheme.typography.bodyLarge,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                                inner()
                            }
                        },
                        modifier = Modifier.fillMaxWidth()
                    )

                    // Bottom Action Bar inside Capsule: + (Foto/File/PDF/Flow), Quick NawakLive, Send/Stop
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Box {
                                Surface(
                                    onClick = { plusMenuOpen = true },
                                    shape = CircleShape,
                                    color = MaterialTheme.colorScheme.surface,
                                    border = BorderStroke(1.dp, ext.cardBorder.copy(alpha = 0.7f)),
                                    modifier = Modifier.size(36.dp)
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Icon(Icons.Outlined.Add, contentDescription = "Tambah lampiran atau Flow", modifier = Modifier.size(19.dp))
                                    }
                                }
                                DropdownMenu(
                                    expanded = plusMenuOpen,
                                    onDismissRequest = { plusMenuOpen = false }
                                ) {
                                    DropdownMenuItem(
                                        text = { Text("Lampirkan Foto / File / PDF") },
                                        leadingIcon = { Icon(Icons.Outlined.AttachFile, contentDescription = null) },
                                        onClick = {
                                            plusMenuOpen = false
                                            onOpenAttachmentPicker()
                                        }
                                    )
                                    DropdownMenuItem(
                                        text = { Text("Buat Gambar") },
                                        leadingIcon = { Icon(Icons.Outlined.Image, contentDescription = null, tint = MaterialTheme.colorScheme.primary) },
                                        onClick = {
                                            selectedFlowKind = FlowGenerateKind.IMAGE
                                            plusMenuOpen = false
                                        }
                                    )
                                    DropdownMenuItem(
                                        text = { Text("Video Google Flow") },
                                        leadingIcon = { Icon(Icons.Outlined.Movie, contentDescription = null, tint = MaterialTheme.colorScheme.primary) },
                                        onClick = {
                                            selectedFlowKind = FlowGenerateKind.VIDEO
                                            plusMenuOpen = false
                                        }
                                    )
                                    DropdownMenuItem(
                                        text = { Text("Susun Dokumen PDF") },
                                        leadingIcon = { Icon(Icons.Outlined.Description, contentDescription = null, tint = MaterialTheme.colorScheme.primary) },
                                        onClick = {
                                            selectedFlowKind = FlowGenerateKind.PDF
                                            plusMenuOpen = false
                                        }
                                    )
                                }
                            }

                            Surface(
                                onClick = onOpenLive,
                                shape = CircleShape,
                                color = MaterialTheme.colorScheme.surface,
                                border = BorderStroke(1.dp, ext.cardBorder.copy(alpha = 0.7f))
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(5.dp),
                                    modifier = Modifier.padding(horizontal = 11.dp, vertical = 7.dp)
                                ) {
                                    Icon(
                                        imageVector = Icons.Outlined.GraphicEq,
                                        contentDescription = "NawakLive",
                                        tint = MaterialTheme.colorScheme.primary,
                                        modifier = Modifier.size(15.dp)
                                    )
                                    Text(
                                        text = "Live",
                                        style = MaterialTheme.typography.labelSmall,
                                        fontWeight = FontWeight.SemiBold
                                    )
                                }
                            }
                        }

                        // Expressive Round Send / Stop Button
                        if (isStreaming) {
                            Surface(
                                onClick = onStopStreaming,
                                shape = CircleShape,
                                color = MaterialTheme.colorScheme.errorContainer,
                                contentColor = MaterialTheme.colorScheme.onErrorContainer,
                                modifier = Modifier.size(40.dp)
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(Icons.Outlined.Stop, contentDescription = "Hentikan", modifier = Modifier.size(19.dp))
                                }
                            }
                        } else {
                            val canSend = draft.isNotBlank()
                            Surface(
                                onClick = {
                                    if (canSend) {
                                        val kind = selectedFlowKind
                                        selectedFlowKind = null
                                        onSend(null, kind)
                                    } else {
                                        onOpenLive()
                                    }
                                },
                                shape = CircleShape,
                                color = if (canSend) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.primaryContainer,
                                contentColor = if (canSend) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onPrimaryContainer,
                                modifier = Modifier.size(40.dp)
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(
                                        imageVector = if (canSend) Icons.Outlined.ArrowUpward else Icons.Outlined.GraphicEq,
                                        contentDescription = if (canSend) "Kirim" else "NawakLive",
                                        modifier = Modifier.size(19.dp)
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

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun AssistantMessageCleanBlock(
    msg: PreviewMessage,
    palette: NawakLauncherPalette,
    expression: NawakExpression,
    onCopy: (String) -> Unit,
    onRegenerate: () -> Unit,
    canRegenerate: Boolean,
    onSpeakText: (String) -> Unit,
    onFeedback: (String, MessageFeedback) -> Unit,
    onOpenUrl: (String) -> Unit,
    onDownloadMedia: (MediaAttachmentData) -> Unit,
    onOpenMedia: (MediaAttachmentData) -> Unit,
    onHandoffShare: () -> Unit
) {
    val ext = LocalNawakColors.current
    Column(
        verticalArrangement = Arrangement.spacedBy(10.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        // Mini Header: Mascot + Mode Name + Subtle Status
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            NawakMascotAvatar(
                size = 24.dp,
                palette = palette,
                expression = expression,
                framed = true,
                frameSize = 30.dp,
                frameCorner = 11.dp
            )
            Text(
                text = msg.agentLabel ?: msg.modelLabel ?: "NawakNgobrol",
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.Bold
            )
            val metaText = listOfNotNull(
                msg.liveStatus?.takeIf { it.isNotBlank() },
                msg.latencyMs?.let { "${it} ms" }
            ).joinToString(" · ")
            if (metaText.isNotBlank()) {
                Text(
                    text = metaText,
                    style = MaterialTheme.typography.labelSmall,
                    color = if (msg.hasError) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }

        // Clean Borderless Rich Markdown Body
        if (msg.text.isNotBlank()) {
            NawakRichMarkdownText(
                markdown = msg.text,
                onCopyCode = onCopy
            )
        } else if (msg.isStreaming) {
            Text(
                text = "Menyusun jawaban...",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        // Explicit Code Card if provided separately
        if (!msg.codeText.isNullOrBlank()) {
            CodeBlockCard(
                lang = msg.codeLang ?: "code",
                title = msg.codeTitle ?: "Snippet",
                code = msg.codeText,
                onCopy = { onCopy(msg.codeText) }
            )
        }

        // Media Preview Cards (Pollinations Image / Google Flow Video / PDF)
        msg.media?.let { media ->
            when (media.kind.lowercase()) {
                "image" -> FlowImagePreviewCard(
                    media = media,
                    onDownload = { onDownloadMedia(media) },
                    onOpen = { onOpenMedia(media) }
                )
                "video" -> FlowVideoPreviewCard(
                    media = media,
                    onOpen = { onOpenMedia(media) },
                    onDownload = { onDownloadMedia(media) }
                )
                else -> FlowPdfDownloadCard(
                    media = media,
                    onDownload = { onDownloadMedia(media) },
                    onOpen = { onOpenMedia(media) }
                )
            }
        }

        // Grounding / Flow Links
        if (msg.groundingSources.isNotEmpty()) {
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                msg.groundingSources.forEach { src ->
                    Surface(
                        onClick = { onOpenUrl(src.uri) },
                        shape = CircleShape,
                        color = MaterialTheme.colorScheme.surfaceContainerHigh,
                        border = BorderStroke(1.dp, ext.cardBorder.copy(alpha = 0.7f))
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(5.dp),
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.Link,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.size(13.dp)
                            )
                            Text(
                                text = src.title,
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.Medium,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }
            }
        }

        // Minimalist Icon Action Bar (Salin, Regenerate, Baca Suara/TTS, Handoff, Feedback)
        if (!msg.isStreaming && msg.text.isNotBlank()) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(2.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                IconButton(
                    onClick = { onCopy(msg.text) },
                    modifier = Modifier.size(34.dp)
                ) {
                    Icon(
                        imageVector = Icons.Outlined.ContentCopy,
                        contentDescription = "Salin",
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(16.dp)
                    )
                }

                if (canRegenerate) {
                    IconButton(
                        onClick = onRegenerate,
                        modifier = Modifier.size(34.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.Refresh,
                            contentDescription = "Buat Ulang",
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.size(16.dp)
                        )
                    }
                }

                IconButton(
                    onClick = { onSpeakText(msg.text) },
                    modifier = Modifier.size(34.dp)
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Outlined.VolumeUp,
                        contentDescription = "Baca Suara",
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(16.dp)
                    )
                }

                IconButton(
                    onClick = onHandoffShare,
                    modifier = Modifier.size(34.dp)
                ) {
                    Icon(
                        imageVector = Icons.Outlined.Share,
                        contentDescription = "Handoff",
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(16.dp)
                    )
                }

                Spacer(Modifier.weight(1f))

                IconButton(
                    onClick = {
                        onFeedback(
                            msg.id,
                            if (msg.feedback == MessageFeedback.HELPFUL) MessageFeedback.NONE else MessageFeedback.HELPFUL
                        )
                    },
                    modifier = Modifier.size(32.dp)
                ) {
                    Icon(
                        imageVector = Icons.Outlined.ThumbUp,
                        contentDescription = "Membantu",
                        tint = if (msg.feedback == MessageFeedback.HELPFUL) MaterialTheme.colorScheme.primary
                        else MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.7f),
                        modifier = Modifier.size(15.dp)
                    )
                }

                IconButton(
                    onClick = {
                        onFeedback(
                            msg.id,
                            if (msg.feedback == MessageFeedback.NEEDS_WORK) MessageFeedback.NONE else MessageFeedback.NEEDS_WORK
                        )
                    },
                    modifier = Modifier.size(32.dp)
                ) {
                    Icon(
                        imageVector = Icons.Outlined.ThumbDown,
                        contentDescription = "Perlu perbaikan",
                        tint = if (msg.feedback == MessageFeedback.NEEDS_WORK) MaterialTheme.colorScheme.error
                        else MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.7f),
                        modifier = Modifier.size(15.dp)
                    )
                }
            }
        }
    }
}

@Composable
private fun FlowImagePreviewCard(
    media: MediaAttachmentData,
    onDownload: () -> Unit,
    onOpen: () -> Unit
) {
    val ext = LocalNawakColors.current
    var bmp by remember(media.url) { mutableStateOf<Bitmap?>(null) }
    LaunchedEffect(media.url) {
        bmp = NawakApiClient.fetchImageBitmap(media.url)
    }
    Surface(
        shape = RoundedCornerShape(22.dp),
        color = MaterialTheme.colorScheme.surfaceContainerLow,
        border = BorderStroke(1.dp, ext.cardBorder),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column {
            if (bmp != null) {
                Image(
                    bitmap = bmp!!.asImageBitmap(),
                    contentDescription = media.filename,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(min = 180.dp, max = 280.dp)
                        .clip(RoundedCornerShape(topStart = 22.dp, topEnd = 22.dp))
                        .clickable { onOpen() }
                )
            } else {
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(140.dp)
                        .background(MaterialTheme.colorScheme.surfaceContainer)
                        .clickable { onOpen() }
                ) {
                    Text(
                        text = "Memuat gambar ${media.filename}...",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 12.dp, vertical = 10.dp)
            ) {
                Text(
                    text = media.filename,
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.weight(1f)
                )
                Spacer(Modifier.width(8.dp))
                Surface(
                    onClick = onDownload,
                    shape = CircleShape,
                    color = MaterialTheme.colorScheme.primary,
                    contentColor = MaterialTheme.colorScheme.onPrimary
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                    ) {
                        Icon(Icons.Outlined.Download, contentDescription = null, modifier = Modifier.size(14.dp))
                        Text("Unduh", style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

@Composable
private fun FlowVideoPreviewCard(
    media: MediaAttachmentData,
    onOpen: () -> Unit,
    onDownload: () -> Unit
) {
    val ext = LocalNawakColors.current
    Surface(
        shape = RoundedCornerShape(22.dp),
        color = MaterialTheme.colorScheme.surfaceContainerLow,
        border = BorderStroke(1.dp, ext.cardBorder),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.padding(14.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = MaterialTheme.colorScheme.primaryContainer,
                    modifier = Modifier.size(42.dp)
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(Icons.Outlined.Movie, contentDescription = null, tint = MaterialTheme.colorScheme.onPrimaryContainer)
                    }
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text("Video Google Flow Siap", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                    Text(
                        text = media.filename,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                Surface(
                    onClick = onOpen,
                    shape = CircleShape,
                    color = MaterialTheme.colorScheme.primary,
                    contentColor = MaterialTheme.colorScheme.onPrimary,
                    modifier = Modifier.weight(1f)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.Center,
                        modifier = Modifier.padding(vertical = 9.dp)
                    ) {
                        Icon(Icons.Outlined.PlayArrow, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Putar Video", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                    }
                }
                Surface(
                    onClick = onDownload,
                    shape = CircleShape,
                    color = MaterialTheme.colorScheme.surface,
                    border = BorderStroke(1.dp, ext.cardBorder)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 9.dp)
                    ) {
                        Icon(Icons.Outlined.Download, contentDescription = null, modifier = Modifier.size(15.dp))
                        Text("MP4", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

@Composable
private fun FlowPdfDownloadCard(
    media: MediaAttachmentData,
    onDownload: () -> Unit,
    onOpen: () -> Unit
) {
    val ext = LocalNawakColors.current
    val sizeText = media.sizeBytes?.let {
        if (it >= 1024 * 1024) String.format("%.1f MB", it / (1024.0 * 1024.0))
        else "${maxOf(1L, it / 1024L)} KB"
    } ?: "PDF"
    Surface(
        shape = RoundedCornerShape(22.dp),
        color = MaterialTheme.colorScheme.surfaceContainerLow,
        border = BorderStroke(1.dp, ext.cardBorder),
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
            modifier = Modifier
                .fillMaxWidth()
                .clickable { onOpen() }
                .padding(14.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.weight(1f)
            ) {
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = MaterialTheme.colorScheme.primaryContainer,
                    modifier = Modifier.size(42.dp)
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(Icons.Outlined.Description, contentDescription = null, tint = MaterialTheme.colorScheme.onPrimaryContainer)
                    }
                }
                Column {
                    Text(
                        text = media.title ?: media.filename,
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Text(
                        text = listOfNotNull(
                            media.pageCount?.let { "$it halaman" },
                            sizeText,
                            media.filename
                        ).joinToString(" · "),
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
            Spacer(Modifier.width(8.dp))
            Surface(
                onClick = onDownload,
                shape = CircleShape,
                color = MaterialTheme.colorScheme.primary,
                contentColor = MaterialTheme.colorScheme.onPrimary
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
                ) {
                    Icon(Icons.Outlined.Download, contentDescription = null, modifier = Modifier.size(15.dp))
                    Text("PDF", style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}
