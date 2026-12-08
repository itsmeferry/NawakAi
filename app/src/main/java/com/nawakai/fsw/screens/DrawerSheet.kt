package com.nawakai.fsw.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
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
import androidx.compose.material.icons.outlined.EditNote
import androidx.compose.material.icons.outlined.Explore
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.PushPin
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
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
import com.nawakai.fsw.state.HistoryFilter
import com.nawakai.fsw.state.NawakDestination
import com.nawakai.fsw.state.NawakExpression
import com.nawakai.fsw.state.NawakStrings
import com.nawakai.fsw.state.filterConversations
import com.nawakai.fsw.theme.LocalNawakColors
import com.nawakai.fsw.theme.NawakLauncherPalette

private data class DrawerNavItem(
    val id: String,
    val dest: NawakDestination?,
    val label: String,
    val icon: ImageVector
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
    var searchOpen by rememberSaveable { mutableStateOf(historyQuery.isNotBlank()) }
    var showAllPinned by rememberSaveable { mutableStateOf(false) }

    val navItems = listOf(
        DrawerNavItem("obrolan", NawakDestination.OBROLAN, "NawakNgobrol", Icons.Outlined.ChatBubbleOutline),
        DrawerNavItem("studio", NawakDestination.STUDIO, "NawakStudio", Icons.Outlined.AutoAwesome),
        DrawerNavItem("live", null, "NawakLive", Icons.Outlined.GraphicEq),
        DrawerNavItem("skills", NawakDestination.EXPLORE_SKILLS, "Workspace & Skills", Icons.Outlined.Explore),
        DrawerNavItem("history", NawakDestination.HISTORY, "Riwayat", Icons.Outlined.History),
        DrawerNavItem("settings", NawakDestination.SETTINGS, "Setelan", Icons.Outlined.Settings)
    )

    val filtered = filterConversations(conversations, historyQuery, HistoryFilter.SEMUA)
    val pinnedList = filtered.filter { it.pinned }
    val unpinnedList = filtered.filter { !it.pinned }
    val visiblePinned = if (showAllPinned) pinnedList else pinnedList.take(4)

    Column(
        modifier = Modifier
            .fillMaxHeight()
            .background(MaterialTheme.colorScheme.surfaceContainerLow)
            .statusBarsPadding()
            .navigationBarsPadding()
    ) {
        Column(
            verticalArrangement = Arrangement.spacedBy(10.dp),
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 12.dp)
        ) {
            if (!searchOpen) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = MaterialTheme.colorScheme.surface,
                            border = BorderStroke(1.dp, ext.cardBorder),
                            modifier = Modifier.size(34.dp)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                NawakMascotAvatar(size = 24.dp, palette = palette, expression = NawakExpression.HOPEFUL)
                            }
                        }
                        Text("NawakAi", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    }
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        IconButton(onClick = { searchOpen = true }, modifier = Modifier.size(36.dp)) {
                            Icon(Icons.Outlined.Search, contentDescription = "Cari riwayat", modifier = Modifier.size(19.dp))
                        }
                        if (showCloseButton) {
                            IconButton(onClick = onClose, modifier = Modifier.size(36.dp)) {
                                Icon(Icons.Outlined.Close, contentDescription = "Tutup", modifier = Modifier.size(19.dp))
                            }
                        }
                    }
                }
            } else {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Surface(
                        shape = CircleShape,
                        color = MaterialTheme.colorScheme.surface,
                        border = BorderStroke(1.dp, ext.cardBorder),
                        modifier = Modifier
                            .weight(1f)
                            .height(40.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.padding(horizontal = 12.dp)
                        ) {
                            Icon(
                                Icons.Outlined.Search,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(Modifier.width(8.dp))
                            BasicTextField(
                                value = historyQuery,
                                onValueChange = onHistoryQueryChange,
                                singleLine = true,
                                textStyle = MaterialTheme.typography.bodyMedium.copy(
                                    color = MaterialTheme.colorScheme.onSurface
                                ),
                                cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
                                decorationBox = { inner ->
                                    if (historyQuery.isEmpty()) {
                                        Text(
                                            strings.searchHistoryPlaceholder,
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                    inner()
                                },
                                modifier = Modifier.fillMaxWidth()
                            )
                        }
                    }
                    TextButton(onClick = {
                        searchOpen = false
                        onHistoryQueryChange("")
                    }) {
                        Text("Batal", style = MaterialTheme.typography.labelMedium)
                    }
                }
            }

            Button(
                onClick = onNewChat,
                shape = CircleShape,
                colors = ButtonDefaults.buttonColors(
                    containerColor = MaterialTheme.colorScheme.primary,
                    contentColor = MaterialTheme.colorScheme.onPrimary
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(44.dp)
            ) {
                Icon(Icons.Outlined.EditNote, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text(strings.newChat, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
            }
        }

        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 10.dp)
        ) {
            navItems.forEach { item ->
                val selected = when (item.dest) {
                    NawakDestination.EXPLORE_SKILLS ->
                        destination == NawakDestination.EXPLORE_SKILLS || destination == NawakDestination.WORKSPACE
                    null -> false
                    else -> destination == item.dest
                }
                Surface(
                    onClick = {
                        if (item.dest != null) {
                            onSelectDestination(item.dest)
                        } else {
                            onClose()
                            onOpenLive()
                        }
                    },
                    shape = RoundedCornerShape(16.dp),
                    color = if (selected) MaterialTheme.colorScheme.surface else MaterialTheme.colorScheme.surfaceContainerLow,
                    tonalElevation = if (selected) 2.dp else 0.dp,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 2.dp)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp)
                    ) {
                        Icon(
                            item.icon,
                            contentDescription = null,
                            tint = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.size(19.dp)
                        )
                        Text(
                            text = item.label,
                            style = MaterialTheme.typography.bodyMedium,
                            fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                            color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
            }

            if (pinnedList.isNotEmpty()) {
                Spacer(Modifier.height(14.dp))
                Text(
                    text = "DISEMATKAN",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp)
                )
                visiblePinned.forEach { conv ->
                    val active = conv.id == activeConvId && destination == NawakDestination.OBROLAN
                    Surface(
                        onClick = { onSelectConversation(conv) },
                        shape = RoundedCornerShape(16.dp),
                        color = if (active) MaterialTheme.colorScheme.surface else MaterialTheme.colorScheme.surfaceContainerLow,
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 2.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                            modifier = Modifier.padding(start = 12.dp, end = 4.dp, top = 7.dp, bottom = 7.dp)
                        ) {
                            Icon(
                                if (conv.mode == BottomSwitchMode.STUDIO) Icons.Outlined.AutoAwesome else Icons.Outlined.ChatBubbleOutline,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.size(15.dp)
                            )
                            Spacer(Modifier.width(8.dp))
                            Text(
                                text = conv.title,
                                style = MaterialTheme.typography.bodySmall,
                                fontWeight = if (active) FontWeight.Bold else FontWeight.Medium,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier.weight(1f)
                            )
                            IconButton(onClick = { onTogglePin(conv.id) }, modifier = Modifier.size(32.dp)) {
                                Icon(
                                    Icons.Outlined.PushPin,
                                    contentDescription = "Lepas pin",
                                    tint = MaterialTheme.colorScheme.primary,
                                    modifier = Modifier.size(14.dp)
                                )
                            }
                        }
                    }
                }
                if (pinnedList.size > 4) {
                    TextButton(onClick = { showAllPinned = !showAllPinned }) {
                        Text(
                            if (showAllPinned) "Tampilkan lebih sedikit" else "Tampilkan lainnya",
                            style = MaterialTheme.typography.labelSmall
                        )
                    }
                }
            }

            if (unpinnedList.isNotEmpty()) {
                Spacer(Modifier.height(12.dp))
                Text(
                    text = "OBROLAN",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp)
                )
                unpinnedList.take(10).forEach { conv ->
                    val active = conv.id == activeConvId && destination == NawakDestination.OBROLAN
                    Surface(
                        onClick = { onSelectConversation(conv) },
                        shape = RoundedCornerShape(16.dp),
                        color = if (active) MaterialTheme.colorScheme.surface else MaterialTheme.colorScheme.surfaceContainerLow,
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 2.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                            modifier = Modifier.padding(start = 12.dp, end = 4.dp, top = 7.dp, bottom = 7.dp)
                        ) {
                            Text(
                                text = conv.title,
                                style = MaterialTheme.typography.bodySmall,
                                fontWeight = if (active) FontWeight.Bold else FontWeight.Normal,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier.weight(1f)
                            )
                            IconButton(onClick = { onTogglePin(conv.id) }, modifier = Modifier.size(32.dp)) {
                                Icon(
                                    Icons.Outlined.PushPin,
                                    contentDescription = "Sematkan",
                                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.size(14.dp)
                                )
                            }
                        }
                    }
                }
            }
            Spacer(Modifier.height(12.dp))
        }

        HorizontalDivider(color = ext.cardBorder.copy(alpha = 0.7f))

        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 12.dp)
        ) {
            Surface(
                onClick = { onSelectDestination(NawakDestination.PROFILE) },
                shape = CircleShape,
                color = MaterialTheme.colorScheme.surfaceContainerLow,
                modifier = Modifier.weight(1f)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.padding(vertical = 2.dp)
                ) {
                    UserInitialsBadge(
                        nickname = nickname,
                        onClick = { onSelectDestination(NawakDestination.PROFILE) },
                        size = 38.dp
                    )
                    Column {
                        Text(nickname, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text("NawakAi v${NawakApkUpdater.CURRENT_VERSION}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
            IconButton(
                onClick = { onSelectDestination(NawakDestination.WORKSPACE) },
                modifier = Modifier.size(38.dp)
            ) {
                Icon(Icons.Outlined.FolderOpen, contentDescription = "Workspace", modifier = Modifier.size(19.dp))
            }
        }
    }
}
