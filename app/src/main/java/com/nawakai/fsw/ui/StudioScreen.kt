@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)

package com.nawakai.fsw.ui

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.Build
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Code
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.Language
import androidx.compose.material.icons.outlined.Layers
import androidx.compose.material.icons.outlined.NorthEast
import androidx.compose.material.icons.outlined.PhoneAndroid
import androidx.compose.material.icons.outlined.PlayArrow
import androidx.compose.material.icons.outlined.Share
import androidx.compose.material.icons.outlined.SportsEsports
import androidx.compose.material.icons.outlined.Terminal
import androidx.compose.material.icons.outlined.UploadFile
import androidx.compose.material.icons.outlined.WarningAmber
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.nawakai.fsw.data.NawakIntentRouter
import com.nawakai.fsw.data.SharedTask
import com.nawakai.fsw.data.StudioProject
import com.nawakai.fsw.peripherals.NawakFileHelper
import com.nawakai.fsw.ui.components.NawakSurfaceCard
import com.nawakai.fsw.ui.theme.JetBrainsMonoFamily
import com.nawakai.fsw.ui.theme.LocalNawakColors

@Composable
fun StudioScreen(
    projects: List<StudioProject>,
    activeProject: StudioProject?,
    studioViewMode: String, // "list" | "workspace"
    tasks: List<SharedTask>,
    onChangeViewMode: (String) -> Unit,
    onSelectProject: (String) -> Unit,
    onCreateProject: (name: String, type: String, goal: String, template: String, planSteps: List<String>) -> Unit,
    onUpdateFileContent: (projectId: String, filePath: String, content: String) -> Unit,
    onAddFile: (projectId: String, filePath: String, language: String, content: String) -> Unit,
    onUpdateGoal: (projectId: String, goal: String) -> Unit,
    onRunBuild: (projectId: String) -> Unit,
    onOpenTasks: (String?) -> Unit,
    onExportJson: () -> Unit,
    onShowToast: (String) -> Unit
) {
    val cs = MaterialTheme.colorScheme
    val ext = LocalNawakColors.current
    val ctx = LocalContext.current
    val clipboard = LocalClipboardManager.current

    var wizardOpen by remember { mutableStateOf(false) }
    var wizardStep by remember { mutableIntStateOf(0) }
    var wizType by remember { mutableStateOf("android") }
    var wizName by remember { mutableStateOf("") }
    var wizGoal by remember { mutableStateOf("") }
    var wizTemplate by remember { mutableStateOf("Material 3 Expressive Starter") }

    var activeTab by remember { mutableStateOf("Files") }
    var selectedFilePath by remember(activeProject?.id) {
        mutableStateOf(activeProject?.files?.firstOrNull()?.path ?: "")
    }
    var addFileOpen by remember { mutableStateOf(false) }
    var newFilePath by remember { mutableStateOf("") }
    var newFileLang by remember { mutableStateOf("kotlin") }

    val importFileLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri: Uri? ->
        val proj = activeProject ?: return@rememberLauncherForActivityResult
        if (uri != null) {
            val loaded = NawakFileHelper.readTextFileForStudio(ctx, uri)
            if (loaded != null) {
                val (fileName, extName, content) = loaded
                val targetPath = "imported/$fileName"
                onAddFile(proj.id, targetPath, extName, content)
                selectedFilePath = targetPath
                activeTab = "Code"
                onShowToast("Berkas $fileName diimpor ke workspace.")
            }
        }
    }

    val starterTypes = listOf(
        Triple("android", "Android App", Icons.Outlined.PhoneAndroid),
        Triple("web", "Website / Web App", Icons.Outlined.Language),
        Triple("game", "Game 2D", Icons.Outlined.SportsEsports),
        Triple("code", "Code Workspace", Icons.Outlined.Terminal),
        Triple("import", "Import Project", Icons.Outlined.UploadFile)
    )

    fun startWizard(type: String) {
        wizType = type
        wizTemplate = when (type) {
            "android" -> "Material 3 Expressive Starter"
            "web" -> "Responsive Web & Storefront"
            "game" -> "Canvas 60fps Interactive"
            "import" -> "Local Import Audit"
            else -> "TypeScript Modular Kit"
        }
        wizName = ""
        wizGoal = ""
        wizardStep = 0
        wizardOpen = true
    }

    if (studioViewMode == "list" || activeProject == null) {
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .background(cs.background),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text("NawakStudio", style = MaterialTheme.typography.headlineSmall)
                    Text(
                        text = "Bangun project Android 17, web app, game, atau ruang kode multi-file lokal.",
                        style = MaterialTheme.typography.bodySmall,
                        color = cs.onSurfaceVariant
                    )
                }
            }

            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Mulai Project Baru", style = MaterialTheme.typography.titleMedium)
                    Button(
                        onClick = { startWizard("android") },
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Icon(Icons.Outlined.Add, null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Create Wizard")
                    }
                }
            }

            item {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    starterTypes.chunked(2).forEach { rowItems ->
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            rowItems.forEach { (id, title, icon) ->
                                NawakSurfaceCard(
                                    onClick = { startWizard(id) },
                                    shape = RoundedCornerShape(18.dp),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Column(
                                        modifier = Modifier.padding(14.dp),
                                        verticalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        Box(
                                            modifier = Modifier
                                                .size(34.dp)
                                                .clip(RoundedCornerShape(10.dp))
                                                .background(ext.bentoStudioBg),
                                            contentAlignment = Alignment.Center
                                        ) {
                                            Icon(icon, null, tint = ext.bentoStudioFg, modifier = Modifier.size(18.dp))
                                        }
                                        Text(title, style = MaterialTheme.typography.titleSmall)
                                        Text(
                                            text = when (id) {
                                                "android" -> "Kotlin & Jetpack Compose"
                                                "web" -> "React / Storefront / Landing"
                                                "game" -> "Canvas 2D & kontrol sentuh"
                                                "import" -> "Audit berkas & struktur kode"
                                                else -> "Multi-file sandbox cepat"
                                            },
                                            style = MaterialTheme.typography.bodySmall,
                                            color = cs.onSurfaceVariant
                                        )
                                    }
                                }
                            }
                            if (rowItems.size == 1) {
                                Spacer(Modifier.weight(1f))
                            }
                        }
                    }
                }
            }

            item {
                Text("Project Terbaru (${projects.size})", style = MaterialTheme.typography.titleMedium)
            }

            items(projects, key = { it.id }) { proj ->
                val statusDot = when (proj.status) {
                    "Build ready" -> ext.studioStatusReady
                    "Needs review" -> ext.studioStatusReview
                    "In progress" -> ext.studioStatusProgress
                    else -> ext.studioStatusDraft
                }
                NawakSurfaceCard(
                    onClick = {
                        onSelectProject(proj.id)
                        onChangeViewMode("workspace")
                    },
                    shape = RoundedCornerShape(18.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        modifier = Modifier.padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.weight(1f)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(9.dp)
                                        .clip(CircleShape)
                                        .background(statusDot)
                                )
                                Text(
                                    text = proj.name,
                                    style = MaterialTheme.typography.titleMedium,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            Surface(
                                shape = RoundedCornerShape(999.dp),
                                color = cs.surfaceContainerHighest
                            ) {
                                Text(
                                    text = "${proj.status} · ${proj.type.uppercase()}",
                                    style = MaterialTheme.typography.labelSmall,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                                )
                            }
                        }
                        Text(
                            text = proj.goal,
                            style = MaterialTheme.typography.bodySmall,
                            color = cs.onSurfaceVariant,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis
                        )
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "${proj.files.size} berkas · ${proj.updatedAt}",
                                style = MaterialTheme.typography.labelSmall,
                                color = cs.onSurfaceVariant
                            )
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(4.dp)
                            ) {
                                Text("Buka Workspace", style = MaterialTheme.typography.labelMedium, color = cs.primary)
                                Icon(Icons.Outlined.NorthEast, null, tint = cs.primary, modifier = Modifier.size(14.dp))
                            }
                        }
                    }
                }
            }
        }
    } else {
        val currentFile = activeProject.files.firstOrNull { it.path == selectedFilePath }
            ?: activeProject.files.firstOrNull()
        val linkedTask = tasks.firstOrNull { it.id == activeProject.linkedTaskId || it.projectId == activeProject.id }

        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(cs.background)
        ) {
            // Workspace Header Strip
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 12.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.weight(1f)
                ) {
                    Surface(
                        onClick = { onChangeViewMode("list") },
                        shape = RoundedCornerShape(12.dp),
                        color = cs.surfaceContainerLow,
                        border = BorderStroke(1.dp, cs.outlineVariant)
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Icon(Icons.AutoMirrored.Outlined.ArrowBack, null, modifier = Modifier.size(16.dp))
                            Text("Projects", style = MaterialTheme.typography.labelMedium)
                        }
                    }
                    Surface(
                        shape = RoundedCornerShape(999.dp),
                        color = cs.primaryContainer
                    ) {
                        Text(
                            text = activeProject.status,
                            style = MaterialTheme.typography.labelSmall,
                            color = cs.onPrimaryContainer,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                        )
                    }
                }
                OutlinedButton(
                    onClick = onExportJson,
                    shape = RoundedCornerShape(12.dp),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                ) {
                    Icon(Icons.Outlined.Share, null, modifier = Modifier.size(15.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("Ekspor", style = MaterialTheme.typography.labelMedium)
                }
            }

            // 5 Mobile Tabs (Files, Code, Preview, Brief, Agents & Build)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState())
                    .padding(horizontal = 12.dp, vertical = 4.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                listOf("Files", "Code", "Preview", "Brief", "Agents & Build").forEach { tab ->
                    val selected = activeTab == tab
                    Surface(
                        onClick = { activeTab = tab },
                        shape = CircleShape,
                        color = if (selected) cs.primary else cs.surfaceContainerLow,
                        contentColor = if (selected) cs.onPrimary else cs.onSurface,
                        border = BorderStroke(1.dp, if (selected) cs.primary else cs.outlineVariant)
                    ) {
                        Text(
                            text = tab,
                            style = MaterialTheme.typography.labelMedium,
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp)
                        )
                    }
                }
            }

            // Tab Body
            Column(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState())
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                when (activeTab) {
                    "Files" -> {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("Struktur Berkas (${activeProject.files.size})", style = MaterialTheme.typography.titleSmall)
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                OutlinedButton(
                                    onClick = { importFileLauncher.launch(arrayOf("*/*")) },
                                    shape = RoundedCornerShape(12.dp),
                                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp)
                                ) {
                                    Icon(Icons.Outlined.UploadFile, null, modifier = Modifier.size(15.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text("Impor", style = MaterialTheme.typography.labelSmall)
                                }
                                Button(
                                    onClick = { addFileOpen = true },
                                    shape = RoundedCornerShape(12.dp),
                                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp)
                                ) {
                                    Icon(Icons.Outlined.Add, null, modifier = Modifier.size(15.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text("Tambah", style = MaterialTheme.typography.labelSmall)
                                }
                            }
                        }

                        activeProject.files.forEach { file ->
                            val isSelected = file.path == currentFile?.path
                            NawakSurfaceCard(
                                onClick = {
                                    selectedFilePath = file.path
                                    activeTab = "Code"
                                },
                                containerColor = if (isSelected) cs.primaryContainer.copy(alpha = 0.7f) else cs.surfaceContainerLow,
                                borderColor = if (isSelected) cs.primary else cs.outlineVariant,
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier.padding(12.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Row(
                                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        Icon(Icons.Outlined.Code, null, tint = cs.primary, modifier = Modifier.size(18.dp))
                                        Column {
                                            Text(
                                                text = file.path,
                                                style = MaterialTheme.typography.bodySmall.copy(fontFamily = JetBrainsMonoFamily),
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                            Text(
                                                text = "${file.language.uppercase()} · ${file.content.lines().size} baris",
                                                style = MaterialTheme.typography.labelSmall,
                                                color = cs.onSurfaceVariant
                                            )
                                        }
                                    }
                                    Text("Edit", style = MaterialTheme.typography.labelSmall, color = cs.primary)
                                }
                            }
                        }
                    }

                    "Code" -> {
                        if (currentFile != null) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = currentFile.path,
                                    style = MaterialTheme.typography.labelMedium.copy(fontFamily = JetBrainsMonoFamily),
                                    modifier = Modifier.weight(1f),
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                TextButton(onClick = {
                                    clipboard.setText(AnnotatedString(currentFile.content))
                                    onShowToast("Kode berkas disalin.")
                                }) {
                                    Icon(Icons.Outlined.ContentCopy, null, modifier = Modifier.size(15.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text("Salin")
                                }
                            }
                            Surface(
                                shape = RoundedCornerShape(16.dp),
                                color = cs.surfaceContainerHighest.copy(alpha = 0.65f),
                                border = BorderStroke(1.dp, cs.outlineVariant),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .heightIn(min = 260.dp)
                            ) {
                                BasicTextField(
                                    value = currentFile.content,
                                    onValueChange = { updated ->
                                        onUpdateFileContent(activeProject.id, currentFile.path, updated)
                                    },
                                    textStyle = MaterialTheme.typography.bodySmall.copy(
                                        fontFamily = JetBrainsMonoFamily,
                                        color = cs.onSurface,
                                        lineHeight = 19.sp
                                    ),
                                    cursorBrush = SolidColor(cs.primary),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(14.dp)
                                )
                            }
                            Text(
                                text = "Perubahan tersimpan otomatis ke workspace lokal perangkat.",
                                style = MaterialTheme.typography.labelSmall,
                                color = cs.onSurfaceVariant
                            )
                        }
                    }

                    "Preview" -> {
                        NawakSurfaceCard(
                            shape = RoundedCornerShape(26.dp),
                            containerColor = cs.surfaceContainerLowest,
                            borderColor = cs.primary.copy(alpha = 0.45f),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(
                                modifier = Modifier.padding(16.dp),
                                verticalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text("DEMO DEVICE FRAME", style = MaterialTheme.typography.labelSmall, color = cs.primary)
                                    Text(activeProject.type.uppercase(), style = MaterialTheme.typography.labelSmall)
                                }
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(18.dp))
                                        .background(ext.bentoStudioBg)
                                        .padding(16.dp)
                                ) {
                                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                        Text(
                                            text = activeProject.name,
                                            style = MaterialTheme.typography.titleLarge,
                                            color = ext.bentoStudioFg
                                        )
                                        Text(
                                            text = activeProject.goal,
                                            style = MaterialTheme.typography.bodySmall,
                                            color = ext.bentoStudioFg.copy(alpha = 0.85f)
                                        )
                                    }
                                }
                                activeProject.planSteps.take(3).forEachIndexed { idx, step ->
                                    Row(
                                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Icon(Icons.Outlined.CheckCircle, null, tint = ext.success, modifier = Modifier.size(16.dp))
                                        Text("${idx + 1}. $step", style = MaterialTheme.typography.bodySmall)
                                    }
                                }
                            }
                        }
                    }

                    "Brief" -> {
                        Text("Tujuan & Spesifikasi Project", style = MaterialTheme.typography.titleSmall)
                        OutlinedTextField(
                            value = activeProject.goal,
                            onValueChange = { onUpdateGoal(activeProject.id, it) },
                            label = { Text("Goal project") },
                            minLines = 3,
                            shape = RoundedCornerShape(16.dp),
                            modifier = Modifier.fillMaxWidth()
                        )
                        Text("Rencana Kerja Bertahap", style = MaterialTheme.typography.titleSmall)
                        activeProject.planSteps.forEachIndexed { idx, step ->
                            NawakSurfaceCard(shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth()) {
                                Row(
                                    modifier = Modifier.padding(12.dp),
                                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text("${idx + 1}.", style = MaterialTheme.typography.labelLarge, color = cs.primary)
                                    Text(step, style = MaterialTheme.typography.bodySmall)
                                }
                            }
                        }
                    }

                    "Agents & Build" -> {
                        if (linkedTask?.requiresApproval == true && linkedTask.status == "Waiting for approval") {
                            Surface(
                                shape = RoundedCornerShape(16.dp),
                                color = ext.warningContainer,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Column(
                                    modifier = Modifier.padding(14.dp),
                                    verticalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Row(
                                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Icon(Icons.Outlined.WarningAmber, null, tint = ext.onWarningContainer)
                                        Text(
                                            text = "Menunggu Persetujuan Rencana",
                                            style = MaterialTheme.typography.titleSmall,
                                            color = ext.onWarningContainer
                                        )
                                    }
                                    Text(
                                        text = linkedTask.approvalReason ?: "Setujui rencana di Tasks & Agents sebelum build.",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = ext.onWarningContainer
                                    )
                                    OutlinedButton(
                                        onClick = { onOpenTasks(linkedTask.id) },
                                        shape = RoundedCornerShape(12.dp)
                                    ) {
                                        Text("Buka Tasks & Persetujuan")
                                    }
                                }
                            }
                        }

                        Button(
                            onClick = { onRunBuild(activeProject.id) },
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(48.dp),
                            shape = RoundedCornerShape(14.dp)
                        ) {
                            Icon(Icons.Outlined.PlayArrow, null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(6.dp))
                            Text(if (activeProject.buildState == "ready") "Jalankan Ulang Build Simulasi" else "Jalankan Build Simulasi")
                        }

                        Text("Log Workspace & Agen", style = MaterialTheme.typography.titleSmall)
                        Surface(
                            shape = RoundedCornerShape(16.dp),
                            color = cs.surfaceContainerHighest.copy(alpha = 0.6f),
                            border = BorderStroke(1.dp, cs.outlineVariant),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(
                                modifier = Modifier.padding(12.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                activeProject.logs.forEach { line ->
                                    Text(
                                        text = line,
                                        style = MaterialTheme.typography.bodySmall.copy(fontFamily = JetBrainsMonoFamily)
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (wizardOpen) {
        AlertDialog(
            onDismissRequest = { wizardOpen = false },
            title = { Text("Create Wizard · Langkah ${wizardStep + 1}/4") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    when (wizardStep) {
                        0 -> {
                            Text("Pilih tipe project:", style = MaterialTheme.typography.bodySmall)
                            starterTypes.forEach { (id, title, _) ->
                                val selected = wizType == id
                                Surface(
                                    onClick = {
                                        wizType = id
                                        wizTemplate = when (id) {
                                            "android" -> "Material 3 Expressive Starter"
                                            "web" -> "Responsive Web & Storefront"
                                            "game" -> "Canvas 60fps Interactive"
                                            "import" -> "Local Import Audit"
                                            else -> "TypeScript Modular Kit"
                                        }
                                    },
                                    shape = RoundedCornerShape(12.dp),
                                    color = if (selected) cs.primaryContainer else cs.surfaceContainerLow,
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Text(title, modifier = Modifier.padding(10.dp), style = MaterialTheme.typography.labelLarge)
                                }
                            }
                        }
                        1 -> {
                            OutlinedTextField(
                                value = wizName,
                                onValueChange = { wizName = it },
                                label = { Text("Nama project") },
                                placeholder = { Text("Misal: KasirWarung Android") },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth()
                            )
                            OutlinedTextField(
                                value = wizGoal,
                                onValueChange = { wizGoal = it },
                                label = { Text("Tujuan utama project") },
                                placeholder = { Text("Jelaskan fitur yang ingin dibangun...") },
                                minLines = 2,
                                modifier = Modifier.fillMaxWidth()
                            )
                        }
                        2 -> {
                            Text("Template Awal:", style = MaterialTheme.typography.bodySmall)
                            listOf(wizTemplate, "Minimalist Clean Starter", "Expressive Bento Kit").forEach { tpl ->
                                val selected = wizTemplate == tpl
                                Surface(
                                    onClick = { wizTemplate = tpl },
                                    shape = RoundedCornerShape(12.dp),
                                    color = if (selected) cs.primaryContainer else cs.surfaceContainerLow,
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Text(tpl, modifier = Modifier.padding(10.dp), style = MaterialTheme.typography.labelMedium)
                                }
                            }
                        }
                        else -> {
                            val finalName = wizName.ifBlank { "NawakProject ${projects.size + 1}" }
                            val finalGoal = wizGoal.ifBlank { "Workspace $wizType lokal terstruktur di NawakStudio." }
                            val (previewFiles, previewPlan) = NawakIntentRouter.scaffoldFilesForType(wizType, finalName, finalGoal)
                            Text("Ringkasan Rencana: $finalName", style = MaterialTheme.typography.titleSmall)
                            previewPlan.forEach { step ->
                                Text("• $step", style = MaterialTheme.typography.bodySmall)
                            }
                            Text("Berkas awal: ${previewFiles.joinToString { it.path }}", style = MaterialTheme.typography.labelSmall, color = cs.primary)
                        }
                    }
                }
            },
            confirmButton = {
                Button(onClick = {
                    if (wizardStep < 3) {
                        wizardStep++
                    } else {
                        val finalName = wizName.ifBlank { "NawakProject ${projects.size + 1}" }
                        val finalGoal = wizGoal.ifBlank { "Workspace $wizType lokal terstruktur di NawakStudio." }
                        val (_, plan) = NawakIntentRouter.scaffoldFilesForType(wizType, finalName, finalGoal)
                        onCreateProject(finalName, wizType, finalGoal, wizTemplate, plan)
                        wizardOpen = false
                    }
                }) {
                    Text(if (wizardStep < 3) "Lanjut" else "Buat Workspace")
                }
            },
            dismissButton = {
                TextButton(onClick = {
                    if (wizardStep > 0) wizardStep-- else wizardOpen = false
                }) {
                    Text(if (wizardStep > 0) "Kembali" else "Batal")
                }
            }
        )
    }

    if (addFileOpen && activeProject != null) {
        AlertDialog(
            onDismissRequest = { addFileOpen = false },
            title = { Text("Tambah Berkas Baru") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = newFilePath,
                        onValueChange = { newFilePath = it },
                        label = { Text("Path berkas") },
                        placeholder = { Text("src/components/NewCard.kt") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = newFileLang,
                        onValueChange = { newFileLang = it },
                        label = { Text("Bahasa") },
                        placeholder = { Text("kotlin / tsx / json") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(onClick = {
                    val p = newFilePath.trim().ifBlank { "src/Untitled.kt" }
                    onAddFile(activeProject.id, p, newFileLang.ifBlank { "kotlin" }, "// File baru: $p\n")
                    selectedFilePath = p
                    newFilePath = ""
                    addFileOpen = false
                    activeTab = "Code"
                }) {
                    Text("Buat")
                }
            },
            dismissButton = {
                TextButton(onClick = { addFileOpen = false }) { Text("Batal") }
            }
        )
    }
}
