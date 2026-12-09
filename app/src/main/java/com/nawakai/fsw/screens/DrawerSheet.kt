package com.nawakai.fsw.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.ChatBubbleOutline
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Explore
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.Message
import androidx.compose.material.icons.outlined.PushPin
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.nawakai.fsw.NawakApkUpdater
import com.nawakai.fsw.components.NawakMascotAvatar
import com.nawakai.fsw.components.UserInitialsBadge
import com.nawakai.fsw.state.BottomSwitchMode
import com.nawakai.fsw.state.ConversationItem
import com.nawakai.fsw.state.NawakDestination
import com.nawakai.fsw.state.NawakExpression
import com.nawakai.fsw.state.NawakStrings
import com.nawakai.fsw.theme.LocalNawakColors
import com.nawakai.fsw.theme.NawakLauncherPalette

private data class DrawerModeShortcut(
    val title: String,
    val tag: String,
    val icon: ImageVector,
    val selected: Boolean,
    val onClick: () -> Unit
)

@Composable
fun NawakDrawerContent(
    destination: NawakDestination,
    nickname: String,
    palette: NawakLauncherPalette,
    conversations: List<ConversationItem>,
    activeConvId: String,
    historyQuery: String,
    onHistoryQueryChange: (String) -> Unit,
    onSelectDestination: (NawakDestination) -> Unit,
    onOpenLive: () -> Unit,
    onNewChat: () -> Unit,
    onSelectConversation: (ConversationItem) -> Unit,
    onTogglePin: (String) -> Unit,
    strings: NawakStrings,
    showCloseButton: Boolean = false,
    onClose: () -> Unit = {}
) {
    val ext = LocalNawakColors.current
    val d = ext.density
    var showAllPinned by remember { mutableStateOf(false) }

    val q = historyQuery.trim().lowercase()
    val filtered = remember(conversations, q) {
        if (q.isEmpty()) conversations
        else conversations.filter { c ->
            c.title.lowercase().contains(q) || c.messages.any { it.text.lowercase().contains(q) }
        }
    }

    val pinnedList = filtered.filter { it.pinned }
    val unpinnedList = filtered.filter { !it.pinned }
    val visiblePinned = if (showAllPinned) pinnedList else pinnedList.take(4)

    val todayItems = unpinnedList.filter { it.bucket.equals("Hari Ini", ignoreCase = true) }
    val yesterdayItems = unpinnedList.filter { it.bucket.equals("Kemarin", ignoreCase = true) }
    val last7DaysItems = unpinnedList.filter {
        !it.bucket.equals("Hari Ini", ignoreCase = true) && !it.bucket.equals("Kemarin", ignoreCase = true)
    }

    val modeShortcuts = listOf(
        DrawerModeShortcut(
            title = "NawakNgobrol",
            tag = "Chat & Flow",
            icon = Icons.Outlined.ChatBubbleOutline,
            selected = destination == NawakDestination.OBROLAN,
            onClick = { onSelectDestination(NawakDestination.OBROLAN) }
        ),
        DrawerModeShortcut(
            title = "NawakStudio",
            tag = "Preview · Code",
            icon = Icons.Outlined.AutoAwesome,
            selected = destination == NawakDestination.STUDIO,
            onClick = { onSelectDestination(NawakDestination.STUDIO) }
        ),
        DrawerModeShortcut(
            title = "NawakLive",
            tag = "Voice Orb",
            icon = Icons.Outlined.GraphicEq,
            selected = false,
            onClick = {
                onClose()
                onOpenLive()
            }
        )
    )

    Column(
        modifier = Modifier
            .fillMaxHeight()
            .fillMaxWidth()
            .background(MaterialTheme.colorScheme.surfaceContainerLow.copy(alpha = ext.glassAlpha))
            .statusBarsPadding()
            .navigationBarsPadding()
    ) {
        // Header + Top Search Bar (LastChat style)
        Column(
            verticalArrangement = Arrangement.spacedBy(10.dp),
            modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    NawakMascotAvatar(
                        size = 34.dp,
                        palette = palette,
                        expression = NawakExpression.HOPEFUL,
                        framed = true,
                        frameSize = 40.dp,
                        frameCorner = 14.dp
                    )
                    Column {
                        Text(
                            text = "NawakAi",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = strings.taglineShort,
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
                if (showCloseButton) {
                    IconButton(onClick = onClose, modifier = Modifier.size(36.dp)) {
                        Icon(Icons.Outlined.Close, contentDescription = "Tutup", modifier = Modifier.size(18.dp))
                    }
                }
            }

            // Always-accessible Search Bar + New Chat button
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Surface(
                    shape = CircleShape,
                    color = MaterialTheme.colorScheme.surfaceContainerHigh,
                    border = BorderStroke(1.dp, ext.cardBorder.copy(alpha = 0.7f)),
                    modifier = Modifier.weight(1f)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.Search,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.size(16.dp)
                        )
                        BasicTextField(
                            value = historyQuery,
                            onValueChange = onHistoryQueryChange,
                            singleLine = true,
                            textStyle = MaterialTheme.typography.bodySmall.copy(
                                color = MaterialTheme.colorScheme.onSurface
                            ),
                            cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
                            decorationBox = { inner ->
                                Box {
                                    if (historyQuery.isEmpty()) {
                                        Text(
                                            text = strings.searchHistoryPlaceholder,
                                            style = MaterialTheme.typography.bodySmall,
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
                        if (historyQuery.isNotEmpty()) {
                            Icon(
                                imageVector = Icons.Outlined.Close,
                                contentDescription = "Hapus pencarian",
                                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier
                                    .size(15.dp)
                                    .clickable { onHistoryQueryChange("") }
                            )
                        }
                    }
                }

                Surface(
                    onClick = onNewChat,
                    shape = CircleShape,
                    color = MaterialTheme.colorScheme.primary,
                    contentColor = MaterialTheme.colorScheme.onPrimary,
                    modifier = Modifier.size(38.dp)
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(Icons.Outlined.Message, contentDescription = strings.newChat, modifier = Modifier.size(17.dp))
                    }
                }
            }
        }

        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 12.dp)
        ) {
            // 3 Mode / Assistant Shortcut Cards with Tags
            Text(
                text = "Asisten & Mode",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.primary,
                fontWeight = FontWeight.Bold,
                modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
            )
            Column(verticalArrangement = Arrangement.spacedBy(5.dp)) {
                modeShortcuts.forEach { shortcut ->
                    Surface(
                        onClick = shortcut.onClick,
                        shape = RoundedCornerShape(18.dp),
                        color = if (shortcut.selected) MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.85f)
                        else MaterialTheme.colorScheme.surface,
                        border = BorderStroke(
                            1.dp,
                            if (shortcut.selected) MaterialTheme.colorScheme.primary.copy(alpha = 0.4f)
                            else ext.cardBorder.copy(alpha = 0.65f)
                        ),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp)
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                                modifier = Modifier.weight(1f)
                            ) {
                                Icon(
                                    imageVector = shortcut.icon,
                                    contentDescription = null,
                                    tint = if (shortcut.selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.size(18.dp)
                                )
                                Text(
                                    text = shortcut.title,
                                    style = MaterialTheme.typography.bodyMedium,
                                    fontWeight = if (shortcut.selected) FontWeight.Bold else FontWeight.SemiBold,
                                    color = if (shortcut.selected) MaterialTheme.colorScheme.onPrimaryContainer else MaterialTheme.colorScheme.onSurface,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            Surface(
                                shape = CircleShape,
                                color = if (shortcut.selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceContainerHigh
                            ) {
                                Text(
                                    text = shortcut.tag,
                                    style = MaterialTheme.typography.labelSmall,
                                    fontWeight = FontWeight.SemiBold,
                                    color = if (shortcut.selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                                )
                            }
                        }
                    }
                }
            }

            Spacer(Modifier.height(8.dp))

            // Quick utility row: Workspace & Skills + Full History
            Row(
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Surface(
                    onClick = { onSelectDestination(NawakDestination.EXPLORE_SKILLS) },
                    shape = RoundedCornerShape(14.dp),
                    color = if (destination == NawakDestination.EXPLORE_SKILLS || destination == NawakDestination.WORKSPACE)
                        MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surface,
                    border = BorderStroke(1.dp, ext.cardBorder.copy(alpha = 0.6f)),
                    modifier = Modifier.weight(1f)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.Center,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 8.dp)
                    ) {
                        Icon(Icons.Outlined.Explore, contentDescription = null, modifier = Modifier.size(15.dp))
                        Spacer(Modifier.width(5.dp))
                        Text("Workspace", style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.SemiBold, maxLines = 1)
                    }
                }
                Surface(
                    onClick = { onSelectDestination(NawakDestination.HISTORY) },
                    shape = RoundedCornerShape(14.dp),
                    color = if (destination == NawakDestination.HISTORY)
                        MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surface,
                    border = BorderStroke(1.dp, ext.cardBorder.copy(alpha = 0.6f)),
                    modifier = Modifier.weight(1f)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.Center,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 8.dp)
                    ) {
                        Icon(Icons.Outlined.History, contentDescription = null, modifier = Modifier.size(15.dp))
                        Spacer(Modifier.width(5.dp))
                        Text("Semua Riwayat", style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.SemiBold, maxLines = 1)
                    }
                }
            }

            // Pinned Section
            if (pinnedList.isNotEmpty()) {
                Spacer(Modifier.height(14.dp))
                DrawerGroupHeader(title = "Disematkan")
                visiblePinned.forEach { conv ->
                    DrawerConversationRow(
                        conv = conv,
                        active = conv.id == activeConvId && (destination == NawakDestination.OBROLAN || destination == NawakDestination.STUDIO),
                        verticalPadding = if (d.density.id == "compact") 6.dp else 8.dp,
                        onSelect = { onSelectConversation(conv) },
                        onTogglePin = { onTogglePin(conv.id) }
                    )
                }
                if (pinnedList.size > 4) {
                    Text(
                        text = if (showAllPinned) "Tampilkan lebih sedikit" else "Tampilkan ${pinnedList.size - 4} lainnya",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.primary,
                        fontWeight = FontWeight.SemiBold,
                        modifier = Modifier
                            .clip(CircleShape)
                            .clickable { showAllPinned = !showAllPinned }
                            .padding(horizontal = 10.dp, vertical = 6.dp)
                    )
                }
            }

            // Time-grouped Conversation Sections: Hari Ini, Kemarin, 7 Hari Terakhir
            if (todayItems.isNotEmpty()) {
                Spacer(Modifier.height(12.dp))
                DrawerGroupHeader(title = "Hari Ini")
                todayItems.forEach { conv ->
                    DrawerConversationRow(
                        conv = conv,
                        active = conv.id == activeConvId && (destination == NawakDestination.OBROLAN || destination == NawakDestination.STUDIO),
                        verticalPadding = if (d.density.id == "compact") 6.dp else 8.dp,
                        onSelect = { onSelectConversation(conv) },
                        onTogglePin = { onTogglePin(conv.id) }
                    )
                }
            }

            if (yesterdayItems.isNotEmpty()) {
                Spacer(Modifier.height(12.dp))
                DrawerGroupHeader(title = "Kemarin")
                yesterdayItems.forEach { conv ->
                    DrawerConversationRow(
                        conv = conv,
                        active = conv.id == activeConvId && (destination == NawakDestination.OBROLAN || destination == NawakDestination.STUDIO),
                        verticalPadding = if (d.density.id == "compact") 6.dp else 8.dp,
                        onSelect = { onSelectConversation(conv) },
                        onTogglePin = { onTogglePin(conv.id) }
                    )
                }
            }

            if (last7DaysItems.isNotEmpty()) {
                Spacer(Modifier.height(12.dp))
                DrawerGroupHeader(title = "7 Hari Terakhir")
                last7DaysItems.forEach { conv ->
                    DrawerConversationRow(
                        conv = conv,
                        active = conv.id == activeConvId && (destination == NawakDestination.OBROLAN || destination == NawakDestination.STUDIO),
                        verticalPadding = if (d.density.id == "compact") 6.dp else 8.dp,
                        onSelect = { onSelectConversation(conv) },
                        onTogglePin = { onTogglePin(conv.id) }
                    )
                }
            }

            if (filtered.isEmpty()) {
                Text(
                    text = "Tidak ada riwayat yang cocok.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 18.dp)
                )
            }

            Spacer(Modifier.height(14.dp))
        }

        HorizontalDivider(color = ext.cardBorder.copy(alpha = 0.7f))

        // Bottom Profile & Settings Bar
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 10.dp)
        ) {
            Surface(
                onClick = { onSelectDestination(NawakDestination.PROFILE) },
                shape = CircleShape,
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, ext.cardBorder.copy(alpha = 0.65f)),
                modifier = Modifier.weight(1f)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.padding(start = 4.dp, end = 12.dp, top = 4.dp, bottom = 4.dp)
                ) {
                    UserInitialsBadge(
                        nickname = nickname,
                        onClick = { onSelectDestination(NawakDestination.PROFILE) },
                        size = 36.dp
                    )
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = nickname,
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Text(
                            text = "v${NawakApkUpdater.CURRENT_VERSION}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }

            Spacer(Modifier.width(8.dp))

            Surface(
                onClick = { onSelectDestination(NawakDestination.SETTINGS) },
                shape = CircleShape,
                color = if (destination == NawakDestination.SETTINGS) MaterialTheme.colorScheme.primaryContainer
                else MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, ext.cardBorder.copy(alpha = 0.65f)),
                modifier = Modifier.size(44.dp)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(
                        imageVector = Icons.Outlined.Settings,
                        contentDescription = "Pengaturan",
                        tint = if (destination == NawakDestination.SETTINGS) MaterialTheme.colorScheme.primary
                        else MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(20.dp)
                    )
                }
            }
        }
    }
}

@Composable
private fun DrawerGroupHeader(title: String) {
    Text(
        text = title,
        style = MaterialTheme.typography.labelSmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        fontWeight = FontWeight.Bold,
        modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
    )
}

@Composable
private fun DrawerConversationRow(
    conv: ConversationItem,
    active: Boolean,
    verticalPadding: androidx.compose.ui.unit.Dp,
    onSelect: () -> Unit,
    onTogglePin: () -> Unit
) {
    Surface(
        onClick = onSelect,
        shape = RoundedCornerShape(16.dp),
        color = if (active) MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.65f) else Color.Transparent,
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 1.dp)
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
            modifier = Modifier.padding(start = 10.dp, end = 4.dp, top = verticalPadding, bottom = verticalPadding)
        ) {
            Icon(
                imageVector = if (conv.mode == BottomSwitchMode.STUDIO) Icons.Outlined.AutoAwesome else Icons.Outlined.ChatBubbleOutline,
                contentDescription = null,
                tint = if (active) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.size(15.dp)
            )
            Spacer(Modifier.width(8.dp))
            Text(
                text = conv.title,
                style = MaterialTheme.typography.bodySmall,
                fontWeight = if (active) FontWeight.Bold else FontWeight.Medium,
                color = if (active) MaterialTheme.colorScheme.onPrimaryContainer else MaterialTheme.colorScheme.onSurface,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.weight(1f)
            )
            IconButton(onClick = onTogglePin, modifier = Modifier.size(28.dp)) {
                Icon(
                    imageVector = Icons.Outlined.PushPin,
                    contentDescription = if (conv.pinned) "Lepas pin" else "Sematkan",
                    tint = if (conv.pinned) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.5f),
                    modifier = Modifier.size(13.dp)
                )
            }
        }
    }
}
