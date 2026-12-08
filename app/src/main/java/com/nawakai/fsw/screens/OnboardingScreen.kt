package com.nawakai.fsw.screens

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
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
import androidx.compose.material.icons.automirrored.outlined.ArrowForward
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.Psychology
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.nawakai.fsw.components.NawakMascotAvatar
import com.nawakai.fsw.state.AgentPersona
import com.nawakai.fsw.state.LanguageCode
import com.nawakai.fsw.state.NawakExpression
import com.nawakai.fsw.theme.LocalNawakColors
import com.nawakai.fsw.theme.NawakLauncherPalette
import com.nawakai.fsw.theme.NawakMotionScheme
import com.nawakai.fsw.theme.NawakThemeMode

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun OnboardingScreen(
    nickname: String,
    onChangeNickname: (String) -> Unit,
    language: LanguageCode,
    onChangeLanguage: (LanguageCode) -> Unit,
    themeMode: NawakThemeMode,
    onChangeThemeMode: (NawakThemeMode) -> Unit,
    palette: NawakLauncherPalette,
    onChangePalette: (NawakLauncherPalette) -> Unit,
    agentPersona: AgentPersona,
    onChangeAgentPersona: (AgentPersona) -> Unit,
    onGoogleConnect: () -> Unit,
    onFinish: () -> Unit
) {
    val ext = LocalNawakColors.current
    var step by rememberSaveable { mutableIntStateOf(0) } // 0..3 -> 1.1..1.4

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    listOf(
                        MaterialTheme.colorScheme.background,
                        MaterialTheme.colorScheme.surfaceContainerLow,
                        MaterialTheme.colorScheme.background
                    )
                )
            )
            .statusBarsPadding()
            .navigationBarsPadding()
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 20.dp, vertical = 14.dp)
        ) {
            // Top bar: step indicator 1.1 - 1.4 + Skip
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier.fillMaxWidth()
            ) {
                Surface(
                    shape = CircleShape,
                    color = MaterialTheme.colorScheme.primaryContainer,
                    contentColor = MaterialTheme.colorScheme.onPrimaryContainer
                ) {
                    Text(
                        text = "NawakAi · ${step + 1}/4",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    repeat(4) { idx ->
                        Box(
                            modifier = Modifier
                                .height(6.dp)
                                .width(if (idx == step) 26.dp else 10.dp)
                                .clip(CircleShape)
                                .background(
                                    if (idx <= step) MaterialTheme.colorScheme.primary
                                    else MaterialTheme.colorScheme.outlineVariant
                                )
                        )
                    }
                }
                TextButton(onClick = onFinish) {
                    Text("Lewati", style = MaterialTheme.typography.labelLarge)
                }
            }

            Spacer(Modifier.height(10.dp))

            // Main step content
            Box(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
            ) {
                AnimatedContent(
                    targetState = step,
                    transitionSpec = {
                        fadeIn(animationSpec = NawakMotionScheme.expressiveSpring()) togetherWith
                            fadeOut(animationSpec = NawakMotionScheme.snappySpring())
                    },
                    label = "onboardingStep"
                ) { s ->
                    when (s) {
                        // 1.1: Welcome & Mascot Hero
                        0 -> Column(
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.Center,
                            modifier = Modifier
                                .fillMaxSize()
                                .verticalScroll(rememberScrollState())
                        ) {
                            NawakMascotAvatar(
                                size = 140.dp,
                                palette = palette,
                                expression = NawakExpression.HOPEFUL,
                                framed = true,
                                frameSize = 158.dp,
                                frameCorner = 36.dp
                            )
                            Spacer(Modifier.height(22.dp))
                            Text(
                                text = "Hai, aku NawakAi",
                                style = MaterialTheme.typography.displaySmall,
                                fontWeight = FontWeight.Bold,
                                textAlign = TextAlign.Center
                            )
                            Spacer(Modifier.height(8.dp))
                            Text(
                                text = "Satu Nawak, Sejuta Akal.\nPersonal AI Companion untuk Android 17 dengan Material 3 Expressive.",
                                style = MaterialTheme.typography.bodyLarge,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                textAlign = TextAlign.Center
                            )
                            Spacer(Modifier.height(22.dp))
                            Surface(
                                shape = RoundedCornerShape(24.dp),
                                color = MaterialTheme.colorScheme.surfaceContainer,
                                border = BorderStroke(1.dp, ext.cardBorder),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Column(
                                    verticalArrangement = Arrangement.spacedBy(8.dp),
                                    modifier = Modifier.padding(16.dp)
                                ) {
                                    Text(
                                        text = "Panggil aku siapa?",
                                        style = MaterialTheme.typography.labelLarge,
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                    OutlinedTextField(
                                        value = nickname,
                                        onValueChange = onChangeNickname,
                                        singleLine = true,
                                        shape = RoundedCornerShape(18.dp),
                                        placeholder = { Text("Nama panggilanmu...") },
                                        modifier = Modifier.fillMaxWidth()
                                    )
                                }
                            }
                        }

                        // 1.2: 3 Core Capabilities (Obrolan, Studio 3x, VoiceOrb 3D)
                        1 -> Column(
                            verticalArrangement = Arrangement.spacedBy(12.dp),
                            modifier = Modifier
                                .fillMaxSize()
                                .verticalScroll(rememberScrollState())
                        ) {
                            Text(
                                text = "Satu Pendamping, Tiga Kekuatan Utama",
                                style = MaterialTheme.typography.headlineMedium,
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = "Semua layar terhubung dalam satu sistem tema Material 3 Expressive.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Spacer(Modifier.height(4.dp))
                            CapabilityCard(
                                icon = Icons.Outlined.Psychology,
                                title = "NawakNgobrol + Google Flow",
                                desc = "Obrolan harian real-time, pembuatan gambar, video Google Flow, dan dokumen PDF siap unduh."
                            )
                            CapabilityCard(
                                icon = Icons.Outlined.AutoAwesome,
                                title = "NawakStudio 3x Multi-Agent",
                                desc = "Mode DEFAULT, PLAN, & MAX (Planner + Researcher + Executor) dengan log dan Preview interaktif."
                            )
                            CapabilityCard(
                                icon = Icons.Outlined.GraphicEq,
                                title = "NawakLive VoiceOrb 3D",
                                desc = "Orb 3D Fibonacci audio-reactive reaktif mikrofon nyata dengan transkrip dan TTS otomatis."
                            )
                        }

                        // 1.3: Language + Theme Mode + 13 Palet Launcher Picker
                        2 -> Column(
                            verticalArrangement = Arrangement.spacedBy(14.dp),
                            modifier = Modifier
                                .fillMaxSize()
                                .verticalScroll(rememberScrollState())
                        ) {
                            Text(
                                text = "Bahasa & Warna Aksen Resmi",
                                style = MaterialTheme.typography.headlineMedium,
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = "Memilih palet otomatis menyelaraskan tema aplikasi & ikon launcher adaptif.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )

                            Surface(
                                shape = RoundedCornerShape(24.dp),
                                color = MaterialTheme.colorScheme.surfaceContainerLow,
                                border = BorderStroke(1.dp, ext.cardBorder),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Column(verticalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.padding(16.dp)) {
                                    Text("Bahasa Aplikasi", style = MaterialTheme.typography.labelLarge)
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                                        LanguageCode.entries.forEach { lang ->
                                            val sel = lang == language
                                            Surface(
                                                onClick = { onChangeLanguage(lang) },
                                                shape = CircleShape,
                                                color = if (sel) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surface,
                                                contentColor = if (sel) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface,
                                                border = BorderStroke(1.dp, ext.cardBorder),
                                                modifier = Modifier.weight(1f)
                                            ) {
                                                Box(contentAlignment = Alignment.Center, modifier = Modifier.padding(vertical = 10.dp)) {
                                                    Text(lang.shortLabel, fontWeight = FontWeight.Bold)
                                                }
                                            }
                                        }
                                    }

                                    Text("Mode Tampilan", style = MaterialTheme.typography.labelLarge)
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                                        NawakThemeMode.entries.forEach { mode ->
                                            val sel = mode == themeMode
                                            Surface(
                                                onClick = { onChangeThemeMode(mode) },
                                                shape = CircleShape,
                                                color = if (sel) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surface,
                                                contentColor = if (sel) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface,
                                                border = BorderStroke(1.dp, ext.cardBorder),
                                                modifier = Modifier.weight(1f)
                                            ) {
                                                Box(contentAlignment = Alignment.Center, modifier = Modifier.padding(vertical = 10.dp)) {
                                                    Text(mode.label, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                                                }
                                            }
                                        }
                                    }
                                }
                            }

                            Text("13 Palet Resmi Launcher + Dinamis", style = MaterialTheme.typography.labelLarge)
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                                modifier = Modifier.horizontalScroll(rememberScrollState())
                            ) {
                                NawakLauncherPalette.entries.forEach { pal ->
                                    val selected = pal == palette
                                    Surface(
                                        onClick = { onChangePalette(pal) },
                                        shape = RoundedCornerShape(22.dp),
                                        color = if (selected) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surface,
                                        border = BorderStroke(
                                            width = if (selected) 2.dp else 1.dp,
                                            color = if (selected) MaterialTheme.colorScheme.primary else ext.cardBorder
                                        ),
                                        modifier = Modifier.width(126.dp)
                                    ) {
                                        Column(
                                            horizontalAlignment = Alignment.CenterHorizontally,
                                            verticalArrangement = Arrangement.spacedBy(6.dp),
                                            modifier = Modifier.padding(12.dp)
                                        ) {
                                            NawakMascotAvatar(
                                                size = 44.dp,
                                                palette = pal,
                                                expression = NawakExpression.HOPEFUL,
                                                framed = true,
                                                frameSize = 54.dp,
                                                frameCorner = 16.dp
                                            )
                                            Text(
                                                text = "${pal.numberLabel} ${pal.shortLabel}",
                                                style = MaterialTheme.typography.labelSmall,
                                                fontWeight = FontWeight.Bold,
                                                maxLines = 1
                                            )
                                            Box(
                                                modifier = Modifier
                                                    .size(width = 32.dp, height = 6.dp)
                                                    .clip(CircleShape)
                                                    .background(pal.swatch)
                                            )
                                        }
                                    }
                                }
                            }
                        }

                        // 1.4: Agent Persona + Google Workspace Connection & Launch
                        else -> Column(
                            verticalArrangement = Arrangement.spacedBy(12.dp),
                            modifier = Modifier
                                .fillMaxSize()
                                .verticalScroll(rememberScrollState())
                        ) {
                            Text(
                                text = "Pilih Partner Utama & Siapkan Ruang Kerja",
                                style = MaterialTheme.typography.headlineMedium,
                                fontWeight = FontWeight.Bold
                            )
                            Text(
                                text = "Kamu bisa berganti agent kapan saja langsung dari Home Hub.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )

                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                                verticalArrangement = Arrangement.spacedBy(10.dp),
                                maxItemsInEachRow = 2,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                AgentPersona.entries.forEach { persona ->
                                    val selected = persona == agentPersona
                                    Surface(
                                        onClick = { onChangeAgentPersona(persona) },
                                        shape = RoundedCornerShape(24.dp),
                                        color = if (selected) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surface,
                                        border = BorderStroke(
                                            width = if (selected) 2.dp else 1.dp,
                                            color = if (selected) MaterialTheme.colorScheme.primary else ext.cardBorder
                                        ),
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        Column(
                                            verticalArrangement = Arrangement.spacedBy(6.dp),
                                            modifier = Modifier.padding(14.dp)
                                        ) {
                                            NawakMascotAvatar(
                                                size = 40.dp,
                                                palette = palette,
                                                expression = persona.expression,
                                                framed = true,
                                                frameSize = 48.dp,
                                                frameCorner = 14.dp
                                            )
                                            Text(persona.nameLabel, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                                            Text(persona.role, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                        }
                                    }
                                }
                            }

                            Surface(
                                shape = RoundedCornerShape(24.dp),
                                color = MaterialTheme.colorScheme.surfaceContainer,
                                border = BorderStroke(1.dp, ext.cardBorder),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    modifier = Modifier.padding(16.dp)
                                ) {
                                    Column(modifier = Modifier.weight(1f).padding(end = 10.dp)) {
                                        Text("Hubungkan Google Workspace", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                                        Text(
                                            "Drive, Gmail, Calendar & Keep via Scoped Picker Android 17.",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                    OutlinedButton(onClick = onGoogleConnect, shape = CircleShape) {
                                        Text("Hubungkan")
                                    }
                                }
                            }
                        }
                    }
                }
            }

            Spacer(Modifier.height(12.dp))

            // Bottom Navigation Buttons
            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                if (step > 0) {
                    OutlinedButton(
                        onClick = { step -= 1 },
                        shape = CircleShape,
                        modifier = Modifier.height(52.dp)
                    ) {
                        Text("Kembali")
                    }
                }
                Button(
                    onClick = {
                        if (step < 3) step += 1 else onFinish()
                    },
                    shape = CircleShape,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = MaterialTheme.colorScheme.primary,
                        contentColor = MaterialTheme.colorScheme.onPrimary
                    ),
                    modifier = Modifier.weight(1f).height(52.dp)
                ) {
                    Text(
                        text = if (step < 3) "Lanjutkan" else "Mulai Gunakan NawakAi",
                        fontWeight = FontWeight.Bold
                    )
                    Spacer(Modifier.width(8.dp))
                    Icon(
                        if (step < 3) Icons.AutoMirrored.Outlined.ArrowForward else Icons.Outlined.Check,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp)
                    )
                }
            }
        }
    }
}

@Composable
private fun CapabilityCard(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    title: String,
    desc: String
) {
    val ext = LocalNawakColors.current
    Surface(
        shape = RoundedCornerShape(24.dp),
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(1.dp, ext.cardBorder),
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(14.dp),
            modifier = Modifier.padding(16.dp)
        ) {
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = MaterialTheme.colorScheme.primaryContainer,
                contentColor = MaterialTheme.colorScheme.onPrimaryContainer,
                modifier = Modifier.size(46.dp)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(icon, contentDescription = null, modifier = Modifier.size(22.dp))
                }
            }
            Column(modifier = Modifier.weight(1f)) {
                Text(title, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                Spacer(Modifier.height(2.dp))
                Text(desc, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}
