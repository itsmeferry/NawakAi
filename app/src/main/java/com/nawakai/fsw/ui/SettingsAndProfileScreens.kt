@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)

package com.nawakai.fsw.ui

import android.Manifest
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.material.icons.outlined.ChevronRight
import androidx.compose.material.icons.outlined.ColorLens
import androidx.compose.material.icons.outlined.DeleteForever
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Language
import androidx.compose.material.icons.outlined.Mic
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.nawakai.fsw.data.AppIconCatalog
import com.nawakai.fsw.data.AppIconGroup
import com.nawakai.fsw.data.NawakRoute
import com.nawakai.fsw.data.NawakUserPrefs
import com.nawakai.fsw.data.SettingsSection
import com.nawakai.fsw.peripherals.NawakNotificationHelper
import com.nawakai.fsw.peripherals.NawakPermissionHelper
import com.nawakai.fsw.peripherals.NawakSpeechController
import com.nawakai.fsw.ui.components.NawakAppIcon
import com.nawakai.fsw.ui.components.NawakSurfaceCard
import com.nawakai.fsw.ui.theme.LocalNawakColors
import com.nawakai.fsw.ui.theme.MATERIAL_YOU_WALLPAPER_SEEDS
import com.nawakai.fsw.ui.theme.NawakPalette
import com.nawakai.fsw.ui.theme.NawakSurfaceStyle
import com.nawakai.fsw.ui.theme.NawakThemeMode
import com.nawakai.fsw.ui.theme.parseHexColor
import kotlin.math.roundToInt

@Composable
fun SettingsMainScreen(
    prefs: NawakUserPrefs,
    onOpenSection: (SettingsSection) -> Unit,
    onReplayOnboarding: () -> Unit,
    onShowToast: (String) -> Unit
) {
    val cs = MaterialTheme.colorScheme
    val categories = listOf(
        Triple(SettingsSection.PERSONALIZATION, "Tema, palet Material You, gaya kaca/solid & 34 ikon", Icons.Outlined.ColorLens),
        Triple(SettingsSection.ACCOUNT, "Nama sapaan (${prefs.effectiveName}) & fokus workspace", Icons.Outlined.Person),
        Triple(SettingsSection.LANGUAGE, "Otomatis perangkat, Bahasa Indonesia, atau English", Icons.Outlined.Language),
        Triple(SettingsSection.VOICE, "Suara ${prefs.preferredVoice} & tempo ${String.format(java.util.Locale.US, "%.2fx", prefs.speechRate)}", Icons.AutoMirrored.Outlined.VolumeUp),
        Triple(SettingsSection.PRIVACY, "Izin mikrofon, notifikasi & riwayat lokal", Icons.Outlined.Security),
        Triple(SettingsSection.DATA, "Ekspor JSON & bersihkan seluruh cache demo", Icons.Outlined.Storage),
        Triple(SettingsSection.NOTIFICATIONS, "Peringatan persetujuan tugas & simulasi tes", Icons.Outlined.Notifications),
        Triple(SettingsSection.ABOUT, "v0.6.0-beta · Android 17 (SDK 37) · Release Info", Icons.Outlined.Info)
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

        // Version & Updater Card
        NawakSurfaceCard(shape = RoundedCornerShape(20.dp), modifier = Modifier.fillMaxWidth()) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                        NawakAppIcon(styleId = prefs.appIconStyle, size = 38.dp)
                        Column {
                            Text("NawakAi · Versi 0.6.0-beta", style = MaterialTheme.typography.titleSmall)
                            Text("Android 17 Material You (SDK 37.2)", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                        }
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(
                        onClick = { onShowToast("Aplikasi sudah versi terbaru (v0.6.0-beta).") },
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Icon(Icons.Outlined.SystemUpdate, null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Periksa update")
                    }
                    OutlinedButton(
                        onClick = onReplayOnboarding,
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Icon(Icons.Outlined.Refresh, null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Onboarding")
                    }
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
    var hexDraft by remember(prefs.dynamicSeedHex) { mutableStateOf(prefs.dynamicSeedHex) }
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
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        when (section) {
            SettingsSection.PERSONALIZATION -> {
                // Appearance (3 visual device cards)
                NawakSurfaceCard(shape = RoundedCornerShape(20.dp), modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text("Appearance", style = MaterialTheme.typography.titleSmall)
                        Text("Pilih tampilan terang, gelap, atau ikuti tema sistem perangkat.", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            listOf(
                                Triple(NawakThemeMode.SYSTEM, "System", listOf(Color(0xFFE5EDF8), Color(0xFF101828))),
                                Triple(NawakThemeMode.LIGHT, "Light", listOf(Color(0xFFFAFDFE), Color(0xFFD8E5FF))),
                                Triple(NawakThemeMode.DARK, "Dark", listOf(Color(0xFF0B101B), Color(0xFF1B2436)))
                            ).forEach { (mode, label, previewCols) ->
                                val selected = prefs.themeMode == mode
                                Surface(
                                    onClick = { onUpdatePrefs(prefs.copy(themeMode = mode)) },
                                    shape = RoundedCornerShape(16.dp),
                                    color = if (selected) cs.primaryContainer else cs.surfaceContainerHighest.copy(alpha = 0.5f),
                                    border = BorderStroke(1.5.dp, if (selected) cs.primary else cs.outlineVariant),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Column(
                                        modifier = Modifier.padding(10.dp),
                                        horizontalAlignment = Alignment.CenterHorizontally,
                                        verticalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        Box(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .height(42.dp)
                                                .clip(RoundedCornerShape(10.dp))
                                                .background(Brush.horizontalGradient(previewCols))
                                                .border(1.dp, cs.outlineVariant, RoundedCornerShape(10.dp))
                                        )
                                        Text(label, style = MaterialTheme.typography.labelMedium)
                                    }
                                }
                            }
                        }
                    }
                }

                // 6 Palettes + Material You Seed + Hex Input
                NawakSurfaceCard(shape = RoundedCornerShape(20.dp), modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text("Color Palette & Material You", style = MaterialTheme.typography.titleSmall)
                        Text(prefs.palette.subtitle, style = MaterialTheme.typography.bodySmall, color = cs.primary)

                        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            NawakPalette.entries.chunked(3).forEach { rowPals ->
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                    rowPals.forEach { pal ->
                                        val selected = prefs.palette == pal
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
                                                .padding(vertical = 8.dp),
                                            horizontalAlignment = Alignment.CenterHorizontally,
                                            verticalArrangement = Arrangement.spacedBy(6.dp)
                                        ) {
                                            Box(
                                                modifier = Modifier
                                                    .size(46.dp)
                                                    .clip(CircleShape)
                                                    .background(Brush.linearGradient(pal.swatchColors))
                                                    .border(
                                                        width = if (selected) 3.dp else 1.dp,
                                                        color = if (selected) cs.primary else cs.outlineVariant,
                                                        shape = CircleShape
                                                    ),
                                                contentAlignment = Alignment.Center
                                            ) {
                                                if (selected) {
                                                    Icon(Icons.Outlined.Check, null, tint = Color.White, modifier = Modifier.size(20.dp))
                                                }
                                            }
                                            Text(pal.label, style = MaterialTheme.typography.labelMedium, textAlign = TextAlign.Center)
                                        }
                                    }
                                }
                            }
                        }

                        if (prefs.palette == NawakPalette.MATERIAL_YOU) {
                            HorizontalDivider(color = cs.outlineVariant.copy(alpha = 0.5f))
                            Text("Wallpaper Seed Material You", style = MaterialTheme.typography.labelMedium)
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .horizontalScroll(rememberScrollState()),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                                    val sysSel = prefs.dynamicSeedHex.equals("SYSTEM", ignoreCase = true)
                                    Surface(
                                        onClick = {
                                            hexDraft = "SYSTEM"
                                            onUpdatePrefs(prefs.copy(dynamicSeedHex = "SYSTEM"))
                                        },
                                        shape = CircleShape,
                                        color = if (sysSel) cs.primaryContainer else cs.surfaceContainerHighest,
                                        border = BorderStroke(1.dp, if (sysSel) cs.primary else cs.outlineVariant)
                                    ) {
                                        Text("Wallpaper Android", style = MaterialTheme.typography.labelSmall, modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp))
                                    }
                                }
                                MATERIAL_YOU_WALLPAPER_SEEDS.forEach { (label, hex) ->
                                    val sel = prefs.dynamicSeedHex.equals(hex, ignoreCase = true)
                                    Surface(
                                        onClick = {
                                            hexDraft = hex
                                            onUpdatePrefs(prefs.copy(dynamicSeedHex = hex))
                                        },
                                        shape = CircleShape,
                                        color = if (sel) cs.primaryContainer else cs.surfaceContainerHighest,
                                        border = BorderStroke(1.dp, if (sel) cs.primary else cs.outlineVariant)
                                    ) {
                                        Row(
                                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp),
                                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Box(
                                                modifier = Modifier
                                                    .size(12.dp)
                                                    .clip(CircleShape)
                                                    .background(parseHexColor(hex))
                                            )
                                            Text(label, style = MaterialTheme.typography.labelSmall)
                                        }
                                    }
                                }
                            }
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                OutlinedTextField(
                                    value = hexDraft,
                                    onValueChange = { hexDraft = it },
                                    label = { Text("Custom Hex") },
                                    singleLine = true,
                                    shape = RoundedCornerShape(14.dp),
                                    modifier = Modifier.weight(1f)
                                )
                                Button(
                                    onClick = {
                                        val clean = hexDraft.trim()
                                        if (Regex("^#[0-9A-Fa-f]{6}$").matches(clean)) {
                                            onUpdatePrefs(prefs.copy(dynamicSeedHex = clean.uppercase()))
                                            onShowToast("Seed Material You diperbarui.")
                                        } else {
                                            onShowToast("Gunakan format #RRGGBB, misal #2563EB.")
                                        }
                                    },
                                    shape = RoundedCornerShape(14.dp)
                                ) {
                                    Text("Terapkan")
                                }
                            }
                        }
                    }
                }

                // Live Component Preview
                NawakSurfaceCard(shape = RoundedCornerShape(20.dp), modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("Live Component Preview", style = MaterialTheme.typography.titleSmall)
                        Surface(
                            shape = RoundedCornerShape(16.dp),
                            color = cs.background,
                            border = BorderStroke(1.dp, cs.outlineVariant),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                                    Surface(
                                        shape = RoundedCornerShape(16.dp, 16.dp, 4.dp, 16.dp),
                                        color = ext.chatUserBubble
                                    ) {
                                        Text(
                                            text = "Halo Nawak, buat tema Material You!",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = ext.onChatUserBubble,
                                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
                                        )
                                    }
                                }
                                Text("Siap! Token warna & kontras otomatis menyesuaikan palet pilihanmu.", style = MaterialTheme.typography.bodySmall)
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Surface(shape = CircleShape, color = cs.primaryContainer) {
                                        Text("Ngobrol", style = MaterialTheme.typography.labelSmall, color = cs.onPrimaryContainer, modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp))
                                    }
                                    Surface(shape = CircleShape, color = ext.bentoStudioBg) {
                                        Text("Studio", style = MaterialTheme.typography.labelSmall, color = ext.bentoStudioFg, modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp))
                                    }
                                }
                            }
                        }
                    }
                }

                // Surface Finish + Reduced Motion
                NawakSurfaceCard(shape = RoundedCornerShape(20.dp), modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text("Surface Finish & Motion", style = MaterialTheme.typography.titleSmall)
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            NawakSurfaceStyle.entries.forEach { style ->
                                val selected = prefs.surfaceStyle == style
                                Surface(
                                    onClick = { onUpdatePrefs(prefs.copy(surfaceStyle = style)) },
                                    shape = RoundedCornerShape(14.dp),
                                    color = if (selected) cs.primaryContainer else cs.surfaceContainerHighest.copy(alpha = 0.5f),
                                    border = BorderStroke(1.5.dp, if (selected) cs.primary else cs.outlineVariant),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Text(
                                        text = style.label,
                                        style = MaterialTheme.typography.labelLarge,
                                        textAlign = TextAlign.Center,
                                        modifier = Modifier.padding(vertical = 12.dp)
                                    )
                                }
                            }
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Kurangi Animasi (Reduced Motion)", style = MaterialTheme.typography.titleSmall)
                                Text("Meminimalkan getaran visual pada Voice Orb dan transisi.", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                            }
                            Switch(
                                checked = prefs.reducedMotion,
                                onCheckedChange = { onUpdatePrefs(prefs.copy(reducedMotion = it)) }
                            )
                        }
                    }
                }

                // 34 App Icons grouped by collection
                NawakSurfaceCard(shape = RoundedCornerShape(20.dp), modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                        Text("App Icon Variant (34 Gaya)", style = MaterialTheme.typography.titleSmall)
                        AppIconGroup.entries.forEach { group ->
                            val icons = AppIconCatalog.all.filter { it.group == group }
                            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text(group.label, style = MaterialTheme.typography.labelMedium, color = cs.primary)
                                icons.chunked(3).forEach { rowIcons ->
                                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        rowIcons.forEach { icon ->
                                            val selected = prefs.appIconStyle == icon.id
                                            Surface(
                                                onClick = { onUpdatePrefs(prefs.copy(appIconStyle = icon.id)) },
                                                shape = RoundedCornerShape(14.dp),
                                                color = if (selected) cs.primaryContainer else cs.surfaceContainerHighest.copy(alpha = 0.4f),
                                                border = BorderStroke(1.5.dp, if (selected) cs.primary else cs.outlineVariant),
                                                modifier = Modifier.weight(1f)
                                            ) {
                                                Column(
                                                    modifier = Modifier.padding(vertical = 10.dp, horizontal = 6.dp),
                                                    horizontalAlignment = Alignment.CenterHorizontally,
                                                    verticalArrangement = Arrangement.spacedBy(6.dp)
                                                ) {
                                                    NawakAppIcon(styleId = icon.id, size = 44.dp)
                                                    Text(
                                                        text = icon.name,
                                                        style = MaterialTheme.typography.labelSmall,
                                                        maxLines = 1,
                                                        overflow = TextOverflow.Ellipsis,
                                                        textAlign = TextAlign.Center
                                                    )
                                                }
                                            }
                                        }
                                        repeat(3 - rowIcons.size) { Spacer(Modifier.weight(1f)) }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            SettingsSection.ACCOUNT -> {
                var nick by remember(prefs.nickname) { mutableStateOf(prefs.nickname) }
                NawakSurfaceCard(shape = RoundedCornerShape(20.dp), modifier = Modifier.fillMaxWidth()) {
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
                NawakSurfaceCard(shape = RoundedCornerShape(20.dp), modifier = Modifier.fillMaxWidth()) {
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
                NawakSurfaceCard(shape = RoundedCornerShape(20.dp), modifier = Modifier.fillMaxWidth()) {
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
                                Text("Menyimpan obrolan dan project di memori internal aplikasi.", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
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
                NawakSurfaceCard(shape = RoundedCornerShape(20.dp), modifier = Modifier.fillMaxWidth()) {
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
                NawakSurfaceCard(shape = RoundedCornerShape(20.dp), modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Aktifkan Notifikasi", style = MaterialTheme.typography.titleSmall)
                                Text("Tampilkan notifikasi sistem untuk pembaruan tugas.", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                            }
                            Switch(checked = prefs.notificationsEnabled, onCheckedChange = { onUpdatePrefs(prefs.copy(notificationsEnabled = it)) })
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
                NawakSurfaceCard(shape = RoundedCornerShape(20.dp), modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
                            NawakAppIcon(styleId = prefs.appIconStyle, size = 48.dp)
                            Column {
                                Text("NawakAi", style = MaterialTheme.typography.titleMedium)
                                Text("Version 0.6.0-beta · Target Android 17 (SDK 37)", style = MaterialTheme.typography.bodySmall, color = cs.primary)
                            }
                        }
                        Text("Storage: Local Only (No Cloud Sync)\nTheme Engine: Android 17 Material You & Material 3 Expressive\nLicense: MIT License", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                        OutlinedButton(onClick = onOpenAboutHelp, shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth()) {
                            Icon(Icons.AutoMirrored.Outlined.HelpOutline, null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(8.dp))
                            Text("Buka Bantuan & Masukan")
                        }
                    }
                }
            }
        }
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
                    Text("${prefs.palette.label} · ${prefs.themeMode.label} · v0.6.0-beta", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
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
                Text("Panduan NawakAi v0.6.0-beta", style = MaterialTheme.typography.titleMedium)
                Text(
                    text = "Panduan singkat penggunaan NawakAi v0.6.0-beta (Android 17 Material You):\n• NawakVoice: ketuk Orb suara untuk SpeechRecognizer & AudioRecord live.\n• NawakNgobrol: lampirkan foto/berkas asli, dengarkan jawaban via TextToSpeech.\n• NawakStudio: bangun project multi-file, edit kode, pratinjau, & ekspor JSON.",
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
