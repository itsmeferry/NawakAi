package com.nawakai.fsw.ui

import android.Manifest
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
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
import androidx.compose.material.icons.automirrored.outlined.Chat
import androidx.compose.material.icons.automirrored.outlined.Send
import androidx.compose.material.icons.automirrored.outlined.VolumeOff
import androidx.compose.material.icons.automirrored.outlined.VolumeUp
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Keyboard
import androidx.compose.material.icons.outlined.Layers
import androidx.compose.material.icons.outlined.Mic
import androidx.compose.material.icons.outlined.Pause
import androidx.compose.material.icons.outlined.PlayArrow
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.nawakai.fsw.data.NawakIntentRouter
import com.nawakai.fsw.data.NawakUserPrefs
import com.nawakai.fsw.data.RoutingResult
import com.nawakai.fsw.peripherals.NawakAudioMonitor
import com.nawakai.fsw.peripherals.NawakPermissionHelper
import com.nawakai.fsw.peripherals.NawakSpeechController
import com.nawakai.fsw.ui.components.NawakSurfaceCard
import com.nawakai.fsw.ui.components.NawakVoiceOrb
import com.nawakai.fsw.ui.theme.LocalNawakColors
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun VoiceScreen(
    prefs: NawakUserPrefs,
    speechController: NawakSpeechController,
    onBack: () -> Unit,
    onRouteResultReady: (prompt: String, routing: RoutingResult, openTarget: Boolean) -> Pair<String?, String?>,
    onOpenNgobrolWithConv: (String?) -> Unit,
    onOpenStudioWithProj: (String?) -> Unit,
    onShowToast: (String) -> Unit
) {
    val cs = MaterialTheme.colorScheme
    val ext = LocalNawakColors.current
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()

    var voiceState by remember { mutableStateOf("IDLE") } // IDLE | PERMISSION_EXPLAINER | LISTENING | TRANSCRIBING | ROUTING | WORKING | SPEAKING | PAUSED | ERROR | CANCELLED
    var speakerOn by remember { mutableStateOf(true) }
    var micHardwareLive by remember { mutableStateOf(NawakPermissionHelper.hasMicPermission(ctx)) }
    var audioLevel by remember { mutableFloatStateOf(0f) }
    var bandLevels by remember { mutableStateOf(Triple(0f, 0f, 0f)) }
    var showKeyboard by remember { mutableStateOf(false) }
    var manualPrompt by remember { mutableStateOf("") }
    var transcriptText by remember { mutableStateOf("") }
    var lastRouting by remember { mutableStateOf<RoutingResult?>(null) }
    var routedIds by remember { mutableStateOf<Pair<String?, String?>>(null to null) }

    val audioMonitor = remember { NawakAudioMonitor() }

    fun handleResolvedPrompt(text: String, forcedDestination: String? = null) {
        val clean = text.trim()
        if (clean.isEmpty()) {
            voiceState = "IDLE"
            return
        }
        transcriptText = clean
        voiceState = "ROUTING"
        scope.launch {
            delay(if (prefs.reducedMotion) 80L else 450L)
            val routing = NawakIntentRouter.routeIntent(clean, forcedMode = forcedDestination)
            lastRouting = routing
            if (routing.destination == "NEEDS_CLARIFICATION") {
                voiceState = "SPEAKING"
                if (speakerOn) {
                    speechController.speak("voice-clarify", routing.clarificationPrompt ?: routing.reason, prefs)
                }
            } else {
                voiceState = "WORKING"
                delay(if (prefs.reducedMotion) 80L else 400L)
                routedIds = onRouteResultReady(clean, routing, false)
                voiceState = "SPEAKING"
                val spoken = if (routing.destination == "STUDIO") {
                    "Tugas diarahkan ke NawakStudio untuk menyiapkan workspace project Anda."
                } else {
                    "Tugas diproses di NawakNgobrol dan siap dilanjutkan."
                }
                if (speakerOn) {
                    speechController.speak("voice-reply-${System.currentTimeMillis()}", spoken, prefs)
                }
            }
        }
    }

    fun startRealListening() {
        voiceState = "LISTENING"
        micHardwareLive = NawakPermissionHelper.hasMicPermission(ctx)
        audioMonitor.start(ctx, scope) { level, low, mid, high, live ->
            audioLevel = level
            bandLevels = Triple(low, mid, high)
            micHardwareLive = live
        }
        val sttStarted = speechController.startDictation(
            languageCode = prefs.resolvedLanguage(),
            onPartial = { partial ->
                transcriptText = partial
                voiceState = "TRANSCRIBING"
            },
            onFinal = { finalText ->
                audioMonitor.stop()
                handleResolvedPrompt(finalText)
            },
            onError = { msg ->
                audioMonitor.stop()
                if (transcriptText.isBlank()) {
                    voiceState = "IDLE"
                    onShowToast(msg)
                } else {
                    handleResolvedPrompt(transcriptText)
                }
            }
        )
        if (!sttStarted && micHardwareLive) {
            // AudioRecord orb works live; user can tap chip or orb to complete
            transcriptText = "Mikrofon aktif... ketuk saran perintah atau ucapkan lalu ketuk Orb."
        }
    }

    val micPermLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        micHardwareLive = granted
        if (granted) {
            startRealListening()
        } else {
            voiceState = "PERMISSION_EXPLAINER"
            onShowToast("Anda masih bisa mencoba lewat chip perintah atau keyboard.")
        }
    }

    DisposableEffect(Unit) {
        onDispose {
            audioMonitor.stop()
            speechController.stopDictation()
            speechController.stopSpeaking()
        }
    }

    LaunchedEffect(voiceState) {
        if (voiceState !in listOf("LISTENING", "TRANSCRIBING", "SPEAKING")) {
            audioMonitor.stop()
            audioLevel = 0f
            bandLevels = Triple(0f, 0f, 0f)
        }
    }

    val scriptedPrompts = listOf(
        "Ringkas PDF produk jadi 3 keputusan",
        "Buat aplikasi Android login dan dashboard",
        "Buatkan caption Instagram kopi susu",
        "Buat website toko kopi lokal",
        "bantu saya"
    )

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(cs.background)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 10.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Header Bar: Back circle | Status Pill | Speaker Mute Toggle
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Surface(
                onClick = onBack,
                shape = CircleShape,
                color = ext.cardSurface(cs.surfaceContainerLow, 0.88f),
                border = BorderStroke(1.dp, cs.outlineVariant),
                modifier = Modifier.size(40.dp)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(Icons.AutoMirrored.Outlined.ArrowBack, "Kembali", modifier = Modifier.size(19.dp))
                }
            }

            Surface(
                shape = CircleShape,
                color = cs.surfaceContainerLow,
                border = BorderStroke(1.dp, cs.outlineVariant)
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box(
                        modifier = Modifier
                            .size(7.dp)
                            .clip(CircleShape)
                            .background(if (micHardwareLive) ext.success else cs.primary)
                    )
                    Text(
                        text = if (micHardwareLive) "NawakVoice · Mic Live" else "NawakVoice · Preview",
                        style = MaterialTheme.typography.labelMedium
                    )
                }
            }

            Surface(
                onClick = {
                    speakerOn = !speakerOn
                    if (!speakerOn) speechController.stopSpeaking()
                },
                shape = CircleShape,
                color = ext.cardSurface(cs.surfaceContainerLow, 0.88f),
                border = BorderStroke(1.dp, cs.outlineVariant),
                modifier = Modifier.size(40.dp)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(
                        imageVector = if (speakerOn) Icons.AutoMirrored.Outlined.VolumeUp else Icons.AutoMirrored.Outlined.VolumeOff,
                        contentDescription = "Toggle speaker",
                        modifier = Modifier.size(19.dp)
                    )
                }
            }
        }

        // Organic 4-Lobe Reactive VoiceOrb
        NawakVoiceOrb(
            voiceState = voiceState,
            size = 228.dp,
            audioLevel = audioLevel,
            bands = bandLevels,
            reducedMotion = prefs.reducedMotion,
            onPress = {
                when (voiceState) {
                    "LISTENING", "TRANSCRIBING" -> {
                        audioMonitor.stop()
                        speechController.stopDictation()
                        voiceState = "PAUSED"
                    }
                    "PAUSED", "CANCELLED", "ERROR" -> {
                        if (NawakPermissionHelper.hasMicPermission(ctx)) startRealListening()
                        else voiceState = "PERMISSION_EXPLAINER"
                    }
                    else -> {
                        if (NawakPermissionHelper.hasMicPermission(ctx)) startRealListening()
                        else voiceState = "PERMISSION_EXPLAINER"
                    }
                }
            }
        )

        // 5-Bar Equalizer Level Meter + Status Text
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(5.dp),
                verticalAlignment = Alignment.Bottom,
                modifier = Modifier.height(22.dp)
            ) {
                val barFactors = listOf(
                    0.4f + bandLevels.first * 0.6f,
                    0.5f + audioLevel * 0.5f,
                    0.65f + bandLevels.second * 0.5f,
                    0.5f + bandLevels.third * 0.6f,
                    0.4f + audioLevel * 0.5f
                )
                barFactors.forEach { frac ->
                    val h = if (voiceState in listOf("LISTENING", "TRANSCRIBING", "SPEAKING")) {
                        (6 + frac * 16).dp
                    } else 6.dp
                    Box(
                        modifier = Modifier
                            .width(4.dp)
                            .height(h)
                            .clip(CircleShape)
                            .background(if (voiceState == "ERROR") cs.error else cs.primary)
                    )
                }
            }

            Text(
                text = when (voiceState) {
                    "PERMISSION_EXPLAINER" -> "Izin mikrofon diperlukan untuk suara langsung"
                    "LISTENING" -> "Mendengarkan suara Anda..."
                    "TRANSCRIBING" -> transcriptText.ifBlank { "Menyalin ucapan..." }
                    "ROUTING" -> "Menganalisis tujuan terbaik..."
                    "WORKING" -> "Menyiapkan workspace tujuan..."
                    "SPEAKING" -> transcriptText.ifBlank { "Siap dilanjutkan." }
                    "PAUSED" -> "Dijeda · Ketuk Orb untuk lanjut"
                    "ERROR" -> "Simulasi gangguan audio / jaringan"
                    "CANCELLED" -> "Dibatalkan oleh pengguna"
                    else -> "Ketuk Orb untuk mulai bicara atau pilih skenario di bawah"
                },
                style = MaterialTheme.typography.bodyMedium,
                color = if (voiceState == "ERROR") cs.error else cs.onSurfaceVariant,
                textAlign = TextAlign.Center,
                modifier = Modifier.padding(horizontal = 12.dp)
            )
        }

        // Permission Explainer Card
        if (voiceState == "PERMISSION_EXPLAINER") {
            NawakSurfaceCard(
                shape = RoundedCornerShape(18.dp),
                containerColor = cs.primaryContainer.copy(alpha = 0.5f),
                borderColor = cs.primary.copy(alpha = 0.4f),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier.padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Text("Akses Mikrofon (Just-in-Time)", style = MaterialTheme.typography.titleSmall)
                    Text(
                        text = "NawakAi hanya mengaktifkan mikrofon saat Anda mengetuk Orb atau tombol Mulai Bicara. Tidak ada rekaman latar belakang.",
                        style = MaterialTheme.typography.bodySmall,
                        color = cs.onSurfaceVariant
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = { micPermLauncher.launch(Manifest.permission.RECORD_AUDIO) },
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("Izinkan Mikrofon")
                        }
                        OutlinedButton(
                            onClick = {
                                showKeyboard = true
                                voiceState = "IDLE"
                            },
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("Ketik Manual")
                        }
                    }
                }
            }
        }

        // Inline Keyboard Input
        if (showKeyboard) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                OutlinedTextField(
                    value = manualPrompt,
                    onValueChange = { manualPrompt = it },
                    placeholder = { Text("Ketik perintah untuk diarahkan...") },
                    singleLine = true,
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier.weight(1f)
                )
                Surface(
                    onClick = {
                        val txt = manualPrompt
                        manualPrompt = ""
                        handleResolvedPrompt(txt)
                    },
                    shape = CircleShape,
                    color = cs.primary,
                    contentColor = cs.onPrimary,
                    modifier = Modifier.size(48.dp)
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(Icons.AutoMirrored.Outlined.Send, "Kirim")
                    }
                }
            }
        }

        // Deck Controls
        Row(
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            OutlinedButton(
                onClick = {
                    audioMonitor.stop()
                    speechController.stopDictation()
                    speechController.stopSpeaking()
                    voiceState = "CANCELLED"
                    lastRouting = null
                },
                shape = CircleShape
            ) {
                Icon(Icons.Outlined.Close, null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(4.dp))
                Text("Reset")
            }

            Button(
                onClick = {
                    when (voiceState) {
                        "LISTENING", "TRANSCRIBING" -> {
                            audioMonitor.stop()
                            speechController.stopDictation()
                            voiceState = "PAUSED"
                        }
                        else -> {
                            if (NawakPermissionHelper.hasMicPermission(ctx)) startRealListening()
                            else voiceState = "PERMISSION_EXPLAINER"
                        }
                    }
                },
                shape = CircleShape
            ) {
                Icon(
                    imageVector = when (voiceState) {
                        "LISTENING", "TRANSCRIBING" -> Icons.Outlined.Pause
                        "ERROR" -> Icons.Outlined.Refresh
                        "PAUSED" -> Icons.Outlined.PlayArrow
                        else -> Icons.Outlined.Mic
                    },
                    contentDescription = null,
                    modifier = Modifier.size(18.dp)
                )
                Spacer(Modifier.width(6.dp))
                Text(
                    when (voiceState) {
                        "LISTENING", "TRANSCRIBING" -> "Jeda"
                        "ERROR" -> "Coba Lagi"
                        "PAUSED" -> "Lanjutkan"
                        else -> "Mulai Bicara"
                    }
                )
            }

            Surface(
                onClick = { showKeyboard = !showKeyboard },
                shape = CircleShape,
                color = if (showKeyboard) cs.primaryContainer else cs.surfaceContainerLow,
                border = BorderStroke(1.dp, cs.outlineVariant),
                modifier = Modifier.size(44.dp)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(Icons.Outlined.Keyboard, "Keyboard", modifier = Modifier.size(19.dp))
                }
            }
        }

        // Scripted Prompt Chips + Simulasi Error
        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Text("Uji Perintah Suara Cepat", style = MaterialTheme.typography.labelMedium, color = cs.onSurfaceVariant)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                scriptedPrompts.forEach { sample ->
                    Surface(
                        onClick = { handleResolvedPrompt(sample) },
                        shape = CircleShape,
                        color = cs.surfaceContainerLow,
                        border = BorderStroke(1.dp, cs.outlineVariant)
                    ) {
                        Text(
                            text = sample,
                            style = MaterialTheme.typography.labelSmall,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
                        )
                    }
                }
                Surface(
                    onClick = {
                        voiceState = "ERROR"
                        lastRouting = null
                    },
                    shape = CircleShape,
                    color = cs.errorContainer
                ) {
                    Text(
                        text = "Simulasi Error",
                        style = MaterialTheme.typography.labelSmall,
                        color = cs.onErrorContainer,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
                    )
                }
            }
        }

        // Routed Task Card
        lastRouting?.let { routing ->
            NawakSurfaceCard(
                shape = RoundedCornerShape(20.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Surface(shape = CircleShape, color = cs.primaryContainer) {
                            Text(
                                text = routing.destination,
                                style = MaterialTheme.typography.labelMedium,
                                color = cs.onPrimaryContainer,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                            )
                        }
                        Text(
                            text = "${(routing.confidence * 100).toInt()}% confidence · ${routing.executionMode}",
                            style = MaterialTheme.typography.labelSmall,
                            color = cs.onSurfaceVariant
                        )
                    }

                    Text(routing.reason, style = MaterialTheme.typography.bodySmall)

                    if (routing.requiresApproval) {
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = ext.warningContainer
                        ) {
                            Row(
                                modifier = Modifier.padding(10.dp),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(Icons.Outlined.WarningAmber, null, tint = ext.onWarningContainer, modifier = Modifier.size(18.dp))
                                Text(
                                    text = routing.approvalReason ?: "Aksi berdampak tinggi memerlukan persetujuan eksplisit.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = ext.onWarningContainer
                                )
                            }
                        }
                    }

                    if (routing.destination == "NEEDS_CLARIFICATION") {
                        Text(
                            text = routing.clarificationPrompt ?: "Pilih tujuan workspace:",
                            style = MaterialTheme.typography.titleSmall
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(
                                onClick = { handleResolvedPrompt(transcriptText, "NGOBROL") },
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(12.dp)
                            ) {
                                Text("Lanjut di Ngobrol")
                            }
                            OutlinedButton(
                                onClick = { handleResolvedPrompt(transcriptText, "STUDIO") },
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(12.dp)
                            ) {
                                Text("Buka di Studio")
                            }
                        }
                    } else {
                        if (routing.destination == "STUDIO") {
                            Button(
                                onClick = { onOpenStudioWithProj(routedIds.second) },
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(14.dp)
                            ) {
                                Icon(Icons.Outlined.Layers, null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(6.dp))
                                Text("Buka di NawakStudio")
                            }
                        } else {
                            Button(
                                onClick = { onOpenNgobrolWithConv(routedIds.first) },
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(14.dp)
                            ) {
                                Icon(Icons.AutoMirrored.Outlined.Chat, null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(6.dp))
                                Text("Lanjutkan di NawakNgobrol")
                            }
                        }
                    }
                }
            }
        }
        Spacer(Modifier.height(16.dp))
    }
}
