package com.nawakai.fsw.ui

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.GraphicEq
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Palette
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material3.Button
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.nawakai.fsw.R
import com.nawakai.fsw.data.NawakUserPrefs
import com.nawakai.fsw.ui.theme.LocalNawakColors
import com.nawakai.fsw.ui.theme.NawakPalette
import com.nawakai.fsw.ui.theme.NawakThemeMode

private data class OnboardingPage(
    val eyebrow: String,
    val title: String,
    val description: String
)

@Composable
fun OnboardingScreen(
    initialPrefs: NawakUserPrefs,
    onUpdatePrefs: (NawakUserPrefs) -> Unit,
    onFinish: (NawakUserPrefs) -> Unit
) {
    val pages = remember {
        listOf(
            OnboardingPage(
                eyebrow = "SELAMAT DATANG DI NAWAKAI",
                title = "Satu AI. Banyak kemungkinan.",
                description = "Ngobrol untuk pekerjaan harian, bangun project di Studio, atau arahkan semuanya lewat NawakVoice."
            ),
            OnboardingPage(
                eyebrow = "PERSONA & TEMA ANDROID 17",
                title = "Pilih warna & gaya favoritmu.",
                description = "Pilih salah satu dari 6 palet warna termasuk Material You dinamis Android 17."
            ),
            OnboardingPage(
                eyebrow = "PRIVASI TERJAGA",
                title = "Kamu tetap memegang kendali.",
                description = "Memory bersifat opsional. Izin mikrofon dan notifikasi hanya diminta saat fitur terkait dibuka."
            ),
            OnboardingPage(
                eyebrow = "SATU WORKSPACE",
                title = "Tiga cara untuk bekerja.",
                description = "NawakNgobrol untuk tugas cepat, NawakStudio untuk project terstruktur, dan NawakVoice untuk interaksi suara."
            )
        )
    }

    var page by remember { mutableIntStateOf(0) }
    var draftPrefs by remember(initialPrefs) { mutableStateOf(initialPrefs) }
    val extended = LocalNawakColors.current

    BackHandler(enabled = page > 0) {
        page--
    }

    fun commitPrefs(next: NawakUserPrefs) {
        draftPrefs = next
        onUpdatePrefs(next)
    }

    Column(
        Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .systemBarsPadding()
            .imePadding()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 22.dp, vertical = 18.dp)
    ) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Image(
                painter = painterResource(id = R.drawable.ic_nawak_launcher),
                contentDescription = "NawakAi",
                modifier = Modifier
                    .size(44.dp)
                    .clip(RoundedCornerShape(14.dp)),
                contentScale = ContentScale.Crop
            )
            Spacer(Modifier.width(12.dp))
            Column {
                Text("NawakAi", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onBackground)
                Text("Android 17 Personal Workspace", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Spacer(Modifier.weight(1f))
            TextButton(onClick = { onFinish(draftPrefs) }) {
                Text("Lewati")
            }
        }

        Spacer(Modifier.height(26.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(7.dp)) {
            pages.forEachIndexed { index, _ ->
                Box(
                    Modifier
                        .weight(1f)
                        .height(5.dp)
                        .background(
                            if (index <= page) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceVariant,
                            RoundedCornerShape(4.dp)
                        )
                )
            }
        }

        Spacer(Modifier.height(24.dp))
        Box(
            Modifier
                .fillMaxWidth()
                .height(164.dp)
                .background(
                    Brush.linearGradient(
                        listOf(
                            MaterialTheme.colorScheme.primaryContainer,
                            MaterialTheme.colorScheme.tertiaryContainer,
                            MaterialTheme.colorScheme.secondaryContainer
                        )
                    ),
                    RoundedCornerShape(28.dp)
                ),
            contentAlignment = Alignment.Center
        ) {
            AnimatedContent(
                targetState = page,
                transitionSpec = { fadeIn(tween(220)) togetherWith fadeOut(tween(180)) },
                label = "onboarding-hero"
            ) { currentPage ->
                when (currentPage) {
                    0 -> Image(
                        painter = painterResource(id = R.drawable.ic_nawak_launcher),
                        contentDescription = null,
                        modifier = Modifier
                            .size(88.dp)
                            .clip(RoundedCornerShape(24.dp)),
                        contentScale = ContentScale.Crop
                    )
                    1 -> Icon(Icons.Default.Palette, null, modifier = Modifier.size(76.dp), tint = MaterialTheme.colorScheme.onPrimaryContainer)
                    2 -> Icon(Icons.Default.Lock, null, modifier = Modifier.size(74.dp), tint = MaterialTheme.colorScheme.onTertiaryContainer)
                    else -> Row(horizontalArrangement = Arrangement.spacedBy(18.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.AutoAwesome, null, modifier = Modifier.size(44.dp), tint = MaterialTheme.colorScheme.onPrimaryContainer)
                        Icon(Icons.Default.GraphicEq, null, modifier = Modifier.size(56.dp), tint = MaterialTheme.colorScheme.onSecondaryContainer)
                        Icon(Icons.Default.Tune, null, modifier = Modifier.size(44.dp), tint = MaterialTheme.colorScheme.onTertiaryContainer)
                    }
                }
            }
        }

        Spacer(Modifier.height(24.dp))
        Text(pages[page].eyebrow, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(8.dp))
        Text(pages[page].title, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.onBackground)
        Spacer(Modifier.height(8.dp))
        Text(pages[page].description, style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)

        when (page) {
            1 -> {
                Spacer(Modifier.height(18.dp))
                OutlinedTextField(
                    value = draftPrefs.nickname,
                    onValueChange = { commitPrefs(draftPrefs.copy(nickname = it)) },
                    modifier = Modifier.fillMaxWidth(),
                    label = { Text("Nama panggilan (opsional)") },
                    singleLine = true,
                    shape = RoundedCornerShape(16.dp)
                )

                Spacer(Modifier.height(16.dp))
                Text("Mode Tampilan", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.SemiBold)
                Spacer(Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    NawakThemeMode.entries.forEach { mode ->
                        val selected = draftPrefs.themeMode == mode
                        Surface(
                            modifier = Modifier
                                .weight(1f)
                                .clip(RoundedCornerShape(14.dp))
                                .clickable { commitPrefs(draftPrefs.copy(themeMode = mode)) },
                            color = if (selected) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainerLow,
                            shape = RoundedCornerShape(14.dp),
                            border = BorderStroke(
                                width = if (selected) 1.5.dp else 1.dp,
                                color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant
                            )
                        ) {
                            Box(Modifier.padding(vertical = 11.dp), contentAlignment = Alignment.Center) {
                                Text(
                                    mode.label,
                                    style = MaterialTheme.typography.labelLarge,
                                    fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                                    color = if (selected) MaterialTheme.colorScheme.onPrimaryContainer else MaterialTheme.colorScheme.onSurface
                                )
                            }
                        }
                    }
                }

                Spacer(Modifier.height(16.dp))
                Text("Palet Warna Resmi", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.SemiBold)
                Spacer(Modifier.height(8.dp))
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    NawakPalette.entries.forEach { palette ->
                        val selected = if (draftPrefs.dynamicColor) palette == NawakPalette.MATERIAL_YOU else draftPrefs.palette == palette
                        Surface(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(16.dp))
                                .clickable { commitPrefs(draftPrefs.copy(palette = palette, dynamicColor = palette == NawakPalette.MATERIAL_YOU)) },
                            color = if (selected) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceContainerLow,
                            shape = RoundedCornerShape(16.dp),
                            border = BorderStroke(
                                if (selected) 1.5.dp else 1.dp,
                                if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant
                            )
                        ) {
                            Row(
                                Modifier.padding(horizontal = 14.dp, vertical = 11.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(horizontalArrangement = Arrangement.spacedBy((-6).dp)) {
                                    palette.swatchColors.take(4).forEach { hex ->
                                        Box(
                                            Modifier
                                                .size(20.dp)
                                                .clip(CircleShape)
                                                .background(hex)
                                        )
                                    }
                                }
                                Spacer(Modifier.width(12.dp))
                                Column(Modifier.weight(1f)) {
                                    Text(
                                        palette.label,
                                        style = MaterialTheme.typography.bodyMedium,
                                        fontWeight = FontWeight.SemiBold,
                                        color = if (selected) MaterialTheme.colorScheme.onPrimaryContainer else MaterialTheme.colorScheme.onSurface
                                    )
                                    Text(
                                        palette.subtitle,
                                        style = MaterialTheme.typography.labelSmall,
                                        color = if (selected) MaterialTheme.colorScheme.onPrimaryContainer.copy(alpha = 0.8f) else MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                                if (selected) {
                                    Icon(Icons.Default.Check, null, tint = MaterialTheme.colorScheme.primary)
                                }
                            }
                        }
                    }
                }

                Spacer(Modifier.height(14.dp))
                Text("Bahasa aplikasi", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.SemiBold)
                Spacer(Modifier.height(4.dp))
                listOf("id" to "Bahasa Indonesia", "en" to "English").forEach { (code, label) ->
                    Row(
                        Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .clickable { commitPrefs(draftPrefs.copy(language = code)) },
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        RadioButton(selected = draftPrefs.language == code, onClick = { commitPrefs(draftPrefs.copy(language = code)) })
                        Text(label, style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }

            2 -> {
                Spacer(Modifier.height(18.dp))
                Surface(
                    color = MaterialTheme.colorScheme.surfaceContainerLow,
                    shape = RoundedCornerShape(20.dp),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
                ) {
                    Column(Modifier.padding(16.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Column(Modifier.weight(1f)) {
                                Text("Memory personal", fontWeight = FontWeight.SemiBold)
                                Text(
                                    "Izinkan Nawak mengingat preferensi lokal di perangkat ini.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            Switch(
                                checked = draftPrefs.memoryEnabled,
                                onCheckedChange = { commitPrefs(draftPrefs.copy(memoryEnabled = it)) }
                            )
                        }
                        HorizontalDivider(Modifier.padding(vertical = 12.dp), color = MaterialTheme.colorScheme.outlineVariant)
                        Text(
                            "Mikrofon dan notifikasi tidak diminta sekarang. NawakAi hanya meminta izin saat fitur terkait digunakan.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }

            3 -> {
                Spacer(Modifier.height(18.dp))
                listOf(
                    Triple("NawakVoice", "Bicara dan arahkan pekerjaan dengan interaksi suara.", extended.bentoVoiceBg to extended.bentoVoiceFg),
                    Triple("NawakNgobrol", "Tanya, tulis, rangkum, dan susun ide harian.", extended.bentoNgobrolBg to extended.bentoNgobrolFg),
                    Triple("NawakStudio", "Bangun aplikasi Android, website, dan game terstruktur.", extended.bentoStudioBg to extended.bentoStudioFg)
                ).forEach { (title, desc, colors) ->
                    Surface(
                        Modifier
                            .fillMaxWidth()
                            .padding(bottom = 10.dp),
                        color = colors.first,
                        shape = RoundedCornerShape(18.dp)
                    ) {
                        Column(Modifier.padding(16.dp)) {
                            Text(title, fontWeight = FontWeight.Bold, color = colors.second)
                            Spacer(Modifier.height(3.dp))
                            Text(desc, style = MaterialTheme.typography.bodySmall, color = colors.second.copy(alpha = 0.85f))
                        }
                    }
                }
            }
        }

        Spacer(Modifier.height(24.dp))
        Button(
            onClick = { if (page == pages.lastIndex) onFinish(draftPrefs) else page++ },
            modifier = Modifier
                .fillMaxWidth()
                .height(54.dp),
            shape = RoundedCornerShape(18.dp)
        ) {
            Text(if (page == pages.lastIndex) "Mulai menggunakan NawakAi" else "Lanjutkan", fontWeight = FontWeight.SemiBold)
        }
        if (page > 0) {
            Spacer(Modifier.height(6.dp))
            TextButton(onClick = { page-- }, modifier = Modifier.align(Alignment.CenterHorizontally)) {
                Text("Kembali")
            }
        }
        Spacer(Modifier.height(14.dp))
    }
}
