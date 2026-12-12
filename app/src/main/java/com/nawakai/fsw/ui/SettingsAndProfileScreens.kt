@file:OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)

package com.nawakai.fsw.ui

import android.Manifest
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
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
import androidx.compose.material.icons.automirrored.outlined.HelpOutline
import androidx.compose.material.icons.automirrored.outlined.VolumeUp
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.ChevronRight
import androidx.compose.material.icons.outlined.ColorLens
import androidx.compose.material.icons.outlined.DeleteForever
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Language
import androidx.compose.material.icons.outlined.Notifications
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Security
import androidx.compose.material.icons.outlined.Share
import androidx.compose.material.icons.outlined.Storage
import androidx.compose.material.icons.outlined.SystemUpdate
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.nawakai.fsw.data.AppIconCatalog
import com.nawakai.fsw.data.AppIconGroup
import com.nawakai.fsw.data.AppUpdateInfo
import com.nawakai.fsw.data.NawakRoute
import com.nawakai.fsw.data.NawakUserPrefs
import com.nawakai.fsw.data.SettingsSection
import com.nawakai.fsw.peripherals.NawakNotificationHelper
import com.nawakai.fsw.peripherals.NawakPermissionHelper
import com.nawakai.fsw.peripherals.NawakSpeechController
import com.nawakai.fsw.peripherals.NawakUpdater
import com.nawakai.fsw.ui.components.NawakAppIcon
import com.nawakai.fsw.ui.components.NawakSurfaceCard
import com.nawakai.fsw.ui.theme.LocalNawakColors
import com.nawakai.fsw.ui.theme.MATERIAL_YOU_WALLPAPER_SEEDS
import com.nawakai.fsw.ui.theme.NawakPalette
import com.nawakai.fsw.ui.theme.NawakSurfaceStyle
import com.nawakai.fsw.ui.theme.NawakThemeMode
import com.nawakai.fsw.ui.theme.parseHexColor
import com.nawakai.fsw.ui.theme.resolvePreviewColorScheme
import kotlin.math.roundToInt

@Composable
fun SettingsMainScreen(
    prefs: NawakUserPrefs,
    updateInfo: AppUpdateInfo? = null,
    isCheckingUpdate: Boolean = false,
    updateStatusLabel: String = "Siap memeriksa rilis terbaru",
    onCheckUpdates: () -> Unit = {},
    onOpenUpdaterSheet: () -> Unit = {},
    onOpenSection: (SettingsSection) -> Unit,
    onReplayOnboarding: () -> Unit,
    onShowToast: (String) -> Unit
) {
    val cs = MaterialTheme.colorScheme
    val ext = LocalNawakColors.current
    val curVer = NawakUpdater.currentVersion()
    val categories = listOf(
        Triple(SettingsSection.PERSONALIZATION, "Tema, palet Material You, gaya kaca/solid & 34 ikon", Icons.Outlined.ColorLens),
        Triple(SettingsSection.ACCOUNT, "Nama sapaan (${prefs.effectiveName}) & fokus workspace", Icons.Outlined.Person),
        Triple(SettingsSection.LANGUAGE, "Otomatis perangkat, Bahasa Indonesia, atau English", Icons.Outlined.Language),
        Triple(SettingsSection.VOICE, "Suara ${prefs.preferredVoice} & tempo ${String.format(java.util.Locale.US, "%.2fx", prefs.speechRate)}", Icons.AutoMirrored.Outlined.VolumeUp),
        Triple(SettingsSection.PRIVACY, "Izin mikrofon, notifikasi & riwayat lokal", Icons.Outlined.Security),
        Triple(SettingsSection.DATA, "Ekspor JSON & bersihkan seluruh cache demo", Icons.Outlined.Storage),
        Triple(SettingsSection.NOTIFICATIONS, "Peringatan persetujuan tugas & cek pembaruan", Icons.Outlined.Notifications),
        Triple(SettingsSection.ABOUT, "v$curVer · Android 17 (SDK 37) · Release Info", Icons.Outlined.Info)
    )
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(cs.background)
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        NawakSurfaceCard(shape = RoundedCornerShape(22.dp), modifier = Modifier.fillMaxWidth()) {
            categories.forEachIndexed { idx, (section, desc, icon) ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onOpenSection(section) }
                        .padding(horizontal = 16.dp, vertical = 14.dp),
                    horizontalArrangement = Arrangement.spacedBy(14.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box(
                        modifier = Modifier
                            .size(38.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(cs.primaryContainer),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(icon, null, tint = cs.onPrimaryContainer, modifier = Modifier.size(19.dp))
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(section.titleId, style = MaterialTheme.typography.titleSmall)
                        Text(desc, style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                    Icon(Icons.Outlined.ChevronRight, null, tint = cs.onSurfaceVariant)
                }
                if (idx < categories.lastIndex) {
                    HorizontalDivider(color = cs.outlineVariant.copy(alpha = 0.55f), modifier = Modifier.padding(horizontal = 16.dp))
                }
            }
        }

        // Version & Live In-App OTA Updater Card
        NawakSurfaceCard(shape = RoundedCornerShape(22.dp), modifier = Modifier.fillMaxWidth()) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.weight(1f)
                    ) {
                        NawakAppIcon(styleId = prefs.appIconStyle, size = 44.dp)
                        Column {
                            Text("NawakAi vNext", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                            Text("Versi $curVer · Android 17 Material You", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                        }
                    }
                    if (updateInfo != null) {
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(4.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                Icons.Outlined.CheckCircle,
                                contentDescription = null,
                                tint = if (updateInfo.isNewer) cs.primary else ext.success,
                                modifier = Modifier.size(15.dp)
                            )
                            Text(
                                text = if (updateInfo.isNewer) "v${updateInfo.latestVersion}" else "Terbaru",
                                style = MaterialTheme.typography.labelMedium,
                                color = if (updateInfo.isNewer) cs.primary else ext.success,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    }
                }

                if (updateInfo?.isNewer == true) {
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = cs.primaryContainer,
                        contentColor = cs.onPrimaryContainer,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f).padding(end = 8.dp)) {
                                Text("Pembaruan v${updateInfo.latestVersion} tersedia", style = MaterialTheme.typography.labelLarge)
                                val sizeMb = if (updateInfo.apkSizeBytes > 0) {
                                    "${maxOf(1L, updateInfo.apkSizeBytes / 1048576L)} MB · GitHub Releases"
                                } else {
                                    "GitHub Releases APK"
                                }
                                Text(sizeMb, style = MaterialTheme.typography.bodySmall, color = cs.onPrimaryContainer.copy(alpha = 0.8f))
                            }
                            Button(
                                onClick = onOpenUpdaterSheet,
                                shape = CircleShape,
                                contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 14.dp, vertical = 6.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = cs.primary, contentColor = cs.onPrimary)
                            ) {
                                Icon(Icons.Outlined.Download, null, modifier = Modifier.size(15.dp))
                                Spacer(Modifier.width(5.dp))
                                Text("Unduh APK", style = MaterialTheme.typography.labelMedium)
                            }
                        }
                    }
                }

                HorizontalDivider(color = ext.divider)

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = updateStatusLabel,
                        style = MaterialTheme.typography.bodySmall,
                        color = cs.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f).padding(end = 8.dp)
                    )
                    Button(
                        onClick = onCheckUpdates,
                        enabled = !isCheckingUpdate,
                        shape = CircleShape,
                        colors = ButtonDefaults.buttonColors(containerColor = cs.primary, contentColor = cs.onPrimary),
                        contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 14.dp, vertical = 8.dp)
                    ) {
                        if (isCheckingUpdate) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(14.dp),
                                strokeWidth = 2.dp,
                                color = cs.onPrimary
                            )
                        } else {
                            Icon(Icons.Outlined.Refresh, null, modifier = Modifier.size(15.dp))
                        }
                        Spacer(Modifier.width(6.dp))
                        Text(if (isCheckingUpdate) "Memeriksa..." else "Periksa update", style = MaterialTheme.typography.labelMedium)
                    }
                }

                OutlinedButton(
                    onClick = onReplayOnboarding,
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Icon(Icons.Outlined.Refresh, null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Ulangi Onboarding")
                }
            }
        }
    }
}

@Composable
fun SettingsDetailScreen(
    section: SettingsSection,
    prefs: NawakUserPrefs,
    speechController: NawakSpeechController,
    updateInfo: AppUpdateInfo? = null,
    isCheckingUpdate: Boolean = false,
    updateStatusLabel: String = "Siap memeriksa rilis terbaru",
    onCheckUpdates: () -> Unit = {},
    onOpenUpdaterSheet: () -> Unit = {},
    onUpdatePrefs: (NawakUserPrefs) -> Unit,
    onReplayOnboarding: () -> Unit,
    onExportJson: () -> Unit,
    onClearAllDemoData: () -> Unit,
    onOpenAboutHelp: () -> Unit,
    onShowToast: (String) -> Unit
) {
    val cs = MaterialTheme.colorScheme
    val ext = LocalNawakColors.current
    val ctx = LocalContext.current
    val curVer = NawakUpdater.currentVersion()
    var customHexDialogOpen by remember { mutableStateOf(false) }
    var hexDraft by remember(prefs.dynamicSeedHex) {
        mutableStateOf(if (prefs.dynamicSeedHex.equals("SYSTEM", true)) "#2563EB" else prefs.dynamicSeedHex)
    }
    var confirmClear by remember { mutableStateOf(false) }
    var micGranted by remember { mutableStateOf(NawakPermissionHelper.hasMicPermission(ctx)) }
    var notifGranted by remember { mutableStateOf(NawakPermissionHelper.hasNotificationPermission(ctx)) }

    val micLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {
        micGranted = it
        onShowToast(if (it) "Izin mikrofon diaktifkan." else "Izin mikrofon belum diberikan.")
    }
    val notifLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {
        notifGranted = it
        onShowToast(if (it) "Izin notifikasi diaktifkan." else "Izin notifikasi ditolak.")
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(cs.background)
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(18.dp)
    ) {
        when (section) {
            SettingsSection.PERSONALIZATION -> {
                val effectivePreviewPalette = if (prefs.dynamicColor) NawakPalette.MATERIAL_YOU else prefs.palette
                val lightPreview = remember(effectivePreviewPalette, prefs.dynamicSeedHex) {
                    resolvePreviewColorScheme(effectivePreviewPalette, false, prefs.dynamicSeedHex, ctx)
                }
                val darkPreview = remember(effectivePreviewPalette, prefs.dynamicSeedHex) {
                    resolvePreviewColorScheme(effectivePreviewPalette, true, prefs.dynamicSeedHex, ctx)
                }

                // 1. Appearance (Matches Chrome 183241 / Web SettingsViews.tsx 100%)
                NawakSurfaceCard(shape = RoundedCornerShape(24.dp), modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            Text("Appearance", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                            Text(
                                "Pilih tampilan terang, gelap, atau ikuti tema sistem perangkat.",
                                style = MaterialTheme.typography.bodySmall,
                                color = cs.onSurfaceVariant
                            )
                        }

                        Surface(
                            shape = RoundedCornerShape(16.dp),
                            color = cs.surfaceContainer,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(12.dp),
                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                listOf(
                                    NawakThemeMode.SYSTEM to "System",
                                    NawakThemeMode.LIGHT to "Light",
                                    NawakThemeMode.DARK to "Dark"
                                ).forEach { (mode, label) ->
                                    val selected = prefs.themeMode == mode
                                    Column(
                                        modifier = Modifier
                                            .weight(1f)
                                            .clip(RoundedCornerShape(14.dp))
                                            .clickable { onUpdatePrefs(prefs.copy(themeMode = mode)) },
                                        horizontalAlignment = Alignment.CenterHorizontally,
                                        verticalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        Box(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .aspectRatio(0.95f)
                                                .clip(RoundedCornerShape(16.dp))
                                                .then(
                                                    if (selected) {
                                                        Modifier.border(2.dp, cs.primary, RoundedCornerShape(16.dp))
                                                    } else {
                                                        Modifier
                                                    }
                                                )
                                        ) {
                                            when (mode) {
                                                NawakThemeMode.SYSTEM -> {
                                                    Row(modifier = Modifier.fillMaxSize()) {
                                                        Column(
                                                            modifier = Modifier
                                                                .weight(1f)
                                                                .fillMaxHeight()
                                                                .background(lightPreview.background)
                                                                .padding(8.dp),
                                                            verticalArrangement = Arrangement.SpaceBetween
                                                        ) {
                                                            Box(
                                                                modifier = Modifier
                                                                    .fillMaxWidth()
                                                                    .height(10.dp)
                                                                    .clip(CircleShape)
                                                                    .background(lightPreview.surfaceContainerHigh)
                                                            )
                                                            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                                                Box(
                                                                    modifier = Modifier
                                                                        .fillMaxWidth()
                                                                        .height(12.dp)
                                                                        .clip(RoundedCornerShape(4.dp))
                                                                        .background(lightPreview.primary.copy(alpha = 0.85f))
                                                                )
                                                                Box(
                                                                    modifier = Modifier
                                                                        .fillMaxWidth(0.75f)
                                                                        .height(8.dp)
                                                                        .clip(RoundedCornerShape(4.dp))
                                                                        .background(lightPreview.surfaceContainerHigh)
                                                                )
                                                            }
                                                        }
                                                        Column(
                                                            modifier = Modifier
                                                                .weight(1f)
                                                                .fillMaxHeight()
                                                                .background(darkPreview.background)
                                                                .padding(8.dp),
                                                            verticalArrangement = Arrangement.SpaceBetween
                                                        ) {
                                                            Box(
                                                                modifier = Modifier
                                                                    .fillMaxWidth()
                                                                    .height(10.dp)
                                                                    .clip(CircleShape)
                                                                    .background(darkPreview.surfaceContainerHigh)
                                                            )
                                                            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                                                Box(
                                                                    modifier = Modifier
                                                                        .fillMaxWidth()
                                                                        .height(12.dp)
                                                                        .clip(RoundedCornerShape(4.dp))
                                                                        .background(darkPreview.primary.copy(alpha = 0.85f))
                                                                )
                                                                Box(
                                                                    modifier = Modifier
                                                                        .fillMaxWidth(0.75f)
                                                                        .height(8.dp)
                                                                        .clip(RoundedCornerShape(4.dp))
                                                                        .background(darkPreview.surfaceContainerHigh)
                                                                )
                                                            }
                                                        }
                                                    }
                                                }
                                                NawakThemeMode.LIGHT -> {
                                                    Column(
                                                        modifier = Modifier
                                                            .fillMaxSize()
                                                            .clip(RoundedCornerShape(16.dp))
                                                            .background(lightPreview.background)
                                                            .border(1.dp, lightPreview.outlineVariant, RoundedCornerShape(16.dp))
                                                            .padding(10.dp),
                                                        verticalArrangement = Arrangement.SpaceBetween,
                                                        horizontalAlignment = Alignment.CenterHorizontally
                                                    ) {
                                                        Box(
                                                            modifier = Modifier
                                                                .width(32.dp)
                                                                .height(6.dp)
                                                                .clip(CircleShape)
                                                                .background(lightPreview.primary.copy(alpha = 0.85f))
                                                        )
                                                        Column(
                                                            modifier = Modifier.fillMaxWidth(),
                                                            verticalArrangement = Arrangement.spacedBy(6.dp)
                                                        ) {
                                                            Box(
                                                                modifier = Modifier
                                                                    .fillMaxWidth(0.75f)
                                                                    .height(10.dp)
                                                                    .clip(RoundedCornerShape(4.dp))
                                                                    .background(lightPreview.surfaceContainerHigh)
                                                            )
                                                            Box(
                                                                modifier = Modifier
                                                                    .fillMaxWidth()
                                                                    .height(24.dp)
                                                                    .clip(RoundedCornerShape(8.dp))
                                                                    .background(lightPreview.primaryContainer)
                                                            )
                                                        }
                                                    }
                                                }
                                                NawakThemeMode.DARK -> {
                                                    Column(
                                                        modifier = Modifier
                                                            .fillMaxSize()
                                                            .background(darkPreview.background)
                                                            .padding(10.dp),
                                                        verticalArrangement = Arrangement.SpaceBetween,
                                                        horizontalAlignment = Alignment.CenterHorizontally
                                                    ) {
                                                        Box(
                                                            modifier = Modifier
                                                                .width(32.dp)
                                                                .height(6.dp)
                                                                .clip(CircleShape)
                                                                .background(darkPreview.primary.copy(alpha = 0.85f))
                                                        )
                                                        Column(
                                                            modifier = Modifier.fillMaxWidth(),
                                                            verticalArrangement = Arrangement.spacedBy(6.dp)
                                                        ) {
                                                            Box(
                                                                modifier = Modifier
                                                                    .fillMaxWidth(0.75f)
                                                                    .height(10.dp)
                                                                    .clip(RoundedCornerShape(4.dp))
                                                                    .background(darkPreview.surfaceContainerHigh)
                                                            )
                                                            Box(
                                                                modifier = Modifier
                                                                    .fillMaxWidth()
                                                                    .height(24.dp)
                                                                    .clip(RoundedCornerShape(8.dp))
                                                                    .background(darkPreview.primaryContainer)
                                                            )
                                                        }
                                                    }
                                                }
                                            }
                                            if (selected) {
                                                Box(
                                                    modifier = Modifier
                                                        .align(Alignment.BottomStart)
                                                        .padding(8.dp)
                                                        .size(20.dp)
                                                        .clip(CircleShape)
                                                        .background(cs.primary),
                                                    contentAlignment = Alignment.Center
                                                ) {
                                                    Icon(
                                                        Icons.Outlined.Check,
                                                        contentDescription = null,
                                                        tint = cs.onPrimary,
                                                        modifier = Modifier.size(12.dp)
                                                    )
                                                }
                                            }
                                        }
                                        Text(
                                            text = label,
                                            style = MaterialTheme.typography.labelLarge,
                                            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
                                            color = if (selected) cs.onSurface else cs.onSurfaceVariant
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                // 2. Tema & Palet Aplikasi + Material You Seed + Live Preview + Toggles
                NawakSurfaceCard(shape = RoundedCornerShape(24.dp), modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.Top
                        ) {
                            Column(modifier = Modifier.weight(1f).padding(end = 8.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                Text("Tema & Palet Aplikasi", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                                Text(
                                    "Setiap palet mengadaptasi background, permukaan, tombol, chat, Studio, dan Voice dalam mode Light & Dark.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = cs.onSurfaceVariant
                                )
                            }
                            Text(
                                text = prefs.palette.label,
                                style = MaterialTheme.typography.labelMedium,
                                color = cs.primary,
                                fontWeight = FontWeight.SemiBold
                            )
                        }

                        Surface(
                            shape = RoundedCornerShape(16.dp),
                            color = cs.surfaceContainer,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(
                                modifier = Modifier.padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                NawakPalette.entries.chunked(3).forEach { rowPals ->
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                                    ) {
                                        rowPals.forEach { pal ->
                                            val selected = prefs.palette == pal
                                            val circleColors = if (pal == NawakPalette.MATERIAL_YOU) {
                                                listOf(cs.primary, cs.secondary, cs.tertiary)
                                            } else {
                                                pal.swatchColors
                                            }
                                            Column(
                                                modifier = Modifier
                                                    .weight(1f)
                                                    .clip(RoundedCornerShape(14.dp))
                                                    .clickable {
                                                        onUpdatePrefs(
                                                            prefs.copy(
                                                                palette = pal,
                                                                dynamicColor = pal == NawakPalette.MATERIAL_YOU
                                                            )
                                                        )
                                                    }
                                                    .padding(vertical = 4.dp),
                                                horizontalAlignment = Alignment.CenterHorizontally,
                                                verticalArrangement = Arrangement.spacedBy(8.dp)
                                            ) {
                                                Box(
                                                    modifier = Modifier
                                                        .clip(RoundedCornerShape(16.dp))
                                                        .then(
                                                            if (selected) {
                                                                Modifier
                                                                    .background(cs.surfaceContainerLowest)
                                                                    .border(2.dp, cs.primary, RoundedCornerShape(16.dp))
                                                                    .padding(4.dp)
                                                            } else {
                                                                Modifier.padding(4.dp)
                                                            }
                                                        ),
                                                    contentAlignment = Alignment.Center
                                                ) {
                                                    Box(
                                                        modifier = Modifier
                                                            .size(44.dp)
                                                            .clip(CircleShape)
                                                            .background(Brush.linearGradient(circleColors))
                                                    )
                                                }
                                                Text(
                                                    text = pal.label,
                                                    style = MaterialTheme.typography.labelMedium,
                                                    fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
                                                    color = if (selected) cs.onSurface else cs.onSurfaceVariant,
                                                    textAlign = TextAlign.Center,
                                                    maxLines = 1,
                                                    overflow = TextOverflow.Ellipsis
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }

                        if (prefs.dynamicColor || prefs.palette == NawakPalette.MATERIAL_YOU) {
                            Surface(
                                shape = RoundedCornerShape(16.dp),
                                color = cs.surfaceContainer,
                                border = BorderStroke(1.dp, cs.outlineVariant),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Column(
                                    modifier = Modifier.padding(14.dp),
                                    verticalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Text(
                                            text = "Warna Wallpaper Seed (Material You · Android 17)",
                                            style = MaterialTheme.typography.labelMedium,
                                            fontWeight = FontWeight.SemiBold,
                                            modifier = Modifier.weight(1f).padding(end = 8.dp)
                                        )
                                        Text(
                                            text = if (prefs.dynamicSeedHex.equals("SYSTEM", true)) "SYSTEM" else prefs.dynamicSeedHex,
                                            style = MaterialTheme.typography.labelSmall.copy(fontFamily = FontFamily.Monospace),
                                            color = cs.primary
                                        )
                                    }

                                    FlowRow(
                                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                                        verticalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                                            val sysSel = prefs.dynamicSeedHex.equals("SYSTEM", ignoreCase = true)
                                            Surface(
                                                onClick = { onUpdatePrefs(prefs.copy(dynamicColor = true, dynamicSeedHex = "SYSTEM")) },
                                                shape = CircleShape,
                                                color = if (sysSel) cs.primaryContainer else cs.surfaceContainerLow,
                                                border = BorderStroke(1.dp, if (sysSel) cs.primary else cs.outlineVariant)
                                            ) {
                                                Text(
                                                    text = "Wallpaper Android",
                                                    style = MaterialTheme.typography.labelMedium,
                                                    color = if (sysSel) cs.onPrimaryContainer else cs.onSurface,
                                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)
                                                )
                                            }
                                        }

                                        MATERIAL_YOU_WALLPAPER_SEEDS.forEach { (label, hex) ->
                                            val sel = prefs.dynamicSeedHex.equals(hex, ignoreCase = true)
                                            Surface(
                                                onClick = {
                                                    hexDraft = hex
                                                    onUpdatePrefs(prefs.copy(dynamicColor = true, dynamicSeedHex = hex))
                                                },
                                                shape = CircleShape,
                                                color = if (sel) cs.primaryContainer else cs.surfaceContainerLow,
                                                border = BorderStroke(1.dp, if (sel) cs.primary else cs.outlineVariant)
                                            ) {
                                                Row(
                                                    modifier = Modifier.padding(horizontal = 11.dp, vertical = 7.dp),
                                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                                    verticalAlignment = Alignment.CenterVertically
                                                ) {
                                                    Box(
                                                        modifier = Modifier
                                                            .size(12.dp)
                                                            .clip(CircleShape)
                                                            .background(parseHexColor(hex))
                                                    )
                                                    Text(
                                                        text = label,
                                                        style = MaterialTheme.typography.labelMedium,
                                                        color = if (sel) cs.onPrimaryContainer else cs.onSurface
                                                    )
                                                }
                                            }
                                        }

                                        val isCustomHex = !prefs.dynamicSeedHex.equals("SYSTEM", true) &&
                                            MATERIAL_YOU_WALLPAPER_SEEDS.none { it.second.equals(prefs.dynamicSeedHex, true) }
                                        Surface(
                                            onClick = { customHexDialogOpen = true },
                                            shape = CircleShape,
                                            color = if (isCustomHex) cs.primaryContainer else cs.surfaceContainerLow,
                                            border = BorderStroke(1.dp, if (isCustomHex) cs.primary else cs.outlineVariant)
                                        ) {
                                            Row(
                                                modifier = Modifier.padding(horizontal = 11.dp, vertical = 7.dp),
                                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                Box(
                                                    modifier = Modifier
                                                        .size(12.dp)
                                                        .clip(CircleShape)
                                                        .background(
                                                            if (prefs.dynamicSeedHex.equals("SYSTEM", true)) cs.primary
                                                            else parseHexColor(prefs.dynamicSeedHex, cs.primary)
                                                        )
                                                )
                                                Text(
                                                    text = "Kustom",
                                                    style = MaterialTheme.typography.labelMedium,
                                                    color = if (isCustomHex) cs.onPrimaryContainer else cs.onSurface
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = prefs.palette.subtitle,
                                style = MaterialTheme.typography.bodySmall,
                                color = cs.onSurfaceVariant,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier.weight(1f).padding(end = 8.dp)
                            )
                            Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                prefs.palette.swatchColors.forEach { swatch ->
                                    Box(
                                        modifier = Modifier
                                            .size(14.dp)
                                            .clip(CircleShape)
                                            .background(swatch)
                                            .border(1.dp, cs.outlineVariant, CircleShape)
                                    )
                                }
                            }
                        }

                        Surface(
                            shape = RoundedCornerShape(16.dp),
                            color = cs.background,
                            border = BorderStroke(1.dp, cs.outlineVariant),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Surface(
                                        shape = RoundedCornerShape(10.dp),
                                        color = ext.navigationSelected,
                                        contentColor = cs.onPrimaryContainer
                                    ) {
                                        Row(
                                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Icon(Icons.Outlined.AutoAwesome, null, modifier = Modifier.size(13.dp))
                                            Text("Pratinjau Komponen Aktif", style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.SemiBold)
                                        }
                                    }
                                    Text(
                                        text = prefs.palette.label,
                                        style = MaterialTheme.typography.labelSmall.copy(fontFamily = FontFamily.Monospace),
                                        color = cs.onSurfaceVariant
                                    )
                                }
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                                    Surface(
                                        shape = RoundedCornerShape(16.dp, 16.dp, 4.dp, 16.dp),
                                        color = ext.chatUserBubble,
                                        contentColor = ext.onChatUserBubble
                                    ) {
                                        Text(
                                            text = "Ringkas rencana sprint hari ini",
                                            style = MaterialTheme.typography.bodySmall,
                                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
                                        )
                                    }
                                }
                                Surface(
                                    shape = RoundedCornerShape(14.dp),
                                    color = ext.chatAssistantSurface,
                                    border = BorderStroke(1.dp, cs.outlineVariant),
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Row(
                                        modifier = Modifier.padding(10.dp),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Text(
                                            text = "Siap! 3 prioritas utama telah dirangkum.",
                                            style = MaterialTheme.typography.bodySmall,
                                            modifier = Modifier.weight(1f).padding(end = 8.dp)
                                        )
                                        Surface(
                                            shape = RoundedCornerShape(8.dp),
                                            color = cs.primary,
                                            contentColor = cs.onPrimary
                                        ) {
                                            Text(
                                                text = "Aksi",
                                                style = MaterialTheme.typography.labelSmall,
                                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                            )
                                        }
                                    }
                                }
                                Surface(
                                    shape = CircleShape,
                                    color = ext.composerSurface,
                                    border = BorderStroke(1.dp, cs.outlineVariant),
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Text(
                                            text = "Composer · ${prefs.surfaceStyle.label}",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = cs.onSurfaceVariant
                                        )
                                        Surface(
                                            shape = CircleShape,
                                            color = cs.primary,
                                            contentColor = cs.onPrimary,
                                            modifier = Modifier.size(22.dp)
                                        ) {
                                            Box(contentAlignment = Alignment.Center) {
                                                Icon(Icons.Outlined.ChevronRight, null, modifier = Modifier.size(14.dp))
                                            }
                                        }
                                    }
                                }
                            }
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("Gaya permukaan kartu", style = MaterialTheme.typography.titleSmall)
                            Surface(
                                shape = CircleShape,
                                color = cs.surfaceContainer,
                                border = BorderStroke(1.dp, cs.outlineVariant)
                            ) {
                                Row(modifier = Modifier.padding(4.dp)) {
                                    NawakSurfaceStyle.entries.forEach { style ->
                                        val selected = prefs.surfaceStyle == style
                                        Surface(
                                            onClick = { onUpdatePrefs(prefs.copy(surfaceStyle = style)) },
                                            shape = CircleShape,
                                            color = if (selected) cs.primary else Color.Transparent,
                                            contentColor = if (selected) cs.onPrimary else cs.onSurfaceVariant
                                        ) {
                                            Text(
                                                text = style.label,
                                                style = MaterialTheme.typography.labelMedium,
                                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 7.dp)
                                            )
                                        }
                                    }
                                }
                            }
                        }

                        HorizontalDivider(color = ext.divider)

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f).padding(end = 10.dp)) {
                                Text("Android 17 Dynamic Color (Material You)", style = MaterialTheme.typography.titleSmall)
                                Text(
                                    "Menyesuaikan seluruh tema secara dinamis dari warna seed wallpaper (Android 17 API 37).",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = cs.onSurfaceVariant
                                )
                            }
                            Switch(
                                checked = prefs.dynamicColor,
                                onCheckedChange = { onUpdatePrefs(prefs.copy(dynamicColor = it)) }
                            )
                        }

                        HorizontalDivider(color = ext.divider)

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f).padding(end = 10.dp)) {
                                Text("Kurangi Gerakan (Reduced Motion)", style = MaterialTheme.typography.titleSmall)
                                Text(
                                    "Menonaktifkan animasi transisi berulang dan detak orb.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = cs.onSurfaceVariant
                                )
                            }
                            Switch(
                                checked = prefs.reducedMotion,
                                onCheckedChange = { onUpdatePrefs(prefs.copy(reducedMotion = it)) }
                            )
                        }
                    }
                }

                // 3. 34 App Icons grouped 4-column borderless grid
                NawakSurfaceCard(shape = RoundedCornerShape(24.dp), modifier = Modifier.fillMaxWidth()) {
                    val activeIconName = AppIconCatalog.resolve(prefs.appIconStyle).name
                    Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.Top
                        ) {
                            Column(modifier = Modifier.weight(1f).padding(end = 8.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                Text("App Icon (${AppIconCatalog.all.size} Gaya)", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                                Text("Pilih ikon peluncur resmi NawakAi (600DPI Drive Collection).", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                            }
                            Text(
                                text = activeIconName,
                                style = MaterialTheme.typography.labelMedium,
                                color = cs.primary,
                                fontWeight = FontWeight.SemiBold
                            )
                        }

                        AppIconGroup.entries.forEach { group ->
                            val icons = AppIconCatalog.all.filter { it.group == group }
                            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                Text(
                                    text = group.label.uppercase(),
                                    style = MaterialTheme.typography.labelSmall.copy(letterSpacing = 0.8.sp),
                                    color = cs.onSurfaceVariant,
                                    fontWeight = FontWeight.SemiBold
                                )
                                icons.chunked(4).forEach { rowIcons ->
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                                    ) {
                                        rowIcons.forEach { icon ->
                                            val selected = prefs.appIconStyle == icon.id
                                            Column(
                                                modifier = Modifier
                                                    .weight(1f)
                                                    .clip(RoundedCornerShape(14.dp))
                                                    .clickable {
                                                        onUpdatePrefs(prefs.copy(appIconStyle = icon.id))
                                                        onShowToast("App icon diubah ke ${icon.name}.")
                                                    }
                                                    .padding(vertical = 4.dp),
                                                horizontalAlignment = Alignment.CenterHorizontally,
                                                verticalArrangement = Arrangement.spacedBy(5.dp)
                                            ) {
                                                NawakAppIcon(styleId = icon.id, size = 56.dp)
                                                Text(
                                                    text = icon.name,
                                                    style = MaterialTheme.typography.labelSmall,
                                                    fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
                                                    color = if (selected) cs.onSurface else cs.onSurfaceVariant,
                                                    maxLines = 1,
                                                    overflow = TextOverflow.Ellipsis,
                                                    textAlign = TextAlign.Center
                                                )
                                                Box(modifier = Modifier.height(16.dp), contentAlignment = Alignment.Center) {
                                                    if (selected) {
                                                        Box(
                                                            modifier = Modifier
                                                                .size(16.dp)
                                                                .clip(CircleShape)
                                                                .background(cs.primary),
                                                            contentAlignment = Alignment.Center
                                                        ) {
                                                            Icon(
                                                                Icons.Outlined.Check,
                                                                contentDescription = null,
                                                                tint = cs.onPrimary,
                                                                modifier = Modifier.size(10.dp)
                                                            )
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                        repeat(4 - rowIcons.size) { Spacer(Modifier.weight(1f)) }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            SettingsSection.ACCOUNT -> {
                var nick by remember(prefs.nickname) { mutableStateOf(prefs.nickname) }
                NawakSurfaceCard(shape = RoundedCornerShape(22.dp), modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text("Nama Sapaan & Profil Lokal", style = MaterialTheme.typography.titleSmall)
                        OutlinedTextField(
                            value = nick,
                            onValueChange = { nick = it },
                            label = { Text("Nickname") },
                            singleLine = true,
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.fillMaxWidth()
                        )
                        Button(
                            onClick = {
                                onUpdatePrefs(prefs.copy(nickname = nick.trim()))
                                onShowToast("Nama panggilan disimpan.")
                            },
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Simpan Perubahan")
                        }
                        OutlinedButton(
                            onClick = onReplayOnboarding,
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Ulangi Onboarding")
                        }
                    }
                }
            }

            SettingsSection.LANGUAGE -> {
                listOf(
                    Triple("auto", "Otomatis (Ikuti Perangkat)", "Mengikuti bahasa sistem Android (${prefs.resolvedLanguage().uppercase()})."),
                    Triple("id", "Bahasa Indonesia", "Label antarmuka, STT suara, dan TTS dalam Bahasa Indonesia."),
                    Triple("en", "English", "Interface labels, STT dictation, and TTS in English.")
                ).forEach { (code, title, desc) ->
                    val selected = prefs.language == code
                    NawakSurfaceCard(
                        onClick = {
                            onUpdatePrefs(prefs.copy(language = code))
                            onShowToast("Bahasa diubah ke $title.")
                        },
                        containerColor = if (selected) cs.primaryContainer else cs.surfaceContainerLow,
                        borderColor = if (selected) cs.primary else cs.outlineVariant,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier.padding(16.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(title, style = MaterialTheme.typography.titleSmall)
                                Text(desc, style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                            }
                            if (selected) Icon(Icons.Outlined.Check, null, tint = cs.primary)
                        }
                    }
                }
            }

            SettingsSection.VOICE -> {
                NawakSurfaceCard(shape = RoundedCornerShape(22.dp), modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text("Karakter Suara NawakVoice", style = MaterialTheme.typography.titleSmall)
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            listOf("Nawak Warm", "Nawak Calm", "Nawak Bright").forEach { v ->
                                val selected = prefs.preferredVoice == v
                                Surface(
                                    onClick = { onUpdatePrefs(prefs.copy(preferredVoice = v)) },
                                    shape = RoundedCornerShape(12.dp),
                                    color = if (selected) cs.primaryContainer else cs.surfaceContainerHighest.copy(alpha = 0.5f),
                                    border = BorderStroke(1.dp, if (selected) cs.primary else cs.outlineVariant),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Text(
                                        text = v.removePrefix("Nawak "),
                                        style = MaterialTheme.typography.labelLarge,
                                        textAlign = TextAlign.Center,
                                        modifier = Modifier.padding(vertical = 10.dp)
                                    )
                                }
                            }
                        }
                        Text("Kecepatan Bicara: ${String.format(java.util.Locale.US, "%.2fx", prefs.speechRate)}", style = MaterialTheme.typography.labelMedium)
                        Slider(
                            value = prefs.speechRate,
                            onValueChange = {
                                val rounded = (it * 20).roundToInt() / 20f
                                onUpdatePrefs(prefs.copy(speechRate = rounded))
                            },
                            valueRange = 0.75f..1.5f
                        )
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("Aktifkan suara otomatis saat selesai routing", style = MaterialTheme.typography.bodySmall, modifier = Modifier.weight(1f))
                            Switch(checked = prefs.voiceAlwaysOn, onCheckedChange = { onUpdatePrefs(prefs.copy(voiceAlwaysOn = it)) })
                        }
                        Button(
                            onClick = {
                                val ok = speechController.speak(
                                    "voice-test",
                                    "Halo ${prefs.effectiveName}, ini adalah pratinjau suara ${prefs.preferredVoice} di NawakAi Android 17.",
                                    prefs
                                )
                                if (!ok) onShowToast("Mesin Text-to-Speech sedang dimuat...")
                            },
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Icon(Icons.AutoMirrored.Outlined.VolumeUp, null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(8.dp))
                            Text("Uji Suara (TextToSpeech)")
                        }
                    }
                }
            }

            SettingsSection.PRIVACY -> {
                NawakSurfaceCard(shape = RoundedCornerShape(22.dp), modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text("Izin Perangkat Keras Android", style = MaterialTheme.typography.titleSmall)
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Izin Mikrofon", style = MaterialTheme.typography.titleSmall)
                                Text(if (micGranted) "Diizinkan (Mic Live aktif)" else "Belum diizinkan", style = MaterialTheme.typography.bodySmall, color = if (micGranted) ext.success else cs.onSurfaceVariant)
                            }
                            if (!micGranted) {
                                OutlinedButton(onClick = { micLauncher.launch(Manifest.permission.RECORD_AUDIO) }) { Text("Izinkan") }
                            }
                        }
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("Izin Notifikasi (Android 13+)", style = MaterialTheme.typography.titleSmall)
                                    Text(if (notifGranted) "Diizinkan" else "Belum diizinkan", style = MaterialTheme.typography.bodySmall, color = if (notifGranted) ext.success else cs.onSurfaceVariant)
                                }
                                if (!notifGranted) {
                                    OutlinedButton(onClick = { notifLauncher.launch(Manifest.permission.POST_NOTIFICATIONS) }) { Text("Izinkan") }
                                }
                            }
                        }
                        HorizontalDivider(color = cs.outlineVariant.copy(alpha = 0.5f))
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Simpan Riwayat Lokal", style = MaterialTheme.typography.titleSmall)
                                Text("Simpan percakapan & workspace secara privat di perangkat.", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                            }
                            Switch(checked = prefs.saveLocalHistory, onCheckedChange = { onUpdatePrefs(prefs.copy(saveLocalHistory = it)) })
                        }
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Memori Kebiasaan Cerdas", style = MaterialTheme.typography.titleSmall)
                                Text("Mengurutkan kartu shortcut zig-zag dari aktivitas Anda.", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                            }
                            Switch(checked = prefs.memoryEnabled, onCheckedChange = { onUpdatePrefs(prefs.copy(memoryEnabled = it)) })
                        }
                    }
                }
            }

            SettingsSection.DATA -> {
                NawakSurfaceCard(shape = RoundedCornerShape(22.dp), modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text("Kontrol Data Lokal", style = MaterialTheme.typography.titleSmall)
                        Text("Semua obrolan, tugas, pustaka, dan project Studio tersimpan aman secara lokal di perangkat Anda.", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                        Button(
                            onClick = onExportJson,
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Icon(Icons.Outlined.Share, null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(8.dp))
                            Text("Ekspor Data Demo (JSON)")
                        }
                        OutlinedButton(
                            onClick = { confirmClear = true },
                            shape = RoundedCornerShape(14.dp),
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = cs.error),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Icon(Icons.Outlined.DeleteForever, null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(8.dp))
                            Text("Hapus Semua Data Demo")
                        }
                    }
                }
            }

            SettingsSection.NOTIFICATIONS -> {
                NawakSurfaceCard(shape = RoundedCornerShape(22.dp), modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Aktifkan Notifikasi", style = MaterialTheme.typography.titleSmall)
                                Text("Tampilkan notifikasi sistem untuk pembaruan tugas & APK.", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                            }
                            Switch(checked = prefs.notificationsEnabled, onCheckedChange = { onUpdatePrefs(prefs.copy(notificationsEnabled = it)) })
                        }
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Periksa Update Otomatis", style = MaterialTheme.typography.titleSmall)
                                Text("Kirim notifikasi ke HP & aplikasi saat rilis APK terbaru tersedia.", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                            }
                            Switch(checked = prefs.autoCheckUpdates, onCheckedChange = { onUpdatePrefs(prefs.copy(autoCheckUpdates = it)) })
                        }
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Peringatan Tugas & Persetujuan", style = MaterialTheme.typography.titleSmall)
                                Text("Beritahu saat agen menunggu konfirmasi pengguna.", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                            }
                            Switch(checked = prefs.taskAlertsEnabled, onCheckedChange = { onUpdatePrefs(prefs.copy(taskAlertsEnabled = it)) })
                        }
                        Button(
                            onClick = {
                                if (NawakPermissionHelper.hasNotificationPermission(ctx)) {
                                    NawakNotificationHelper.postTaskNotification(
                                        ctx,
                                        prefs,
                                        "NawakAi · Tes Notifikasi",
                                        "Saluran notifikasi Android 17 siap digunakan.",
                                        1001
                                    )
                                    onShowToast("Notifikasi percobaan dikirim.")
                                } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                                    notifLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                                }
                            },
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Kirim Tes Notifikasi")
                        }
                    }
                }
            }

            SettingsSection.ABOUT -> {
                NawakSurfaceCard(shape = RoundedCornerShape(22.dp), modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
                            NawakAppIcon(styleId = prefs.appIconStyle, size = 48.dp)
                            Column {
                                Text("NawakAi", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                                Text("Version $curVer · Target Android 17 (SDK 37)", style = MaterialTheme.typography.bodySmall, color = cs.primary)
                            }
                        }
                        Text(
                            "Storage: Local Only (No Cloud Sync)\nTheme Engine: Android 17 Material You & Material 3 Expressive\nLicense: MIT License",
                            style = MaterialTheme.typography.bodySmall,
                            color = cs.onSurfaceVariant
                        )
                        Text(updateStatusLabel, style = MaterialTheme.typography.labelMedium, color = cs.onSurfaceVariant)
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(
                                onClick = {
                                    if (updateInfo?.isNewer == true) onOpenUpdaterSheet() else onCheckUpdates()
                                },
                                enabled = !isCheckingUpdate,
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier.weight(1f)
                            ) {
                                Icon(Icons.Outlined.SystemUpdate, null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(6.dp))
                                Text(if (updateInfo?.isNewer == true) "Pasang v${updateInfo.latestVersion}" else "Periksa Update")
                            }
                            OutlinedButton(
                                onClick = onOpenAboutHelp,
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier.weight(1f)
                            ) {
                                Icon(Icons.AutoMirrored.Outlined.HelpOutline, null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(6.dp))
                                Text("Bantuan")
                            }
                        }
                    }
                }
            }
        }
    }

    if (customHexDialogOpen) {
        AlertDialog(
            onDismissRequest = { customHexDialogOpen = false },
            title = { Text("Warna Seed Kustom (Material You)") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(
                        "Masukkan kode hex #RRGGBB untuk menyesuaikan seluruh token Material You Android 17.",
                        style = MaterialTheme.typography.bodySmall,
                        color = cs.onSurfaceVariant
                    )
                    OutlinedTextField(
                        value = hexDraft,
                        onValueChange = { hexDraft = it },
                        label = { Text("Hex Warna (#RRGGBB)") },
                        singleLine = true,
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        val clean = hexDraft.trim()
                        if (Regex("^#[0-9A-Fa-f]{6}$").matches(clean)) {
                            onUpdatePrefs(prefs.copy(dynamicColor = true, dynamicSeedHex = clean.uppercase()))
                            customHexDialogOpen = false
                            onShowToast("Seed Material You diperbarui ke ${clean.uppercase()}.")
                        } else {
                            onShowToast("Gunakan format #RRGGBB, misal #2563EB.")
                        }
                    }
                ) { Text("Terapkan") }
            },
            dismissButton = {
                TextButton(onClick = { customHexDialogOpen = false }) { Text("Batal") }
            }
        )
    }

    if (confirmClear) {
        AlertDialog(
            onDismissRequest = { confirmClear = false },
            title = { Text("Reset Semua Data Demo?") },
            text = { Text("Tindakan ini akan mengembalikan obrolan, project Studio, tugas, pustaka, dan cache kebiasaan ke kondisi awal.") },
            confirmButton = {
                Button(
                    onClick = {
                        confirmClear = false
                        onClearAllDemoData()
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = cs.error, contentColor = cs.onError)
                ) { Text("Reset Semua") }
            },
            dismissButton = {
                TextButton(onClick = { confirmClear = false }) { Text("Batal") }
            }
        )
    }
}

@Composable
fun ProfileScreen(
    prefs: NawakUserPrefs,
    onUpdatePrefs: (NawakUserPrefs) -> Unit,
    onNavigateRoute: (NawakRoute, SettingsSection?) -> Unit,
    onReplayOnboarding: () -> Unit,
    onShowToast: (String) -> Unit
) {
    val cs = MaterialTheme.colorScheme
    val curVer = NawakUpdater.currentVersion()
    var nick by remember(prefs.nickname) { mutableStateOf(prefs.nickname) }
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(cs.background)
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        NawakSurfaceCard(shape = RoundedCornerShape(22.dp), modifier = Modifier.fillMaxWidth()) {
            Row(
                modifier = Modifier.padding(18.dp),
                horizontalArrangement = Arrangement.spacedBy(14.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Surface(
                    shape = CircleShape,
                    color = cs.primary,
                    contentColor = cs.onPrimary,
                    modifier = Modifier.size(54.dp)
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Text(prefs.effectiveName.first().uppercase(), style = MaterialTheme.typography.headlineSmall)
                    }
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(prefs.effectiveName, style = MaterialTheme.typography.titleLarge)
                    Text("${prefs.palette.label} · ${prefs.themeMode.label} · v$curVer", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                }
                NawakAppIcon(styleId = prefs.appIconStyle, size = 38.dp)
            }
        }
        NawakSurfaceCard(shape = RoundedCornerShape(20.dp), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Edit Sapaan", style = MaterialTheme.typography.titleSmall)
                OutlinedTextField(
                    value = nick,
                    onValueChange = { nick = it },
                    label = { Text("Nama Panggilan") },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                Button(
                    onClick = {
                        onUpdatePrefs(prefs.copy(nickname = nick.trim()))
                        onShowToast("Profil diperbarui.")
                    },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                ) { Text("Simpan Nama") }
            }
        }
        val quickLinks = listOf(
            Triple("Edit Tema, Palet & Ikon", Icons.Outlined.ColorLens) { onNavigateRoute(NawakRoute.SETTINGS_DETAIL, SettingsSection.PERSONALIZATION) },
            Triple("Pustaka & Dokumen Lokal", Icons.Outlined.FolderOpen) { onNavigateRoute(NawakRoute.LIBRARY, null) },
            Triple("Bantuan & Kirim Masukan", Icons.AutoMirrored.Outlined.HelpOutline) { onNavigateRoute(NawakRoute.ABOUT, null) },
            Triple("Ulangi Pengaturan Awal (Onboarding)", Icons.Outlined.Refresh) { onReplayOnboarding() }
        )
        NawakSurfaceCard(shape = RoundedCornerShape(20.dp), modifier = Modifier.fillMaxWidth()) {
            quickLinks.forEachIndexed { idx, (label, icon, act) ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable(onClick = act)
                        .padding(16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(icon, null, tint = cs.primary, modifier = Modifier.size(20.dp))
                        Text(label, style = MaterialTheme.typography.titleSmall)
                    }
                    Icon(Icons.Outlined.ChevronRight, null, tint = cs.onSurfaceVariant)
                }
                if (idx < quickLinks.lastIndex) HorizontalDivider(color = cs.outlineVariant.copy(alpha = 0.5f))
            }
        }
    }
}

@Composable
fun AboutHelpScreen(
    prefs: NawakUserPrefs,
    onSubmitFeedback: (String) -> Unit,
    onShowToast: (String) -> Unit
) {
    val cs = MaterialTheme.colorScheme
    val curVer = NawakUpdater.currentVersion()
    var feedback by remember { mutableStateOf("") }
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(cs.background)
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        NawakSurfaceCard(shape = RoundedCornerShape(20.dp), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Panduan NawakAi v$curVer", style = MaterialTheme.typography.titleMedium)
                Text(
                    text = "Panduan singkat penggunaan NawakAi v$curVer (Android 17 Material You):\n• NawakVoice: ketuk Orb suara untuk SpeechRecognizer & AudioRecord live.\n• NawakNgobrol: lampirkan foto/foto kamera/berkas lewat tombol '+', pantau proses berpikir live, & dengarkan jawaban via TextToSpeech.\n• NawakStudio: bangun project multi-file, edit kode, pratinjau, & ekspor JSON.",
                    style = MaterialTheme.typography.bodySmall,
                    color = cs.onSurfaceVariant
                )
            }
        }
        NawakSurfaceCard(shape = RoundedCornerShape(20.dp), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Kirim Masukan Lokal", style = MaterialTheme.typography.titleSmall)
                OutlinedTextField(
                    value = feedback,
                    onValueChange = { feedback = it },
                    label = { Text("Tulis saran atau temuan bug...") },
                    minLines = 3,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                Button(
                    onClick = {
                        if (feedback.isNotBlank()) {
                            onSubmitFeedback(feedback.trim())
                            feedback = ""
                            onShowToast("Masukan tersimpan lokal.")
                        }
                    },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                ) { Text("Simpan Masukan") }
                if (prefs.feedbackDrafts.isNotEmpty()) {
                    Text("Tersimpan (${prefs.feedbackDrafts.size}):", style = MaterialTheme.typography.labelMedium, color = cs.primary)
                    prefs.feedbackDrafts.takeLast(3).forEach { note ->
                        Text("• $note", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                    }
                }
            }
        }
    }
}
