package com.nawakai.fsw.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.slideInVertically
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.ChatBubbleOutline
import androidx.compose.material.icons.outlined.ChevronRight
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.Menu
import androidx.compose.material.icons.outlined.NorthEast
import androidx.compose.material.icons.outlined.Psychology
import androidx.compose.material.icons.outlined.PushPin
import androidx.compose.material3.Icon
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.nawakai.fsw.components.NawakMascotAvatar
import com.nawakai.fsw.components.NawakTopCircleButton
import com.nawakai.fsw.components.UserInitialsBadge
import com.nawakai.fsw.state.AgentPersona
import com.nawakai.fsw.state.ConversationItem
import com.nawakai.fsw.state.NawakDestination
import com.nawakai.fsw.state.NawakPreviewDefaults
import com.nawakai.fsw.state.SkillModuleItem
import com.nawakai.fsw.state.WorkspaceProjectItem
import com.nawakai.fsw.theme.LocalNawakColors
import com.nawakai.fsw.theme.NawakLauncherPalette
import com.nawakai.fsw.theme.NawakMotionScheme
import kotlinx.coroutines.delay

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun HomeHubScreen(
    nickname: String,
    palette: NawakLauncherPalette,
    agentPersona: AgentPersona,
    onChangeAgentPersona: (AgentPersona) -> Unit,
    workspaces: List<WorkspaceProjectItem>,
    skills: List<SkillModuleItem>,
    conversations: List<ConversationItem>,
    crossDeviceHandoff: Boolean,
    homeSuggestions: Boolean,
    onOpenDrawer: () -> Unit,
    onOpenProfile: () -> Unit,
    onOpenLive: () -> Unit,
    onOpenDestination: (NawakDestination) -> Unit,
    onSelectConversation: (ConversationItem) -> Unit,
    onQuickPrompt: (String) -> Unit
) {
    val ext = LocalNawakColors.current
    var showHero by remember { mutableStateOf(false) }
    var showBento by remember { mutableStateOf(false) }
    var showBottomCards by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) {
        showHero = true
        delay(60L)
        showBento = true
        delay(60L)
        showBottomCards = true
    }

    val activeWsCount = workspaces.count { it.status == "Aktif" }
    val activeSkillCount = skills.count { it.active }

    Column(
        verticalArrangement = Arrangement.spacedBy(16.dp),
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 12.dp)
    ) {
        // Top Header (Menu | NawakAi Capsule | VoiceLive + Profile)
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
            modifier = Modifier.fillMaxWidth()
        ) {
            NawakTopCircleButton(
                icon = Icons.Outlined.Menu,
                contentDescription = "Buka Drawer",
                onClick = onOpenDrawer
            )

            Surface(
                shape = CircleShape,
                color = MaterialTheme.colorScheme.surfaceContainer,
                border = BorderStroke(1.dp, ext.cardBorder)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 7.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .size(9.dp)
                            .clip(CircleShape)
                            .background(MaterialTheme.colorScheme.primary)
                    )
                    Text(
                        text = "NawakAi · ${palette.shortLabel}",
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold
                    )
                }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                NawakTopCircleButton(
                    icon = Icons.Outlined.GraphicEq,
                    contentDescription = "NawakLive Voice",
                    onClick = onOpenLive,
                    containerColor = MaterialTheme.colorScheme.primaryContainer,
                    contentColor = MaterialTheme.colorScheme.onPrimaryContainer
                )
                UserInitialsBadge(nickname = nickname, onClick = onOpenProfile, size = 42.dp)
            }
        }

        // Hero Greeting + Expression Mascot
        AnimatedVisibility(
            visible = showHero,
            enter = fadeIn(NawakMotionScheme.expressiveSpring()) +
                slideInVertically(NawakMotionScheme.cardEnterOffset) { it / 4 }
        ) {
            Surface(
                shape = RoundedCornerShape(28.dp),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, ext.cardBorder),
                modifier = Modifier.fillMaxWidth()
            ) {
                Box(
                    modifier = Modifier.background(
                        Brush.linearGradient(
                            listOf(
                                MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.42f),
                                MaterialTheme.colorScheme.surface
                            )
                        )
                    )
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                        modifier = Modifier.padding(18.dp)
                    ) {
                        Column(
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                            modifier = Modifier.weight(1f).padding(end = 12.dp)
                        ) {
                            Surface(
                                shape = CircleShape,
                                color = MaterialTheme.colorScheme.primary.copy(alpha = 0.14f)
                            ) {
                                Text(
                                    text = "${agentPersona.nameLabel} · ${agentPersona.role}",
                                    style = MaterialTheme.typography.labelSmall,
                                    fontWeight = FontWeight.Bold,
                                    color = MaterialTheme.colorScheme.primary,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                )
                            }
                            Text(
                                text = "Hai, $nickname",
                                style = MaterialTheme.typography.headlineMedium,
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = "Satu Nawak, Sejuta Akal. Pilih mode kerja atau tanya langsung.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        NawakMascotAvatar(
                            size = 66.dp,
                            palette = palette,
                            expression = agentPersona.expression,
                            framed = true,
                            frameSize = 78.dp,
                            frameCorner = 24.dp
                        )
                    }
                }
            }
        }

        // Agent/Persona Selector Strip (Expression Mascot per Agent)
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(
                text = "Pilih Partner & Ekspresi Agent",
                style = MaterialTheme.typography.labelLarge,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                AgentPersona.entries.forEach { persona ->
                    val selected = persona == agentPersona
                    Surface(
                        onClick = { onChangeAgentPersona(persona) },
                        shape = RoundedCornerShape(22.dp),
                        color = if (selected) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surface,
                        border = BorderStroke(
                            width = if (selected) 2.dp else 1.dp,
                            color = if (selected) MaterialTheme.colorScheme.primary else ext.cardBorder
                        ),
                        modifier = Modifier.weight(1f)
                    ) {
                        Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                            modifier = Modifier.padding(vertical = 10.dp, horizontal = 6.dp)
                        ) {
                            NawakMascotAvatar(
                                size = 34.dp,
                                palette = palette,
                                expression = persona.expression,
                                framed = true,
                                frameSize = 42.dp,
                                frameCorner = 14.dp
                            )
                            Text(
                                text = persona.shortLabel,
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.Bold,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }
            }
        }

        // Staggered Asymmetric Bento Grid 1+2 (Mockup 02)
        AnimatedVisibility(
            visible = showBento,
            enter = fadeIn(NawakMotionScheme.expressiveSpring()) +
                slideInVertically(NawakMotionScheme.cardEnterOffset) { it / 3 }
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                // Big Card 1: Bicara dengan Nawak (VoiceLive)
                Surface(
                    onClick = onOpenLive,
                    shape = RoundedCornerShape(26.dp),
                    color = ext.bento1,
                    contentColor = ext.bento1Fg,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                        modifier = Modifier.padding(18.dp)
                    ) {
                        Column(verticalArrangement = Arrangement.spacedBy(4.dp), modifier = Modifier.weight(1f)) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Icon(Icons.Outlined.GraphicEq, contentDescription = null, modifier = Modifier.size(18.dp))
                                Text("NawakLive Voice 3D", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                            }
                            Text(
                                text = "Bicara dengan Nawak",
                                style = MaterialTheme.typography.titleLarge,
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = "VoiceOrb audio-reactive + transkrip real-time",
                                style = MaterialTheme.typography.bodySmall,
                                color = ext.bento1Fg.copy(alpha = 0.85f)
                            )
                        }
                        Surface(
                            shape = CircleShape,
                            color = ext.bento1Fg.copy(alpha = 0.14f),
                            modifier = Modifier.size(44.dp)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(Icons.Outlined.NorthEast, contentDescription = null, modifier = Modifier.size(20.dp))
                            }
                        }
                    }
                }

                // Dual Row Cards 2 & 3
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    Surface(
                        onClick = { onOpenDestination(NawakDestination.OBROLAN) },
                        shape = RoundedCornerShape(24.dp),
                        color = ext.bento2,
                        contentColor = ext.bento2Fg,
                        border = BorderStroke(1.dp, ext.cardBorder),
                        modifier = Modifier.weight(1f)
                    ) {
                        Column(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(16.dp)) {
                            Icon(Icons.Outlined.ChatBubbleOutline, contentDescription = null, modifier = Modifier.size(22.dp))
                            Text("Obrolan Pintar", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                            Text(
                                text = "Chat ala Gemini & lampiran Scoped Picker",
                                style = MaterialTheme.typography.bodySmall,
                                color = ext.bento2Fg.copy(alpha = 0.82f)
                            )
                        }
                    }

                    Surface(
                        onClick = { onOpenDestination(NawakDestination.STUDIO) },
                        shape = RoundedCornerShape(24.dp),
                        color = ext.bento3,
                        contentColor = ext.bento3Fg,
                        border = BorderStroke(1.dp, ext.cardBorder),
                        modifier = Modifier.weight(1f)
                    ) {
                        Column(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(16.dp)) {
                            Icon(Icons.Outlined.AutoAwesome, contentDescription = null, modifier = Modifier.size(22.dp))
                            Text("NawakStudio 3x", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                            Text(
                                text = "Planner + Researcher + Executor paralel",
                                style = MaterialTheme.typography.bodySmall,
                                color = ext.bento3Fg.copy(alpha = 0.82f)
                            )
                        }
                    }
                }
            }
        }

        // Workspace Status + Quick Chips + Recent History
        AnimatedVisibility(
            visible = showBottomCards,
            enter = fadeIn(NawakMotionScheme.gentleSpring()) +
                slideInVertically(NawakMotionScheme.cardEnterOffset) { it / 2 }
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                // Status Pills: Workspace, Skills, OmniBrain, Handoff
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Surface(
                        onClick = { onOpenDestination(NawakDestination.WORKSPACE) },
                        shape = CircleShape,
                        color = MaterialTheme.colorScheme.surfaceContainer,
                        border = BorderStroke(1.dp, ext.cardBorder)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)
                        ) {
                            Icon(Icons.Outlined.FolderOpen, contentDescription = null, modifier = Modifier.size(15.dp))
                            Text("$activeWsCount Workspace Aktif", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold)
                        }
                    }
                    Surface(
                        onClick = { onOpenDestination(NawakDestination.EXPLORE_SKILLS) },
                        shape = CircleShape,
                        color = MaterialTheme.colorScheme.surfaceContainer,
                        border = BorderStroke(1.dp, ext.cardBorder)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)
                        ) {
                            Icon(Icons.Outlined.Psychology, contentDescription = null, modifier = Modifier.size(15.dp))
                            Text("$activeSkillCount Skills Nyala", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold)
                        }
                    }
                    if (crossDeviceHandoff) {
                        Surface(
                            onClick = { onOpenDestination(NawakDestination.PROFILE) },
                            shape = CircleShape,
                            color = MaterialTheme.colorScheme.primaryContainer
                        ) {
                            Text(
                                text = "Handoff Siap",
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.Bold,
                                color = MaterialTheme.colorScheme.onPrimaryContainer,
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)
                            )
                        }
                    }
                }

                if (homeSuggestions) {
                    Text(
                        text = "Saran Prompt Cepat",
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    NawakPreviewDefaults.quickStarterChips.forEachIndexed { index, promptText ->
                        Surface(
                            onClick = { onQuickPrompt(promptText) },
                            shape = RoundedCornerShape(20.dp),
                            color = MaterialTheme.colorScheme.surface,
                            border = BorderStroke(1.dp, ext.cardBorder),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp)
                            ) {
                                Surface(
                                    shape = CircleShape,
                                    color = MaterialTheme.colorScheme.primaryContainer
                                ) {
                                    Text(
                                        text = "0${index + 1}",
                                        style = MaterialTheme.typography.labelSmall,
                                        fontWeight = FontWeight.Bold,
                                        color = MaterialTheme.colorScheme.onPrimaryContainer,
                                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                                    )
                                }
                                Text(
                                    text = promptText,
                                    style = MaterialTheme.typography.bodySmall,
                                    fontWeight = FontWeight.Medium,
                                    modifier = Modifier.weight(1f)
                                )
                                Icon(
                                    Icons.Outlined.ChevronRight,
                                    contentDescription = null,
                                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                        }
                    }
                }

                // Recent History Preview
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = "Riwayat Terbaru",
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Surface(
                        onClick = { onOpenDestination(NawakDestination.HISTORY) },
                        shape = CircleShape,
                        color = MaterialTheme.colorScheme.surfaceContainer
                    ) {
                        Text(
                            text = "Lihat semua",
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                        )
                    }
                }

                conversations.take(3).forEach { conv ->
                    Surface(
                        onClick = { onSelectConversation(conv) },
                        shape = RoundedCornerShape(20.dp),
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
                                if (conv.pinned) {
                                    Icon(
                                        Icons.Outlined.PushPin,
                                        contentDescription = null,
                                        tint = MaterialTheme.colorScheme.primary,
                                        modifier = Modifier.size(15.dp)
                                    )
                                }
                                Column {
                                    Text(
                                        text = conv.title,
                                        style = MaterialTheme.typography.bodyMedium,
                                        fontWeight = FontWeight.SemiBold,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Text(
                                        text = "${conv.mode.label} · ${conv.bucket}",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                            }
                            Icon(
                                Icons.Outlined.ChevronRight,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                    }
                }
            }
        }
        Spacer(Modifier.height(6.dp))
    }
}
