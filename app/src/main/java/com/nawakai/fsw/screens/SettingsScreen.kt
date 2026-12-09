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
import androidx.compose.material.icons.outlined.Badge
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.ChevronRight
import androidx.compose.material.icons.outlined.ColorLens
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.FormatLineSpacing
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.KeyboardArrowDown
import androidx.compose.material.icons.outlined.Language
import androidx.compose.material.icons.outlined.Layers
import androidx.compose.material.icons.outlined.Mood
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.Psychology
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
import com.nawakai.fsw.components.NawakGroupedItem
import com.nawakai.fsw.components.NawakGroupedPosition
import com.nawakai.fsw.components.NawakMascotAvatar
import com.nawakai.fsw.components.NawakSettingsGroup
import com.nawakai.fsw.components.NawakSwitchRow
import com.nawakai.fsw.components.NawakTopCircleButton
import com.nawakai.fsw.state.DisplayDensity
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
    displayDensity: DisplayDensity = DisplayDensity.COMFORTABLE,
    onDisplayDensityChange: (DisplayDensity) -> Unit = {},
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
    val d = ext.density
    var accentDropdownOpen by remember { mutableStateOf(false) }
    var nicknameDialogOpen by rememberSaveable { mutableStateOf(false) }
    var nicknameDraft by rememberSaveable(nickname) { mutableStateOf(nickname) }

    Column(
        verticalArrangement = Arrangement.spacedBy(d.sectionSpacing),
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 12.dp)
    ) {
        // Expressive Clean Header
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
            modifier = Modifier.fillMaxWidth()
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                NawakTopCircleButton(
                    icon = Icons.AutoMirrored.Outlined.ArrowBack,
                    contentDescription = "Kembali",
                    onClick = onBack,
                    containerColor = MaterialTheme.colorScheme.surfaceContainerHigh
                )
                Column {
                    Text(
                        text = strings.settingsTitle,
                        style = MaterialTheme.typography.headlineSmall,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = "Tampilan, bahasa & pembaruan NawakAi",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
            NawakMascotAvatar(
                size = 38.dp,
                palette = palette,
                expression = expression,
                framed = true,
                frameSize = 44.dp,
                frameCorner = 15.dp
            )
        }

        // GROUP 1: TAMPILAN (LastChat M3 Expressive Grouped Cards)
        NawakSettingsGroup(title = "Tampilan") {
            // 1. Mode Tema (System / Terang / Gelap)
            NawakGroupedItem(
                title = "Mode tema",
                subtitle = "Ikuti sistem, terang, atau gelap",
                position = NawakGroupedPosition.FIRST,
                leading = {
                    Icon(Icons.Outlined.DarkMode, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                }
            ) {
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
                            shape = RoundedCornerShape(18.dp),
                            color = MaterialTheme.colorScheme.surfaceContainer,
                            border = BorderStroke(
                                width = if (selected) 2.dp else 1.dp,
                                color = if (selected) MaterialTheme.colorScheme.primary else ext.cardBorder
                            ),
                            modifier = Modifier.weight(1f)
                        ) {
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(6.dp),
                                modifier = Modifier.padding(8.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(48.dp)
                                        .clip(RoundedCornerShape(12.dp))
                                        .background(previewBg)
                                        .padding(7.dp)
                                ) {
                                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                        Box(
                                            modifier = Modifier
                                                .fillMaxWidth(0.72f)
                                                .height(7.dp)
                                                .clip(CircleShape)
                                                .background(previewAccent)
                                        )
                                        Box(
                                            modifier = Modifier
                                                .fillMaxWidth(0.48f)
                                                .height(5.dp)
                                                .clip(CircleShape)
                                                .background(Color.Gray.copy(alpha = 0.45f))
                                        )
                                    }
                                    if (selected) {
                                        Box(
                                            contentAlignment = Alignment.Center,
                                            modifier = Modifier
                                                .align(Alignment.BottomEnd)
                                                .size(16.dp)
                                                .clip(CircleShape)
                                                .background(MaterialTheme.colorScheme.primary)
                                        ) {
                                            Icon(
                                                Icons.Outlined.Check,
                                                contentDescription = null,
                                                tint = MaterialTheme.colorScheme.onPrimary,
                                                modifier = Modifier.size(11.dp)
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
            }

            // 2. 13 Palet Warna Resmi + Dinamis
            Box {
                NawakGroupedItem(
                    title = "13 Palet warna resmi",
                    subtitle = "${palette.numberLabel} · ${palette.label} & Ikon Launcher",
                    position = NawakGroupedPosition.MIDDLE,
                    leading = {
                        Icon(Icons.Outlined.ColorLens, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                    },
                    trailing = {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Box(
                                modifier = Modifier
                                    .size(20.dp)
                                    .clip(CircleShape)
                                    .background(palette.swatch)
                                    .border(1.dp, ext.cardBorder, CircleShape)
                            )
                            Surface(shape = CircleShape, color = MaterialTheme.colorScheme.surfaceContainerHigh) {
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
                    },
                    onClick = { accentDropdownOpen = true }
                ) {
                    // Quick horizontal swatch strip for 1-tap switching of 13 palettes + Dinamis
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.horizontalScroll(rememberScrollState())
                    ) {
                        NawakLauncherPalette.entries.forEach { pal ->
                            val selected = pal == palette
                            Surface(
                                onClick = { onPaletteChange(pal) },
                                shape = CircleShape,
                                color = if (selected) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainer,
                                border = BorderStroke(
                                    width = if (selected) 1.8.dp else 1.dp,
                                    color = if (selected) MaterialTheme.colorScheme.primary else ext.cardBorder
                                )
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .size(14.dp)
                                            .clip(CircleShape)
                                            .background(pal.swatch)
                                            .border(1.dp, ext.cardBorder, CircleShape)
                                    )
                                    Text(
                                        text = pal.shortLabel,
                                        style = MaterialTheme.typography.labelSmall,
                                        fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium
                                    )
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

            // 3. Mode Permukaan: Kaca vs Solid
            NawakGroupedItem(
                title = "Gaya permukaan",
                subtitle = "Pilih efek Kaca lembut atau Solid tegas",
                position = NawakGroupedPosition.MIDDLE,
                leading = {
                    Icon(Icons.Outlined.Layers, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                }
            ) {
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
                            Box(contentAlignment = Alignment.Center, modifier = Modifier.padding(vertical = 9.dp)) {
                                Text(st.label, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            }

            // 4. Kerapatan Tampilan: Comfortable vs Compact
            NawakGroupedItem(
                title = "Kerapatan tampilan",
                subtitle = "Mengatur jarak pesan, padding kartu, dan ukuran kotak ketik",
                position = NawakGroupedPosition.MIDDLE,
                leading = {
                    Icon(Icons.Outlined.FormatLineSpacing, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                }
            ) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    DisplayDensity.entries.forEach { densityOpt ->
                        val sel = densityOpt == displayDensity
                        Surface(
                            onClick = { onDisplayDensityChange(densityOpt) },
                            shape = CircleShape,
                            color = if (sel) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceContainer,
                            contentColor = if (sel) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface,
                            modifier = Modifier.weight(1f)
                        ) {
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                modifier = Modifier.padding(vertical = 8.dp, horizontal = 10.dp)
                            ) {
                                Text(densityOpt.label, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                                Text(
                                    text = if (densityOpt == DisplayDensity.COMFORTABLE) "Lega & ekspresif" else "Rapat & ringkas",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (sel) MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.85f) else MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                    }
                }
            }

            // 5. Maskot (12 Ekspresi) & Tema VoiceOrb
            NawakGroupedItem(
                title = "Ekspresi maskot & VoiceOrb",
                subtitle = "12 ekspresi NawakAi & 5 tema bola suara NawakLive",
                position = NawakGroupedPosition.MIDDLE,
                leading = {
                    Icon(Icons.Outlined.Mood, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                }
            ) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.horizontalScroll(rememberScrollState())
                ) {
                    NawakExpression.selectables.forEach { expr ->
                        val sel = expr == expression
                        Surface(
                            onClick = { onExpressionChange(expr) },
                            shape = RoundedCornerShape(16.dp),
                            color = if (sel) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainer,
                            border = BorderStroke(if (sel) 1.8.dp else 1.dp, if (sel) MaterialTheme.colorScheme.primary else ext.cardBorder)
                        ) {
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(4.dp),
                                modifier = Modifier.padding(horizontal = 9.dp, vertical = 7.dp)
                            ) {
                                NawakMascotAvatar(size = 34.dp, palette = palette, expression = expr, framed = true, frameSize = 42.dp, frameCorner = 12.dp)
                                Text(expr.label, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }

                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    VoiceOrbThemePreset.entries.forEach { preset ->
                        val sel = preset == voiceOrbTheme
                        Surface(
                            onClick = { onVoiceOrbThemeChange(preset) },
                            shape = CircleShape,
                            color = if (sel) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceContainer,
                            contentColor = if (sel) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(5.dp),
                                modifier = Modifier.padding(horizontal = 11.dp, vertical = 6.dp)
                            ) {
                                Icon(Icons.Outlined.GraphicEq, contentDescription = null, modifier = Modifier.size(13.dp))
                                Text(preset.label, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            }

            // 6. Preferensi Visual & Dock Bawah
            NawakGroupedItem(
                title = "Preferensi interaksi & dock",
                subtitle = "Jawaban visual, haptik, saran beranda & dock bawah",
                position = NawakGroupedPosition.LAST,
                leading = {
                    Icon(Icons.Outlined.Tune, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                }
            ) {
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
                HorizontalDivider(color = ext.cardBorder.copy(alpha = 0.65f))
                NawakSwitchRow(
                    title = "Umpan balik haptik",
                    subtitle = "Getaran halus Expressive saat sentuh navigasi & aksi AI",
                    checked = hapticFeedback,
                    onCheckedChange = onToggleHapticFeedback
                )
                NawakSwitchRow(
                    title = "Saran beranda dinamis",
                    subtitle = "Tampilkan saran prompt cepat di Home Hub",
                    checked = homeSuggestions,
                    onCheckedChange = onToggleHomeSuggestions
                )
                OutlinedButton(onClick = onOpenDockCustomizer, shape = CircleShape, modifier = Modifier.fillMaxWidth()) {
                    Icon(Icons.Outlined.Tune, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Kustomisasi Dock Bawah", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold)
                }
            }
        }

        // GROUP 2: BAHASA & AKSES
        NawakSettingsGroup(title = "Bahasa & Akses") {
            // 1. Nama panggilan & Profil
            NawakGroupedItem(
                title = "Nama panggilan",
                subtitle = nickname,
                position = NawakGroupedPosition.FIRST,
                leading = {
                    Icon(Icons.Outlined.Badge, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                },
                trailing = {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        Surface(
                            onClick = { onOpenDestination(NawakDestination.PROFILE) },
                            shape = CircleShape,
                            color = MaterialTheme.colorScheme.primaryContainer
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(4.dp),
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                            ) {
                                Icon(Icons.Outlined.Person, contentDescription = null, modifier = Modifier.size(14.dp), tint = MaterialTheme.colorScheme.onPrimaryContainer)
                                Text("Profil", style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onPrimaryContainer)
                            }
                        }
                        Icon(Icons.Outlined.ChevronRight, contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                },
                onClick = {
                    nicknameDraft = nickname
                    nicknameDialogOpen = true
                }
            )

            // 2. Bahasa Aplikasi: ID | EN | JV
            NawakGroupedItem(
                title = "Bahasa antarmuka",
                subtitle = "Indonesia (ID), English (EN), atau Basa Jawa (JV)",
                position = NawakGroupedPosition.MIDDLE,
                leading = {
                    Icon(Icons.Outlined.Language, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                }
            ) {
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
                            Box(contentAlignment = Alignment.Center, modifier = Modifier.padding(vertical = 9.dp)) {
                                Text(lang.shortLabel, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            }

            // 3. Kepribadian Nawak
            NawakGroupedItem(
                title = "Gaya & kepribadian Nawak",
                subtitle = personality.label,
                position = NawakGroupedPosition.MIDDLE,
                leading = {
                    Icon(Icons.Outlined.Psychology, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                }
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    PersonalityMode.entries.forEach { p ->
                        val sel = p == personality
                        Surface(
                            onClick = { onPersonalityChange(p) },
                            shape = RoundedCornerShape(16.dp),
                            color = if (sel) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainer,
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

            // 4. Handoff & Akses LAN Lokal
            NawakGroupedItem(
                title = "Handoff & akses jaringan lokal",
                subtitle = "App Bubbles, Live Updates, Handoff lintas perangkat & LAN",
                position = NawakGroupedPosition.LAST,
                leading = {
                    Icon(Icons.Outlined.Share, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                }
            ) {
                NawakSwitchRow(
                    title = "App Bubbles",
                    subtitle = "Tampilkan percakapan NawakNgobrol dalam jendela gelembung melayang",
                    checked = appBubbles,
                    onCheckedChange = onToggleAppBubbles
                )
                NawakSwitchRow(
                    title = "Live Updates",
                    subtitle = "Notifikasi progres langsung saat NawakStudio & Flow memproses",
                    checked = liveUpdates,
                    onCheckedChange = onToggleLiveUpdates
                )
                NawakSwitchRow(
                    title = "Handoff API (Continue On)",
                    subtitle = "Lanjutkan sesi seketika ke desktop atau perangkat terhubung",
                    checked = handoffApi,
                    onCheckedChange = onToggleHandoffApi
                )
                HorizontalDivider(color = ext.cardBorder.copy(alpha = 0.65f))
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
                OutlinedButton(onClick = onHandoffShare, shape = CircleShape, modifier = Modifier.fillMaxWidth()) {
                    Icon(Icons.Outlined.Share, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Bagikan Handoff Sesi Sekarang", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold)
                }
            }
        }

        // GROUP 3: TENTANG & UPDATE APK
        NawakSettingsGroup(title = "Tentang & Update APK") {
            NawakGroupedItem(
                title = "NawakAi Android v$installedVersion",
                subtitle = apkCheckResult.message.ifBlank { "Pembaruan APK otomatis via GitHub Releases" },
                position = NawakGroupedPosition.FIRST,
                leading = {
                    Surface(shape = CircleShape, color = MaterialTheme.colorScheme.primaryContainer, modifier = Modifier.size(38.dp)) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(Icons.Outlined.Smartphone, contentDescription = null, tint = MaterialTheme.colorScheme.onPrimaryContainer, modifier = Modifier.size(20.dp))
                        }
                    }
                }
            ) {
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
            }

            NawakGroupedItem(
                title = "Panduan & pengenalan NawakAi",
                subtitle = "Putar ulang tampilan pengenalan awal fitur utama",
                position = NawakGroupedPosition.LAST,
                leading = {
                    Icon(Icons.Outlined.AutoAwesome, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                },
                trailing = {
                    Icon(Icons.Outlined.ChevronRight, contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                },
                onClick = onShowOnboarding
            )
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
