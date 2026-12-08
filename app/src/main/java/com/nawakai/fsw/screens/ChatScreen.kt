package com.nawakai.fsw.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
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
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.VolumeUp
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.ArrowUpward
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.ChatBubbleOutline
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.KeyboardArrowDown
import androidx.compose.material.icons.outlined.Menu
import androidx.compose.material.icons.outlined.OpenInNew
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
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.nawakai.fsw.components.CodeBlockCard
import com.nawakai.fsw.components.NawakMascotAvatar
import com.nawakai.fsw.components.NawakTopCircleButton
import com.nawakai.fsw.components.UserInitialsBadge
import com.nawakai.fsw.state.AgentPersona
import com.nawakai.fsw.state.BottomSwitchMode
import com.nawakai.fsw.state.ConversationItem
import com.nawakai.fsw.state.MessageFeedback
import com.nawakai.fsw.state.MessageRole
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
    bottomMode: BottomSwitchMode,
    onChangeBottomMode: (BottomSwitchMode) -> Unit,
    draft: String,
    onDraftChange: (String) -> Unit,
    activeAttachment: String?,
    onClearAttachment: () -> Unit,
    onOpenAttachmentPicker: () -> Unit,
    isStreaming: Boolean,
    onSend: (String?) -> Unit,
    onStopStreaming: () -> Unit,
    onNewChat: () -> Unit,
    onOpenDrawer: () -> Unit,
    onOpenProfile: () -> Unit,
    onOpenLive: () -> Unit,
    onCopy: (String) -> Unit,
    onSpeakText: (String) -> Unit,
    onFeedback: (String, MessageFeedback) -> Unit,
    onHandoffShare: () -> Unit
) {
    val ext = LocalNawakColors.current
    val uriHandler = LocalUriHandler.current
    var agentMenuOpen by remember { mutableStateOf(false) }
    var wsMenuOpen by remember { mutableStateOf(false) }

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
        // Top Bar: Menu + Agent Persona Dropdown + Workspace Dropdown + NewChat & Profile
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 10.dp)
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                NawakTopCircleButton(
                    icon = Icons.Outlined.Menu,
                    contentDescription = "Drawer",
                    onClick = onOpenDrawer
                )
                Box {
                    Surface(
                        onClick = { agentMenuOpen = true },
                        shape = CircleShape,
                        color = MaterialTheme.colorScheme.surfaceContainer,
                        border = BorderStroke(1.dp, ext.cardBorder)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                        ) {
                            NawakMascotAvatar(
                                size = 22.dp,
                                palette = palette,
                                expression = if (isStreaming) NawakExpression.CURIOUS else agentPersona.expression
                            )
                            Text(
                                text = agentPersona.shortLabel,
                                style = MaterialTheme.typography.labelLarge,
                                fontWeight = FontWeight.Bold
                            )
                            Icon(Icons.Outlined.KeyboardArrowDown, contentDescription = null, modifier = Modifier.size(16.dp))
                        }
                    }
                    DropdownMenu(expanded = agentMenuOpen, onDismissRequest = { agentMenuOpen = false }) {
                        AgentPersona.entries.forEach { persona ->
                            DropdownMenuItem(
                                text = {
                                    Column {
                                        Text(persona.nameLabel, fontWeight = FontWeight.Bold)
                                        Text(persona.role, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    }
                                },
                                leadingIcon = {
                                    NawakMascotAvatar(size = 24.dp, palette = palette, expression = persona.expression)
                                },
                                onClick = {
                                    onChangeAgentPersona(persona)
                                    agentMenuOpen = false
                                }
                            )
                        }
                    }
                }
            }

            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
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
                            Icon(Icons.Outlined.FolderOpen, contentDescription = null, modifier = Modifier.size(15.dp))
                            Text(
                                text = activeWorkspace?.name?.take(12) ?: "Workspace",
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.SemiBold,
                                maxLines = 1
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
                NawakTopCircleButton(
                    icon = Icons.Outlined.Add,
                    contentDescription = "Obrolan baru",
                    onClick = onNewChat
                )
                UserInitialsBadge(nickname = nickname, onClick = onOpenProfile, size = 40.dp)
            }
        }

        // Conversation Body or Empty Hero
        if (messages.isEmpty()) {
            LazyColumn(
                verticalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp)
            ) {
                item {
                    Spacer(Modifier.height(14.dp))
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        NawakMascotAvatar(
                            size = 86.dp,
                            palette = palette,
                            expression = expression,
                            framed = true,
                            frameSize = 102.dp,
                            frameCorner = 28.dp
                        )
                        Text(
                            text = "Hai $nickname, ada ide apa hari ini?",
                            style = MaterialTheme.typography.headlineMedium,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = "Gunakan Mode Obrolan untuk tanya cepat atau geser ke NawakStudio untuk 3 agen paralel.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Spacer(Modifier.height(10.dp))
                }
                items(NawakPreviewDefaults.quickStarterChips) { chip ->
                    val idx = NawakPreviewDefaults.quickStarterChips.indexOf(chip) + 1
                    Surface(
                        onClick = { onSend(chip) },
                        shape = RoundedCornerShape(22.dp),
                        color = MaterialTheme.colorScheme.surface,
                        border = BorderStroke(1.dp, ext.cardBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            modifier = Modifier.padding(14.dp)
                        ) {
                            Surface(
                                shape = CircleShape,
                                color = MaterialTheme.colorScheme.primaryContainer
                            ) {
                                Text(
                                    text = "0$idx",
                                    style = MaterialTheme.typography.labelSmall,
                                    fontWeight = FontWeight.Bold,
                                    color = MaterialTheme.colorScheme.onPrimaryContainer,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                                )
                            }
                            Text(chip, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium)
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
                    .padding(horizontal = 14.dp)
            ) {
                items(messages, key = { it.id }) { msg ->
                    if (msg.role == MessageRole.USER) {
                        Row(
                            horizontalArrangement = Arrangement.End,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(
                                horizontalAlignment = Alignment.End,
                                verticalArrangement = Arrangement.spacedBy(6.dp),
                                modifier = Modifier.widthIn(max = 310.dp)
                            ) {
                                if (!msg.attachmentLabel.isNullOrBlank()) {
                                    Surface(
                                        shape = CircleShape,
                                        color = MaterialTheme.colorScheme.primaryContainer
                                    ) {
                                        Text(
                                            text = "Lampiran: ${msg.attachmentLabel}",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = MaterialTheme.colorScheme.onPrimaryContainer,
                                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                        )
                                    }
                                }
                                Surface(
                                    shape = RoundedCornerShape(24.dp, 24.dp, 6.dp, 24.dp),
                                    color = MaterialTheme.colorScheme.primaryContainer,
                                    contentColor = MaterialTheme.colorScheme.onPrimaryContainer
                                ) {
                                    Text(
                                        text = msg.text,
                                        style = MaterialTheme.typography.bodyLarge,
                                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp)
                                    )
                                }
                            }
                        }
                    } else {
                        AssistantMessageBlock(
                            msg = msg,
                            palette = palette,
                            defaultExpression = expression,
                            activeAgentName = agentPersona.nameLabel,
                            onCopy = onCopy,
                            onSpeakText = onSpeakText,
                            onFeedback = onFeedback,
                            onHandoffShare = onHandoffShare,
                            onOpenUrl = { uri -> runCatching { uriHandler.openUri(uri) } }
                        )
                    }
                }
            }
        }

        // Gemini-style Rounded Bottom Composer + Dual-Mode Switcher (Mockup 03)
        Column(
            verticalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier
                .fillMaxWidth()
                .background(MaterialTheme.colorScheme.background)
                .padding(horizontal = 14.dp, vertical = 8.dp)
                .navigationBarsPadding()
        ) {
            if (!activeAttachment.isNullOrBlank()) {
                Surface(
                    shape = CircleShape,
                    color = MaterialTheme.colorScheme.primaryContainer,
                    border = BorderStroke(1.dp, ext.cardBorder)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        modifier = Modifier.padding(start = 12.dp, end = 6.dp, top = 4.dp, bottom = 4.dp)
                    ) {
                        Text(
                            text = activeAttachment,
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.onPrimaryContainer
                        )
                        IconButton(onClick = onClearAttachment, modifier = Modifier.size(24.dp)) {
                            Icon(Icons.Outlined.Close, contentDescription = "Hapus lampiran", modifier = Modifier.size(14.dp))
                        }
                    }
                }
            }

            // Rounded Composer Pill
            Surface(
                shape = CircleShape,
                color = MaterialTheme.colorScheme.surfaceContainer,
                border = BorderStroke(1.dp, ext.cardBorder),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    modifier = Modifier.padding(horizontal = 6.dp, vertical = 6.dp)
                ) {
                    Surface(
                        onClick = onOpenAttachmentPicker,
                        shape = CircleShape,
                        color = MaterialTheme.colorScheme.surface,
                        modifier = Modifier.size(42.dp)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(Icons.Outlined.Add, contentDescription = "Lampiran", modifier = Modifier.size(20.dp))
                        }
                    }

                    BasicTextField(
                        value = draft,
                        onValueChange = onDraftChange,
                        textStyle = MaterialTheme.typography.bodyLarge.copy(color = MaterialTheme.colorScheme.onSurface),
                        cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
                        maxLines = 4,
                        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),
                        keyboardActions = KeyboardActions(onSend = { onSend(null) }),
                        decorationBox = { inner ->
                            Box(
                                contentAlignment = Alignment.CenterStart,
                                modifier = Modifier
                                    .heightIn(min = 38.dp)
                                    .padding(horizontal = 6.dp)
                            ) {
                                if (draft.isEmpty()) {
                                    Text(
                                        text = "Tanya Nawak apa saja...",
                                        style = MaterialTheme.typography.bodyLarge,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                                inner()
                            }
                        },
                        modifier = Modifier.weight(1f)
                    )

                    Surface(
                        onClick = onOpenLive,
                        shape = CircleShape,
                        color = MaterialTheme.colorScheme.surface,
                        modifier = Modifier.size(42.dp)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(Icons.Outlined.GraphicEq, contentDescription = "NawakLive", modifier = Modifier.size(19.dp))
                        }
                    }

                    val canSend = draft.isNotBlank() || !activeAttachment.isNullOrBlank()
                    Surface(
                        onClick = { if (isStreaming) onStopStreaming() else if (canSend) onSend(null) },
                        shape = CircleShape,
                        color = if (isStreaming) {
                            MaterialTheme.colorScheme.error
                        } else if (canSend) {
                            MaterialTheme.colorScheme.primary
                        } else {
                            MaterialTheme.colorScheme.surfaceContainerHigh
                        },
                        contentColor = if (isStreaming) {
                            MaterialTheme.colorScheme.onError
                        } else if (canSend) {
                            MaterialTheme.colorScheme.onPrimary
                        } else {
                            MaterialTheme.colorScheme.onSurfaceVariant
                        },
                        modifier = Modifier.size(42.dp)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                imageVector = if (isStreaming) Icons.Outlined.Stop else Icons.Outlined.ArrowUpward,
                                contentDescription = if (isStreaming) "Stop" else "Kirim",
                                modifier = Modifier.size(20.dp)
                            )
                        }
                    }
                }
            }

            // Dual-Mode Pill Switcher: Obrolan <-> Studio
            Surface(
                shape = CircleShape,
                color = MaterialTheme.colorScheme.surfaceContainerLow,
                border = BorderStroke(1.dp, ext.cardBorder),
                modifier = Modifier.align(Alignment.CenterHorizontally)
            ) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                    modifier = Modifier.padding(4.dp)
                ) {
                    BottomSwitchMode.entries.forEach { m ->
                        val active = m == bottomMode
                        Surface(
                            onClick = { onChangeBottomMode(m) },
                            shape = CircleShape,
                            color = if (active) MaterialTheme.colorScheme.primary else Color.Transparent,
                            contentColor = if (active) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                modifier = Modifier.padding(horizontal = 16.dp, vertical = 7.dp)
                            ) {
                                Icon(
                                    imageVector = if (m == BottomSwitchMode.STUDIO) Icons.Outlined.AutoAwesome else Icons.Outlined.ChatBubbleOutline,
                                    contentDescription = null,
                                    modifier = Modifier.size(15.dp)
                                )
                                Text(m.label, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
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
private fun AssistantMessageBlock(
    msg: PreviewMessage,
    palette: NawakLauncherPalette,
    defaultExpression: NawakExpression,
    activeAgentName: String,
    onCopy: (String) -> Unit,
    onSpeakText: (String) -> Unit,
    onFeedback: (String, MessageFeedback) -> Unit,
    onHandoffShare: () -> Unit,
    onOpenUrl: (String) -> Unit
) {
    val ext = LocalNawakColors.current
    val expr = when {
        msg.hasError -> NawakExpression.FRUSTRATED
        msg.isStreaming -> NawakExpression.CURIOUS
        else -> defaultExpression
    }

    Column(
        verticalArrangement = Arrangement.spacedBy(10.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            NawakMascotAvatar(
                size = 28.dp,
                palette = palette,
                expression = expr,
                framed = true,
                frameSize = 34.dp,
                frameCorner = 12.dp
            )
            Column {
                Text(
                    text = msg.agentLabel ?: msg.modelLabel ?: activeAgentName,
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
                            Surface(
                                onClick = { onOpenUrl(src.uri) },
                                shape = CircleShape,
                                color = MaterialTheme.colorScheme.surfaceContainer,
                                border = BorderStroke(1.dp, ext.cardBorder)
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                                ) {
                                    Text(src.title, style = MaterialTheme.typography.labelSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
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
