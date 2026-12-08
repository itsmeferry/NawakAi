package com.nawakai.fsw.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.ChevronRight
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.KeyboardArrowDown
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Share
import androidx.compose.material.icons.outlined.Smartphone
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.nawakai.fsw.NawakApkCheckResult
import com.nawakai.fsw.NawakApkCheckStatus
import com.nawakai.fsw.components.NawakMascotAvatar
import com.nawakai.fsw.components.NawakSwitchRow
import com.nawakai.fsw.components.NawakTopCircleButton
import com.nawakai.fsw.state.LanguageCode
import com.nawakai.fsw.state.NawakDestination
import com.nawakai.fsw.state.NawakExpression
import com.nawakai.fsw.state.NawakStrings
import com.nawakai.fsw.state.PersonalityMode
import com.nawakai.fsw.state.VisualAnswerMode
import com.nawakai.fsw.state.VoiceOrbThemePreset
import com.nawakai.fsw.theme.LocalNawakColors
import com.nawakai.fsw.theme.NawakLauncherPalette
import com.nawakai.fsw.theme.NawakSurfaceStyle
import com.nawakai.fsw.theme.NawakThemeMode

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SettingsScreen(
    nickname: String,
    onNicknameChange: (String) -> Unit,
    language: LanguageCode,
    onLanguageChange: (LanguageCode) -> Unit,
    palette: NawakLauncherPalette,
    onPaletteChange: (NawakLauncherPalette) -> Unit,
    expression: NawakExpression,
    onExpressionChange: (NawakExpression) -> Unit,
    voiceOrbTheme: VoiceOrbThemePreset,
    onVoiceOrbThemeChange: (VoiceOrbThemePreset) -> Unit,
    themeMode: NawakThemeMode,
    onThemeModeChange: (NawakThemeMode) -> Unit,
    surfaceStyle: NawakSurfaceStyle,
    onSurfaceStyleChange: (NawakSurfaceStyle) -> Unit,
    personality: PersonalityMode,
    onPersonalityChange: (PersonalityMode) -> Unit,
    hapticFeedback: Boolean,
    onToggleHapticFeedback: (Boolean) -> Unit,
    visualAnswerMode: VisualAnswerMode,
    onVisualAnswerModeChange: (VisualAnswerMode) -> Unit,
    homeSuggestions: Boolean,
    onToggleHomeSuggestions: (Boolean) -> Unit,
    appBubbles: Boolean,
    onToggleAppBubbles: (Boolean) -> Unit,
    liveUpdates: Boolean,
    onToggleLiveUpdates: (Boolean) -> Unit,
    handoffApi: Boolean,
    onToggleHandoffApi: (Boolean) -> Unit,
    lanAccessEnabled: Boolean,
    onToggleLanAccessEnabled: (Boolean) -> Unit,
    lanServerUrl: String,
    onLanServerUrlChange: (String) -> Unit,
    autoInstallApk: Boolean,
    onToggleAutoInstallApk: (Boolean) -> Unit,
    installedVersion: String,
    checkingApkUpdate: Boolean,
    apkCheckResult: NawakApkCheckResult,
    onCheckApkUpdate: () -> Unit,
    onOpenApkModal: () -> Unit,
    onOpenDestination: (NawakDestination) -> Unit,
    onOpenDockCustomizer: () -> Unit,
    onShowOnboarding: () -> Unit,
    onHandoffShare: () -> Unit,
    onBack: () -> Unit,
    strings: NawakStrings
) {
    val ext = LocalNawakColors.current
    var accentDropdownOpen by remember { mutableStateOf(false) }
    var nicknameDialogOpen by rememberSaveable { mutableStateOf(false) }
    var nicknameDraft by rememberSaveable(nickname) { mutableStateOf(nickname) }

    Column(
        verticalArrangement = Arrangement.spacedBy(16.dp),
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 12.dp)
    ) {
        // Header (Mockup 08 Clean Minimalis)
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
            Text(
                text = strings.settingsTitle,
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold
            )
            NawakMascotAvatar(
                size = 32.dp,
                palette = palette,
                expression = expression,
                framed = true,
                frameSize = 40.dp,
                frameCorner = 14.dp
            )
        }

        // Section 1: Tampilan Card with 3 Mini Previews (System | Light | Dark) + Accent Dropdown (13 Palettes)
        Text(
            text = "Tampilan",
            style = MaterialTheme.typography.labelLarge,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Surface(
            shape = RoundedCornerShape(26.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, ext.cardBorder),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(14.dp), modifier = Modifier.padding(16.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    NawakThemeMode.entries.forEach { mode ->
                        val selected = themeMode == mode
                        val previewBg = when (mode) {
                            NawakThemeMode.LIGHT -> palette.bgLight
                            NawakThemeMode.DARK -> palette.bgDark
                            NawakThemeMode.SYSTEM -> palette.surfaceContainerDark
                        }
                        val previewAccent = when (mode) {
                            NawakThemeMode.LIGHT -> palette.primaryLight
                            NawakThemeMode.DARK -> palette.primaryDark
                            NawakThemeMode.SYSTEM -> palette.swatch
                        }
                        Surface(
                            onClick = { onThemeModeChange(mode) },
                            shape = RoundedCornerShape(20.dp),
                            color = MaterialTheme.colorScheme.surfaceContainerLow,
                            border = BorderStroke(
                                width = if (selected) 2.dp else 1.dp,
                                color = if (selected) MaterialTheme.colorScheme.primary else ext.cardBorder
                            ),
                            modifier = Modifier.weight(1f)
                        ) {
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                                modifier = Modifier.padding(10.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(54.dp)
                                        .clip(RoundedCornerShape(14.dp))
                                        .background(previewBg)
                                        .padding(8.dp)
                                ) {
                                    Column(verticalArrangement = Arrangement.spacedBy(5.dp)) {
                                        Box(
                                            modifier = Modifier
                                                .fillMaxWidth(0.7f)
                                                .height(7.dp)
                                                .clip(CircleShape)
                                                .background(previewAccent)
                                        )
                                        Box(
                                            modifier = Modifier
                                                .fillMaxWidth(0.48f)
                                                .height(6.dp)
                                                .clip(CircleShape)
                                                .background(Color.Gray.copy(alpha = 0.45f))
                                        )
                                    }
                                    if (selected) {
                                        Box(
                                            contentAlignment = Alignment.Center,
                                            modifier = Modifier
                                                .align(Alignment.BottomEnd)
                                                .size(18.dp)
                                                .clip(CircleShape)
                                                .background(MaterialTheme.colorScheme.primary)
                                        ) {
                                            Icon(
                                                Icons.Outlined.Check,
                                                contentDescription = null,
                                                tint = MaterialTheme.colorScheme.onPrimary,
                                                modifier = Modifier.size(12.dp)
                                            )
                                        }
                                    }
                                }
                                Text(
                                    text = mode.label,
                                    style = MaterialTheme.typography.labelMedium,
                                    fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium
                                )
                            }
                        }
                    }
                }

                HorizontalDivider(color = ext.cardBorder.copy(alpha = 0.7f))

                // Warna aksen row opening floating dropdown of 13 Official Palettes + Dinamis
                Box {
                    Surface(
                        onClick = { accentDropdownOpen = true },
                        shape = RoundedCornerShape(18.dp),
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        border = BorderStroke(1.dp, ext.cardBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp)
                        ) {
                            Column {
                                Text("Warna aksen", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Bold)
                                Text(
                                    text = "${palette.numberLabel} · ${palette.label} & Launcher Icon",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Box(
                                    modifier = Modifier
                                        .size(20.dp)
                                        .clip(CircleShape)
                                        .background(palette.swatch)
                                        .border(1.dp, ext.cardBorder, CircleShape)
                                )
                                Surface(shape = CircleShape, color = MaterialTheme.colorScheme.surface) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                                    ) {
                                        Text(palette.shortLabel, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
                                        Icon(Icons.Outlined.KeyboardArrowDown, contentDescription = null, modifier = Modifier.size(16.dp))
                                    }
                                }
                            }
                        }
                    }

                    DropdownMenu(
                        expanded = accentDropdownOpen,
                        onDismissRequest = { accentDropdownOpen = false }
                    ) {
                        NawakLauncherPalette.entries.forEach { pal ->
                            val selected = pal == palette
                            DropdownMenuItem(
                                leadingIcon = {
                                    Box(
                                        modifier = Modifier
                                            .size(18.dp)
                                            .clip(CircleShape)
                                            .background(pal.swatch)
                                            .border(1.dp, ext.cardBorder, CircleShape)
                                    )
                                },
                                text = {
                                    Text(
                                        text = "${pal.numberLabel} ${pal.label}",
                                        fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal
                                    )
                                },
                                trailingIcon = {
                                    if (selected) {
                                        Icon(Icons.Outlined.Check, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                                    }
                                },
                                onClick = {
                                    onPaletteChange(pal)
                                    accentDropdownOpen = false
                                }
                            )
                        }
                    }
                }
            }
        }

        // Section 2: Clean Minimalist Pills (Mockup 08)
        Text(
            text = "Preferensi Umum",
            style = MaterialTheme.typography.labelLarge,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Surface(
            shape = RoundedCornerShape(26.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, ext.cardBorder),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.padding(16.dp)) {
                // Nickname Row
                Surface(
                    onClick = {
                        nicknameDraft = nickname
                        nicknameDialogOpen = true
                    },
                    shape = RoundedCornerShape(18.dp),
                    color = MaterialTheme.colorScheme.surfaceContainerLow,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp)
                    ) {
                        Column {
                            Text("Nama panggilan", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold)
                            Text(nickname, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary)
                        }
                        Icon(Icons.Outlined.ChevronRight, contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }

                // Language selector pills
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text("Bahasa aplikasi", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        LanguageCode.entries.forEach { lang ->
                            val sel = lang == language
                            Surface(
                                onClick = { onLanguageChange(lang) },
                                shape = CircleShape,
                                color = if (sel) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceContainer,
                                contentColor = if (sel) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface,
                                modifier = Modifier.weight(1f)
                            ) {
                                Box(contentAlignment = Alignment.Center, modifier = Modifier.padding(vertical = 8.dp)) {
                                    Text(lang.shortLabel, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }

                // Visual Answer Mode
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text("Jawaban visual", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        VisualAnswerMode.entries.forEach { vm ->
                            val sel = vm == visualAnswerMode
                            Surface(
                                onClick = { onVisualAnswerModeChange(vm) },
                                shape = CircleShape,
                                color = if (sel) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceContainer,
                                contentColor = if (sel) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface,
                                modifier = Modifier.weight(1f)
                            ) {
                                Box(contentAlignment = Alignment.Center, modifier = Modifier.padding(vertical = 8.dp, horizontal = 6.dp)) {
                                    Text(vm.label, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                }
                            }
                        }
                    }
                }

                HorizontalDivider(color = ext.cardBorder.copy(alpha = 0.7f))

                NawakSwitchRow(
                    title = "Umpan balik haptik",
                    subtitle = "Getaran halus Expressive saat sentuh dock & aksi AI",
                    checked = hapticFeedback,
                    onCheckedChange = onToggleHapticFeedback
                )

                NawakSwitchRow(
                    title = "Saran beranda dinamis",
                    subtitle = "Tampilkan saran prompt cepat di Home Hub",
                    checked = homeSuggestions,
                    onCheckedChange = onToggleHomeSuggestions
                )
            }
        }

        // Section 3: Mascot Expressions + VoiceOrb Theme + Surface & Personality
        Text(
            text = "Maskot, Ekspresi & Persona",
            style = MaterialTheme.typography.labelLarge,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Surface(
            shape = RoundedCornerShape(26.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, ext.cardBorder),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.padding(16.dp)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Ekspresi Maskot (12 Pilihan)", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold)
                    Surface(onClick = { onOpenDestination(NawakDestination.PROFILE) }, shape = CircleShape, color = MaterialTheme.colorScheme.surfaceContainer) {
                        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)) {
                            Text("Profil", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
                            Icon(Icons.Outlined.ChevronRight, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(18.dp))
                        }
                    }
                }

                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.horizontalScroll(rememberScrollState())
                ) {
                    NawakExpression.selectables.forEach { expr ->
                        val sel = expr == expression
                        Surface(
                            onClick = { onExpressionChange(expr) },
                            shape = RoundedCornerShape(18.dp),
                            color = if (sel) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainerLow,
                            border = BorderStroke(if (sel) 2.dp else 1.dp, if (sel) MaterialTheme.colorScheme.primary else ext.cardBorder)
                        ) {
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(4.dp),
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp)
                            ) {
                                NawakMascotAvatar(size = 38.dp, palette = palette, expression = expr, framed = true, frameSize = 46.dp, frameCorner = 14.dp)
                                Text(expr.label, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }

                Text("Tema VoiceOrb 3D", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    VoiceOrbThemePreset.entries.forEach { preset ->
                        val sel = preset == voiceOrbTheme
                        Surface(
                            onClick = { onVoiceOrbThemeChange(preset) },
                            shape = CircleShape,
                            color = if (sel) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceContainer,
                            contentColor = if (sel) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface
                        ) {
                            Text(
                                text = preset.label,
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)
                            )
                        }
                    }
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    NawakSurfaceStyle.entries.forEach { st ->
                        val sel = st == surfaceStyle
                        Surface(
                            onClick = { onSurfaceStyleChange(st) },
                            shape = CircleShape,
                            color = if (sel) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceContainer,
                            contentColor = if (sel) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface,
                            modifier = Modifier.weight(1f)
                        ) {
                            Box(contentAlignment = Alignment.Center, modifier = Modifier.padding(vertical = 8.dp)) {
                                Text("Permukaan: ${st.label}", style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }

                Text("Kepribadian Nawak", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold)
                PersonalityMode.entries.forEach { p ->
                    val sel = p == personality
                    Surface(
                        onClick = { onPersonalityChange(p) },
                        shape = RoundedCornerShape(18.dp),
                        color = if (sel) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainerLow,
                        border = BorderStroke(if (sel) 1.5.dp else 1.dp, if (sel) MaterialTheme.colorScheme.primary else ext.cardBorder),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(verticalArrangement = Arrangement.spacedBy(2.dp), modifier = Modifier.padding(12.dp)) {
                            Text(p.label, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                            Text(p.desc, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }
        }

        // Section 3.5: Android 17 Native (API 37)
        Text(
            text = "Android 17 Native (API 37)",
            style = MaterialTheme.typography.labelLarge,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Surface(
            shape = RoundedCornerShape(26.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, ext.cardBorder),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.padding(16.dp)) {
                NawakSwitchRow(
                    title = "App Bubbles",
                    subtitle = "Tampilkan percakapan NawakNgobrol dalam jendela gelembung melayang",
                    checked = appBubbles,
                    onCheckedChange = onToggleAppBubbles
                )
                NawakSwitchRow(
                    title = "Live Updates (ProgressStyle)",
                    subtitle = "Notifikasi progres langsung saat NawakStudio & Google Flow memproses",
                    checked = liveUpdates,
                    onCheckedChange = onToggleLiveUpdates
                )
                NawakSwitchRow(
                    title = "Handoff API (Continue On)",
                    subtitle = "Lanjutkan sesi seketika ke desktop atau perangkat terhubung",
                    checked = handoffApi,
                    onCheckedChange = onToggleHandoffApi
                )
                HorizontalDivider(color = ext.cardBorder.copy(alpha = 0.7f))
                NawakSwitchRow(
                    title = "Akses LAN Lokal",
                    subtitle = "Hubungkan ke host lokal jaringan yang sama (opsional)",
                    checked = lanAccessEnabled,
                    onCheckedChange = onToggleLanAccessEnabled
                )
                if (lanAccessEnabled) {
                    OutlinedTextField(
                        value = lanServerUrl,
                        onValueChange = onLanServerUrlChange,
                        singleLine = true,
                        shape = CircleShape,
                        placeholder = { Text("http://192.168.1.10:3000") },
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        }
        // Section 4: Dock Customizer, Onboarding, Handoff & APK Self-Updater
        Text(
            text = "Sistem & Pembaruan APK",
            style = MaterialTheme.typography.labelLarge,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Surface(
            shape = RoundedCornerShape(26.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, ext.cardBorder),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.padding(16.dp)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Surface(shape = CircleShape, color = MaterialTheme.colorScheme.primaryContainer, modifier = Modifier.size(40.dp)) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(Icons.Outlined.Smartphone, contentDescription = null, tint = MaterialTheme.colorScheme.onPrimaryContainer)
                            }
                        }
                        Column {
                            Text("NawakAi Android v$installedVersion", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                            Text(
                                text = apkCheckResult.message.ifBlank { "Rilis otomatis GitHub Releases" },
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    Button(
                        onClick = onCheckApkUpdate,
                        enabled = !checkingApkUpdate,
                        shape = CircleShape,
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(Icons.Outlined.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text(if (checkingApkUpdate) "Mengecek..." else "Cek Update APK", style = MaterialTheme.typography.labelMedium)
                    }
                    if (apkCheckResult.status == NawakApkCheckStatus.UPDATE_AVAILABLE) {
                        OutlinedButton(onClick = onOpenApkModal, shape = CircleShape) {
                            Icon(Icons.Outlined.Download, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Unduh", style = MaterialTheme.typography.labelMedium)
                        }
                    }
                }

                NawakSwitchRow(
                    title = "Auto-Install setelah unduh APK",
                    subtitle = "Otomatis buka installer sistem Android",
                    checked = autoInstallApk,
                    onCheckedChange = onToggleAutoInstallApk
                )

                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(onClick = onOpenDockCustomizer, shape = CircleShape) {
                        Icon(Icons.Outlined.Tune, contentDescription = null, modifier = Modifier.size(15.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Kustomisasi Dock Bawah", style = MaterialTheme.typography.labelSmall)
                    }
                    OutlinedButton(onClick = onShowOnboarding, shape = CircleShape) {
                        Icon(Icons.Outlined.AutoAwesome, contentDescription = null, modifier = Modifier.size(15.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Tampilkan Onboarding", style = MaterialTheme.typography.labelSmall)
                    }
                    OutlinedButton(onClick = { onOpenDestination(NawakDestination.PROFILE) }, shape = CircleShape) {
                        Icon(Icons.Outlined.Person, contentDescription = null, modifier = Modifier.size(15.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Profil & Akun", style = MaterialTheme.typography.labelSmall)
                    }
                    OutlinedButton(onClick = onHandoffShare, shape = CircleShape) {
                        Icon(Icons.Outlined.Share, contentDescription = null, modifier = Modifier.size(15.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Handoff Sesi", style = MaterialTheme.typography.labelSmall)
                    }
                }
            }
        }
        Spacer(Modifier.height(16.dp))
    }

    if (nicknameDialogOpen) {
        AlertDialog(
            onDismissRequest = { nicknameDialogOpen = false },
            title = { Text("Nama panggilan", fontWeight = FontWeight.Bold) },
            text = {
                OutlinedTextField(
                    value = nicknameDraft,
                    onValueChange = { nicknameDraft = it },
                    singleLine = true,
                    placeholder = { Text("Nama panggilan...") },
                    modifier = Modifier.fillMaxWidth()
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        if (nicknameDraft.isNotBlank()) onNicknameChange(nicknameDraft.trim())
                        nicknameDialogOpen = false
                    }
                ) {
                    Text("Simpan Panggilan")
                }
            },
            dismissButton = {
                TextButton(onClick = { nicknameDialogOpen = false }) { Text("Batal") }
            }
        )
    }
}
