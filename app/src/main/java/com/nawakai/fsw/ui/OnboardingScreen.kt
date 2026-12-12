@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)

package com.nawakai.fsw.ui

import android.Manifest
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedContent
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.ArrowForward
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.Devices
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.Layers
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.outlined.Message
import androidx.compose.material.icons.outlined.Mic
import androidx.compose.material.icons.outlined.Shield
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.nawakai.fsw.BuildConfig
import com.nawakai.fsw.data.AppIconCatalog
import com.nawakai.fsw.data.NawakUserPrefs
import com.nawakai.fsw.peripherals.NawakPermissionHelper
import com.nawakai.fsw.ui.components.NawakAppIcon
import com.nawakai.fsw.ui.components.NawakSurfaceCard
import com.nawakai.fsw.ui.theme.MATERIAL_YOU_WALLPAPER_SEEDS
import com.nawakai.fsw.ui.theme.NawakPalette
import com.nawakai.fsw.ui.theme.NawakThemeMode

@Composable
fun OnboardingScreen(
    initialPrefs: NawakUserPrefs,
    onUpdatePrefs: (NawakUserPrefs) -> Unit,
    onFinish: (NawakUserPrefs) -> Unit
) {
    val cs = MaterialTheme.colorScheme
    val ctx = LocalContext.current
    var prefs by remember(initialPrefs) { mutableStateOf(initialPrefs) }
    val step = prefs.onboardingStep.coerceIn(0, 5)
    val totalSteps = 6
    var nicknameError by remember { mutableStateOf("") }
    var showHowItWorks by remember { mutableStateOf(false) }
    var micGranted by remember { mutableStateOf(NawakPermissionHelper.hasMicPermission(ctx)) }

    val micLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        micGranted = granted
    }

    fun applyPrefs(next: NawakUserPrefs) {
        prefs = next
        onUpdatePrefs(next)
    }

    fun goNext() {
        if (step == 2 && prefs.nickname.trim().length > 28) {
            nicknameError = "Nama panggilan maksimal 28 karakter."
            return
        }
        nicknameError = ""
        if (step < totalSteps - 1) {
            applyPrefs(prefs.copy(onboardingStep = step + 1))
        } else {
            onFinish(prefs.copy(onboardingCompleted = true, onboardingStep = 0))
        }
    }

    fun goBack() {
        nicknameError = ""
        if (step > 0) {
            applyPrefs(prefs.copy(onboardingStep = step - 1))
        }
    }

    BackHandler(enabled = step > 0) {
        goBack()
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(cs.background)
            .statusBarsPadding()
            .navigationBarsPadding()
            .padding(horizontal = 20.dp)
    ) {
        // Progress Header matching OnboardingFlow.tsx
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(top = 14.dp, bottom = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            if (step > 0) {
                IconButton(onClick = ::goBack) {
                    Icon(Icons.AutoMirrored.Outlined.ArrowBack, contentDescription = "Kembali")
                }
            } else {
                NawakAppIcon(styleId = prefs.appIconStyle, size = 36.dp)
            }
            Text(
                text = "Langkah ${step + 1} dari $totalSteps",
                style = MaterialTheme.typography.labelMedium,
                color = cs.onSurfaceVariant
            )
            LinearProgressIndicator(
                progress = { (step + 1) / totalSteps.toFloat() },
                modifier = Modifier
                    .weight(1f)
                    .height(6.dp)
                    .clip(CircleShape),
                color = cs.primary,
                trackColor = cs.surfaceContainerHighest
            )
            if (step in 1..4) {
                TextButton(onClick = ::goNext) {
                    Text("Lewati")
                }
            }
        }

        AnimatedContent(
            targetState = step,
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth(),
            label = "onboarding_step"
        ) { current ->
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(18.dp)
            ) {
                when (current) {
                    0 -> {
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(14.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            NawakAppIcon(styleId = prefs.appIconStyle, size = 64.dp)
                            Column {
                                Text(
                                    text = "NawakAi · Android 17 Edition",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = cs.onSurfaceVariant
                                )
                                Text(
                                    text = "Personal AI Work Operating System",
                                    style = MaterialTheme.typography.titleSmall,
                                    color = cs.primary
                                )
                            }
                        }

                        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text(
                                text = "Satu AI. Banyak hal bisa selesai.",
                                style = MaterialTheme.typography.displaySmall.copy(fontSize = 30.sp, lineHeight = 36.sp),
                                color = cs.onBackground
                            )
                            Text(
                                text = "Gabungkan obrolan harian di NawakNgobrol, pembangunan aplikasi di NawakStudio, dan kendali suara terpadu lewat NawakVoice dalam satu konteks tugas.",
                                style = MaterialTheme.typography.bodyLarge,
                                color = cs.onSurfaceVariant
                            )
                        }

                        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            listOf(
                                Triple("NawakNgobrol", "Menulis, meringkas file PDF, dan riset ringan.", Icons.Outlined.Message),
                                Triple("NawakStudio", "Workspace project Android, web, game, dan kode.", Icons.Outlined.Layers),
                                Triple("NawakVoice", "Orb suara interaktif yang meneruskan konteks tugas.", Icons.Outlined.Mic)
                            ).forEach { (title, desc, icon) ->
                                NawakSurfaceCard(modifier = Modifier.fillMaxWidth()) {
                                    Row(
                                        modifier = Modifier.padding(14.dp),
                                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Box(
                                            modifier = Modifier
                                                .size(40.dp)
                                                .clip(RoundedCornerShape(12.dp))
                                                .background(cs.primaryContainer),
                                            contentAlignment = Alignment.Center
                                        ) {
                                            Icon(icon, contentDescription = null, tint = cs.onPrimaryContainer)
                                        }
                                        Column {
                                            Text(title, style = MaterialTheme.typography.titleSmall)
                                            Text(desc, style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                                        }
                                    }
                                }
                            }
                        }

                        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(
                                onClick = ::goNext,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(52.dp),
                                shape = RoundedCornerShape(16.dp)
                            ) {
                                Text("Mulai Sekarang", style = MaterialTheme.typography.labelLarge)
                                Spacer(Modifier.width(8.dp))
                                Icon(Icons.AutoMirrored.Outlined.ArrowForward, null, modifier = Modifier.size(18.dp))
                            }
                            OutlinedButton(
                                onClick = { showHowItWorks = true },
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(48.dp),
                                shape = RoundedCornerShape(16.dp)
                            ) {
                                Text("Lihat cara kerja")
                            }
                        }
                    }

                    1 -> {
                        Text(
                            text = "Pilih Bahasa Utama",
                            style = MaterialTheme.typography.headlineMedium
                        )
                        Text(
                            text = "Anda bisa mengubahnya kapan saja melalui menu Settings.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = cs.onSurfaceVariant
                        )
                        val langOptions = listOf(
                            Triple("auto", "Otomatis (Ikuti Perangkat)", "Menyesuaikan bahasa sistem Android Anda secara otomatis."),
                            Triple("id", "Bahasa Indonesia", "Antarmuka utama, STT suara, dan prompt dalam Bahasa Indonesia."),
                            Triple("en", "English", "Primary navigation labels, speech, and preview prompts in English.")
                        )
                        langOptions.forEach { (code, title, sub) ->
                            val selected = prefs.language == code
                            NawakSurfaceCard(
                                onClick = { applyPrefs(prefs.copy(language = code)) },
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
                                        Text(
                                            text = title,
                                            style = MaterialTheme.typography.titleSmall,
                                            color = if (selected) cs.onPrimaryContainer else cs.onSurface
                                        )
                                        Text(
                                            text = sub,
                                            style = MaterialTheme.typography.bodySmall,
                                            color = if (selected) cs.onPrimaryContainer.copy(alpha = 0.8f) else cs.onSurfaceVariant
                                        )
                                    }
                                    if (selected) {
                                        Icon(Icons.Outlined.Check, null, tint = cs.primary)
                                    }
                                }
                            }
                        }
                    }

                    2 -> {
                        Text(
                            text = "Nama Panggilan & Tampilan",
                            style = MaterialTheme.typography.headlineMedium
                        )
                        Text(
                            text = "Sesuaikan sapaan dan palet warna Material 3 Expressive pilihanmu.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = cs.onSurfaceVariant
                        )
                        OutlinedTextField(
                            value = prefs.nickname,
                            onValueChange = {
                                nicknameError = ""
                                applyPrefs(prefs.copy(nickname = it))
                            },
                            label = { Text("Nama panggilan (opsional)") },
                            placeholder = { Text("Contoh: Ferry, Andi, Tim Kreatif") },
                            singleLine = true,
                            isError = nicknameError.isNotEmpty(),
                            supportingText = if (nicknameError.isNotEmpty()) {
                                { Text(nicknameError) }
                            } else null,
                            shape = RoundedCornerShape(16.dp),
                            modifier = Modifier.fillMaxWidth()
                        )

                        Text("Mode Tampilan", style = MaterialTheme.typography.titleSmall)
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            listOf(
                                Triple(NawakThemeMode.SYSTEM, "System", Icons.Outlined.Devices),
                                Triple(NawakThemeMode.LIGHT, "Light", Icons.Outlined.LightMode),
                                Triple(NawakThemeMode.DARK, "Dark", Icons.Outlined.DarkMode)
                            ).forEach { (mode, label, icon) ->
                                val selected = prefs.themeMode == mode
                                Surface(
                                    onClick = { applyPrefs(prefs.copy(themeMode = mode)) },
                                    shape = RoundedCornerShape(16.dp),
                                    color = if (selected) cs.primaryContainer else cs.surfaceContainerLow,
                                    border = BorderStroke(1.5.dp, if (selected) cs.primary else cs.outlineVariant),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Column(
                                        modifier = Modifier.padding(vertical = 12.dp),
                                        horizontalAlignment = Alignment.CenterHorizontally,
                                        verticalArrangement = Arrangement.spacedBy(6.dp)
                                    ) {
                                        Icon(icon, null, modifier = Modifier.size(18.dp))
                                        Text(label, style = MaterialTheme.typography.labelMedium)
                                    }
                                }
                            }
                        }

                        Text("Palet Warna Aplikasi", style = MaterialTheme.typography.titleSmall)
                        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            NawakPalette.entries.chunked(3).forEach { rowPalettes ->
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    rowPalettes.forEach { pal ->
                                        val selected = prefs.palette == pal
                                        NawakSurfaceCard(
                                            onClick = {
                                                applyPrefs(
                                                    prefs.copy(
                                                        palette = pal,
                                                        dynamicColor = pal == NawakPalette.MATERIAL_YOU
                                                    )
                                                )
                                            },
                                            containerColor = if (selected) cs.primaryContainer.copy(alpha = 0.7f) else cs.surfaceContainerLow,
                                            borderColor = if (selected) cs.primary else cs.outlineVariant,
                                            modifier = Modifier.weight(1f)
                                        ) {
                                            Column(
                                                modifier = Modifier
                                                    .fillMaxWidth()
                                                    .padding(vertical = 12.dp, horizontal = 6.dp),
                                                horizontalAlignment = Alignment.CenterHorizontally,
                                                verticalArrangement = Arrangement.spacedBy(8.dp)
                                            ) {
                                                Box(
                                                    modifier = Modifier
                                                        .size(44.dp)
                                                        .clip(CircleShape)
                                                        .background(Brush.linearGradient(pal.swatchColors))
                                                        .border(
                                                            width = if (selected) 2.5.dp else 1.dp,
                                                            color = if (selected) cs.primary else cs.outlineVariant,
                                                            shape = CircleShape
                                                        ),
                                                    contentAlignment = Alignment.Center
                                                ) {
                                                    if (selected) {
                                                        Icon(Icons.Outlined.Check, null, tint = Color.White, modifier = Modifier.size(20.dp))
                                                    }
                                                }
                                                Text(
                                                    text = pal.label,
                                                    style = MaterialTheme.typography.labelMedium,
                                                    textAlign = TextAlign.Center
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }

                        if (prefs.palette == NawakPalette.MATERIAL_YOU) {
                            Text("Seed Material You", style = MaterialTheme.typography.labelMedium, color = cs.onSurfaceVariant)
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                MATERIAL_YOU_WALLPAPER_SEEDS.forEach { (label, hex) ->
                                    val selected = prefs.dynamicSeedHex.equals(hex, ignoreCase = true)
                                    val dotColor = com.nawakai.fsw.ui.theme.parseHexColor(hex)
                                    Box(
                                        modifier = Modifier
                                            .size(38.dp)
                                            .clip(CircleShape)
                                            .background(dotColor)
                                            .border(
                                                width = if (selected) 2.5.dp else 1.dp,
                                                color = if (selected) cs.onBackground else cs.outlineVariant,
                                                shape = CircleShape
                                            )
                                            .clickable { applyPrefs(prefs.copy(dynamicSeedHex = hex)) },
                                        contentAlignment = Alignment.Center
                                    ) {
                                        if (selected) {
                                            Icon(Icons.Outlined.Check, label, tint = Color.White, modifier = Modifier.size(16.dp))
                                        }
                                    }
                                }
                            }
                        }
                    }

                    3 -> {
                        Text(
                            text = "Fokus Penggunaan Utama",
                            style = MaterialTheme.typography.headlineMedium
                        )
                        Text(
                            text = "Pilih area yang sering kamu pakai agar rekomendasi kartu cepat otomatis menyesuaikan.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = cs.onSurfaceVariant
                        )
                        val focusItems = listOf(
                            Triple("ngobrol", "Asisten Harian (NawakNgobrol)", "Tanya jawab cepat, menulis caption, meringkas PDF, dan menyusun dokumen."),
                            Triple("studio", "Bangun Aplikasi & Web (NawakStudio)", "Workspace project multi-file untuk Android, website, game, dan debugging."),
                            Triple("voice", "Produktivitas Suara (NawakVoice)", "Mulai tugas lewat suara lalu lanjutkan konteksnya di Ngobrol atau Studio.")
                        )
                        focusItems.forEach { (id, title, desc) ->
                            val selected = id in prefs.focusAreas
                            NawakSurfaceCard(
                                onClick = {
                                    val next = if (selected && prefs.focusAreas.size > 1) {
                                        prefs.focusAreas - id
                                    } else if (!selected) {
                                        prefs.focusAreas + id
                                    } else prefs.focusAreas
                                    applyPrefs(prefs.copy(focusAreas = next))
                                },
                                containerColor = if (selected) cs.primaryContainer else cs.surfaceContainerLow,
                                borderColor = if (selected) cs.primary else cs.outlineVariant,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier.padding(16.dp),
                                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .size(28.dp)
                                            .clip(CircleShape)
                                            .background(if (selected) cs.primary else cs.surfaceContainerHighest),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        if (selected) {
                                            Icon(Icons.Outlined.Check, null, tint = cs.onPrimary, modifier = Modifier.size(16.dp))
                                        }
                                    }
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(title, style = MaterialTheme.typography.titleSmall)
                                        Text(desc, style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                                    }
                                }
                            }
                        }
                    }

                    4 -> {
                        Text(
                            text = "Privasi & Izin Just-in-Time",
                            style = MaterialTheme.typography.headlineMedium
                        )
                        Text(
                            text = "NawakAi hanya meminta akses perangkat keras saat fitur tersebut benar-benar digunakan.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = cs.onSurfaceVariant
                        )
                        NawakSurfaceCard(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                                    Icon(Icons.Outlined.Mic, null, tint = cs.primary)
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("Mikrofon (NawakVoice & Dikte)", style = MaterialTheme.typography.titleSmall)
                                        Text("Aktif hanya saat tombol suara diketuk. Tidak merekam di latar belakang.", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                                    }
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                                    Icon(Icons.Outlined.FolderOpen, null, tint = cs.secondary)
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("Pemilih Berkas & Foto Lokal", style = MaterialTheme.typography.titleSmall)
                                        Text("Menggunakan pemilih sistem Android aman hanya untuk berkas yang Anda pilih.", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                                    }
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                                    Icon(Icons.Outlined.Shield, null, tint = cs.tertiary)
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("Penyimpanan Lokal Perangkat", style = MaterialTheme.typography.titleSmall)
                                        Text("Riwayat obrolan, project Studio, dan kebiasaan tersimpan lokal di ponsel Anda.", style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                                    }
                                }
                            }
                        }
                        if (!micGranted) {
                            OutlinedButton(
                                onClick = { micLauncher.launch(Manifest.permission.RECORD_AUDIO) },
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(14.dp)
                            ) {
                                Icon(Icons.Outlined.Mic, null, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.width(8.dp))
                                Text("Aktifkan Izin Mikrofon Sekarang (Opsional)")
                            }
                        }
                        NawakSurfaceCard(
                            onClick = { applyPrefs(prefs.copy(permissionExplainerAck = !prefs.permissionExplainerAck)) },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                modifier = Modifier.padding(12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Checkbox(
                                    checked = prefs.permissionExplainerAck,
                                    onCheckedChange = { applyPrefs(prefs.copy(permissionExplainerAck = it)) }
                                )
                                Text(
                                    text = "Saya mengerti bahwa NawakAi menyimpan data lokal dan menjaga konfirmasi sebelum aksi berdampak tinggi.",
                                    style = MaterialTheme.typography.bodySmall
                                )
                            }
                        }
                    }

                    5 -> {
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            NawakAppIcon(styleId = prefs.appIconStyle, size = 56.dp)
                            Column {
                                Text("Semua Siap, ${prefs.effectiveName}!", style = MaterialTheme.typography.headlineSmall)
                                Text("NawakAi v${BuildConfig.VERSION_NAME} siap dijalankan.", style = MaterialTheme.typography.bodySmall, color = cs.primary)
                            }
                        }
                        NawakSurfaceCard(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                listOf(
                                    "Sapaan" to prefs.effectiveName,
                                    "Bahasa" to when (prefs.language) { "en" -> "English"; "id" -> "Bahasa Indonesia"; else -> "Otomatis (${prefs.resolvedLanguage().uppercase()})" },
                                    "Tema & Palet" to "${prefs.themeMode.label} · ${prefs.palette.label}",
                                    "Gaya Permukaan" to prefs.surfaceStyle.label,
                                    "Ikon Aplikasi" to AppIconCatalog.resolve(prefs.appIconStyle).name
                                ).forEach { (k, v) ->
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween
                                    ) {
                                        Text(k, style = MaterialTheme.typography.bodySmall, color = cs.onSurfaceVariant)
                                        Text(v, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        if (step > 0) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 12.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Button(
                    onClick = ::goNext,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(52.dp),
                    shape = RoundedCornerShape(16.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = cs.primary,
                        contentColor = cs.onPrimary
                    )
                ) {
                    Icon(
                        imageVector = if (step == 5) Icons.Outlined.AutoAwesome else Icons.AutoMirrored.Outlined.ArrowForward,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(Modifier.width(8.dp))
                    Text(if (step == 5) "Masuk ke NawakAi" else "Lanjutkan")
                }
            }
        }
    }

    if (showHowItWorks) {
        ModalBottomSheet(
            onDismissRequest = { showHowItWorks = false },
            containerColor = cs.surfaceContainerLow
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(20.dp)
                    .padding(bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("Bagaimana NawakAi Bekerja", style = MaterialTheme.typography.titleLarge)
                Text(
                    text = "1. NawakVoice menangkap perintah suara nyata dengan SpeechRecognizer dan merutekan niat tugas secara otomatis.\n2. NawakNgobrol menangani penulisan cepat, lampiran berkas/foto perangkat, dan pembacaan audio TTS.\n3. NawakStudio menyediakan ruang project multi-file lengkap dengan editor kode, pratinjau UI, dan ekspor JSON.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = cs.onSurfaceVariant
                )
                Button(
                    onClick = { showHowItWorks = false },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Text("Mengerti")
                }
            }
        }
    }
}
