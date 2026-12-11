@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)

package com.nawakai.fsw.ui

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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Layers
import androidx.compose.material.icons.outlined.NorthEast
import androidx.compose.material.icons.outlined.PushPin
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.WarningAmber
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.nawakai.fsw.data.ArtifactSummary
import com.nawakai.fsw.data.Conversation
import com.nawakai.fsw.data.LibraryItem
import com.nawakai.fsw.data.NawakDemoSeed
import com.nawakai.fsw.data.SharedTask
import com.nawakai.fsw.data.SkillItem
import com.nawakai.fsw.data.StudioProject
import com.nawakai.fsw.ui.components.NawakSurfaceCard
import com.nawakai.fsw.ui.theme.LocalNawakColors

@Composable
fun TasksScreen(
    tasks: List<SharedTask>,
    onApproveTask: (String) -> Unit,
    onCancelTask: (String) -> Unit,
    onRetryTask: (String) -> Unit,
    onOpenTarget: (SharedTask) -> Unit
) {
    val cs = MaterialTheme.colorScheme
    val ext = LocalNawakColors.current
    var filter by remember { mutableStateOf("All") }
    var rolesSheetOpen by remember { mutableStateOf(false) }

    val filtered = remember(tasks, filter) {
        when (filter) {
            "Waiting" -> tasks.filter { it.status == "Waiting for approval" }
            "Completed" -> tasks.filter { it.status == "Completed" }
            else -> tasks
        }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(cs.background),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("All", "Waiting", "Completed").forEach { f ->
                        val sel = filter == f
                        Surface(
                            onClick = { filter = f },
                            shape = CircleShape,
                            color = if (sel) cs.primary else cs.surfaceContainerLow,
                            contentColor = if (sel) cs.onPrimary else cs.onSurface,
                            border = BorderStroke(1.dp, if (sel) cs.primary else cs.outlineVariant)
                        ) {
                            Text(f, style = MaterialTheme.typography.labelMedium, modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp))
                        }
                    }
                }
                OutlinedButton(
                    onClick = { rolesSheetOpen = true },
                    shape = CircleShape,
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                ) {
                    Text("9 Peran Agen", style = MaterialTheme.typography.labelSmall)
                }
            }
        }

        items(filtered, key = { it.id }) { task ->
            val waiting = task.status == "Waiting for approval"
            NawakSurfaceCard(shape = RoundedCornerShape(20.dp), modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = task.title,
                            style = MaterialTheme.typography.titleMedium,
                            modifier = Modifier.weight(1f),
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis
                        )
                        Surface(
                            shape = CircleShape,
                            color = if (waiting) ext.warningContainer else if (task.status == "Completed") ext.successContainer else cs.surfaceContainerHighest
                        ) {
                            Text(
                                text = task.status,
                                style = MaterialTheme.typography.labelSmall,
                                color = if (waiting) ext.onWarningContainer else if (task.status == "Completed") ext.onSuccessContainer else cs.onSurface,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                            )
                        }
                    }

                    Text("${task.originSurface} → ${task.destination} · ${task.createdAt}", style = MaterialTheme.typography.labelSmall, color = cs.onSurfaceVariant)
                    Text(task.prompt, style = MaterialTheme.typography.bodySmall)

                    if (waiting) {
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = ext.warningContainer,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                    Icon(Icons.Outlined.WarningAmber, null, tint = ext.onWarningContainer, modifier = Modifier.size(18.dp))
                                    Text(
                                        text = task.approvalReason ?: "Menunggu konfirmasi pengguna untuk melanjutkan.",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = ext.onWarningContainer
                                    )
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Button(onClick = { onApproveTask(task.id) }, shape = RoundedCornerShape(12.dp), modifier = Modifier.weight(1f)) {
                                        Text("Setujui")
                                    }
                                    OutlinedButton(onClick = { onCancelTask(task.id) }, shape = RoundedCornerShape(12.dp), modifier = Modifier.weight(1f)) {
                                        Text("Batalkan")
                                    }
                                }
                            }
                        }
                    } else if (task.status == "Cancelled" || task.status == "Error") {
                        OutlinedButton(onClick = { onRetryTask(task.id) }, shape = RoundedCornerShape(12.dp)) {
                            Icon(Icons.Outlined.Refresh, null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Coba Ulang Tugas")
                        }
                    }

                    if (task.planSteps.isNotEmpty()) {
                        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            task.planSteps.forEach { step ->
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                    Icon(
                                        Icons.Outlined.CheckCircle,
                                        null,
                                        tint = if (step.done) ext.success else cs.outlineVariant,
                                        modifier = Modifier.size(15.dp)
                                    )
                                    Text(step.label, style = MaterialTheme.typography.bodySmall)
                                }
                            }
                        }
                    }

                    if (task.agentTimeline.isNotEmpty()) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .background(cs.surfaceContainerHighest.copy(alpha = 0.4f))
                                .padding(10.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            task.agentTimeline.forEach { ev ->
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    Text("${ev.agent}: ${ev.action}", style = MaterialTheme.typography.labelSmall, modifier = Modifier.weight(1f))
                                    Text(ev.timestamp, style = MaterialTheme.typography.labelSmall, color = cs.onSurfaceVariant)
                                }
                            }
                        }
                    }

                    OutlinedButton(
                        onClick = { onOpenTarget(task) },
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(if (task.destination == "STUDIO") "Buka di NawakStudio" else "Buka di NawakNgobrol")
                        Spacer(Modifier.width(6.dp))
                        Icon(Icons.Outlined.NorthEast, null, modifier = Modifier.size(15.dp))
                    }
                }
            }
        }
    }

    if (rolesSheetOpen) {
        ModalBottomSheet(
            onDismissRequest = { rolesSheetOpen = false },
            containerColor = cs.surfaceContainerLow
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp)
                    .padding(bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text("Arsitektur 9 Peran Agen NawakAi", style = MaterialTheme.typography.titleMedium)
                NawakDemoSeed.agentRoles.forEach { (role, desc) ->
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("• $role:", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                        Text(desc, style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                    }
                }
            }
        }
    }
}

@Composable
fun SkillsCatalogScreen(
    onUseSkill: (SkillItem) -> Unit
) {
    val cs = MaterialTheme.colorScheme
    var query by remember { mutableStateOf("") }
    var selectedCategory by remember { mutableStateOf("All") }
    var selectedSkill by remember { mutableStateOf<SkillItem?>(null) }

    val categories = remember {
        listOf("All") + NawakDemoSeed.skillsCatalog.map { it.category }.distinct()
    }
    val filtered = remember(query, selectedCategory) {
        NawakDemoSeed.skillsCatalog.filter { s ->
            (selectedCategory == "All" || s.category == selectedCategory) &&
                (query.isBlank() || s.name.contains(query, ignoreCase = true) || s.shortDescription.contains(query, ignoreCase = true))
        }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(cs.background),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            OutlinedTextField(
                value = query,
                onValueChange = { query = it },
                leadingIcon = { Icon(Icons.Outlined.Search, null) },
                placeholder = { Text("Cari skill atau kapabilitas...") },
                singleLine = true,
                shape = CircleShape,
                modifier = Modifier.fillMaxWidth()
            )
        }
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                categories.forEach { cat ->
                    val sel = selectedCategory == cat
                    Surface(
                        onClick = { selectedCategory = cat },
                        shape = CircleShape,
                        color = if (sel) cs.primary else cs.surfaceContainerLow,
                        contentColor = if (sel) cs.onPrimary else cs.onSurface,
                        border = BorderStroke(1.dp, if (sel) cs.primary else cs.outlineVariant)
                    ) {
                        Text(cat, style = MaterialTheme.typography.labelSmall, modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp))
                    }
                }
            }
        }

        items(filtered, key = { it.id }) { skill ->
            NawakSurfaceCard(
                onClick = { selectedSkill = skill },
                shape = RoundedCornerShape(18.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                            Box(
                                modifier = Modifier
                                    .size(34.dp)
                                    .clip(CircleShape)
                                    .background(cs.primaryContainer),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(Icons.Outlined.AutoAwesome, null, tint = cs.onPrimaryContainer, modifier = Modifier.size(17.dp))
                            }
                            Column {
                                Text(skill.name, style = MaterialTheme.typography.titleSmall)
                                Text(skill.category, style = MaterialTheme.typography.labelSmall, color = cs.onSurfaceVariant)
                            }
                        }
                        Surface(shape = CircleShape, color = cs.surfaceContainerHighest) {
                            Text(skill.availability, style = MaterialTheme.typography.labelSmall, modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp))
                        }
                    }
                    Text(skill.shortDescription, style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                }
            }
        }
    }

    selectedSkill?.let { skill ->
        ModalBottomSheet(
            onDismissRequest = { selectedSkill = null },
            containerColor = cs.surfaceContainerLow
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(20.dp)
                    .padding(bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(skill.name, style = MaterialTheme.typography.titleLarge)
                Text("${skill.category} · ${skill.availability}", style = MaterialTheme.typography.labelMedium, color = cs.primary)
                Text(skill.fullDescription, style = MaterialTheme.typography.bodyMedium)
                Surface(shape = RoundedCornerShape(14.dp), color = cs.surfaceContainerHighest.copy(alpha = 0.5f), modifier = Modifier.fillMaxWidth()) {
                    Text("Contoh perintah: \"${skill.samplePrompt}\"", style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(12.dp))
                }
                Button(
                    onClick = {
                        selectedSkill = null
                        onUseSkill(skill)
                    },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        when (skill.targetSurface) {
                            "studio" -> "Gunakan di NawakStudio"
                            "voice" -> "Gunakan di NawakVoice"
                            else -> "Gunakan di NawakNgobrol"
                        }
                    )
                }
            }
        }
    }
}

@Composable
fun LibraryScreen(
    library: List<LibraryItem>,
    onPreviewArtifact: (ArtifactSummary) -> Unit,
    onDeleteItem: (String) -> Unit
) {
    val cs = MaterialTheme.colorScheme
    var filter by remember { mutableStateOf("Semua") }
    var deleteCandidate by remember { mutableStateOf<LibraryItem?>(null) }

    val filtered = remember(library, filter) {
        if (filter == "Semua") library else library.filter { it.kind == filter }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(cs.background),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                listOf("Semua", "document", "brief", "code", "image").forEach { kind ->
                    val sel = filter == kind
                    Surface(
                        onClick = { filter = kind },
                        shape = CircleShape,
                        color = if (sel) cs.primary else cs.surfaceContainerLow,
                        contentColor = if (sel) cs.onPrimary else cs.onSurface,
                        border = BorderStroke(1.dp, if (sel) cs.primary else cs.outlineVariant)
                    ) {
                        Text(kind.replaceFirstChar { it.uppercase() }, style = MaterialTheme.typography.labelMedium, modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp))
                    }
                }
            }
        }

        if (filtered.isEmpty()) {
            item {
                Text("Belum ada dokumen atau artifact di kategori ini.", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
            }
        } else {
            items(filtered, key = { it.id }) { item ->
                NawakSurfaceCard(
                    onClick = {
                        onPreviewArtifact(
                            ArtifactSummary(
                                id = item.id,
                                title = item.title,
                                kind = item.kind,
                                summary = "${item.sourceSurface} · ${item.createdAt} · ${item.sizeLabel}",
                                previewContent = item.content
                            )
                        )
                    },
                    shape = RoundedCornerShape(18.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                            Box(
                                modifier = Modifier
                                    .size(38.dp)
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(cs.primaryContainer),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(Icons.Outlined.Description, null, tint = cs.onPrimaryContainer)
                            }
                            Column {
                                Text(item.title, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                Text("${item.kind.uppercase()} · ${item.sourceSurface} · ${item.sizeLabel}", style = MaterialTheme.typography.labelSmall, color = cs.onSurfaceVariant)
                            }
                        }
                        IconButton(onClick = { deleteCandidate = item }) {
                            Icon(Icons.Outlined.DeleteOutline, "Hapus", tint = cs.error)
                        }
                    }
                }
            }
        }
    }

    deleteCandidate?.let { victim ->
        AlertDialog(
            onDismissRequest = { deleteCandidate = null },
            title = { Text("Hapus dari Pustaka?") },
            text = { Text("Berkas lokal \"${victim.title}\" akan dihapus.") },
            confirmButton = {
                Button(onClick = {
                    onDeleteItem(victim.id)
                    deleteCandidate = null
                }) { Text("Hapus") }
            },
            dismissButton = {
                TextButton(onClick = { deleteCandidate = null }) { Text("Batal") }
            }
        )
    }
}

@Composable
fun HistoryScreen(
    conversations: List<Conversation>,
    projects: List<StudioProject>,
    onOpenConversation: (String) -> Unit,
    onOpenProject: (String) -> Unit,
    onTogglePinConversation: (String) -> Unit,
    onDeleteConversation: (String) -> Unit
) {
    val cs = MaterialTheme.colorScheme
    var search by remember { mutableStateOf("") }

    val filteredConv = remember(conversations, search) {
        if (search.isBlank()) conversations
        else conversations.filter { it.title.contains(search, ignoreCase = true) || it.previewText.contains(search, ignoreCase = true) }
    }
    val filteredProj = remember(projects, search) {
        if (search.isBlank()) projects
        else projects.filter { it.name.contains(search, ignoreCase = true) || it.goal.contains(search, ignoreCase = true) }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(cs.background),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            OutlinedTextField(
                value = search,
                onValueChange = { search = it },
                leadingIcon = { Icon(Icons.Outlined.Search, null) },
                placeholder = { Text("Cari riwayat obrolan & project...") },
                singleLine = true,
                shape = CircleShape,
                modifier = Modifier.fillMaxWidth()
            )
        }

        item { Text("Obrolan (${filteredConv.size})", style = MaterialTheme.typography.titleMedium) }
        items(filteredConv, key = { it.id }) { conv ->
            NawakSurfaceCard(
                onClick = { onOpenConversation(conv.id) },
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.padding(12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(conv.title, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text("${conv.updatedAt} · ${conv.previewText}", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                    Row {
                        IconButton(onClick = { onTogglePinConversation(conv.id) }) {
                            Icon(
                                Icons.Outlined.PushPin,
                                "Pin",
                                tint = if (conv.pinned) cs.primary else cs.onSurfaceVariant,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                        IconButton(onClick = { onDeleteConversation(conv.id) }) {
                            Icon(Icons.Outlined.DeleteOutline, "Hapus", tint = cs.error, modifier = Modifier.size(18.dp))
                        }
                    }
                }
            }
        }

        item { Text("Project NawakStudio (${filteredProj.size})", style = MaterialTheme.typography.titleMedium) }
        items(filteredProj, key = { it.id }) { proj ->
            NawakSurfaceCard(
                onClick = { onOpenProject(proj.id) },
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                        Icon(Icons.Outlined.Layers, null, tint = cs.primary)
                        Column {
                            Text(proj.name, style = MaterialTheme.typography.titleSmall)
                            Text("${proj.status} · ${proj.type.uppercase()} · ${proj.files.size} berkas", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                        }
                    }
                    Icon(Icons.Outlined.NorthEast, null, tint = cs.onSurfaceVariant, modifier = Modifier.size(16.dp))
                }
            }
        }
    }
}
