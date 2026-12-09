package com.nawakai.fsw.screens

import android.graphics.Bitmap
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.VolumeUp
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.ArrowUpward
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.ChatBubbleOutline
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.Image
import androidx.compose.material.icons.outlined.KeyboardArrowDown
import androidx.compose.material.icons.outlined.Menu
import androidx.compose.material.icons.outlined.Movie
import androidx.compose.material.icons.outlined.NorthEast
import androidx.compose.material.icons.outlined.OpenInNew
import androidx.compose.material.icons.outlined.PlayArrow
import androidx.compose.material.icons.outlined.Share
import androidx.compose.material.icons.outlined.Stop
import androidx.compose.material.icons.outlined.ThumbDown
import androidx.compose.material.icons.outlined.ThumbUp
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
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
import com.nawakai.fsw.components.NawakMascotAvatar
import com.nawakai.fsw.components.NawakTopCircleButton
import com.nawakai.fsw.components.UserInitialsBadge
import com.nawakai.fsw.state.AgentPersona
import com.nawakai.fsw.state.ConversationItem
import com.nawakai.fsw.state.FlowGenerateKind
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
    onHandoffShare: () -> Unit
) {
    val ext = LocalNawakColors.current
    val context = LocalContext.current
    val uriHandler = LocalUriHandler.current
    var modeMenuOpen by remember { mutableStateOf(false) }
    var wsMenuOpen by remember { mutableStateOf(false) }
    var plusMenuOpen by remember { mutableStateOf(false) }
    var selectedFlowKind by rememberSaveable { mutableStateOf<FlowGenerateKind?>(null) }

    val messages = conversation?.messages.orEmpty()
    val listState = rememberLazyListState()

    LaunchedEffect(messages.size, messages.lastOrNull()?.text?.length) {
        if (messages.isNotEmpty()) {
            listState.animateScrollToItem(messages.lastIndex)
        }
    }

    val activeWorkspace = workspaces.firstOrNull { it.id == activeWorkspaceId } ?: workspaces.firstOrNull()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .imePadding()
    ) {
        // Clean ChatGPT-style Top Bar: Menu | Compact Mode Dropdown | NewChat (+) | Profile
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 10.dp)
        ) {
            NawakTopCircleButton(
                icon = Icons.Outlined.Menu,
                contentDescription = "Drawer",
                onClick = onOpenDrawer
            )

            Box {
                Surface(
                    onClick = { modeMenuOpen = true },
                    shape = CircleShape,
                    color = MaterialTheme.colorScheme.surfaceContainer,
                    border = BorderStroke(1.dp, ext.cardBorder)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(7.dp),
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                    ) {
                        NawakMascotAvatar(
                            size = 22.dp,
                            palette = palette,
                            expression = if (isStreaming) NawakExpression.CURIOUS else agentPersona.expression
                        )
                        Text(
                            text = "NawakNgobrol",
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.Bold
                        )
                        Icon(Icons.Outlined.KeyboardArrowDown, contentDescription = null, modifier = Modifier.size(16.dp))
                    }
                }

                DropdownMenu(expanded = modeMenuOpen, onDismissRequest = { modeMenuOpen = false }) {
                    NawakCoreMode.entries.forEach { mode ->
                        val icon = when (mode) {
                            NawakCoreMode.NGOBROL -> Icons.Outlined.ChatBubbleOutline
                            NawakCoreMode.STUDIO -> Icons.Outlined.AutoAwesome
                            NawakCoreMode.LIVE -> Icons.Outlined.GraphicEq
                        }
                        DropdownMenuItem(
                            text = {
                                Column {
                                    Text(
                                        mode.label,
                                        fontWeight = if (mode == NawakCoreMode.NGOBROL) FontWeight.Bold else FontWeight.SemiBold,
                                        color = if (mode == NawakCoreMode.NGOBROL) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface
                                    )
                                    Text(mode.subtitle, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                            },
                            leadingIcon = {
                                Icon(icon, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                            },
                            onClick = {
                                modeMenuOpen = false
                                onSwitchCoreMode(mode)
                            }
                        )
                    }
                    HorizontalDivider(color = ext.cardBorder)
                    AgentPersona.entries.forEach { persona ->
                        DropdownMenuItem(
                            text = {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Text(persona.shortLabel, fontWeight = if (persona == agentPersona) FontWeight.Bold else FontWeight.Normal)
                                    Text("· ${persona.role}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                            },
                            leadingIcon = {
                                NawakMascotAvatar(size = 22.dp, palette = palette, expression = persona.expression)
                            },
                            onClick = {
                                onChangeAgentPersona(persona)
                                modeMenuOpen = false
                            }
                        )
                    }
                }
            }

            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                NawakTopCircleButton(
                    icon = Icons.Outlined.Add,
                    contentDescription = "Percakapan baru",
                    onClick = onNewChat
                )
                UserInitialsBadge(nickname = nickname, onClick = onOpenProfile, size = 40.dp)
            }
        }

        // Conversation Body or Empty Clean Hero
        if (messages.isEmpty()) {
            LazyColumn(
                verticalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp)
            ) {
                item {
                    Spacer(Modifier.height(18.dp))
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        NawakMascotAvatar(
                            size = 82.dp,
                            palette = palette,
                            expression = expression,
                            framed = true,
                            frameSize = 98.dp,
                            frameCorner = 28.dp
                        )
                        Text(
                            text = "Hai, $nickname",
                            style = MaterialTheme.typography.headlineMedium,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = "Ngobrol santai, buat gambar, video Google Flow, atau dokumen PDF.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.padding(horizontal = 16.dp)
                        )
                    }
                    Spacer(Modifier.height(14.dp))
                }
                items(NawakPreviewDefaults.chatFlowStarters) { starter ->
                    val starterIcon = when (starter.flowKind) {
                        FlowGenerateKind.IMAGE -> Icons.Outlined.Image
                        FlowGenerateKind.VIDEO -> Icons.Outlined.Movie
                        FlowGenerateKind.PDF -> Icons.Outlined.Description
                        null -> Icons.Outlined.ChatBubbleOutline
                    }
                    Surface(
                        onClick = { onSend(starter.prompt, starter.flowKind) },
                        shape = RoundedCornerShape(22.dp),
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        border = BorderStroke(1.dp, ext.cardBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp)
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                                modifier = Modifier.weight(1f)
                            ) {
                                Surface(
                                    shape = RoundedCornerShape(12.dp),
                                    color = MaterialTheme.colorScheme.primaryContainer,
                                    modifier = Modifier.size(34.dp)
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Icon(
                                            starterIcon,
                                            contentDescription = null,
                                            tint = MaterialTheme.colorScheme.onPrimaryContainer,
                                            modifier = Modifier.size(18.dp)
                                        )
                                    }
                                }
                                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                    Text(
                                        text = starter.label,
                                        style = MaterialTheme.typography.labelLarge,
                                        fontWeight = FontWeight.Bold
                                    )
                                    Text(
                                        text = starter.prompt,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                            }
                            Icon(
                                Icons.Outlined.NorthEast,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.size(17.dp)
                            )
                        }
                    }
                }
            }
        } else {
            LazyColumn(
                state = listState,
                verticalArrangement = Arrangement.spacedBy(14.dp),
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp)
            ) {
                items(messages, key = { it.id }) { msg ->
                    if (msg.role == MessageRole.USER) {
                        Column(
                            horizontalAlignment = Alignment.End,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            if (!msg.attachmentLabel.isNullOrBlank()) {
                                Surface(
                                    shape = CircleShape,
                                    color = MaterialTheme.colorScheme.primaryContainer,
                                    modifier = Modifier.padding(bottom = 4.dp)
                                ) {
                                    Text(
                                        text = msg.attachmentLabel,
                                        style = MaterialTheme.typography.labelSmall,
                                        fontWeight = FontWeight.SemiBold,
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                    )
                                }
                            }
                            Surface(
                                shape = RoundedCornerShape(24.dp, 24.dp, 6.dp, 24.dp),
                                color = MaterialTheme.colorScheme.surfaceContainer,
                                border = BorderStroke(1.dp, ext.cardBorder),
                                modifier = Modifier.widthIn(max = 310.dp)
                            ) {
                                Text(
                                    text = msg.text,
                                    style = MaterialTheme.typography.bodyLarge,
                                    color = MaterialTheme.colorScheme.onSurface,
                                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp)
                                )
                            }
                        }
                    } else {
                        AssistantMessageCard(
                            msg = msg,
                            palette = palette,
                            expression = when {
                                msg.isStreaming -> NawakExpression.CURIOUS
                                msg.hasError -> NawakExpression.FRUSTRATED
                                msg.feedback == MessageFeedback.HELPFUL -> NawakExpression.PROUD
                                msg.feedback == MessageFeedback.NEEDS_WORK -> NawakExpression.UNSETTLED
                                else -> expression
                            },
                            onCopy = onCopy,
                            onSpeakText = onSpeakText,
                            onFeedback = onFeedback,
                            onOpenUrl = { url -> runCatching { uriHandler.openUri(url) } },
                            onDownloadMedia = { media ->
                                NawakSystemIntegration.downloadMediaToDownloads(
                                    context = context,
                                    url = media.url,
                                    filename = media.filename,
                                    mimeType = media.mimeType
                                )
                            },
                            onOpenMedia = { media ->
                                NawakSystemIntegration.openMedia(
                                    context = context,
                                    url = media.url,
                                    filename = media.filename,
                                    mimeType = media.mimeType
                                )
                            },
                            onHandoffShare = onHandoffShare
                        )
                    }
                }
                item { Spacer(Modifier.height(6.dp)) }
            }
        }

        // Single Clean Bottom Input Bar (ChatGPT Style)
        Surface(
            color = MaterialTheme.colorScheme.background,
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 14.dp, vertical = 10.dp)
        ) {
            Surface(
                shape = RoundedCornerShape(26.dp),
                color = MaterialTheme.colorScheme.surfaceContainer,
                border = BorderStroke(1.dp, ext.cardBorder),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                ) {
                    if (selectedFlowKind != null || !activeAttachment.isNullOrBlank()) {
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            selectedFlowKind?.let { kind ->
                                Surface(
                                    shape = CircleShape,
                                    color = MaterialTheme.colorScheme.primary,
                                    contentColor = MaterialTheme.colorScheme.onPrimary
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                    ) {
                                        Text(kind.badgeLabel, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
                                        Icon(
                                            Icons.Outlined.Close,
                                            contentDescription = "Reset Flow",
                                            modifier = Modifier
                                                .size(14.dp)
                                                .clickable { selectedFlowKind = null }
                                        )
                                    }
                                }
                            }
                            activeAttachment?.let { att ->
                                Surface(
                                    shape = CircleShape,
                                    color = MaterialTheme.colorScheme.primaryContainer
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                    ) {
                                        Text(att, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
                                        Icon(
                                            Icons.Outlined.Close,
                                            contentDescription = "Hapus lampiran",
                                            modifier = Modifier
                                                .size(14.dp)
                                                .clickable { onClearAttachment() }
                                        )
                                    }
                                }
                            }
                        }
                    }

                    BasicTextField(
                        value = draft,
                        onValueChange = onDraftChange,
                        textStyle = MaterialTheme.typography.bodyLarge.copy(color = MaterialTheme.colorScheme.onSurface),
                        cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
                        maxLines = 4,
                        decorationBox = { inner ->
                            if (draft.isEmpty()) {
                                val ph = when (selectedFlowKind) {
                                    FlowGenerateKind.IMAGE -> "Deskripsikan gambar yang ingin dibuat..."
                                    FlowGenerateKind.VIDEO -> "Deskripsikan klip video Google Flow..."
                                    FlowGenerateKind.PDF -> "Topik dokumen PDF yang ingin disusun..."
                                    null -> "Tanya Nawak apa saja..."
                                }
                                Text(
                                    text = ph,
                                    style = MaterialTheme.typography.bodyLarge,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            inner()
                        },
                        modifier = Modifier.fillMaxWidth()
                    )

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Box {
                                Surface(
                                    onClick = { plusMenuOpen = true },
                                    shape = CircleShape,
                                    color = MaterialTheme.colorScheme.surface,
                                    border = BorderStroke(1.dp, ext.cardBorder),
                                    modifier = Modifier.size(36.dp)
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Icon(Icons.Outlined.Add, contentDescription = "Menu Plus", modifier = Modifier.size(18.dp))
                                    }
                                }
                                DropdownMenu(expanded = plusMenuOpen, onDismissRequest = { plusMenuOpen = false }) {
                                    DropdownMenuItem(
                                        text = { Text("Lampirkan File / Konteks") },
                                        leadingIcon = { Icon(Icons.Outlined.FolderOpen, contentDescription = null, tint = MaterialTheme.colorScheme.primary) },
                                        onClick = {
                                            plusMenuOpen = false
                                            onOpenAttachmentPicker()
                                        }
                                    )
                                    DropdownMenuItem(
                                        text = { Text("Buat Gambar (Flow)") },
                                        leadingIcon = { Icon(Icons.Outlined.Image, contentDescription = null, tint = MaterialTheme.colorScheme.primary) },
                                        onClick = {
                                            selectedFlowKind = FlowGenerateKind.IMAGE
                                            plusMenuOpen = false
                                        }
                                    )
                                    DropdownMenuItem(
                                        text = { Text("Buat Video (Google Flow)") },
                                        leadingIcon = { Icon(Icons.Outlined.Movie, contentDescription = null, tint = MaterialTheme.colorScheme.primary) },
                                        onClick = {
                                            selectedFlowKind = FlowGenerateKind.VIDEO
                                            plusMenuOpen = false
                                        }
                                    )
                                    DropdownMenuItem(
                                        text = { Text("Buat Dokumen PDF") },
                                        leadingIcon = { Icon(Icons.Outlined.Description, contentDescription = null, tint = MaterialTheme.colorScheme.primary) },
                                        onClick = {
                                            selectedFlowKind = FlowGenerateKind.PDF
                                            plusMenuOpen = false
                                        }
                                    )
                                }
                            }

                            Box {
                                Surface(
                                    onClick = { wsMenuOpen = true },
                                    shape = CircleShape,
                                    color = MaterialTheme.colorScheme.surface,
                                    border = BorderStroke(1.dp, ext.cardBorder)
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(5.dp),
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp)
                                    ) {
                                        Icon(Icons.Outlined.FolderOpen, contentDescription = null, modifier = Modifier.size(14.dp))
                                        Text(
                                            text = activeWorkspace?.name?.take(14) ?: "Workspace",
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
                                            text = { Text(ws.name, fontWeight = if (ws.id == activeWorkspaceId) FontWeight.Bold else FontWeight.Normal) },
                                            onClick = {
                                                onSelectWorkspaceId(ws.id)
                                                wsMenuOpen = false
                                            }
                                        )
                                    }
                                }
                            }
                        }

                        if (isStreaming) {
                            Surface(
                                onClick = onStopStreaming,
                                shape = CircleShape,
                                color = MaterialTheme.colorScheme.surfaceContainerHigh,
                                border = BorderStroke(1.dp, ext.cardBorder)
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(5.dp),
                                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp)
                                ) {
                                    Icon(Icons.Outlined.Stop, contentDescription = "Stop", modifier = Modifier.size(16.dp))
                                    Text("Stop", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                                }
                            }
                        } else if (draft.isNotBlank()) {
                            Surface(
                                onClick = {
                                    val kind = selectedFlowKind
                                    selectedFlowKind = null
                                    onSend(null, kind)
                                },
                                shape = CircleShape,
                                color = MaterialTheme.colorScheme.primary,
                                contentColor = MaterialTheme.colorScheme.onPrimary
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(5.dp),
                                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp)
                                ) {
                                    Icon(Icons.Outlined.ArrowUpward, contentDescription = "Kirim", modifier = Modifier.size(16.dp))
                                    Text("Kirim", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                                }
                            }
                        } else {
                            Surface(
                                onClick = onOpenLive,
                                shape = CircleShape,
                                color = MaterialTheme.colorScheme.primary,
                                contentColor = MaterialTheme.colorScheme.onPrimary
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(5.dp),
                                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp)
                                ) {
                                    Icon(Icons.Outlined.GraphicEq, contentDescription = "NawakLive", modifier = Modifier.size(16.dp))
                                    Text("NawakLive", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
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
private fun AssistantMessageCard(
    msg: PreviewMessage,
    palette: NawakLauncherPalette,
    expression: NawakExpression,
    onCopy: (String) -> Unit,
    onSpeakText: (String) -> Unit,
    onFeedback: (String, MessageFeedback) -> Unit,
    onOpenUrl: (String) -> Unit,
    onDownloadMedia: (MediaAttachmentData) -> Unit,
    onOpenMedia: (MediaAttachmentData) -> Unit,
    onHandoffShare: () -> Unit
) {
    val ext = LocalNawakColors.current
    Column(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            NawakMascotAvatar(
                size = 30.dp,
                palette = palette,
                expression = expression,
                framed = true,
                frameSize = 36.dp,
                frameCorner = 12.dp
            )
            Column {
                Text(
                    text = msg.agentLabel ?: msg.modelLabel ?: "NawakNgobrol",
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.Bold
                )
                val statusText = listOfNotNull(
                    msg.liveStatus,
                    msg.latencyMs?.let { "${it}ms" }
                ).joinToString(" · ")
                if (statusText.isNotEmpty()) {
                    Text(
                        text = statusText,
                        style = MaterialTheme.typography.labelSmall,
                        color = if (msg.hasError) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }

        Surface(
            shape = RoundedCornerShape(24.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, ext.cardBorder),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.padding(16.dp)) {
                Text(
                    text = if (msg.text.isEmpty() && msg.isStreaming) "Nawak sedang menyusun jawaban..." else msg.text,
                    style = MaterialTheme.typography.bodyLarge,
                    color = MaterialTheme.colorScheme.onSurface
                )

                // Google Flow Media Cards (Image / Video / PDF)
                msg.media?.let { media ->
                    when (media.kind) {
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

                if (!msg.codeText.isNullOrBlank()) {
                    CodeBlockCard(
                        lang = msg.codeLang ?: "code",
                        title = msg.codeTitle ?: "Snippet",
                        code = msg.codeText,
                        onCopy = { onCopy(msg.codeText) }
                    )
                }

                if (msg.steps.isNotEmpty()) {
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        msg.steps.forEach { step ->
                            Surface(
                                shape = RoundedCornerShape(16.dp),
                                color = MaterialTheme.colorScheme.surfaceContainerLow,
                                border = BorderStroke(1.dp, ext.cardBorder),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                                    modifier = Modifier.padding(12.dp)
                                ) {
                                    Surface(shape = CircleShape, color = MaterialTheme.colorScheme.primaryContainer) {
                                        Text(
                                            text = step.number,
                                            style = MaterialTheme.typography.labelSmall,
                                            fontWeight = FontWeight.Bold,
                                            color = MaterialTheme.colorScheme.onPrimaryContainer,
                                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                                        )
                                    }
                                    Column {
                                        Text(step.title, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                                        Text(step.subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    }
                                }
                            }
                        }
                    }
                }

                if (!msg.noteText.isNullOrBlank()) {
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = MaterialTheme.colorScheme.secondaryContainer
                    ) {
                        Text(
                            text = msg.noteText,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSecondaryContainer,
                            modifier = Modifier.padding(12.dp)
                        )
                    }
                }

                if (msg.groundingSources.isNotEmpty()) {
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        msg.groundingSources.forEach { src ->
                            val isFlowCta = src.uri.contains("flow.google.com")
                            Surface(
                                onClick = { onOpenUrl(src.uri) },
                                shape = CircleShape,
                                color = if (isFlowCta) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceContainer,
                                contentColor = if (isFlowCta) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface,
                                border = if (isFlowCta) null else BorderStroke(1.dp, ext.cardBorder)
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                                    modifier = Modifier.padding(
                                        horizontal = if (isFlowCta) 14.dp else 10.dp,
                                        vertical = if (isFlowCta) 8.dp else 5.dp
                                    )
                                ) {
                                    Text(
                                        src.title,
                                        style = MaterialTheme.typography.labelSmall,
                                        fontWeight = if (isFlowCta) FontWeight.Bold else FontWeight.Normal,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Icon(Icons.Outlined.OpenInNew, contentDescription = null, modifier = Modifier.size(12.dp))
                                }
                            }
                        }
                    }
                }

                // Action Toolbar
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    IconButton(onClick = { onCopy(msg.text) }, modifier = Modifier.size(34.dp)) {
                        Icon(Icons.Outlined.ContentCopy, contentDescription = "Salin", modifier = Modifier.size(16.dp))
                    }
                    IconButton(onClick = { onSpeakText(msg.text) }, modifier = Modifier.size(34.dp)) {
                        Icon(Icons.AutoMirrored.Outlined.VolumeUp, contentDescription = "Dengarkan", modifier = Modifier.size(16.dp))
                    }
                    IconButton(
                        onClick = {
                            onFeedback(
                                msg.id,
                                if (msg.feedback == MessageFeedback.HELPFUL) MessageFeedback.NONE else MessageFeedback.HELPFUL
                            )
                        },
                        modifier = Modifier.size(34.dp)
                    ) {
                        Icon(
                            Icons.Outlined.ThumbUp,
                            contentDescription = "Suka",
                            tint = if (msg.feedback == MessageFeedback.HELPFUL) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.size(16.dp)
                        )
                    }
                    IconButton(
                        onClick = {
                            onFeedback(
                                msg.id,
                                if (msg.feedback == MessageFeedback.NEEDS_WORK) MessageFeedback.NONE else MessageFeedback.NEEDS_WORK
                            )
                        },
                        modifier = Modifier.size(34.dp)
                    ) {
                        Icon(
                            Icons.Outlined.ThumbDown,
                            contentDescription = "Perlu perbaikan",
                            tint = if (msg.feedback == MessageFeedback.NEEDS_WORK) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.size(16.dp)
                        )
                    }
                    Spacer(Modifier.weight(1f))
                    IconButton(onClick = onHandoffShare, modifier = Modifier.size(34.dp)) {
                        Icon(Icons.Outlined.Share, contentDescription = "Handoff", modifier = Modifier.size(16.dp))
                    }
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
        shape = RoundedCornerShape(20.dp),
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
                        .clip(RoundedCornerShape(topStart = 20.dp, topEnd = 20.dp))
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
        shape = RoundedCornerShape(20.dp),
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
                    Text(media.filename, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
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
        shape = RoundedCornerShape(20.dp),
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
