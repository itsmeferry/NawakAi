package com.nawakai.fsw.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.ChatBubbleOutline
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.PushPin
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.nawakai.fsw.NawakApkCheckResult
import com.nawakai.fsw.NawakApkCheckStatus
import com.nawakai.fsw.NawakApkDownloadProgress
import com.nawakai.fsw.NawakApkReleaseInfo
import com.nawakai.fsw.NawakApkUpdater
import com.nawakai.fsw.components.NawakTopCircleButton
import com.nawakai.fsw.state.BottomSwitchMode
import com.nawakai.fsw.state.ConversationItem
import com.nawakai.fsw.state.HistoryFilter
import com.nawakai.fsw.state.NawakPreviewDefaults
import com.nawakai.fsw.state.NawakStrings
import com.nawakai.fsw.state.filterConversations
import com.nawakai.fsw.theme.LocalNawakColors

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun HistoryExplorerScreen(
    conversations: List<ConversationItem>,
    query: String,
    onQueryChange: (String) -> Unit,
    filter: HistoryFilter,
    onFilterChange: (HistoryFilter) -> Unit,
    onSelectConversation: (ConversationItem) -> Unit,
    onTogglePin: (String) -> Unit,
    onBack: () -> Unit,
    strings: NawakStrings
) {
    val ext = LocalNawakColors.current
    val items = filterConversations(conversations, query, filter)

    Column(
        verticalArrangement = Arrangement.spacedBy(12.dp),
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 12.dp)
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
            modifier = Modifier.fillMaxWidth()
        ) {
            NawakTopCircleButton(
                icon = Icons.AutoMirrored.Outlined.ArrowBack,
                contentDescription = "Kembali",
                onClick = onBack
            )
            Text("Riwayat Percakapan", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            Spacer(Modifier.size(42.dp))
        }

        OutlinedTextField(
            value = query,
            onValueChange = onQueryChange,
            singleLine = true,
            leadingIcon = { Icon(Icons.Outlined.Search, contentDescription = null, modifier = Modifier.size(18.dp)) },
            placeholder = { Text(strings.searchHistoryPlaceholder) },
            shape = CircleShape,
            modifier = Modifier.fillMaxWidth()
        )

        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            HistoryFilter.entries.forEach { f ->
                val sel = f == filter
                Surface(
                    onClick = { onFilterChange(f) },
                    shape = CircleShape,
                    color = if (sel) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surface,
                    contentColor = if (sel) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface,
                    border = BorderStroke(1.dp, ext.cardBorder)
                ) {
                    Text(
                        text = f.label,
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 7.dp)
                    )
                }
            }
        }

        if (items.isEmpty()) {
            Surface(
                shape = RoundedCornerShape(24.dp),
                color = MaterialTheme.colorScheme.surfaceContainerLow,
                border = BorderStroke(1.dp, ext.cardBorder),
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    text = "Belum ada percakapan yang cocok.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(20.dp)
                )
            }
        } else {
            items.forEach { conv ->
                Surface(
                    onClick = { onSelectConversation(conv) },
                    shape = RoundedCornerShape(22.dp),
                    color = MaterialTheme.colorScheme.surface,
                    border = BorderStroke(1.dp, ext.cardBorder),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp)
                    ) {
                        Icon(
                            if (conv.mode == BottomSwitchMode.STUDIO) Icons.Outlined.AutoAwesome else Icons.Outlined.ChatBubbleOutline,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(18.dp)
                        )
                        Spacer(Modifier.width(10.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(conv.title, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text("${conv.mode.label} · ${conv.bucket} · ${conv.messages.size} pesan", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        IconButton(onClick = { onTogglePin(conv.id) }) {
                            Icon(
                                Icons.Outlined.PushPin,
                                contentDescription = "Pin",
                                tint = if (conv.pinned) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                    }
                }
            }
        }
        Spacer(Modifier.height(12.dp))
    }
}

@Composable
fun AttachmentPickerDialog(
    onPickLabel: (String) -> Unit,
    onLaunchScopedPicker: () -> Unit,
    onDismiss: () -> Unit
) {
    val ext = LocalNawakColors.current
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Lampirkan Konteks", fontWeight = FontWeight.Bold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(
                    onClick = onLaunchScopedPicker,
                    shape = CircleShape,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(Icons.Outlined.FolderOpen, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(8.dp))
                    Text("Pilih Berkas (Scoped Picker)")
                }
                Text("Contoh Lampiran Cepat:", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                NawakPreviewDefaults.sampleAttachments.forEach { sample ->
                    Surface(
                        onClick = { onPickLabel(sample) },
                        shape = RoundedCornerShape(14.dp),
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        border = BorderStroke(1.dp, ext.cardBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(sample, style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(12.dp))
                    }
                }
            }
        },
        confirmButton = {},
        dismissButton = { TextButton(onClick = onDismiss) { Text("Tutup") } }
    )
}

@Composable
fun ApkUpdateDialog(
    installedVersion: String,
    checkResult: NawakApkCheckResult,
    checking: Boolean,
    downloadProgress: NawakApkDownloadProgress,
    onCheckAgain: () -> Unit,
    onDownloadAndInstall: (NawakApkReleaseInfo) -> Unit,
    onDismiss: () -> Unit
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Pembaruan APK NawakAi", fontWeight = FontWeight.Bold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Versi terpasang: v$installedVersion", style = MaterialTheme.typography.bodySmall)
                Text(checkResult.message.ifBlank { "Siap memeriksa rilis terbaru di GitHub Releases." }, style = MaterialTheme.typography.bodyMedium)
                checkResult.release?.let { rel ->
                    Text(
                        text = "${rel.title} (${NawakApkUpdater.formatSizeMb(rel.apkSizeBytes)})",
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.primary
                    )
                    Text(rel.releaseNotes, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                if (downloadProgress.active) {
                    LinearProgressIndicator(
                        progress = { downloadProgress.percent / 100f },
                        modifier = Modifier.fillMaxWidth()
                    )
                    Text("Mengunduh ${downloadProgress.percent}%...", style = MaterialTheme.typography.labelSmall)
                }
            }
        },
        confirmButton = {
            val rel = checkResult.release
            if (rel != null && checkResult.status == NawakApkCheckStatus.UPDATE_AVAILABLE) {
                Button(
                    onClick = { onDownloadAndInstall(rel) },
                    enabled = !downloadProgress.active
                ) {
                    Text(if (downloadProgress.active) "Mengunduh..." else "Unduh & Pasang")
                }
            } else {
                Button(onClick = onCheckAgain, enabled = !checking) {
                    Text(if (checking) "Mengecek..." else "Cek Lagi")
                }
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Tutup") }
        }
    )
}
