package com.nawakai.fsw.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Chat
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.Layers
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.outlined.Menu
import androidx.compose.material.icons.outlined.NorthEast
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.nawakai.fsw.data.Conversation
import com.nawakai.fsw.data.NawakRoute
import com.nawakai.fsw.data.NawakUserPrefs
import com.nawakai.fsw.data.StudioProject
import com.nawakai.fsw.ui.components.NawakAppIcon
import com.nawakai.fsw.ui.components.NawakSurfaceCard
import com.nawakai.fsw.ui.theme.LocalNawakColors

private data class HomeHistoryItem(
    val isProject: Boolean,
    val id: String,
    val title: String,
    val subtitle: String,
    val isVoice: Boolean
)

@Composable
fun HomeScreen(
    prefs: NawakUserPrefs,
    conversations: List<Conversation>,
    projects: List<StudioProject>,
    onOpenDrawer: () -> Unit,
    onToggleDarkLight: () -> Unit,
    onOpenRoute: (NawakRoute) -> Unit,
    onNewChat: () -> Unit,
    onOpenConversation: (String) -> Unit,
    onOpenProject: (String) -> Unit
) {
    val cs = MaterialTheme.colorScheme
    val ext = LocalNawakColors.current
    val lang = prefs.resolvedLanguage()
    val greetingName = prefs.nickname.trim().ifBlank { "Nawak" }
    val headlineText = if (lang == "en") {
        "How may I help\nyou today?"
    } else {
        "Bagaimana Nawak bisa\nmembantu hari ini?"
    }

    val historyItems = remember(conversations, projects) {
        val convEntries = conversations.map { c ->
            HomeHistoryItem(
                isProject = false,
                id = c.id,
                title = c.title,
                subtitle = c.previewText,
                isVoice = c.originSurface == "Voice"
            )
        }
        val projEntries = projects.map { p ->
            HomeHistoryItem(
                isProject = true,
                id = p.id,
                title = p.name,
                subtitle = "${p.status} · ${p.type.uppercase()}",
                isVoice = false
            )
        }
        val picked = mutableListOf<HomeHistoryItem>()
        val maxConv = minOf(convEntries.size, if (projEntries.isNotEmpty()) 3 else 4)
        picked.addAll(convEntries.take(maxConv))
        val maxProj = minOf(projEntries.size, 4 - picked.size)
        picked.addAll(projEntries.take(maxProj))
        if (picked.size < 4 && convEntries.size > maxConv) {
            picked.addAll(convEntries.drop(maxConv).take(4 - picked.size))
        }
        picked.take(4)
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(cs.background)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Clean Top Header (matching HomeView.tsx)
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Surface(
                onClick = onOpenDrawer,
                shape = CircleShape,
                color = ext.cardSurface(cs.surfaceContainerLow, 0.88f),
                border = BorderStroke(1.dp, cs.outlineVariant),
                modifier = Modifier.size(42.dp)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(Icons.Outlined.Menu, contentDescription = "Buka menu navigasi", modifier = Modifier.size(20.dp))
                }
            }

            Row(
                modifier = Modifier
                    .clip(CircleShape)
                    .clickable { onOpenRoute(NawakRoute.PROFILE) }
                    .padding(horizontal = 12.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text(
                    text = "Hi, $greetingName",
                    style = MaterialTheme.typography.labelLarge,
                    color = cs.onSurface
                )
                NawakAppIcon(styleId = prefs.appIconStyle, size = 24.dp)
            }

            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Surface(
                    onClick = onToggleDarkLight,
                    shape = CircleShape,
                    color = ext.cardSurface(cs.surfaceContainerLow, 0.88f),
                    border = BorderStroke(1.dp, cs.outlineVariant),
                    modifier = Modifier.size(40.dp)
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            imageVector = if (ext.isDark) Icons.Outlined.LightMode else Icons.Outlined.DarkMode,
                            contentDescription = "Ubah tema",
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }
                Surface(
                    onClick = { onOpenRoute(NawakRoute.PROFILE) },
                    shape = CircleShape,
                    color = cs.primary,
                    contentColor = cs.onPrimary,
                    modifier = Modifier.size(40.dp)
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Text(
                            text = greetingName.first().uppercase(),
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }
        }

        // Hero Headline
        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(
                text = headlineText,
                style = MaterialTheme.typography.headlineLarge.copy(
                    fontSize = 27.sp,
                    lineHeight = 32.sp
                ),
                color = cs.onBackground
            )
            Text(
                text = "Satu asisten terpadu untuk NawakVoice, NawakNgobrol, dan NawakStudio · Preview lokal",
                style = MaterialTheme.typography.bodySmall,
                color = cs.onSurfaceVariant
            )
        }

        // Asymmetric Bento Grid (1 left tall card | 2 stacked right cards)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(194.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            // Left Tall Card: NawakVoice
            Surface(
                onClick = { onOpenRoute(NawakRoute.VOICE) },
                shape = RoundedCornerShape(24.dp),
                color = ext.bentoVoiceBg,
                contentColor = ext.bentoVoiceFg,
                shadowElevation = 2.dp,
                modifier = Modifier
                    .weight(1f)
                    .fillMaxHeight()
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
                        verticalAlignment = Alignment.Top
                    ) {
                        Box(
                            modifier = Modifier
                                .size(38.dp)
                                .clip(CircleShape)
                                .background(
                                    if (ext.isDark) Color.White.copy(alpha = 0.14f)
                                    else Color.Black.copy(alpha = 0.09f)
                                ),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(Icons.Outlined.GraphicEq, contentDescription = null, modifier = Modifier.size(19.dp))
                        }
                        Icon(
                            imageVector = Icons.Outlined.NorthEast,
                            contentDescription = null,
                            modifier = Modifier.size(18.dp),
                            tint = ext.bentoVoiceFg.copy(alpha = 0.8f)
                        )
                    }
                    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(
                            text = "NawakVoice",
                            style = MaterialTheme.typography.labelMedium,
                            color = ext.bentoVoiceFg.copy(alpha = 0.78f)
                        )
                        Text(
                            text = "Bicara dengan Nawak",
                            style = MaterialTheme.typography.titleLarge.copy(fontSize = 18.sp, lineHeight = 22.sp),
                            color = ext.bentoVoiceFg
                        )
                    }
                }
            }

            // Right Column: NawakNgobrol + NawakStudio
            Column(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxHeight(),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Surface(
                    onClick = onNewChat,
                    shape = RoundedCornerShape(22.dp),
                    color = ext.bentoNgobrolBg,
                    contentColor = ext.bentoNgobrolFg,
                    shadowElevation = 2.dp,
                    modifier = Modifier
                        .fillMaxWidth()
                        .weight(1f)
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(13.dp),
                        verticalArrangement = Arrangement.SpaceBetween
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.Top
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(32.dp)
                                    .clip(CircleShape)
                                    .background(
                                        if (ext.isDark) Color.White.copy(alpha = 0.14f)
                                        else Color.Black.copy(alpha = 0.09f)
                                    ),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(Icons.AutoMirrored.Outlined.Chat, contentDescription = null, modifier = Modifier.size(16.dp))
                            }
                            Icon(
                                imageVector = Icons.Outlined.NorthEast,
                                contentDescription = null,
                                modifier = Modifier.size(16.dp),
                                tint = ext.bentoNgobrolFg.copy(alpha = 0.8f)
                            )
                        }
                        Column {
                            Text(
                                text = "Ngobrol dengan Nawak",
                                style = MaterialTheme.typography.titleSmall,
                                color = ext.bentoNgobrolFg,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = "Tulis, ringkas & tanya jawab",
                                style = MaterialTheme.typography.labelSmall,
                                color = ext.bentoNgobrolFg.copy(alpha = 0.8f),
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }

                Surface(
                    onClick = { onOpenRoute(NawakRoute.STUDIO) },
                    shape = RoundedCornerShape(22.dp),
                    color = ext.bentoStudioBg,
                    contentColor = ext.bentoStudioFg,
                    shadowElevation = 2.dp,
                    modifier = Modifier
                        .fillMaxWidth()
                        .weight(1f)
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(13.dp),
                        verticalArrangement = Arrangement.SpaceBetween
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.Top
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(32.dp)
                                    .clip(CircleShape)
                                    .background(
                                        if (ext.isDark) Color.White.copy(alpha = 0.14f)
                                        else Color.Black.copy(alpha = 0.09f)
                                    ),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(Icons.Outlined.Layers, contentDescription = null, modifier = Modifier.size(16.dp))
                            }
                            Icon(
                                imageVector = Icons.Outlined.NorthEast,
                                contentDescription = null,
                                modifier = Modifier.size(16.dp),
                                tint = ext.bentoStudioFg.copy(alpha = 0.8f)
                            )
                        }
                        Column {
                            Text(
                                text = "Bangun di Studio",
                                style = MaterialTheme.typography.titleSmall,
                                color = ext.bentoStudioFg,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = "Android, web & project kode",
                                style = MaterialTheme.typography.labelSmall,
                                color = ext.bentoStudioFg.copy(alpha = 0.8f),
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }
            }
        }

        // Secondary Strip (Skills Catalog & Tasks & Agents)
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            NawakSurfaceCard(
                onClick = { onOpenRoute(NawakRoute.SKILLS) },
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.weight(1f)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(Icons.Outlined.AutoAwesome, null, tint = cs.primary, modifier = Modifier.size(16.dp))
                        Text("Skills Catalog", style = MaterialTheme.typography.labelMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                    Icon(Icons.Outlined.NorthEast, null, tint = cs.onSurfaceVariant, modifier = Modifier.size(15.dp))
                }
            }
            NawakSurfaceCard(
                onClick = { onOpenRoute(NawakRoute.TASKS) },
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.weight(1f)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(Icons.Outlined.CheckCircle, null, tint = ext.success, modifier = Modifier.size(16.dp))
                        Text("Tasks & Agents", style = MaterialTheme.typography.labelMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                    Icon(Icons.Outlined.NorthEast, null, tint = cs.onSurfaceVariant, modifier = Modifier.size(15.dp))
                }
            }
        }

        // History Section (min 4 items matching HomeView.tsx)
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("History", style = MaterialTheme.typography.titleMedium)
                TextButton(onClick = { onOpenRoute(NawakRoute.HISTORY) }) {
                    Text("See all", style = MaterialTheme.typography.labelMedium, color = cs.primary)
                }
            }

            if (historyItems.isEmpty()) {
                NawakSurfaceCard(shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(16.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Text(
                            text = "Belum ada riwayat percakapan atau project lokal.",
                            style = MaterialTheme.typography.bodySmall,
                            color = cs.onSurfaceVariant
                        )
                        Button(onClick = onNewChat, shape = RoundedCornerShape(12.dp)) {
                            Icon(Icons.Outlined.Add, null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Mulai obrolan baru")
                        }
                    }
                }
            } else {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    historyItems.forEach { item ->
                        val avatarBg = when {
                            item.isProject -> ext.bentoStudioBg
                            item.isVoice -> ext.bentoVoiceBg
                            else -> ext.bentoNgobrolBg
                        }
                        val avatarFg = when {
                            item.isProject -> ext.bentoStudioFg
                            item.isVoice -> ext.bentoVoiceFg
                            else -> ext.bentoNgobrolFg
                        }
                        NawakSurfaceCard(
                            onClick = {
                                if (item.isProject) onOpenProject(item.id) else onOpenConversation(item.id)
                            },
                            shape = RoundedCornerShape(16.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(12.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(
                                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .size(34.dp)
                                            .clip(CircleShape)
                                            .background(avatarBg),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Icon(
                                            imageVector = when {
                                                item.isProject -> Icons.Outlined.Layers
                                                item.isVoice -> Icons.Outlined.GraphicEq
                                                else -> Icons.AutoMirrored.Outlined.Chat
                                            },
                                            contentDescription = null,
                                            tint = avatarFg,
                                            modifier = Modifier.size(17.dp)
                                        )
                                    }
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = item.title,
                                            style = MaterialTheme.typography.titleSmall,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                        Text(
                                            text = item.subtitle,
                                            style = MaterialTheme.typography.bodySmall,
                                            color = cs.onSurfaceVariant,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                }
                                Icon(
                                    imageVector = Icons.Outlined.NorthEast,
                                    contentDescription = null,
                                    tint = cs.onSurfaceVariant,
                                    modifier = Modifier.size(16.dp)
                                )
                            }
                        }
                    }
                }
            }
        }
        Spacer(Modifier.height(14.dp))
    }
}
