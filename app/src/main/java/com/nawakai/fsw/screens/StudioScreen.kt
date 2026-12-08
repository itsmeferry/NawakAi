package com.nawakai.fsw.screens

import android.annotation.SuppressLint
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.ArrowUpward
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Book
import androidx.compose.material.icons.outlined.CameraAlt
import androidx.compose.material.icons.outlined.ChatBubbleOutline
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.CloudQueue
import androidx.compose.material.icons.outlined.Code
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.KeyboardArrowDown
import androidx.compose.material.icons.outlined.Menu
import androidx.compose.material.icons.outlined.Mic
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material.icons.outlined.UploadFile
import androidx.compose.material.icons.outlined.Visibility
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.nawakai.fsw.components.CodeBlockCard
import com.nawakai.fsw.components.NawakMascotAvatar
import com.nawakai.fsw.components.NawakTopCircleButton
import com.nawakai.fsw.state.NawakCoreMode
import com.nawakai.fsw.state.NawakExpression
import com.nawakai.fsw.state.NawakPreviewDefaults
import com.nawakai.fsw.state.StudioAgentMode
import com.nawakai.fsw.state.StudioBuildResultData
import com.nawakai.fsw.state.WorkspaceProjectItem
import com.nawakai.fsw.theme.LocalNawakColors
import com.nawakai.fsw.theme.NawakLauncherPalette
import kotlin.math.roundToInt

private enum class StudioSubTab { PREVIEW, CODE }
private enum class StudioPopover { NONE, ATTACH, MODE, OPTIONS }

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun StudioScreen(
    palette: NawakLauncherPalette,
    studioMode: StudioAgentMode,
    onChangeStudioMode: (StudioAgentMode) -> Unit,
    prompt: String,
    onPromptChange: (String) -> Unit,
    systemInstruction: String,
    onSystemInstructionChange: (String) -> Unit,
    useJsonSchema: Boolean,
    onToggleJsonSchema: (Boolean) -> Unit,
    useGrounding: Boolean,
    onToggleGrounding: (Boolean) -> Unit,
    running: Boolean,
    error: String?,
    buildResult: StudioBuildResultData?,
    activeWorkspace: WorkspaceProjectItem?,
    attachmentName: String?,
    onSelectAttachment: (String?) -> Unit,
    onLaunchScopedPicker: () -> Unit,
    onRunStudio: (String?) -> Unit,
    onResetToIdle: () -> Unit,
    onSwitchCoreMode: (NawakCoreMode) -> Unit,
    onOpenDrawer: () -> Unit,
    onOpenVoiceLive: () -> Unit,
    onCopyText: (String) -> Unit,
    onApplyToChat: (String) -> Unit
) {
    val ext = LocalNawakColors.current
    var subTab by rememberSaveable { mutableStateOf(StudioSubTab.PREVIEW) }
    var selectedFileIdx by rememberSaveable { mutableIntStateOf(0) }
    var popover by remember { mutableStateOf(StudioPopover.NONE) }
    var modeMenuOpen by remember { mutableStateOf(false) }

    val isBuildActive = buildResult != null || running || !error.isNullOrBlank()
    val auroraBrush = Brush.linearGradient(
        colors = listOf(
            palette.orb1,
            palette.orb2,
            MaterialTheme.colorScheme.primary
        )
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .imePadding()
    ) {
        Column(modifier = Modifier.fillMaxSize()) {
            // Top Bar: Menu | NawakStudio Mode Dropdown | Preview | Code Toggle | Sliders + Reset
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
                            onClick = { modeMenuOpen = true },
                            shape = CircleShape,
                            color = MaterialTheme.colorScheme.surfaceContainer,
                            border = BorderStroke(1.dp, ext.cardBorder)
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                            ) {
                                NawakMascotAvatar(size = 20.dp, palette = palette, expression = NawakExpression.JOYFUL)
                                Text("NawakStudio", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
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
                                                fontWeight = if (mode == NawakCoreMode.STUDIO) FontWeight.Bold else FontWeight.SemiBold,
                                                color = if (mode == NawakCoreMode.STUDIO) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface
                                            )
                                            Text(mode.subtitle, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                        }
                                    },
                                    leadingIcon = { Icon(icon, contentDescription = null, tint = MaterialTheme.colorScheme.primary) },
                                    onClick = {
                                        modeMenuOpen = false
                                        onSwitchCoreMode(mode)
                                    }
                                )
                            }
                        }
                    }
                }

                // Segmented Preview | Code Toggle
                Surface(
                    shape = CircleShape,
                    color = MaterialTheme.colorScheme.surfaceContainer,
                    border = BorderStroke(1.dp, ext.cardBorder)
                ) {
                    Row(modifier = Modifier.padding(3.dp)) {
                        Surface(
                            onClick = { subTab = StudioSubTab.PREVIEW },
                            shape = CircleShape,
                            color = if (subTab == StudioSubTab.PREVIEW) MaterialTheme.colorScheme.primary else Color.Transparent,
                            contentColor = if (subTab == StudioSubTab.PREVIEW) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(4.dp),
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                            ) {
                                Icon(Icons.Outlined.Visibility, contentDescription = null, modifier = Modifier.size(14.dp))
                                Text("Preview", style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
                            }
                        }
                        Surface(
                            onClick = { subTab = StudioSubTab.CODE },
                            shape = CircleShape,
                            color = if (subTab == StudioSubTab.CODE) MaterialTheme.colorScheme.primary else Color.Transparent,
                            contentColor = if (subTab == StudioSubTab.CODE) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(4.dp),
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                            ) {
                                Icon(Icons.Outlined.Code, contentDescription = null, modifier = Modifier.size(14.dp))
                                Text("Code", style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }

                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    NawakTopCircleButton(
                        icon = Icons.Outlined.Tune,
                        contentDescription = "Instruksi & Parameter",
                        onClick = {
                            popover = if (popover == StudioPopover.OPTIONS) StudioPopover.NONE else StudioPopover.OPTIONS
                        }
                    )
                    if (isBuildActive) {
                        NawakTopCircleButton(
                            icon = Icons.Outlined.Add,
                            contentDescription = "Sesi Baru",
                            onClick = {
                                popover = StudioPopover.NONE
                                selectedFileIdx = 0
                                onResetToIdle()
                            }
                        )
                    }
                }
            }

            // Main Canvas Area
            if (!isBuildActive) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center,
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxWidth()
                        .verticalScroll(rememberScrollState())
                        .padding(horizontal = 20.dp)
                ) {
                    Surface(
                        shape = CircleShape,
                        color = MaterialTheme.colorScheme.primaryContainer
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 7.dp)
                        ) {
                            NawakMascotAvatar(size = 20.dp, palette = palette, expression = NawakExpression.JOYFUL)
                            Text(
                                text = activeWorkspace?.name ?: "NawakStudio Builder",
                                style = MaterialTheme.typography.labelLarge,
                                fontWeight = FontWeight.Bold,
                                color = MaterialTheme.colorScheme.onPrimaryContainer
                            )
                        }
                    }
                    Spacer(Modifier.height(16.dp))
                    Text(
                        text = "Build your ideas with NawakAi",
                        style = MaterialTheme.typography.headlineLarge,
                        fontWeight = FontWeight.Bold,
                        textAlign = TextAlign.Center
                    )
                    Spacer(Modifier.height(8.dp))
                    Text(
                        text = "Bangun website, aplikasi interaktif, atau game 2D lengkap dengan live Preview dan editor Code.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        textAlign = TextAlign.Center
                    )
                }
            } else {
                Column(
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxWidth()
                        .padding(horizontal = 14.dp)
                ) {
                    if (running) {
                        Surface(
                            shape = RoundedCornerShape(20.dp),
                            color = MaterialTheme.colorScheme.surfaceContainerLow,
                            border = BorderStroke(1.dp, ext.cardBorder),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                                modifier = Modifier.padding(14.dp)
                            ) {
                                CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp)
                                Text(
                                    text = "Menyusun proyek (${studioMode.title})...",
                                    style = MaterialTheme.typography.bodySmall,
                                    fontWeight = FontWeight.SemiBold
                                )
                            }
                        }
                    }

                    if (!error.isNullOrBlank()) {
                        Surface(
                            shape = RoundedCornerShape(20.dp),
                            color = MaterialTheme.colorScheme.errorContainer,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                text = error,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onErrorContainer,
                                modifier = Modifier.padding(14.dp)
                            )
                        }
                    }

                    buildResult?.let { result ->
                        Surface(
                            shape = RoundedCornerShape(20.dp),
                            color = MaterialTheme.colorScheme.surfaceContainerLow,
                            border = BorderStroke(1.dp, ext.cardBorder),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween,
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = result.appTitle,
                                        style = MaterialTheme.typography.labelLarge,
                                        fontWeight = FontWeight.Bold,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Text(
                                        text = result.summary,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                                Spacer(Modifier.width(8.dp))
                                Surface(
                                    onClick = { onApplyToChat(result.summary) },
                                    shape = CircleShape,
                                    color = MaterialTheme.colorScheme.surface,
                                    border = BorderStroke(1.dp, ext.cardBorder)
                                ) {
                                    Text(
                                        text = "Diskusi",
                                        style = MaterialTheme.typography.labelSmall,
                                        fontWeight = FontWeight.Bold,
                                        color = MaterialTheme.colorScheme.primary,
                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                                    )
                                }
                            }
                        }

                        if (subTab == StudioSubTab.PREVIEW) {
                            Surface(
                                shape = RoundedCornerShape(22.dp),
                                color = Color.White,
                                border = BorderStroke(1.dp, ext.cardBorder),
                                modifier = Modifier
                                    .weight(1f)
                                    .fillMaxWidth()
                            ) {
                                StudioHtmlPreviewWebView(
                                    html = result.previewHtml,
                                    modifier = Modifier.fillMaxSize()
                                )
                            }
                        } else {
                            Column(
                                verticalArrangement = Arrangement.spacedBy(10.dp),
                                modifier = Modifier
                                    .weight(1f)
                                    .verticalScroll(rememberScrollState())
                            ) {
                                if (result.files.isNotEmpty()) {
                                    Row(
                                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                                        modifier = Modifier.horizontalScroll(rememberScrollState())
                                    ) {
                                        result.files.forEachIndexed { idx, f ->
                                            val sel = idx == selectedFileIdx.coerceIn(0, result.files.lastIndex)
                                            Surface(
                                                onClick = { selectedFileIdx = idx },
                                                shape = CircleShape,
                                                color = if (sel) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainer,
                                                border = BorderStroke(1.dp, if (sel) MaterialTheme.colorScheme.primary else ext.cardBorder)
                                            ) {
                                                Text(
                                                    text = f.path,
                                                    style = MaterialTheme.typography.labelSmall,
                                                    fontWeight = FontWeight.Bold,
                                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)
                                                )
                                            }
                                        }
                                    }
                                    val activeFile = result.files[selectedFileIdx.coerceIn(0, result.files.lastIndex)]
                                    CodeBlockCard(
                                        lang = activeFile.language,
                                        title = activeFile.path,
                                        code = activeFile.content,
                                        onCopy = { onCopyText(activeFile.content) }
                                    )
                                }
                                if (result.agentNotes.isNotEmpty()) {
                                    result.agentNotes.forEach { note ->
                                        Surface(
                                            shape = RoundedCornerShape(18.dp),
                                            color = MaterialTheme.colorScheme.surfaceContainerLow,
                                            border = BorderStroke(1.dp, ext.cardBorder),
                                            modifier = Modifier.fillMaxWidth()
                                        ) {
                                            Column(verticalArrangement = Arrangement.spacedBy(3.dp), modifier = Modifier.padding(12.dp)) {
                                                Text(note.label, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                                                Text(note.summary, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    } ?: run {
                        Surface(
                            shape = RoundedCornerShape(22.dp),
                            color = MaterialTheme.colorScheme.surfaceContainerLow,
                            border = BorderStroke(1.dp, ext.cardBorder),
                            modifier = Modifier
                                .weight(1f)
                                .fillMaxWidth()
                        ) {
                            Box(contentAlignment = Alignment.Center, modifier = Modifier.fillMaxSize().padding(24.dp)) {
                                Text(
                                    text = if (running) "Menyiapkan pratinjau interaktif..." else "Hasil pratinjau akan muncul di sini.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    textAlign = TextAlign.Center
                                )
                            }
                        }
                    }
                }
            }

            // Bottom Aurora Composer
            Column(
                verticalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 14.dp, vertical = 10.dp)
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(26.dp))
                        .border(2.dp, auroraBrush, RoundedCornerShape(26.dp))
                        .background(MaterialTheme.colorScheme.surface)
                        .padding(14.dp)
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        if (!attachmentName.isNullOrBlank()) {
                            Surface(
                                shape = CircleShape,
                                color = MaterialTheme.colorScheme.primaryContainer
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                ) {
                                    Text(attachmentName, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
                                    Icon(
                                        Icons.Outlined.Close,
                                        contentDescription = "Hapus",
                                        modifier = Modifier.size(14.dp).clickable { onSelectAttachment(null) }
                                    )
                                }
                            }
                        }

                        BasicTextField(
                            value = prompt,
                            onValueChange = onPromptChange,
                            textStyle = MaterialTheme.typography.bodyLarge.copy(color = MaterialTheme.colorScheme.onSurface),
                            cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
                            minLines = if (isBuildActive) 1 else 2,
                            maxLines = 4,
                            decorationBox = { inner ->
                                if (prompt.isEmpty()) {
                                    Text(
                                        text = if (isBuildActive) "Tambahkan fitur, ubah desain, atau perbaiki logika..."
                                        else "Deskripsikan website, aplikasi, atau game yang ingin dibangun...",
                                        style = MaterialTheme.typography.bodyMedium,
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
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                Surface(
                                    onClick = {
                                        popover = if (popover == StudioPopover.ATTACH) StudioPopover.NONE else StudioPopover.ATTACH
                                    },
                                    shape = CircleShape,
                                    color = MaterialTheme.colorScheme.surfaceContainer,
                                    modifier = Modifier.size(36.dp)
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Icon(Icons.Outlined.Add, contentDescription = "Lampiran", modifier = Modifier.size(18.dp))
                                    }
                                }
                                Surface(
                                    onClick = {
                                        popover = if (popover == StudioPopover.MODE) StudioPopover.NONE else StudioPopover.MODE
                                    },
                                    shape = CircleShape,
                                    color = MaterialTheme.colorScheme.surfaceContainer
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)
                                    ) {
                                        Text(studioMode.label, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                                        Icon(Icons.Outlined.KeyboardArrowDown, contentDescription = null, modifier = Modifier.size(15.dp))
                                    }
                                }
                            }

                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                Surface(
                                    onClick = onOpenVoiceLive,
                                    shape = CircleShape,
                                    color = MaterialTheme.colorScheme.surfaceContainer,
                                    modifier = Modifier.size(36.dp)
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Icon(Icons.Outlined.Mic, contentDescription = "Voice Live", modifier = Modifier.size(17.dp))
                                    }
                                }
                                Surface(
                                    onClick = {
                                        if (!running && prompt.isNotBlank()) {
                                            selectedFileIdx = 0
                                            onRunStudio(null)
                                        }
                                    },
                                    shape = CircleShape,
                                    color = if (running || prompt.isBlank()) MaterialTheme.colorScheme.surfaceContainer else MaterialTheme.colorScheme.primary,
                                    contentColor = if (running || prompt.isBlank()) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.onPrimary,
                                    modifier = Modifier.size(38.dp)
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Icon(
                                            if (isBuildActive) Icons.Outlined.ArrowUpward else Icons.Outlined.AutoAwesome,
                                            contentDescription = "Bangun",
                                            modifier = Modifier.size(18.dp)
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                if (!isBuildActive) {
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        val labels = listOf("Build Android App", "Analyze UI & WCAG", "Create 2D Game")
                        NawakPreviewDefaults.studioStarterChips.forEachIndexed { idx, chipPrompt ->
                            Surface(
                                onClick = {
                                    onPromptChange(chipPrompt)
                                    selectedFileIdx = 0
                                    onRunStudio(chipPrompt)
                                },
                                shape = CircleShape,
                                color = MaterialTheme.colorScheme.surfaceContainer,
                                border = BorderStroke(1.dp, ext.cardBorder)
                            ) {
                                Text(
                                    text = labels.getOrElse(idx) { "Ide Studio" },
                                    style = MaterialTheme.typography.labelMedium,
                                    fontWeight = FontWeight.Medium,
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)
                                )
                            }
                        }
                    }
                }
            }
        }

        // Attach Popover
        if (popover == StudioPopover.ATTACH) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color.Black.copy(alpha = 0.35f))
                    .clickable { popover = StudioPopover.NONE }
            ) {
                Surface(
                    shape = RoundedCornerShape(28.dp),
                    color = MaterialTheme.colorScheme.surface,
                    border = BorderStroke(1.dp, ext.cardBorder),
                    shadowElevation = 12.dp,
                    modifier = Modifier
                        .align(Alignment.BottomStart)
                        .fillMaxWidth(0.78f)
                        .padding(start = 18.dp, bottom = 92.dp)
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(14.dp)) {
                        Text("Lampirkan Konteks Studio", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                        listOf(
                            Triple("Drive", Icons.Outlined.CloudQueue) {
                                onSelectAttachment("GoogleDrive-NawakAi-Spec.md")
                                popover = StudioPopover.NONE
                            },
                            Triple("Upload Files", Icons.Outlined.UploadFile) {
                                popover = StudioPopover.NONE
                                onLaunchScopedPicker()
                            },
                            Triple("Camera", Icons.Outlined.CameraAlt) {
                                onSelectAttachment("Camera_Capture_Android17.png")
                                popover = StudioPopover.NONE
                            }
                        ).forEach { (label, icon, action) ->
                            Surface(
                                onClick = action,
                                shape = RoundedCornerShape(18.dp),
                                color = MaterialTheme.colorScheme.surfaceContainerLow,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                                    modifier = Modifier.padding(14.dp)
                                ) {
                                    Icon(icon, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                                    Text(label, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold)
                                }
                            }
                        }
                    }
                }
            }
        }

        // Mode Slider Popover (DEFAULT | PLAN | MAX)
        if (popover == StudioPopover.MODE) {
            val modes = StudioAgentMode.entries
            val currentIdx = modes.indexOf(studioMode).coerceIn(0, modes.lastIndex)
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color.Black.copy(alpha = 0.35f))
                    .clickable { popover = StudioPopover.NONE }
            ) {
                Surface(
                    shape = RoundedCornerShape(28.dp),
                    color = MaterialTheme.colorScheme.surface,
                    border = BorderStroke(1.dp, ext.cardBorder),
                    shadowElevation = 12.dp,
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .fillMaxWidth()
                        .padding(horizontal = 20.dp, vertical = 92.dp)
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.padding(18.dp)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Mode Eksekusi Studio", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                            Surface(shape = CircleShape, color = MaterialTheme.colorScheme.primaryContainer) {
                                Text(
                                    text = studioMode.shortLabel,
                                    style = MaterialTheme.typography.labelSmall,
                                    fontWeight = FontWeight.Bold,
                                    color = MaterialTheme.colorScheme.onPrimaryContainer,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                )
                            }
                        }
                        Slider(
                            value = currentIdx.toFloat(),
                            onValueChange = { raw ->
                                val idx = raw.roundToInt().coerceIn(0, modes.lastIndex)
                                onChangeStudioMode(modes[idx])
                            },
                            valueRange = 0f..modes.lastIndex.toFloat(),
                            steps = modes.size - 2
                        )
                        Row(horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                            modes.forEach { m ->
                                Text(
                                    text = m.shortLabel,
                                    style = MaterialTheme.typography.labelMedium,
                                    fontWeight = if (m == studioMode) FontWeight.Bold else FontWeight.Medium,
                                    color = if (m == studioMode) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                        Surface(
                            shape = RoundedCornerShape(18.dp),
                            color = MaterialTheme.colorScheme.surfaceContainerLow,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(verticalArrangement = Arrangement.spacedBy(2.dp), modifier = Modifier.padding(12.dp)) {
                                Text(studioMode.title, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                                Text(studioMode.desc, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                    }
                }
            }
        }

        // System Instructions & Parameters Sheet
        if (popover == StudioPopover.OPTIONS) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color.Black.copy(alpha = 0.35f))
                    .clickable { popover = StudioPopover.NONE }
            ) {
                Surface(
                    shape = RoundedCornerShape(28.dp),
                    color = MaterialTheme.colorScheme.surface,
                    border = BorderStroke(1.dp, ext.cardBorder),
                    shadowElevation = 12.dp,
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .fillMaxWidth()
                        .padding(horizontal = 20.dp, vertical = 92.dp)
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.padding(18.dp)) {
                        Text("Instruksi & Parameter Studio", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                        OutlinedTextField(
                            value = systemInstruction,
                            onValueChange = onSystemInstructionChange,
                            label = { Text("System Instruction") },
                            minLines = 2,
                            maxLines = 4,
                            shape = RoundedCornerShape(18.dp),
                            modifier = Modifier.fillMaxWidth()
                        )
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Icon(Icons.Outlined.Code, contentDescription = null, modifier = Modifier.size(18.dp))
                                Text("Structured JSON Output", style = MaterialTheme.typography.bodyMedium)
                            }
                            Switch(checked = useJsonSchema, onCheckedChange = onToggleJsonSchema)
                        }
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Icon(Icons.Outlined.Book, contentDescription = null, modifier = Modifier.size(18.dp))
                                Text("Google Search Grounding", style = MaterialTheme.typography.bodyMedium)
                            }
                            Switch(checked = useGrounding, onCheckedChange = onToggleGrounding)
                        }
                        HorizontalDivider(color = ext.cardBorder)
                        OutlinedButton(onClick = { popover = StudioPopover.NONE }, shape = CircleShape, modifier = Modifier.fillMaxWidth()) {
                            Text("Simpan Pengaturan Studio")
                        }
                    }
                }
            }
        }
    }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
private fun StudioHtmlPreviewWebView(
    html: String,
    modifier: Modifier = Modifier
) {
    val safeHtml = if (html.isNotBlank()) html else "<!DOCTYPE html><html><body><p>Preview siap.</p></body></html>"
    AndroidView(
        factory = { ctx ->
            WebView(ctx).apply {
                webViewClient = WebViewClient()
                settings.javaScriptEnabled = true
                settings.domStorageEnabled = true
                settings.builtInZoomControls = false
                loadDataWithBaseURL("https://nawak.local/", safeHtml, "text/html", "UTF-8", null)
                tag = safeHtml
            }
        },
        update = { webView ->
            if (webView.tag != safeHtml) {
                webView.loadDataWithBaseURL("https://nawak.local/", safeHtml, "text/html", "UTF-8", null)
                webView.tag = safeHtml
            }
        },
        modifier = modifier
    )
}
