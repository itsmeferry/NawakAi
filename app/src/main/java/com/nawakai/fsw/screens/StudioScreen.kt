package com.nawakai.fsw.screens

import android.annotation.SuppressLint
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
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
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.CloudQueue
import androidx.compose.material.icons.outlined.Code
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.KeyboardArrowDown
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material.icons.outlined.UploadFile
import androidx.compose.material.icons.outlined.Visibility
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.nawakai.fsw.components.CodeBlockCard
import com.nawakai.fsw.components.NawakExpressiveTopBar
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
import com.nawakai.fsw.theme.NawakMotionScheme
import com.nawakai.fsw.theme.NawakSurfaceStyle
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
    onApplyToChat: (String) -> Unit,
    onExportHtml: (title: String, html: String) -> Unit = { _, _ -> }
) {
    val ext = LocalNawakColors.current
    val d = ext.density
    var subTab by rememberSaveable { mutableStateOf(StudioSubTab.PREVIEW) }
    var popover by remember { mutableStateOf(StudioPopover.NONE) }
    var selectedFileIdx by rememberSaveable { mutableIntStateOf(0) }

    val isBuildActive = running || buildResult != null || !error.isNullOrBlank()
    val composerColor = if (ext.surfaceStyle == NawakSurfaceStyle.KACA) {
        MaterialTheme.colorScheme.surfaceContainerHigh.copy(alpha = 0.90f)
    } else {
        MaterialTheme.colorScheme.surfaceContainer
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .imePadding()
    ) {
        Column(modifier = Modifier.fillMaxSize()) {
            // Top Bar ala LastChat M3 Expressive
            NawakExpressiveTopBar(
                activeMode = NawakCoreMode.STUDIO,
                palette = palette,
                expression = NawakExpression.JOYFUL,
                onOpenDrawer = onOpenDrawer,
                onSwitchCoreMode = onSwitchCoreMode,
                onNewAction = {
                    popover = StudioPopover.NONE
                    selectedFileIdx = 0
                    onResetToIdle()
                },
                newActionDescription = "Sesi Studio baru",
                trailingExtra = {
                    NawakTopCircleButton(
                        icon = Icons.Outlined.Tune,
                        contentDescription = "Parameter Studio",
                        onClick = {
                            popover = if (popover == StudioPopover.OPTIONS) StudioPopover.NONE else StudioPopover.OPTIONS
                        },
                        containerColor = MaterialTheme.colorScheme.surfaceContainerHigh.copy(alpha = ext.glassAlpha)
                    )
                }
            )

            // M3 Expressive Segmented Pill: Preview | Code + Quick Export Actions
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 14.dp, vertical = 4.dp)
            ) {
                Surface(
                    shape = CircleShape,
                    color = MaterialTheme.colorScheme.surfaceContainerHigh.copy(alpha = ext.glassAlpha),
                    border = BorderStroke(1.dp, ext.cardBorder)
                ) {
                    Row(modifier = Modifier.padding(4.dp)) {
                        listOf(
                            Triple(StudioSubTab.PREVIEW, "Preview", Icons.Outlined.Visibility),
                            Triple(StudioSubTab.CODE, "Code", Icons.Outlined.Code)
                        ).forEach { (tab, label, icon) ->
                            val selected = subTab == tab
                            val pillBg by animateColorAsState(
                                targetValue = if (selected) MaterialTheme.colorScheme.primary else Color.Transparent,
                                animationSpec = NawakMotionScheme.snappySpring(),
                                label = "studio-subtab-bg"
                            )
                            val pillFg = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant
                            Surface(
                                onClick = { subTab = tab },
                                shape = CircleShape,
                                color = pillBg,
                                contentColor = pillFg
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 7.dp)
                                ) {
                                    Icon(icon, contentDescription = null, modifier = Modifier.size(15.dp))
                                    Text(label, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }

                // Quick actions when build result exists
                buildResult?.let { result ->
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        val copySource = if (subTab == StudioSubTab.CODE && result.files.isNotEmpty()) {
                            result.files[selectedFileIdx.coerceIn(0, result.files.lastIndex)].content
                        } else {
                            result.previewHtml
                        }
                        Surface(
                            onClick = { onCopyText(copySource) },
                            shape = CircleShape,
                            color = MaterialTheme.colorScheme.surfaceContainerLow,
                            border = BorderStroke(1.dp, ext.cardBorder)
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(5.dp),
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp)
                            ) {
                                Icon(Icons.Outlined.ContentCopy, contentDescription = null, modifier = Modifier.size(14.dp), tint = MaterialTheme.colorScheme.primary)
                                Text("Salin Kode", style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
                            }
                        }
                        Surface(
                            onClick = { onExportHtml(result.appTitle, result.previewHtml) },
                            shape = CircleShape,
                            color = MaterialTheme.colorScheme.primaryContainer,
                            contentColor = MaterialTheme.colorScheme.onPrimaryContainer
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(5.dp),
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp)
                            ) {
                                Icon(Icons.Outlined.Download, contentDescription = null, modifier = Modifier.size(14.dp))
                                Text("Unduh", style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            }

            Spacer(Modifier.height(6.dp))

            // Main Canvas / Empty State
            if (!isBuildActive) {
                Column(
                    verticalArrangement = Arrangement.Center,
                    horizontalAlignment = Alignment.CenterHorizontally,
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxWidth()
                        .verticalScroll(rememberScrollState())
                        .padding(horizontal = 24.dp)
                ) {
                    NawakMascotAvatar(
                        size = 82.dp,
                        palette = palette,
                        expression = NawakExpression.PROUD,
                        framed = true,
                        frameSize = 98.dp,
                        frameCorner = 30.dp
                    )
                    Spacer(Modifier.height(16.dp))
                    Text(
                        text = "NawakStudio",
                        style = MaterialTheme.typography.headlineMedium,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.onBackground,
                        textAlign = TextAlign.Center
                    )
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = "Bangun web interaktif, prototipe aplikasi, atau game 2D dengan live Preview & ekspor kode.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        textAlign = TextAlign.Center
                    )
                    activeWorkspace?.let { ws ->
                        Spacer(Modifier.height(14.dp))
                        Surface(
                            shape = CircleShape,
                            color = MaterialTheme.colorScheme.secondaryContainer,
                            contentColor = MaterialTheme.colorScheme.onSecondaryContainer
                        ) {
                            Text(
                                text = "Workspace: ${ws.name} · Mode ${studioMode.shortLabel}",
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.SemiBold,
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 7.dp)
                            )
                        }
                    }
                    Spacer(Modifier.height(20.dp))
                    // M3 Expressive Starter Idea Cards
                    val starterMeta = listOf(
                        "Bangun Web App" to "Antarmuka modern responsif + live state",
                        "Audit UI & WCAG" to "Periksa kontras warna, layout, dan aksesibilitas",
                        "Buat Game 2D" to "Canvas interaktif ringan siap dimainkan"
                    )
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        NawakPreviewDefaults.studioStarterChips.forEachIndexed { idx, chipPrompt ->
                            val (cardTitle, cardSub) = starterMeta.getOrElse(idx) { "Ide Studio" to "Bangun prototipe cepat" }
                            Surface(
                                onClick = {
                                    onPromptChange(chipPrompt)
                                    selectedFileIdx = 0
                                    onRunStudio(chipPrompt)
                                },
                                shape = RoundedCornerShape(20.dp),
                                color = MaterialTheme.colorScheme.surfaceContainerLow,
                                border = BorderStroke(1.dp, ext.cardBorder),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                                    modifier = Modifier.padding(horizontal = d.cardPadding, vertical = d.listItemVerticalPadding)
                                ) {
                                    Surface(
                                        shape = RoundedCornerShape(14.dp),
                                        color = MaterialTheme.colorScheme.primaryContainer,
                                        modifier = Modifier.size(38.dp)
                                    ) {
                                        Box(contentAlignment = Alignment.Center) {
                                            Icon(
                                                Icons.Outlined.AutoAwesome,
                                                contentDescription = null,
                                                tint = MaterialTheme.colorScheme.onPrimaryContainer,
                                                modifier = Modifier.size(18.dp)
                                            )
                                        }
                                    }
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(cardTitle, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                                        Text(cardSub, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    }
                                }
                            }
                        }
                    }
                }
            } else {
                Column(
                    verticalArrangement = Arrangement.spacedBy(d.sectionSpacing),
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxWidth()
                        .padding(horizontal = 14.dp)
                ) {
                    // Clean Build Progress Card
                    AnimatedVisibility(visible = running) {
                        Surface(
                            shape = RoundedCornerShape(22.dp),
                            color = MaterialTheme.colorScheme.surfaceContainerLow,
                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.35f)),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(verticalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.padding(d.cardPadding)) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                        CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp)
                                        Text(
                                            text = "Menyusun proyek NawakStudio...",
                                            style = MaterialTheme.typography.labelLarge,
                                            fontWeight = FontWeight.Bold
                                        )
                                    }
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
                                LinearProgressIndicator(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(6.dp)
                                        .clip(CircleShape)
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
                                modifier = Modifier.padding(d.cardPadding)
                            )
                        }
                    }

                    buildResult?.let { result ->
                        // Summary Header Card
                        Surface(
                            shape = RoundedCornerShape(22.dp),
                            color = MaterialTheme.colorScheme.surfaceContainerLow,
                            border = BorderStroke(1.dp, ext.cardBorder),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween,
                                modifier = Modifier.padding(horizontal = d.cardPadding, vertical = 10.dp)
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
                                shape = RoundedCornerShape(24.dp),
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
                                                    color = if (sel) MaterialTheme.colorScheme.onPrimaryContainer else MaterialTheme.colorScheme.onSurface,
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
                                            shape = RoundedCornerShape(20.dp),
                                            color = MaterialTheme.colorScheme.surfaceContainerLow,
                                            border = BorderStroke(1.dp, ext.cardBorder),
                                            modifier = Modifier.fillMaxWidth()
                                        ) {
                                            Column(verticalArrangement = Arrangement.spacedBy(3.dp), modifier = Modifier.padding(d.cardPadding)) {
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
                            shape = RoundedCornerShape(24.dp),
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

            // Bottom M3 Expressive Floating Rounded Composer
            Column(
                verticalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = d.composerOuterPadding, vertical = 10.dp)
            ) {
                Surface(
                    shape = RoundedCornerShape(28.dp),
                    color = composerColor,
                    border = BorderStroke(1.dp, ext.cardBorder),
                    shadowElevation = 4.dp,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.padding(horizontal = d.composerInnerPadding + 4.dp, vertical = d.composerInnerPadding)
                    ) {
                        if (!attachmentName.isNullOrBlank()) {
                            Surface(
                                shape = CircleShape,
                                color = MaterialTheme.colorScheme.primaryContainer
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                                ) {
                                    Text(
                                        attachmentName,
                                        style = MaterialTheme.typography.labelSmall,
                                        fontWeight = FontWeight.Bold,
                                        color = MaterialTheme.colorScheme.onPrimaryContainer
                                    )
                                    Icon(
                                        Icons.Outlined.Close,
                                        contentDescription = "Hapus",
                                        tint = MaterialTheme.colorScheme.onPrimaryContainer,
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
                                    color = MaterialTheme.colorScheme.surfaceContainerHighest,
                                    modifier = Modifier.size(38.dp)
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Icon(Icons.Outlined.Add, contentDescription = "Lampiran", modifier = Modifier.size(19.dp))
                                    }
                                }
                                Surface(
                                    onClick = {
                                        popover = if (popover == StudioPopover.MODE) StudioPopover.NONE else StudioPopover.MODE
                                    },
                                    shape = CircleShape,
                                    color = MaterialTheme.colorScheme.secondaryContainer,
                                    contentColor = MaterialTheme.colorScheme.onSecondaryContainer
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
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
                                    color = MaterialTheme.colorScheme.surfaceContainerHighest,
                                    modifier = Modifier.size(38.dp)
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Icon(Icons.Outlined.GraphicEq, contentDescription = "NawakLive", modifier = Modifier.size(18.dp))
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
                                    color = if (running || prompt.isBlank()) MaterialTheme.colorScheme.surfaceContainerHighest else MaterialTheme.colorScheme.primary,
                                    contentColor = if (running || prompt.isBlank()) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.onPrimary,
                                    modifier = Modifier.size(40.dp)
                                ) {
                                    Box(contentAlignment = Alignment.Center) {
                                        Icon(
                                            if (isBuildActive) Icons.Outlined.ArrowUpward else Icons.Outlined.AutoAwesome,
                                            contentDescription = "Bangun",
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
                        .padding(start = 18.dp, bottom = 96.dp)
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
                        .padding(horizontal = 20.dp, vertical = 96.dp)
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
                        .padding(horizontal = 20.dp, vertical = 96.dp)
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
